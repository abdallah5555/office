#!/usr/bin/env python3
"""check_backlog.py — اتساق issues.json مع backlog.json + المهام الواقفة.

بيمسك الحالات اللي بتضيّع شغل:
  A. مخرج (done) في issue ومش موجود في أي طابور.
  B. مهمة «خلصت» من غير لينك أو وقت.
  C. مهمة «مراجعة» من غير لينك مخرج.
  D. مهمة «شغالة» أو «مراجعة» من غير أي دليل جديد بقالها أكتر من ٢٤ ساعة.
  E. نفس الـtask-id في أكتر من طابور.
  F. طابور باسم وكيل مش معروف.
  G. issue نوعه «task» ورقمه مش مسجل في أي طابور.
  H. مهمة بتشاور على issue مش موجود.
  I. وقت خلاص في المستقبل.

الاستخدام:
    python3 check_backlog.py            # تقرير
    python3 check_backlog.py --strict   # يرجع ١ لو فيه أي مخالفة (للحواجز)
"""
import json
import sys
from datetime import datetime, timedelta, timezone

CAIRO = timezone(timedelta(hours=2))
STALE = timedelta(hours=24)


def parse_ts(v):
    if not v:
        return None
    try:
        return datetime.fromisoformat(str(v).replace("Z", "+00:00"))
    except ValueError:
        return None


def main():
    strict = "--strict" in sys.argv
    b = json.load(open("backlog.json", encoding="utf-8"))
    issues = json.load(open("issues.json", encoding="utf-8"))
    agents = b.get("agents") or {}
    now = datetime.now(CAIRO)

    tasks, seen_ids = {}, {}
    problems, warnings = [], []
    for owner, lst in (b.get("queues") or {}).items():
        if owner != "غير معروف" and owner not in agents and owner not in (b.get("agentNames") or {}):
            problems.append(f"F. طابور باسم وكيل مش معروف: {owner} ({len(lst)} مهمة)")
        for t in lst:
            tid = t.get("id")
            tasks.setdefault(tid, []).append((owner, t))
            seen_ids.setdefault(tid, 0)
            seen_ids[tid] += 1

    unowned = (b.get("queues") or {}).get("غير معروف") or []
    if unowned:
        warnings.append("W. %d مهمة من غير صاحب في طابور «غير معروف»: %s" % (
            len(unowned), "، ".join(str(t.get("id")) for t in unowned)))

    issue_numbers = {i.get("number") for i in issues}
    issue_by_task = {}
    for tid, entries in tasks.items():
        for _owner, t in entries:
            if t.get("status") == "done" and t.get("review_status") != "approved":
                problems.append(f"J. «{tid}» خلصت من غير قرار مراجع (review_status = {t.get('review_status')})")

    for i in issues:
        if i.get("task_id"):
            issue_by_task.setdefault(i["task_id"], []).append(i)

    for tid, n in seen_ids.items():
        if n > 1:
            problems.append(f"E. المهمة «{tid}» متكررة في {n} طابور")

    for tid, entries in tasks.items():
        for owner, t in entries:
            st = t.get("status")
            if st == "done":
                if not str(t.get("link") or "").startswith("http") or not t.get("done_at"):
                    problems.append(f"B. «{tid}» خلصت من غير لينك/وقت")
            if st == "review" and not str(t.get("link") or "").startswith("http"):
                problems.append(f"C. «{tid}» في المراجعة من غير لينك مخرج")
            if st in ("working", "review"):
                stamps = [parse_ts(t.get("done_at"))] + [parse_ts(i.get("created_at")) for i in issue_by_task.get(tid, [])]
                stamps = [s for s in stamps if s]
                last = max(stamps) if stamps else None
                if last is None:
                    warnings.append(f"D. «{tid}» {st} من غير أي دليل مسجل")
                elif now - last > STALE:
                    h = (now - last).total_seconds() / 3600
                    warnings.append(f"D. «{tid}» {st} وآخر دليل بقاله {h:.0f} ساعة")
            at = parse_ts(t.get("done_at"))
            if at and at > now + timedelta(minutes=10):
                problems.append(f"I. «{tid}» وقت خلاصه في المستقبل: {t.get('done_at')}")
            if t.get("issue") and t["issue"] not in issue_numbers:
                problems.append(f"H. «{tid}» بيشاور على issue #{t['issue']} مش موجود")

    for i in issues:
        if i.get("kind") == "done" and i.get("task_id") and i["task_id"] not in tasks:
            problems.append(f"A. مخرج issue #{i['number']} لمهمة «{i['task_id']}» مش موجودة في أي طابور")
        if i.get("kind") == "task" and i.get("task_id") and i["task_id"] not in tasks:
            problems.append(f"G. مهمة مطلوبة في issue #{i['number']} («{i['task_id']}») مش مسجلة في أي طابور")

    print(f"طوابير: {len(b.get('queues') or {})} · مهام: {len(tasks)} · issues: {len(issues)}")
    for w in warnings:
        print(f"  ! {w}")
    for p in problems:
        print(f"  ✗ {p}")
    if not problems and not warnings:
        print("PASS  issues وbacklog متسقين، ومفيش مهام واقفة")
        return 0
    print(f"\nمخالفات: {len(problems)} · تحذيرات: {len(warnings)}")
    return 1 if (strict and problems) else 0


if __name__ == "__main__":
    sys.exit(main())
