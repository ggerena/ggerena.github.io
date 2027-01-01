const midi = (note) => 440 * 2 ** ((note - 69) / 12);
const STEP_S = [0.23, 0.2, 0.17];
const MELODY = [
  69, 0, 71, 72, 76, 0, 72, 71, 69, 0, 64, 0, 65, 64, 0, 0,
  72, 0, 76, 77, 76, 0, 72, 0, 71, 72, 71, 69, 64, 0, 0, 0,
  76, 0, 77, 76, 72, 0, 71, 0, 72, 71, 69, 0, 65, 0, 64, 0,
  69, 71, 72, 0, 77, 76, 72, 71, 69, 0, 76, 0, 69, 0, 0, 0,
];
const BASS = [45, 52, 45, 53, 48, 52, 47, 45];
const BELL = [
  [98, 0.5, 3], [196.5, 0.22, 2.4], [262, 0.13, 1.8], [397, 0.09, 1.2], [531, 0.05, 0.8],
];

const COMBO = [76, 79, 81, 84];

function makeNoise(ctx) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function envelope(a, at, peak, length) {
  const gain = a.ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  gain.connect(a.master);
  return gain;
}

function tone(a, { type = 'sine', from, to = from, at, length, peak, bend = length }) {
  const osc = a.ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, at + bend);
  osc.connect(envelope(a, at, peak, length));
  osc.start(at);
  osc.stop(at + length + 0.02);
}

function noise(a, { at, length, peak, type = 'lowpass', frequency }) {
  const source = a.ctx.createBufferSource();
  const filter = a.ctx.createBiquadFilter();
  source.buffer = a.noise;
  filter.type = type;
  filter.frequency.value = frequency;
  source.connect(filter);
  filter.connect(envelope(a, at, peak, length));
  source.start(at);
  source.stop(at + length + 0.02);
}

function koto(a, note, at, peak) {
  const from = midi(note);
  tone(a, { type: 'triangle', from: from * 1.012, to: from, bend: 0.04, at, length: 0.7, peak });
  tone(a, { from: from * 2, at, length: 0.28, peak: peak * 0.35 });
}

function taiko(a, at, peak) {
  tone(a, { from: 130, to: 52, at, length: 0.16, peak });
  noise(a, { at, length: 0.05, peak: peak * 0.6, frequency: 700 });
}

const SOUNDS = {
  win(a, at) {
    noise(a, { at, length: 0.09, peak: 0.5, frequency: 1100 });
    tone(a, { from: 150, to: 55, at, length: 0.14, peak: 0.7 });
    [81, 84, 88].forEach((note, i) => koto(a, note, at + i * 0.045, 0.14));
  },
  lose(a, at) {
    tone(a, { type: 'triangle', from: 520, to: 300, at, length: 0.2, peak: 0.25 });
    [0.1, 0.2, 0.3, 0.4].forEach((delay, i) => {
      tone(a, { type: 'triangle', from: 400 - i * 35, to: 270 - i * 25, at: at + delay, length: 0.09, peak: 0.28 });
    });
  },
  combo(a, at, count) {
    noise(a, { at, length: 0.04, peak: 0.25, frequency: 1600 });
    koto(a, COMBO[Math.min(count, COMBO.length) - 1], at, 0.22);
  },
  slip(a, at) {
    tone(a, { type: 'triangle', from: 360, to: 180, at, length: 0.18, peak: 0.28 });
  },
  round(a, at) {
    tone(a, { from: 980, to: 820, at, length: 0.06, peak: 0.12 });
    tone(a, { from: 1300, to: 1100, at: at + 0.1, length: 0.08, peak: 0.12 });
  },
  speed(a, at) {
    let when = 0;
    for (let i = 0; i < 12; i += 1) {
      taiko(a, at + when, 0.3 + i * 0.03);
      when += 0.13 - i * 0.007;
    }
  },
  bell(a, at) {
    BELL.forEach(([from, peak, length]) => tone(a, { from, at, length, peak }));
    noise(a, { at, length: 0.07, peak: 0.25, frequency: 500 });
  },
};

function playStep(a, step, at) {
  const note = MELODY[step % MELODY.length];
  if (note) koto(a, note, at, 0.13);
  if (step % 8 === 0) koto(a, BASS[(step / 8) % BASS.length], at, 0.16);
}

function schedule(a) {
  while (a.nextAt < a.ctx.currentTime + 0.3) {
    playStep(a, a.step, a.nextAt);
    a.step += 1;
    a.nextAt += STEP_S[a.level - 1];
  }
}

function playSilence(ctx) {
  try {
    const source = ctx.createBufferSource();
    source.buffer = ctx.createBuffer(1, 1, 22050);
    source.connect(ctx.destination);
    source.start(0);
  } catch {}
}

function openContext(a) {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  try {
    if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback';
  } catch {}
  a.ctx = new Context();
  a.master = a.ctx.createGain();
  a.master.gain.value = a.muted ? 0 : 0.8;
  a.master.connect(a.ctx.destination);
  a.noise = makeNoise(a.ctx);
}

export function createAudio(muted) {
  const a = { ctx: null, muted, timer: 0, step: 0, nextAt: 0, level: 1 };

  function stopMusic() {
    clearInterval(a.timer);
    a.timer = 0;
  }

  return {
    unlock() {
      if (!a.ctx) openContext(a);
      if (!a.ctx || a.ctx.state === 'running') return;
      a.ctx.resume().catch(() => {});
      if (/iPad|iPhone|iPod/.test(navigator.userAgent)) playSilence(a.ctx);
    },
    suspend() {
      a.ctx?.suspend().catch(() => {});
    },
    setMuted(value) {
      a.muted = value;
      if (a.ctx) a.master.gain.value = value ? 0 : 0.8;
    },
    play(name, value) {
      if (a.ctx?.state === 'running') SOUNDS[name](a, a.ctx.currentTime, value);
    },
    setLevel(level) {
      a.level = level;
    },
    startMusic() {
      stopMusic();
      a.level = 1;
      if (!a.ctx) return;
      a.step = 0;
      a.nextAt = a.ctx.currentTime + 0.05;
      a.timer = setInterval(() => schedule(a), 100);
    },
    stopMusic,
  };
}
