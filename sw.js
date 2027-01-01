/* IVE Civil Exam Calc Portal — Offline-First PWA Service Worker (Workbox 7.4.1 + Native Fallback) */
const CACHE_VERSION = 'ive-civil-v20270101-1';
const CORE_CACHE = `${CACHE_VERSION}-core`;
const CDN_CACHE = `${CACHE_VERSION}-cdn`;

const CORE_ASSETS = [
  './',
  './index.html',
  './con4318.html',
  './con4342.html',
  './con4334.html',
  './con4388.html',
  './manifest.webmanifest',
  './icon.svg'
];

let workboxReady = false;
try {
  importScripts('https://storage.googleapis.com/workbox-cdn/releases/7.4.1/workbox-sw.js');
  if (self.workbox) {
    workboxReady = true;
    self.workbox.setConfig({ debug: false });
    self.workbox.core.skipWaiting();
    self.workbox.core.clientsClaim();

    const { registerRoute } = self.workbox.routing;
    const { StaleWhileRevalidate, CacheFirst } = self.workbox.strategies;
    const { ExpirationPlugin } = self.workbox.expiration;
    const { CacheableResponsePlugin } = self.workbox.cacheableResponse;

    // 1. HTML pages: StaleWhileRevalidate (instant offline load + silent refresh)
    registerRoute(
      ({ request, url }) => request.mode === 'navigate' || url.pathname.endsWith('.html'),
      new StaleWhileRevalidate({
        cacheName: CORE_CACHE,
        plugins: [new CacheableResponsePlugin({ statuses: [0, 200] })]
      })
    );

    // 2. External CDN libraries & fonts (KaTeX, MathLive, Compute Engine, Tailwind, lz-string, Google Fonts)
    registerRoute(
      ({ url }) => [
        'cdn.jsdelivr.net',
        'unpkg.com',
        'cdn.tailwindcss.com',
        'fonts.googleapis.com',
        'fonts.gstatic.com'
      ].includes(url.hostname),
      new CacheFirst({
        cacheName: CDN_CACHE,
        plugins: [
          new CacheableResponsePlugin({ statuses: [0, 200] }),
          new ExpirationPlugin({ maxEntries: 120, maxAgeSeconds: 30 * 24 * 60 * 60 })
        ]
      })
    );
  }
} catch (e) {
  workboxReady = false;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CORE_CACHE)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((k) => k.startsWith('ive-civil-') && k !== CORE_CACHE && k !== CDN_CACHE)
          .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// Fallback fetch handler when Workbox CDN was unavailable during SW startup
if (!workboxReady) {
  self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;
    event.respondWith(
      caches.match(event.request).then((cached) => {
        const net = fetch(event.request).then((resp) => {
          if (resp && (resp.status === 200 || resp.type === 'opaque')) {
            const copy = resp.clone();
            const targetCache = event.request.url.startsWith(self.location.origin) ? CORE_CACHE : CDN_CACHE;
            caches.open(targetCache).then((c) => c.put(event.request, copy)).catch(() => {});
          }
          return resp;
        }).catch(() => cached);
        return cached || net;
      })
    );
  });
}
