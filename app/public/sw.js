/* مكتب الشركة — service worker */
const V = "office-v4";
const SHELL = [
  "/", "/index.html", "/styles.css?v=2", "/app.js?v=2", "/manifest.webmanifest",
  "/icons/zewoo-icon-192.png", "/icons/zewoo-icon-512.png",
  "/fonts/cairo-arabic.woff2", "/fonts/cairo-latin.woff2"
];

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(V);
    await Promise.allSettled(SHELL.map(u => c.add(new Request(u, { cache: "reload" }))));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (url.pathname.startsWith("/api/data")) {
    e.respondWith((async () => {
      try {
        const r = await fetch(req);
        if (r.ok) { const c = await caches.open(V); await c.put("/__data", r.clone()); }
        return r;
      } catch (_) {
        const hit = await caches.match("/__data");
        if (hit) return hit;
        return new Response(JSON.stringify({ error: "offline" }), { status: 503, headers: { "content-type": "application/json" } });
      }
    })());
    return;
  }
  if (url.pathname.startsWith("/api/")) return;

  e.respondWith((async () => {
    const hit = await caches.match(req);
    const net = fetch(req).then(r => {
      if (r && r.ok) caches.open(V).then(c => c.put(req, r.clone()));
      return r;
    }).catch(() => null);
    return hit || (await net) || new Response("offline", { status: 503 });
  })());
});

self.addEventListener("push", e => {
  let d = { title: "مكتب الشركة", body: "فيه جديد في المكتب", url: "/", tag: "office" };
  try {
    if (e.data) { const j = e.data.json(); d = Object.assign(d, j); }
  } catch (_) {
    try { if (e.data) d.body = e.data.text(); } catch (__) {}
  }
  e.waitUntil((async () => {
    await self.registration.showNotification(d.title, {
    body: d.body, icon: "/icons/zewoo-icon-192.png", badge: "/icons/zewoo-icon-192.png",
      dir: "rtl", lang: "ar", tag: d.tag, renotify: true, data: { url: d.url || "/" }, vibrate: [80, 40, 80]
    });
    const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of list) c.postMessage({ type: "push", title: d.title, body: d.body, at: Date.now() });
  })());
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  const target = (e.notification.data && e.notification.data.url) || "/";
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of list) { if (c.url.includes(location.origin) && "focus" in c) return c.focus(); }
    if (self.clients.openWindow) return self.clients.openWindow(target);
  })());
});
