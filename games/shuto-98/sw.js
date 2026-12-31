// © Gery Gerena — https://ggerena.cl
const CACHE = 'shuto98-v0.3.6';
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/vendor/three.module.min.js',
  './assets/vendor/THREE-LICENSE',
  './assets/track.mjs',
  './assets/sim.mjs',
  './assets/car-physics.mjs',
  './assets/collisions.mjs',
  './assets/driver.mjs',
  './assets/ps1.mjs',
  './assets/geometry.mjs',
  './assets/world.mjs',
  './assets/world-road.mjs',
  './assets/world-city.mjs',
  './assets/world-landmarks.mjs',
  './assets/world-sky.mjs',
  './assets/cars.mjs',
  './assets/input.mjs',
  './assets/audio.mjs',
  './assets/i18n.mjs',
  './assets/telemetry.mjs',
  './assets/env.mjs',
  './assets/version.mjs',
  './assets/feedback.mjs',
  './assets/feedback-data.mjs',
  './assets/feedback-dom.mjs',
  './assets/feedback-i18n.mjs',
  './assets/feedback-style.mjs',
  './assets/jersey10.ttf',
  './assets/jersey10-OFL.txt',
  './assets/dotgothic16-ja.ttf',
  './assets/dotgothic16-OFL.txt',
  './assets/icon-192.png',
  './assets/icon-512.png',
];

const key = url => url.split(/[?#]/)[0];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('shuto98-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const fresh = e.request.mode === 'navigate' || /\.(html|mjs|js)$/.test(key(e.request.url));
  e.respondWith(
    fetch(fresh ? new Request(e.request, { cache: 'no-cache' }) : e.request).then(res => {
      if (res.status === 200 && new URL(e.request.url).origin === self.location.origin) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(key(e.request.url), copy));
      }
      return res;
    }).catch(() => caches.match(key(e.request.url)))
  );
});
