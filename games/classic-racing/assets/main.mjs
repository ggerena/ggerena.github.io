// Classic Racing — main loop, DOM wiring, evolution compositing and audio/telemetry.
import { STR, formatStr } from './i18n.mjs';
import { createGame, MODES } from './engine.mjs';
import { createAudio } from './audio.mjs';
import { createTracker } from './telemetry.mjs';
import { mountFeedback } from './feedback.mjs';
import { bindInput } from './input.mjs';
import { ERA_UI, sharpness } from './era-ui.mjs';
import { shareResult, shareText, shareUrl, shortfall } from './share.mjs';
import { defeatCause, goalText, goalVisible } from './objective.mjs';
import { loadRecord, saveRecord } from './records.mjs';
import { markReached, mountLevelSelect } from './level-select.mjs';
import { ERAS, ERA_ORDER, eraInfo, levelProgress, supportsCockpit } from './eras.mjs';
import { prepareSky } from './render/apex-sky.mjs';
import { warmUp } from './render/bakery.mjs';
import { drawGoalSign } from './render/arcade-hud.mjs';
import { createTransitionView } from './render/transition-view.mjs';
import { SCREEN_W as W, SCREEN_H as H, isTransitioning } from './transition.mjs';

const APP_VERSION = '0.8.19';
const GAME_ID = 'classic-racing';
const LS_LANG = 'classicRacingLang';
const LS_MUTE = 'classicRacingMute';
const LS_MODE = 'classicRacingMode';
const LS_CAM = 'classicRacingCamera';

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
let cameraPref = 'chase';
let camHintShown = false;
try {
  muted = localStorage.getItem(LS_MUTE) === '1';
  const savedCam = localStorage.getItem(LS_CAM);
  if (savedCam === 'cockpit' || savedCam === 'chase') cameraPref = savedCam;
} catch (_) {}
audio.setMuted(muted);

const game = createGame();
for (const mode of MODES) game.setBest(mode, loadRecord(mode));
try {
  const savedMode = localStorage.getItem(LS_MODE);
  if (savedMode) game.setMode(savedMode);
} catch (_) {}

const playContext = () => ({
  era: game.state.era,
  mode: game.state.mode,
  phase: game.state.phase,
  run: game.state.run,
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
  devEras: () => Object.keys(ERAS).map((id) => ({ id, label: T[eraInfo(id).badge] })),
  onJump: (era) => jumpToEra(era, true),
});
const inRace = () => game.state.run === 'race';
const trackRace = (event, data) => inRace() && tel.track(event, data);
const levels = mountLevelSelect({
  onPick: (era) => {
    jumpToEra(era);
    tel.track('level_select', { era });
  },
});

function openLevels() {
  input.release();
  const st = game.state;
  if ((st.phase === 'play' || st.phase === 'crash') && !st.paused) handleEvents(game.togglePause());
  paintUi();
  levels.open(T, st.era);
}

function jumpToEra(era, test = false) {
  audio.resume();
  input.release();
  const events = game.jumpTo(era, test);
  lastEraClass = null;
  handleEvents(events);
  paintUi();
}
function openFeedback(via) {
  feedback?.open?.(via);
}

const saveBest = () => saveRecord(game.state.mode, game.state.best);

// ------------------------------------------------------------
// Events (audio, telemetry, persistence)
// ------------------------------------------------------------
const GOLD_BAND_S = 0.25;
const QUIET_ERA = 'modern-hd';
const BEEP_ERAS = new Set(['crt', 'monaco']);
let goldUntil = 0;

function finishRace(won) {
  const st = game.state;
  audio.sfx[won ? 'win' : 'gameover']();
  trackRace('race_finished', {
    era: st.era,
    score: st.score,
    duration_s: tel.elapsed(),
    meta: { won, mode: st.mode, passed: st.passed, flags: st.flags, boosts: st.boosts, drifts: st.drifts, best: st.best },
  });
}

