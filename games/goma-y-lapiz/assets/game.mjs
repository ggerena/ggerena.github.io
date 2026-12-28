import { drawGoma, drawSacapuntas } from './characters.mjs';
import { createEffects, handleWorldEvents, updateEffects } from './effects.mjs';
import { mountFeedback } from './feedback.mjs';
import { detectLang, t } from './i18n.mjs';
import { attachInput } from './input.mjs';
import { renderEndingScene, renderIntro } from './intro.mjs';
import { LEVELS, getLevel } from './levels.mjs';
import { renderTitleScene, renderWorld } from './render.mjs';
import {
  APP_VERSION,
  LOGICAL_H,
  LOGICAL_W,
  MAX_ACCUM_MS,
  MAX_STARS,
  MAX_STEPS_FAST,
  MAX_STEPS_NORMAL,
  PENCIL_STUB_LEN,
  PREP_TICKS,
  STORAGE_KEY,
  TICK_DT,
  getPercent,
} from './rules.mjs';
import { createSound } from './sound.mjs';
import { createTracker } from './telemetry.mjs';
import { WORLDS, worldOfLevel } from './themes.mjs';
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

const qs = (id) => document.getElementById(id);
const defaultSave = () => ({ results: {}, lang: detectLang(), muted: false, introSeen: false });

function sanitizeResults(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const clean = {};
  for (const lvl of LEVELS) {
    const rec = raw[String(lvl.id)];
    if (!rec || typeof rec !== 'object') continue;
    clean[String(lvl.id)] = {
      done: Boolean(rec.done),
      remaining: Math.max(0, Math.min(lvl.budget, Math.floor(Number(rec.remaining) || 0))),
      stars: Math.max(0, Math.min(3, Math.floor(Number(rec.stars) || 0))),
      ko: Boolean(rec.ko),
    };
  }
  return clean;
}

function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaultSave();
    return {
      results: sanitizeResults(parsed.results),
      lang: ['en', 'pt', 'ja'].includes(parsed.lang) ? parsed.lang : 'es',
      muted: Boolean(parsed.muted),
      introSeen: Boolean(parsed.introSeen),
    };
  } catch {
    return defaultSave();
  }
}

function persistSave(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    return;
  }
}

function formatClock(ticksLeft) {
  const secs = Math.max(0, Math.ceil(ticksLeft / 120));
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
}

function starsString(count) {
  const n = Math.max(0, Math.min(3, Math.floor(Number(count) || 0)));
  return '★'.repeat(n) + '☆'.repeat(3 - n);
}

function nextPlayableLevel(save) {
  const found = LEVELS.find((lvl) => !save.results[String(lvl.id)]?.done);
  return found ? found.id : 1;
}

function applyLangTexts(lang) {
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;
  document.title = t(lang, 'title');
  const pairs = [
    ['ui-title', 'title'], ['ui-tagline', 'tagline'], ['btn-play', 'play'], ['btn-levels', 'levels'],
    ['btn-story', 'story'], ['btn-install', 'install'], ['btn-skip-intro', 'skip'], ['btn-levels-back', 'back'], ['levels-heading', 'levels'],
    ['pause-heading', 'pause'], ['btn-resume', 'resume'], ['btn-pause-retry', 'retry'], ['btn-pause-menu', 'menu'],
    ['hud-eraser-label', 'eraserLabel'], ['hud-pencil-label', 'pencilLabel'], ['win-ko', 'koStamp'], ['btn-win-retry', 'retry'],
    ['btn-win-next', 'next'], ['btn-loss-retry', 'retry'], ['btn-loss-menu', 'menu'],
    ['ending-heading', 'endingTitle'], ['ending-sub', 'endingSub'], ['btn-ending-replay', 'replayAll'],
    ['btn-ending-levels', 'levels'],
  ];
  for (const [id, key] of pairs) qs(id).textContent = t(lang, key);
  qs('btn-retry').setAttribute('aria-label', t(lang, 'retry'));
  qs('btn-pause').setAttribute('aria-label', t(lang, 'pause'));
  qs('btn-ff').setAttribute('aria-label', t(lang, 'fastForward'));
  qs('btn-dog').setAttribute('aria-label', t(lang, 'dogButton'));
  qs('btn-dog').title = t(lang, 'dogButton');
  qs('lang-select').value = lang;
}

