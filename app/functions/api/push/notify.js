import { listSubs, dropSub } from "../../lib/store.js";
import { sendWebPush } from "../../lib/push.js";

export async function onRequestPost({ request, env }) {
  const key = request.headers.get("x-office-key") || "";
  if (!env.NOTIFY_KEY || key !== env.NOTIFY_KEY) return json({ error: "unauthorized" }, 401);
  if (!env.VAPID_PRIVATE_JWK) return json({ error: "push_not_configured" }, 503);

  let body = {};
  try { body = await request.json(); } catch (_) {}
  const payload = JSON.stringify({
    title: String(body.title || "مكتب الشركة").slice(0, 120),
    body: String(body.body || "").slice(0, 400),
    url: typeof body.url === "string" && body.url.startsWith("/") ? body.url : "/",
    tag: body.tag || "office"
  });

  let subs = [];
  try { subs = await listSubs(env); } catch (e) { return json({ error: e.message }, 503); }
  if (!subs.length) return json({ ok: true, sent: 0, note: "no_subscribers" });

  let privateJwk; try { privateJwk = JSON.parse(env.VAPID_PRIVATE_JWK); } catch (_) { return json({ error: "bad_vapid_key" }, 500); }
  const results = [];
  for (const rec of subs) {
    const sub = rec.subscription || rec;
    try {
      const r = await sendWebPush({ subscription: sub, payload, privateJwk, publicKey: env.VAPID_PUBLIC_KEY, ttl: 3600 });
      results.push({ ok: r.ok, status: r.status });
      if (r.status === 404 || r.status === 410) await dropSub(env, sub.endpoint).catch(() => {});
    } catch (e) {
      const msg = String(e.message || "");
      results.push({ ok: false, error: msg });
      // اشتراك مكسور (مفتاح غلط أو endpoint مش مسموح) = ميت، يتمسح زي 404/410
      if (/Invalid point|keys_missing|endpoint_not_allowed|InvalidCharacter|subscription_missing/i.test(msg)) {
        await dropSub(env, sub.endpoint).catch(() => {});
      }
    }
  }
  return json({ ok: true, sent: results.filter(r => r.ok).length, total: results.length, results });
}
function json(o, s) { return new Response(JSON.stringify(o), { status: s || 200, headers: { "content-type": "application/json", "cache-control": "no-store" } }); }
