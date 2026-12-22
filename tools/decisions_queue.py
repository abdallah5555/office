#!/usr/bin/env python3
"""decisions_queue.py — ياخد القرارات اللي وصلت من تطبيق المكتب ويكتبها في decisions.md.

بيقرا `decisions-queue.json` من ريبو المكتب (اللي مسار الكتابة في Cloudflare بيحط فيه)،
وبيحوّل كل بند status=new لسطر في decisions.md بصيغة الملف، وبعدين بيعلّمه written.

الاستخدام:
    python3 decisions_queue.py            # يكتب ويعلّم
    python3 decisions_queue.py --dry-run  # يقول هيكتب إيه من غير ما يكتب

بيرجع ٠ لو مفيش جديد أو كله اتكتب، و١ لو check_all وقف الملف.
"""
import argparse, base64, json, re, subprocess, sys, urllib.request
from datetime import datetime, timedelta, timezone

REPO = "abdallah5555/office"
CAIRO = timezone(timedelta(hours=2))
QUEUE = "decisions-queue.json"
DECISIONS = "decisions.md"

# حساب/وسم اختبار صريح — ده اللي بيرمي البند، مش كلمة في العنوان
TEST_SENDER = re.compile(r"^\s*(اختبار|تجريب|تجربة|test|testing|dummy|qa|bot)\s*$", re.I)
TEST_WORD = re.compile(r"يتشال|اختبار|تجريب|تجربة|\btest\b|dummy", re.I)


def token():
    cfg = open("/workspace/office/repo/.git/config", encoding="utf-8").read()
    m = re.search(r"x-access-token:([^@]+)@", cfg)
    if not m:
        sys.exit("no token in the clone's remote")
    return m.group(1)


def api(tok, url, data=None, method=None, raw=False):
    req = urllib.request.Request(url, data=data, method=method,
        headers={"Authorization": "Bearer " + tok,
                 "Accept": "application/vnd.github.raw" if raw else "application/vnd.github+json",
                 "User-Agent": "office"})
    with urllib.request.urlopen(req) as r:
        body = r.read()
    return body if raw else json.loads(body)


def put_file(tok, name, text, message, sha):
    payload = {"message": message, "branch": "main",
               "content": base64.b64encode(text.encode()).decode()}
    if sha:
        payload["sha"] = sha
    return api(tok, f"https://api.github.com/repos/{REPO}/contents/{name}",
               data=json.dumps(payload).encode(), method="PUT")


def fmt_date(iso):
    try:
        dt = datetime.fromisoformat(str(iso).replace("Z", "+00:00"))
    except ValueError:
        dt = datetime.now(timezone.utc)
    dt = dt.astimezone(CAIRO)
    months = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
              "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]
    return f"{dt.day} {months[dt.month - 1]}", dt.strftime("%Y-%m-%d")


def entry(item):
    title = re.sub(r"\s+", " ", item.get("title", "")).strip()
    answer = re.sub(r"\s+", " ", item.get("answer", "")).strip()
    by = (item.get("by") or "عبدالله").strip()
    day_ar, _ = fmt_date(item.get("at") or item.get("received_at"))
    line = f"- [x] **{title}** — {day_ar} — {by} — اتقفل: {answer}"
    if item.get("_review"):
        line += " — ⚠ محتاج مراجعة"
    return line


def classify(item):
    """test = بند اختبار صريح (يتشال). review = اتكتب بس محتاج مراجعة. ok = قرار عادي."""
    title = (item.get("title") or "").strip()
    sender = " ".join(str(item.get(k) or "") for k in ("by", "from", "source", "author")).strip()
    tags = item.get("tags") or []
    if isinstance(tags, str):
        tags = [tags]
    explicit_test = bool(item.get("test")) or item.get("kind") == "test" or any(
        str(t).lower() in ("test", "testing", "اختبار", "تجربة") for t in tags)
    test_sender = bool(TEST_SENDER.search(sender))
    tiny_title = len(re.sub(r"\s+", "", title)) <= 2
    if explicit_test or test_sender or tiny_title:
        why = "علامة test" if explicit_test else ("حساب اختبار" if test_sender else "عنوان فاضي")
        return "test", why
    if TEST_WORD.search(title):
        return "review", "العنوان فيه كلمة بتتشبه بالاختبار — اتكتب وبيتعلّم للمراجعة"
    return "ok", ""


