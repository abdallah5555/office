#!/usr/bin/env python3
"""check_publish.py — «اتنشر» مش بتتقال غير لما اللي الموقع بيخدمه يتشاف ويتقارن.

بيقرا صفحة الموقع من برّه (زي ما أي حد بيشوفها)، وبيدوّر على اسم ملف الجافاسكريبت
اللي الصفحة بتحمّله — ده بيبقى فيه بصمة المحتوى. بعد كده بيقارنها بالبصمة اللي
البناء الجديد طلعها:

  نفس البصمة        → الموقع بيخدم البناء الجديد (اتنشر)
  بصمة مختلفة       → الموقع لسه على بناء قديم (متنشرش)
  مفيش بصمة في الصفحة → مش قادر أحكم، ومش بقول نضيف

الاستخدام:
    python3 check_publish.py --url https://zewoo.pages.dev/ --built-dir dist
    python3 check_publish.py --url https://zewoo.pages.dev/ --expect "نص لازم يظهر"

بيرجع: ٠ = متطابق/النص موجود، ١ = مش متطابق، ٢ = مشفتش الصفحة أو مش قادر أحكم.
"""
import argparse
import glob
import os
import re
import sys
import urllib.parse
import urllib.request

MIN_HTML = 3000
BUNDLE = re.compile(r"/_expo/static/js/web/(entry-[0-9a-f]+\.js)", re.I)
ASSET_ANY = re.compile(r"/_expo/static/js/web/([A-Za-z0-9_.-]+\.js)")


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "check_publish/1.0"})
    with urllib.request.urlopen(req, timeout=25) as r:
        body = r.read().decode("utf-8", "replace")
        return r.status, r.geturl(), body


def served_bundles(html):
    return sorted(set(ASSET_ANY.findall(html)))


def built_bundles(path):
    pat = os.path.join(path, "**", "entry-*.js")
    return sorted({os.path.basename(p) for p in glob.glob(pat, recursive=True)})


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", required=True)
    ap.add_argument("--built-dir", default=None, help="مجلد البناء اللي طلع جديد (dist)")
    ap.add_argument("--bundle", default=None, help="اسم ملف الجافاسكريبت من البناء، لو مش عندك المجلد")
    ap.add_argument("--expect", default=None, help="نص لازم يكون موجود في الصفحة")
    args = ap.parse_args()

    try:
        status, final, html = fetch(args.url)
    except Exception as e:
        print(f"مشفتش الصفحة: {e}")
        print("الحكم: مش بقول نضيف — الصفحة ما وصلتش أصلًا.")
        return 2

    if status != 200 or len(html) < MIN_HTML:
        print(f"الصفحة ردّت {status} وحجمها {len(html)} حرف — أقل من {MIN_HTML}.")
        print("الحكم: مشفتش الصفحة اللي المفروض أفحصها، ومش بقول نضيف.")
        return 2

    want_path = urllib.parse.urlsplit(args.url).path.rstrip("/") or "/"
    got_path = urllib.parse.urlsplit(final).path.rstrip("/") or "/"
    if want_path != got_path:
        print(f"طلبت {want_path} ورجعلي {got_path} — الصفحة اللي رجعت مش اللي طلبتها.")
        print("الحكم: مشفتش الصفحة اللي المفروض أفحصها، ومش بقول نضيف.")
        return 2

    # كاناري: نطلب مسار مش موجود. لو رجّع نفس الصفحة بالبايت، يبقى المسار اللي
    # طلبته هو كمان صفحة مش موجودة، ومش هنقول «اتنشر» على صفحة مش حقيقية.
    if want_path != "/":
        parts = urllib.parse.urlsplit(final)
        canary = urllib.parse.urlunsplit((parts.scheme, parts.netloc,
                                          "/__cp_canary_7f3d", "", ""))
        try:
            _, _, chtml = fetch(canary)
        except Exception:
            chtml = None
        if chtml is not None and " ".join(chtml.split()) == " ".join(html.split()):
            print(f"الصفحة اللي رجعت مطابقة بالحرف لصفحة مش موجودة ({canary}) — المسار مش موجود.")
            print("الحكم: مشفتش صفحة حقيقية، ومش بقول اتنشر.")
            return 2

    live = served_bundles(html)
    print(f"الموقع: {final}")
    print(f"الصفحة اتقريت: {len(html)} حرف، {status}")
    print(f"اللي بيتخدم دلوقتي: {', '.join(live) if live else 'مفيش ملفات جافاسكريبت معروفة'}")
    print("(الصفحة دي هيكل تطبيق بيتبني في المتصفح، فالحكم هنا على بصمة البناء. "
          "النص الظاهر بيتشاف بالفحص البصري visual_check.mjs.)")

    built = []
    if args.built_dir:
        if not os.path.isdir(args.built_dir):
            print(f"مجلد البناء مش موجود: {args.built_dir}")
            return 2
        built = built_bundles(args.built_dir)
    if args.bundle:
        built = [args.bundle]

    problems = []
    if args.expect and args.expect not in html:
        problems.append(f"النص «{args.expect}» مش موجود في الصفحة اللي الموقع بيخدمها")

    verdict_unclear = False
    if built:
        print(f"البناء الجديد: {', '.join(built)}")
        same = bool(set(live) & set(built))
        if not same:
            problems.append("بصمة البناء الجديد مش موجودة في الصفحة — الموقع لسه على بناء قديم")
    else:
        verdict_unclear = True

    if problems:
        for p in problems:
            print(f"✗ {p}")
        print("\nالحكم: متنشرش. الأخضر في Actions مش دليل.")
        return 1
    if verdict_unclear:
        print("\nالحكم: مش قادر أحكم — مفيش بصمة بناء ولا نص متوقع. "
              "هات --built-dir أو --bundle أو --expect.")
        return 2
    print("\nالحكم: الموقع بيخدم البناء الجديد.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
