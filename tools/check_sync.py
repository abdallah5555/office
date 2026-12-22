#!/usr/bin/env python3
"""check_sync.py — issues.json وbacklog.json لازم يكونوا نفس المهام بالظبط."""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)


def load(path, default):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


def main():
    issues = load(os.path.join(ROOT, "issues.json"), [])
    backlog = load(os.path.join(ROOT, "backlog.json"), {})
    in_issues = {it["task_id"] for it in issues
                 if it.get("task_id") and not str(it["task_id"]).startswith("agent-")}
    in_backlog = {t["id"] for q in (backlog.get("queues") or {}).values() for t in q}
    missing, extra = sorted(in_issues - in_backlog), sorted(in_backlog - in_issues)
    print("issues: %d مهمة · backlog: %d مهمة" % (len(in_issues), len(in_backlog)))
    if missing:
        print("FAIL  في issues ومش في backlog: %s" % "، ".join(missing))
    if extra:
        print("FAIL  في backlog ومش في issues: %s" % "، ".join(extra))
    if missing or extra:
        print("\nالفرق %d. الملفين مش متزامنين." % (len(missing) + len(extra)))
        return 1
    print("PASS  الفرق صفر — الملفين متزامنين.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
