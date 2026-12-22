import { validSession, gatePage } from "./lib/gate.js";

export async function onRequest(context) {
  const { request, next, env } = context;
  const url = new URL(request.url);
  const path = url.pathname;

  if (path === "/api/unlock") return next();
  if (path === "/api/push/notify") return next();
  if (path === "/sw.js" || path === "/manifest.webmanifest") return next();
  if (path.startsWith("/icons/") || path.startsWith("/fonts/") || path === "/favicon.ico") return next();

  if (await validSession(request, env)) {
    const res = await next();
    if (!path.startsWith("/api/")) {
      const headers = new Headers(res.headers);
      headers.set("cache-control", "no-store");
      return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
    }
    return res;
  }

  if (path.startsWith("/api/")) {
    return new Response(JSON.stringify({ error: "locked" }), {
      status: 401, headers: { "content-type": "application/json", "cache-control": "no-store" }
    });
  }
  if (path === "/" || path === "/index.html") {
    return new Response(gatePage(), {
      status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }
    });
  }
  return new Response("locked", {
    status: 401, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }
  });
}
