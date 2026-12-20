(function () {
  const selector = document.querySelector('.lang');
  const buttons = selector.querySelectorAll('button');
  const browser = navigator.language.slice(0, 2).toLowerCase();

  function syncLanguage() {
    let lang = browser;
    try {
      lang = localStorage.getItem('siteLang') || browser;
    } catch {}
    setLanguage(lang);
  }

  function setLanguage(lang) {
    if (!Object.hasOwn(i18n, lang)) lang = 'en';
    const text = i18n[lang];
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach(el => {
      el.textContent = text[el.dataset.i18n];
    });
    document.querySelectorAll('[data-i18n-label]').forEach(el => {
      el.setAttribute('aria-label', text[el.dataset.i18nLabel]);
    });
    buttons.forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.lang === lang));
    });
    window.dispatchEvent(new CustomEvent('gg:lang', { detail: lang }));
  }

  buttons.forEach(button => {
    button.addEventListener('click', () => {
      setLanguage(button.dataset.lang);
      try {
        localStorage.setItem('siteLang', button.dataset.lang);
      } catch {}
    });
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) syncLanguage();
  });
  window.addEventListener('storage', event => {
    if (event.key === 'siteLang') syncLanguage();
  });
  syncLanguage();
  selector.hidden = false;

  if (location.hostname === 'ggerena.cl') {
    const sid = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-4);
    const mobile = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    const url = 'https://ggerena-game-telemetry.gery-gerena-ae6.workers.dev/e';

    function sendEvent(event, meta) {
      try {
        const payload = JSON.stringify({
          game: 'site',
          event,
          sid,
          device: mobile ? 'mobile' : 'desktop',
          lang: (document.documentElement.lang || 'en').slice(0, 2).toLowerCase(),
          pwa: false,
          level: location.pathname.slice(0, 48) || '/',
          meta,
        });
        if (navigator.sendBeacon) {
          navigator.sendBeacon(url, new Blob([payload], { type: 'text/plain' }));
        } else {
          fetch(url, { method: 'POST', body: payload, keepalive: true }).catch(() => {});
        }
      } catch {}
    }

    window.ggTrack = sendEvent;
    try {
      let ref = 'direct';
      try { if (document.referrer) ref = new URL(document.referrer).hostname.replace(/^www\./, '').slice(0, 48) || 'direct'; } catch {}
      let utm = '', camp = '';
      try {
        const p = new URLSearchParams(location.search);
        utm = (p.get('utm_source') || p.get('r') || '').trim().slice(0, 24);
        camp = (p.get('utm_campaign') || p.get('c') || '').trim().slice(0, 24);
      } catch {}
      let ret = 0;
      try { ret = localStorage.getItem('ggSeen_site') ? 1 : 0; localStorage.setItem('ggSeen_site', '1'); } catch {}
      const meta = { ref, host: location.hostname.slice(0, 48), ret };
      if (utm) meta.utm = utm;
      if (camp) meta.camp = camp;
      sendEvent('page_view', meta);
    } catch {}
  }
})();
