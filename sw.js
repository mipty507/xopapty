// Xopa : l'app marche hors connexion avec les derniers prix telecharges.
const SHELL = "xopa-shell-v1";
const DATA = "op-data";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== SHELL && k !== DATA).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (url.pathname.endsWith("ofertas.json")) {
    // prix : reseau d'abord, sinon la derniere version gardee
    e.respondWith(fetch(e.request).then(r => {
      const copy = r.clone();
      caches.open(DATA).then(c => c.put("ofertas.json", copy));
      return r;
    }).catch(() => caches.open(DATA).then(c => c.match("ofertas.json"))));
    return;
  }
  if (url.origin !== location.origin) return;
  if (e.request.mode === "navigate") {
    // la page : reseau d'abord pour recevoir les nouvelles versions de l'app, cache si hors connexion
    e.respondWith(fetch(e.request).then(r => {
      const copy = r.clone();
      caches.open(SHELL).then(c => c.put("./", copy));
      return r;
    }).catch(() => caches.match("./")));
    return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
