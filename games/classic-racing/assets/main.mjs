// Classic Racing — main loop, DOM wiring, evolution compositing and audio/telemetry.
import { STR, formatStr } from './i18n.mjs';
import { createGame } from './engine.mjs';
import { APEX_CFG, createRoad } from './road-sim.mjs';
import { createAudio } from './audio.mjs';
import { createTracker } from './telemetry.mjs';
import { mountFeedback } from './feedback.mjs';
import { bindInput } from './input.mjs';
import { drawLcd, drawLcdIcon } from './render/lcd.mjs';
import { drawEightBit, drawEightBitIcon } from './render/eight-bit.mjs';
import { drawSixteenBit, drawSixteenBitIcon } from './render/sixteen-bit.mjs';
import { drawThirtyTwoBit, drawThirtyTwoBitIcon } from './render/thirty-two-bit.mjs';
import { prepareSky } from './render/apex-sky.mjs';
import { createTransitionView } from './render/transition-view.mjs';
import {
  EVOLVE_AT, EVOLVE_16_AT, EVOLVE_32_AT, META_PASSES,
  SCREEN_W as W, SCREEN_H as H, isTransitioning,
} from './transition.mjs';

const APP_VERSION = '0.5.0';
const GAME_ID = 'classic-racing';
const LS_LANG = 'classicRacingLang';
const LS_BEST = 'classicRacingBest';
const LS_MUTE = 'classicRacingMute';

const $ = (id) => document.getElementById(id);
const canvas = $('screen');
const ctx = canvas.getContext('2d');
const nextCanvas = document.createElement('canvas');
nextCanvas.width = W;
nextCanvas.height = H;
const nextCtx = nextCanvas.getContext('2d');
const transitionView = createTransitionView(ctx, nextCanvas, nextCtx);

function detectLang() {
  try {
    const saved = localStorage.getItem(LS_LANG);
    if (saved && Object.hasOwn(STR, saved)) return saved;
  } catch (_) {}
  try {
    const nav = String(navigator.language || '').slice(0, 2).toLowerCase();
    if (nav && Object.hasOwn(STR, nav)) return nav;
  } catch (_) {}
  return 'en';
}
let lang = detectLang();
let T = STR[lang];
document.documentElement.lang = T.htmlLang;

const audio = createAudio();
let muted = false;
try { muted = localStorage.getItem(LS_MUTE) === '1'; } catch (_) {}
audio.setMuted(muted);

const game = createGame();
try {
  const raw = localStorage.getItem(LS_BEST);
  game.state.best = Math.max(0, parseInt(raw || '0', 10) || 0);
} catch (_) {}

const playContext = () => ({
  era: game.state.era,
  phase: game.state.phase,
  score: game.state.score,
  passed: game.state.passed,
});
const tel = createTracker(GAME_ID, { version: APP_VERSION, context: playContext });
const feedback = mountFeedback({
  game: GAME_ID,
  version: APP_VERSION,
  onOpen: (via) => {
    input.release();
    const st = game.state;
    if ((st.phase === 'play' || st.phase === 'crash') && !st.paused) handleEvents(game.togglePause());
    paintUi();
    tel.track('feedback_open', { era: st.era, meta: { via } });
  },
  getContext: playContext,
});
function openFeedback(via) {
  feedback?.open?.(via);
}

function saveBest() {
  try {
    const saved = parseInt(localStorage.getItem(LS_BEST) || '0', 10) || 0;
    if (game.state.best > saved) localStorage.setItem(LS_BEST, String(game.state.best));
  } catch (_) {}
}

// ------------------------------------------------------------
// Events (audio, telemetry, persistence)
// ------------------------------------------------------------
const GOLD_BAND_S = 0.25;
let goldUntil = 0;

