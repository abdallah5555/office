#!/usr/bin/env python3
"""check_state.py — فحص ميكانيكي لصفحة المكتب قبل أي كتابة في state.json.

بيمنع نوعين من الكسور اللي حصلت فعلًا:
  ١. مخرج من غير لينك إثبات (قاعدة: من غير لينك مش هيتسجل).
  ٢. حالة «شغال» على دور آخر مخرج له من ساعات (قاعدة: الحالة بتتحسب من آخر مخرج،
     آخر مخرج خلال ساعتين = بيشتغل، أقدم = ساكت من X).

الاستخدام:
    python3 check_state.py state.json [--now 2026-12-21T16:38:00Z]

بيرجع ٠ لو عدّى، و١ لو فيه مخالفة.
"""
import argparse
import json
import os
import re
import sys
from datetime import datetime, timezone, timedelta

WORKING = {"working", "شغال", "بيشتغل"}
STALE_AFTER = timedelta(hours=2)
FRESH_FOR = timedelta(hours=6)


def parse_ts(value):
    if not isinstance(value, str) or not value.strip():
        return None
    s = value.strip().replace("Z", "+00:00")
    try:
        dt = datetime.fromisoformat(s)
    except ValueError:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("path")
    ap.add_argument("--now", default=None, help="ISO timestamp للوقت اللي بتحسب منه (افتراضيًا: updated_at)")
    args = ap.parse_args()

    with open(args.path, encoding="utf-8") as f:
        state = json.load(f)

    updated = parse_ts(state.get("updated_at"))
    now = parse_ts(args.now) if args.now else updated
    if now is None:
        print("FAIL  state.json من غير updated_at صالح")
        return 1

    problems = []
    warnings = []

    # ١) كل مخرج له لينك
    for i, d in enumerate(state.get("deliverables", [])):
        link = (d.get("link") or "").strip()
        if not link.startswith("http"):
            problems.append(f"مخرج من غير لينك: «{d.get('title', '?')}» ({d.get('dept', '?')}, {d.get('at', '?')})")

    # ٢) تواريخ المخارج في الماضي ومقروءة
    for d in state.get("deliverables", []):
        at = parse_ts(d.get("at"))
        if at is None:
            problems.append(f"مخرج بتاريخ مش مقروء: «{d.get('title', '?')}» — {d.get('at')}")
        elif at > now + timedelta(minutes=10):
            problems.append(f"مخرج بتاريخ في المستقبل: «{d.get('title', '?')}» — {d.get('at')}")

    # ٣) «شغال» لازم معاه وقت قريب
    for role, info in (state.get("roles") or {}).items():
        status = str(info.get("status", "")).strip().lower()
        if status not in WORKING:
            continue
        ts = parse_ts(info.get("updated_at"))
        if ts is None:
            problems.append(f"دور «{role}» مكتوب شغال من غير وقت")
            continue
        age = now - ts
        if age > STALE_AFTER:
            hours = age.total_seconds() / 3600
            problems.append(
                f"دور «{role}» مكتوب شغال وآخر تحديث له {hours:.1f} ساعة "
                f"({info.get('updated_at')}) — المفروض «ساكت من {info.get('updated_at')}»")

    # ٤) مخارج مكررة
    seen = {}
    for d in state.get("deliverables", []):
        key = ((d.get("title") or "").strip(), (d.get("link") or "").strip())
        if key in seen:
            warnings.append(f"مخرج مكرر: «{key[0]}»")
        seen[key] = True

    # ٥) state.json قديم عن الوقت الحقيقي
    real_now = parse_ts(args.now) or datetime.now(timezone.utc)
    if updated is not None and real_now - updated > FRESH_FOR:
        problems.append("state.json قديم: آخر تحديث %s وفات عليه %.1f ساعة"
                        % (state.get("updated_at"), (real_now - updated).total_seconds() / 3600))

    # ٦) عدد الأدوار ميوصلش أقل من team.md
    team_path = os.path.join(os.path.dirname(os.path.abspath(args.path)), "team.md")
    if os.path.exists(team_path):
        with open(team_path, encoding="utf-8") as f:
            team_roles = set(re.findall(r"\(`([a-z0-9-]+)`\)", f.read()))
        missing = team_roles - set((state.get("roles") or {}).keys())
        if missing:
            problems.append("state.json ناقص أدوار موجودة في team.md: %s" % "، ".join(sorted(missing)))

    # ٧) لينك واحد لمخرج واحد، وكل توقيت بتوقيت القاهرة
    links = {}
    for d in state.get("deliverables", []):
        link = (d.get("link") or "").strip()
        if link:
            links.setdefault(link, []).append(d.get("title") or "?")
        at = str(d.get("at") or "")
        if at.endswith("Z") or at.endswith("+00:00"):
            problems.append("توقيت مش بتوقيت القاهرة: «%s» — %s" % (d.get("title", "?"), at))
    for link, titles in links.items():
        if len(titles) > 1:
            problems.append("لينك واحد لأكتر من مخرج (%d): %s" % (len(titles), link))

    # ٨) مهمة في «مراجعة» لازم معاها لينك مخرج
    for _role, _info in (state.get("roles") or {}).items():
        for _t in (_info.get("tasks") or []):
            if str(_t.get("status")) == "review" and not str(_t.get("link") or "").startswith("http"):
                problems.append("مهمة «%s» في المراجعة من غير لينك مخرج" % _t.get("id"))

    for w in warnings:
        print(f"  ! {w}")
    if problems:
        print(f"FAIL  {args.path}")
        for p in problems:
            print(f"  ✗ {p}")
        print(f"\n{len(problems)} مخالفة. مفيش كتابة في state.json قبل ما يتصلحوا.")
        return 1

    print(f"PASS  {args.path}  ({len(state.get('deliverables', []))} مخرج، "
          f"{len(state.get('roles') or {})} دور)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
