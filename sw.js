/* Hebra: funciona sin conexión. Cambia VERSION al publicar una versión nueva. */
const VERSION = "hebra-v5-3";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png", "paula.jpg"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (u.hostname.endsWith("open-meteo.com")) return; /* datos en directo: siempre a la red */
  if (u.origin === location.origin) {
    if (u.pathname.endsWith(".mp4")) return; /* el vídeo va directo, con peticiones por rangos */
    if (u.pathname.includes("/ocr/")) { /* el escáner se guarda tras el primer uso y funciona sin conexión */
      e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { if (res.ok) { const c = res.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); } return res; })));
      return;
    }
    /* la página: primero la red (para recibir versiones nuevas), si no hay conexión, la copia guardada */
    if (e.request.mode === "navigate" || u.pathname.endsWith(".html") || u.pathname.endsWith("/")) {
      e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match("index.html"))));
      return;
    }
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
    return;
  }
  if (u.hostname.endsWith("googleapis.com") || u.hostname.endsWith("gstatic.com")) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { const c = res.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); return res; })));
  }
});