def add_to_decisions(text, lines, day_iso):
    header = f"## قرارات اتقفلت — {fmt_date(day_iso + 'T00:00:00+02:00')[0]}"
    block = "\n".join(lines)
    if header in text:
        i = text.index(header)
        end = text.find("\n## ", i + 1)
        if end == -1:
            return text.rstrip("\n") + "\n" + block + "\n"
        return text[:end].rstrip("\n") + "\n" + block + "\n" + text[end:]
    # new day section goes right before the first closed-21 section, keeping 1) 2) 3) on top
    anchor = "## قرارات اتقفلت —"
    if anchor in text:
        i = text.index(anchor)
        return text[:i] + header + "\n\n" + block + "\n\n" + text[i:]
    return text.rstrip("\n") + "\n\n" + header + "\n\n" + block + "\n"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()
    tok = token()

    try:
        cur = api(tok, f"https://api.github.com/repos/{REPO}/contents/{QUEUE}?ref=main")
        doc = json.loads(base64.b64decode(cur["content"]).decode())
        qsha = cur["sha"]
    except Exception:
        print("مفيش طابور قرارات — مفيش حاجة تتعمل")
        return 0

    items = doc.get("items") or []
    new = [x for x in items if x.get("status") == "new"]

    # فلتر ضيّق: بيرمي بند الاختبار الصريح بس، وميسقطش قرار حقيقي بالغلط.
    # ممنوع نرمي بند عشان عنوانه فيه كلمة «اختبار» — ممكن يكون قرار حقيقي
    # زي «اختبار التطبيق قبل الإطلاق». النوع ده بيتكتب وبيتعلم «محتاج مراجعة».
    junk, review = [], []
    for x in new:
        verdict, why = classify(x)
        if verdict == "test":
            x["status"] = "test"
            junk.append((x, why))
        elif verdict == "review":
            x["_review"] = why
            review.append(x)
    for x, why in junk:
        print("اتخطى (%s):" % why, (x.get("title") or "")[:50])
    for x in review:
        print("اتكتب + محتاج مراجعة:", (x.get("title") or "")[:60])
    new = [x for x in items if x.get("status") == "new"]
    if junk and not new:
        doc["items"] = items
        put_file(tok, QUEUE, json.dumps(doc, ensure_ascii=False, indent=1),
                 f"queue: {len(junk)} بنود اختبار اتخطت", qsha)
        print("مفيش قرار حقيقي — الطابور اتعلّم")
        return 0
    if not new:
        print("طابور القرارات فاضي")
        return 0

    dec = api(tok, f"https://api.github.com/repos/{REPO}/contents/{DECISIONS}?ref=main")
    text = base64.b64decode(dec["content"]).decode()
    dsha = dec["sha"]

    for it in new:
        line = entry(it)
        day = (it.get("at") or it.get("received_at") or "")[:10]
        text = add_to_decisions(text, [line], day)
        print("+" , line[:90])

    if args.dry_run:
        print("(dry-run) مفيش كتابة")
        return 0

    tmp = "/tmp/decisions_check.md"
    open(tmp, "w", encoding="utf-8").write(text)
    check = subprocess.run([sys.executable, "/workspace/office/repo/tools/check_all.py", tmp],
                           capture_output=True, text=True)
    print((check.stdout or "").strip()[-600:])
    if check.returncode != 0:
        print("check_all وقف الملف — مفيش كتابة")
        return 1

    put_file(tok, DECISIONS, text, f"decisions: {len(new)} من تطبيق المكتب", dsha)
    for it in new:
        it["status"] = "written"
        it["written_at"] = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    doc["items"] = items
    doc["updated_at"] = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    put_file(tok, QUEUE, json.dumps(doc, ensure_ascii=False, indent=1), f"queue: {len(new)} decisions written to decisions.md", qsha)
    print(f"اتكتب {len(new)} قرار في decisions.md")
    return 0


if __name__ == "__main__":
    sys.exit(main())
