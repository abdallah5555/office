#!/usr/bin/env python3
"""build_tasklog.py — سجل خطوات كل مهمة، ومكان الإكمال.

بيقرا backlog.json (الطوابير) وissues.json (الأدلة) ويطلّع:
  ops/task-log.md    — مقروء: كل مهمة، خطواتها، آخر دليل، ومنين تكمل
  ops/task-log.json  — نفس الحاجة للماكينات

قاعدة السجل: الخطوة لازم يكون ليها دليل (issue أو لينك). مفيش «تم» من غير دليل.
ومكان الإكمال = آخر دليل مسجل، مش إعادة من الأول.

الاستخدام:
    python3 build_tasklog.py            # يكتب الملفين
    python3 build_tasklog.py --dry-run  # يطبع ملخص وخلاص
"""
import json
import sys
from datetime import datetime, timedelta, timezone

CAIRO = timezone(timedelta(hours=2))
STATUS_AR = {"open": "مفتوحة", "working": "شغالة", "review": "مراجعة", "done": "خلصت"}


def parse_ts(v):
    if not v:
        return None
    try:
        return datetime.fromisoformat(str(v).replace("Z", "+00:00"))
    except ValueError:
        return None


def main():
    dry = "--dry-run" in sys.argv
    b = json.load(open("backlog.json", encoding="utf-8"))
    issues = json.load(open("issues.json", encoding="utf-8"))
    agents = b.get("agents") or {}
    names = b.get("agentNames") or {}

    by_task = {}
    for i in issues:
        tid = i.get("task_id")
        if tid:
            by_task.setdefault(tid, []).append(i)

    log = {"generated_at": datetime.now(CAIRO).replace(microsecond=0).isoformat(),
           "source": ["backlog.json", "issues.json"], "roles": []}

    for owner, tasks in (b.get("queues") or {}).items():
        role = agents.get(owner) or ("غير معروف" if owner == "غير معروف" else names.get(owner, owner))
        role_rows = []
        for t in tasks:
            ev = sorted(by_task.get(t.get("id"), []), key=lambda x: str(x.get("created_at") or ""))
            steps = []
            for e in ev:
                steps.append({
                    "at": e.get("created_at"),
                    "issue": e.get("number"),
                    "kind": e.get("kind"),
                    "link": e.get("link"),
                    "note": (e.get("title") or "")[:90],
                })
            queue_link = t.get("link")
            if queue_link and not any(s.get("link") == queue_link for s in steps):
                steps.append({"at": t.get("done_at"), "issue": t.get("issue"),
                              "kind": "queue", "link": queue_link, "note": "مخرج مسجل في الطابور"})
            last = steps[-1] if steps else None
            row = {
                "role": role,
                "owner": owner,
                "id": t.get("id"),
                "title": t.get("title"),
                "status": t.get("status"),
                "steps": steps,
                "last_evidence_at": (last or {}).get("at"),
                "last_evidence_link": (last or {}).get("link"),
                "resume_from": None,
            }
            if t.get("status") != "done":
                if last:
                    row["resume_from"] = "آخر دليل: %s%s — يكمّل من هنا، مش من الأول" % (
                        (last.get("link") or ("issue #%s" % last.get("issue"))), "")
                else:
                    row["resume_from"] = "مفيش أي دليل مسجل — أول خطوة لسه مااتسجلتش"
            role_rows.append(row)
        log["roles"].append({"role": role, "owner": owner, "tasks": role_rows})

    total = sum(len(r["tasks"]) for r in log["roles"])
    print("مهام:", total, "· أدوار/طوابير:", len(log["roles"]))
    if dry:
        for r in log["roles"]:
            print("-", r["role"], len(r["tasks"]))
        return

    lines = ["# سجل المهام — خطوات ومكان الإكمال", "",
             "مولّد من `backlog.json` + `issues.json` في %s (توقيت القاهرة)." % log["generated_at"],
             "كل خطوة ليها دليل (issue أو لينك). المهمة اللي وقفت بتكمّل من آخر دليل مسجل، مش من الأول.", ""]
    for r in log["roles"]:
        lines.append("## %s — %d مهمة" % (r["role"], len(r["tasks"])))
        lines.append("")
        lines.append("| المهمة | الحالة | خطوات مسجلة | آخر دليل | يكمّل منين |")
        lines.append("|---|---|---|---|---|")
        for t in r["tasks"]:
            last = t["last_evidence_link"] or "—"
            steps = len(t["steps"])
            resume = t["resume_from"] or "خلصت — مقفولة بدليل"
            lines.append("| %s (`%s`) | %s | %d | %s | %s |" % (
                (t["title"] or "")[:60], t["id"], STATUS_AR.get(t["status"], t["status"]), steps, last, resume))
        lines.append("")

    open("ops/task-log.json", "w", encoding="utf-8").write(json.dumps(log, ensure_ascii=False, indent=2) + "\n")
    open("ops/task-log.md", "w", encoding="utf-8").write("\n".join(lines))
    print("اتكتب: ops/task-log.md + ops/task-log.json")


if __name__ == "__main__":
    main()
