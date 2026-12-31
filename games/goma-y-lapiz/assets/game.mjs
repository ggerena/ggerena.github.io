import { drawGoma } from './goma-render.mjs';
import { createEffects, handleWorldEvents, updateEffects } from './effects.mjs';
import { mountFeedback } from './feedback.mjs';
import {
  appendWorldHeading,
  applyLangTexts,
  drawDogIcon,
  qs,
  starsString,
  syncMuteButtons,
  updateHudDom,
} from './hud.mjs';
import { t } from './i18n.mjs';
import { attachInput } from './input.mjs';
import { setupInstall } from './install.mjs';
import { renderEndingScene, renderIntro } from './intro.mjs';
import { LEVELS, getLevel } from './levels.mjs';
import { renderTitleScene, renderWorld } from './render.mjs';
import {
  LOGICAL_H,
  LOGICAL_W,
  MAX_ACCUM_MS,
  MAX_STARS,
  MAX_STEPS_FAST,
  MAX_STEPS_NORMAL,
  PREP_TICKS,
  TICK_DT,
  getPercent,
} from './rules.mjs';
import { loadSave, nextPlayableLevel, persistSave } from './save.mjs';
import { createSound } from './sound.mjs';
import { createTracker } from './telemetry.mjs';
import { WORLDS, worldOfLevel } from './themes.mjs';
import { APP_VERSION } from './version.mjs';
import { createWorld, getResult, stepWorld } from './world.mjs';

const SCREEN_IDS = ['screen-title', 'screen-intro', 'screen-levels', 'screen-pause', 'screen-win', 'screen-loss', 'screen-ending'];
const MODE_SCREEN = {
  title: 'screen-title',
  intro: 'screen-intro',
  levels: 'screen-levels',
  paused: 'screen-pause',
  won: 'screen-win',
  lost: 'screen-loss',
  ending: 'screen-ending',
};
const HUD_MODES = new Set(['prep', 'playing', 'paused', 'won', 'lost']);
const RETRY_MODES = new Set(['playing', 'prep', 'lost', 'paused']);
const DUCKED_INK_STATES = new Set(['wait', 'worried', 'scared']);
const LOSS_KEY = {
  pit: 'failPit',
  spike: 'failSpike',
  rock: 'failRock',
  outOfEraser: 'failOutOfEraser',
  timeout: 'failTimeout',
};
const TRACK_MAP = {
  tunnelUsed: 'tunnel_used',
  ropeCut: 'support_cut',
  bridgeErased: 'bridge_erased',
  pencilDrew: 'pencil_drew',
  dogSummon: 'dog_summon',
  pencilCaught: 'pencil_caught',
  pencilKO: 'pencil_ko',
  doodleErased: 'doodle_erased',
};


function levelStarsText(rec, unlocked) {
  if (rec) return starsString(rec.stars);
  return unlocked ? '☆☆☆' : '🔒';
}

function createLevelCard(c, lvl) {
  const unlocked = lvl.id <= 1 || Boolean(c.save.results[String(lvl.id - 1)]?.done);
  const rec = c.save.results[String(lvl.id)];
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `level-card${unlocked ? '' : ' locked'}`;
  btn.dataset.world = worldOfLevel(lvl.id).key;
  btn.disabled = !unlocked;
  const stText = levelStarsText(rec, unlocked);
  const bestText = rec ? `${getPercent(rec.remaining, lvl.budget)}%${rec.ko ? ' · K.O.' : ''}` : '';
  btn.innerHTML = `<span class="lvl-num">${lvl.id}</span><span class="lvl-name">${t(c.save.lang, lvl.titleKey)}</span><span class="lvl-stars">${stText}</span><span class="lvl-best">${bestText}</span>`;
  if (!unlocked) btn.title = t(c.save.lang, 'levelLocked');
  btn.addEventListener('click', () => startLevel(c, lvl.id));
  return btn;
}

