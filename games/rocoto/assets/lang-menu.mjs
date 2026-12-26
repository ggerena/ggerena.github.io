// © Gery Gerena — https://ggerena.cl

const STOP = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchmove', 'touchend', 'click', 'wheel'];
let current = null;
const MOVE = {
  ArrowDown: (i, n) => (i + 1) % n,
  ArrowUp: (i, n) => (i < 0 ? n - 1 : (i + n - 1) % n),
  Home: () => 0,
  End: (i, n) => n - 1,
};

function place(pop, anchor) {
  const r = anchor.getBoundingClientRect();
  const vw = innerWidth, vh = innerHeight;
  pop.style.maxHeight = (vh - 12) + 'px';
  const w = Math.max(r.width, pop.offsetWidth), h = Math.min(pop.offsetHeight, vh - 12);
  const below = r.bottom + 6 + h <= vh - 6 || r.top < vh / 2;
  pop.style.left = Math.round(Math.min(Math.max(6, r.left + r.width / 2 - w / 2), vw - w - 6)) + 'px';
  pop.style.top = Math.round(below ? Math.min(r.bottom + 6, vh - h - 6) : Math.max(6, r.top - h - 6)) + 'px';
  pop.style.minWidth = Math.round(r.width) + 'px';
}

export function closeLangMenu() {
  current?.close();
}

export function openLangMenu(anchor, items, value, pick, cls = '') {
  closeLangMenu();
  const pop = document.createElement('div');
  pop.className = 'lm ' + cls;
  pop.setAttribute('role', 'listbox');
  if (anchor.getAttribute('aria-label')) pop.setAttribute('aria-label', anchor.getAttribute('aria-label'));
  pop.style.cssText = 'position:fixed;z-index:9995;left:0;top:0;visibility:hidden;overflow-y:auto;overscroll-behavior:contain';
  const opts = items.map((it) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lm-opt';
    b.setAttribute('role', 'option');
    b.setAttribute('aria-selected', String(it.value === value));
    if (it.lang) b.lang = it.lang;
    b.textContent = it.label;
    b.addEventListener('click', () => { close(); pick(it.value); });
    pop.append(b);
    return b;
  });
  STOP.forEach((ev) => pop.addEventListener(ev, (e) => e.stopPropagation()));
  const keys = (e) => {
    e.stopImmediatePropagation();
    const go = MOVE[e.key];
    if (!go && e.key !== 'Escape' && e.key !== 'Tab') return;
    e.preventDefault();
    if (go) opts[go(opts.indexOf(document.activeElement), opts.length)].focus();
    else close();
  };
  const swallow = (e) => { e.stopPropagation(); e.preventDefault(); };
  const outside = (e) => {
    if (pop.contains(e.target)) return;
    swallow(e);
    close();
    addEventListener('click', swallow, { capture: true, once: true });
    setTimeout(() => removeEventListener('click', swallow, true), 400);
  };
  const relayout = () => place(pop, anchor);
  function close() {
    if (current?.pop !== pop) return;
    current = null;
    pop.remove();
    removeEventListener('keydown', keys, true);
    removeEventListener('pointerdown', outside, true);
    removeEventListener('resize', relayout);
    anchor.setAttribute('aria-expanded', 'false');
    if (anchor.isConnected) anchor.focus({ preventScroll: true });
  }
  document.body.append(pop);
  place(pop, anchor);
  pop.style.visibility = '';
  addEventListener('keydown', keys, true);
  addEventListener('pointerdown', outside, true);
  addEventListener('resize', relayout);
  anchor.setAttribute('aria-expanded', 'true');
  current = { pop, close };
  (opts.find((b) => b.getAttribute('aria-selected') === 'true') || opts[0]).focus({ preventScroll: true });
}

export function langMenu(select, { cls = '' } = {}) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = select.className;
  btn.setAttribute('aria-haspopup', 'listbox');
  btn.setAttribute('aria-expanded', 'false');
  const copyLabel = () => { const l = select.getAttribute('aria-label'); if (l) btn.setAttribute('aria-label', l); };
  const sync = () => {
    const o = select.selectedOptions[0];
    btn.textContent = o ? o.textContent : '';
    btn.lang = o?.lang || '';
  };
  const desc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  Object.defineProperty(select, 'value', { configurable: true, get() { return desc.get.call(this); }, set(v) { desc.set.call(this, v); sync(); } });
  new MutationObserver(() => { copyLabel(); sync(); }).observe(select, { attributes: true, attributeFilter: ['aria-label'], subtree: true, childList: true, characterData: true });
  select.addEventListener('change', sync);
  select.hidden = true;
  select.tabIndex = -1;
  select.after(btn);
  copyLabel();
  sync();
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const items = [...select.options].map((o) => ({ value: o.value, label: o.textContent, lang: o.lang }));
    openLangMenu(btn, items, select.value, (v) => {
      if (v === select.value) return;
      select.value = v;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }, cls);
  });
  return btn;
}
