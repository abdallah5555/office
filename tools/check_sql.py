#!/usr/bin/env python3
"""check_sql.py — بيمنع عادتين في SQL قبل أي تطبيق.

١. `select *` في استعلام بيرجّع صفوف: بيخدع في شكل البيانات، وحقل باسم مختلف بيمرّ
   من غير خطأ. (استثناء مكتوب: `select * into متغير` جوه دالة، لأن الهدف متغير صف
   مش نتيجة، فشكل الأعمدة مش فارق.)
٢. `set role` من غير `reset role;` في نفس الملف: الصلاحية بتفضل على الكونكشن.

الاستثناء: أي سطر فيه تعليق صريح بيشرح ليه (`--` بعده ١٢ حرف على الأقل)،
أو تعليق في السطر اللي قبله. من غير شرح، السطر بيتوقف.

الاستخدام:
    python3 check_sql.py FILE [FILE ...]

بيرجع ٠ لو كله عدّى، و١ لو فيه حاجة اتوقفت.
"""
import argparse
import re
import sys

SELECT_STAR = re.compile(r"\bselect\s+\*(?!\s+into\b)", re.I)
# استثناء مكتوب: حلقة على متغير صف (for x in select * from …) — الهدف متغير مش نتيجة
FOR_LOOP_STAR = re.compile(r"\bfor\s+\w+\s+in\s+select\s+\*", re.I)
# استثناء مكتوب: قايمة قيم مكتوبة في نفس المكان — الأعمدة معروفة من الكتابة نفسها
VALUES_STAR = re.compile(r"\bselect\s+\*\s+from\s+\(\s*values\b", re.I)
SET_ROLE = re.compile(r"\bset\s+role\b(?!\s*=)", re.I)
RESET_ROLE = re.compile(r"\breset\s+role\s*;", re.I)
LINE_COMMENT = re.compile(r"--\s*(.+)$")
MIN_REASON = 12


def strip_noise(line, in_block):
    """بيشيل النصوص والتعليقات البلوك، وبيرجع (السطر النضيف، حالة البلوك)."""
    out = []
    i = 0
    while i < len(line):
        if in_block:
            end = line.find("*/", i)
            if end == -1:
                return "".join(out), True
            i = end + 2
            in_block = False
            continue
        start = line.find("/*", i)
        if start == -1:
            out.append(line[i:])
            break
        out.append(line[i:start])
        in_block = True
        i = start + 2
    code = "".join(out)
    code = re.sub(r"--.*$", "", code)              # تعليق سطر
    code = re.sub(r"'(?:[^']|'')*'", "''", code)   # نصوص
    code = re.sub(r"\$\$.*?\$\$", "''", code)      # dollar-quoted
    return code, in_block


def check(path):
    try:
        lines = open(path, encoding="utf-8").read().splitlines()
    except OSError as e:
        return [f"مش قادر أقرا الملف: {e}"]

    problems = []
    cleaned = []
    in_block = False
    set_role_lines = []
    has_reset = False

    for i, raw in enumerate(lines):
        code, in_block = strip_noise(raw, in_block)
        cleaned.append(code)
        low = code.lower()
        comment = LINE_COMMENT.search(raw)
        reason = comment.group(1).strip() if comment else ""
        prev_comment = ""
        if i > 0:
            m = LINE_COMMENT.search(lines[i - 1])
            if m:
                prev_comment = m.group(1).strip()
        explained = len(reason) >= MIN_REASON or len(prev_comment) >= MIN_REASON

        flat = " ".join(code.split())
        window = " ".join(" ".join(cleaned[max(0, i - 2):i + 1]).split())
        loop_star = re.search(r"\bfor\s+\w+\s+in\s+select\s+\*", window, re.I)
        if SELECT_STAR.search(code) and not loop_star and not VALUES_STAR.search(flat) and not explained:
            problems.append(f"سطر {i + 1}: select * من غير شرح — {raw.strip()[:80]}")
        if SET_ROLE.search(code):
            set_role_lines.append(i + 1)
        if RESET_ROLE.search(code):
            has_reset = True

    if set_role_lines and not has_reset:
        problems.append(
            f"set role في سطر {set_role_lines[0]} ومفيش reset role; في الملف — الصلاحية بتفضل على الكونكشن")
    return problems


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("files", nargs="+")
    args = ap.parse_args()

    failed = 0
    for path in args.files:
        if not path.lower().endswith(".sql"):
            print(f"PASS  {path}  (مش ملف SQL، متخطى)")
            continue
        problems = check(path)
        if problems:
            failed += 1
            print(f"FAIL  {path}")
            for p in problems:
                print(f"  ✗ {p}")
        else:
            print(f"PASS  {path}")

    if failed:
        print(f"\n{failed} ملف SQL اتوقف. يا تصلح، يا تحط تعليق -- بشرح حقيقي.")
        return 1
    print("\nكل ملفات SQL عدّت.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
