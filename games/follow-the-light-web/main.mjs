import { createRenderer } from './render.mjs';
import { createAudio } from './audio.mjs';
import { createInput } from './input.mjs';
import { createGame, startIntro, replay, updateGame } from './game.mjs';
import { initFeedback } from './assets/feedback.mjs';

const TOUCH = window.matchMedia('(pointer: coarse)').matches;
const HINTS = {
  hold: TOUCH ? 'Mantén presionada la pantalla' : 'Mantén presionado (clic o espacio)',
  move: TOUCH ? 'Arrastra para levitar · sigue la luz dorada' : 'WASD / flechas o arrastra · sigue la luz dorada',
  pull: '¡Tira hacia la luz!',
  orbs: 'Sigue las luces guía: se apagan si te quedas atrás',
  puzzle: 'Pisa las llamas · todas blancas = puente · todas rojas = Cuco',
  bridge: '¡Apareció el puente!',
  cuco: '¡Despertaste al Cuco! Huye o refúgiate en la luz',
  hunt: 'Algo te sigue… el Cuco no soporta la luz de los faroles',
  final: 'Sigue las luces hasta la Luz final · el Cuco acecha',
};
const BANNER_MS = 1500;

const $ = id => document.getElementById(id);
const canvas = $('game');
const ui = {
  title: $('title'), end: $('end'), hint: $('hint'), stats: $('stats'), mute: $('mute'), play: $('play'), again: $('again'),
  level: $('level'), banner: $('banner'),
};
const audio = createAudio();
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const game = createGame({ audio, hint: showHint, showEnd, level: showLevel });
let hintKey = null;
let bannerTimer = 0;
let last = performance.now();
let filterKey = '';

function showHint(key) {
  if (key === hintKey) return;
  hintKey = key;
  if (key) ui.hint.textContent = HINTS[key];
  ui.hint.classList.toggle('show', Boolean(key));
}

function showLevel({ index, total, name }) {
  ui.level.textContent = `${index + 1} / ${total}`;
  ui.level.classList.remove('hidden');
  ui.banner.textContent = `${index + 1} · ${name}`;
  ui.banner.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => ui.banner.classList.remove('show'), BANNER_MS);
}

function formatTime(s) {
  return `${s.toFixed(1).replace('.', ',')} s`;
}

function showEnd({ time, souls }) {
  const soulText = souls === 0 ? 'Ninguna alma tuya quedó atrás.' : `Dejaste ${souls} ${souls === 1 ? 'alma' : 'almas'} vagando en la oscuridad.`;
  const strong = document.createElement('strong');
  strong.textContent = formatTime(time);
  const span = document.createElement('span');
  span.textContent = soulText;
  ui.stats.replaceChildren(strong, span);
  ui.end.classList.remove('hidden');
  ui.again.focus({ preventScroll: true });
}

function syncMute() {
  const muted = audio.isMuted();
  ui.mute.textContent = muted ? '🔇' : '🔊';
  ui.mute.setAttribute('aria-label', muted ? 'Activar sonido' : 'Silenciar');
  ui.mute.setAttribute('aria-pressed', String(muted));
}

function applyFilter() {
  const sink = game.ghost.sink || 0;
  const warn = Math.min(1, game.shadow / 1.2);
  const sat = Math.max(0, 1 - 0.85 * sink - 0.2 * warn).toFixed(2);
  const bri = Math.max(0, 1 - 0.45 * sink).toFixed(2);
  const key = `${sat}|${bri}`;
  if (key === filterKey) return;
  filterKey = key;
  canvas.style.filter = sat === '1.00' && bri === '1.00' ? '' : `saturate(${sat}) brightness(${bri})`;
}

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  updateGame(game, input, dt);
  renderer.draw(game, input.drag);
  applyFilter();
  requestAnimationFrame(frame);
}

function bindUi() {
  ui.play.addEventListener('click', () => {
    audio.unlock();
    ui.play.blur();
    ui.title.classList.add('hidden');
    startIntro(game);
  });
  ui.again.addEventListener('click', () => {
    audio.unlock();
    ui.again.blur();
    ui.end.classList.add('hidden');
    replay(game);
  });
  ui.mute.addEventListener('click', e => {
    e.stopPropagation();
    audio.setMuted(!audio.isMuted());
    syncMute();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      input.reset();
      audio.suspend();
    } else audio.resume();
    last = performance.now();
  });
  window.addEventListener('resize', renderer.resize);
  window.visualViewport?.addEventListener('resize', renderer.resize);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
}

bindUi();
syncMute();
initFeedback();
renderer.resize();
requestAnimationFrame(frame);
