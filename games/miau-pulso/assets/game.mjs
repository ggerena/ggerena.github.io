import { APP_VERSION, TRACKS, buildChart, buildDemo, createJudge, songLength, MAX_FAILS } from './rules.mjs';
import { createAudio } from './audio.mjs';
import { createInput } from './input.mjs';
import { createRenderer } from './draw.mjs';
import { createTracker } from './telemetry.mjs';
import { mountFeedback } from './feedback.mjs';
import { LANGS, getLang, setLang, tr } from './i18n.mjs';

const $ = (id) => document.getElementById(id);
const SIGN = { peak: '△', tunnel: '∩', diamond: '◇' };
const SIDE_OF = { peak: ['L'], tunnel: ['R'], diamond: ['L', 'R'] };
const ACTION_OF = { L: 'peak', R: 'tunnel', C: 'diamond' };
const HITSTOP = 0.03;

const store = {
  get(key, fallback) { try { return localStorage.getItem(`miau-pulso:${key}`) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(`miau-pulso:${key}`, value); } catch {} },
};

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pads = { L: $('pad-l'), C: $('pad-c'), R: $('pad-r') };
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

audio.setMuted(muted);

function newScene(track) {
  return {
    now: 0, beat: 0, beatLen: 60 / track.bpm, catClock: 0, stop: 0, action: null, scribbleUntil: -99,
    band: 0, joinedAt: [], obstacles: [], label: null, showNext: false,
  };
}

function makeAttract() {
  const track = TRACKS[0];
  const types = ['peak', 'tunnel', 'diamond'];
  const scene = newScene(track);
  scene.band = 2;
  return { scene, types, count: 0, zero: performance.now() / 1000 };
}

let attract = makeAttract();

function vibrate(pattern) {
  try { navigator.vibrate?.(pattern); } catch {}
}

function say(text, length = 0.6) {
  run.scene.label = { text, at: run.scene.now, until: run.scene.now + length };
}

function act(type) {
  run.scene.action = { type, at: run.scene.catClock };
}

function flash(type) {
  for (const side of SIDE_OF[type]) {
    const el = pads[side];
    el.classList.remove('hint');
    void el.offsetWidth;
    el.classList.add('hint');
  }
}

function show(next) {
  mode = next;
  document.body.dataset.mode = next;
  for (const id of ['title', 'pause', 'result']) $(`screen-${id}`).hidden = id !== next;
  renderer.resize();
  if (next === 'play') document.activeElement?.blur();
  else menuButtons()[0]?.focus({ preventScroll: true });
}

