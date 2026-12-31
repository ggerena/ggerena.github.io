const PREFIX = 'ftl-web-';
const CACHE = PREFIX + 'v0.2.4';
const FILES = [
  './',
  'index.html',
  'style.css',
  'main.mjs',
  'game.mjs',
  'render.mjs',
  'actors.mjs',
  'audio.mjs',
  'cuco.mjs',
  'entities.mjs',
  'hazards.mjs',
  'input.mjs',
  'lamps.mjs',
  'levels.mjs',
  'maze.mjs',
  'props.mjs',
  'pulse.mjs',
  'puzzle.mjs',
  'sprites.mjs',
  'view.mjs',
  'manifest.webmanifest',
  'assets/env.mjs',
  'assets/feedback.mjs',
  'assets/feedback-data.mjs',
  'assets/feedback-dom.mjs',
  'assets/feedback-i18n.mjs',
  'assets/feedback-style.mjs',
  'assets/telemetry.mjs',
  'assets/version.mjs',
  'assets/icon-192.png',
  'assets/icon-512.png',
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
