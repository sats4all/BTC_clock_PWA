const CACHE = "btc-clock-pwa-2026-12-25-background-toggle-thumb-menu-text-46";
const SHELL = ["./", "./index.html", "./styles.css?v=btc-clock-pwa-2026-12-25-background-toggle-thumb-menu-text-46", "./app.js?v=btc-clock-pwa-2026-12-25-background-toggle-thumb-menu-text-46", "./manifest.webmanifest", "./icon.svg", "./apple-touch-icon.png", "./icon-192.png", "./icon-512.png", "./background-miami.webp", "./background-matrix.webp", "./background-original.webp", "./background-nixie.webp"];

self.addEventListener("install", event => {
  // Finish caching the complete app shell before activating the new worker.
  // This avoids taking control with a partially cached release.
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(SHELL);
    await self.skipWaiting();
  })());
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
  const request = event.request;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigation must be network-first. With cache-first HTML, an installed
  // PWA can display the previous app shell before its post-load update check
  // installs the new worker and reloads the page. That creates the visible
  // "wrong layout, then reset" flash reported in mobile browsers.
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        return await fetch(request);
      } catch {
        return (await caches.match(request)) ||
               (await caches.match("./index.html")) ||
               Response.error();
      }
    })());
    return;
  }

  // Versioned CSS/JS and static assets remain cache-first for fast startup.
  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request))
  );
});
