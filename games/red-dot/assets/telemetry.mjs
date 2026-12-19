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

const getRef = () => {
  try { return document.referrer ? (new URL(document.referrer).hostname.replace(/^www\./, '').slice(0, 48) || 'direct') : 'direct'; }
  catch (_) { return 'direct'; }
};
const getHost = () => {
  try { return (location.hostname || '').slice(0, 48) || 'local'; }
  catch (_) { return 'local'; }
};
const getParam = (a, b) => {
  try { const p = new URLSearchParams(location.search); return (p.get(a) || p.get(b) || '').trim().slice(0, 24); }
  catch (_) { return ''; }
};
const getReturning = (game) => {
  try {
    const k = 'ggSeen_' + game;
    const seen = localStorage.getItem(k) ? 1 : 0;
    localStorage.setItem(k, '1');
    return seen;
  } catch (_) { return 0; }
};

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
  const pageMeta = { ref: getRef(), host: getHost(), ret: getReturning(game) };
  if (opts.version) pageMeta.v = opts.version;
  const utm = getParam('utm_source', 'r');
  if (utm) pageMeta.utm = utm;
  const camp = getParam('utm_campaign', 'c');
  if (camp) pageMeta.camp = camp;
  send('page_view', { meta: pageMeta });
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
