import { buildScore, hitNotes, noteFor } from './score.mjs';
import { VOICES, createNoise, hz, meowTone, tone } from './synth.mjs';

const LOOKAHEAD = 0.12;
const BASE = [1, 0.35, 0.55, 0.48, 0.10];
const LEVELS = [1, 0.8, 0.9, 0.62, 0.5];
const HIT = {
  peak: { type: 'triangle', peak: 0.4, len: 0.2 },
  tunnel: { type: 'triangle', peak: 0.55, len: 0.26, cutoff: 650 },
  diamond: { type: 'triangle', peak: 0.2, len: 0.34 },
};

const layerLevel = (i, band) => (i <= band ? LEVELS[i] : BASE[i]);
const clockOffset = (ctx) => ctx.currentTime - performance.now() / 1000;

function createMaster(ctx, muted) {
  const master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.8;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  master.connect(comp).connect(ctx.destination);
  return master;
}

function createLayers(bus, band) {
  return LEVELS.map((_, i) => {
    const g = bus.context.createGain();
    g.gain.value = layerLevel(i, band);
    g.connect(bus);
    return g;
  });
}

function createRun(master, track, from, band) {
  const ctx = master.context;
  const bus = ctx.createGain();
  bus.connect(master);
  const layers = createLayers(bus, band);
  const score = buildScore(track);
  const first = score.findIndex((e) => e.t >= from - 0.001);
  return { score, i: first < 0 ? score.length : first, zero: ctx.currentTime + 0.15 - from, bus, layers, track };
}

function playDue(run, now, noise, health) {
  while (run.i < run.score.length && run.score[run.i].t + run.zero < now + LOOKAHEAD) {
    const e = run.score[run.i++];
    const at = e.t + run.zero;
    health.notes += 1;
    if (at < now) health.late += 1;
    if (at >= now - 0.02) VOICES[e.kind](run.layers[e.layer], Math.max(at, now), e, noise);
  }
}

function latency(ctx) {
  const l = ctx.outputLatency || ctx.baseLatency || 0;
  return Number.isFinite(l) ? Math.min(0.3, Math.max(0, l)) : 0;
}

function hitTones(master, track, o, perfect) {
  const now = master.context.currentTime;
  for (const note of hitNotes(track, o)) tone(master, now, { ...HIT[o.type], from: hz(note) });
  if (perfect) tone(master, now, { from: hz(noteFor(track, o) + 12), peak: 0.16, len: 0.32 });
}

function failTones(master) {
  const now = master.context.currentTime;
  tone(master, now, { type: 'sawtooth', from: 196, to: 92, peak: 0.2, len: 0.28, cutoff: 1400 });
  tone(master, now, { type: 'sawtooth', from: 208, to: 87, peak: 0.2, len: 0.28, cutoff: 1400, detune: 35 });
}

export function createAudio() {
  let ctx = null;
  let master = null;
  let noise = null;
  let muted = false;
  let run = null;
  let offset = 0;
  let onLost = () => {};
  const health = { notes: 0, late: 0 };

  function setup() {
    if (ctx) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    ctx = new Ctx({ latencyHint: 'interactive' });
    master = createMaster(ctx, muted);
    noise = createNoise(ctx);
    ctx.addEventListener('statechange', () => { if (ctx.state !== 'running') onLost(); });
  }

  async function unlock() {
    setup();
    if (ctx.state !== 'running') {
      const wait = new Promise((r) => setTimeout(r, 500));
      await Promise.race([ctx.resume().catch(() => {}), wait]);
    }
    return ctx.state === 'running';
  }

  function sync() {
    if (!ctx) return;
    const raw = clockOffset(ctx);
    offset = Math.abs(raw - offset) > 0.06 ? raw : offset + (raw - offset) * 0.05;
  }

  function pump() {
    if (!run || ctx.state !== 'running') return;
    sync();
    playDue(run, ctx.currentTime, noise, health);
  }

  function setBand(band) {
    run?.layers.forEach((g, i) => g.gain.setTargetAtTime(layerLevel(i, band), ctx.currentTime, 0.02));
  }

  function start(track, from, band) {
    stop();
    run = createRun(master, track, from, band);
    offset = clockOffset(ctx);
    run.timer = setInterval(pump, 25);
    pump();
  }

  function stop() {
    if (!run) return;
    clearInterval(run.timer);
    run.bus.gain.setValueAtTime(0, ctx.currentTime);
    run.bus.disconnect();
    run = null;
  }

  function setMuted(value) {
    muted = value;
    master?.gain.setTargetAtTime(value ? 0 : 0.8, ctx.currentTime, 0.01);
  }

  const ifLive = (play) => { if (ctx?.state === 'running') play(); };

  return {
    unlock, start, stop, sync, setBand, setMuted,
    songTime: (ts = performance.now()) => (run ? ts / 1000 + offset - run.zero - latency(ctx) : 0),
    hit: (track, o, perfect) => ifLive(() => hitTones(master, track, o, perfect)),
    fail: () => ifLive(() => failTones(master)),
    stray: () => ifLive(() => tone(master, ctx.currentTime, { from: 130, to: 90, peak: 0.12, len: 0.06 })),
    meow: (step) => ifLive(() => meowTone(master, ctx.currentTime, step)),
    health,
    state: () => (ctx ? ctx.state : 'none'),
    onLost: (fn) => { onLost = fn; },
  };
}
