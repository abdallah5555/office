/* قرار عبدالله من التطبيق → يترجع مكتوب في decisions.md في ريبو المكتب */
const OWNER = "abdallah5555";
const REPO = "office";
const BRANCH = "main";
const FILE = "decisions.md";

function arDate(d = new Date()) {
  return new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "long", timeZone: "Africa/Cairo" }).format(d);
}

async function ghGet(env) {
  const r = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/contents/${FILE}?ref=${BRANCH}`, {
    headers: { "user-agent": "office-app", accept: "application/vnd.github+json", authorization: `Bearer ${env.GITHUB_TOKEN}` }
  });
  if (!r.ok) throw new Error("gh_get " + r.status);
  const j = await r.json();
  return { text: decodeURIComponent(escape(atob(j.content.replace(/\n/g, "")))), sha: j.sha };
}

async function ghPut(env, text, sha, message) {
  const r = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/contents/${FILE}`, {
    method: "PUT",
    headers: { "user-agent": "office-app", accept: "application/vnd.github+json", authorization: `Bearer ${env.GITHUB_TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify({ message, branch: BRANCH, sha, content: btoa(unescape(encodeURIComponent(text))) })
  });
  if (!r.ok) throw new Error("gh_put " + r.status + " " + (await r.text()).slice(0, 160));
  return await r.json();
}

const DEFAULT_QUEUE = "https://office-7q2m.pages.dev/api/queue";

async function toQueue(env, title, answer) {
  const url = env.QUEUE_URL || DEFAULT_QUEUE;
  const headers = { "content-type": "application/json", "x-office-source": "zewoo-office" };
  if (env.QUEUE_KEY) { headers["x-queue-key"] = env.QUEUE_KEY; headers["x-office-key"] = env.QUEUE_KEY; }
  const r = await fetch(url, {
    method: "POST", headers,
    body: JSON.stringify({
      type: "decision", from: "zewoo-office", by: "عبدالله",
      title, answer, at: new Date().toISOString()
    })
  });
  const text = (await r.text()).slice(0, 200);
  if (!r.ok) throw new Error("queue_" + r.status + " " + text);
  return { ok: true, queued: true, status: r.status };
}

export async function onRequestPost({ request, env }) {
  let body;
  try { body = await request.json(); } catch (_) { return json({ error: "bad_json" }, 400); }
  const title = String(body.title || "").trim().slice(0, 300);
  const answer = String(body.answer || "").trim().slice(0, 2000);
  if (!title || answer.length < 2) return json({ error: "answer_too_short" }, 400);

  if (!env.GITHUB_TOKEN) {
    try { return json(await toQueue(env, title, answer)); }
    catch (e) { return json({ error: "queue_unavailable", detail: String(e.message).slice(0, 160) }, 503); }
  }

  try {
    const { text, sha } = await ghGet(env);
    const today = arDate();
    const line = `- [x] **${title}** — ${today} — عبدالله — اتقفل من تطبيق المكتب: ${answer}`;
    const head = `## قرارات اتقفلت — ${today}`;
    let out;
    if (text.includes(head)) {
      const idx = text.indexOf(head);
      const rest = text.slice(idx + head.length);
      const next = rest.search(/\n## /);
      const cut = next < 0 ? text.length : idx + head.length + next;
      const block = text.slice(idx, cut).replace(/\s+$/, "");
      out = block + "\n\n" + line + "\n" + text.slice(cut);
    } else {
      const firstClosed = text.search(/\n## قرارات اتقفلت —/);
      const section = `${head}\n\n${line}\n\n`;
      out = firstClosed < 0 ? text.replace(/\s*$/, "") + "\n\n" + section : text.slice(0, firstClosed + 1) + section + text.slice(firstClosed + 1);
    }
    if (out === text) return json({ error: "no_change" }, 500);
    const res = await ghPut(env, out, sha, `قرار عبدالله من التطبيق: ${title.slice(0, 60)}`);
    return json({ ok: true, commit: res.commit && res.commit.sha, date: today });
  } catch (e) {
    return json({ error: e.message || "write_failed" }, 502);
  }
}

function json(o, s) { return new Response(JSON.stringify(o), { status: s || 200, headers: { "content-type": "application/json", "cache-control": "no-store" } }); }
