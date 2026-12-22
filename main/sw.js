const SHELL_CACHE = "sssa-shell-v3";
const ASSET_CACHE = "sssa-assets-v2";
const CORE_SHELL_PATHS = [
  "./",
  "index.html",
  "manifest.json",
  "css/app.css",
  "css/coop.css",
  "js/firebase-config.js",
  "js/coop-rtc.js",
  "js/universes.js",
  "js/map-gl.js",
  "js/app.js",
  "js/cinematics.js",
  "js/coop-ui.js",
  "js/boot.js",
  "versions.js",
  "assets/icon.svg",
  "assets/apple-touch-icon.png",
  "assets/icon-192.png",
  "assets/icon-512.png",
  "assets/ui/loupe_island.webp",
  "assets/ui/loupe_park.webp",
  "assets/ui/loupe_xeno.webp"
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
          .filter((k) => (k.startsWith("sssa-shell-") || k.startsWith("sssa-assets-")) && k !== SHELL_CACHE && k !== ASSET_CACHE)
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
        const cached = (await assetCache.match(req)) || (await caches.match(req));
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
        const cached = await caches.match(req);
        if (cached) return cached;
        if (req.mode === "navigate") {
          return caches.match(new URL("index.html", self.registration.scope).href);
        }
        return Response.error();
      })
  );
});
