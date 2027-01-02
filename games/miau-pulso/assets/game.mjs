import { APP_VERSION } from './version.mjs';
import { TRACKS, buildChart, buildDemo, songLength } from './rules.mjs';
import { createJudge } from './judge.mjs';
import { createAudio } from './audio.mjs';
import { createInput } from './input.mjs';
import { createRenderer } from './draw.mjs';
import { createTracker } from './telemetry.mjs';
import { mountFeedback } from './feedback.mjs';
import { LANGS, getLang, setLang, tr } from './i18n.mjs';
import { store } from './store.mjs';
import { makeAttract, newScene, stepAttract } from './scene.mjs';
import {
  $, SIGN, bind, clickFocused, flash, menuButtons, moveFocus, pads, percent,
  showHud, showResult, showTexts, showTracks, vibrate, watchUpdates,
} from './ui.mjs';

const ACTION_OF = { L: 'peak', R: 'tunnel', C: 'diamond' };
const HITSTOP = 0.03;

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer = createRenderer($('stage'), reduced);
const audio = createAudio();
const tracker = createTracker('miau-pulso', { version: APP_VERSION });

let mode = 'title';
let run = null;
let trackIndex = 0;
let muted = store.get('muted', '0') === '1';
let swapped = store.get('swap', '0') === '1';
let lastFrame = performance.now();
let starting = false;
let feedback = null;
let resumeAfterFeedback = false;

audio.setMuted(muted);

let attract = makeAttract();

function say(text, length = 0.6) {
  run.scene.label = { text, at: run.scene.now, until: run.scene.now + length };
}

function act(type) {
  run.scene.action = { type, at: run.scene.catClock };
}

function show(next) {
  mode = next;
  document.body.dataset.mode = next;
  for (const id of ['title', 'pause', 'result']) $(`screen-${id}`).hidden = id !== next;
  renderer.resize();
  if (next === 'play') document.activeElement?.blur();
  else menuButtons()[0]?.focus({ preventScroll: true });
}

async function ensureSound() {
  const ok = await audio.unlock();
  $('sound-note').hidden = ok;
  return ok;
}

async function begin(index, retry = false) {
  if (starting) return;
  starting = true;
  const ok = await ensureSound();
  starting = false;
  if (!ok) return;
  trackIndex = index;
  const track = TRACKS[index];
  const beat = 60 / track.bpm;
  const demo = retry ? [] : buildDemo(track);
  const chart = buildChart(track);
  const scene = newScene(track);
  scene.obstacles = [...demo, ...chart];
  scene.showNext = true;
  run = { track, chart, demo, judge: createJudge(chart), scene, beat, guard: chart[0].t - beat, told: retry, retry };
  scene.now = (retry ? -4 : -8) * beat;
  show('play');
  audio.start(track, scene.now, 0);
  if (!retry) say(tr('watch'), beat * 6);
  tracker.start({ level: track.id, meta: { retry } });
  showHud(run.judge);
}

function pause(reason = '') {
  if (mode !== 'play') return;
  run.pausedAt = run.scene.now;
  run.scene.label = null;
  audio.stop();
  $('pause-reason').textContent = reason;
  show('pause');
}

async function resume() {
  if (mode !== 'pause' || starting) return;
  starting = true;
  const ok = await ensureSound();
  starting = false;
  if (!ok || mode !== 'pause') return;
  const { track, beat, pausedAt } = run;
  const from = Math.max(-8, Math.floor(pausedAt / beat) - 4) * beat;
  run.guard = Math.max(run.guard, pausedAt);
  run.scene.label = null;
  show('play');
  audio.start(track, from, run.judge.stats.band);
}

function onFeedbackOpen(via) {
  resumeAfterFeedback = mode === 'play';
  pause();
  tracker.track('feedback_open', { meta: { via } });
}

function onFeedbackClose() {
  if (resumeAfterFeedback && !document.hidden && document.hasFocus()) resume();
  resumeAfterFeedback = false;
}

function toMenu() {
  audio.stop();
  run = null;
  attract = makeAttract();
  showTracks(begin);
  show('title');
}

function resultTitle(judge) {
  if (judge.won()) return 'win';
  return judge.stats.over ? 'over' : 'low';
}

function finish() {
  const { judge, track, scene } = run;
  const { stats } = judge;
  const title = resultTitle(judge);
  const won = title === 'win';
  const score = percent(judge.accuracy(true));
  scene.label = null;
  scene.showNext = false;
  audio.stop();
  if (won) {
    audio.meow(6);
    if (score > Number(store.get(`best:${track.id}`, 0))) store.set(`best:${track.id}`, score);
  }
  showResult(title, score, stats);
  $('btn-next').hidden = !won || trackIndex === TRACKS.length - 1;
  tracker.track(won ? 'level_complete' : 'game_over', {
    level: track.id,
    score,
    meta: { won, reason: title, best: stats.best, strays: stats.strays, at: Math.round(scene.now) },
  });
  show('result');
}

function onHit(e) {
  const { scene, track, judge } = run;
  e.o.hitAt = scene.now;
  e.o.perfect = e.perfect;
  act(e.o.type);
  scene.stop = HITSTOP;
  scene.scribbleUntil = -99;
  audio.hit(track, e.o, e.perfect);
  vibrate(10);
  say(tr(e.perfect ? 'perfect' : 'good'), 0.45);
  if (e.joined) {
    scene.joinedAt[judge.stats.band - 1] = scene.now;
    audio.meow(judge.stats.band);
    say(tr('join'), 1.1);
  }
}

