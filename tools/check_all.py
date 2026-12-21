#!/usr/bin/env python3
"""check_all.py — أمر واحد بيشغّل كل الحواجز قبل التسليم.

الاستخدام:
    python3 check_all.py --state state.json المخرجات...

بيشغّل:
  - check_delivery.py: الملف المكرر بالبايت، اسم البراند الغلط، النص المكسور، الرقم بتِلدة.
  - check_claims.py: ادعاءات السوق («أول»، «وحيد»، «محدش بيعملها») من غير دليل.
  - check_state.py (لو --state): مخارج من غير لينك، ودور «شغال» حالته قديمة.

بيرجع ٠ لو كله عدّى، و١ لو فيه حاجة وقفت التسليم.
"""
import argparse
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))


def run(script, args):
    path = os.path.join(HERE, script)
    print(f"\n--- {script} ---")
    res = subprocess.run([sys.executable, path] + args, text=True, capture_output=True)
    out = (res.stdout or "").strip()
    if res.stderr.strip():
        out += "\n" + res.stderr.strip()
    print(out)
    return res.returncode


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("files", nargs="*")
    ap.add_argument("--state", default=None, help="مسار state.json لفحص صفحة المكتب")
    ap.add_argument("--ledger", default=None, help="ليدجر check_delivery")
    args = ap.parse_args()

    failures = []

    if args.files:
        delivery_args = list(args.files)
        if args.ledger:
            delivery_args += ["--ledger", args.ledger]
        if run("check_delivery.py", delivery_args) != 0:
            failures.append("التسليم (check_delivery)")
        if run("check_claims.py", list(args.files)) != 0:
            failures.append("ادعاءات السوق (check_claims)")
    else:
        print("مفيش ملفات للتسليم، اتخطى فحص الملفات.")

    if args.state:
        if run("check_state.py", [args.state]) != 0:
            failures.append("صفحة المكتب (check_state)")

    print("\n" + "=" * 40)
    if failures:
        print("النتيجة: التسليم موقوف — " + "، ".join(failures))
        return 1
    print("النتيجة: كله عدّى. الباقي بعينك: افتح الحاجة على الموبايل وشوف اللقطة بتوري اللي بتدّعي عليه.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
