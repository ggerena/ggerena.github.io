import { RANK_KANJI, t } from './i18n.mjs';
import { drawIcon } from './icons.mjs';
import { BOSS_ID, MICRO_IDS } from './microgames.mjs';
import { isUnlocked, opensOn } from './unlock.mjs';

const STORE = 'shogatsu-2027:';
const qs = (id) => document.getElementById(id);

export function load(key) {
  try {
    return localStorage.getItem(STORE + key);
  } catch {
    return null;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(STORE + key, String(value));
  } catch {
    return false;
  }
  return true;
}

function buildIcon(id) {
  const item = document.createElement('li');
  item.dataset.id = id;
  item.innerHTML = '<canvas width="112" height="112"></canvas>';
  drawIcon(item.firstChild, id);
  return item;
}

function makePlayable(item, onPick) {
  if (item.querySelector('button')) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.i18nLabel = `order_${item.dataset.id}`;
  button.append(...item.childNodes);
  button.addEventListener('click', () => onPick(item.dataset.id));
  item.append(button);
}

export function buildCatalog() {
  qs('catalog').append(...[...MICRO_IDS, BOSS_ID].map(buildIcon));
}

export function enableDev(onPick) {
  qs('dev-badge').hidden = false;
  qs('catalog').removeAttribute('aria-hidden');
  [...qs('catalog').children].forEach((item) => makePlayable(item, onPick));
}

export function syncLocks(now, dev) {
  [...qs('catalog').children].forEach(({ dataset }) => {
    if (isUnlocked(dataset.id, now, dev)) delete dataset.opens;
    else dataset.opens = opensOn(dataset.id);
  });
}

export function syncText(lang) {
  document.documentElement.lang = lang;
  document.title = `${t(lang, 'title')} — 2027`;
  document.querySelectorAll('[data-i18n]').forEach((node) => {
    node.textContent = t(lang, node.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-label]').forEach((node) => {
    node.setAttribute('aria-label', t(lang, node.dataset.i18nLabel));
  });
}

export function syncBest(lang, best) {
  qs('menu-best').textContent = best ? t(lang, 'best', { n: best }) : '';
}

export function syncSound(muted) {
  const button = qs('btn-sound');
  button.textContent = muted ? '🔇' : '🔊';
  button.setAttribute('aria-pressed', String(!muted));
}

export function syncResult(lang, { game, rank, best, isRecord }) {
  qs('rank-kanji').textContent = RANK_KANJI[rank];
  qs('rank-name').textContent = t(lang, rank);
  qs('result-score').textContent = String(game.score);
  qs('result-best').textContent = isRecord ? t(lang, 'newBest') : t(lang, 'best', { n: best });
  qs('result-stats').textContent = t(lang, 'stats', { n: game.won, l: game.level });
}

export function setMode(mode) {
  document.body.dataset.mode = mode;
}

export function focusOn(id) {
  qs(id).focus({ preventScroll: true });
}

export function onClick(id, action) {
  qs(id).addEventListener('click', action);
}
