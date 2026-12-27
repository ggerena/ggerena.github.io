import { songLength } from './rules.mjs';

const LOOKAHEAD = 0.12;
const LEVELS = [1, 0.8, 0.9, 0.62, 0.5];
const _ = null;

const SONGS = {
  patitas: {
    chords: [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]],
    bass: [0, _, _, 0, 7, _, 0, _],
    lead: [
      [76, _, 79, 76, 72, _, 74, _], [76, _, 72, _, 69, 72, 74, _],
      [77, _, 76, 72, 69, _, 72, _], [74, 76, 74, _, 71, _, 67, _],
    ],
    kick: [0, 4], snare: [4], hat: [2, 6],
  },
  bigotes: {
    chords: [[45, 48, 52], [41, 45, 48], [48, 52, 55], [43, 47, 50]],
    bass: [0, 0, _, 0, 12, _, 0, 7],
    lead: [
      [81, _, _, 79, 76, _, 72, 74], [77, _, 76, _, 72, _, 69, _],
      [79, _, 76, 79, 84, _, 79, _], [83, _, 79, _, 74, 76, 74, _],
    ],
    kick: [0, 2, 4, 6], snare: [2, 6], hat: [1, 3, 5, 7],
  },
  medianoche: {
    chords: [[50, 53, 57], [46, 50, 53], [43, 46, 50], [45, 49, 52]],
    bass: [0, _, 0, 0, _, 0, 7, 12],
    lead: [
      [74, _, 77, _, _, 81, _, 77], [82, _, 81, 77, _, 74, _, _],
      [79, _, 77, _, _, 74, _, 70], [73, _, 76, _, 79, _, 81, _],
    ],
    kick: [0, 3, 6], snare: [2, 6], hat: [0, 1, 2, 3, 4, 5, 6, 7],
  },
};

const hz = (m) => 440 * 2 ** ((m - 69) / 12);

function barEvents(song, bar, start, slot) {
  const chord = song.chords[bar % 4];
  const lead = song.lead[bar % 4];
  const out = [];
  const add = (i, layer, kind, note) => out.push({ t: start + i * slot, layer, kind, note, len: slot });
  for (let i = 0; i < 8; i++) {
    if (song.kick.includes(i)) add(i, 0, 'kick');
    if (i % 2 === 0) add(i, 0, 'tick', i === 0 ? 96 : 84);
    if (song.snare.includes(i)) add(i, 1, 'snare');
    if (song.hat.includes(i)) add(i, 1, 'hat');
    if (song.bass[i] !== _) add(i, 2, 'bass', chord[0] - 12 + song.bass[i]);
    if (lead[i] !== _) add(i, 3, 'lead', lead[i]);
    add(i, 4, 'arp', chord[[0, 1, 2, 1][i % 4]] + (i > 3 ? 36 : 24));
  }
  return out;
}

export function buildScore(track) {
  const slot = 30 / track.bpm;
  const events = [];
  for (let bar = -2; bar < track.bars.length; bar++) {
    events.push(...barEvents(SONGS[track.id], (bar + 4) % 4, bar * 8 * slot, slot));
  }
  events.push({ t: songLength(track), layer: 0, kind: 'kick', len: slot });
  return events.sort((a, b) => a.t - b.t);
}

