(function () {
  const LANGS = [
    { code: 'en', short: 'EN', name: 'English', tag: 'en' },
    { code: 'es', short: 'ES', name: 'Español', tag: 'es' },
    { code: 'pt', short: 'PT', name: 'Português (BR)', tag: 'pt-BR' },
    { code: 'ja', short: '日本語', name: '日本語', tag: 'ja' },
  ];
  const MOVE = {
    ArrowDown: (i, n) => (i + 1) % n,
    ArrowUp: (i, n) => (i + n - 1) % n,
    Home: () => 0,
    End: (i, n) => n - 1,
  };
  const OPEN_AT = { ArrowDown: 0, ArrowUp: LANGS.length - 1 };
  const selector = document.querySelector('.lang');
  const browser = pickLang(navigator.language);
  let current = 'en';

  function pickLang(value) {
    const code = String(value || '').slice(0, 2).toLowerCase();
    return Object.hasOwn(i18n, code) ? code : 'en';
  }

  function make(tag, props, attrs) {
    const node = Object.assign(document.createElement(tag), props);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    return node;
  }

  const trigger = make('button', { type: 'button', className: 'lang-btn' }, {
    'aria-haspopup': 'listbox',
    'aria-expanded': 'false',
    'aria-controls': 'lang-list',
  });
  const short = make('span', { className: 'lang-code' }, {});
  trigger.append(short, make('span', { className: 'lang-caret' }, { 'aria-hidden': 'true' }));
  const list = make('div', { id: 'lang-list', className: 'lang-list frame', hidden: true }, { role: 'listbox' });
  const options = LANGS.map(item => {
    const option = make('button', { type: 'button', className: 'lang-opt', lang: item.tag, textContent: item.name, tabIndex: -1 }, {
      role: 'option',
      'data-lang': item.code,
    });
    option.addEventListener('click', () => choose(item.code));
    return option;
  });
  list.append(...options);
  selector.replaceChildren(trigger, list);

  function applyText(text) {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      el.textContent = text[el.dataset.i18n];
    });
    document.querySelectorAll('[data-i18n-label]').forEach(el => {
      el.setAttribute('aria-label', text[el.dataset.i18nLabel]);
    });
    document.querySelectorAll('[data-href-ja]').forEach(el => {
      el.href = current === 'ja' ? el.dataset.hrefJa : el.dataset.hrefDefault;
    });
  }

  function syncMenu(item, label) {
    short.textContent = item.short;
    short.lang = item.tag;
    trigger.setAttribute('aria-label', `${label}: ${item.name}`);
    list.setAttribute('aria-label', label);
    options.forEach(option => {
      option.setAttribute('aria-selected', String(option.dataset.lang === item.code));
    });
  }

  function setLanguage(value) {
    current = pickLang(value);
    const text = i18n[current];
    const item = LANGS.find(entry => entry.code === current);
    document.documentElement.lang = item.tag;
    applyText(text);
    syncMenu(item, text['ui-lang']);
    window.dispatchEvent(new CustomEvent('gg:lang', { detail: current }));
  }

  function syncLanguage() {
    let lang = browser;
    try {
      lang = localStorage.getItem('siteLang') || browser;
    } catch {}
    setLanguage(lang);
  }

  function onOutside(event) {
    if (!selector.contains(event.target)) closeMenu(false);
  }

  function openMenu(index) {
    list.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    document.addEventListener('pointerdown', onOutside, true);
    const selected = options.findIndex(option => option.dataset.lang === current);
    options[index ?? selected].focus();
  }

  function closeMenu(restoreFocus = true) {
    if (list.hidden) return;
    list.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', onOutside, true);
    if (restoreFocus) trigger.focus();
  }

  function choose(lang) {
    setLanguage(lang);
    try {
      localStorage.setItem('siteLang', lang);
    } catch {}
    closeMenu();
  }

  function onListKey(event) {
    const move = MOVE[event.key];
    if (move) {
      event.preventDefault();
      options[move(options.indexOf(document.activeElement), options.length)].focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu(true);
    } else if (event.key === 'Tab') {
      closeMenu(false);
    }
  }

  trigger.addEventListener('click', () => {
    if (list.hidden) openMenu();
    else closeMenu();
  });
  trigger.addEventListener('keydown', event => {
    if (!Object.hasOwn(OPEN_AT, event.key)) return;
    event.preventDefault();
    openMenu(OPEN_AT[event.key]);
  });
  list.addEventListener('keydown', onListKey);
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
