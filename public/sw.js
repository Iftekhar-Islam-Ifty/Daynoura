// Daynoura — Static App Shell & Font Service Worker
// Caches ONLY static same-origin shell assets and public Google Fonts.
// NEVER caches Supabase auth tokens, API calls, passwords, or private user data.

const CACHE_NAME = 'daynoura-shell-v9';
const FONT_CACHE = 'daynoura-fonts-v1';

// Populated automatically during `vite build` with hashed JS/CSS/font assets in dist/assets/.
const BUILD_ASSETS = [];

const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.ico',
  '/icon.svg',
  '/icons/daynoura-192.png',
  '/icons/daynoura-512.png',
  '/apple-touch-icon.png',
  ...BUILD_ASSETS,
];

const REVALIDATE_ICON_OR_MANIFEST_RE = /^\/(manifest\.webmanifest|icon\.svg|favicon\.ico|apple-touch-icon\.png|icons\/.*)$/;

function cacheResponse(event, cacheName, req, resp) {
  if (!resp || !resp.ok || (resp.type !== 'basic' && resp.type !== 'cors')) return;
  try {
    const copy = resp.clone();
    const write = caches
      .open(cacheName)
      .then((cache) => cache.put(req, copy))
      .catch(() => {});
    if (event && typeof event.waitUntil === 'function') {
      event.waitUntil(write);
    }
  } catch {
    // Ignore clone/cache errors
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(PRECACHE_URLS.map((u) => cache.add(new Request(u, { cache: 'reload' }))))
      )
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  const keep = new Set([CACHE_NAME, FONT_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !keep.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Cache public Google Fonts safely (CacheFirst)
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONT_CACHE).then((cache) =>
        cache.match(req, { ignoreVary: true }).then((cached) => {
          if (cached) return cached;
          return fetch(req)
            .then((resp) => {
              if (resp && (resp.ok || resp.type === 'opaque')) {
                const copy = resp.clone();
                event.waitUntil(cache.put(req, copy).catch(() => {}));
              }
              return resp;
            })
            .catch(() => cached || Response.error());
        })
      )
    );
    return;
  }

  // Never intercept cross-origin requests (e.g., Supabase API/Auth)
  if (url.origin !== self.location.origin) return;

  // Never intercept Digital Asset Links or auth callback paths
  if (url.pathname.startsWith('/.well-known/')) return;

  // Network-first (no-cache) for manifest and brand icons so mobile/PWA icon updates appear promptly
  if (REVALIDATE_ICON_OR_MANIFEST_RE.test(url.pathname)) {
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((resp) => {
          cacheResponse(event, CACHE_NAME, req, resp);
          return resp;
        })
        .catch(() => caches.match(req, { ignoreVary: true }).then((c) => c || Response.error()))
    );
    return;
  }

  // Network-first for HTML navigations so users get instant updates, with complete SPA offline fallback
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((resp) => {
          cacheResponse(event, CACHE_NAME, req, resp);
          return resp;
        })
        .catch(async () => {
          const exact = await caches.match(req, { ignoreVary: true });
          if (exact) return exact;
          const noSearch = await caches.match(req, { ignoreSearch: true, ignoreVary: true });
          if (noSearch) return noSearch;
          return (
            (await caches.match('/', { ignoreVary: true })) ||
            (await caches.match('/index.html', { ignoreVary: true })) ||
            Response.error()
          );
        })
    );
    return;
  }

  // Stale-while-revalidate for static same-origin shell assets (JS, CSS, modules, images)
  event.respondWith(
    caches.match(req, { ignoreVary: true }).then((cached) => {
      const networkFetch = fetch(req)
        .then((resp) => {
          cacheResponse(event, CACHE_NAME, req, resp);
          return resp;
        })
        .catch(() => cached || Response.error());

      if (cached) {
        event.waitUntil(networkFetch.catch(() => {}));
        return cached;
      }
      return networkFetch;
    })
  );
});
