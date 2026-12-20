const CACHE = 'turbo81-v15';
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/i18n.mjs',
  './assets/engine.mjs',
  './assets/feedback.mjs',
  './assets/lang-menu.mjs',
  './assets/telemetry.mjs',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/share-turbo81.jpg',
];

const key = url => url.split(/[?#]/)[0];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k.startsWith('turbo81-') && k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.status === 200) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(key(e.request.url), copy));
      }
      return res;
    }).catch(() => caches.match(key(e.request.url)))
  );
});
