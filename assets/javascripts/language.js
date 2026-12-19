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
})();
