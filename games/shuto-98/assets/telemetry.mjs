// © Gery Gerena — https://ggerena.cl
// Lightweight cookieless beacon telemetry for ggerena.cl games.
// Set ENDPOINT after deploying Cloudflare Worker (mine/game-telemetry).
const ENDPOINT = 'https://ggerena-game-telemetry.gery-gerena-ae6.workers.dev/e';

const SID = (typeof crypto !== 'undefined' && crypto.randomUUID)
  ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
  : Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-4);

const isMobile = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const isPwa = () => (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const curLang = () => (document.documentElement.lang || 'es').slice(0, 2).toLowerCase();

export function createTracker(game, opts = {}) {
  let startedAt = 0;
  function send(event, data = {}) {
    if (!ENDPOINT) return;
    try {
      const payload = JSON.stringify({
        game,
        event,
        sid: SID,
        device: isMobile() ? 'mobile' : 'desktop',
        lang: curLang(),
        pwa: isPwa(),
        ...data,
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon(ENDPOINT, new Blob([payload], { type: 'text/plain' }));
      } else {
        fetch(ENDPOINT, { method: 'POST', body: payload, keepalive: true }).catch(() => {});
      }
    } catch (_) {}
  }
  send('page_view', opts.version ? { meta: { v: opts.version } } : {});
  return {
    start(data = {}) {
      startedAt = performance.now();
      send('game_start', data);
    },
    elapsed() {
      return startedAt ? Math.max(0, Math.round((performance.now() - startedAt) / 1000)) : 0;
    },
    track: send,
  };
}
