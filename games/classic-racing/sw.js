const CACHE = 'classic-racing-v0.8.37';
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/i18n.mjs',
  './assets/eras.mjs',
  './assets/transition.mjs',
  './assets/engine.mjs',
  './assets/track.mjs',
  './assets/road-sim.mjs',
  './assets/rally-maze.mjs',
  './assets/road-cfgs.mjs',
  './assets/road-hazards.mjs',
  './assets/road-hits.mjs',
  './assets/road-body.mjs',
  './assets/road-line.mjs',
  './assets/road-gutter.mjs',
  './assets/road-rivals.mjs',
  './assets/render/road-projection.mjs',
  './assets/input.mjs',
  './assets/game-focus.mjs',
  './assets/gamepad.mjs',
  './assets/audio.mjs',
  './assets/music.mjs',
  './assets/fm-band.mjs',
  './assets/rave-band.mjs',
  './assets/band-kit.mjs',
  './assets/club-tunes.mjs',
  './assets/arcade-tunes.mjs',
  './assets/club-band.mjs',
  './assets/era-ui.mjs',
  './assets/share.mjs',
  './assets/objective.mjs',
  './assets/tricks.mjs',
  './assets/records.mjs',
  './assets/level-select.mjs',
  './assets/main.mjs',
  './assets/pwa.mjs',
  './assets/second-finger.mjs',
  './assets/version.mjs',
  './assets/telemetry.mjs',
  './assets/env.mjs',
  './assets/feedback.mjs',
  './assets/feedback-data.mjs',
  './assets/feedback-dom.mjs',
  './assets/feedback-i18n.mjs',
  './assets/feedback-style.mjs',
  './assets/render/lcd.mjs',
  './assets/render/arcade-hud.mjs',
  './assets/render/topdown.mjs',
  './assets/render/maze.mjs',
  './assets/render/night.mjs',
  './assets/render/handheld.mjs',
  './assets/render/turbo.mjs',
  './assets/render/eight-bit.mjs',
  './assets/render/eight-bit-world.mjs',
  './assets/render/eight-bit-cars.mjs',
  './assets/render/sixteen-bit.mjs',
  './assets/render/coast-view.mjs',
  './assets/render/coast-world.mjs',
  './assets/render/coast-shore.mjs',
  './assets/render/coast-sky.mjs',
  './assets/render/coast-hud.mjs',
  './assets/render/pixel-runs.mjs',
  './assets/render/coast-props.mjs',
  './assets/render/coast-cars.mjs',
  './assets/render/coast-car-art.mjs',
  './assets/render/thirty-two-bit.mjs',
  './assets/render/hero-car.mjs',
  './assets/render/car-weight.mjs',
  './assets/render/raster.mjs',
  './assets/render/apex-view.mjs',
  './assets/render/apex-textures.mjs',
  './assets/render/apex-sky.mjs',
  './assets/render/apex-world.mjs',
  './assets/render/apex-oval.mjs',
  './assets/render/cat-cliff.mjs',
  './assets/render/apex-antigrav.mjs',
  './assets/render/apex-fx.mjs',
  './assets/render/apex-hud.mjs',
  './assets/render/cockpit.mjs',
  './assets/render/poly-car.mjs',
  './assets/render/bakery.mjs',
  './assets/render/glide.mjs',
  './assets/render/glide-road.mjs',
  './assets/render/glide-cars.mjs',
  './assets/render/coupes.mjs',
  './assets/render/apex-ridge.mjs',
  './assets/render/coupe-rivals.mjs',
  './assets/render/glide-meadow.mjs',
  './assets/render/glide-rain.mjs',
  './assets/render/glide-tunnel.mjs',
  './assets/render/glide-ground.mjs',
  './assets/render/coupe-shapes.mjs',
  './assets/render/glide-art.mjs',
  './assets/render/glide-themes.mjs',
  './assets/render/glide-street.mjs',
  './assets/render/glide-touge.mjs',
  './assets/render/glide-summit.mjs',
  './assets/render/summit-art.mjs',
  './assets/render/summit-line.mjs',
  './assets/render/glide-fx.mjs',
  './assets/render/glide-hud.mjs',
  './assets/render/evolution-gate.mjs',
  './assets/render/transition-view.mjs',
  './assets/icon-192.png',
  './assets/icon-512.png',
];

const key = url => url.split(/[?#]/)[0];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(FILES))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener('message', e => {
  if (e.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k.startsWith('classic-racing-') && k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const scope = new URL(self.registration.scope);
  const url = new URL(e.request.url);
  // Only handle this game's own files; leave every other game on ggerena.cl untouched.
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.status === 200 && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(key(e.request.url), copy));
      }
      return res;
    }).catch(() => caches.open(CACHE)
      .then(c => c.match(key(e.request.url)))
      .then(r => r || Response.error()))
  );
});
