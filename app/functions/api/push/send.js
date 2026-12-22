import { sendWebPush } from "../../lib/push.js";

export async function onRequestPost({ request, env }) {
  if (!env.VAPID_PRIVATE_JWK || !env.VAPID_PUBLIC_KEY) {
    return json({ error: "push_not_configured" }, 503);
  }
  let body;
  try { body = await request.json(); } catch (_) { return json({ error: "bad_json" }, 400); }
  if (!body || !body.subscription) return json({ error: "subscription_missing" }, 400);

  const title = String(body.title || "مكتب الشركة").slice(0, 120);
  const text = String(body.body || "فيه جديد في المكتب").slice(0, 400);
  const url = typeof body.url === "string" && body.url.startsWith("/") ? body.url : "/";
  const payload = JSON.stringify({ title, body: text, url, tag: body.tag || "office-test" });

  let privateJwk;
  try { privateJwk = JSON.parse(env.VAPID_PRIVATE_JWK); } catch (_) { return json({ error: "bad_vapid_key" }, 500); }

  try {
    const r = await sendWebPush({
      subscription: body.subscription, payload, privateJwk,
      publicKey: env.VAPID_PUBLIC_KEY, ttl: 600
    });
    if (!r.ok) return json({ error: "push_failed", status: r.status, detail: r.text }, 502);
    return json({ ok: true, status: r.status });
  } catch (e) {
    return json({ error: e.message || "push_error" }, 500);
  }
}

function json(obj, status) {
  return new Response(JSON.stringify(obj), { status: status || 200, headers: { "content-type": "application/json", "cache-control": "no-store" } });
}