function renderLevelGrid(c) {
  const grid = qs('levels-grid');
  if (!grid) return;
  grid.innerHTML = '';
  for (const lvl of LEVELS) {
    if (lvl.id % 2 === 1) appendWorldHeading(grid, c.save.lang, worldOfLevel(lvl.id));
    grid.appendChild(createLevelCard(c, lvl));
  }
}

function setMode(c, next) {
  c.st.mode = next;
  c.st.accum = 0;
  c.st.fastForward = false;
  qs('btn-ff')?.classList.remove('active');
  for (const id of SCREEN_IDS) qs(id).hidden = true;
  const showHud = HUD_MODES.has(next);
  document.body.dataset.world = (showHud ? worldOfLevel(c.st.levelId) : WORLDS[0]).key;
  document.body.classList.toggle('in-game', showHud);
  qs('hud-top').hidden = !showHud;
  qs('hud-bottom').hidden = !showHud;
  qs('prep-banner').hidden = next !== 'prep';
  if (next === 'levels') renderLevelGrid(c);
  if (MODE_SCREEN[next]) qs(MODE_SCREEN[next]).hidden = false;
  if (next === 'playing' || next === 'prep') c.sound.startMusic();
  else c.sound.stopMusic();
}

function startLevel(c, id) {
  c.st.levelId = id;
  const lvl = getLevel(id);
  const prev = c.save.results[String(id)];
  c.st.prevBestPct = prev ? getPercent(prev.remaining, lvl.budget) : null;
  c.st.world = createWorld(lvl, id * 100 + c.st.attempt);
  c.st.fx = createEffects(id * 37 + c.st.attempt, id);
  c.st.fx.reducedMotion = c.reducedMotion;
  c.st.prepTicksLeft = PREP_TICKS;
  c.st.lossTimer = 0;
  c.st.pageTurnTimer = 0;
  c.st.pageTurnNext = null;
  c.input.cancel();
  qs('prep-banner').textContent = t(c.save.lang, lvl.hintKey);
  c.st.pendingDog = false;
  setMode(c, 'prep');
  updateHudDom(c.st.world, id);
  c.tracker.start({ level: id });
}

function showWinCard(c, res) {
  const lvl = getLevel(c.st.levelId);
  const key = String(c.st.levelId);
  const prev = c.save.results[key];
  c.save.results[key] = {
    done: true,
    remaining: prev ? Math.max(prev.remaining, res.remaining) : res.remaining,
    stars: prev ? Math.max(prev.stars, res.stars) : res.stars,
    ko: Boolean(prev?.ko || res.ko),
  };
  persistSave(c.save);
  qs('win-ko').hidden = !res.ko;

  qs('win-heading').textContent = res.reason === 'zeroWin' ? t(c.save.lang, 'zeroWinTitle') : t(c.save.lang, 'winTitle');
  qs('win-stars').textContent = starsString(res.stars);
  qs('win-pct').textContent = `${t(c.save.lang, 'eraserLabel')}: ${res.percent}%`;
  qs('win-best').textContent = `${t(c.save.lang, 'bestLabel')}: ${c.st.prevBestPct !== null ? c.st.prevBestPct : res.percent}%`;
  qs('win-nudge').textContent = res.stars === 1 ? t(c.save.lang, 'oneStarNudge') : '';
  qs('win-level-name').textContent = t(c.save.lang, lvl.titleKey);
  if (c.miniCtx) {
    c.miniCtx.clearRect(0, 0, c.miniCanvas.width, c.miniCanvas.height);
    drawGoma(c.miniCtx, 48, 30, { remaining: res.remaining, budget: res.budget, mood: 'smile', scale: 1.25 });
  }
  setMode(c, 'won');
  c.tracker.track('level_complete', { level: c.st.levelId, meta: { stars: res.stars, pct: res.percent } });
}

