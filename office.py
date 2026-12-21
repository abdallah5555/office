#!/usr/bin/env python3
"""office.py — update the company office state (state.json in abdallah5555/office).

Any agent reports what it is doing with one command. No other setup needed.

  python3 office.py start builder "بناء صفحة الموظف" --eta 30 --progress 0
  python3 office.py progress builder --progress 60 --eta 15 --detail "الشخصيات خلصت"
  python3 office.py done builder --detail "الصفحة اتنشرت"
  python3 office.py wait builder "مستني موافقة عبدالله على التصميم"
  python3 office.py note monitor "الموقع رجع 200"
  python3 office.py deliverable builder "تسريع أول تحميل" --link https://github.com/.../commit/abc
  python3 office.py idle builder
  python3 office.py show

Roles (exactly these ids):
  zewoo:       builder, content, auditor, checker, rival
  main:        coordinator, teacher, researcher, monitor, archivist, analyst
  company-dev: dev, gapwatch

A deliverable needs a title and --link (the proof: a commit, a file, or a page).
Without --link the command refuses, so nothing lands on the page unsupported.

Token: OFFICE_TOKEN env var, or .gh_token next to this script, or ~/.office_token.
It needs write access to abdallah5555/office. Reading is done through the API and
the command refuses to write anything if the read failed.
"""
import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone

OWNER = "abdallah5555"
REPO = "office"
BRANCH = "main"
PATH = "state.json"
API = "https://api.github.com"
RAW = f"https://raw.githubusercontent.com/{OWNER}/{REPO}/{BRANCH}/{PATH}"

ROLES = ["builder", "content", "monitor", "researcher", "analyst", "teacher",
         "coordinator", "archivist", "auditor", "checker", "rival", "dev", "gapwatch"]

# which department each role belongs to (kept in step with state.json departments)
DEPT_OF = {
    "builder": "zewoo", "content": "zewoo", "auditor": "zewoo", "checker": "zewoo", "rival": "zewoo",
    "coordinator": "main", "teacher": "main", "researcher": "main", "monitor": "main",
    "archivist": "main", "analyst": "main",
    "dev": "company-dev", "gapwatch": "company-dev",
}
MAX_EVENTS = 400


def token():
    t = os.environ.get("OFFICE_TOKEN", "").strip()
    if t:
        return t
    here = os.path.dirname(os.path.abspath(__file__))
    for p in (os.path.join(here, ".gh_token"), os.path.expanduser("~/.office_token")):
        if os.path.exists(p):
            with open(p, encoding="utf-8") as f:
                v = f.read().strip()
                if v:
                    return v
    sys.exit("no token: set OFFICE_TOKEN or put it in .gh_token next to this script")


def api(method, url, data=None, headers=None):
    h = {"Accept": "application/vnd.github+json", "User-Agent": "office-cli"}
    h.update(headers or {})
    body = json.dumps(data).encode("utf-8") if data is not None else None
    req = urllib.request.Request(url, data=body, method=method, headers=h)
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode("utf-8"))


def read_state():
    """Read state.json through the API (never the CDN) and its sha.

    A failed read must stop the run: writing back an empty state would erase
    every recorded output, so there is no fallback here on purpose.
    """
    try:
        meta = api("GET", f"{API}/repos/{OWNER}/{REPO}/contents/{PATH}?ref={BRANCH}",
                   headers={"Authorization": f"Bearer {token()}"})
    except urllib.error.HTTPError as e:
        sys.exit(f"couldn't read {PATH} (HTTP {e.code}) — nothing was written, try again")
    except Exception as e:
        sys.exit(f"couldn't read {PATH} ({e}) — nothing was written, try again")
    import base64 as _b64
    try:
        state = json.loads(_b64.b64decode(meta["content"]).decode("utf-8"))
    except Exception as e:
        sys.exit(f"{PATH} came back unreadable ({e}) — nothing was written, try again")
    return state, meta.get("sha")


def write_state(state, sha, message):
    body = {
        "message": message,
        "content": __import__("base64").b64encode(
            json.dumps(state, ensure_ascii=False, indent=1).encode("utf-8")
        ).decode("ascii"),
        "branch": BRANCH,
    }
    if sha:
        body["sha"] = sha
    return api("PUT", f"{API}/repos/{OWNER}/{REPO}/contents/{PATH}", body,
               headers={"Authorization": f"Bearer {token()}"})


