// © Gery Gerena — https://ggerena.cl
// Lightweight cookieless beacon telemetry for ggerena.cl games.
// No envía nada en dev (localhost o file:).
import { isDev } from './env.mjs';

const ENDPOINT = 'https://ggerena-game-telemetry.gery-gerena-ae6.workers.dev/e';

const SID = (typeof crypto !== 'undefined' && crypto.randomUUID)
  ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
  : Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-4);

const isMobile = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const isPwa = () => (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const curLang = () => (document.documentElement.lang || 'es').slice(0, 2).toLowerCase();

const siteOf = (host) => {
  const parts = host.split('.');
  const keep = /^[a-z]{2}$/.test(parts[parts.length - 1]) && /^(co|com|org|net|gob|gov|edu|ac)$/.test(parts[parts.length - 2]) ? 3 : 2;
  return parts.slice(-keep).join('.');
};
const getRef = () => {
  try { return document.referrer ? (siteOf(new URL(document.referrer).hostname).slice(0, 48) || 'direct') : 'direct'; }
  catch (_) { return 'direct'; }
};
const getHost = () => {
  try { return (location.hostname || '').slice(0, 48) || 'local'; }
  catch (_) { return 'local'; }
};
const SOURCES = new Set(['wa', 'ig', 'x', 'li', 'fb', 'tt', 'yt', 'th', 'bsky', 'mail', 'qr', 'gh', 'dc', 'tg', 'share']);
const getParam = (a, b) => {
  try { const p = new URLSearchParams(location.search); const v = (p.get(a) || p.get(b) || '').trim(); return /^(?=.*[a-z])(?!.*\d{6})[\w-]{1,24}$/i.test(v) ? v : ''; }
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

const ERROR_LIMIT = 3;

const beacon = (body) => {
  try { return navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'text/plain' })); } catch (_) { return false; }
};

function scrub(text) {
  return String(text)
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/https?:\/\/\S+/gi, '[url]')
    .replace(/[^\s@]+@[^\s@]+/g, '[email]')
    .replace(/\d{6,}/g, '[n]')
    .slice(0, 120);
}

const OWN = location.origin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function stackPlace(err) {
  const m = String(err.stack || '').replace(/#\S*/g, '').match(new RegExp(OWN + '/[^\\s?#:]*?([\\w.-]+\\.(?:m?js|html))(?:\\?[^\\s#:]*)?:(\\d+):\\d+'));
  return m ? { f: m[1], l: Number(m[2]) } : { f: '', l: 0 };
}

function errorMeta(e) {
  const err = e.reason || e.error || {};
  const place = String(e.filename).startsWith(location.origin + '/') ? { f: e.filename.split(/[?#]/)[0].split('/').pop(), l: e.lineno || 0 } : stackPlace(err);
  if (!/^[\w.-]+\.(m?js|html)$/.test(place.f)) place.f = '';
  return { m: scrub(e.message || err.message || err), f: place.f.slice(0, 40), l: place.l };
}

function safeContext(fn) {
  try { return (fn && fn()) || {}; } catch (_) { return {}; }
}

function watchErrors(send) {
  let count = 0;
  const onError = (e) => {
    if (count >= ERROR_LIMIT) return;
    count += 1;
    try { send('js_error', { meta: errorMeta(e) }); } catch (_) {}
  };
  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onError);
}

function watchLeaves(send, context) {
  let active = 0;
  let since = performance.now();
  let visible = document.visibilityState !== 'hidden';
  let leaves = 0;
  const leave = () => {
    if (!visible) return;
    visible = false;
    active += performance.now() - since;
    leaves += 1;
    send('session_end', { duration_s: Math.round(active / 1000), meta: { n: leaves, ...safeContext(context) } });
  };
  const back = () => { visible = true; since = performance.now(); };
  document.addEventListener('visibilitychange', () => (document.visibilityState === 'hidden' ? leave() : back()));
  window.addEventListener('pagehide', leave);
}

export function createTracker(game, opts = {}) {
  let startedAt = 0;
  function send(event, data = {}) {
    if (!ENDPOINT || isDev()) return;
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
      if (!beacon(payload)) fetch(ENDPOINT, { method: 'POST', body: payload, keepalive: true }).catch(() => {});
    } catch (_) {}
  }
  const pageMeta = { ref: getRef(), host: getHost(), ret: getReturning(game) };
  if (opts.version) pageMeta.v = opts.version;
  const utm = getParam('utm_source', 'r').toLowerCase();
  if (utm) pageMeta.utm = SOURCES.has(utm) ? utm : 'other';
  const camp = getParam('utm_campaign', 'c');
  if (camp) pageMeta.camp = camp;
  send('page_view', { meta: pageMeta });
  watchErrors(send);
  watchLeaves(send, opts.context);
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
