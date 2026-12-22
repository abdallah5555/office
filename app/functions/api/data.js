const OWNER = "abdallah5555";
const REPO = "office";
const BRANCH = "main";

const FILES = [
  ["state", "state.json"],
  ["backlog", "backlog.json"],
  ["issues", "issues.json"],
  ["decisions", "decisions.md"]
];

async function fromRaw(name, env) {
  const url = `https://raw.githubusercontent.com/${OWNER}/${REPO}/${BRANCH}/${name}`;
  const headers = { "user-agent": "office-app" };
  if (env.GITHUB_TOKEN) headers.authorization = `Bearer ${env.GITHUB_TOKEN}`;
  const r = await fetch(url, { headers, cf: { cacheTtl: 45, cacheEverything: true } });
  if (!r.ok) throw new Error("raw " + r.status);
  return await r.text();
}

async function fromApi(name, env) {
  const url = `https://api.github.com/repos/${OWNER}/${REPO}/contents/${name}?ref=${BRANCH}`;
  const r = await fetch(url, {
    headers: {
      "user-agent": "office-app",
      accept: "application/vnd.github.raw+json",
      authorization: `Bearer ${env.GITHUB_TOKEN}`
    },
    cf: { cacheTtl: 45, cacheEverything: true }
  });
  if (!r.ok) throw new Error("api " + r.status);
  return await r.text();
}

async function fromSnapshot(name, request, env) {
  const r = await env.ASSETS.fetch(new Request(new URL("/data/" + name, request.url).toString()));
  if (!r.ok) throw new Error("snapshot " + r.status);
  return await r.text();
}

export async function onRequestGet({ request, env }) {
  const out = {};
  let live = 0, snap = 0;

  for (const [key, name] of FILES) {
    let text = null;
    try {
      text = env.GITHUB_TOKEN ? await fromApi(name, env) : await fromRaw(name, env);
      live++;
    } catch (_) {
      try { text = await fromSnapshot(name, request, env); snap++; } catch (__) { text = null; }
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
