// Synthesized audio for Classic Racing: piezoelectric beeps (LCD),
// square-wave 8-bit music and FM 16-bit music, both with engine hum. No audio files.
import { BIT_TUNE, COAST_TUNE, FM_VOICES } from './music.mjs';

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

function enginePace(speedKmh = 100) {
  return Math.max(0, Math.min(1.2, (speedKmh - 60) / 120));
}

export function createAudio() {
  let AC = null;
  let muted = false;
  let track = null;
  let bus = null;
  let noiseBuffer = null;
  let engineTrack = null;
  const live = new Set();
  let nextNote = 0;
  let musicStep = 0;
  let engineOsc = null;
  let engineOsc2 = null;
  let engineGain = null;
  let engineFilter = null;
  let hidden = false;
  let nextSkid = 0;

  function ensure() {
    if (AC) return AC;
    const Ctor = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!Ctor) return null;
    try {
      AC = new Ctor();
    } catch (_) {
      AC = null;
    }
    return AC;
  }

  function resume() {
    if (hidden) return;
    ensure();
    if (AC && AC.state === 'suspended') {
      try { AC.resume(); } catch (_) {}
    }
  }

  function release(source, nodes) {
    live.add(source);
    source.onended = () => {
      live.delete(source);
      for (const node of [source, ...nodes]) node.disconnect();
    };
  }

  function silence() {
    for (const source of live) {
      try { source.stop(); } catch (_) {}
    }
    if (bus) bus.gain.value = 0;
  }

  function setHidden(flag) {
    const next = !!flag;
    if (next === hidden) return;
    hidden = next;
    if (hidden) {
      silence();
      track = null;
      musicStep = 0;
      nextNote = 0;
      if (engineGain && AC) {
        try {
          const now = AC.currentTime;
          engineGain.gain.cancelScheduledValues(now);
          engineGain.gain.setTargetAtTime(0.0001, now, 0.02);
        } catch (_) {}
      }
      if (AC && AC.state === 'running') {
        try { AC.suspend(); } catch (_) {}
      }
    } else {
      musicStep = 0;
      nextNote = 0;
      if (AC && AC.state === 'suspended') {
        try { AC.resume(); } catch (_) {}
      }
    }
  }

  function setMuted(flag) {
    muted = !!flag;
    if (muted) silence();
  }

  function isMuted() {
    return muted;
  }

  function tone({ freq, dur = 0.08, vol = 0.08, delay = 0, at = 0, type = 'square', endFreq = null }) {
    if (muted || hidden || !AC) return;
    try {
      const t0 = at || AC.currentTime + delay;
      const osc = AC.createOscillator();
      const g = AC.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(AC.destination);
      release(osc, [g]);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch (_) {}
  }

  function noise(dur = 0.12, vol = 0.05) {
    if (muted || hidden || !AC) return;
    try {
      const len = Math.max(1, Math.floor(AC.sampleRate * dur));
      const buf = AC.createBuffer(1, len, AC.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = AC.createBufferSource();
      const g = AC.createGain();
      const f = AC.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 1600;
      g.gain.value = vol;
      src.buffer = buf;
      src.connect(f);
      f.connect(g);
      g.connect(AC.destination);
      release(src, [f, g]);
      src.start();
    } catch (_) {}
  }

  function envelope(vol, t0, dur) {
    const g = AC.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    return g;
  }

  function musicBus() {
    if (!bus) {
      bus = AC.createGain();
      const compressor = AC.createDynamicsCompressor();
      bus.connect(compressor);
      compressor.connect(AC.destination);
    }
    bus.gain.value = 0.8;
    return bus;
  }

  function fmTone(freq, { ratio, index, dur, vol }, t0, dest, endFreq = null) {
    if (muted || hidden || !AC) return;
    try {
      const carrier = AC.createOscillator();
      const mod = AC.createOscillator();
      const depth = AC.createGain();
      const g = envelope(vol, t0, dur);
      carrier.frequency.setValueAtTime(freq, t0);
      mod.frequency.setValueAtTime(freq * ratio, t0);
      if (endFreq) {
        carrier.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
        mod.frequency.exponentialRampToValueAtTime(endFreq * ratio, t0 + dur);
      }
      depth.gain.setValueAtTime(freq * index, t0);
      depth.gain.exponentialRampToValueAtTime(0.01, t0 + dur);
      mod.connect(depth);
      depth.connect(carrier.frequency);
      carrier.connect(g);
      g.connect(dest);
      release(carrier, [g]);
      release(mod, [depth]);
      for (const osc of [carrier, mod]) {
        osc.start(t0);
        osc.stop(t0 + dur + 0.02);
      }
    } catch (_) {}
  }

  function noiseHit(type, freq, dur, vol, t0, dest) {
    if (muted || hidden || !AC) return;
    try {
      if (!noiseBuffer) {
        noiseBuffer = AC.createBuffer(1, Math.floor(AC.sampleRate * 0.25), AC.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      const src = AC.createBufferSource();
      const f = AC.createBiquadFilter();
      const g = envelope(vol, t0, dur);
      src.buffer = noiseBuffer;
      f.type = type;
      f.frequency.value = freq;
      src.connect(f);
      f.connect(g);
      g.connect(dest);
      release(src, [f, g]);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    } catch (_) {}
  }

  const sfx = {
    move(dir) {
      resume();
      tone({ freq: dir < 0 ? 1320 : 1560, dur: 0.045, vol: 0.07 });
    },
    bump() {
      tone({ freq: 420, dur: 0.035, vol: 0.05 });
    },
    crash() {
      resume();
      noise(0.22, 0.08);
      tone({ freq: 240, dur: 0.13, vol: 0.11, delay: 0 });
      tone({ freq: 180, dur: 0.14, vol: 0.11, delay: 0.16 });
      tone({ freq: 130, dur: 0.22, vol: 0.11, delay: 0.34 });
    },
    start() {
      resume();
      track = null;
      musicStep = 0;
      nextNote = 0;
      tone({ freq: 1046, dur: 0.07, vol: 0.08, delay: 0 });
      tone({ freq: 1318, dur: 0.07, vol: 0.08, delay: 0.08 });
      tone({ freq: 1568, dur: 0.11, vol: 0.08, delay: 0.16 });
    },
    gameover() {
      resume();
      track = null;
      tone({ freq: 392, dur: 0.12, vol: 0.09, delay: 0 });
      tone({ freq: 330, dur: 0.12, vol: 0.09, delay: 0.15 });
      tone({ freq: 262, dur: 0.28, vol: 0.09, delay: 0.3 });
    },
    pause(on) {
      tone({ freq: on ? 520 : 780, dur: 0.045, vol: 0.06 });
    },
    boost() {
      if (!AC) return;
      const now = AC.currentTime;
      fmTone(440, { ratio: 2, index: 2, dur: 0.22, vol: 0.06 }, now, AC.destination, 1320);
      tone({ freq: 1760, dur: 0.09, vol: 0.05, delay: 0.2 });
    },
    coin() {
      tone({ freq: 1318, dur: 0.045, vol: 0.07, delay: 0 });
      tone({ freq: 1760, dur: 0.09, vol: 0.07, delay: 0.05 });
    },
    win() {
      resume();
      track = null;
      const notes = [523, 659, 784, 1046, 1318, 1568];
      notes.forEach((f, i) => tone({ freq: f, dur: i === notes.length - 1 ? 0.32 : 0.1, vol: 0.09, delay: i * 0.11 }));
    },
    evolveAnnounce() {
      resume();
      // Three ascending notes with the current era's beep voice
      tone({ freq: 659, dur: 0.09, vol: 0.08, delay: 0 });
      tone({ freq: 880, dur: 0.09, vol: 0.08, delay: 0.12 });
      tone({ freq: 1175, dur: 0.13, vol: 0.08, delay: 0.24 });
    },
    evolveIgnite() {
      resume();
      // Brief power-on sweep, no white noise burst
      tone({ freq: 220, endFreq: 990, dur: 0.22, vol: 0.07, delay: 0 });
      tone({ freq: 660, dur: 0.06, vol: 0.05, delay: 0.24 });
      tone({ freq: 990, dur: 0.06, vol: 0.05, delay: 0.3 });
    },
    evolveDone() {
      tone({ freq: 330, endFreq: 495, dur: 0.35, vol: 0.05, type: 'triangle' });
      const notes = [659, 784, 988, 1319];
      notes.forEach((f, i) => tone({ freq: f, dur: i === 3 ? 0.2 : 0.08, vol: 0.075, delay: i * 0.08 }));
    },
  };

  function ensureEngine() {
    if (engineOsc || !AC) return;
    try {
      engineOsc = AC.createOscillator();
      engineOsc2 = AC.createOscillator();
      engineFilter = AC.createBiquadFilter();
      engineGain = AC.createGain();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 68;
      engineOsc2.type = 'square';
      engineOsc2.frequency.value = 34;
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 420;
      engineGain.gain.value = 0.0001;
      engineOsc.connect(engineFilter);
      engineOsc2.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(AC.destination);
      engineOsc.start();
      engineOsc2.start();
    } catch (_) {
      engineOsc = null;
    }
  }

  function bitStep(at) {
    const { melody, bass } = BIT_TUNE;
    const m = melody[musicStep % melody.length];
    if (m) tone({ freq: mtof(m), dur: 0.115, vol: 0.05, at, type: 'square' });
    const b = bass[musicStep % bass.length];
    if (b) tone({ freq: mtof(b), dur: 0.12, vol: 0.042, at, type: 'square' });
  }

  function coastDrums(step, at, dest) {
    const { kick, snare, hat } = COAST_TUNE;
    if (kick.includes(step)) kickDrum(at, dest);
    if (snare.includes(step)) noiseHit('highpass', 1800, 0.09, 0.035, at, dest);
    if (hat.includes(step)) noiseHit('highpass', 7000, 0.03, 0.012, at, dest);
  }

  function kickDrum(t0, dest) {
    if (muted || hidden || !AC) return;
    try {
      const osc = AC.createOscillator();
      const g = envelope(0.09, t0, 0.11);
      osc.frequency.setValueAtTime(150, t0);
      osc.frequency.exponentialRampToValueAtTime(45, t0 + 0.11);
      osc.connect(g);
      g.connect(dest);
      release(osc, [g]);
      osc.start(t0);
      osc.stop(t0 + 0.13);
    } catch (_) {}
  }

  function coastStep(at) {
    const { roots, bass, chords, stabs, lead } = COAST_TUNE;
    const dest = musicBus();
    const pos = musicStep % lead.length;
    const step = pos % 16;
    const bar = Math.floor(pos / 16);
    if (bass[step] !== null) fmTone(mtof(roots[bar] + bass[step]), FM_VOICES.bass, at, dest);
    if (stabs.includes(step)) for (const note of chords[bar]) fmTone(mtof(note), FM_VOICES.chord, at, dest);
    if (musicStep < lead.length && lead[pos]) fmTone(mtof(lead[pos]), FM_VOICES.lead, at, dest);
    coastDrums(step, at, dest);
  }

  const PLAYERS = {
    'eight-bit': { step: BIT_TUNE.step, play: bitStep, length: BIT_TUNE.melody.length },
    'sixteen-bit': { step: COAST_TUNE.step, play: coastStep, length: COAST_TUNE.lead.length * 2 },
  };

  function scheduleMusic() {
    if (!AC || muted || !track || AC.state !== 'running') return;
    const player = PLAYERS[track];
    const now = AC.currentTime;
    if (nextNote < now || nextNote > now + 0.4) nextNote = now + 0.03;
    while (nextNote < now + 0.16) {
      player.play(nextNote);
      nextNote += player.step;
      musicStep = (musicStep + 1) % player.length;
    }
  }

  function screech() {
    if (!AC || AC.currentTime < nextSkid) return;
    nextSkid = AC.currentTime + 0.11;
    if (engineTrack === 'sixteen-bit') noiseHit('bandpass', 1400, 0.1, 0.02, AC.currentTime, AC.destination);
    else tone({ freq: 1750, endFreq: 1450, dur: 0.1, vol: 0.018, type: 'sawtooth' });
  }

  function engineVoice(opts) {
    const pace = enginePace(opts.speedKmh);
    if (engineTrack !== 'sixteen-bit') {
      return { types: ['sawtooth', 'square'], base: 46 + pace * 56, cutoff: 360 + pace * 240 };
    }
    const lift = opts.boost ? 1.12 : 1;
    return { types: ['triangle', 'sawtooth'], base: (52 + pace * 62) * lift, cutoff: 520 + Math.min(1, pace) * 380 };
  }

  function updateEngine(opts) {
    if (!engineGain || !engineOsc || !engineOsc2 || !AC) return;
    const now = AC.currentTime;
    const on = !!opts.engine && !opts.paused && !muted;
    const { types, base, cutoff } = engineVoice(opts);
    try {
      [engineOsc.type, engineOsc2.type] = types;
      engineGain.gain.setTargetAtTime(on ? 0.024 : 0.0001, now, 0.05);
      engineOsc.frequency.setTargetAtTime(base, now, 0.08);
      engineOsc2.frequency.setTargetAtTime(base * 0.5, now, 0.08);
      engineFilter.frequency.setTargetAtTime(cutoff, now, 0.25);
    } catch (_) {}
  }

  function setTrack(next) {
    if (next === track) return;
    track = next;
    musicStep = 0;
    nextNote = 0;
  }

  function update(dt, opts = {}) {
    void dt;
    if (hidden) return;
    setTrack((!opts.paused && opts.track) || null);
    engineTrack = opts.track || engineTrack;
    if (AC && (track || opts.engine)) {
      ensureEngine();
      resume();
    }
    updateEngine(opts);
    if (opts.skid && !opts.paused) screech();
    scheduleMusic();
  }

  return { ensure, resume, setHidden, setMuted, isMuted, sfx, update };
}