function handleEvents(events) {
  const overtaking = events.some((ev) => ev.type === 'passed' && ev.gained > 0);
  for (const ev of events) {
    const st = game.state;
    if (ev.type === 'tick') {
      if (ev.era === 'lcd') audio.sfx.tick(overtaking);
    } else if (ev.type === 'start') {
      goldUntil = 0;
      audio.sfx.start();
      tel.start({ era: st.era });
    } else if (ev.type === 'move') {
      audio.sfx.move(ev.dir);
    } else if (ev.type === 'bump') {
      audio.sfx.bump();
    } else if (ev.type === 'pause') {
      audio.sfx.pause(ev.paused);
    } else if (ev.type === 'coin') {
      audio.sfx.coin();
    } else if (ev.type === 'boost') {
      audio.sfx.boost();
    } else if (ev.type === 'drift') {
      audio.sfx.drift(ev.chain);
    } else if (ev.type === 'crash') {
      audio.sfx.crash();
      tel.track('crash', { era: st.era, score: st.score, meta: { lives: st.lives, passed: st.passed } });
    } else if (ev.type === 'gameover') {
      audio.sfx.gameover();
      tel.track('race_finished', {
        era: st.era,
        score: st.score,
        duration_s: tel.elapsed(),
        meta: { won: false, passed: st.passed, pickups: st.pickups, boosts: st.boosts, drifts: st.drifts, best: st.best },
      });
    } else if (ev.type === 'win') {
      audio.sfx.win();
      tel.track('race_finished', {
        era: st.era,
        score: st.score,
        duration_s: tel.elapsed(),
        meta: { won: true, passed: st.passed, pickups: st.pickups, boosts: st.boosts, drifts: st.drifts, best: st.best },
      });
    } else if (ev.type === 'evolve_announce') {
      audio.sfx.evolveAnnounce();
      tel.track('evolve_announce', { era: ev.from, meta: { to: ev.to, passed: ev.passed } });
    } else if (ev.type === 'evolve_cross') {
      audio.sfx.evolveIgnite();
      tel.track('evolve_cross', { era: ev.from, meta: { to: ev.to, passed: ev.passed } });
    } else if (ev.type === 'evolve_done') {
      goldUntil = st.clock + GOLD_BAND_S;
      audio.sfx.evolveDone();
      tel.track('era_reached', { era: ev.era, meta: { from: ev.from, passed: ev.passed, lives: ev.lives } });
    }
  }
  saveBest();
}

// ------------------------------------------------------------
// DOM painting
// ------------------------------------------------------------
let lastEraClass = null;

function pad4(n) {
  return String(Math.min(9999, Math.max(0, n))).padStart(4, '0');
}

const RESULT_CARS = [
  ['carLcd', drawLcdIcon],
  ['carBit', drawEightBitIcon],
  ['carCoast', drawSixteenBitIcon],
  ['carApex', (g, x, y, size) => drawThirtyTwoBitIcon(g, x, y, size, createRoad(APEX_CFG))],
];
const ERA_GOALS = {
  lcd: { at: EVOLVE_AT, label: 'eraLcd', line: 'needEvolve', reached: 1 },
  'eight-bit': { at: EVOLVE_16_AT, label: 'era8', line: 'needEvolve', reached: 2 },
  'sixteen-bit': { at: EVOLVE_32_AT, label: 'era16', line: 'needEvolve', reached: 3 },
  'thirty-two-bit': { at: META_PASSES, label: 'era32', line: 'needMeta', reached: 4 },
};

function paintCars(count) {
  RESULT_CARS.forEach(([id, draw], i) => {
    const el = $(id);
    el.parentElement.hidden = i >= count;
    const g = el.getContext('2d');
    g.clearRect(0, 0, 60, 60);
    if (i < count) draw(g, 1, 1, 58);
  });
}

function paintResult() {
  const st = game.state;
  const show = st.phase === 'over';
  $('result').hidden = !show;
  if (!show) return;
  saveBest();
  const goal = ERA_GOALS[st.era];
  $('result').classList.toggle('postcard', st.won);
  paintCars(st.won ? RESULT_CARS.length : goal.reached);
  if (st.won) {
    $('resultTitle').textContent = T.winTitle;
    $('resultSub').textContent = T.winSub;
    $('resultLine').textContent = `${T.score} ${pad4(st.score)} · ${T.coins} ${st.pickups} · DRIFT ${st.driftPoints}${st.newBest ? ' · ' + T.newHi : ''}`;
  } else {
    $('resultTitle').textContent = T.gameOver;
    $('resultSub').textContent = formatStr(T.reachedEra, { era: T[goal.label] });
    const line = formatStr(T[goal.line], { n: Math.max(0, goal.at - st.passed) });
    $('resultLine').textContent = `${line} · ${T.score} ${pad4(st.score)}`;
  }
  $('btnAgain').textContent = T.restart;
}