function onFail(e) {
  run.scene.scribbleUntil = run.scene.now + 0.38;
  audio.fail();
  vibrate(30);
  say(tr(e.why, { s: SIGN[e.o.type] }), 0.8);
}

function onStray(e) {
  act(ACTION_OF[e.side]);
  audio.stray();
  say(tr('extra'), 0.4);
}

const ON_EVENT = { hit: onHit, fail: onFail, stray: onStray };

function handleEvents() {
  const { judge, scene } = run;
  const events = judge.drain();
  for (const e of events) ON_EVENT[e.kind](e);
  if (!events.length) return;
  scene.band = judge.stats.band;
  audio.setBand(scene.band);
  showHud(judge);
}

function onPress(side, ts) {
  if (mode !== 'play') return;
  const t = audio.songTime(ts);
  if (t < run.guard) {
    act(ACTION_OF[side]);
    return;
  }
  run.judge.press(side, t);
  handleEvents();
}

const START = {
  play: () => pause(),
  pause: () => resume(),
  result: () => begin(trackIndex, true),
  title: () => begin(trackIndex),
};

const MENU = {
  ok: clickFocused,
  back: () => { if (mode !== 'title') toMenu(); },
  prev: () => moveFocus(-1),
  next: () => moveFocus(1),
};

function onCommand(name) {
  if (feedback?.isOpen()) return;
  if (name === 'start') START[mode]();
  else if (mode !== 'play') MENU[name]();
}

const input = createInput({
  pads,
  onPress,
  onCommand,
  onPadLost: () => pause(tr('pad')),
  isPlaying: () => mode === 'play',
  isSwapped: () => swapped,
});

const cueText = (type) => `${SIGN[type]} ${tr(type)}`;

function playDemo() {
  const { scene, demo, track, beat } = run;
  for (const o of demo) {
    if (o.state || scene.now < o.t) continue;
    o.state = 'hit';
    o.hitAt = scene.now;
    act(o.type);
    flash(o.type);
    audio.hit(track, o, false);
    say(cueText(o.type), beat * 1.6);
  }
  if (!run.told && scene.now > -beat) {
    run.told = true;
    say(tr('you'), beat * 2);
  }
}

function guide() {
  const { scene, chart, retry, beat, track } = run;
  if (retry) return;
  const o = chart.slice(0, track.tutorial ? chart.length : 6).find((c) => !c.state && !c.guided && c.t - scene.now < beat * 0.35);
  if (!o) return;
  o.guided = true;
  flash(o.type);
  if (track.tutorial) say(cueText(o.type), beat * 0.9);
}

function stepPlay(dt) {
  const { scene, judge, track } = run;
  audio.sync();
  scene.now = audio.songTime();
  scene.beat = scene.now / scene.beatLen + 64;
  scene.stop -= dt;
  if (scene.stop <= 0) scene.catClock += dt;
  playDemo();
  guide();
  judge.tick(scene.now);
  handleEvents();
  if (judge.stats.over || scene.now > songLength(track) + run.beat) finish();
}

function frame(ts) {
  const dt = Math.min(0.05, Math.max(0, (ts - lastFrame) / 1000));
  lastFrame = ts;
  input.poll();
  if (mode === 'play') stepPlay(dt);
  else if (mode === 'title') stepAttract(attract, dt);
  renderer.draw(mode === 'title' || !run ? attract.scene : run.scene);
  requestAnimationFrame(frame);
}

function renderText() {
  showTexts(muted, swapped);
  showTracks(begin);
  feedback?.sync();
}

bind('btn-pause', () => pause());
bind('btn-resume', resume);
bind('btn-pause-retry', () => begin(trackIndex, true));
bind('btn-pause-menu', toMenu);
bind('btn-retry', () => begin(trackIndex, true));
bind('btn-next', () => begin(trackIndex + 1));
bind('btn-menu', toMenu);
bind('btn-lang', () => {
  setLang(LANGS[(LANGS.indexOf(getLang()) + 1) % LANGS.length]);
  store.set('lang', getLang());
  renderText();
});
bind('btn-mute', () => {
  muted = !muted;
  store.set('muted', muted ? '1' : '0');
  audio.setMuted(muted);
  renderText();
});
bind('btn-swap', () => {
  swapped = !swapped;
  store.set('swap', swapped ? '1' : '0');
  renderText();
});

audio.onLost(() => pause());
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
window.addEventListener('blur', () => pause());
window.addEventListener('pagehide', () => pause());
window.addEventListener('resize', () => renderer.resize());

setLang(store.get('lang', (navigator.language || 'es').slice(0, 2)));
feedback = mountFeedback({
  game: 'miau-pulso',
  version: APP_VERSION,
  onOpen: onFeedbackOpen,
  onClose: onFeedbackClose,
  getContext: () => ({ screen: mode, track: TRACKS[trackIndex].id, acc: run ? percent(run.judge.accuracy()) : null }),
});
renderText();
show('title');
watchUpdates();
if (new URLSearchParams(location.search).get('debug') === '1') {
  window.miau = { mode: () => mode, run: () => run, now: () => audio.songTime(), audio: () => audio.state(), health: audio.health };
}
requestAnimationFrame(frame);
