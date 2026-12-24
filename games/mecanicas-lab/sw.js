const CACHE = 'mecanicas-lab-v3';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './manifest.webmanifest',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/feedback.mjs',
  './assets/telemetry.mjs',
  './audio.mjs',
  './input.mjs',
  './m1-orbita.mjs',
  './m2-surf.mjs',
  './m3-sombra.mjs',
  './m4-eco.mjs',
  './m5-costura.mjs',
  './m6-gelatina.mjs',
  './main.mjs',
  './registry.mjs',
  './render25d.mjs',
  './s-brujula.mjs',
  './s-camara.mjs',
  './s-gamepad.mjs',
  './s-haptica.mjs',
  './s-movimiento.mjs',
  './s-util.mjs',
  './s-voz.mjs',
  './sensor-camera.mjs',
  './sensor-mic.mjs',
  './sensor-motion.mjs',
  './sensor-pad.mjs',
  './sensor-ui.mjs',
  './sensor-util.mjs',
  './sensors.mjs',
];

const precache = async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(ASSETS);
};

const dropOld = async () => {
  const names = await caches.keys();
  await Promise.all(names.filter((n) => n.startsWith('mecanicas-lab-') && n !== CACHE).map((n) => caches.delete(n)));
};

const networkFirst = async (request) => {
  const cache = await caches.open(CACHE);
  try {
    const fresh = await fetch(request);
    if (fresh.ok) cache.put(request, fresh.clone()).catch(() => {});
    return fresh;
  } catch {
    const hit = await cache.match(request, { ignoreSearch: true });
    if (hit) return hit;
    return request.mode === 'navigate' ? cache.match('./index.html') : Response.error();
  }
};

self.addEventListener('install', (e) => {
  e.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(dropOld().then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  e.respondWith(networkFirst(request));
});
