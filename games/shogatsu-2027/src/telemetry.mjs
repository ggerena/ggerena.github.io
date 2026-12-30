const ENDPOINT = 'https://ggerena-game-telemetry.gery-gerena-ae6.workers.dev/e';

const SID = (typeof crypto !== 'undefined' && crypto.randomUUID)
  ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
  : `${Date.now().toString(36)}x`;

const isMobile = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const isPwa = () => (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) || (typeof navigator !== 'undefined' && navigator.standalone === true);
const curLang = () => (typeof document !== 'undefined' ? (document.documentElement.lang || 'es').slice(0, 2).toLowerCase() : 'es');

function addLocationMeta(meta) {
  if (typeof location === 'undefined') return;
  if (location.hostname) meta.host = location.hostname;
  const params = new URLSearchParams(location.search);
  const r = params.get('r');
  const c = params.get('c');
  if (r) meta.r = r.slice(0, 32);
  if (c) meta.c = c.slice(0, 48);
}

function pageMeta({ version, dev }) {
  const meta = { v: version };
  if (typeof dev === 'function' ? dev() : dev) meta.dev = true;
  try {
    addLocationMeta(meta);
    if (typeof document !== 'undefined') {
      meta.ref = document.referrer ? new URL(document.referrer).hostname : 'direct';
    }
  } catch {}
  return meta;
}

export function createTracker(game, opts = {}) {
  function send(event, data = {}) {
    if (!ENDPOINT || typeof navigator === 'undefined') return;
    try {
      const baseMeta = pageMeta(opts);
      const mergedMeta = data.meta && typeof data.meta === 'object'
        ? { ...baseMeta, ...data.meta }
        : baseMeta;
      const payload = JSON.stringify({
        game,
        event,
        sid: SID,
        device: isMobile() ? 'mobile' : 'desktop',
        lang: curLang(),
        pwa: isPwa(),
        ...data,
        meta: mergedMeta,
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon(ENDPOINT, new Blob([payload], { type: 'text/plain' }));
      } else {
        fetch(ENDPOINT, { method: 'POST', body: payload, keepalive: true }).catch(() => {});
      }
    } catch {
      return;
    }
  }

  if (typeof window !== 'undefined') {
    send('page_view', { level: typeof location !== 'undefined' ? location.pathname : '/' });
  }

  return {
    track: send,
  };
}
