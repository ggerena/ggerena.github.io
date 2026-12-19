const ENDPOINT = '';

const SID = (typeof crypto !== 'undefined' && crypto.randomUUID)
  ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
  : `${Date.now().toString(36)}x`;

const isMobile = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const isPwa = () => (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) || (typeof navigator !== 'undefined' && navigator.standalone === true);
const curLang = () => (typeof document !== 'undefined' ? (document.documentElement.lang || 'es').slice(0, 2).toLowerCase() : 'es');

export function createTracker(game, opts = {}) {
  function send(event, data = {}) {
    if (!ENDPOINT || typeof navigator === 'undefined') return;
    try {
      const payload = JSON.stringify({
        game,
        event,
        sid: SID,
        device: isMobile() ? 'mobile' : 'desktop',
        lang: curLang(),
        pwa: isPwa(),
        v: opts.version || '0.1.0',
        ...data,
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

  return {
    track: send,
  };
}
