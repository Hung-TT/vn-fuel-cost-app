const CACHE_VERSION = 'xang-viet-v7';
const SHELL_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './shared/vietnam-metadata.js',
  './shared/vietnam-locations.js',
  './shared/route-service.js',
  './shared/calculator.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Always prefer fresh network response for API calls.
  if (url.pathname.includes('/api/')) {
    event.respondWith(fetch(request));
    return;
  }

  // Network-first for HTML, JS, CSS, and prices.json so updates apply immediately while keeping offline fallback.
  event.respondWith(
    fetch(request)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          const cacheKey = request.mode === 'navigate' ? './index.html' : request;
          caches.open(CACHE_VERSION).then((cache) => cache.put(cacheKey, copy));
        }
        return res;
      })
      .catch(() => caches.match(request.mode === 'navigate' ? './index.html' : request))
  );
});
