const BPM = 124;
const S16 = 60 / BPM / 4;
const CHORDS = [
  { root: 38, notes: [53, 57, 60, 64] },
  { root: 43, notes: [53, 59, 64, 69] },
  { root: 36, notes: [52, 55, 59, 62] },
  { root: 45, notes: [55, 60, 64, 71] },
];
const BASS = { 0: 0, 3: 12, 6: 0, 8: 7, 10: 12, 11: 10, 14: 0 };
const LEAD = [
  { 0: 81, 3: 79, 6: 77, 10: 74, 12: 77 },
  { 2: 79, 4: 81, 8: 84, 11: 81 },
  { 0: 79, 3: 77, 6: 74, 9: 72, 12: 74 },
  { 4: 77, 6: 79, 10: 81, 14: 84 },
];
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

export function createAudio() {
  let ctx = null, master, musicBus, sfxBus, tunnelLP, wet, noiseBuf, eng = null;
  let muted = false;
  try { muted = localStorage.getItem('shuto98Mute') === '1'; } catch (_) {}
  let musicOn = false, nextT = 0, step = 0, timer = 0;

  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const noise = () => { const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true; n.start(); return n; };
  const filt = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (to) b.connect(to); return b; };
  const env = (g, t, a, peak, d) => {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  };
  const oneShot = (src, t, dur) => { src.start(t); src.stop(t + dur + 0.05); };

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    ctx = new C();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12; comp.ratio.value = 4;
    comp.connect(ctx.destination);
    tunnelLP = filt('lowpass', 18000, 0.7, comp);
    master = gain(muted ? 0 : 0.9, tunnelLP);
    musicBus = gain(0.3, master);
    sfxBus = gain(0.85, master);
    const delay = ctx.createDelay(0.5);
    delay.delayTime.value = 0.09;
    const fb = gain(0.42);
    wet = gain(0);
    sfxBus.connect(wet); wet.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const lp = filt('lowpass', 800, 3);
    const out = gain(0, sfxBus);
    lp.connect(out);
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), o3 = ctx.createOscillator();
    o1.type = 'sawtooth'; o2.type = 'sawtooth'; o3.type = 'square';
    o1.connect(gain(0.5, lp)); o2.connect(gain(0.22, lp)); o3.connect(gain(0.2, lp));
    o1.start(); o2.start(); o3.start();
    const rumble = gain(0, lp);
    noise().connect(filt('bandpass', 260, 1.2, rumble));
    const sqG = gain(0, sfxBus);
    const n2 = noise();
    n2.connect(filt('bandpass', 1900, 6, sqG));
    n2.connect(filt('bandpass', 3100, 8, sqG));
    const wG = gain(0, sfxBus);
    noise().connect(filt('lowpass', 650, 0.7, wG));
    eng = { o1, o2, o3, lp, out, rumble, sqG, wG };
  }

  function update(s) {
    if (!ctx || !eng) return;
    const t = ctx.currentTime;
    const f = 26 + (s.rpm / 60) * 1.9;
    eng.o1.frequency.setTargetAtTime(f, t, 0.03);
    eng.o2.frequency.setTargetAtTime(f * 2.006, t, 0.03);
    eng.o3.frequency.setTargetAtTime(f * 0.5, t, 0.03);
    eng.lp.frequency.setTargetAtTime(260 + s.rpm * 0.2 * (0.55 + 0.45 * s.throttle), t, 0.05);
    eng.out.gain.setTargetAtTime(s.active ? (0.1 + 0.07 * s.throttle) * (1 + 0.3 * s.tunnel) : 0, t, 0.08);
    eng.rumble.gain.setTargetAtTime(s.active ? 0.25 * s.throttle : 0, t, 0.1);
    const sq = s.active && s.speed > 8 ? Math.min(0.6, Math.max(0, (Math.abs(s.slip) - 0.07) * 1.5)) * 0.32 : 0;
    eng.sqG.gain.setTargetAtTime(sq, t, 0.05);
    eng.wG.gain.setTargetAtTime(s.active ? Math.min(1, (s.speed / s.top) ** 2) * 0.13 : 0, t, 0.2);
    tunnelLP.frequency.setTargetAtTime(18000 - 15200 * s.tunnel, t, 0.15);
    wet.gain.setTargetAtTime(0.34 * s.tunnel, t, 0.15);
  }

  function kick(t) {
    const o = ctx.createOscillator(), g = gain(0, musicBus);
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.12);
    o.connect(g); env(g, t, 0.004, 0.95, 0.3); oneShot(o, t, 0.35);
  }
  function hat(t, v, d, hp = 7000) {
    const n = ctx.createBufferSource(); n.buffer = noiseBuf;
    const g = gain(0, musicBus);
    n.connect(filt('highpass', hp, 0.7, g)); env(g, t, 0.002, v, d); oneShot(n, t, d + 0.02);
  }
  function clap(t) {
    const n = ctx.createBufferSource(); n.buffer = noiseBuf;
    const g = gain(0, musicBus);
    n.connect(filt('bandpass', 1500, 0.9, g)); env(g, t, 0.003, 0.42, 0.17); oneShot(n, t, 0.2);
  }
  function bass(t, m) {
    const o = ctx.createOscillator(), s = ctx.createOscillator();
    o.type = 'sawtooth'; o.frequency.value = mtof(m); s.frequency.value = mtof(m);
    const f = filt('lowpass', 900, 5);
    f.frequency.setValueAtTime(950, t); f.frequency.exponentialRampToValueAtTime(220, t + 0.2);
    const g = gain(0, musicBus);
    o.connect(f); f.connect(g); s.connect(gain(0.6, g));
    env(g, t, 0.005, 0.34, 0.22); oneShot(o, t, 0.26); oneShot(s, t, 0.26);
  }
  function rhodes(t, m, dur, vol) {
    const c = ctx.createOscillator(), md = ctx.createOscillator();
    const fq = mtof(m);
    c.frequency.value = fq; md.frequency.value = fq;
    const mg = gain(0);
    mg.gain.setValueAtTime(fq * 1.4, t); mg.gain.exponentialRampToValueAtTime(fq * 0.08, t + 0.5);
    md.connect(mg); mg.connect(c.frequency);
    const g = gain(0, musicBus);
    c.connect(g); env(g, t, 0.006, vol, dur);
    oneShot(c, t, dur + 0.01); oneShot(md, t, dur + 0.01);
  }
  function bell(t, m) {
    const c = ctx.createOscillator(), md = ctx.createOscillator();
    const fq = mtof(m);
    c.frequency.value = fq; md.frequency.value = fq * 3.5;
    const mg = gain(0); mg.gain.setValueAtTime(fq * 2, t); mg.gain.exponentialRampToValueAtTime(fq * 0.05, t + 0.3);
    md.connect(mg); mg.connect(c.frequency);
    const g = gain(0, musicBus);
    c.connect(g); env(g, t, 0.004, 0.07, 0.55);
    oneShot(c, t, 0.6); oneShot(md, t, 0.6);
  }
  function pad(t, notes, dur) {
    const f = filt('lowpass', 900, 0.8);
    const g = gain(0, musicBus);
    f.connect(g);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.03, t + 0.7);
    g.gain.setValueAtTime(0.03, t + dur - 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    for (const m of notes) for (const det of [-7, 7]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det;
      o.connect(f); oneShot(o, t, dur);
    }
  }

  function playStep(st, t) {
    const bar = Math.floor(st / 16) % 8, s = st % 16;
    const ch = CHORDS[bar % 4];
    if (s % 4 === 0) kick(t);
    if (s === 4 || s === 12) clap(t);
    if (s % 4 === 2) hat(t, 0.14, 0.09);
    else if (s % 2 === 1) hat(t, 0.045, 0.03, 9000);
    if (BASS[s] !== undefined) bass(t, ch.root + BASS[s]);
    if (s === 0) ch.notes.forEach(m => rhodes(t, m, 0.9, 0.07));
    if (s === 6) ch.notes.forEach(m => rhodes(t, m, 0.25, 0.05));
    if (s === 10) ch.notes.forEach(m => rhodes(t, m, 0.5, 0.055));
    if (bar >= 4) { const n = LEAD[bar - 4][s]; if (n) bell(t, n); }
    if (s === 0 && bar % 2 === 0) pad(t, ch.notes, S16 * 30);
  }

  function sched() {
    if (!ctx || !musicOn) return;
    while (nextT < ctx.currentTime + 0.16) {
      playStep(step, nextT);
      nextT += S16 * (step % 2 ? 0.92 : 1.08);
      step++;
    }
  }

  function tone(f, dur, vol, type = 'square', delay = 0) {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = f;
    const g = gain(0, sfxBus); o.connect(g); env(g, t, 0.005, vol, dur); oneShot(o, t, dur);
  }

  return {
    init,
    get ready() { return !!ctx; },
    startMusic() {
      if (!ctx || musicOn) return;
      musicOn = true; step = 0; nextT = ctx.currentTime + 0.12;
      timer = setInterval(sched, 25);
    },
    stopMusic() { musicOn = false; clearInterval(timer); },
    update,
    beep(kind) {
      if (kind === 'count') tone(660, 0.16, 0.2);
      else if (kind === 'go') tone(1320, 0.5, 0.22);
      else if (kind === 'lap') { tone(988, 0.12, 0.15, 'triangle', 0); tone(1319, 0.3, 0.15, 'triangle', 0.12); }
      else if (kind === 'click') tone(1400, 0.04, 0.08, 'triangle');
      else if (kind === 'finish') [784, 988, 1175, 1568].forEach((f, k) => tone(f, 0.35, 0.14, 'triangle', k * 0.13));
    },
    hit(power) {
      if (!ctx) return;
      const t = ctx.currentTime;
      const v = Math.min(0.6, 0.08 + power * 0.03);
      const n = ctx.createBufferSource(); n.buffer = noiseBuf;
      const g = gain(0, sfxBus);
      n.connect(filt('lowpass', 900, 1, g)); env(g, t, 0.003, v, 0.2); oneShot(n, t, 0.25);
      const o = ctx.createOscillator(); o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
      const g2 = gain(0, sfxBus); o.connect(g2); env(g2, t, 0.003, v * 0.9, 0.18); oneShot(o, t, 0.2);
    },
    setMuted(m) {
      muted = m;
      try { localStorage.setItem('shuto98Mute', m ? '1' : '0'); } catch (_) {}
      if (ctx) master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.05);
    },
    get muted() { return muted; },
    suspend() { if (ctx && ctx.state === 'running') ctx.suspend(); },
    resume() { if (ctx && ctx.state === 'suspended') ctx.resume(); },
  };
}
