/* سليم جروب — المكتب: service worker
   رقم الكاش بيتغيّر مع كل نشر (20261222063820)، والقشرة بتتحدث من الشبكة الأول. */
const V = "office-20261222063820";
const SHELL = [
  "/index.html",
  "/app.js?v=20261222063820",
  "/styles.css?v=20261222063820",
  "/manifest.webmanifest",
  "/icons/office-192.png",
  "/icons/office-512.png",
  "/fonts/cairo-arabic.woff2",
  "/fonts/cairo-latin.woff2"
];
const STATIC = /\.(png|jpg|jpeg|svg|ico|woff2?)$/i;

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

async function networkFirst(req, fallbackUrl) {
  try {
    const r = await fetch(req);
    if (r && r.ok) { const c = await caches.open(V); c.put(req, r.clone()); }
    return r;
  } catch (_) {
    const hit = await caches.match(req);
    if (hit) return hit;
    if (fallbackUrl) {
      const f = await caches.match(fallbackUrl);
      if (f) return f;
    }
    return new Response("offline", { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } });
  }
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // بيانات المكتب: شبكة الأول، وآخر نسخة ناجحة لو الشبكة وقعت
  if (url.pathname === "/api/data") {
    e.respondWith((async () => {
      try {
        const r = await fetch(req);
        if (r.ok) { const c = await caches.open(V); c.put("/__data", r.clone()); }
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

  // أيقونات وخطوط: كاش الأول (نادرًا ما بتتغير)
  if (STATIC.test(url.pathname)) {
    e.respondWith((async () => {
      const hit = await caches.match(req);
      if (hit) return hit;
      const r = await fetch(req);
      if (r && r.ok) { const c = await caches.open(V); c.put(req, r.clone()); }
      return r;
    })());
    return;
  }

  // القشرة (html/js/css): شبكة الأول عشان أي نشر جديد يوصل على طول
  e.respondWith(networkFirst(req, "/index.html"));
});

self.addEventListener("push", e => {
  let d = { title: "سليم جروب", body: "فيه جديد في المكتب", url: "/", tag: "office" };
  try { if (e.data) d = Object.assign(d, e.data.json()); } catch (_) {
    try { if (e.data) d.body = e.data.text(); } catch (__) {}
  }
  e.waitUntil((async () => {
    await self.registration.showNotification(d.title, {
      body: d.body, icon: "/icons/office-192.png", badge: "/icons/office-192.png",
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