const ON_EVENT = {
  tick(ev, st, overtaking) {
    if (ev.era === 'lcd') audio.sfx.tick(overtaking);
  },
  start(ev, st) {
    goldUntil = 0;
    audio.sfx.start();
    if (inRace()) tel.start({ era: st.era, meta: { mode: st.mode } });
  },
  move: (ev) => audio.sfx.move(ev.dir),
  bump: () => audio.sfx.bump(),
  pause: (ev) => audio.sfx.pause(ev.paused),
  flag: () => audio.sfx.chime(),
  boost: (ev, st) => audio.sfx[st.sim.cfg.LINE ? 'apex' : 'boost'](),
  near: (ev) => audio.sfx.drift(ev.chain + 2),
  overtake: () => audio.sfx.tick(true),
  passed(ev, st) {
    if (BEEP_ERAS.has(st.era)) audio.sfx.tick(true);
  },
  scrape: () => audio.sfx.scrape(),
  slip: () => audio.sfx.slip(),
  gutter: (ev) => audio.sfx.gutter(ev.slot),
  drift: (ev) => audio.sfx.drift(ev.chain),
  life() {
    audio.sfx.chime();
    showToast(T.extraLife);
  },
  crash(ev, st) {
    if (ev.soft) audio.sfx[st.sim.cfg.GUTTER && st.lastHit === 'sign' ? 'rail' : 'scrape']();
    else audio.sfx.crash();
    trackRace('crash', { era: st.era, score: st.score, meta: { lives: st.lives, passed: st.passed } });
  },
  gameover: () => finishRace(false),
  win: () => finishRace(true),
  evolve_announce(ev) {
    audio.sfx.evolveAnnounce();
    trackRace('evolve_announce', { era: ev.from, meta: { to: ev.to, passed: ev.passed } });
  },
  evolve_cross(ev) {
    audio.sfx.evolveIgnite();
    trackRace('evolve_cross', { era: ev.from, meta: { to: ev.to, passed: ev.passed } });
  },
  evolve_done(ev, st) {
    goldUntil = st.clock + GOLD_BAND_S;
    if (st.run !== 'test') markReached(ev.era);
    if (ev.era !== QUIET_ERA) audio.sfx.evolveDone();
    if (ev.era === 'thirty-two-bit' && !camHintShown) {
      camHintShown = true;
      showToast(T.camNew, 2000);
    }
    trackRace('era_reached', { era: ev.era, meta: { from: ev.from, passed: ev.passed, lives: ev.lives } });
  },
};

function handleEvents(events) {
  const overtaking = events.some((ev) => ev.type === 'passed' && ev.gained > 0);
  for (const ev of events) ON_EVENT[ev.type]?.(ev, game.state, overtaking);
  saveBest();
}

// ------------------------------------------------------------
// DOM painting
// ------------------------------------------------------------
let lastEraClass = null;

function pad4(n) {
  return String(Math.min(9999, Math.max(0, n))).padStart(4, '0');
}

const RESULT_CARS = 5;

function paintCars({ startEra, era }) {
  const reached = ERA_ORDER.slice(ERA_ORDER.indexOf(startEra), ERA_ORDER.indexOf(era) + 1).slice(-RESULT_CARS);
  [...$('resultCars').children].forEach((figure, i) => {
    figure.hidden = i >= reached.length;
    if (figure.hidden) return;
    const [car, year] = figure.children;
    const g = car.getContext('2d');
    g.clearRect(0, 0, 60, 60);
    ERA_UI[reached[i]].icon(g, 1, 1, 58);
    year.textContent = String(eraInfo(reached[i]).year);
  });
}

function resultLine(st) {
  const score = `${T.score}\u00a0${pad4(st.score)}`;
  if (!st.won) return `${shortfall(st, T)} · ${score}`;
  const flags = st.flags ? ` · ${T.flags} ${st.flags}` : '';
  return `${score}${flags} · ${T.drift} ${st.driftPoints}${st.newBest ? ' · ' + T.newHi : ''}`;
}

const winText = () => (inRace() ? `${T.winTitle} ${T.winSub}` : T.practiceDone);

function paintResult() {
  const st = game.state;
  const show = st.phase === 'over';
  $('result').hidden = !show;
  if (!show) return;
  saveBest();
  $('result').classList.toggle('postcard', st.won && inRace());
  paintCars(st);
  $('resultTitle').textContent = formatStr(T.reachedEra, { era: T[eraInfo(st.era).badge] });
  $('resultSub').textContent = st.won ? winText() : defeatCause(st, T);
  $('resultLine').textContent = resultLine(st);
  $('btnAgain').textContent = T.retry;
  $('btnShare').hidden = !inRace();
  $('btnShare').textContent = justCopied ? T.copied : T.share;
  $('btnResultOpina').textContent = '💬 ' + T.opina;
}

let justCopied = false;

async function share() {
  const st = game.state;
  const via = await shareResult(shareText(st, T, shareUrl(location)));
  tel.track('share', { era: st.era, score: st.score, meta: { via, won: st.won, mode: st.mode } });
  if (via === 'failed') showToast(T.shareFailed);
  if (via !== 'copied') return;
  showToast(T.shareCopied);
  justCopied = true;
  paintResult();
  setTimeout(() => {
    justCopied = false;
    paintResult();
  }, 2200);
}

function visualEra(st) {
  return st.transitionPhase === 'wipe' && st.transitionProgress >= 0.55 ? st.nextEra : st.era;
}

function paintEra(st) {
  const era = visualEra(st);
  if (lastEraClass !== era) {
    lastEraClass = era;
    for (const id of Object.keys(ERAS)) document.body.classList.toggle(`era-${id}`, era === id);
  }
  $('eraBadge').textContent = T[eraInfo(era).badge];
  $('eraBadge').setAttribute('aria-label', `${T.levelsTitle}: ${T[eraInfo(era).badge]}`);
  $('eraProgress').textContent = era === st.era ? levelProgress(st).text : '';
}

