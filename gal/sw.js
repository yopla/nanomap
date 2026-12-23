const SHELL_CACHE = "galactic-v1-shell-v1";
const ASSET_CACHE = "galactic-v1-assets-v1";
const CORE_SHELL_PATHS = [
  "./",
  "index.html",
  "manifest.json",
  "versions.js",
  "css/galactic.css",
  "js/glyphs.js",
  "js/audio.js",
  "js/lore-galactic.js",
  "js/data-galactic.js",
  "js/card-art.js",
  "js/engine.js",
  "js/renderer.js",
  "js/ui.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(async (cache) => {
      const scope = self.registration.scope;
      await Promise.allSettled(
        CORE_SHELL_PATHS.map(async (rel) => {
          const url = new URL(rel, scope).href;
          const res = await fetch(url, { cache: "reload" });
          if (res && res.ok) {
            await cache.put(url, res);
          }
        })
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => (k.startsWith("galactic-v1-shell-") || k.startsWith("galactic-v1-assets-")) && k !== SHELL_CACHE && k !== ASSET_CACHE)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  let url;
  try {
    url = new URL(req.url);
  } catch (_) {
    return;
  }
  if (url.origin !== self.location.origin) return;

  if (url.pathname.includes("/assets/")) {
    event.respondWith(
      caches.open(ASSET_CACHE).then(async (assetCache) => {
        const cached = await assetCache.match(req);
        if (cached) return cached;
        try {
          const res = await fetch(req);
          if (res && res.ok) {
            assetCache.put(req, res.clone()).catch(() => {});
          }
          return res;
        } catch (_) {
          return Response.error();
        }
      })
    );
    return;
  }

  event.respondWith(
    fetch(req, { cache: "no-cache" })
      .then((res) => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(SHELL_CACHE).then((c) => c.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(async () => {
        const shellCache = await caches.open(SHELL_CACHE);
        const cached = await shellCache.match(req);
        if (cached) return cached;
        if (req.mode === "navigate") {
          const fallback = await shellCache.match(new URL("index.html", self.registration.scope).href);
          if (fallback) return fallback;
        }
        return Response.error();
      })
  );
});
