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
    ap.add_argument("--issue-title", default=None, help="عنوان الـissue اللي هيتفتح")
    ap.add_argument("--publish-url", default=None, help="لينك الموقع اللي المفروض يتأكد إنه اتنشر")
    ap.add_argument("--publish-dir", default=None, help="مجلد البناء الجديد (dist) للمقارنة")
    ap.add_argument("--publish-expect", default=None, help="نص لازم يظهر على الموقع")
    ap.add_argument("--issue-body", default=None, help="ملف جسم الـissue")
    ap.add_argument("--url", default=None, help="لينك الصفحة لفحص النص المقطوع")
    ap.add_argument("--number-context", type=int, default=None,
                    help="عدد السطور اللي بعد الرقم اللي بيتدور فيها على سنده")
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
        number_args = list(args.files)
        if args.number_context is not None:
            number_args += ["--context", str(args.number_context)]
        if run("number_source_guard.py", number_args) != 0:
            failures.append("أرقام من غير سند (number_source_guard)")
        sql_files = [f for f in args.files if f.lower().endswith(".sql")]
        if sql_files:
            if run("check_sql.py", sql_files) != 0:
                failures.append("SQL (check_sql)")
        else:
            print("\n--- check_sql.py ---\nمفيش ملفات .sql — اتخطى.")
        if run("banned_values.py", list(args.files)) != 0:
            failures.append("قيم قديمة (banned_values)")
    else:
        print("مفيش ملفات للتسليم، اتخطى فحص الملفات.")

    print("\n--- check_backlog.py ---")
    bl_path = os.path.join(os.path.dirname(HERE), "backlog.json")
    if os.path.exists(bl_path):
        if run("check_backlog.py", [bl_path, "--strict"]) != 0:
            failures.append("طابور المهام (check_backlog)")
    print("\n--- check_sync.py ---")
    if run("check_sync.py", []) != 0:
        failures.append("مزامنة issues/backlog (check_sync)")
    print("\n--- check_metrics.py ---")
    if run("check_metrics.py", []) != 0:
        failures.append("القياس (check_metrics)")

    if args.state:
        if run("check_state.py", [args.state]) != 0:
            failures.append("صفحة المكتب (check_state)")

    if args.url:
        scanner = None
        for name in ("visual_check.mjs", "visual-check.mjs", "visual_check.py"):
            cand = os.path.join(HERE, name)
            if os.path.exists(cand):
                scanner = cand
                break
        print("\n--- الفحص البصري ---")
        if scanner is None:
            print("تحذير: الفحص البصري مش متاح — مفيش سكربت جنب check_all. "
                  "النص المقطوع على 320 و390 مش بيتفحص لحد ما يتحط.")
        else:
            cmd = ([sys.executable, scanner] if scanner.endswith(".py") else ["node", scanner])
            res = subprocess.run(cmd + ["--url", args.url, "--widths", "320,390"],
                                 text=True, capture_output=True)
            print((res.stdout or "").strip())
            if res.returncode != 0:
                failures.append("النص المقطوع (الفحص البصري)")

    if args.publish_url:
        if run("check_publish.py", ["--url", args.publish_url] + (["--built-dir", args.publish_dir] if args.publish_dir else []) + (["--expect", args.publish_expect] if args.publish_expect else [])) != 0:
            failures.append("النشر (check_publish)")

    if args.issue_title or args.issue_body:
        if not (args.issue_title and args.issue_body):
            print("\n--- check_issue.py ---")
            print("FAIL  لازم --issue-title و--issue-body مع بعض")
            failures.append("صيغة الـissue (check_issue)")
        elif run("check_issue.py", ["--title", args.issue_title, "--body-file", args.issue_body]) != 0:
            failures.append("صيغة الـissue (check_issue)")

    print("\n" + "=" * 40)
    if failures:
        print("النتيجة: التسليم موقوف — " + "، ".join(failures))
        return 1
    print("النتيجة: كله عدّى. الباقي بعينك: افتح الحاجة على الموبايل وشوف اللقطة بتوري اللي بتدّعي عليه.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