function visualEra(st) {
  return st.transitionPhase === 'wipe' && st.transitionProgress >= 0.55 ? st.nextEra : st.era;
}

function paintEra(st) {
  const era = visualEra(st);
  if (lastEraClass !== era) {
    lastEraClass = era;
    document.body.classList.toggle('era-eight-bit', era === 'eight-bit');
    document.body.classList.toggle('era-sixteen-bit', era === 'sixteen-bit');
    document.body.classList.toggle('era-thirty-two-bit', era === 'thirty-two-bit');
  }
  const badge = { lcd: T.eraLcd, 'eight-bit': T.era8, 'sixteen-bit': T.era16, 'thirty-two-bit': T.era32 };
  const progress = { lcd: T.evolve, 'eight-bit': T.evolve16, 'sixteen-bit': T.evolve32, 'thirty-two-bit': '32 BIT' };
  const { at } = ERA_GOALS[era];
  $('eraBadge').textContent = badge[era];
  $('eraProgress').textContent = `${progress[era]} · ${Math.min(st.passed, at)}/${at}`;
}

function paintUi() {
  T = STR[lang];
  const st = game.state;
  document.documentElement.lang = T.htmlLang;
  document.title = T.title;
  $('subtitle').textContent = T.subtitle;
  $('appVersion').textContent = 'v' + APP_VERSION;

  const racing = st.phase === 'play' || st.phase === 'crash';
  $('btnStart').textContent = st.paused ? T.resume : racing ? T.pause : T.start;
  $('btnRestart').textContent = T.restart;
  $('btnRestart').hidden = !(st.paused || st.phase === 'over');
  $('btnSound').textContent = (muted ? '✕ ' : '♪ ') + T.sound;
  $('btnSound').setAttribute('aria-pressed', String(muted));
  $('btnSound').setAttribute('aria-label', muted ? T.muteOn : T.muteOff);
  $('btnOpina').textContent = '💬 ' + T.opina;
  $('btnOpina').hidden = racing && !st.paused;
  $('btnInstall').textContent = T.install;
  $('lblLeft').textContent = T.left;
  $('lblRight').textContent = T.right;
  $('btnLeft').setAttribute('aria-label', T.left);
  $('btnRight').setAttribute('aria-label', T.right);
  $('footNote').textContent = T.controlsNote;
  $('langSel').value = lang;

  paintEra(st);
  paintResult();
}

// ------------------------------------------------------------
// Rendering
// ------------------------------------------------------------
function drawPauseVeil(g) {
  g.save();
  g.fillStyle = 'rgba(8, 12, 20, 0.62)';
  g.fillRect(0, 0, W, H);
  const label = T.pauseLabel || T.pause;
  g.font = '900 30px ui-monospace, monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#ffe14d';
  g.fillText(label, W / 2, H / 2 - 16, W - 40);
  g.font = '700 11px ui-monospace, monospace';
  g.fillStyle = '#e8ecf5';
  g.fillText(T.retryHint, W / 2, H / 2 + 20, W - 40);
  g.restore();
}

const ERA_DRAW = { lcd: drawLcd, 'eight-bit': drawEightBit, 'sixteen-bit': drawSixteenBit, 'thirty-two-bit': drawThirtyTwoBit };

function renderEra(st) {
  ERA_DRAW[st.era](ctx, st, { T, muted, goldBand: st.clock < goldUntil });
}

function render() {
  const st = game.state;
  if (st.transitionPhase === 'announce') transitionView.renderAnnounce(st, { T, muted });
  else if (st.transitionPhase === 'wipe') transitionView.renderWipe(st, { T, muted });
  else renderEra(st);

  if (st.paused) drawPauseVeil(ctx);
}

// ------------------------------------------------------------
// Actions & input
// ------------------------------------------------------------
function startOrPause() {
  audio.resume();
  input.release();
  const st = game.state;
  if (st.phase === 'attract' || st.phase === 'over') {
    handleEvents(game.start());
  } else {
    handleEvents(game.togglePause());
  }
  paintUi();
}

function onMove(dir) {
  audio.resume();
  handleEvents(game.move(dir));
  paintUi();
}

