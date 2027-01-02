export const hz = (m) => 440 * 2 ** ((m - 69) / 12);

export function createNoise(ctx) {
  const noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return noise;
}

function envelope(out, t, peak, len) {
  const g = out.context.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  g.connect(out);
  return g;
}

export function tone(out, t, { type = 'sine', from, to = from, peak = 0.2, len = 0.2, glide = len, cutoff = 0, detune = 0 }) {
  const osc = out.context.createOscillator();
  osc.type = type;
  osc.detune.value = detune;
  osc.frequency.setValueAtTime(from, t);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, t + glide);
  const g = envelope(out, t, peak, len);
  if (cutoff) {
    const f = out.context.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = cutoff;
    osc.connect(f).connect(g);
  } else osc.connect(g);
  osc.start(t);
  osc.stop(t + len + 0.02);
}

function hiss(out, t, noise, { type, freq, peak, len }) {
  const src = out.context.createBufferSource();
  src.buffer = noise;
  const f = out.context.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  src.connect(f).connect(envelope(out, t, peak, len));
  src.start(t, Math.random() * 0.2, len + 0.02);
}

export function meowTone(out, t, step) {
  const base = 330 * 2 ** ((step * 2) / 12);
  const osc = out.context.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(base, t);
  osc.frequency.linearRampToValueAtTime(base * 1.75, t + 0.16);
  osc.frequency.linearRampToValueAtTime(base * 1.5, t + 0.42);
  const f = out.context.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 3;
  f.frequency.setValueAtTime(600, t);
  f.frequency.linearRampToValueAtTime(1900, t + 0.18);
  f.frequency.linearRampToValueAtTime(800, t + 0.42);
  osc.connect(f).connect(envelope(out, t, 0.55, 0.46));
  osc.start(t);
  osc.stop(t + 0.5);
}

export const VOICES = {
  kick: (out, t) => tone(out, t, { from: 150, to: 44, glide: 0.09, peak: 0.75, len: 0.24 }),
  tick: (out, t, e) => tone(out, t, { type: 'triangle', from: hz(e.note), peak: 0.07, len: 0.04 }),
  snare: (out, t, e, noise) => {
    hiss(out, t, noise, { type: 'bandpass', freq: 1900, peak: 0.5, len: 0.16 });
    tone(out, t, { type: 'triangle', from: 210, to: 150, peak: 0.2, len: 0.09 });
  },
  clap: (out, t, e, noise) => {
    for (const [gap, len] of [[0, 0.03], [0.012, 0.03], [0.024, 0.13]]) {
      hiss(out, t + gap, noise, { type: 'bandpass', freq: 1300, peak: 0.3, len });
    }
  },
  hat: (out, t, e, noise) => hiss(out, t, noise, { type: 'highpass', freq: 7500, peak: 0.12, len: 0.045 }),
  bass: (out, t, e) => tone(out, t, { type: 'triangle', from: hz(e.note), peak: 0.42, len: e.len * 1.5 }),
  lead: (out, t, e) => {
    tone(out, t, { type: 'square', from: hz(e.note), peak: 0.13, len: e.len * 1.7, cutoff: 2400 });
    tone(out, t, { type: 'triangle', from: hz(e.note), peak: 0.14, len: e.len * 1.9, detune: 7 });
  },
  arp: (out, t, e) => {
    tone(out, t, { type: 'triangle', from: hz(e.note), peak: 0.12, len: e.len * 1.1 });
    tone(out, t, { from: hz(e.note + 12), peak: 0.05, len: e.len * 0.6 });
  },
  cueUp: (out, t, e) => tone(out, t, { type: 'triangle', from: hz(e.note - 7), to: hz(e.note), glide: 0.07, peak: 0.15, len: 0.13 }),
  cueDown: (out, t, e) => tone(out, t, { type: 'triangle', from: hz(e.note - 12), to: hz(e.note - 24), glide: 0.14, peak: 0.22, len: 0.19 }),
  cueTwin: (out, t, e) => {
    tone(out, t, { type: 'triangle', from: hz(e.note - 12), peak: 0.12, len: 0.08 });
    tone(out, t + e.len * 0.4, { type: 'triangle', from: hz(e.note), peak: 0.12, len: 0.12 });
  },
};
