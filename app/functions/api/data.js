const OWNER = "abdallah5555";
const REPO = "office";
const BRANCH = "main";

const FILES = [
  ["state", "state.json"],
  ["backlog", "backlog.json"],
  ["issues", "issues.json"],
  ["decisions", "decisions.md"]
];

/* أكتر من مصدر: raw بيقعد متأخر على الـCDN بتاعه (شوفناه بيرجّع نسخة قديمة
   حتى مع كاسر كاش)، فبنجيب من كذا مصدر ونختار الأحَدث فعليًا. */
const SOURCES = [
  { id: "raw",      url: n => `https://raw.githubusercontent.com/${OWNER}/${REPO}/${BRANCH}/${n}` },
  { id: "jsdelivr", url: n => `https://cdn.jsdelivr.net/gh/${OWNER}/${REPO}@${BRANCH}/${n}` },
  { id: "githack",  url: n => `https://raw.githack.com/${OWNER}/${REPO}/${BRANCH}/${n}` }
];

async function fromApi(name, env) {
  const url = `https://api.github.com/repos/${OWNER}/${REPO}/contents/${name}?ref=${BRANCH}`;
  const r = await fetch(url, {
    headers: {
      "user-agent": "office-app",
      accept: "application/vnd.github.raw+json",
      authorization: `Bearer ${env.GITHUB_TOKEN}`
    },
    cf: { cacheTtl: 30, cacheEverything: true }
  });
  if (!r.ok) throw new Error("api " + r.status);
  return await r.text();
}

async function fromSource(src, name, env) {
  const r = await fetch(src.url(name), {
    headers: { "user-agent": "office-app", "cache-control": "no-cache" },
    cf: { cacheTtl: 30, cacheEverything: true }
  });
  if (!r.ok) throw new Error(src.id + " " + r.status);
  return await r.text();
}

/* بنجيب state من كل المصادر ونرتّب: الأحدث updated_at الأول، ولو الاتنين
   بنفس التوقيت نختار الأكبر حجمًا (النسخة اللي فيها شغل أكتر). */
async function freshestState(env) {
  if (env.GITHUB_TOKEN) {
    try { return { text: await fromApi("state.json", env), src: null }; } catch (_) {}
  }
  const tries = SOURCES.map(src =>
    fromSource(src, "state.json", env)
      .then(text => {
        let at = 0;
        try { at = Date.parse((JSON.parse(text) || {}).updated_at || 0) || 0; } catch (_) {}
        return { text, src, at };
      })
  );
  const settled = await Promise.allSettled(tries);
  const ok = settled.filter(r => r.status === "fulfilled").map(r => r.value)
    .sort((a, b) => (b.at - a.at) || (b.text.length - a.text.length));
  if (!ok.length) throw new Error("all sources failed");
  return { text: ok[0].text, src: ok[0].src };
}

async function fromSnapshot(name, request, env) {
  const r = await env.ASSETS.fetch(new Request(new URL("/data/" + name, request.url).toString()));
  if (!r.ok) throw new Error("snapshot " + r.status);
  return await r.text();
}

export async function onRequestGet({ request, env }) {
  const out = {};
  let live = 0, snap = 0;
  const used = {};

  let winner = null;
  try { winner = await freshestState(env); } catch (_) { winner = null; }

  for (const [key, name] of FILES) {
    let text = null;
    if (winner) {
      if (name === "state.json") { text = winner.text; used[key] = winner.src ? winner.src.id : "api"; }
      else {
        const order = winner.src ? [winner.src, ...SOURCES.filter(s => s.id !== winner.src.id)] : SOURCES;
        for (const src of order) {
          try { text = await fromSource(src, name, env); used[key] = src.id; break; } catch (_) {}
        }
      }
    }
    if (text != null) live++;
    else {
      try { text = await fromSnapshot(name, request, env); snap++; used[key] = "snapshot"; } catch (__) { text = null; }
    }
    if (text == null) {
      if (key === "state") return json({ error: "data_unavailable" }, 503);
      out[key] = key === "decisions" ? "" : (key === "issues" ? [] : {});
      continue;
    }
    if (name.endsWith(".json")) {
      try { out[key] = JSON.parse(text); } catch (_) { out[key] = key === "issues" ? [] : {}; }
    } else out[key] = text;
  }

  out.source = live && !snap ? "live" : "snapshot";
  out.sources = used;
  out.source_updated_at = (out.state && out.state.updated_at) || null;
  out.from_snapshot = snap > 0;
  out.fetched_at = new Date().toISOString();
  return json(out, 200, { "cache-control": "no-store" });
}

function json(obj, status, extra) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: Object.assign({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }, extra || {})
  });
}
