#!/usr/bin/env python3
"""collect_metrics.py — ينقل سطر القياس من مخرجات الموظفين لـstate.json.

الصيغة اللي كل وكيل بيكتبها في آخر تقريره، بالحرف:
    مقياس: <اسم الرقم> = <القيمة> @ <التاريخ بالساعة>
مثال:
    مقياس: عدد المهام المراجَعة = 41 @ 2026-12-22T06:25+02:00

القواعد:
  - السطر بيتقرا من آخر issue لكل دور (issues.json)، مش من كلام حد.
  - الاسم لازم يطابق اسم الرقم المسجل للدور. الاسم الغلط = مرفوض ومتسجلش.
  - القيمة لازم رقم. التاريخ لازم مقروء ومش في المستقبل وأحدث من المسجل.
  - لو السطر مش موجود: الرقم بيفضل زي ما هو (null) — مفيش تخمين ومفيش تعبئة من الفراغ.

الاستخدام:
    python3 collect_metrics.py [--state state.json] [--issues issues.json] [--backlog backlog.json] [--dry-run]
"""
import argparse
import json
import os
import re
import sys
from datetime import datetime, timedelta, timezone

CAIRO = timezone(timedelta(hours=2))
AR_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")

LINE_RE = re.compile(r"مقياس\s*:\s*(?P<name>[^=\n]+?)\s*=\s*(?P<value>[^@\n]+?)\s*@\s*(?P<at>[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9:.+\-Z]+)")


def ar2ascii(s):
    return str(s).translate(AR_DIGITS)


def parse_ts(v):
    if not v:
        return None
    s = ar2ascii(str(v).strip()).replace("Z", "+00:00")
    s = re.sub(r"T(\d{2}):(\d{2})(?=[+\-])", r"T\1:\2:00", s)
    s = re.sub(r"T(\d{2}):(\d{2})$", r"T\1:\2:00", s)
    try:
        dt = datetime.fromisoformat(s)
    except ValueError:
        return None
    return dt if dt.tzinfo else dt.replace(tzinfo=CAIRO)


def to_number(v):
    s = ar2ascii(v).strip().replace("٪", "%").replace("%", "").replace(",", "").replace("٫", ".").strip()
    try:
        f = float(s)
    except ValueError:
        return None
    return int(f) if f.is_integer() else f


def role_of_issue(issue, backlog):
    agents = backlog.get("agents") or {}
    names = backlog.get("agentNames") or {}
    if issue.get("agent") in agents:
        return agents[issue["agent"]]
    tid = issue.get("task_id")
    for owner, lst in (backlog.get("queues") or {}).items():
        if any(t.get("id") == tid for t in lst):
            return agents.get(owner) or names.get(owner)
    return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--state", default="state.json")
    ap.add_argument("--issues", default="issues.json")
    ap.add_argument("--backlog", default="backlog.json")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()

    state = json.load(open(a.state, encoding="utf-8"))
    issues = json.load(open(a.issues, encoding="utf-8"))
    backlog = json.load(open(a.backlog, encoding="utf-8"))
    roles = state.get("roles") or {}
    now = datetime.now(CAIRO)

    # سطور الأوبس نفسه (مالوش issues): ops/metrics-self.json = [{role,name,value,at,source}]
    self_rows = []
    if os.path.exists("ops/metrics-self.json"):
        self_rows = json.load(open("ops/metrics-self.json", encoding="utf-8"))

    by_role = {}
    for r in self_rows:
        by_role.setdefault(r.get("role"), []).append({
            "_self": True, "created_at": r.get("at"),
            "body": "مقياس: %s = %s @ %s" % (r.get("name"), r.get("value"), r.get("at")),
            "source": r.get("source") or "ops/metrics-self.json"})
    for i in issues:
        role = role_of_issue(i, backlog)
        if role in roles:
            by_role.setdefault(role, []).append(i)

    written, skipped, absent = [], [], []
    for role, info in roles.items():
        metric = info.get("metric") or {}
        reg_name = str(metric.get("name") or "").strip()
        cands = sorted(by_role.get(role, []), key=lambda x: str(x.get("created_at") or ""), reverse=True)

        found = None
        for i in cands:
            text = "%s\n%s" % (i.get("title") or "", i.get("body") or "")
            m = LINE_RE.search(ar2ascii(text))
            if m:
                found = (i, m)
                break
        if not found:
            absent.append(role)
            continue

        issue, m = found
        name = m.group("name").strip()
        value = to_number(m.group("value"))
        at = parse_ts(m.group("at"))
        tag = ("ops/metrics-self.json — " + str(issue.get("source"))) if issue.get("_self") else f"issue #{issue.get('number')}"

        if name != reg_name:
            skipped.append(f"«{role}»: اسم الرقم في {tag} («{name}») مش مطابق للمسجل («{reg_name}») — مترفض")
            continue
        if value is None:
            skipped.append(f"«{role}»: القيمة في {tag} مش رقم («{m.group('value').strip()}») — مترفض")
            continue
        if at is None:
            skipped.append(f"«{role}»: التاريخ في {tag} مش مقروء («{m.group('at')}») — مترفض")
            continue
        if at > now + timedelta(minutes=10):
            skipped.append(f"«{role}»: التاريخ في {tag} في المستقبل ({m.group('at')}) — مترفض")
            continue
        old_at = parse_ts(metric.get("at"))
        if old_at and at <= old_at:
            skipped.append(f"«{role}»: {tag} أقدم من المسجل ({metric.get('at')}) — سايب القديم")
            continue

        new_metric = {"name": reg_name, "value": value,
                      "at": at.replace(microsecond=0).isoformat(),
                      "note": "", "source": tag}
        written.append(f"«{role}»: {reg_name} = {value} @ {new_metric['at']} ({tag})")
        if not a.dry_run:
            info["metric"] = new_metric

    if not a.dry_run and written:
        state["updated_at"] = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
        with open(a.state, "w", encoding="utf-8") as f:
            json.dump(state, f, ensure_ascii=False, indent=2)
            f.write("\n")

    print(f"أدوار: {len(roles)} · اتنقل: {len(written)} · مرفوض: {len(skipped)} · من غير سطر: {len(absent)}")
    for w in written:
        print("  ✓", w)
    for s in skipped:
        print("  ✗", s)
    if absent:
        print("  · من غير سطر «مقياس»: " + "، ".join(absent))
    return 0


if __name__ == "__main__":
    sys.exit(main())
