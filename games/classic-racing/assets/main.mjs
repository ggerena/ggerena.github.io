// Classic Racing — main loop, DOM wiring, evolution compositing and audio/telemetry.
import { STR, formatStr } from './i18n.mjs';
import { createGame } from './engine.mjs';
import { createAudio } from './audio.mjs';
import { createTracker } from './telemetry.mjs';
import { mountFeedback } from './feedback.mjs';
import { bindInput } from './input.mjs';
import { drawLcd, drawLcdIcon, drawLcdPlayer, rowMetrics } from './render/lcd.mjs';
import { drawEightBit, drawEightBitIcon, traceRoad } from './render/eight-bit.mjs';
import {
  EVOLVE_AT, META_PASSES,
  SCREEN_W as W, SCREEN_H as H, HORIZON_Y,
  arcY, wipeY, roadHalfAtY, isTransitioning, ARC_END_Y,
} from './transition.mjs';

const APP_VERSION = '0.2.1';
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
  onOpen: (via) => tel.track('feedback_open', { era: game.state.era, meta: { via } }),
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
  for (const ev of events) {
    const st = game.state;
    if (ev.type === 'start') {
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
    } else if (ev.type === 'crash') {
      audio.sfx.crash();
      tel.track('crash', { era: st.era, score: st.score, meta: { lives: st.lives, passed: st.passed } });
    } else if (ev.type === 'gameover') {
      audio.sfx.gameover();
      tel.track('race_finished', {
        era: st.era,
        score: st.score,
        duration_s: tel.elapsed(),
        meta: { won: false, passed: st.passed, pickups: st.pickups, best: st.best },
      });
    } else if (ev.type === 'win') {
      audio.sfx.win();
      tel.track('race_finished', {
        era: st.era,
        score: st.score,
        duration_s: tel.elapsed(),
        meta: { won: true, passed: st.passed, pickups: st.pickups, best: st.best },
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

function paintResult() {
  const st = game.state;
  const show = st.phase === 'over';
  $('result').hidden = !show;
  if (!show) return;
  const lcdCtx = $('carLcd').getContext('2d');
  const bitCtx = $('carBit').getContext('2d');
  const hasBit = st.era === 'eight-bit' || st.evolutions > 0;
  $('carBit').hidden = !hasBit && !st.won;
  saveBest();
  if (st.won) {
    $('resultTitle').textContent = T.winTitle;
    $('resultSub').textContent = T.winSub;
    $('resultLine').textContent = `${T.score} ${pad4(st.score)} · ${T.coins} ${st.pickups}${st.newBest ? ' · ' + T.newHi : ''}`;
    lcdCtx.clearRect(0, 0, 60, 60);
    bitCtx.clearRect(0, 0, 60, 60);
    drawLcdIcon(lcdCtx, 1, 1, 58);
    drawEightBitIcon(bitCtx, 1, 1, 58);
    $('carBit').hidden = false;
  } else {
    $('resultTitle').textContent = T.gameOver;
    $('resultSub').textContent = formatStr(T.reachedEra, { era: hasBit ? T.era8 : T.eraLcd });
    const missing = hasBit ? Math.max(0, META_PASSES - st.passed) : Math.max(0, EVOLVE_AT - st.passed);
    const line = hasBit ? formatStr(T.needMeta, { n: missing }) : formatStr(T.needEvolve, { n: missing });
    $('resultLine').textContent = `${line} · ${T.score} ${pad4(st.score)}`;
    lcdCtx.clearRect(0, 0, 60, 60);
    drawLcdIcon(lcdCtx, 1, 1, 58);
    if (hasBit) {
      bitCtx.clearRect(0, 0, 60, 60);
      drawEightBitIcon(bitCtx, 1, 1, 58);
    }
  }
  $('btnAgain').textContent = T.restart;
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

  const bitLook = st.era === 'eight-bit' || (st.transitionPhase === 'wipe' && st.transitionProgress >= 0.55);
  if (lastEraClass !== bitLook) {
    lastEraClass = bitLook;
    document.body.classList.toggle('era-eight-bit', bitLook);
  }
  $('eraBadge').textContent = bitLook ? T.era8 : T.eraLcd;
  $('eraProgress').textContent = bitLook
    ? `${T.era8} · ${Math.min(st.passed, META_PASSES)}/${META_PASSES}`
    : `${T.evolve} · ${Math.min(st.passed, EVOLVE_AT)}/${EVOLVE_AT}`;
  paintResult();
}

// ------------------------------------------------------------
// Evolution compositing (LCD -> 8 BIT)
// ------------------------------------------------------------
const CX = W / 2;
// Lowest pixel of either player car sprite on the last row; once the sweep passes it the 8-bit car is whole.
const CAR_ZONE_BOTTOM = rowMetrics(4).y + 26;

function drawArch(g, ay, st, reduced) {
  const half = roadHalfAtY(ay) + 10;
  const bandH = 13;
  const top = ay - bandH / 2;
  g.save();
  // Support posts on both sides (span the 3 lanes)
  g.fillStyle = reduced ? '#1e2a5c' : '#141a3a';
  g.fillRect(CX - half - 5, ay - 4, 5, 20);
  g.fillRect(CX + half, ay - 4, 5, 20);
  // Colored band (magenta / cyan / yellow, never white)
  const stripes = reduced ? ['#c23a8a', '#3a8fc2', '#c2a23a'] : ['#ff3ea5', '#39d7ff', '#ffe14d'];
  g.fillStyle = stripes[0];
  g.fillRect(CX - half, top, half * 2, bandH);
  g.fillStyle = stripes[1];
  g.fillRect(CX - half, top + bandH * 0.36, half * 2, bandH * 0.3);
  g.fillStyle = stripes[2];
  g.fillRect(CX - half, top + bandH - 3, half * 2, 3);
  g.fillStyle = '#0c1230';
  g.fillRect(CX - half, top, half * 2, 2);
  g.fillRect(CX - half + half * 0.33, top + 3, 2, bandH - 3);
  g.fillRect(CX + half - half * 0.33, top + 3, 2, bandH - 3);
  // Checkered pixels along the band
  for (let i = 0; i < 14; i++) {
    g.fillStyle = i % 2 === 0 ? '#101a3a' : '#ffe14d';
    g.fillRect(CX - half + 4 + i * ((half * 2 - 8) / 14), top + bandH - 6, 5, 3);
  }
  // Era label plate centered on the arch band (never overlaps the LCD banner above)
  const label = `${T.era8}`;
  g.font = '900 11px ui-monospace, monospace';
  const tw = g.measureText(label).width;
  const bh = 15;
  const bw = Math.min(half * 2 - 8, tw + 14);
  const by = ay - bh / 2;
  g.fillStyle = '#101a3a';
  g.fillRect(CX - bw / 2, by, bw, bh);
  g.strokeStyle = stripes[2];
  g.lineWidth = 2;
  g.strokeRect(CX - bw / 2 + 1, by + 1, bw - 2, bh - 2);
  g.fillStyle = stripes[2];
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, CX, by + bh / 2 + 0.5, bw - 6);
  // Small arrow hinting the crossing
  g.fillStyle = stripes[1];
  g.beginPath();
  g.moveTo(CX - 7, ay + bandH / 2 + 2);
  g.lineTo(CX + 7, ay + bandH / 2 + 2);
  g.lineTo(CX, ay + bandH / 2 + 11);
  g.closePath();
  g.fill();
  g.restore();
}

function drawSweepBand(g, wy, progress) {
  // Colored horizontal sweep line, no white flash.
  const bandH = 14;
  const y = Math.max(HORIZON_Y, Math.min(H, wy));
  g.save();
  g.fillStyle = 'rgba(8, 12, 34, 0.55)';
  g.fillRect(0, y - bandH / 2 - 3, W, bandH + 6);
  for (let x = 0; x < W; x += 20) {
    const k = Math.floor(x / 20) + Math.floor(progress * 20);
    g.fillStyle = k % 3 === 0 ? '#ff3ea5' : k % 3 === 1 ? '#39d7ff' : '#ffe14d';
    g.fillRect(x, y - bandH / 2, 16, bandH);
  }
  g.fillStyle = '#0c1230';
  g.fillRect(0, y - bandH / 2 - 3, W, 2);
  g.fillRect(0, y + bandH / 2 + 1, W, 2);
  g.restore();
}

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

function renderAnnounce(st) {
  const ay = arcY(st.transitionProgress);
  drawLcd(ctx, st, { T, muted });
  drawEightBit(nextCtx, st, { T, hidePlayer: true });
  ctx.save();
  ctx.beginPath();
  traceRoad(ctx, ay);
  ctx.clip();
  ctx.drawImage(nextCanvas, 0, 0);
  ctx.restore();
  drawLcdPlayer(ctx, st);
  drawArch(ctx, ay, st, st.reducedMotion);
}

function revealDownTo(wy) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, wy);
  traceRoad(ctx, ARC_END_Y);
  ctx.clip();
  ctx.drawImage(nextCanvas, 0, 0);
  ctx.restore();
}

function renderWipe(st) {
  const reduced = st.reducedMotion;
  const wy = wipeY(st.transitionProgress);
  const playerUnrevealed = wy < CAR_ZONE_BOTTOM;
  drawLcd(ctx, st, { T, muted });
  drawEightBit(nextCtx, st, { T, hidePlayer: playerUnrevealed, goldBand: !playerUnrevealed });
  revealDownTo(wy);
  if (reduced) {
    // Reduced motion: short console power-on with a calm dim veil, no flashing.
    const alpha = (1 - st.transitionProgress) * 0.28;
    ctx.fillStyle = `rgba(10, 16, 44, ${alpha.toFixed(3)})`;
    ctx.fillRect(0, 0, W, wy);
    ctx.fillStyle = '#0c1230';
    ctx.fillRect(0, Math.max(0, wy - 2), W, 3);
  } else if (playerUnrevealed) {
    drawSweepBand(ctx, wy, st.transitionProgress);
  }
  if (playerUnrevealed) drawLcdPlayer(ctx, st);
}

function render() {
  const st = game.state;
  if (st.transitionPhase === 'announce') {
    renderAnnounce(st);
  } else if (st.transitionPhase === 'wipe') {
    renderWipe(st);
  } else if (st.era === 'eight-bit' || st.transitionPhase === 'done') {
    drawEightBit(ctx, st, { T, goldBand: st.clock < goldUntil });
  } else {
    drawLcd(ctx, st, { T, muted });
  }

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
let toastTimer = null;
function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 3500);
}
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
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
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
  const music = !tabHidden && !st.paused && racing && (st.era === 'eight-bit' || (st.transitionPhase === 'wipe' && st.transitionProgress > 0.25));
  const engine = !tabHidden && !st.paused && racing && st.era === 'eight-bit';
  const speedKmh = st.sim.active ? st.sim.speed : undefined;
  audio.update(dt, { music, engine, speedKmh, skid: racing && st.sim.skid, paused: st.paused });

  render();
  if (events.length || st.passed !== lastPassed || isTransitioning(st)) {
    lastPassed = st.passed;
    paintUi();
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