function menuButtons() {
  const screen = document.querySelector('.screen:not([hidden])');
  return screen ? [...screen.querySelectorAll('button')].filter((b) => b.offsetParent) : [];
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
  tracker.track('game_start', { level: track.id, meta: { retry } });
  updateHud();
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

function toMenu() {
  audio.stop();
  run = null;
  attract = makeAttract();
  renderTracks();
  show('title');
}

function percent(value) {
  return Math.floor(value * 100 + 1e-6);
}

function finish() {
  const { judge, track, scene } = run;
  const { stats } = judge;
  const won = judge.won();
  scene.label = null;
  scene.showNext = false;
  const score = percent(judge.accuracy(true));
  audio.stop();
  if (won) {
    audio.meow(6);
    if (score > Number(store.get(`best:${track.id}`, 0))) store.set(`best:${track.id}`, score);
  }
  const title = won ? 'win' : stats.over ? 'over' : 'low';
  $('result-title').textContent = tr(title);
  const reason = won ? tr('rWin', { p: score }) : stats.over ? tr('rFails') : tr('rLow', { p: score });
  const worst = Object.entries(stats.missed).sort((a, b) => b[1] - a[1])[0];
  const lines = [reason, tr('streak', { n: stats.best })];
  if (worst[1]) lines.push(tr('worst', { s: `${SIGN[worst[0]]} ${tr(worst[0])}` }));
  if (stats.strays) lines.push(tr('strays', { n: stats.strays }));
  $('result-lines').replaceChildren(...lines.map((text) => {
    const p = document.createElement('p');
    p.textContent = text;
    return p;
  }));
  $('btn-next').hidden = !won || trackIndex === TRACKS.length - 1;
  tracker.track(won ? 'game_win' : 'game_over', {
    level: track.id,
    score,
    meta: { won, reason: title, best: stats.best, strays: stats.strays, at: Math.round(scene.now) },
  });
  show('result');
}

function updateHud() {
  const { judge } = run;
  $('hud-lives').textContent = '●'.repeat(MAX_FAILS - judge.stats.fails) + '○'.repeat(judge.stats.fails);
  $('hud-acc').textContent = `${percent(judge.accuracy())}%`;
  $('hud-streak').textContent = `×${judge.stats.streak}`;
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

function handleEvents() {
  const { judge, scene } = run;
  const events = judge.drain();
  for (const e of events) {
    if (e.kind === 'hit') onHit(e);
    else if (e.kind === 'fail') onFail(e);
    else {
      act(ACTION_OF[e.side]);
      audio.stray();
      say(tr('extra'), 0.4);
    }
  }
  if (!events.length) return;
  scene.band = judge.stats.band;
  audio.setBand(scene.band);
  updateHud();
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

function moveFocus(step) {
  const buttons = menuButtons();
  if (!buttons.length) return;
  const at = buttons.indexOf(document.activeElement);
  buttons[(at + step + buttons.length) % buttons.length].focus();
}

const START = {
  play: () => pause(),
  pause: () => resume(),
  result: () => begin(trackIndex, true),
  title: () => begin(trackIndex),
};

function onCommand(name) {
  if (feedback?.isOpen()) return;
  if (name === 'start') START[mode]();
  else if (mode === 'play') return;
  else if (name === 'ok') (menuButtons().includes(document.activeElement) ? document.activeElement : menuButtons()[0])?.click();
  else if (name === 'back' && mode !== 'title') toMenu();
  else if (name === 'prev') moveFocus(-1);
  else if (name === 'next') moveFocus(1);
}

const input = createInput({
  pads,
  onPress,
  onCommand,
  onPadLost: () => pause(tr('pad')),
  isPlaying: () => mode === 'play',
  isSwapped: () => swapped,
});

function playDemo() {
  const { scene, demo, track, beat } = run;
  for (const o of demo) {
    if (o.state || scene.now < o.t) continue;
    o.state = 'hit';
    o.hitAt = scene.now;
    act(o.type);
    flash(o.type);
    audio.hit(track, o, false);
    say(`${SIGN[o.type]} ${tr(o.type)}`, beat * 1.6);
  }
  if (!run.told && scene.now > -beat) {
    run.told = true;
    say(tr('you'), beat * 2);
  }
}

function guide() {
  const { scene, chart, retry, beat } = run;
  if (retry) return;
  const o = chart.slice(0, 6).find((c) => !c.state && !c.guided && c.t - scene.now < beat * 0.35);
  if (!o) return;
  o.guided = true;
  flash(o.type);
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

function stepAttract(dt) {
  const { scene, types } = attract;
  scene.now = performance.now() / 1000 - attract.zero;
  scene.beat = scene.now / scene.beatLen;
  scene.catClock += dt;
  while (scene.obstacles.length < 5) {
    const i = attract.count++;
    scene.obstacles.push({ t: (i + 1) * scene.beatLen * 2, type: types[i % 3], state: '', bar: 0 });
  }
  for (const o of scene.obstacles) {
    if (o.state || scene.now < o.t) continue;
    o.state = 'hit';
    o.hitAt = scene.now;
    scene.action = { type: o.type, at: scene.catClock };
  }
  scene.obstacles = scene.obstacles.filter((o) => scene.now - o.t < 3);
}

function frame(ts) {
  const dt = Math.min(0.05, Math.max(0, (ts - lastFrame) / 1000));
  lastFrame = ts;
  input.poll();
  if (mode === 'play') stepPlay(dt);
  else if (mode === 'title') stepAttract(dt);
  renderer.draw(mode === 'title' || !run ? attract.scene : run.scene);
  requestAnimationFrame(frame);
}

function renderTracks() {
  $('tracks').replaceChildren(...TRACKS.map((track, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'track';
    const best = store.get(`best:${track.id}`, '');
    const name = document.createElement('strong');
    name.textContent = tr(track.id);
    const info = document.createElement('span');
    info.textContent = best ? tr('best', { p: best }) : `${track.bpm} BPM`;
    b.append(name, info);
    b.addEventListener('click', () => begin(i));
    return b;
  }));
}

function renderText() {
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = tr(el.dataset.t);
  $('pad-l').setAttribute('aria-label', `△ ${tr('peak')}`);
  $('pad-c').setAttribute('aria-label', `◇ ${tr('diamond')}`);
  $('pad-r').setAttribute('aria-label', `∩ ${tr('tunnel')}`);
  $('btn-pause').setAttribute('aria-label', tr('pause'));
  $('btn-lang').textContent = getLang().toUpperCase();
  $('btn-lang').setAttribute('aria-label', tr('lang'));
  $('btn-mute').textContent = `${tr('mute')}: ${muted ? '✕' : '♪'}`;
  $('btn-mute').setAttribute('aria-pressed', String(muted));
  $('btn-swap').textContent = tr('swap', { b: swapped ? 'B' : 'A' });
  renderTracks();
  feedback?.sync();
}

function bind(id, fn) {
  $(id).addEventListener('click', fn);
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

function watchUpdates() {
  if (!('serviceWorker' in navigator)) return;
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) $('btn-update').hidden = false; });
  bind('btn-update', () => location.reload());
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

setLang(store.get('lang', (navigator.language || 'es').slice(0, 2)));
feedback = mountFeedback({
  game: 'miau-pulso',
  version: APP_VERSION,
  pos: 'top-left',
  onOpen: () => pause(),
  getContext: () => ({ screen: mode, track: TRACKS[trackIndex].id, acc: run ? percent(run.judge.accuracy()) : null }),
});
renderText();
show('title');
watchUpdates();
if (new URLSearchParams(location.search).get('debug') === '1') {
  window.miau = { mode: () => mode, run: () => run, now: () => audio.songTime(), audio: () => audio.state(), health: audio.health };
}
requestAnimationFrame(frame);
