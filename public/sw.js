// Daynoura — Static App Shell & Font Service Worker
// Caches ONLY static same-origin shell assets and public Google Fonts.
// NEVER caches Supabase auth tokens, API calls, passwords, or private user data.

const CACHE_NAME = 'daynoura-shell-v8';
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
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Cache public Google Fonts safely (CacheFirst)
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONT_CACHE).then((cache) =>
        cache.match(req).then((cached) => {
          if (cached) return cached;
          return fetch(req)
            .then((resp) => {
              if (resp && (resp.ok || resp.type === 'opaque')) {
                cache.put(req, resp.clone()).catch(() => {});
              }
              return resp;
            })
            .catch(() => cached);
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
          if (resp && resp.ok && resp.type === 'basic') {
            caches.open(CACHE_NAME).then((cache) => cache.put(req, resp.clone())).catch(() => {});
          }
          return resp;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Network-first for HTML navigations so users get instant updates
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((resp) => {
          if (resp && resp.ok && resp.type === 'basic') {
            caches.open(CACHE_NAME).then((cache) => cache.put(req, resp.clone())).catch(() => {});
          }
          return resp;
        })
        .catch(() => caches.match(req).then((c) => c || caches.match('/index.html')))
    );
    return;
  }

  // Stale-while-revalidate for static same-origin shell assets
  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((resp) => {
          if (resp && resp.ok && resp.type === 'basic') {
            caches.open(CACHE_NAME).then((cache) => cache.put(req, resp.clone())).catch(() => {});
          }
          return resp;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