function showLossCard(c, res) {
  qs('loss-heading').textContent = t(c.save.lang, LOSS_KEY[res.reason] || 'failOutOfEraser');
  qs('loss-level-name').textContent = t(c.save.lang, getLevel(c.st.levelId).titleKey);
  setMode(c, 'lost');
  c.tracker.track('game_over', { level: c.st.levelId, meta: { reason: res.reason } });
}

function retryLevel(c) {
  c.st.attempt += 1;
  c.tracker.track('level_retry', { level: c.st.levelId });
  startLevel(c, c.st.levelId);
}

function togglePause(c) {
  if (c.st.mode === 'playing' || c.st.mode === 'prep') {
    c.st.modeBeforePause = c.st.mode;
    c.input.cancel();
    setMode(c, 'paused');
    return true;
  }
  if (c.st.mode === 'paused' && !c.feedback.isOpen()) {
    setMode(c, c.st.modeBeforePause);
    return true;
  }
  return false;
}

function callDog(c) {
  if (c.st.mode !== 'playing' && c.st.mode !== 'prep') return false;
  const { dog, pencil } = c.st.world;
  if (!dog || dog.state !== 'home' || dog.charges <= 0 || pencil.ko) return false;
  if (c.st.mode === 'prep') setMode(c, 'playing');
  c.st.pendingDog = true;
  return true;
}

function toggleMute(c) {
  c.save.muted = !c.save.muted;
  c.sound.setMuted(c.save.muted);
  persistSave(c.save);
  syncMuteButtons(c);
  return true;
}

function handleSimEvents(c, events) {
  handleWorldEvents(c.st.fx, events);
  c.sound.handleEvents(events);
  for (const ev of events) {
    if (ev.type === 'win') showWinCard(c, getResult(c.st.world));
    else if (ev.type === 'loss') c.st.lossTimer = 0.7;
    else if (TRACK_MAP[ev.type]) c.tracker.track(TRACK_MAP[ev.type], { level: c.st.levelId });
  }
}

function advanceWorld(c) {
  const maxSteps = c.st.fastForward ? MAX_STEPS_FAST : MAX_STEPS_NORMAL;
  const pending = c.input.drain();
  if (c.st.pendingDog) pending.push({ type: 'dog' });
  c.st.pendingDog = false;
  let steps = 0;
  while (c.st.accum >= TICK_DT && steps < maxSteps && c.st.world.status === 'playing') {
    c.st.accum -= TICK_DT;
    handleSimEvents(c, stepWorld(c.st.world, steps === 0 ? pending : []));
    steps += 1;
  }
}

function stepPlaying(c, dt) {
  const clampedMs = Math.min(dt * 1000, MAX_ACCUM_MS);
  c.st.accum += (clampedMs / 1000) * (c.st.fastForward ? 2 : 1);
  if (c.st.accum >= TICK_DT && c.st.world.status === 'playing') advanceWorld(c);
  c.sound.setDucked(DUCKED_INK_STATES.has(c.st.world.ink.state));
  updateHudDom(c.st.world, c.st.levelId);
  if (c.st.world.status === 'lost' && c.st.lossTimer > 0) {
    c.st.lossTimer -= dt;
    if (c.st.lossTimer <= 0) showLossCard(c, getResult(c.st.world));
  }
}

function stepIntro(c, dt) {
  c.st.introSec += dt;
  if (c.st.introSec >= 8) {
    c.save.introSeen = true;
    persistSave(c.save);
    return startLevel(c, c.st.levelId);
  }
  return renderIntro(c.ctx, c.st.introSec, [0, 1, 2, 3].map((i) => t(c.save.lang, `intro${i}`)));
}

