#!/usr/bin/env python3
"""office.py — update the company office state (state.json in abdallah5555/office).

Any agent reports what it is doing with one command. No other setup needed.

  python3 office.py start builder "بناء صفحة الموظف" --eta 30 --progress 0
  python3 office.py progress builder --progress 60 --eta 15 --detail "الشخصيات خلصت"
  python3 office.py done builder --detail "الصفحة اتنشرت"
  python3 office.py wait builder "مستني موافقة عبدالله على التصميم"
  python3 office.py note monitor "الموقع رجع 200"
  python3 office.py idle builder
  python3 office.py show

Roles: builder, content, monitor, researcher, analyst, teacher

Token: OFFICE_TOKEN env var, or a file next to this script named .gh_token.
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

ROLES = ["builder", "content", "monitor", "researcher", "analyst", "teacher"]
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
    """Read state.json fresh through the API (the raw CDN lags for minutes), plus its sha."""
    try:
        req = urllib.request.Request(
            f"{API}/repos/{OWNER}/{REPO}/contents/{PATH}?ref={BRANCH}&t={int(time.time()*1000)}",
            headers={"Authorization": f"Bearer {token()}", "Accept": "application/vnd.github.raw",
                     "Cache-Control": "no-cache", "User-Agent": "office-cli"})
        with urllib.request.urlopen(req, timeout=30) as r:
            state = json.loads(r.read().decode("utf-8"))
    except Exception:
        try:
            req = urllib.request.Request(f"{RAW}?t={int(time.time()*1000)}", headers={"Cache-Control": "no-cache"})
            with urllib.request.urlopen(req, timeout=30) as r:
                state = json.loads(r.read().decode("utf-8"))
        except Exception:
            state = {"v": 1, "roles": {}, "events": []}
    sha = None
    try:
        meta = api("GET", f"{API}/repos/{OWNER}/{REPO}/contents/{PATH}?ref={BRANCH}",
                   headers={"Authorization": f"Bearer {token()}"})
        sha = meta.get("sha")
    except urllib.error.HTTPError as e:
        if e.code != 404:
            raise
    return state, sha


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
    ap.add_argument("action", choices=["start", "progress", "done", "wait", "note", "idle", "meeting", "meeting-end", "show"])
    ap.add_argument("role", nargs="?", help="role id: " + ", ".join(ROLES))
    ap.add_argument("task", nargs="?", help="what is being worked on (for start)")
    ap.add_argument("--progress", type=int, default=None)
    ap.add_argument("--eta", type=int, default=None, help="minutes left")
    ap.add_argument("--detail", default=None)
    ap.add_argument("--task-text", default=None, help="override the task text")
    args = ap.parse_args()

    state, sha = read_state()

    if args.action in ("meeting", "meeting-end"):
        at = now_iso()
        if args.action == "meeting-end":
            state["meeting"] = None
            state["updated_at"] = at
            msg = "office: meeting ended"
        else:
            who = [w.strip() for w in (args.detail or "").split(",") if w.strip() in ROLES]
            state["meeting"] = {"topic": args.task or args.role or "اجتماع", "roles": who, "started_at": at}
            state["events"].append({"role": "meeting", "kind": "meeting", "task": state["meeting"]["topic"],
                                    "detail": "اجتماع مع: " + (", ".join(who) if who else "الفريق"), "at": at})
            state["events"] = state["events"][-MAX_EVENTS:]
            state["updated_at"] = at
            msg = "office: meeting " + state["meeting"]["topic"]
        for attempt in range(4):
            try:
                write_state(state, sha, msg)
                print("✓ " + msg)
                return
            except urllib.error.HTTPError as e:
                if e.code in (409, 422) and attempt < 3:
                    time.sleep(1.2 * (attempt + 1))
                    state, sha = read_state()
                    continue
                raise

    if args.action == "show":
        print(json.dumps(state, ensure_ascii=False, indent=2))
        return

    if not args.role:
        sys.exit("missing role")
    if args.role not in ROLES:
        sys.exit(f"unknown role '{args.role}'. use one of: {', '.join(ROLES)}")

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
