const PENTATONIC_HZ = [261.63, 0, 329.63, 0, 392.0, 329.63, 293.66, 0];
const BEAT_MS = (60 / 84) * 1000 * 0.5;

function initAudioGraph(s, AudioCtx) {
  try {
    if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback';
  } catch (_) {}
  s.ctx = new AudioCtx();
  s.masterGain = s.ctx.createGain();
  s.masterGain.gain.value = s.muted ? 0 : 0.7;
  s.masterGain.connect(s.ctx.destination);

  s.musicGain = s.ctx.createGain();
  s.musicGain.gain.value = 0.24;
  s.musicGain.connect(s.masterGain);

  const len = Math.floor(s.ctx.sampleRate * 0.6);
  s.noiseBuf = s.ctx.createBuffer(1, len, s.ctx.sampleRate);
  const data = s.noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
}

function playSilence(ctx) {
  try {
    const src = ctx.createBufferSource();
    src.buffer = ctx.createBuffer(1, 1, 22050);
    src.connect(ctx.destination);
    src.start(0);
  } catch (_) {}
}

function ensureContext(s) {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!s.ctx) initAudioGraph(s, AudioCtx);
  if (s.ctx.state !== 'running') {
    s.ctx.resume().catch(() => {});
    if (/iPad|iPhone|iPod/.test(navigator.userAgent)) playSilence(s.ctx);
  }
  return s.ctx;
}