function paintUi() {
  T = STR[lang];
  const st = game.state;
  document.documentElement.lang = T.htmlLang;
  document.title = T.title;
  $('subtitle').textContent = T.subtitle;
  $('appVersion').textContent = '💬 v' + APP_VERSION;
  $('appVersion').setAttribute('aria-label', `${T.opina} (v${APP_VERSION})`);

  const racing = st.phase === 'play' || st.phase === 'crash';
  const hasCam = supportsCockpit(st.era);
  st.camera = hasCam ? cameraPref : 'chase';
  $('btnStart').textContent = st.paused ? T.resume : racing ? T.pause : T.start;
  $('btnMode').textContent = st.nextMode === 'era-run' ? T.modeEraRun : T.modeClassic;
  $('btnMode').setAttribute('aria-label', T.modeLabel);
  $('btnMode').hidden = racing;
  const camBtn = $('btnCam');
  if (camBtn) {
    const isCockpit = st.camera === 'cockpit';
    camBtn.textContent = '📷 ' + T.cam;
    camBtn.hidden = !(hasCam && racing && !st.paused);
    camBtn.classList.toggle('active', isCockpit);
    camBtn.setAttribute('aria-pressed', String(isCockpit));
    camBtn.setAttribute('aria-label', isCockpit ? T.camCockpit : T.camChase);
  }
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
  $('footNote').textContent = st.sim.maze ? T.mazeNote : T.controlsNote;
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

function renderEra(st) {
  ERA_UI[st.era].draw(ctx, st, { T, muted, goldBand: st.clock < goldUntil });
}

let sharp = 1;

function fitScreen(st) {
  const next = sharpness(st, canvas);
  if (next === sharp) return;
  sharp = next;
  for (const [el, g] of [[canvas, ctx], [nextCanvas, nextCtx]]) {
    el.width = Math.round(W * sharp);
    el.height = Math.round(H * sharp);
    g.setTransform(sharp, 0, 0, sharp, 0, 0);
  }
}

function render() {
  const st = game.state;
  fitScreen(st);
  if (st.transitionPhase === 'announce') transitionView.renderAnnounce(st, { T, muted });
  else if (st.transitionPhase === 'wipe') transitionView.renderWipe(st, { T, muted });
  else renderEra(st);

  if (goalVisible(st)) drawGoalSign(ctx, goalText(st, T));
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
$('btnMode').addEventListener('click', () => {
  const next = game.state.nextMode === 'era-run' ? 'classic' : 'era-run';
  game.setMode(next);
  try { localStorage.setItem(LS_MODE, next); } catch (_) {}
  paintUi();
});
function restart() {
  audio.resume();
  input.release();
  handleEvents(game.start());
  paintUi();
}
$('eraBadge').addEventListener('click', openLevels);
$('btnRestart').addEventListener('click', restart);
$('btnAgain').addEventListener('click', restart);
$('btnShare').addEventListener('click', share);
$('btnOpina').addEventListener('click', (e) => {
  e.stopPropagation();
  const st = game.state;
  openFeedback(st.paused ? 'pause' : st.phase === 'over' ? 'over' : 'title');
});
$('btnResultOpina').addEventListener('click', (e) => {
  e.stopPropagation();
  openFeedback('result');
});
$('appVersion').addEventListener('click', (e) => {
  e.stopPropagation();
  openFeedback('version');
});
function toggleCamera() {
  const st = game.state;
  if (!supportsCockpit(st.era) || st.phase !== 'play' || st.paused || isTransitioning(st)) return;
  cameraPref = cameraPref === 'cockpit' ? 'chase' : 'cockpit';
  st.camera = cameraPref;
  try { localStorage.setItem(LS_CAM, cameraPref); } catch (_) {}
  audio.resume();
  if (!muted) audio.sfx.move(cameraPref === 'cockpit' ? 1 : -1);
  tel.track('camera_toggle', { era: st.era, meta: { camera: cameraPref } });
  paintUi();
}

$('btnCam')?.addEventListener('click', toggleCamera);
$('btnSound').addEventListener('click', () => {
  muted = !muted;
  audio.setMuted(muted);
  try { localStorage.setItem(LS_MUTE, muted ? '1' : '0'); } catch (_) {}
  audio.resume();
  if (!muted) audio.sfx.move(1);
  paintUi();
});

function pauseOnLeave() {
  const { phase, paused } = game.state;
  if (paused || (phase !== 'play' && phase !== 'crash')) return;
  game.togglePause();
  audio.silence(true);
  paintUi();
}

const input = bindInput({
  canvas,
  btnLeft: $('btnLeft'),
  btnRight: $('btnRight'),
  btnUp: $('btnUp'),
  btnDown: $('btnDown'),
  isMaze: () => Boolean(game.state.sim.maze),
  onAim: game.aim,
  getPhase: () => game.state.phase,
  isRoad: () => game.state.sim.active,
  isBlocked: () => levels.isOpen() || document.hidden || (typeof document.hasFocus === 'function' && !document.hasFocus()) || !!$('gg-fb-backdrop')?.classList.contains('open'),
  onMove,
  onHold: game.steer,
  onStart: startOrPause,
  onCamera: toggleCamera,
  onLeave: pauseOnLeave,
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
function showToast(msg, ms = 3500) {
  const el = $('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, ms);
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
    if ('serviceWorker' in navigator) registerSwWithUpdate();
  } catch (_) {}
}

const PWA_UPDATE_COPY = {
  es: ['✨ Nueva versión', 'Actualizar', 'Cerrar'],
  en: ['✨ New version', 'Update', 'Close'],
  ja: ['✨ あたらしい バージョン', 'あたらしく する', 'とじる'],
  pt: ['✨ Nova versão', 'Atualizar', 'Fechar'],
  ko: ['✨ 새 버전', '업데이트', '닫기'],
  zh: ['✨ 新版本', '更新', '关闭'],
};

function showPwaUpdateBanner(onReload) {
  if (document.getElementById('pwa-upd')) return;
  const code = (document.documentElement.lang || 'es').slice(0, 2).toLowerCase();
  const [msg, act, closeLabel] = PWA_UPDATE_COPY[code] || PWA_UPDATE_COPY.en;
  const bar = document.createElement('div');
  bar.id = 'pwa-upd';
  bar.className = 'pwa-upd';
  bar.setAttribute('role', 'status');
  const label = document.createElement('span');
  label.textContent = msg;
  const action = document.createElement('button');
  action.type = 'button';
  action.className = 'pwa-upd-act';
  action.textContent = act;
  action.addEventListener('click', (e) => {
    e.stopPropagation();
    onReload();
  });
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'pwa-upd-x';
  close.textContent = '✕';
  close.setAttribute('aria-label', closeLabel);
  close.addEventListener('click', (e) => {
    e.stopPropagation();
    bar.remove();
  });
  bar.append(label, action, close);
  document.body.appendChild(bar);
}

function registerSwWithUpdate() {
  const sw = navigator.serviceWorker;
  const had = Boolean(sw.controller);
  let waiting = null;
  let reloading = false;
  const reload = () => {
    if (reloading) return;
    reloading = true;
    waiting?.postMessage?.({ type: 'SKIP_WAITING' });
    location.reload();
  };
  const notify = (w) => {
    if (w) waiting = w;
    showPwaUpdateBanner(reload);
  };
  sw.addEventListener?.('controllerchange', () => {
    if (had && !reloading) notify(null);
  });
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    if (reg?.waiting && had) notify(reg.waiting);
    reg?.addEventListener?.('updatefound', () => {
      const nw = reg.installing;
      nw?.addEventListener?.('statechange', () => {
        if (nw.state === 'installed' && sw.controller) notify(nw);
      });
    });
  }).catch(() => {});
}

// ------------------------------------------------------------
// Main loop
// ------------------------------------------------------------
paintUi();

let last = performance.now();
let lastProgress = '';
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
let frames = 0;

function playTrack(st) {
  const switchAt = st.nextEra === QUIET_ERA ? 1.1 : 0.25;
  const era = st.transitionPhase === 'wipe' && st.transitionProgress > switchAt ? st.nextEra : st.era;
  return era === 'lcd' ? null : era;
}

const inTunnel = ({ sim }) => sim.active && sim.cfg.track.sceneAt(sim.distance) === 'tunnel';

function updateAudio(st, dt) {
  const racing = st.phase === 'play' || st.phase === 'crash';
  const live = !tabHidden && !st.paused && racing;
  const track = live ? playTrack(st) : null;
  const engine = live && st.sim.active;
  const speedKmh = st.sim.active ? st.sim.speed : undefined;
  audio.update(dt, { track, engine, speedKmh, boost: st.sim.boost > 0, skid: racing && st.sim.skid, tunnel: engine && inTunnel(st), paused: st.paused });
}

function loop(now) {
  if (bootAt === null) bootAt = now;
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  input.poll();
  const events = game.update(dt);
  if (events.length) handleEvents(events);

  const st = game.state;
  updateAudio(st, dt);

  render();
  prepareSky(1);
  if (++frames % 3 === 0) warmUp([st.era, eraInfo(st.era).next]);
  const progress = levelProgress(st).text;
  if (events.length || progress !== lastProgress || isTransitioning(st)) {
    lastProgress = progress;
    paintUi();
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
