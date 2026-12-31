import { MAX_FAILS, TRACKS } from './rules.mjs';
import { getLang, tr } from './i18n.mjs';
import { store } from './store.mjs';

export const $ = (id) => document.getElementById(id);
export const SIGN = { peak: '△', tunnel: '∩', diamond: '◇' };
export const pads = { L: $('pad-l'), C: $('pad-c'), R: $('pad-r') };

const SIDE_OF = { peak: ['L'], tunnel: ['R'], diamond: ['L', 'R'] };

export function percent(value) {
  return Math.floor(value * 100 + 1e-6);
}

export function bind(id, fn) {
  $(id).addEventListener('click', fn);
}

export function vibrate(pattern) {
  try { navigator.vibrate?.(pattern); } catch {}
}

export function flash(type) {
  for (const side of SIDE_OF[type]) {
    const el = pads[side];
    el.classList.remove('hint');
    void el.offsetWidth;
    el.classList.add('hint');
  }
}

export function menuButtons() {
  const screen = document.querySelector('.screen:not([hidden])');
  return screen ? [...screen.querySelectorAll('button')].filter((b) => b.offsetParent) : [];
}

export function moveFocus(step) {
  const buttons = menuButtons();
  if (!buttons.length) return;
  const at = buttons.indexOf(document.activeElement);
  buttons[(at + step + buttons.length) % buttons.length].focus();
}

export function clickFocused() {
  const buttons = menuButtons();
  const target = buttons.includes(document.activeElement) ? document.activeElement : buttons[0];
  target?.click();
}

export function showHud(judge) {
  const { fails, streak } = judge.stats;
  $('hud-lives').textContent = '●'.repeat(MAX_FAILS - fails) + '○'.repeat(fails);
  $('hud-acc').textContent = `${percent(judge.accuracy())}%`;
  $('hud-streak').textContent = `×${streak}`;
}

function resultLines(title, score, stats) {
  const reason = { win: 'rWin', over: 'rFails', low: 'rLow' }[title];
  const lines = [tr(reason, { p: score }), tr('streak', { n: stats.best })];
  const [type, missed] = Object.entries(stats.missed).sort((a, b) => b[1] - a[1])[0];
  if (missed) lines.push(tr('worst', { s: `${SIGN[type]} ${tr(type)}` }));
  if (stats.strays) lines.push(tr('strays', { n: stats.strays }));
  return lines;
}

export function showResult(title, score, stats) {
  $('result-title').textContent = tr(title);
  $('result-lines').replaceChildren(...resultLines(title, score, stats).map((text) => {
    const p = document.createElement('p');
    p.textContent = text;
    return p;
  }));
}

function trackButton(track, onPick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'track';
  const best = store.get(`best:${track.id}`, '');
  const name = document.createElement('strong');
  name.textContent = tr(track.id);
  const info = document.createElement('span');
  info.textContent = best ? tr('best', { p: best }) : `${track.bpm} BPM`;
  b.append(name, info);
  b.addEventListener('click', onPick);
  return b;
}

export function showTracks(onPick) {
  $('tracks').replaceChildren(...TRACKS.map((track, i) => trackButton(track, () => onPick(i))));
}

export function showTexts(muted, swapped) {
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = tr(el.dataset.t);
  pads.L.setAttribute('aria-label', `△ ${tr('peak')}`);
  pads.C.setAttribute('aria-label', `◇ ${tr('diamond')}`);
  pads.R.setAttribute('aria-label', `∩ ${tr('tunnel')}`);
  $('btn-pause').setAttribute('aria-label', tr('pause'));
  $('btn-lang').textContent = getLang().toUpperCase();
  $('btn-lang').setAttribute('aria-label', tr('lang'));
  $('btn-mute').textContent = `${tr('mute')}: ${muted ? '✕' : '♪'}`;
  $('btn-mute').setAttribute('aria-pressed', String(muted));
  $('btn-swap').textContent = tr('swap', { b: swapped ? 'B' : 'A' });
}

export function watchUpdates() {
  if (!('serviceWorker' in navigator)) return;
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) $('btn-update').hidden = false; });
  bind('btn-update', () => location.reload());
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
