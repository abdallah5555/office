/* الصندوق: بيمرر على مكتب الشركة (office-7q2m). القراية مفتوحة، والكتابة بمفتاح المكتب. */
const OFFICE = "https://office-7q2m.pages.dev";
let cached = { cookie: "", at: 0 };

async function officeCookie(env) {
  if (cached.cookie && Date.now() - cached.at < 3600 * 1000) return cached.cookie;
  const body = new URLSearchParams({ password: env.GATE_PASSWORD || "" });
  const r = await fetch(OFFICE + "/__unlock", { method: "POST", body, redirect: "manual" });
  const sc = r.headers.get("set-cookie") || "";
  const m = sc.match(/office_gate=[^;]+/);
  if (m) { cached = { cookie: m[0], at: Date.now() }; return m[0]; }
  return "";
}

const json = (o, s) => new Response(JSON.stringify(o), {
  status: s || 200, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const headers = { "user-agent": "selim-group-office" };
  try {
    const cookie = await officeCookie(env).catch(() => "");
    if (cookie) headers.cookie = cookie;
    if (env.INBOX_KEY) headers["x-inbox-key"] = env.INBOX_KEY;
    let r = await fetch(OFFICE + "/api/inbox" + (url.search || ""), { headers, cf: { cacheTtl: 10, cacheEverything: true } });
    if (r.status === 401 && cookie) {                 // الكوكي مات → ادخل تاني
      cached = { cookie: "", at: 0 };
      const c2 = await officeCookie(env).catch(() => "");
      if (c2) { headers.cookie = c2; r = await fetch(OFFICE + "/api/inbox" + (url.search || ""), { headers, cf: { cacheTtl: 10, cacheEverything: true } }); }
    }
    const t = await r.text();
    return new Response(t, { status: r.status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
  } catch (e) { return json({ ok: false, error: "inbox_unavailable" }, 503); }
}

export async function onRequestPost({ request, env }) {
  let body;
  try { body = await request.json(); } catch (_) { return json({ ok: false, error: "bad_json" }, 400); }
  const isSeen = body && body.action === "seen";
  const thread = String((body && body.thread) || "").trim();
  if (!thread) return json({ ok: false, error: "thread مطلوب" }, 400);
  const payload = isSeen ? { action: "seen", thread } : { thread, text: String(body.text || "").slice(0, 4000) };
  if (!isSeen && !payload.text.trim()) return json({ ok: false, error: "text مطلوب" }, 400);

  try {
    const postHeaders = () => {
      const h = { "content-type": "application/json", cookie: curCookie };
      if (env.INBOX_KEY) h["x-inbox-key"] = env.INBOX_KEY;   // مفتاح المكتب (سيرفر بس، مش في المتصفح)
      return h;
    };
    let curCookie = await officeCookie(env);
    let r = await fetch(OFFICE + "/api/inbox", { method: "POST", headers: postHeaders(), body: JSON.stringify(payload) });
    if (r.status === 401) {                       // الكوكي مات → ادخل تاني وحاول مرة واحدة
      cached = { cookie: "", at: 0 };
      curCookie = await officeCookie(env);
      r = await fetch(OFFICE + "/api/inbox", { method: "POST", headers: postHeaders(), body: JSON.stringify(payload) });
    }
    const t = await r.text();
    return new Response(t, { status: r.status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
  } catch (e) { return json({ ok: false, error: "inbox_unavailable" }, 503); }
}
