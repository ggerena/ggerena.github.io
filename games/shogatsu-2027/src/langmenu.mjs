import { LANGS, LANG_NAMES } from './i18n.mjs';

const MOVES = {
  ArrowDown: (i, n) => (i + 1) % n,
  ArrowUp: (i, n) => (i + n - 1) % n,
  Home: () => 0,
  End: (_, n) => n - 1,
};

function buildOption(lang) {
  const option = document.createElement('button');
  option.type = 'button';
  option.lang = lang;
  option.textContent = LANG_NAMES[lang];
  option.setAttribute('role', 'option');
  return option;
}

export function mountLangMenu(initial, onPick) {
  const root = document.getElementById('lang');
  const button = document.getElementById('btn-lang');
  const list = document.getElementById('lang-list');
  const options = LANGS.map(buildOption);
  let value = initial;

  function sync() {
    button.textContent = LANG_NAMES[value];
    button.lang = value;
    options.forEach((option) => option.setAttribute('aria-selected', String(option.lang === value)));
  }

  function toggle(open) {
    list.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    if (open) options[LANGS.indexOf(value)].focus({ preventScroll: true });
  }

  function close() {
    toggle(false);
    button.focus({ preventScroll: true });
  }

  function onKey(event) {
    if (event.key === 'Escape') close();
    const move = MOVES[event.key];
    if (!move) return;
    event.preventDefault();
    options[move(options.indexOf(document.activeElement), options.length)].focus();
  }

  options.forEach((option) => option.addEventListener('click', () => {
    value = option.lang;
    sync();
    close();
    onPick(value);
  }));
  button.addEventListener('click', () => toggle(list.hidden));
  list.addEventListener('keydown', onKey);
  addEventListener('pointerdown', (event) => {
    if (!root.contains(event.target)) toggle(false);
  });
  root.addEventListener('focusout', ({ relatedTarget }) => {
    if (relatedTarget && !root.contains(relatedTarget)) toggle(false);
  });
  list.append(...options);
  sync();
}
