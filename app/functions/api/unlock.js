import { passwordOk, makeSession, cookieName } from "../lib/gate.js";

const attempts = new Map();
const WINDOW = 60 * 1000;
const MAX = 5;

function clientKey(request) {
  return request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "unknown";
}

export async function onRequestPost({ request, env }) {
  const ip = clientKey(request);
  const now = Date.now();
  const rec = attempts.get(ip) || { fails: 0, first: now, until: 0 };
  if (rec.until > now) {
    return json({ error: "locked_out", retry_after: Math.ceil((rec.until - now) / 1000) }, 429);
  }
  if (now - rec.first > WINDOW) { rec.fails = 0; rec.first = now; }

  let password = "";
  try { const body = await request.json(); password = String(body.password || ""); } catch (_) {}

  if (!(await passwordOk(password, env))) {
    rec.fails += 1;
    if (rec.fails >= MAX) rec.until = now + WINDOW;
    attempts.set(ip, rec);
    return json({ error: "wrong_password" }, 401);
  }
  attempts.delete(ip);

  const session = await makeSession(env);
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
      "set-cookie": `${cookieName()}=${encodeURIComponent(session)}; Path=/; Max-Age=2592000; HttpOnly; SameSite=Lax${secure}`
    }
  });
}

function json(obj, status) {
  return new Response(JSON.stringify(obj), { status: status || 200, headers: { "content-type": "application/json", "cache-control": "no-store" } });
}
