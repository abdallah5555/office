#!/usr/bin/env python3
"""check_permissions.py — حارس جدول الصلاحيات.

بيتأكد إن كل دور في state.json ليه سطر صلاحيات كامل، وإن الجدول نفسه سليم.
لو رجع ١، يبقا فيه دور شغال من غير صلاحيات مكتوبة — وده ممنوع.

الاستخدام:
    python3 check_permissions.py ../state.json
"""
import json
import sys

FIELDS = ["read", "write", "publish", "forbidden", "risk"]
RISKS = {"منخفضة", "متوسطة", "عالية"}


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else "state.json"
    with open(path, encoding="utf-8") as f:
        state = json.load(f)

    roles = state.get("roles") or {}
    perms = (state.get("permissions") or {})
    table = perms.get("roles") or {}
    problems, warnings = [], []

    if not perms:
        problems.append("مفيش مفتاح permissions في state.json")
    for key in ("v", "at", "risk_levels", "global", "roles"):
        if key not in perms:
            problems.append(f"permissions ناقصه: {key}")

    for role in roles:
        row = table.get(role)
        if not row:
            problems.append(f"دور «{role}» من غير سطر صلاحيات")
            continue
        for f in FIELDS:
            if not str(row.get(f) or "").strip():
                problems.append(f"«{role}»: خانة {f} فاضية")
        if row.get("needs_review"):
            problems.append(f"«{role}»: سطر مؤقت (needs_review) — لازم يتكتب بالكامل")
        if row.get("risk") not in RISKS:
            problems.append(f"«{role}»: درجة خطر مش معروفة ({row.get('risk')})")
        if row.get("dept") is None:
            warnings.append(f"«{role}»: مش تابع لأي قسم")

    for role in table:
        if role not in roles:
            problems.append(f"سطر صلاحيات لدور مش موجود: «{role}»")

    g = perms.get("global") or {}
    for key in ("stop_and_escalate", "reject_and_log", "night_1_to_6", "no_contact"):
        if not g.get(key):
            problems.append(f"قواعد عامة ناقصة: {key}")

    # مفيش دور بياخد "كل حاجة" كتابة
    for role, row in table.items():
        w = str(row.get("write") or "")
        if w.strip() in {"كل حاجة", "*", "كل الملفات"}:
            problems.append(f"«{role}»: كتابة على «كل حاجة» — لازم تتحدد")

    for w in warnings:
        print(f"  ! {w}")
    if problems:
        print(f"FAIL  {path}")
        for p in problems:
            print(f"  ✗ {p}")
        print(f"\n{len(problems)} مخالفة في جدول الصلاحيات.")
        return 1
    print(f"PASS  {path}  ({len(table)} دور، كلهم بصلاحيات مكتوبة)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