function tone(s, freqStart, freqEnd, dur, type = 'triangle', gainVal = 0.2, delay = 0, dest = null) {
  const c = ensureContext(s);
  if (!c || s.muted) return;
  const now = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  if (freqEnd !== freqStart) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + dur);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(gainVal, now + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(g);
  g.connect(dest || s.masterGain);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

function noiseBurst(s, freqLow, freqHigh, dur, gainVal = 0.14, delay = 0) {
  const c = ensureContext(s);
  if (!c || s.muted || !s.noiseBuf) return;
  const now = c.currentTime + delay;
  const src = c.createBufferSource();
  src.buffer = s.noiseBuf;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  const mid = (freqLow + freqHigh) / 2;
  filter.frequency.setValueAtTime(mid, now);
  filter.Q.value = Math.max(0.6, mid / Math.max(100, freqHigh - freqLow));
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(gainVal, now + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(s.masterGain);
  src.start(now, Math.random() * Math.max(0, 0.6 - dur - 0.03));
  src.stop(now + dur + 0.03);
}

function rubGrains(s) {
  for (let i = 0; i < 7; i += 1) {
    const low = 900 + Math.random() * 1900;
    noiseBurst(s, low, low * 1.5, 0.014 + Math.random() * 0.016, 0.1 + Math.random() * 0.1, i * 0.012 + Math.random() * 0.006);
  }
}

function woodKnock(s, pitch = 1, gain = 0.2, delay = 0) {
  tone(s, 196 * pitch, 180 * pitch, 0.1, 'sine', gain, delay);
  tone(s, 523 * pitch, 505 * pitch, 0.055, 'triangle', gain * 0.55, delay);
  noiseBurst(s, 900 * pitch, 1700 * pitch, 0.022, gain * 0.6, delay);
}

function twang(s, delay = 0) {
  tone(s, 330, 147, 0.34, 'sawtooth', 0.07, delay);
  tone(s, 660, 294, 0.2, 'triangle', 0.13, delay);
  noiseBurst(s, 2600, 4800, 0.03, 0.14, delay);
}

function splash(s) {
  noiseBurst(s, 240, 1100, 0.38, 0.26);
  noiseBurst(s, 1600, 3600, 0.16, 0.1, 0.04);
  for (let i = 0; i < 4; i += 1) tone(s, 380 + i * 130, 900 + i * 170, 0.07, 'sine', 0.09, 0.14 + i * 0.075);
}

function playSequence(s, notes, dur, gainVal) {
  notes.forEach((f, idx) => tone(s, f, f, dur, 'triangle', gainVal, idx * 0.11));
}

const EVENT_HANDLERS = {
  erased(s) {
    const c = ensureContext(s);
    if (!c || s.muted || c.currentTime - s.lastEraseTime < 0.055) return;
    s.lastEraseTime = c.currentTime;
    rubGrains(s);
  },
  ropeCut(s) {
    twang(s);
  },
  bridgeErased(s) {
    woodKnock(s, 0.8 + Math.random() * 0.5, 0.18);
  },
  rockLanded(s) {
    tone(s, 110, 45, 0.22, 'sine', 0.34);
    noiseBurst(s, 90, 420, 0.2, 0.2);
  },
  pulleyStart(s) {
    for (let k = 0; k < 4; k += 1) woodKnock(s, 1.5 + k * 0.12, 0.08, k * 0.07);
  },
  pulleyOpened(s) {
    woodKnock(s, 0.7, 0.26);
  },
  step(s) {
    const c = ensureContext(s);
    if (!c || c.currentTime - s.lastStepTime <= 0.18) return;
    s.lastStepTime = c.currentTime;
    noiseBurst(s, 280, 900, 0.03, 0.04);
  },
  metalHit(s) {
    tone(s, 760, 740, 0.18, 'sine', 0.12, 0);
    tone(s, 1140, 1110, 0.15, 'sine', 0.08, 0);
    tone(s, 1520, 1480, 0.12, 'sine', 0.06, 0);
  },
  dogBark(s) {
    tone(s, 420, 180, 0.11, 'triangle', 0.22, 0);
    noiseBurst(s, 900, 2600, 0.07, 0.08, 0);
    tone(s, 440, 190, 0.11, 'triangle', 0.22, 0.14);
    noiseBurst(s, 900, 2600, 0.07, 0.08, 0.14);
  },
  pencilCaught(s) {
    for (let k = 0; k < 5; k += 1) noiseBurst(s, 1200, 3400, 0.11, 0.12, k * 0.15);
  },
  pencilWarn(s) {
    noiseBurst(s, 2400, 5200, 0.06, 0.07);
    noiseBurst(s, 2400, 5200, 0.06, 0.07, 0.1);
  },
  pencilDrew(s) {
    noiseBurst(s, 1800, 4200, 0.18, 0.12);
    woodKnock(s, 1.3, 0.16, 0.03);
  },
  pencilDodge(s) {
    tone(s, 300, 900, 0.14, 'sine', 0.12);
  },
  dogSummon(s) {
    tone(s, 420, 180, 0.11, 'triangle', 0.22, 0);
    noiseBurst(s, 900, 2600, 0.07, 0.08, 0);
  },
  pencilKO(s) {
    playSequence(s, [783.99, 659.25, 523.25, 392.0], 0.1, 0.16);
  },
  lockOpened(s) {
    tone(s, 760, 1520, 0.2, 'sine', 0.12, 0.3);
  },
  win(s) {
    playSequence(s, [523.25, 659.25, 783.99, 1046.5], 0.14, 0.2);
  },
  loss(s, ev) {
    if (ev.reason !== 'outOfEraser' && ev.reason !== 'timeout') splash(s);
    if (ev.reason === 'spike') {
      tone(s, 1100, 620, 0.08, 'square', 0.12, 0);
      tone(s, 860, 420, 0.08, 'square', 0.12, 0.08);
    }
    playSequence(s, [392.0, 329.63, 293.66, 261.63], 0.12, 0.18);
    noiseBurst(s, 1600, 3800, 0.16, 0.1, 0.1);
    noiseBurst(s, 1200, 3000, 0.16, 0.1, 0.27);
  },
};

function scheduleBeat(s) {
  if (!s.musicActive || !s.ctx || s.muted) return;
  if (s.barIndex % 2 === 1 && s.beatIndex > 3) {
    noiseBurst(s, 900, 1800, 0.025, 0.02);
  } else {
    const f = PENTATONIC_HZ[s.beatIndex];
    if (f > 0) tone(s, f, f, 0.24, 'triangle', 0.15, 0, s.musicGain);
    if (s.beatIndex % 2 === 0) noiseBurst(s, 1200, 2600, 0.022, 0.02);
  }
  s.beatIndex += 1;
  if (s.beatIndex >= PENTATONIC_HZ.length) {
    s.beatIndex = 0;
    s.barIndex += 1;
  }
}

export function createSound() {
  const s = {
    ctx: null,
    noiseBuf: null,
    muted: false,
    masterGain: null,
    musicGain: null,
    musicTimer: 0,
    beatIndex: 0,
    barIndex: 0,
    musicActive: false,
    lastEraseTime: 0,
    lastStepTime: 0,
    ducked: false,
  };

  return {
    unlock: () => ensureContext(s),
    isMuted: () => s.muted,
    setMuted(val) {
      s.muted = Boolean(val);
      if (s.masterGain && s.ctx) s.masterGain.gain.setTargetAtTime(s.muted ? 0 : 0.7, s.ctx.currentTime, 0.02);
    },
    handleEvents(events) {
      for (const ev of events) EVENT_HANDLERS[ev.type]?.(s, ev);
    },
    startMusic() {
      s.musicActive = true;
      ensureContext(s);
      if (!s.musicTimer) s.musicTimer = setInterval(() => scheduleBeat(s), BEAT_MS);
    },
    stopMusic() {
      s.musicActive = false;
      if (!s.musicTimer) return;
      clearInterval(s.musicTimer);
      s.musicTimer = 0;
    },
    setDucked(flag) {
      if (s.ducked === flag) return;
      s.ducked = flag;
      if (s.musicGain && s.ctx) s.musicGain.gain.setTargetAtTime(flag ? 0.144 : 0.24, s.ctx.currentTime, 0.08);
    },
  };
}
