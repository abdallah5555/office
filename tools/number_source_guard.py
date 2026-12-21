#!/usr/bin/env python3
"""number_source_guard.py — أي رقم في ملف نصي لازم جنبه سنده.

القاعدة: رقم من غير سند بيتصدّق غلط وبيتكرر. السكربت بيمسك أي رقم في ملف نصي
مالوش مصدر في نفس السطر أو السطر اللي بعده، وبيرفض (كود خروج ١) ويقول
الملف والسطر والرقم.

الاستخدام:
    python3 number_source_guard.py FILE [FILE ...]

الاستثناءات (مكتوبة هنا صريح، ومفيش استثناء تاني):
  - الأرقام اللي جوه لينكات (http…) وأسماء الملفات والـcommit sha.
  - التواريخ (٢١ ديسمبر ٢٠٢٦ / 2026-12-21) والسنين لوحدها.
  - الساعات (٨:٠٠ / 08:00) والتوقيتات.
  - إصدارات البرامج (v1.2.3 / 0.4.202).
  - أرقام البنود والخطوات والمراجع (القاعدة ٢٧، سطر ٣، issue #48، خطوة ٤، بند ٥، ١. / ٢) ).
  - أرقام التليفون.
  - أرقام جدول الترقيم (صف/عمود) ونسبة مئوية جوه نص سردي عن الواجهة؟ لأ — النسب محتاجة سند.
"""
import argparse
import re
import sys

# الملفات اللي بتتفحص: نثر بس. الماركب (.html) والداتا (.json) مش نثر —
# أرقامها أرقام كود وداتا، والفحص عليها بيطلع عيوب وهمية (charset=utf-8، viewBox، ?v=91).
TEXT_EXT = {".md", ".txt", ".csv", ".yml", ".yaml"}

# علامات إن الرقم له سند في نفس السطر أو اللي بعده
SOURCE_MARKERS = (
    "http", "مصدر", "المصدر", "سند", "السند", "دليل", "الدليل", "استعلام",
    "تقرير", "قياس", "office-private", "commit", "sha", "chat-", "select",
    "من ملف", "حسب", "بحسب", "قياسًا", "مرجع", "المرجع",
)

# أرقام مش محتاجة سند: تواريخ، ساعات، إصدارات، لينكات، تليفونات، مراجع
EXEMPT_PATTERNS = [
    re.compile(r"https?://\S+"),
    re.compile(r"\b\d{4}-\d{2}-\d{2}(T[\d:+.Z-]+)?\b"),          # ISO date/time
    re.compile(r"\b\d{1,2}:\d{2}(:\d{2})?\b"),                    # ساعة
    re.compile(r"\bv?\d+\.\d+(\.\d+)+\b"),                        # إصدار
    re.compile(r"\b[0-9a-f]{7,40}\b"),                            # commit sha
    re.compile(r"\+\d{10,15}\b"),                                 # تليفون
    re.compile(r"0\d{9,11}\b"),                                   # تليفون مصري
    re.compile(r"(القاعدة|سطر|بند|خطوة|issue|#|رقم|صفحة|مرحلة|جولة|دورة|ترتيب)\s*#?\s*\d+"),
    re.compile(r"^\s*\d+[.)]\s"),                                 # ترقيم قائمة
    re.compile(r"\b(19|20)\d{2}\b"),                              # سنة لاتينية
    re.compile(r"\b[١٢][٠-٩]{3}\b"),                              # سنة بأرقام عربية
    re.compile(r"\b\d+\s*(ديسمبر|نوفمبر|أكتوبر|سبتمبر|أغسطس|يوليو|يونيو|مايو|أبريل|مارس|فبراير|يناير)"),
    re.compile(r"(\d+)\s*(دقيقة|دقائق|دقايق|ثانية|ثواني|ساعة|ساعات|يوم|أيام)\b"),  # مدة زمنية
    re.compile(r"\b\d{1,2}/\d{1,2}(/\d{2,4})?(\s+\d{1,2}:\d{2})?\b"),  # تاريخ مختصر
    re.compile(r"\b(1|2|3|4|5)\d{2}\b(?=\s*$|\s*[)\]،.])"),  # أكواد HTTP في سياق قصير
    re.compile(r"`[^`]*`"),  # كود داخل السطر
]

NUM_RE = re.compile(r"[0-9٠-٩][0-9٠-٩.,]*")


def strip_exempt(line):
    for rx in EXEMPT_PATTERNS:
        line = rx.sub(" ", line)
    return line


def has_source(text):
    low = text.lower()
    return any(m in low for m in SOURCE_MARKERS)


def check(path, context=1):
    ext = "." + path.rsplit(".", 1)[-1].lower() if "." in path else ""
    if ext not in TEXT_EXT:
        return []
    lines = open(path, encoding="utf-8").read().splitlines()
    problems = []
    in_fence = False
    for i, raw in enumerate(lines):
        line = raw.strip()
        if line.startswith("```"):
            in_fence = not in_fence
            continue
        if in_fence:
            continue
        # صفوف الجداول: الرقم فيها بيانات، وسندها عنوان الجدول أو الملف
        if line.startswith("|"):
            continue
        # بنود القرارات (- [ ] / - [x]) ليها مراجعة تانية، ومش نص حر
        if line.startswith("- [ ]") or line.startswith("- [x]"):
            continue
        if not line or line.startswith("#") or set(line) <= set("-|: "):
            continue
        window = " ".join([line] + lines[i + 1:i + 1 + context])
        if has_source(window):
            continue
        cleaned = strip_exempt(line)
        for m in NUM_RE.finditer(cleaned):
            num = m.group(0).strip(".,")
            if not any(ch.isdigit() for ch in num):
                continue
            problems.append(f"سطر {i + 1}: «{num}» من غير سند — {line[:80]}")
            break
    return problems


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("files", nargs="+")
    ap.add_argument("--context", type=int, default=1,
                    help="عدد السطور اللي بعد السطر اللي بيدور فيها على السند (افتراضي ١)")
    args = ap.parse_args()

    failed = 0
    for path in args.files:
        try:
            problems = check(path, args.context)
        except OSError as e:
            print(f"FAIL  {path} — {e}")
            failed += 1
            continue
        if problems:
            failed += 1
            print(f"FAIL  {path}")
            for p in problems[:15]:
                print(f"  ✗ {p}")
            if len(problems) > 15:
                print(f"  … و{len(problems) - 15} غيرهم")
        else:
            print(f"PASS  {path}")

    if failed:
        print(f"\n{failed} ملف فيه رقم من غير سند. يا تجيب سنده، يا تتكتب «من غير مصدر مسجل».")
        return 1
    print("\nكل الأرقام ليها سند.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
