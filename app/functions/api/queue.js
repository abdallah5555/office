/* قراية طابور المكتب (GET) — نفس المسار اللي الوكلاء بيقروا منه */
const DEFAULT = "https://office-7q2m.pages.dev/api/queue";

export async function onRequestGet({ env }) {
  const url = env.QUEUE_READ_URL || DEFAULT;
  try {
    const r = await fetch(url, { headers: { "user-agent": "selim-group-office" }, cf: { cacheTtl: 20, cacheEverything: true } });
    let body = await r.text();
    try {
      const j = JSON.parse(body);
      if (j && typeof j === "object" && !j.source_updated_at) {
        j.source_updated_at = j.backlog_updated_at || j.generated_at || null;
        body = JSON.stringify(j);
      }
    } catch (_) {}
    return new Response(body, {
      status: r.status,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: "queue_unavailable" }), { status: 503, headers: { "content-type": "application/json" } });
  }
}
