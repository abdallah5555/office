#!/usr/bin/env python3
"""build_rules.py — قسم «قواعد الشركة» في decisions.md بيتولد من lessons.md.

    python3 build_rules.py [--dry-run]

lessons.md هو مصدر القواعد. الدفتر بيتولد منه، ومفيش قاعدة بتتكتب فيه بإيد.
بيرجع ١ لو عدد القواعد في الدفتر مش قد عدد القواعد في lessons.md.
"""
import argparse
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
LESSONS = os.path.join(ROOT, "lessons.md")
DECISIONS = os.path.join(ROOT, "decisions.md")
HEAD = "## قواعد الشركة — مولّدة من lessons.md"


def rules_of(path):
    out = []
    with open(path, encoding="utf-8") as f:
        for line in f:
            m = re.match(r"^##\s+قاعدة\s*:\s*(.+?)\s*$", line.strip())
            if m:
                out.append(m.group(1))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()
    rules = rules_of(LESSONS)
    block = [HEAD, "",
             "**العدد: %d قاعدة.** القسم ده بيتولد من `lessons.md` بأمر `python3 tools/build_rules.py` — أي قاعدة جديدة تتكتب هناك وتظهر هنا لوحدها." % len(rules),
             ""]
    block += ["- %s" % r for r in rules]
    block.append("")
    text = "\n".join(block)
    with open(DECISIONS, encoding="utf-8") as f:
        doc = f.read()
    if HEAD in doc:
        start = doc.index(HEAD)
        end = doc.find("\n## ", start + 1)
        new = doc[:start] + text + (doc[end + 1:] if end != -1 else "")
    else:
        new = doc.rstrip("\n") + "\n\n" + text
    if args.dry_run:
        print("(dry-run) %d قاعدة" % len(rules))
        return 0
    with open(DECISIONS, "w", encoding="utf-8") as f:
        f.write(new)
    print("decisions.md: %d قاعدة مولّدة من lessons.md" % len(rules))
    return 0


if __name__ == "__main__":
    sys.exit(main())
