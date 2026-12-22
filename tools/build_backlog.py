#!/usr/bin/env python3
"""build_backlog.py — backlog.json بيتولد من issues.json. مفيش كتابة بإيد.

    python3 build_backlog.py [--dry-run]

issues.json هو المصدر الوحيد للمهام وحالتها. أي مهمة في issues لازم تظهر هنا،
وأي مهمة هنا لازم يكون لها issue. الفحص في check_sync.py.
"""
import argparse, json, os, re, sys
from datetime import datetime, timedelta, timezone

CAIRO = timezone(timedelta(hours=2))
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DEFAULT_ACC = ["المخرج منشور وله لينك يتفتح، ومكتوب إيه اللي بقى صح في الدنيا عشان نقول خلصت."]
KEEP = ("bounced_by", "bounce_reason", "priority", "needs", "pre_review_rule",
        "reviewed_at", "competitor_kind", "output_shared", "hold_done")


def load(path, default):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


def to_cairo(value):
    if not value:
        return value
    try:
        dt = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except ValueError:
        return value
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=CAIRO)
    return dt.astimezone(CAIRO).replace(microsecond=0).isoformat()


def clamp(value):
    """مفيش وقت في المستقبل — أقصى حاجة «دلوقتي»."""
    now = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    out = to_cairo(value)
    if not out:
        return to_cairo(now)
    return to_cairo(now) if out > to_cairo(now) else out


def arabic_title(task_id, body, old_title):
    if old_title and re.search(r"[\u0600-\u06FF]", old_title):
        return old_title
    line = (body or "").strip().split("\n")[0]
    line = re.sub(r"\*\*|__|`+|^#+\s*", "", line).strip()
    for sep in ("：", ":", "،", "."):
        i = line.find(sep)
        if 12 < i < 90:
            line = line[:i]
            break
    line = line.strip()
    if re.search(r"[\u0600-\u06FF]", line):
        return line if len(line) <= 70 else line[:70].rsplit(" ", 1)[0] + "…"
    return task_id


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()
    issues = load(os.path.join(ROOT, "issues.json"), [])
    old = load(os.path.join(ROOT, "backlog.json"), {})
    old_tasks, old_owner = {}, {}
    for a, q in (old.get("queues") or {}).items():
        for t in q:
            old_tasks[t["id"]] = t
            old_owner[t["id"]] = a
    owners_doc = load(os.path.join(ROOT, "ops", "task-owners.json"), {})
    role2agent = {v: k for k, v in (old.get("agents") or {}).items()}
    owner_from_file = {}
    for tid, info in (owners_doc.get("owners") or {}).items():
        ag = role2agent.get(info.get("role"))
        if ag:
            owner_from_file[tid] = ag

    per_task = {}
    for it in issues:
        tid = it.get("task_id")
        if not tid or str(tid).startswith("agent-"):
            continue
        per_task.setdefault(tid, []).append(it)
    queues, unknown = {}, []
    for tid, its in per_task.items():
        its.sort(key=lambda x: x.get("created_at") or "")
        last, prev = its[-1], dict(old_tasks.get(tid) or {})
        kinds = [x.get("kind") for x in its]
        agent = (last.get("agent")
                 or next((x.get("agent") for x in reversed(its) if x.get("agent")), None)
                 or (old_owner.get(tid) if old_owner.get(tid) not in (None, "غير معروف") else None)
                 or owner_from_file.get(tid))
        if not agent:
            unknown.append(tid)
            agent = "غير معروف"
        link = next((x.get("link") for x in reversed(its) if x.get("link")), prev.get("link"))
        if link and not str(link).startswith("http"):
            link = None
        status = prev.get("status", "open")
        if kinds and kinds[-1] == "bounce":
            status = "working"
            prev["bounced_by"] = "office"
        elif "reviewed" in kinds:
            status = "done"
        elif prev.get("bounced_by"):
            status = "working"
        elif "done" in kinds:
            if not link:
                status = "working"
                prev.setdefault("needs", "المخرج مش لينك — محتاج دليل يتفتح")
            else:
                status = "done" if prev.get("pre_review_rule") else "review"
        elif "task" in kinds:
            status = "open"
        when = next((x.get("when") for x in reversed(its) if x.get("when")), prev.get("done_at"))
        t = {"id": tid,
             "title": arabic_title(tid, last.get("body"), prev.get("title")),
             "status": status, "link": link, "done_at": clamp(when),
             "issue": last.get("number"),
             "generation": len([x for x in its if x.get("kind") in ("done", "reviewed")]) or 1,
             "acceptance": prev.get("acceptance") or DEFAULT_ACC,
             "why": prev.get("why") or "اتفتحت من issue رقم %s" % last.get("number"),
             "sources": prev.get("sources") or ["https://github.com/abdallah5555/office/issues/%s" % last.get("number")]}
        for k in KEEP:
            if prev.get(k) is not None:
                t[k] = prev[k]
        queues.setdefault(agent, []).append(t)
    for q in queues.values():
        q.sort(key=lambda t: (0 if t.get("bounced_by") else 1, t.get("done_at") or ""))
    out = dict(old)
    out["queues"] = queues
    out["generated_from"] = "issues.json"
    out["updated_at"] = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    out.setdefault("status_flow", {"open": "مفتوحة", "working": "شغال", "review": "مراجعة",
                                   "done": "خلصت",
                                   "rule": "محدش بيقفل شغله بنفسه: المراجع بس بيحوّلها «خلصت»."})
    text = json.dumps(out, ensure_ascii=False, indent=2) + "\n"
    print("backlog.json: %d مهمة من %d issue" % (sum(len(q) for q in queues.values()), len(issues)))
    if unknown:
        print("مهام بلا وكيل: %s" % "، ".join(sorted(unknown)))
    if args.dry_run:
        print("(dry-run) مفيش كتابة")
        return 0
    with open(os.path.join(ROOT, "backlog.json"), "w", encoding="utf-8") as f:
        f.write(text)
    return 0


if __name__ == "__main__":
    sys.exit(main())
