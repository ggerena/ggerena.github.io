import { createStage, followCamera } from './scene.mjs';
import { buildRoom } from './room.mjs';
import { createSoul, createFallenMarker, updateFallenMarker } from './soul.mjs';
import { createGuide } from './pulse.mjs';
import { createHands } from './hands.mjs';
import { createAudio } from './audio.mjs';
import { createInput } from './input.mjs';
import { createI18n } from './i18n.mjs';
import { createGame } from './game.mjs';
import { APP_VERSION, initFeedback } from './assets/feedback.mjs';
import { createTracker } from './assets/telemetry.mjs';

const GAME_ID = 'youre-already-dead';
const MAX_DT = 0.05;

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const titleEl = $('title');
const deadEl = $('dead');
const winEl = $('win');
const hudEl = $('hud');
const hintEl = $('hint');
const muteBtn = $('mute');
const energyWrap = $('energy-wrap');
const energyTrack = $('energy-track');
const energyFill = $('energy-fill');
const attemptEl = $('attempt');
const timerEl = $('timer');

const i18n = createI18n(document);
const stage = createStage(canvas);
const room = buildRoom(stage.scene);
const soul = createSoul(stage.scene);
const guide = createGuide(stage.scene);
const hands = createHands(stage.scene);
const audio = createAudio();
const input = createInput(canvas, { base: $('stick'), knob: $('stick-knob') });
const markers = [];

let game = null;
let snapCamera = true;
let lastWin = null;

const tracker = createTracker(GAME_ID, {
  version: APP_VERSION,
  context: () => ({ room: 1, state: game ? game.state : 'title' }),
});

function modalOpen() {
  const backdrop = document.getElementById('gg-fb-backdrop');
  return Boolean(backdrop && backdrop.classList.contains('open'));
}

function showOverlay(id) {
  titleEl.classList.toggle('hidden', id !== 'title');
  deadEl.classList.toggle('hidden', id !== 'dead');
  winEl.classList.toggle('hidden', id !== 'win');
  hudEl.classList.toggle('hidden', id === 'title' || id === 'dead' || id === 'win');
}

function onState(state, data) {
  if (state === 'title') showOverlay('title');
  else if (state === 'dead') showOverlay('dead');
  else if (state === 'won') {
    lastWin = data;
    $('win-time').textContent = `${data.time.toFixed(1)} s`;
    $('win-attempts').textContent = String(data.attempts);
    $('win-fallen').textContent = i18n.t('win.fallen', { n: data.fallen });
    showOverlay('win');
  } else showOverlay(null);

  if (state === 'intro') {
    input.reset();
    snapCamera = true;
  }
  if (state === 'dead') $('retry').focus({ preventScroll: true });
  if (state === 'won') $('again').focus({ preventScroll: true });
}

function addFallenMarker(x, z) {
  markers.push(createFallenMarker(stage.scene, x, z, markers.length));
}

function clearFallenMarkers() {
  for (const marker of markers) stage.scene.remove(marker.group);
  markers.length = 0;
}

game = createGame({
  soul,
  hands,
  guide,
  audio,
  track: (event, data) => tracker.track(event, data),
  onState,
  onFallen: addFallenMarker,
  onResetFallen: clearFallenMarkers,
});

function hintFor(snap) {
  if (snap.state === 'intro') return 'hint.intro';
  if (snap.state !== 'playing') return '';
  if (snap.grabbed) return 'hint.grab';
  if (soul.position.z < -24) return 'hint.portal';
  return 'hint.move';
}

let lastHintKey = '';
function refreshHud(snap) {
  const percent = Math.round(snap.energyNorm * 100);
  energyFill.style.width = `${percent}%`;
  energyTrack.setAttribute('aria-valuenow', String(percent));
  energyWrap.classList.toggle('low', snap.energyNorm < 0.35);
  attemptEl.textContent = snap.attempt ? i18n.t('hud.attempt', { n: snap.attempt }) : '';
  timerEl.textContent = `${snap.playTime.toFixed(1)} s`;

  const hintKey = hintFor(snap);
  const key = `${i18n.lang}:${hintKey}`;
  if (key === lastHintKey) return;
  lastHintKey = key;
  if (!hintKey) {
    hintEl.textContent = '';
    hintEl.classList.remove('on');
    return;
  }
  hintEl.textContent = i18n.t(hintKey);
  hintEl.classList.add('on');
}

function syncMute() {
  const muted = audio.isMuted();
  muteBtn.textContent = muted ? '🔇' : '🔊';
  muteBtn.setAttribute('aria-pressed', String(muted));
  muteBtn.setAttribute('aria-label', i18n.t(muted ? 'a11y.unmute' : 'a11y.mute'));
}

function wakeAudio() {
  audio.unlock();
  audio.resume();
}

function startRun() {
  wakeAudio();
  game.startRun();
}

function retry() {
  wakeAudio();
  game.retry();
}

function bindControls() {
  document.querySelectorAll('[data-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.unlock();
      i18n.setLang(btn.dataset.lang);
      syncMute();
      if (lastWin) $('win-fallen').textContent = i18n.t('win.fallen', { n: lastWin.fallen });
    });
  });

  $('play').addEventListener('click', startRun);
  $('again').addEventListener('click', startRun);
  $('retry').addEventListener('click', retry);
  deadEl.addEventListener('pointerdown', (event) => {
    if (event.target === deadEl) retry();
  });

  muteBtn.addEventListener('click', () => {
    audio.unlock();
    audio.setMuted(!audio.isMuted());
    syncMute();
  });

  window.addEventListener('pointerdown', () => audio.unlock(), { passive: true });
  window.addEventListener('keydown', () => audio.unlock());

  window.addEventListener('resize', () => stage.resize());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      audio.suspend();
      input.reset();
      return;
    }
    last = performance.now();
    if (game.state !== 'title' && game.state !== 'dead' && game.state !== 'won') audio.resume();
  });
}

function initFeedbackUi() {
  initFeedback({
    game: GAME_ID,
    version: APP_VERSION,
    pos: 'bottom-left',
    getContext: () => ({ room: 1, state: game.state, attempt: game.snapshot().attempt }),
    onOpen: () => {
      input.reset();
      tracker.track('feedback_open', { room: 1, state: game.state });
    },
  });
  const pill = document.getElementById('gg-fb-pill');
  $('feedback-btn').addEventListener('click', () => pill?.click());
}

let last = performance.now();
let elapsed = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000;
  last = now;
  if (modalOpen()) return;

  const dt = Math.min(MAX_DT, Math.max(0, raw));
  elapsed += dt;
  const snap = game.update(dt, elapsed, input.vector());
  for (const marker of markers) updateFallenMarker(marker, elapsed);
  room.update(elapsed, snap.state === 'won' ? 1.25 : 1);
  followCamera(stage.camera, soul.position, dt, snapCamera);
  snapCamera = false;
  stage.render();
  refreshHud(snap);
}

function boot() {
  i18n.apply();
  $('version').textContent = `v${APP_VERSION}`;
  bindControls();
  initFeedbackUi();
  syncMute();
  showOverlay('title');
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
  requestAnimationFrame(frame);
}

boot();