function stepFrame(c, dt) {
  c.st.clockSec += dt;
  if (c.st.mode === 'title') return renderTitleScene(c.ctx, c.st.clockSec);
  if (c.st.mode === 'ending') return renderEndingScene(c.ctx, c.st.clockSec);
  if (c.st.mode === 'intro') return stepIntro(c, dt);
  if (c.st.pageTurnTimer > 0) {
    c.st.pageTurnTimer -= dt;
    c.st.fx.pageTurn = Math.min(1, 1 - c.st.pageTurnTimer / 0.35);
    if (c.st.pageTurnTimer <= 0 && c.st.pageTurnNext !== null) {
      const nextId = c.st.pageTurnNext;
      c.st.pageTurnNext = null;
      return startLevel(c, nextId);
    }
  } else if (c.st.mode === 'prep') {
    c.st.prepTicksLeft -= Math.round(dt * 120);
    if (c.st.prepTicksLeft <= 0) setMode(c, 'playing');
  } else if (c.st.mode === 'playing') {
    stepPlaying(c, dt);
  }
  updateEffects(c.st.fx, dt, c.st.world);
  renderWorld(c.ctx, c.st.world, c.st.fx, c.input.state, c.st.clockSec);
}

function onNextLevel(c) {
  if (c.st.levelId >= LEVELS.length) {
    const stars = LEVELS.reduce((sum, lvl) => sum + (c.save.results[String(lvl.id)]?.stars || 0), 0);
    qs('ending-stars').textContent = `${stars} / ${MAX_STARS} ★`;
    return setMode(c, 'ending');
  }
  if (c.reducedMotion) return startLevel(c, c.st.levelId + 1);
  qs('screen-win').hidden = true;
  c.st.pageTurnTimer = 0.35;
  c.st.pageTurnNext = c.st.levelId + 1;
}

function applyLang(c) {
  applyLangTexts(c.save.lang);
  syncMuteButtons(c);
  renderLevelGrid(c);
  c.feedback.sync();
}

function resizeCanvas(c) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.canvas.width = Math.round(LOGICAL_W * dpr);
  c.canvas.height = Math.round(LOGICAL_H * dpr);
  c.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function pauseWhenHidden(c) {
  if (!document.hidden) return;
  c.sound.stopMusic();
  if (c.st.mode === 'playing' || c.st.mode === 'prep') {
    c.st.modeBeforePause = c.st.mode;
    c.input.cancel();
    c.st.accum = 0;
    setMode(c, 'paused');
  }
}

function bindFastForward(c) {
  const ffBtn = qs('btn-ff');
  ffBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    c.st.fastForward = true;
    ffBtn.classList.add('active');
  });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) {
    ffBtn.addEventListener(ev, () => {
      c.st.fastForward = false;
      ffBtn.classList.remove('active');
    });
  }
}

function bindEvents(c) {
  document.addEventListener('visibilitychange', () => pauseWhenHidden(c));

  const clicks = [
    ['btn-play', () => {
      c.sound.unlock();
      if (!c.save.introSeen) { c.st.introSec = 0; setMode(c, 'intro'); }
      else startLevel(c, nextPlayableLevel(c.save));
    }],
    ['btn-levels', () => { c.sound.unlock(); setMode(c, 'levels'); }],
    ['btn-story', () => { c.sound.unlock(); c.st.introSec = 0; setMode(c, 'intro'); }],
    ['btn-skip-intro', () => { c.save.introSeen = true; persistSave(c.save); startLevel(c, c.st.levelId); }],
    ['btn-levels-back', () => setMode(c, 'title')],
    ['btn-pause', () => togglePause(c)],
    ['btn-resume', () => togglePause(c)],
    ['btn-retry', () => retryLevel(c)],
    ['btn-pause-retry', () => retryLevel(c)],
    ['btn-loss-retry', () => retryLevel(c)],
    ['btn-win-retry', () => retryLevel(c)],
    ['btn-pause-menu', () => setMode(c, 'title')],
    ['btn-loss-menu', () => setMode(c, 'title')],
    ['btn-mute', () => toggleMute(c)],
    ['btn-dog', () => callDog(c)],
    ['btn-title-mute', () => toggleMute(c)],
    ['btn-win-next', () => onNextLevel(c)],
    ['btn-ending-replay', () => startLevel(c, 1)],
    ['btn-ending-levels', () => setMode(c, 'levels')],
  ];
  for (const [id, fn] of clicks) qs(id).addEventListener('click', fn);

  bindFastForward(c);

  qs('lang-select').addEventListener('change', (e) => {
    c.save.lang = e.target.value;
    persistSave(c.save);
    applyLang(c);
  });

  window.addEventListener('resize', () => resizeCanvas(c));
}

