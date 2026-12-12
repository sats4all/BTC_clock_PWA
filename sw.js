const CACHE = "btc-clock-pwa-v12-18-layout-centering-and-frame-palette";
const SHELL = ["./", "./index.html", "./styles.css?v=btc-clock-pwa-v12-18-layout-centering-and-frame-palette", "./app.js?v=btc-clock-pwa-v12-18-layout-centering-and-frame-palette", "./manifest.webmanifest", "./icon.svg", "./apple-touch-icon.png", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(SHELL))
  );
  // Activate the new version without waiting for the old PWA window to close.
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith("bitcoin-clock-") || key.startsWith("btc-clock-pwa-") || key.startsWith("btc-clock-studio-"))
      .filter(key => key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(event.request).then(cached => cached || fetch(event.request))
  );
});