function updateHudDom(world, levelId) {
  const pct = getPercent(world.remaining, world.budget);
  const ratio = world.budget > 0 ? world.remaining / world.budget : 0;
  qs('hud-level').textContent = `${levelId}/6`;
  qs('hud-pct').textContent = `${pct}%`;
  const fillPink = Math.min(0.55, ratio * 0.55);
  qs('hud-bar-pink').style.width = `${fillPink * 100}%`;
  qs('hud-bar-blue').style.width = `${Math.max(0, ratio - fillPink) * 100}%`;

  const pen = world.pencil;
  const penRatio = Math.max(0, (pen.length - PENCIL_STUB_LEN) / Math.max(1, pen.startLength - PENCIL_STUB_LEN));
  qs('hud-pencil-fill').style.width = `${penRatio * 100}%`;
  qs('hud-pencil-wrap').classList.toggle('ko', pen.ko);
  qs('hud-pencil-wrap').classList.toggle('busy', pen.state === 'draw');

  const ticksLeft = Math.max(0, world.limitTicks - world.tick);
  const secsLeft = ticksLeft / 120;
  const tText = qs('hud-time-text');
  tText.classList.toggle('warn', secsLeft <= 10 && secsLeft > 5);
  tText.classList.toggle('urgent', secsLeft <= 5);
  tText.textContent = formatClock(ticksLeft);
  updateDogButton(world);
}

function updateDogButton(world) {
  const btn = qs('btn-dog');
  const dog = world.dog;
  btn.hidden = !dog;
  if (!dog) return;
  const usable = dog.state === 'home' && dog.charges > 0 && !world.pencil.ko && world.status === 'playing';
  btn.disabled = !usable;
  btn.classList.toggle('ready', usable && world.pencil.state === 'draw');
  qs('dog-charges').textContent = '●'.repeat(dog.charges) + '○'.repeat(dog.maxCharges - dog.charges);
}

function drawDogIcon() {
  const cv = qs('dog-icon');
  const ctx = cv?.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, cv.width, cv.height);
  drawSacapuntas(ctx, 17, 26, { phase: 'sit', time: 0, scale: 0.8 });
}

function syncMuteButtons(c) {
  const label = c.save.muted ? t(c.save.lang, 'soundOff') : t(c.save.lang, 'soundOn');
  const icon = c.save.muted ? '🔇' : '🔊';
  for (const id of ['btn-mute', 'btn-title-mute']) {
    const btn = qs(id);
    if (!btn) continue;
    btn.textContent = icon;
    btn.setAttribute('aria-label', label);
    btn.setAttribute('aria-pressed', c.save.muted ? 'true' : 'false');
  }
}

function appendWorldHeading(grid, lang, theme) {
  const heading = document.createElement('h3');
  heading.className = 'world-heading';
  heading.dataset.world = theme.key;
  heading.textContent = `${theme.id} · ${t(lang, theme.titleKey)}`;
  grid.appendChild(heading);
}

