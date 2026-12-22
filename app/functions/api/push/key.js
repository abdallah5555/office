export async function onRequestGet({ env }) {
  if (!env.VAPID_PUBLIC_KEY) {
    return new Response(JSON.stringify({ error: "push_not_configured" }), { status: 503, headers: { "content-type": "application/json" } });
  }
  return new Response(JSON.stringify({ key: env.VAPID_PUBLIC_KEY }), {
    headers: { "content-type": "application/json", "cache-control": "no-store" }
  });
}
