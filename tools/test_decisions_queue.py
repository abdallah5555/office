#!/usr/bin/env python3
"""test_decisions_queue.py — بيتأكد إن فلتر القرارات بيمسك الاختبار وميسقطش قرار حقيقي.

بيشغّل الحالات اللي اتفقنا عليها:
  - «z» (عنوان حرفين) → يتخطى.
  - كاتبه «اختبار» → يتخطى.
  - عليه علامة test → يتخطى.
  - «اختبار التطبيق قبل الإطلاق» من عبدالله → يتكتب وبيتعلم «محتاج مراجعة».
  - قرار عادي → يتكتب عادي.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import decisions_queue as dq  # noqa: E402

CASES = [
    ({"title": "z", "answer": "w", "by": "عبدالله"}, "test"),
    ({"title": "اختبار قفل مسار الكتابة — يتشال", "by": "اختبار"}, "test"),
    ({"title": "", "by": "عبدالله"}, "test"),
    ({"title": "قرار حقيقي", "by": "عبدالله", "test": True}, "test"),
    ({"title": "قرار حقيقي", "by": "عبدالله", "tags": ["test"]}, "test"),
    ({"title": "اختبار التطبيق قبل الإطلاق", "by": "عبدالله"}, "review"),
    ({"title": "تجربة أول محل", "by": "عبدالله"}, "review"),
    ({"title": "نشتري دومين .com للشركة", "answer": "نعم", "by": "عبدالله"}, "ok"),
    ({"title": "نوقف قسم التطوير أسبوع", "by": "Abdallah"}, "ok"),
]


def main():
    bad = 0
    for item, want in CASES:
        got, why = dq.classify(item)
        if got != want:
            bad += 1
            print(f"FAIL  متوقع {want} وطلع {got} — {item.get('title')!r} / {item.get('by')!r} ({why})")
    print(f"النتيجة: {len(CASES) - bad}/{len(CASES)} حالة عدّت")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
