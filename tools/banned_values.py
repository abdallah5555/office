#!/usr/bin/env python3
"""banned_values.py — بيمنع القيم القديمة اللي اتغيرت في decisions.md إنها تتكتب تاني.

كل قيمة في banned-values.json ليها: الشكل، وكلمة سياق لازم تكون في نفس السطر
(عشان منوقفش رقم مالوش علاقة)، وسبب، وسند.

الاستثناء: السطر اللي فيه تعليق صريح إن ده الرقم القديم (`--` أو `#` أو `<!--`
بعده ١٢ حرف على الأقل)، أو اللي فيه كلمة بتقول إنه تاريخ قديم
(قديم، اتغير، اتصلح، بدل، بيلغي، غلط) — بيفوت.

الاستخدام:
    python3 banned_values.py FILE [FILE ...]
    python3 banned_values.py --list          # يعرض القيم الممنوعة وسندها
"""
import argparse
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
LIST = os.path.join(HERE, "banned-values.json")
MIN_REASON = 12
HISTORY = re.compile(
    r"قديم|القديمة|اتغير|اتصلح|بدل|بيلغي|يلغي|ألغى|الغى|غلط|مش صحيح|لسه|superseded|replaced|deprecated|old value",
    re.I)
AR_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")
COMMENT = re.compile(r"(?:--|#|<!--|//)\s*(.+)$")


def load():
    with open(LIST, encoding="utf-8") as f:
        data = json.load(f)
    out = []
    for v in data["values"]:
        out.append({
            "id": v["id"],
            "re": re.compile(v["pattern"], re.I),
            "ctx": re.compile(v["context"], re.I),
            "exc": re.compile(v["exclude"], re.I) if v.get("exclude") else None,
            "reason": v["reason"],
            "source": v["source"],
        })
    return out


def check(path, rules):
    try:
        text = open(path, encoding="utf-8").read()
    except OSError as e:
        return [f"مش قادر أقرا الملف: {e}"]
    problems = []
    lines = text.splitlines()
    for i, raw in enumerate(lines):
        norm = raw.translate(AR_DIGITS).replace("٪", "%")
        m_comment = COMMENT.search(norm)
        said = m_comment.group(1).strip() if m_comment else ""
        prev = lines[i - 1].translate(AR_DIGITS) if i else ""
        prev_c = COMMENT.search(prev)
        if len(said) >= MIN_REASON or (prev_c and len(prev_c.group(1).strip()) >= MIN_REASON):
            continue
        if HISTORY.search(norm):
            continue
        for r in rules:
            m = r["re"].search(norm)
            if m and r["ctx"].search(norm) and not (r["exc"] and r["exc"].search(norm)):
                problems.append(
                    f"سطر {i + 1}: «{m.group(0)}» — {r['reason']} (السند: {r['source']})")
    return problems


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("files", nargs="*")
    ap.add_argument("--list", action="store_true", help="اعرض القيم الممنوعة وسندها")
    args = ap.parse_args()
    rules = load()

    if args.list or not args.files:
        for r in rules:
            print(f"- {r['id']}: {r['reason']}\n  السند: {r['source']}")
        return 0

    failed = 0
    for path in args.files:
        problems = check(path, rules)
        if problems:
            failed += 1
            print(f"FAIL  {path}")
            for p in problems:
                print(f"  ✗ {p}")
        else:
            print(f"PASS  {path}")
    if failed:
        print(f"\n{failed} ملف فيه قيمة قديمة. صحّحها، أو اكتب تعليق بيقول إنها القديمة.")
        return 1
    print("\nمفيش قيمة قديمة في الملفات دي.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
