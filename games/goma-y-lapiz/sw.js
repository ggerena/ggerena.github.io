const CACHE = 'goma-y-lapiz-v0.4.2';
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/build.mjs',
  './assets/duel-render.mjs',
  './assets/effects.mjs',
  './assets/env.mjs',
  './assets/erase.mjs',
  './assets/feedback-data.mjs',
  './assets/feedback-dom.mjs',
  './assets/feedback-i18n.mjs',
  './assets/feedback-style.mjs',
  './assets/feedback.mjs',
  './assets/game.mjs',
  './assets/goma-render.mjs',
  './assets/graphite.mjs',
  './assets/hud.mjs',
  './assets/i18n.mjs',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/input.mjs',
  './assets/install.mjs',
  './assets/intro.mjs',
  './assets/levels.mjs',
  './assets/machinery.mjs',
  './assets/mechanisms.mjs',
  './assets/paper.mjs',
  './assets/pencil-render.mjs',
  './assets/pencil.mjs',
  './assets/physics.mjs',
  './assets/render.mjs',
  './assets/residue.mjs',
  './assets/rules.mjs',
  './assets/sacapuntas-render.mjs',
  './assets/save.mjs',
  './assets/scenery.mjs',
  './assets/sound.mjs',
  './assets/stage.mjs',
  './assets/sticker.mjs',
  './assets/style.css',
  './assets/telemetry.mjs',
  './assets/themes.mjs',
  './assets/tinta-render.mjs',
  './assets/version.mjs',
  './assets/world.mjs',
];

const key = (url) => url.split(/[?#]/)[0];

async function save(url, response) {
  if (response.status === 200) {
    await (await caches.open(CACHE)).put(key(url), response);
  }
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(Promise.all(FILES.map(async (file) => {
    const url = new URL(file, self.location.href).href;
    const response = await fetch(url, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
    await save(url, response);
  })));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter((name) => name.startsWith('goma-y-lapiz-') && name !== CACHE);
    await Promise.all(old.map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    try {
      const response = await fetch(request, { cache: 'no-cache' });
      event.waitUntil(save(request.url, response.clone()).catch(() => {}));
      return response;
    } catch (error) {
      const cached = await (await caches.open(CACHE)).match(key(request.url));
      if (cached) return cached;
      throw error;
    }
  })());
});
