const PREFIX = 'ftl-gb-';
const CACHE = PREFIX + 'v2';
const FILES = [
  './',
  'index.html',
  'style.css',
  'app.js',
  'assets/telemetry.mjs',
  'assets/feedback.mjs',
  'manifest.webmanifest',
  'assets/icon-192.png',
  'assets/icon-512.png',
  'vendor/binjgb/binjgb.js',
  'vendor/binjgb/binjgb.wasm',
  'rom/follow-the-light-v0.1.0.gb',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => (await cache.match(event.request, { ignoreSearch: true })) ?? fetch(event.request)),
  );
});
