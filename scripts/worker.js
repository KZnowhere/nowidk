/* global version, assets */
const cacheName = "nowidk-static-" + version;
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) => cache.addAll(assets.map((path) => new Request(path, { cache: "reload" })))),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith("nowidk-static-") && key !== cacheName) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});

const routes = new Set(assets);
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || request.headers.has("range")) return;
  const { origin, pathname } = new URL(request.url);
  if (origin !== self.location.origin) return;
  const path = routes.has(pathname) ? pathname : pathname + "/";
  if (!routes.has(path)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      return (await cache.match(path)) ?? fetch(request);
    })(),
  );
});
