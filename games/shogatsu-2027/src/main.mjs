import { GAME_ID, createGame, rankFor, restartRound, send, steer, tick } from './game.mjs';
import { BOSS_ID } from './microgames.mjs';
import { pickLayout, render } from './draw.mjs';
import { celebrate, createFx, drizzle, goldRain, hurt, sparkle, stepFx } from './fx.mjs';
import { createAudio } from './audio.mjs';
import { pickLang } from './i18n.mjs';
import { createTracker } from './telemetry.mjs';
import { mountFeedback } from './feedback.mjs';
import { mountInput } from './input.mjs';
import { mountLangMenu } from './langmenu.mjs';
import { mountInstall, registerWorker } from './install.mjs';
import { mountShare } from './share.mjs';
import { unlockedIds } from './unlock.mjs';
import { APP_VERSION } from './version.mjs';
import * as ui from './ui.mjs';

const CARD_DELAY_MS = 1300;
const MAX_FRAME_MS = 100;
const ROUND_MIN_PX = 48;
const BEST_KEY = 'best-micro';
let dev = false;
let resumeOnClose = false;

const stage = document.getElementById('stage');
const canvas = document.getElementById('game');
const context = canvas.getContext('2d');
const lang = pickLang(ui.load('lang'), navigator.language);
document.documentElement.lang = lang;

const app = {
  mode: 'menu',
  lang,
  muted: ui.load('muted') === '1',
  best: Number(ui.load(BEST_KEY)) || 0,
  game: createGame(),
  fx: createFx(),
  closedAt: 0,
  lastFrame: 0,
  confettiAt: 0,
  result: null,
  layout: null,
  ratio: 1,
  cache: {},
  still: matchMedia('(prefers-reduced-motion: reduce)').matches,
};
const audio = createAudio(app.muted);
const tracker = createTracker(GAME_ID, { version: APP_VERSION });

function setMode(mode) {
  app.mode = mode;
  ui.setMode(mode);
}

function resize() {
  app.layout = pickLayout(innerWidth, innerHeight);
  const { w, h } = app.layout;
  const scale = Math.min(innerWidth / w, innerHeight / h);
  app.ratio = scale * Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(w * app.ratio);
  canvas.height = Math.round(h * app.ratio);
  stage.style.width = `${w}px`;
  stage.style.height = `${h}px`;
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
  stage.style.setProperty('--round-size', `${ROUND_MIN_PX / scale}px`);
  document.body.dataset.layout = w > h ? 'wide' : 'tall';
}

function start(only = '') {
  document.activeElement?.blur();
  audio.unlock();
  app.game = createGame(Math.random, { pool: unlockedIds(new Date(), dev), only });
  app.fx = createFx();
  input.clear();
  setMode('play');
  audio.startMusic();
  audio.play('round');
  tracker.start({ level: 1 });
}

function showMenu() {
  audio.stopMusic();
  ui.syncBest(app.lang, app.best);
  ui.syncLocks(new Date(), dev);
  setMode('menu');
}

function finish(endedAt) {
  const { score, won, level, elapsed } = app.game;
  const rank = rankFor(won);
  const isRecord = !dev && score > app.best;
  if (isRecord) {
    app.best = score;
    ui.save(BEST_KEY, score);
  }
  app.result = { game: app.game, rank, best: app.best, isRecord };
  app.closedAt = endedAt;
  app.fx = createFx();
  audio.stopMusic();
  audio.play('bell');
  ui.syncResult(app.lang, app.result);
  share.reset();
  setMode('closing');
  tracker.track('game_over', { score, duration_s: Math.round(elapsed / 1000), meta: { rank, rounds: won, level } });
}

const REACTIONS = {
  round() {
    audio.play('round');
  },
  speed({ level }) {
    audio.setLevel(level);
    audio.play('speed');
  },
  result({ id, win }, now) {
    (win ? celebrate : hurt)(app.fx, now);
    audio.play(win ? 'win' : 'lose');
    if (win && id === 'bell') audio.play('bell');
    if (win && id === BOSS_ID) goldRain(app.fx);
    tracker.track(win ? 'micro_win' : 'micro_fail', { level: id });
  },
  combo({ count, at }) {
    sparkle(app.fx, at);
    audio.play('combo', count);
  },
  slip(_, now) {
    hurt(app.fx, now);
    audio.play('slip');
  },
  over(_, now) {
    finish(now);
  },
};

