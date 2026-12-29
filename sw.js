// Bump VERSION whenever a precached file changes.
const VERSION = 'v4';
const PREFIX = `boardgame-score:${self.registration.scope}:`;
const CACHE = PREFIX + VERSION;
const ASSETS = [
  './',
  './sea-salt/',
  './flip7/',
  './app.css',
  './score-input.js',
  './pwa.js',
  './manifest.webmanifest',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith(PREFIX) && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (event.request.mode === 'navigate') {
      url.pathname = url.pathname.replace(/\/index\.html$/, '/');
      url.search = '';
    }
    return await cache.match(url.href) || fetch(event.request);
  })());
});
