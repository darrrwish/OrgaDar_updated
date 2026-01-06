/* Service Worker for OrgaDar
   - Cache-first for static assets
   - Network-first for navigations
   - Runtime caching for Tailwind CDN + Google Fonts (offline after first load)
*/
const CACHE_NAME = "orgadar-cache-v2.1.0";

const PRECACHE_URLS = [
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/manifest.json",
  "./index.html",
  "./offline.html",
  "./src/css/styles.css",
  "./src/js/app.js",
  "./src/js/config.js",
  "./src/js/components/birth.js",
  "./src/js/components/confirm.js",
  "./src/js/components/dailyContent.js",
  "./src/js/components/i18n.js",
  "./src/js/components/ideas.js",
  "./src/js/components/modals.js",
  "./src/js/components/notes.js",
  "./src/js/components/notifications.js",
  "./src/js/components/overview.js",
  "./src/js/components/paths.js",
  "./src/js/components/router.js",
  "./src/js/components/settings.js",
  "./src/js/components/tasks.js",
  "./src/js/components/toast.js",
  "./src/js/constants.js",
  "./src/js/main.js",
  "./src/js/services/ayahService.js",
  "./src/js/services/googleDriveService.js",
  "./src/js/services/pocketbaseService.js",
  "./src/js/services/quoteService.js",
  "./src/js/store/store.js",
  "./src/js/utils/date.js",
  "./src/js/utils/debounce.js",
  "./src/js/utils/dom.js",
  "./src/js/utils/escape.js",
  "./src/js/utils/storage.js",
  "./src/js/utils/uid.js",
  "./src/js/utils/validation.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await cache.addAll(PRECACHE_URLS);
      self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => (k !== CACHE_NAME ? caches.delete(k) : Promise.resolve())));
      self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;

  if (req.method !== "GET") return;

  const url = new URL(req.url);
  const isSameOrigin = url.origin === self.location.origin;

  const isFonts =
    url.hostname === "fonts.googleapis.com" ||
    url.hostname === "fonts.gstatic.com";

  const isTailwind =
    url.hostname === "cdn.tailwindcss.com";

  const isApis =
    url.hostname === "api.alquran.cloud" ||
    url.hostname === "api.quotable.io";

  // Only handle same-origin, fonts, tailwind, and the two APIs.
  if (!isSameOrigin && !isFonts && !isTailwind && !isApis) return;

  // Navigation (same-origin only)
  if (isSameOrigin && req.mode === "navigate") {
    event.respondWith(networkFirst(req));
    return;
  }

  // Fonts & Tailwind: cache-first + background revalidate (works offline after first load)
  if (isFonts || isTailwind) {
    event.respondWith(staleWhileRevalidate(req));
    return;
  }

  // APIs: network-first, fallback to cached response if available
  if (isApis) {
    event.respondWith(networkFirst(req, true));
    return;
  }

  // Default (same-origin static)
  event.respondWith(staleWhileRevalidate(req));
});

// Handle notification clicks (open / focus app)
self.addEventListener("notificationclick", (event) => {
  event.notification?.close();
  const urlToOpen = event.notification?.data?.url || "./index.html";

  event.waitUntil(
    (async () => {
      const allClients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });

      // Try focusing an existing tab
      for (const client of allClients) {
        if (client.url && client.url.includes("index.html")) {
          try {
            await client.navigate(urlToOpen);
          } catch {
            // ignore
          }
          return client.focus();
        }
      }

      // Otherwise open a new window
      if (self.clients.openWindow) {
        return self.clients.openWindow(urlToOpen);
      }
    })()
  );
});

async function staleWhileRevalidate(req) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(req, { ignoreVary: true });
  if (cached) {
    // update in background
    try {
      const fresh = await fetch(req);
      cache.put(req, fresh.clone());
    } catch {}
    return cached;
  }

  try {
    const fresh = await fetch(req);
    cache.put(req, fresh.clone());
    return fresh;
  } catch {
    // last resort
    const fallback = await cache.match("./offline.html");
    return fallback || new Response("Offline", { status: 503 });
  }
}

async function networkFirst(req, isApi = false) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const fresh = await fetch(req);
    // Cache successful responses
    if (fresh && fresh.status === 200) {
      cache.put(req, fresh.clone());
    }
    return fresh;
  } catch {
    const cached = await cache.match(req, { ignoreVary: true });
    if (cached) return cached;

    // For navigation, fallback to app shell/offline page
    if (!isApi) {
      const appShell = await cache.match("./index.html");
      return appShell || (await cache.match("./offline.html"));
    }

    return new Response("Offline", { status: 503 });
  }
}