function handle(events) {
  const now = performance.now();
  events.forEach((event) => REACTIONS[event.type](event, now));
}

function act(type, point) {
  if (app.mode === 'play') handle(send(app.game, type, point));
}

function pause() {
  if (app.mode !== 'play') return;
  audio.suspend();
  setMode('paused');
  ui.focusOn('btn-resume');
}

function resume() {
  document.activeElement?.blur();
  audio.unlock();
  input.clear();
  restartRound(app.game);
  setMode('play');
}

function sprinkle(stamp) {
  if (app.still || stamp < app.confettiAt) return;
  app.confettiAt = stamp + 70;
  drizzle(app.fx);
}

const UPDATES = {
  play(now, dt) {
    handle(tick(app.game, dt));
  },
  closing(now) {
    sprinkle(now);
    if (now - app.closedAt < CARD_DELAY_MS) return;
    setMode('result');
    ui.focusOn('btn-retry');
  },
  result(now) {
    if (app.result.rank !== 'sho') sprinkle(now);
  },
};

function frame() {
  const now = performance.now();
  const stepMs = Math.min(MAX_FRAME_MS, now - app.lastFrame);
  app.lastFrame = now;
  UPDATES[app.mode]?.(now, stepMs);
  if (app.mode !== 'paused') stepFx(app.fx, stepMs, now);
  if (app.still) app.fx.particles.length = 0;
  const age = app.game.phase === 'result' ? app.game.t : 0;
  render(context, { ...app, now, age });
  requestAnimationFrame(frame);
}

function enableDev() {
  dev = true;
  ui.syncLocks(new Date(), dev);
  ui.enableDev(start);
  showMenu();
}

function setLang(value) {
  app.lang = value;
  document.documentElement.lang = value;
  ui.save('lang', value);
  ui.syncText(value);
  ui.syncBest(value, app.best);
  feedback.sync();
  share.reset();
}

function toggleSound(event) {
  app.muted = !app.muted;
  ui.save('muted', app.muted ? 1 : 0);
  audio.setMuted(app.muted);
  ui.syncSound(app.muted);
  event.currentTarget.blur();
}

function onFeedbackOpen(via) {
  resumeOnClose = app.mode === 'play';
  pause();
  tracker.track('feedback_open', { meta: { via } });
}

function onFeedbackClose() {
  if (resumeOnClose && !document.hidden) resume();
}

const feedback = mountFeedback({
  game: GAME_ID,
  version: APP_VERSION,
  onOpen: onFeedbackOpen,
  onClose: onFeedbackClose,
  onVersionSecret: enableDev,
  getContext: () => ({ mode: app.mode, score: app.game.score, micro: app.game.micro.id }),
});

const share = mountShare(
  () => ({ lang: app.lang, rank: app.result.rank, score: app.result.game.score }),
  (method, result) => tracker.track('share_click', { meta: { method, rank: result.rank } }),
);
const input = mountInput({
  canvas,
  getLayout: () => app.layout,
  isPlaying: () => app.mode === 'play',
  act,
  steer: (axis) => steer(app.game, axis),
  pause,
});

ui.buildCatalog();
ui.syncLocks(new Date(), dev);
mountLangMenu(app.lang, setLang);
mountInstall();
ui.syncText(app.lang);
ui.syncBest(app.lang, app.best);
ui.syncSound(app.muted);
ui.onClick('btn-sound', toggleSound);
ui.onClick('btn-pause', pause);
ui.onClick('btn-play', () => start());
ui.onClick('btn-resume', resume);
ui.onClick('btn-pause-menu', showMenu);
ui.onClick('btn-retry', () => start(app.game.only));
ui.onClick('btn-menu', showMenu);
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
  else ui.syncLocks(new Date(), dev);
});
resize();
setMode('menu');
registerWorker();
requestAnimationFrame(frame);