$('langSel').addEventListener('change', (e) => {
  lang = STR[e.target.value] ? e.target.value : 'en';
  try { localStorage.setItem(LS_LANG, lang); } catch (_) {}
  paintUi();
});

$('btnStart').addEventListener('click', startOrPause);
function restart() {
  audio.resume();
  input.release();
  handleEvents(game.start());
  paintUi();
}
$('btnRestart').addEventListener('click', restart);
$('btnAgain').addEventListener('click', restart);
$('btnOpina').addEventListener('click', (e) => {
  e.stopPropagation();
  const st = game.state;
  openFeedback(st.paused ? 'pause' : st.phase === 'over' ? 'over' : 'title');
});
$('appVersion').addEventListener('click', (e) => {
  e.stopPropagation();
  openFeedback('version');
});
$('btnSound').addEventListener('click', () => {
  muted = !muted;
  audio.setMuted(muted);
  try { localStorage.setItem(LS_MUTE, muted ? '1' : '0'); } catch (_) {}
  audio.resume();
  if (!muted) audio.sfx.move(1);
  paintUi();
});

const input = bindInput({
  canvas,
  btnLeft: $('btnLeft'),
  btnRight: $('btnRight'),
  getPhase: () => game.state.phase,
  isRoad: () => game.state.sim.active,
  onMove,
  onHold: (dir) => game.steer(dir),
  onStart: startOrPause,
  onPause: () => {
    const st = game.state;
    if (st.phase === 'play' || st.phase === 'crash') {
      input.release();
      handleEvents(game.togglePause());
      paintUi();
    }
  },
});

// ------------------------------------------------------------
// Reduced motion & PWA
// ------------------------------------------------------------
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
function applyReducedMotion() {
  game.setReducedMotion(motionQuery.matches);
}
applyReducedMotion();
if (motionQuery.addEventListener) motionQuery.addEventListener('change', applyReducedMotion);
else if (motionQuery.addListener) motionQuery.addListener(applyReducedMotion);

let deferredPrompt = null;
const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
const ownHost = location.hostname === 'localhost' || location.hostname === 'ggerena.cl' || location.hostname.endsWith('.ggerena.cl');
const canPwa = window.self === window.top && ownHost;
let toastTimer = null;
function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 3500);
}
if (canPwa) {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (!standalone) $('btnInstall').hidden = false;
  });
  if (isIOS && !standalone) $('btnInstall').hidden = false;
  $('btnInstall').addEventListener('click', async () => {
    tel.track('install_click', { meta: { ios: !deferredPrompt } });
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      $('btnInstall').hidden = true;
    } else if (isIOS) {
      showToast(T.installIos);
    }
  });
  try {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
  } catch (_) {}
}

// ------------------------------------------------------------
// Main loop
// ------------------------------------------------------------
paintUi();

let last = performance.now();
let lastPassed = game.state.passed;
let bootAt = null;
let tabHidden = document.visibilityState === 'hidden';
if (tabHidden) audio.setHidden(true);
document.addEventListener('visibilitychange', () => {
  tabHidden = document.visibilityState === 'hidden';
  audio.setHidden(tabHidden);
  if (!tabHidden) {
    audio.resume();
    last = performance.now();
    paintUi();
  }
});
function loop(now) {
  if (bootAt === null) bootAt = now;
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  const events = game.update(dt);
  if (events.length) handleEvents(events);

  const st = game.state;
  const racing = st.phase === 'play' || st.phase === 'crash';
  const live = !tabHidden && !st.paused && racing;
  const era = st.transitionPhase === 'wipe' && st.transitionProgress > 0.25 ? st.nextEra : st.era;
  const track = live && era !== 'lcd' ? era : null;
  const engine = live && st.era !== 'lcd';
  const speedKmh = st.sim.active ? st.sim.speed : undefined;
  const tunnel = engine && era === 'thirty-two-bit' && st.sim.cfg === APEX_CFG
    && APEX_CFG.track.sceneAt(st.sim.distance) === 'tunnel';
  audio.update(dt, { track, engine, speedKmh, boost: st.sim.boost > 0, skid: racing && st.sim.skid, tunnel, paused: st.paused });

  render();
  prepareSky(1);
  if (events.length || st.passed !== lastPassed || isTransitioning(st)) {
    lastPassed = st.passed;
    paintUi();
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