function createState(save) {
  return {
    mode: 'title',
    levelId: nextPlayableLevel(save),
    world: createWorld(getLevel(1), 1),
    fx: createEffects(11),
    fastForward: false,
    accum: 0,
    lastFrame: 0,
    clockSec: 0,
    introSec: 0,
    prepTicksLeft: PREP_TICKS,
    prevBestPct: null,
    lossTimer: 0,
    pageTurnTimer: 0,
    pageTurnNext: null,
    pendingDog: false,
    modeBeforePause: 'playing',
    attempt: 1,
  };
}

function inputCallbacks(c) {
  return {
    isBlocked: () => c.feedback.isOpen() || (c.st.mode !== 'playing' && c.st.mode !== 'prep'),
    isModalOpen: () => c.feedback.isOpen(),
    onFirstInteract: () => {
      c.sound.unlock();
      if (c.st.mode === 'prep') {
        c.st.prepTicksLeft = 0;
        setMode(c, 'playing');
      }
    },
    onRetry: () => {
      if (!RETRY_MODES.has(c.st.mode)) return false;
      retryLevel(c);
      return true;
    },
    onPause: () => togglePause(c),
    onMute: () => toggleMute(c),
    onDog: () => callDog(c),
    onFastForward: (on) => {
      c.st.fastForward = on;
      qs('btn-ff')?.classList.toggle('active', on);
    },
  };
}

function startLoop(c) {
  const loop = (ts) => {
    if (!c.st.lastFrame) c.st.lastFrame = ts;
    const dt = Math.min((ts - c.st.lastFrame) / 1000, 0.1);
    c.st.lastFrame = ts;
    if (!c.feedback.isOpen()) stepFrame(c, dt);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

function boot() {
  const save = loadSave();
  const sound = createSound();
  sound.setMuted(save.muted);
  const canvas = qs('game-canvas');
  const miniCanvas = qs('win-goma-canvas');
  const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const c = {
    save,
    sound,
    tracker: createTracker('goma-y-lapiz', { version: APP_VERSION }),
    canvas,
    ctx: canvas.getContext('2d'),
    miniCanvas,
    miniCtx: miniCanvas ? miniCanvas.getContext('2d') : null,
    reducedMotion,
    st: createState(save),
    feedback: null,
    input: null,
  };
  c.st.fx.reducedMotion = reducedMotion;

  let pausedByFeedback = false;
  c.feedback = mountFeedback({
    game: 'goma-y-lapiz',
    version: APP_VERSION,
    getContext: () => ({ level: c.st.levelId, mode: c.st.mode, pct: getPercent(c.st.world.remaining, c.st.world.budget) }),
    onOpen: (via) => {
      pausedByFeedback = c.st.mode === 'playing' || c.st.mode === 'prep';
      if (pausedByFeedback) togglePause(c);
      c.tracker.track('feedback_open', { meta: { via } });
    },
    onClose: () => {
      if (pausedByFeedback && !document.hidden) togglePause(c);
      pausedByFeedback = false;
    },
  });

  c.input = attachInput(qs('board-hit'), canvas, inputCallbacks(c));

  bindEvents(c);
  setupInstall(c);
  drawDogIcon();
  resizeCanvas(c);
  applyLang(c);
  setMode(c, 'title');
  startLoop(c);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
}

try {
  boot();
} catch {
  if (typeof window.__showBootError === 'function') window.__showBootError();
}
