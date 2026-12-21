#!/usr/bin/env python3
"""check_delivery.py — الفحص الميكانيكي قبل أي تسليم.

بيمنع نوعين من الكسور اللي حصلت فعلًا:
  ١. ملف اتبعت قبل كده بالبايت واتقال عليه «جديد» (نفس الـmd5).
  ٢. نص مكسور أو اسم براند مكتوب غلط (زيو دليفي / باقي -قد / ~12د).

الاستخدام:
    python3 check_delivery.py FILE [FILE ...] [--ledger PATH] [--force]

- بيطبع PASS أو FAIL مع السبب، وبيرجع كود ٠ لو عدّى و١ لو فشل.
- الفحص بيقرا الليدجر بس ومش بيكتب فيه. لما تبعت الملف فعلًا، شغّله بـ--record
  عشان يتسجل، وأي مرة تانية بنفس البايتات تتفشل (افتراضيًا: check_delivery_ledger.jsonl جنب السكربت).
- الفحص ده مش بديل عن عينك: النقطة الرابعة (اللقطة بتوري اللي بتدّعي عليه)
  والبُعد الرابع (الشكل على الموبايل) لسه بالعين.
"""
import argparse
import hashlib
import json
import os
import re
import sys
import time

TEXT_EXT = {".md", ".txt", ".json", ".html", ".js", ".css", ".svg", ".srt",
            ".vtt", ".csv", ".yml", ".yaml", ".jsonl", ".ts", ".tsx", ".jsx",
            ".py", ".mjs", ".sql", ".sh"}

# اسم البراند: «زيو دليفي» من غير راء. بنقبل «زيو دليفري» بس.
BRAND_BAD = re.compile(r"زيو\s*دليفي(?!\s*ر)")

# نص مكسور: شرطة أو واصلة ملزوقة في كلمة عربية (زي «باقي -قد»).
BROKEN_DASH = re.compile(r"[\u0600-\u06FF][ \t]+-[^\s]")

# تِلدة أو «~» ملزوقة في رقم (زي «~12د»).
TILDE_NUM = re.compile(r"[~≈]\s*\d")

# مسافة زيادة جوه سطر.
DOUBLE_SPACE = re.compile(r"[^\n] {2,}[^\n]")

# نقطة أو بوليت فاضية لوحدها.
LONE_BULLET = re.compile(r"^\s*[•·]\s*$", re.M)

# أرقام عربية وإنجليزي في نفس الرقم.
MIXED_DIGITS = re.compile(r"(?:[0-9][\u0660-\u0669]|[\u0660-\u0669][0-9])")

FAIL_RULES = [
    (BRAND_BAD, "اسم البراند مكتوب غلط: «زيو دليفي» ناقصة الراء"),
    (BROKEN_DASH, "نص مكسور: شرطة ملزوقة بين كلمتين عربيتين"),
    (TILDE_NUM, "رقم مكتوب بتِلدة أو «~» قبله"),
    (MIXED_DIGITS, "رقم فيه أرقام عربية وإنجليزي مع بعض"),
]
WARN_RULES = [
    (DOUBLE_SPACE, "مسافة زيادة جوه سطر"),
    (LONE_BULLET, "نقطة فاضية لوحدها في سطر"),
]



# كلمات بتقول إن السطر بيحكي عن الغلطة نفسها، مش بيعملها
EXEMPT_WORDS = ("غلط", "غلطة", "اتصلح", "اتصحح", "تصحيح", "خطأ", "مش صح", "مثال", "الصح")

BRAND_AND_DASH = {"اسم البراند مكتوب غلط: «زيو دليفي» ناقصة الراء",
                  "نص مكسور: شرطة ملزوقة بين كلمتين عربيتين"}


def scan_lines(text):
    """بترجع قائمة المشاكل. السطر اللي بيشرح الغلطة بيتخطى في فحص البراند والشرطة."""
    found = []
    for line in text.splitlines():
        explained = any(w in line for w in EXEMPT_WORDS) or line.strip().startswith(">")
        clean = strip_examples(line)
        for rx, why in FAIL_RULES:
            m = rx.search(clean)
            if not m:
                continue
            if why in BRAND_AND_DASH and explained:
                continue
            found.append(f"{why} — «{m.group(0).strip()}»")
    return found


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def load_ledger(path):
    rows = []
    if os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line:
                    try:
                        rows.append(json.loads(line))
                    except ValueError:
                        pass
    return rows


QUOTED = re.compile(r"«[^»]*»")


def strip_examples(text):
    """الغلط اللي بين «» مثال على الغلط، مش غلطة."""
    return QUOTED.sub("«»", text)


def read_text(path):
    ext = os.path.splitext(path)[1].lower()
    if ext not in TEXT_EXT:
        return None
    try:
        with open(path, encoding="utf-8") as f:
            return f.read()
    except (UnicodeDecodeError, OSError):
        return None


def main():
    ap = argparse.ArgumentParser(add_help=True)
    ap.add_argument("files", nargs="+")
    ap.add_argument("--ledger", default=os.path.join(
        os.path.dirname(os.path.abspath(__file__)), "check_delivery_ledger.jsonl"))
    ap.add_argument("--force", action="store_true",
                    help="عدّي حتى لو الملف اتبعت قبل كده (لازم تقول السبب للرئيس)")
    ap.add_argument("--record", action="store_true",
                    help="سجّل الملف في الليدجر: يعني ده التسليم الفعلي مش فحص")
    ap.add_argument("--no-record", action="store_true", help="متسجلش (ده الافتراضي)")
    args = ap.parse_args()

    ledger = load_ledger(args.ledger)
    by_hash = {}
    for r in ledger:
        by_hash.setdefault(r.get("sha256"), r)

    failed = 0
    for path in args.files:
        problems = []
        warnings = []
        if not os.path.exists(path):
            print(f"FAIL  {path}  — الملف مش موجود")
            failed += 1
            continue

        digest = sha256(path)
        prev = by_hash.get(digest)
        if prev and not args.force:
            problems.append(
                "نفس البايتات اللي اتبعتت قبل كده: "
                f"{prev.get('file')} بتاريخ {prev.get('at')} (md5/sha {digest[:12]}…)")

        text = read_text(path)
        if text is not None:
            for why in scan_lines(text):
                problems.append(why)
            for rx, why in WARN_RULES:
                if rx.search(text):
                    warnings.append(why)
        else:
            warnings.append("ملف مش نصي: البايتات والصور بتتفحص بالعين مش بالسكربت")

        if problems:
            failed += 1
            print(f"FAIL  {path}")
            for p in problems:
                print(f"      ✗ {p}")
        else:
            print(f"PASS  {path}  ({digest[:12]}…)")
        for w in warnings:
            print(f"      ! {w}")

        if not problems and args.record:
            with open(args.ledger, "a", encoding="utf-8") as f:
                f.write(json.dumps({
                    "sha256": digest,
                    "file": os.path.basename(path),
                    "path": os.path.abspath(path),
                    "at": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
                }, ensure_ascii=False) + "\n")

    if failed:
        print(f"\n{failed} ملف فشل. مفيش تسليم قبل ما يتصلح.")
        return 1
    print("\nكله عدّى. الباقي عليك بعينك: افتح الحاجة على مقاس الموبايل وشوف "
          "اللقطة بتوري اللي بتدّعي عليه.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
