#!/usr/bin/env python3
"""check_issue.py — بيمنع تسجيل مخرج بصيغة ناقصة.

الصيغة (shift-log-protocol): العنوان `done | <task-id> | <link> | <done_at>`
والجسم فيه سطر `agent: <agent-id>`.

الاستخدام:
    python3 check_issue.py --title "done | task | https://… | 2026-12-21T22:00:00Z" --body-file body.txt
    python3 check_issue.py --title "…" --body-stdin < body.txt

بيرجع ٠ لو الصيغة سليمة، و١ لو ناقصة.
"""
import argparse
import re
import sys

TITLE_RE = re.compile(
    r"^done \| (?P<task>[A-Za-z0-9._-]{3,}) \| (?P<link>https://\S+) \| "
    r"(?P<at>\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2}))$"
)
AGENT_RE = re.compile(r"^\s*agent:\s*(agent-[A-Z0-9]+)\s*$", re.M)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--title", required=True)
    group = ap.add_mutually_exclusive_group(required=True)
    group.add_argument("--body-file")
    group.add_argument("--body-stdin", action="store_true")
    args = ap.parse_args()

    body = sys.stdin.read() if args.body_stdin else open(args.body_file, encoding="utf-8").read()

    problems = []
    if not TITLE_RE.match(args.title.strip()):
        problems.append(
            "العنوان مش بالصيغة: لازم `done | <task-id> | <link> | <done_at>` "
            "بمسافات حوالين | ولينك https وتاريخ ISO")
    if not AGENT_RE.search(body):
        problems.append("الجسم مفيهوش سطر `agent: agent-…`")
    if not body.strip():
        problems.append("الجسم فاضي: لازم سطر عن المخرج على الأقل")

    if problems:
        print("FAIL  صيغة الـissue")
        for p in problems:
            print(f"  ✗ {p}")
        return 1
    print("PASS  صيغة الـissue")
    return 0


if __name__ == "__main__":
    sys.exit(main())
