#!/usr/bin/env python3
"""check_claims.py — بيمنع ادعاءات السوق من غير دليل.

قاعدة: مفيش «أول» ولا «وحيد» ولا «محدش بيعملها» في أي كلام للسوق أو لعبدالله
من غير فحص مكتوب. السكربت بيدور على الادعاءات دي، وبيرفض التسليم لو مفيش
دليل (لينك أو كلمة مصدر/فحص/بحث/تقرير/دليل) في نفس السطر أو السطرين اللي بعده.

الاستخدام:
    python3 check_claims.py FILE [FILE ...]

بيرجع ٠ لو عدّى، و١ لو فيه ادعاء من غير دليل.
"""
import argparse
import re
import sys

# .json خارج النطاق: ملفات داتا (issues.json/backlog.json) بتعيد كلام الوكلاء نفسه،
# فادعاء جوه عنوان issue مش ادعاء في كلام للسوق.
TEXT_EXT = {".md", ".txt", ".html", ".js", ".ts", ".tsx", ".jsx", ".csv", ".srt", ".vtt"}

CLAIMS = [
    (re.compile(r"أول\s+(تطبيق|واحد|شركة|منصة|حد|موقع)"), "ادعاء «أول»"),
    (re.compile(r"(ال)?وحيد(ة)?(\s|$|[،.:])"), "ادعاء «وحيد»"),
    (re.compile(r"محدش\s+بيعمل"), "ادعاء «محدش بيعملها»"),
    (re.compile(r"لا\s+مثيل"), "ادعاء «لا مثيل»"),
    (re.compile(r"الأفضل\s+في\s+مصر"), "ادعاء «الأفضل في مصر»"),
]

EVIDENCE = ("http", "مصدر", "مصادر", "فحص", "بحث", "تقرير", "دليل", "مقارنة", "وفق", "قياس")


def check(path):
    ext = "." + path.rsplit(".", 1)[-1].lower() if "." in path else ""
    if ext not in TEXT_EXT:
        return []
    with open(path, encoding="utf-8") as f:
        lines = f.read().splitlines()

    problems = []
    for i, line in enumerate(lines):
        for rx, why in CLAIMS:
            m = rx.search(line)
            if not m:
                continue
            window = " ".join(lines[i:i + 3]).lower()
            if any(e in window for e in EVIDENCE):
                continue
            problems.append(f"{why} من غير دليل — «{m.group(0).strip()}» (سطر {i + 1})")
    return problems


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("files", nargs="+")
    args = ap.parse_args()

    failed = 0
    for path in args.files:
        try:
            problems = check(path)
        except OSError as e:
            print(f"FAIL  {path}  — {e}")
            failed += 1
            continue
        if problems:
            failed += 1
            print(f"FAIL  {path}")
            for p in problems:
                print(f"  ✗ {p}")
        else:
            print(f"PASS  {path}")

    if failed:
        print(f"\n{failed} ملف فيه ادعاء من غير دليل. يا تجيب مصدره، يا تكتب «مش لاقي حد» بدل «محدش».")
        return 1
    print("\nمفيش ادعاء سوق من غير دليل.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
