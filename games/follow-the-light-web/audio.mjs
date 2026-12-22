const STORE_KEY = 'ftl-muted';

export function createAudio() {
  const a = { ctx: null, master: null, noise: null, whisper: null, drone: null, muted: readMuted(), presence: 0 };
  return {
    unlock: () => unlock(a),
    isMuted: () => a.muted,
    setMuted: m => setMuted(a, m),
    suspend: () => a.ctx?.suspend().catch(() => {}),
    resume: () => a.ctx?.resume().catch(() => {}),
    setPresence: p => setPresence(a, p),
    setWhisper: level => setWhisper(a, level),
    bell: vol => play(a, bell, vol),
    crackle: vol => play(a, crackle, vol),
    rumble: () => play(a, rumble, 1),
    grab: () => play(a, grab, 1),
    free: () => play(a, whoosh, 1),
    sink: () => play(a, sinkDown, 1),
    rise: () => play(a, rise, 1),
    chord: () => play(a, chord, 1),
    chime: freq => play(a, chime, freq),
    open: () => play(a, openBridge, 1),
    scream: () => play(a, scream, 1),
    heartbeat: vol => play(a, heartbeat, vol),
  };
}

function readMuted() {
  try {
    return localStorage.getItem(STORE_KEY) === '1';
  } catch {
    return false;
  }
}

function setMuted(a, muted) {
  a.muted = muted;
  try {
    localStorage.setItem(STORE_KEY, muted ? '1' : '0');
  } catch {}
  if (a.master) a.master.gain.setTargetAtTime(muted ? 0 : 0.9, a.ctx.currentTime, 0.05);
}

function unlock(a) {
  if (!a.ctx) init(a);
  if (a.ctx?.state === 'suspended') a.ctx.resume().catch(() => {});
}

function init(a) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  a.ctx = new Ctx();
  const comp = a.ctx.createDynamicsCompressor();
  comp.connect(a.ctx.destination);
  a.master = gainNode(a.ctx, a.muted ? 0 : 0.9, comp);
  a.noise = makeNoise(a.ctx);
  a.drone = startDrone(a.ctx, a.master);
  a.whisper = startWhisper(a.ctx, a.master, a.noise);
}

function play(a, fn, vol) {
  if (!a.ctx || a.ctx.state !== 'running') return;
  fn(a.ctx, a.master, a.noise, vol, a.presence);
}

function gainNode(ctx, value, dest) {
  const g = ctx.createGain();
  g.gain.value = value;
  if (dest) g.connect(dest);
  return g;
}

function osc(ctx, type, freq, dest) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  o.connect(dest);
  return o;
}

function filter(ctx, type, freq, q, dest) {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  f.connect(dest);
  return f;
}

function makeNoise(ctx) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function noiseSource(ctx, buf, dest, loop = false) {
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = loop;
  src.connect(dest);
  return src;
}

function envelope(param, t, peak, attack, release) {
  param.setValueAtTime(0.0001, t);
  param.exponentialRampToValueAtTime(peak, t + attack);
  param.exponentialRampToValueAtTime(0.0001, t + attack + release);
}

function startDrone(ctx, master) {
  const out = gainNode(ctx, 0.07, master);
  const lp = filter(ctx, 'lowpass', 170, 3, out);
  const oscs = [osc(ctx, 'sawtooth', 48.9, lp), osc(ctx, 'sawtooth', 49.6, lp), osc(ctx, 'sine', 97.5, lp)];
  const lfo = osc(ctx, 'sine', 0.07, gainNode(ctx, 55, lp.frequency));
  [...oscs, lfo].forEach(o => o.start());
  return { out, lp };
}

function startWhisper(ctx, master, noise) {
  const out = gainNode(ctx, 0, master);
  const bp = filter(ctx, 'bandpass', 1900, 1.2, out);
  const src = noiseSource(ctx, noise, bp, true);
  const lfo = osc(ctx, 'sine', 0.6, gainNode(ctx, 700, bp.frequency));
  src.start();
  lfo.start();
  return out;
}

function setPresence(a, p) {
  a.presence = p;
  if (!a.drone) return;
  a.drone.lp.frequency.setTargetAtTime(170 + p * 140, a.ctx.currentTime, 0.4);
}

function setWhisper(a, level) {
  if (!a.whisper) return;
  a.whisper.gain.setTargetAtTime(level * 0.05, a.ctx.currentTime, 0.25);
}

function bell(ctx, master, noise, vol, presence) {
  const t = ctx.currentTime;
  const level = vol * (0.07 + presence * 0.12);
  const partials = [[392, 1], [784.6, 0.45], [1082, 0.25], [1596, 0.12]];
  for (const [f, w] of partials) {
    const g = gainNode(ctx, 0, master);
    envelope(g.gain, t, Math.max(0.0002, level * w), 0.015, 2.4);
    const o = osc(ctx, 'sine', f, g);
    o.start(t);
    o.stop(t + 2.6);
  }
  const sub = gainNode(ctx, 0, master);
  envelope(sub.gain, t, Math.max(0.0002, level * 0.6), 0.08, 1.2);
  const so = osc(ctx, 'sine', 98, sub);
  so.start(t);
  so.stop(t + 1.4);
}

