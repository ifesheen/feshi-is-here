// Service worker: offline shell. Network-first for app files so updates land, cache fallback offline.
const VERSION = "dooreto-v7";
const SHELL = ["./", "index.html", "css/app.css", "assets/vendor/leaflet.js", "assets/vendor/leaflet.css",
  "js/app.js", "js/views.js", "js/planner.js", "js/router.js", "js/taxonomy.js", "js/util.js", "js/store.js", "js/share.js",
  "js/weather.js", "js/icons.js", "js/events.js", "data/places.json", "manifest.webmanifest", "icons/icon.svg", "assets/brand/logo-wordmark.svg",
  "assets/fonts/Vazirmatn-Regular.ttf", "assets/fonts/Vazirmatn-Medium.ttf", "assets/fonts/Vazirmatn-Bold.ttf"];
const TILES = "dooreto-tiles-v1";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k !== TILES).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.hostname === "tile.openstreetmap.org") {
    e.respondWith(caches.open(TILES).then(async (c) => {
      const hit = await c.match(req);
      const net = fetch(req).then((r) => { if (r.ok) { c.put(req, r.clone()); trim(c); } return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (url.origin !== location.origin) return; // routing, weather, geocoding: always live
  e.respondWith(fetch(req, { cache: "no-cache" }).then((r) => { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); return r; }).catch(() => caches.match(req)));
});

async function trim(cache, max = 600) {
  const keys = await cache.keys();
  if (keys.length > max) await Promise.all(keys.slice(0, keys.length - max).map((k) => cache.delete(k)));
}
