const PREFIX = 'gatitos-doctores-';
const CACHE = `${PREFIX}v0.4.0`;
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/app.js',
  './assets/feedback.js',
  './assets/style.css',
  './assets/bg-cover-ghibli.webp',
  './assets/bg-clinic-ghibli.webp',
  './assets/cover-doctors-ghibli.webp',
  './assets/patients-ghibli.webp',
  './assets/ears-ghibli.webp',
  './assets/doctors-ghibli.webp',
  './assets/walker-ghibli.webp',
  './assets/journey-morning-ghibli.webp',
  './assets/journey-rain-ghibli.webp',
  './assets/journey-night-ghibli.webp',
  './assets/icon.svg',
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
    const response = await fetch(request);
    if (request.method === 'GET' && response.ok) save(request.url, response.clone()).catch(() => {});
    return response;
  } catch (error) {
    const cached = await caches.match(keyOf(request.url), { ignoreSearch: true });
    if (cached) return cached;
    throw error;
  }
}

async function install() {
  const cache = await caches.open(CACHE);
  await Promise.all(FILES.map((file) => precache(file).catch(() => cache.add(file).catch(() => {}))));
  await self.skipWaiting();
}

self.addEventListener('install', (event) => event.waitUntil(install()));
self.addEventListener('activate', (event) => event.waitUntil(cleanOld()));
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(networkFirst(event));
});
