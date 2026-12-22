#!/usr/bin/env python3
"""build_night.py — جدول الليل في night-loop.md بيتولد من الجدولة الحقيقية.

    python3 build_night.py

بيقرا wake-schedules.json (نسخة wake_schedules لكل وكيل) وstate.json، ويكتب قسم
«إيه اللي بيشتغل بالليل فعلًا» في night-loop.md. مفيش ساعة بتتكتب بإيد.
"""
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
HEAD = "## إيه اللي بيشتغل بالليل فعلًا — من الجدولة الحقيقية"


def night_label(summ):
    m = re.search(r"cron\(([^)]*)\)", summ)
    if not m:
        m2 = re.search(r"every (\d+) minutes", summ)
        return ("كل %s دقيقة" % m2.group(1)) if m2 else None
    hours = m.group(1).split()[1]
    hrs = set()
    for seg in hours.split(","):
        if "/" in seg:
            base, step = seg.split("/")[0], int(seg.split("/")[1])
            if base == "*":
                hrs.update(range(0, 24, step))
            else:
                a, b = (base.split("-") + [base])[:2] if "-" in base else (base, base)
                hrs.update(range(int(a), int(b) + 1, step))
        elif "-" in seg:
            a, b = seg.split("-")
            hrs.update(range(int(a), int(b) + 1))
        elif seg == "*":
            hrs.update(range(24))
        else:
            hrs.add(int(seg))
    night = sorted(h for h in hrs if h >= 22 or h < 8)
    if not night:
        return None
    return "كل ساعة" if len(night) >= 24 else "، ".join("%02d:00" % h for h in night)


def main():
    tasks = json.load(open(os.path.join(ROOT, "wake-schedules.json"), encoding="utf-8"))["task_agents"]
    st = json.load(open(os.path.join(ROOT, "state.json"), encoding="utf-8"))
    by_name = {(t.get("name") or "").strip(): t for t in tasks}
    last = {}
    for d in st.get("deliverables", []):
        r = d.get("by")
        if r and (r not in last or (d.get("at") or "") > last[r][0]):
            last[r] = (d.get("at"), d.get("title", ""))
    have, missing = [], []
    for r, i in st["roles"].items():
        nm = ((i.get("schedule") or {}).get("agent") or "").strip()
        t = by_name.get(nm)
        name = i.get("name") or r
        does = (i.get("does") or "")[:55]
        l = last.get(r)
        labels = []
        if t:
            for s in t.get("wake_schedules") or []:
                lab = night_label(s.get("schedule_summary") or "")
                if lab:
                    labels.append(lab)
        note = ((i.get("schedule") or {}).get("note") or "").strip()
        if labels:
            have.append((name, " · ".join(dict.fromkeys(labels)), does, l))
        else:
            missing.append((name, does, l, note))
    out = [HEAD, "",
           "الجدول ده مستخرج من `wake_schedules` بتاع كل وكيل (نسخة `wake-schedules.json`) — مفيش ساعة مكتوبة بإيد.",
           "",
           "| الدور | الساعة | بيعمل إيه | آخر مخرج |", "|---|---|---|---|"]
    for name, lab, does, l in have:
        out.append("| %s | %s | %s | %s — %s |" % (name, lab, does,
                   (l[1][:38] if l else "مفيش مخرج مسجل"), (l[0][:10] if l else "")))
    out += ["", "**من غير جدولة ليلية — والسبب مكتوب:**", "",
            "| الدور | ليه مفيش جدولة | بيعمل إيه | آخر مخرج |", "|---|---|---|---|"]
    for name, does, l, note in missing:
        out.append("| %s | %s | %s | %s |" % (name, note or "مفيش سبب مكتوب — محتاج قرار", does,
                   (l[1][:38] if l else "مفيش مخرج مسجل")))
    out += ["", "**الليل للشغل الخفيف بس:** بحث · تدقيق · فحص · مسودات · قراية · تحليل. وممنوع فيه: نشر · فلوس · أي رسالة تطلع للناس.", ""]
    text = "\n".join(out)
    path = os.path.join(ROOT, "night-loop.md")
    doc = open(path, encoding="utf-8").read()
    if HEAD in doc:
        start = doc.index(HEAD)
        end = doc.find("\n## ", start + 1)
        doc = doc[:start] + text + (doc[end + 1:] if end != -1 else "")
    else:
        doc = doc.rstrip("\n") + "\n\n" + text
    open(path, "w", encoding="utf-8").write(doc)
    print("night-loop.md: %d دور بجدولة ليلية · %d من غيرها" % (len(have), len(missing)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
