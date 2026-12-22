/* تخزين اشتراكات الإشعارات: KV لو موجود، وإلا ملف في ريبو المكتب بتوكن جيت هوب */
const FILE = "push-subscriptions.json";
const OWNER = "abdallah5555";
const REPO = "office";
const BRANCH = "main";

export function storageKind(env) {
  if (env.OFFICE_KV) return "kv";
  if (env.GITHUB_TOKEN) return "github";
  return "none";
}

async function ghGet(env, path) {
  const r = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/contents/${path}?ref=${BRANCH}`, {
    headers: { "user-agent": "office-app", accept: "application/vnd.github+json", authorization: `Bearer ${env.GITHUB_TOKEN}` }
  });
  if (r.status === 404) return { data: null, sha: null };
  if (!r.ok) throw new Error("gh_get " + r.status);
  const j = await r.json();
  const text = decodeURIComponent(escape(atob(j.content.replace(/\n/g, ""))));
  return { data: JSON.parse(text), sha: j.sha };
}

async function ghPut(env, path, data, sha, message) {
  const body = {
    message, branch: BRANCH,
    content: btoa(unescape(encodeURIComponent(JSON.stringify(data, null, 1))))
  };
  if (sha) body.sha = sha;
  const r = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/contents/${path}`, {
    method: "PUT",
    headers: { "user-agent": "office-app", accept: "application/vnd.github+json", authorization: `Bearer ${env.GITHUB_TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error("gh_put " + r.status + " " + (await r.text()).slice(0, 160));
}

export async function listSubs(env) {
  const kind = storageKind(env);
  if (kind === "kv") {
    const list = await env.OFFICE_KV.list({ prefix: "push:" });
    const out = [];
    for (const k of list.keys) {
      const v = await env.OFFICE_KV.get(k.name);
      if (v) { try { out.push(JSON.parse(v)); } catch (_) {} }
    }
    return out;
  }
  if (kind === "github") {
    const { data } = await ghGet(env, FILE);
    return Array.isArray(data) ? data : [];
  }
  throw new Error("storage_not_configured");
}

export async function saveSub(env, sub, meta) {
  const kind = storageKind(env);
  const rec = { subscription: sub, at: new Date().toISOString(), ua: (meta && meta.ua) || "", label: (meta && meta.label) || "" };
  if (kind === "kv") {
    const id = await hash(sub.endpoint);
    await env.OFFICE_KV.put("push:" + id, JSON.stringify(rec));
    return id;
  }
  if (kind === "github") {
    const { data, sha } = await ghGet(env, FILE);
    const list = Array.isArray(data) ? data : [];
    const i = list.findIndex(x => x.subscription && x.subscription.endpoint === sub.endpoint);
    if (i >= 0) list[i] = rec; else list.push(rec);
    await ghPut(env, FILE, list.slice(-30), sha, "office app: push subscription");
    return "gh";
  }
  throw new Error("storage_not_configured");
}

export async function dropSub(env, endpoint) {
  const kind = storageKind(env);
  if (kind === "kv") { await env.OFFICE_KV.delete("push:" + await hash(endpoint)); return; }
  if (kind === "github") {
    const { data, sha } = await ghGet(env, FILE);
    const list = (Array.isArray(data) ? data : []).filter(x => !x.subscription || x.subscription.endpoint !== endpoint);
    await ghPut(env, FILE, list, sha, "office app: drop push subscription");
  }
}

export async function hash(text) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text)));
  return [...new Uint8Array(d)].slice(0, 10).map(b => b.toString(16).padStart(2, "0")).join("");
}
