// ChatTranslate — Service Worker: עבודה בלי אינטרנט + התראות
const CACHE = "ct-v37";
const SHELL = ["./", "index.html", "app.js", "i18n.js", "extras.js", "account.js", "live.js", "tts.js", "langs-start.js", "config.js", "manifest.json", "icon-192.png", "icon-512.png", "supabase.js", "qrcode.js"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("ct-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (u.origin === location.origin || /cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com/.test(u.host)) {
    // רשת קודם, ואם אין אינטרנט — מהזיכרון
    e.respondWith(fetch(e.request, u.origin === location.origin ? { cache: "no-cache" } : undefined).then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); } return r; })
      .catch(() => caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || (e.request.mode === "navigate" ? caches.open(CACHE).then(c => c.match("index.html")) : Response.error()))));
  }
});
self.addEventListener("push", e => {
  let d = {}; try { d = e.data.json(); } catch { d = { title: "ChatTranslate", body: e.data?.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || "ChatTranslate", { body: d.body || "", icon: "icon-192.png", badge: "icon-192.png", tag: d.chat, data: { chat: d.chat } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close(); const chat = e.notification.data?.chat;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    for (const c of list) { if (!c.url.startsWith(self.registration.scope)) continue; c.focus(); if (chat) c.postMessage({ chat }); return; }
    return self.clients.openWindow("./?chat=" + (chat || ""));
  }));
});
