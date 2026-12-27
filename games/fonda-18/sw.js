const PREFIX = 'fonda-18-';
const CACHE = `${PREFIX}v0.1.4`;
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/app.js',
  './assets/feedback.js',
  './assets/style.css',
  './assets/icon-192.png',
  './assets/icon-512.png',
];

const keyOf = (url) => url.split(/[?#]/)[0];

async function save(url, response) {
  if (response.status !== 200) return;
  const cache = await caches.open(CACHE);
  await cache.put(keyOf(url), response);
}

async function precache(file) {
  const url = new URL(file, self.location.href).href;
  const response = await fetch(url, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
  await save(url, response);
}

async function cleanOld() {
  const names = await caches.keys();
  const old = names.filter((name) => name.startsWith(PREFIX) && name !== CACHE);
  await Promise.all(old.map((name) => caches.delete(name)));
  await self.clients.claim();
}

async function networkFirst(event) {
  const { request } = event;
  try {
    const response = await fetch(request, { cache: 'no-cache' });
    event.waitUntil(save(request.url, response.clone()).catch(() => {}));
    return response;
  } catch (error) {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(keyOf(request.url));
    if (cached) return cached;
    throw error;
  }
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(Promise.all(FILES.map(precache)));
});
self.addEventListener('activate', (event) => event.waitUntil(cleanOld()));
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method === 'GET' && request.url.startsWith(self.registration.scope)) {
    event.respondWith(networkFirst(event));
  }
});