function renderLevelGrid(c) {
  const grid = qs('levels-grid');
  if (!grid) return;
  grid.innerHTML = '';
  for (const lvl of LEVELS) {
    if (lvl.id % 2 === 1) appendWorldHeading(grid, c.save.lang, worldOfLevel(lvl.id));
    const unlocked = lvl.id <= 1 || Boolean(c.save.results[String(lvl.id - 1)]?.done);
    const rec = c.save.results[String(lvl.id)];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `level-card${unlocked ? '' : ' locked'}`;
    btn.dataset.world = worldOfLevel(lvl.id).key;
    btn.disabled = !unlocked;
    const stText = rec ? starsString(rec.stars) : unlocked ? '☆☆☆' : '🔒';
    const bestText = rec ? `${getPercent(rec.remaining, lvl.budget)}%${rec.ko ? ' · K.O.' : ''}` : '';
    btn.innerHTML = `<span class="lvl-num">${lvl.id}</span><span class="lvl-name">${t(c.save.lang, lvl.titleKey)}</span><span class="lvl-stars">${stText}</span><span class="lvl-best">${bestText}</span>`;
    if (!unlocked) btn.title = t(c.save.lang, 'levelLocked');
    btn.addEventListener('click', () => startLevel(c, lvl.id));
    grid.appendChild(btn);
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
  c.tracker.track('level_start', { level: id });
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
  c.tracker.track('level_win', { level: c.st.levelId, stars: res.stars, pct: res.percent });
}

function showLossCard(c, res) {
  qs('loss-heading').textContent = t(c.save.lang, LOSS_KEY[res.reason] || 'failOutOfEraser');
  qs('loss-level-name').textContent = t(c.save.lang, getLevel(c.st.levelId).titleKey);
  setMode(c, 'lost');
  c.tracker.track('level_fail', { level: c.st.levelId, reason: res.reason });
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

function stepPlaying(c, dt) {
  const clampedMs = Math.min(dt * 1000, MAX_ACCUM_MS);
  c.st.accum += (clampedMs / 1000) * (c.st.fastForward ? 2 : 1);
  const maxSteps = c.st.fastForward ? MAX_STEPS_FAST : MAX_STEPS_NORMAL;
  if (c.st.accum >= TICK_DT && c.st.world.status === 'playing') {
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
  c.sound.setDucked(c.st.world.ink.state === 'wait' || c.st.world.ink.state === 'worried' || c.st.world.ink.state === 'scared');
  updateHudDom(c.st.world, c.st.levelId);
  if (c.st.world.status === 'lost' && c.st.lossTimer > 0) {
    c.st.lossTimer -= dt;
    if (c.st.lossTimer <= 0) showLossCard(c, getResult(c.st.world));
  }
}

function stepFrame(c, dt) {
  c.st.clockSec += dt;
  if (c.st.mode === 'title') return renderTitleScene(c.ctx, c.st.clockSec);
  if (c.st.mode === 'ending') return renderEndingScene(c.ctx, c.st.clockSec);
  if (c.st.mode === 'intro') {
    c.st.introSec += dt;
    if (c.st.introSec >= 8) {
      c.save.introSeen = true;
      persistSave(c.save);
      return startLevel(c, c.st.levelId);
    }
    return renderIntro(c.ctx, c.st.introSec, [0, 1, 2, 3].map((i) => t(c.save.lang, `intro${i}`)));
  }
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
  c.feedback.syncCopy();
}

function resizeCanvas(c) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.canvas.width = Math.round(LOGICAL_W * dpr);
  c.canvas.height = Math.round(LOGICAL_H * dpr);
  c.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function setupInstall(c) {
  const btn = qs('btn-install');
  const note = qs('install-note');
  if (!btn) return;
  const standalone = (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) || Boolean(navigator.standalone);
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  let promptEv = null;
  const sync = () => { btn.hidden = standalone || !(promptEv || isIOS); };
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); promptEv = e; sync(); });
  window.addEventListener('appinstalled', () => { promptEv = null; if (note) note.hidden = true; sync(); });
  btn.addEventListener('click', async () => {
    c.tracker.track('install_click', { ios: !promptEv });
    if (promptEv) {
      promptEv.prompt();
      try { await promptEv.userChoice; } catch {}
      promptEv = null;
      sync();
    } else if (isIOS && note) {
      note.textContent = t(c.save.lang, 'installIOS');
      note.hidden = false;
    }
  });
  sync();
}

function bindEvents(c) {
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    c.sound.stopMusic();
    if (c.st.mode === 'playing' || c.st.mode === 'prep') {
      c.st.modeBeforePause = c.st.mode;
      c.input.cancel();
      c.st.accum = 0;
      setMode(c, 'paused');
    }
  });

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

  qs('lang-select').addEventListener('change', (e) => {
    c.save.lang = e.target.value;
    persistSave(c.save);
    applyLang(c);
  });

  window.addEventListener('resize', () => resizeCanvas(c));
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
    st: {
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
    },
    feedback: null,
    input: null,
  };
  c.st.fx.reducedMotion = reducedMotion;

  c.feedback = mountFeedback({
    game: 'goma-y-lapiz',
    version: APP_VERSION,
    getContext: () => ({ level: c.st.levelId, mode: c.st.mode, pct: getPercent(c.st.world.remaining, c.st.world.budget) }),
    onOpen: () => {
      if (c.st.mode === 'playing' || c.st.mode === 'prep') {
        togglePause(c);
      }
    },
  });

  c.input = attachInput(qs('board-hit'), canvas, {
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
  });

  bindEvents(c);
  setupInstall(c);
  drawDogIcon();
  resizeCanvas(c);
  applyLang(c);
  setMode(c, 'title');
  const loop = (ts) => {
    if (!c.st.lastFrame) c.st.lastFrame = ts;
    const dt = Math.min((ts - c.st.lastFrame) / 1000, 0.1);
    c.st.lastFrame = ts;
    stepFrame(c, dt);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
}

try {
  boot();
} catch {
  if (typeof window.__showBootError === 'function') window.__showBootError();
}
