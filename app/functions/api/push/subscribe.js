import { saveSub, dropSub, storageKind } from "../../lib/store.js";

export async function onRequestPost({ request, env }) {
  let body;
  try { body = await request.json(); } catch (_) { return json({ error: "bad_json" }, 400); }
  if (!body || !body.subscription || !body.subscription.endpoint) return json({ error: "subscription_missing" }, 400);
  try {
    if (body.remove) { await dropSub(env, body.subscription.endpoint); return json({ ok: true, removed: true }); }
    await saveSub(env, body.subscription, { ua: request.headers.get("user-agent") || "" });
    return json({ ok: true, storage: storageKind(env) });
  } catch (e) {
    return json({ error: e.message || "store_failed" }, 503);
  }
}
function json(o, s) { return new Response(JSON.stringify(o), { status: s || 200, headers: { "content-type": "application/json", "cache-control": "no-store" } }); }