def now_iso():
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def main():
    ap = argparse.ArgumentParser(description="update the company office state")
    ap.add_argument("action", choices=["start", "progress", "done", "wait", "note", "idle", "deliverable", "schedule", "show"])
    ap.add_argument("role", nargs="?", help="role id: " + ", ".join(ROLES))
    ap.add_argument("task", nargs="?", help="what is being worked on (for start)")
    ap.add_argument("--progress", type=int, default=None)
    ap.add_argument("--eta", type=int, default=None, help="minutes left")
    ap.add_argument("--detail", default=None)
    ap.add_argument("--task-text", default=None, help="override the task text")
    ap.add_argument("--link", default=None, help="proof link for a deliverable (commit, file, page)")
    ap.add_argument("--at", default=None, help="next wake time for schedule, ISO like 2026-12-21T18:00:00+02:00")
    ap.add_argument("--cadence", default=None, help="how often the role runs, e.g. \"كل يوم ٦ م\"")
    ap.add_argument("--access", default=None, choices=["open", "login", "temp"], help="who can open the link: open (public), login (needs عبدالله account), temp (expires)")
    args = ap.parse_args()

    state, sha = read_state()

    if args.action == "show":
        print(json.dumps(state, ensure_ascii=False, indent=2))
        return

    if not args.role:
        sys.exit("missing role")
    if args.role not in ROLES:
        sys.exit(f"unknown role '{args.role}'. use one of: {', '.join(ROLES)}")

    if args.action == "schedule":
        if not args.at and not args.cadence:
            sys.exit("schedule needs --at (next wake) and/or --cadence")
        at = now_iso()
        for attempt in range(4):
            role_state = state.setdefault("roles", {}).setdefault(args.role, {})
            role_state["schedule"] = {"next_wake": args.at, "cadence": args.cadence, "recorded_at": at}
            state["updated_at"] = at
            try:
                write_state(state, sha, "office: schedule " + args.role + " — " + str(args.at))
                print("schedule recorded: " + args.role + " — " + str(args.at))
                return
            except urllib.error.HTTPError as e:
                if e.code in (409, 422) and attempt < 3:
                    time.sleep(1.2 * (attempt + 1))
                    state, sha = read_state()
                    continue
                raise
        sys.exit("schedule write failed")

    if args.action == "deliverable":
        if not args.task:
            sys.exit("deliverable needs a title")
        if not args.link:
            sys.exit("deliverable needs --link so the page can point at the proof")
        at = now_iso()
        for attempt in range(4):
            deliv = state.setdefault("deliverables", [])
            deliv.append({
                "dept": DEPT_OF.get(args.role, ""),
                "by": args.role,
                "title": args.task,
                "at": at,
                "link": args.link,
            })
            if args.access:
                deliv[-1]["access"] = args.access
            state["updated_at"] = at
            try:
                write_state(state, sha, "office: deliverable " + args.role + " — " + args.task[:60])
                print("deliverable recorded: " + args.role + " — " + args.task)
                return
            except urllib.error.HTTPError as e:
                if e.code in (409, 422) and attempt < 3:
                    time.sleep(1.2 * (attempt + 1))
                    state, sha = read_state()
                    continue
                raise

    roles = state.setdefault("roles", {})
    events = state.setdefault("events", [])
    cur = roles.setdefault(args.role, {"status": "idle"})
    at = now_iso()
    task = args.task_text or args.task or cur.get("task") or ""

    if args.action == "start":
        cur.update({"status": "working", "task": task, "progress": args.progress if args.progress is not None else 0,
                    "eta_minutes": args.eta, "started_at": at})
        if args.detail:
            cur["detail"] = args.detail
    elif args.action == "progress":
        cur["status"] = "working"
        if args.task_text:
            cur["task"] = args.task_text
        if args.progress is not None:
            cur["progress"] = max(0, min(100, args.progress))
        if args.eta is not None:
            cur["eta_minutes"] = args.eta
        if args.detail is not None:
            cur["detail"] = args.detail
    elif args.action == "done":
        cur["status"] = "idle"
        cur["progress"] = 100
        cur["eta_minutes"] = None
        cur["started_at"] = None
        if args.detail:
            cur["detail"] = args.detail
    elif args.action == "wait":
        cur["status"] = "waiting"
        if args.detail or args.task:
            cur["detail"] = args.detail or args.task
        if args.progress is not None:
            cur["progress"] = args.progress
    elif args.action == "note":
        if args.detail or args.task:
            cur["detail"] = args.detail or args.task
    elif args.action == "idle":
        cur["status"] = "idle"
        cur["eta_minutes"] = None
        cur["progress"] = 0

    cur["updated_at"] = at

    events.append({
        "role": args.role,
        "kind": args.action if args.action != "progress" else "progress",
        "task": task if args.action != "note" else (args.task or cur.get("task") or ""),
        "detail": args.detail or (args.task if args.action == "wait" else None),
        "progress": cur.get("progress"),
        "eta_minutes": cur.get("eta_minutes"),
        "at": at,
    })
    state["events"] = events[-MAX_EVENTS:]
    state["v"] = state.get("v", 1)
    state["updated_at"] = at

    msg = f"office: {args.action} {args.role}" + (f" — {task[:60]}" if task else "")
    for attempt in range(4):
        try:
            write_state(state, sha, msg)
            print(f"✓ {args.action} {args.role}" + (f" — {task}" if task else ""))
            return
        except urllib.error.HTTPError as e:
            if e.code in (409, 422) and attempt < 3:
                time.sleep(1.2 * (attempt + 1))
                state, sha = read_state()
                continue
            raise


if __name__ == "__main__":
    main()
