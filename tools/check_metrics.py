#!/usr/bin/env python3
"""check_metrics.py — حارس القياس: رقم واحد لكل موظف، بقيمته وتاريخه.

القواعد:
  ١. كل دور ليه رقم واحد مسمّى.
  ٢. ممنوع رقم من غير تاريخ (value من غير at = مخالفة).
  ٣. ممنوع تاريخ في المستقبل.
  ٤. رقم ثابت ٢١ يوم أو أكتر من غير تفسير مكتوب = تحذير.
  ٥. دور من غير رقم مسجل = ناقص (بيتعدّ، مش مخالفة).

بيحفظ تاريخ الأرقام في ops/metrics-history.json عشان يقدر يشوف الثبات.

الاستخدام:
    python3 check_metrics.py ../state.json [--write-history]
"""
import json
import os
import sys
from datetime import datetime, timedelta, timezone

CAIRO = timezone(timedelta(hours=2))
HIST = "ops/metrics-history.json"
CONST_DAYS = 21
EXPLAIN = ("مقصود", "طبيعي", "ثابت", "بطيء", "موسمي")


def parse_ts(v):
    if not v:
        return None
    try:
        return datetime.fromisoformat(str(v).replace("Z", "+00:00"))
    except ValueError:
        return None


def main():
    path = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("-") else "state.json"
    write_hist = "--write-history" in sys.argv
    state = json.load(open(path, encoding="utf-8"))
    roles = state.get("roles") or {}
    now = datetime.now(CAIRO)

    problems, warnings, missing, measured = [], [], [], []
    for role, info in roles.items():
        m = info.get("metric") or {}
        name = str(m.get("name") or "").strip()
        if not name:
            problems.append(f"«{role}»: مفيش اسم للرقم اللي بيتقاس")
            continue
        value, at = m.get("value"), parse_ts(m.get("at"))
        if value is None:
            missing.append(f"«{role}»: {name} — مفيش رقم مسجل")
            continue
        if at is None:
            problems.append(f"«{role}»: رقم ({value}) من غير تاريخ")
            continue
        if at > now + timedelta(minutes=10):
            problems.append(f"«{role}»: تاريخ الرقم في المستقبل ({m.get('at')})")
            continue
        measured.append((role, name, value, at, str(m.get("note") or "")))

    # تاريخ الأرقام: الثبات ٢١ يوم
    hist = []
    if os.path.exists(HIST):
        hist = json.load(open(HIST, encoding="utf-8")).get("rows", [])
    rows = [r for r in hist]
    today = now.date().isoformat()
    for role, name, value, at, note in measured:
        if not any(r["role"] == role and r["date"] == today for r in rows):
            rows.append({"date": today, "role": role, "value": value})
        same = sorted([r for r in rows if r["role"] == role and r["value"] == value], key=lambda r: r["date"])
        if same:
            span = (now.date() - datetime.fromisoformat(same[0]["date"]).date()).days
            if span >= CONST_DAYS and not any(w in note for w in EXPLAIN):
                warnings.append(f"«{role}»: الرقم ثابت على {value} بقاله {span} يوم من غير تفسير")

    print(f"أدوار: {len(roles)} · مقيسين: {len(measured)} · ناقصين: {len(missing)}")
    for m in missing:
        print(f"  · {m}")
    for w in warnings:
        print(f"  ! {w}")
    for p in problems:
        print(f"  ✗ {p}")

    if write_hist:
        os.makedirs("ops", exist_ok=True)
        json.dump({"updated_at": now.replace(microsecond=0).isoformat(), "rows": rows},
                  open(HIST, "w", encoding="utf-8"), ensure_ascii=False, indent=2)

    if problems:
        print(f"\n{len(problems)} مخالفة قياس. الأرقام دي مش تنفع تتحسب.")
        return 1
    if missing:
        print("\nكل دور لازم رقم بتاريخ. اللي فوق دول لسه من غير رقم.")
        return 0
    print("PASS  كل دور ليه رقم بتاريخ")
    return 0


if __name__ == "__main__":
    sys.exit(main())