export function noteFor(track, o) {
  const chord = SONGS[track.id].chords[o.bar % 4];
  return { peak: chord[2] + 24, tunnel: chord[0] + 24, diamond: chord[1] + 36 }[o.type];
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
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.8;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    master.connect(comp).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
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

  function envelope(out, t, peak, len) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    g.connect(out);
    return g;
  }

  function tone(out, t, { type = 'sine', from, to = from, peak = 0.2, len = 0.2, glide = len, cutoff = 0, detune = 0 }) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.detune.value = detune;
    osc.frequency.setValueAtTime(from, t);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, t + glide);
    const g = envelope(out, t, peak, len);
    if (cutoff) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = cutoff;
      osc.connect(f).connect(g);
    } else osc.connect(g);
    osc.start(t);
    osc.stop(t + len + 0.02);
  }

  function hiss(out, t, type, freq, peak, len) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    src.connect(f).connect(envelope(out, t, peak, len));
    src.start(t, Math.random() * 0.2, len + 0.02);
  }

  const VOICES = {
    kick: (out, t) => tone(out, t, { from: 150, to: 44, glide: 0.09, peak: 0.75, len: 0.24 }),
    tick: (out, t, e) => tone(out, t, { type: 'triangle', from: hz(e.note), peak: 0.07, len: 0.04 }),
    snare: (out, t) => {
      hiss(out, t, 'bandpass', 1900, 0.5, 0.16);
      tone(out, t, { type: 'triangle', from: 210, to: 150, peak: 0.2, len: 0.09 });
    },
    hat: (out, t) => hiss(out, t, 'highpass', 7500, 0.12, 0.045),
    bass: (out, t, e) => tone(out, t, { type: 'triangle', from: hz(e.note), peak: 0.42, len: e.len * 1.5 }),
    lead: (out, t, e) => tone(out, t, { type: 'square', from: hz(e.note), peak: 0.16, len: e.len * 1.7, cutoff: 2200 }),
    arp: (out, t, e) => tone(out, t, { type: 'triangle', from: hz(e.note), peak: 0.14, len: e.len * 0.9 }),
  };

  function sync() {
    if (!ctx) return;
    const raw = ctx.currentTime - performance.now() / 1000;
    offset = Math.abs(raw - offset) > 0.06 ? raw : offset + (raw - offset) * 0.05;
  }

  function pump() {
    if (!run || ctx.state !== 'running') return;
    sync();
    const now = ctx.currentTime;
    while (run.i < run.score.length && run.score[run.i].t + run.zero < now + LOOKAHEAD) {
      const e = run.score[run.i++];
      const at = e.t + run.zero;
      health.notes += 1;
      if (at < now) health.late += 1;
      if (at >= now - 0.02) VOICES[e.kind](run.layers[e.layer], Math.max(at, now), e);
    }
  }

  function setBand(band) {
    if (!run) return;
    run.layers.forEach((g, i) => g.gain.setTargetAtTime(i <= band ? LEVELS[i] : 0, ctx.currentTime, 0.02));
  }

  function start(track, from, band) {
    stop();
    const bus = ctx.createGain();
    bus.connect(master);
    const layers = LEVELS.map((level, i) => {
      const g = ctx.createGain();
      g.gain.value = i <= band ? level : 0;
      g.connect(bus);
      return g;
    });
    const score = buildScore(track);
    const first = score.findIndex((e) => e.t >= from - 0.001);
    run = { score, i: first < 0 ? score.length : first, zero: ctx.currentTime + 0.15 - from, bus, layers, track };
    offset = ctx.currentTime - performance.now() / 1000;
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

  function latency() {
    const l = ctx.outputLatency || ctx.baseLatency || 0;
    return Number.isFinite(l) ? Math.min(0.3, Math.max(0, l)) : 0;
  }

  function songTime(ts = performance.now()) {
    return run ? ts / 1000 + offset - run.zero - latency() : 0;
  }

  const live = () => ctx && ctx.state === 'running';

  function hit(track, o, perfect) {
    if (!live()) return;
    const f = hz(noteFor(track, o));
    const now = ctx.currentTime;
    tone(master, now, { type: 'triangle', from: f, peak: 0.4, len: 0.22 });
    if (perfect) tone(master, now, { from: f * 2, peak: 0.16, len: 0.3 });
    if (!run) return;
    const echo = o.t + 240 / track.bpm + run.zero;
    if (echo > now) tone(run.bus, echo, { type: 'triangle', from: f, peak: 0.13, len: 0.16 });
  }

  function fail() {
    if (!live()) return;
    const now = ctx.currentTime;
    tone(master, now, { type: 'sawtooth', from: 196, to: 92, peak: 0.2, len: 0.28, cutoff: 1400 });
    tone(master, now, { type: 'sawtooth', from: 208, to: 87, peak: 0.2, len: 0.28, cutoff: 1400, detune: 35 });
  }

  function stray() {
    if (live()) tone(master, ctx.currentTime, { from: 130, to: 90, peak: 0.12, len: 0.06 });
  }

  function meow(step) {
    if (!live()) return;
    const t = ctx.currentTime;
    const base = 330 * 2 ** ((step * 2) / 12);
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.linearRampToValueAtTime(base * 1.75, t + 0.16);
    osc.frequency.linearRampToValueAtTime(base * 1.5, t + 0.42);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 3;
    f.frequency.setValueAtTime(600, t);
    f.frequency.linearRampToValueAtTime(1900, t + 0.18);
    f.frequency.linearRampToValueAtTime(800, t + 0.42);
    osc.connect(f).connect(envelope(master, t, 0.55, 0.46));
    osc.start(t);
    osc.stop(t + 0.5);
  }

  function setMuted(value) {
    muted = value;
    if (master) master.gain.setTargetAtTime(value ? 0 : 0.8, ctx.currentTime, 0.01);
  }

  return {
    unlock, start, stop, sync, songTime, setBand, setMuted, hit, fail, stray, meow,
    health,
    state: () => (ctx ? ctx.state : 'none'),
    onLost: (fn) => { onLost = fn; },
  };
}