function crackle(ctx, master, noise, vol) {
  const t0 = ctx.currentTime;
  const hp = filter(ctx, 'highpass', 1800, 0.7, master);
  for (let i = 0; i < 7; i++) {
    const t = t0 + Math.random() * 0.35;
    const g = gainNode(ctx, 0, hp);
    envelope(g.gain, t, 0.12 * vol, 0.002, 0.03 + Math.random() * 0.04);
    const src = noiseSource(ctx, noise, g);
    src.start(t, Math.random() * 1.5, 0.1);
  }
}

function rumble(ctx, master, noise) {
  const t = ctx.currentTime;
  const g = gainNode(ctx, 0, master);
  envelope(g.gain, t, 0.35, 0.15, 0.9);
  const lp = filter(ctx, 'lowpass', 140, 2, g);
  const src = noiseSource(ctx, noise, lp);
  src.start(t, 0, 1.2);
  const g2 = gainNode(ctx, 0, master);
  envelope(g2.gain, t, 0.05, 0.1, 0.7);
  const bp = filter(ctx, 'bandpass', 500, 4, g2);
  bp.frequency.exponentialRampToValueAtTime(220, t + 0.8);
  noiseSource(ctx, noise, bp).start(t, 0.5, 0.9);
}

function grab(ctx, master, noise) {
  const t = ctx.currentTime;
  const g = gainNode(ctx, 0, master);
  envelope(g.gain, t, 0.5, 0.005, 0.5);
  const o = osc(ctx, 'sine', 90, g);
  o.frequency.exponentialRampToValueAtTime(36, t + 0.4);
  o.start(t);
  o.stop(t + 0.6);
  const g2 = gainNode(ctx, 0, master);
  envelope(g2.gain, t, 0.2, 0.003, 0.15);
  noiseSource(ctx, noise, filter(ctx, 'lowpass', 900, 1, g2)).start(t, 0, 0.2);
}

function whoosh(ctx, master, noise) {
  const t = ctx.currentTime;
  const g = gainNode(ctx, 0, master);
  envelope(g.gain, t, 0.16, 0.05, 0.5);
  const bp = filter(ctx, 'bandpass', 400, 2, g);
  bp.frequency.exponentialRampToValueAtTime(2400, t + 0.5);
  noiseSource(ctx, noise, bp).start(t, 0, 0.6);
}

function sinkDown(ctx, master) {
  const t = ctx.currentTime;
  const g = gainNode(ctx, 0, master);
  envelope(g.gain, t, 0.12, 0.05, 1.6);
  const lp = filter(ctx, 'lowpass', 900, 1, g);
  lp.frequency.exponentialRampToValueAtTime(120, t + 1.5);
  const o = osc(ctx, 'sawtooth', 220, lp);
  o.frequency.exponentialRampToValueAtTime(45, t + 1.6);
  o.start(t);
  o.stop(t + 1.8);
}

function rise(ctx, master, noise) {
  const t = ctx.currentTime;
  const g = gainNode(ctx, 0, master);
  envelope(g.gain, t, 0.09, 0.6, 1.4);
  const o = osc(ctx, 'sine', 196, g);
  o.frequency.exponentialRampToValueAtTime(587, t + 1.6);
  o.start(t);
  o.stop(t + 2.1);
  whoosh(ctx, master, noise);
}

function chord(ctx, master) {
  const t = ctx.currentTime;
  const notes = [130.81, 196, 261.63, 329.63, 392, 493.88, 587.33];
  notes.forEach((f, i) => {
    const g = gainNode(ctx, 0, master);
    envelope(g.gain, t + i * 0.09, 0.07, 0.9, 4.5);
    const o = osc(ctx, i % 2 ? 'triangle' : 'sine', f, g);
    o.detune.value = (i - 3) * 3;
    o.start(t + i * 0.09);
    o.stop(t + 6);
  });
}

function chime(ctx, master, noise, freq, delay = 0) {
  const t = ctx.currentTime + delay;
  [[freq, 0.08], [freq * 2.01, 0.03]].forEach(([f, peak]) => {
    const g = gainNode(ctx, 0, master);
    envelope(g.gain, t, peak, 0.01, 1.1);
    const o = osc(ctx, 'sine', f, g);
    o.start(t);
    o.stop(t + 1.3);
  });
}

function openBridge(ctx, master, noise) {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => chime(ctx, master, noise, f, i * 0.11));
}

function scream(ctx, master, noise) {
  const t = ctx.currentTime;
  const g = gainNode(ctx, 0, master);
  envelope(g.gain, t, 0.16, 0.04, 1.1);
  const bp = filter(ctx, 'bandpass', 900, 3, g);
  bp.frequency.exponentialRampToValueAtTime(260, t + 1.1);
  const o = osc(ctx, 'sawtooth', 620, bp);
  o.frequency.exponentialRampToValueAtTime(140, t + 1.1);
  o.start(t);
  o.stop(t + 1.3);
  noiseSource(ctx, noise, bp).start(t, 0, 1.2);
}

function heartbeat(ctx, master, noise, vol) {
  const t = ctx.currentTime;
  thump(ctx, master, t, 0.5 * vol, 64);
  thump(ctx, master, t + 0.19, 0.34 * vol, 56);
}

function thump(ctx, master, t, peak, freq) {
  const g = gainNode(ctx, 0, master);
  envelope(g.gain, t, Math.max(0.0002, peak), 0.012, 0.18);
  const o = osc(ctx, 'sine', freq, g);
  o.frequency.exponentialRampToValueAtTime(freq * 0.55, t + 0.16);
  o.start(t);
  o.stop(t + 0.26);
}
