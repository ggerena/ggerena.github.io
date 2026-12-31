import { ERAS, ERA_ORDER, eraInfo } from './eras.mjs';
import { formatStr } from './i18n.mjs';

const LS_REACHED = 'classicRacingReached';

function reachedIndex() {
  try {
    const saved = localStorage.getItem(LS_REACHED);
    const index = ERA_ORDER.indexOf(saved);
    if (index >= 0) return index;
    return saved && Object.hasOwn(ERAS, saved) ? ERA_ORDER.length - 1 : 0;
  } catch (_) {
    return 0;
  }
}

export function markReached(era) {
  if (ERA_ORDER.indexOf(era) <= reachedIndex()) return;
  try { localStorage.setItem(LS_REACHED, era); } catch (_) {}
}

function el(tag, className, parent) {
  const node = document.createElement(tag);
  node.className = className;
  parent.appendChild(node);
  return node;
}

export function mountLevelSelect({ onPick, onTest }) {
  const backdrop = el('div', 'levels', document.body);
  backdrop.hidden = true;
  const box = el('div', 'levels-box', backdrop);
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-labelledby', 'levelsTitle');
  const title = el('h2', 'levels-title', box);
  title.id = 'levelsTitle';
  const list = el('div', 'levels-list', box);
  const closeBtn = el('button', 'levels-close', box);
  closeBtn.type = 'button';
  const page = document.querySelector('main');
  let opener = null;

  const isOpen = () => !backdrop.hidden;

  function close() {
    if (!isOpen()) return;
    backdrop.hidden = true;
    page.inert = false;
    opener?.focus?.();
  }

  function item(i) {
    const btn = el('button', 'levels-item', list);
    btn.type = 'button';
    btn.setAttribute('data-level', String(i + 1));
    return btn;
  }

  function lockedItem(T, i) {
    const btn = item(i);
    btn.disabled = true;
    btn.textContent = `🔒 ${i + 1}`;
    btn.setAttribute('aria-label', formatStr(T.levelLocked, { n: i + 1 }));
  }

  function openItem(T, id, i, current, pick) {
    const btn = item(i);
    btn.setAttribute('data-era', id);
    btn.textContent = T[eraInfo(id).badge];
    if (id === current) btn.setAttribute('aria-current', 'true');
    btn.addEventListener('click', () => {
      close();
      pick(id);
    });
  }

  function show(T, fill) {
    if (isOpen()) return;
    opener = document.activeElement;
    title.textContent = T.levelsTitle;
    closeBtn.textContent = T.levelsClose;
    list.innerHTML = '';
    fill();
    backdrop.hidden = false;
    page.inert = true;
    closeBtn.focus();
  }

  const open = (T, current) => show(T, () => {
    const reached = reachedIndex();
    ERA_ORDER.forEach((id, i) => (i > reached ? lockedItem(T, i) : openItem(T, id, i, current, onPick)));
  });
  const openAll = (T, current) => show(T, () => {
    Object.keys(ERAS).forEach((id, i) => openItem(T, id, i, current, onTest));
  });

  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  window.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    e.stopImmediatePropagation();
    if (e.key === 'Escape') close();
  }, true);

  return { open, openAll, close, isOpen };
}
