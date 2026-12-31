// Synthesized audio for Classic Racing: piezoelectric beeps (LCD),
// square-wave 8-bit music, FM 16-bit music and 32-bit techno, all with engine hum. No audio files.
import { COAST_TUNE, RALLY_TUNE, RAVE_TUNE, TURBO_TUNE } from './music.mjs';
import { BREAK_TUNE, HOUSE_TUNE, SUNRISE_TUNE } from './club-tunes.mjs';
import { ANTIGRAV_TUNE, OVAL_TUNE, STREET_TUNE, SUMMIT_TUNE, TOUGE_TUNE } from './arcade-tunes.mjs';
import { createClubBand, clubSteps } from './club-band.mjs';
import { createFmBand, COAST_STEPS } from './fm-band.mjs';
import { createRaveBand, RAVE_STEPS } from './rave-band.mjs';

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

function enginePace(speedKmh = 100, [lo, hi] = [60, 204]) {
  return Math.max(0, Math.min(1.2, ((speedKmh - lo) / (hi - lo)) * 1.2));
}

// Every gear starts lower and climbs again: the pitch falls at each change.
const GEAR_DROP = 0.18;
function shifted(pace, gears, drop = GEAR_DROP) {
  if (!gears) return pace;
  const gear = gears.filter((from) => pace >= from).length - 1;
  const from = gears[gear];
  const to = gears[gear + 1] ?? 1;
  const low = gear ? Math.max(0, from - drop) : 0;
  return low + Math.min(1, (pace - from) / (to - from)) * (to - low);
}

const CLUB_TUNES = {
  oval: OVAL_TUNE,
  antigrav: ANTIGRAV_TUNE,
  'sixty-four-bit': BREAK_TUNE,
  'one-twenty-eight-bit': HOUSE_TUNE,
  touge: TOUGE_TUNE,
  street: STREET_TUNE,
  summit: SUMMIT_TUNE,
  'modern-hd': SUNRISE_TUNE,
};
const RESTS = { 'modern-hd': 0.3 };

const DIP = { share: 10 ** (-3 / 20), seconds: 0.2 };

const BANDS = {
  'sixteen-bit': createFmBand,
  'thirty-two-bit': createRaveBand,
  ...Object.fromEntries(Object.entries(CLUB_TUNES).map(([era, tune]) => [era, (AC) => createClubBand(AC, tune)])),
};

// How each engine sounds and what its tyres do when sliding.
const ENGINES = {
  crt: {
    types: ['square', 'square'], base: 40, range: 44, cutoff: 340, bright: 260, level: 0.026,
    speed: [90, 110], gears: [0, 0.62],
    pulse: { span: [90, 110], gaps: [0.26, 0.085], freqs: [180, 430], dur: 0.038, vol: 0.038 },
  },
  night: {
    types: ['sawtooth', 'square'], base: 38, range: 40, cutoff: 700, bright: 760, level: 0.028,
    speed: [60, 150], gears: [0, 0.52, 0.65, 0.78], gearDrop: 0.13, ratio: 2,
  },
  monaco: { types: ['sawtooth', 'square'], base: 58, range: 34, cutoff: 420, bright: 180, level: 0.022, speed: [60, 130] },
  rally: { types: ['square', 'triangle'], base: 62, range: 30, cutoff: 380, bright: 160, level: 0.014, speed: [60, 130] },
  turbo: { types: ['sawtooth', 'square'], base: 50, range: 62, cutoff: 400, bright: 300, level: 0.02, speed: [80, 215] },
  'eight-bit': { types: ['sawtooth', 'square'], base: 55, range: 90, cutoff: 700, bright: 700, level: 0.038, speed: [60, 190], gears: [0, 0.3, 0.62] },
  'sixteen-bit': { types: ['triangle', 'sawtooth'], base: 52, range: 62, cutoff: 420, bright: 260, level: 0.016, lift: 1.12, speed: [90, 295], skid: [1400, 0.02] },
  'thirty-two-bit': { types: ['sawtooth', 'sawtooth'], base: 58, range: 76, cutoff: 480, bright: 420, level: 0.013, lift: 1.15, speed: [120, 355], skid: [2100, 0.04] },
  oval: { types: ['sawtooth', 'square'], base: 44, range: 62, cutoff: 420, bright: 520, level: 0.014, lift: 1.14, speed: [120, 375], skid: [1500, 0.035] },
  antigrav: { types: ['triangle', 'sawtooth'], base: 96, range: 130, cutoff: 700, bright: 900, level: 0.011, lift: 1.25, speed: [120, 430], skid: [3200, 0.02] },
  'sixty-four-bit': { types: ['sawtooth', 'triangle'], base: 60, range: 80, cutoff: 520, bright: 480, level: 0.012, lift: 1.15, speed: [120, 365], skid: [1900, 0.035] },
  'one-twenty-eight-bit': { types: ['sawtooth', 'sawtooth'], base: 54, range: 92, cutoff: 560, bright: 640, level: 0.011, lift: 1.18, speed: [120, 375], skid: [2300, 0.03] },
  touge: { types: ['sawtooth', 'triangle'], base: 74, range: 124, cutoff: 760, bright: 980, level: 0.011, lift: 1.1, speed: [120, 375], skid: [2500, 0.03], gears: [0, 0.4, 0.62, 0.8], gearDrop: 0.22, ratio: 2 },
  street: { types: ['sawtooth', 'square'], base: 48, range: 96, cutoff: 460, bright: 760, level: 0.012, lift: 1.22, speed: [120, 380], skid: [2000, 0.035] },
  summit: { types: ['sawtooth', 'triangle'], base: 66, range: 108, cutoff: 640, bright: 820, level: 0.011, lift: 1.08, speed: [120, 385], skid: [1800, 0.025], gears: [0, 0.45, 0.7, 0.88] },
  'modern-hd': { types: ['sawtooth', 'triangle'], base: 50, range: 104, cutoff: 620, bright: 900, level: 0.01, lift: 1.2, speed: [120, 385], skid: [1700, 0.03] },
};

const CHIP_TUNES = { rally: RALLY_TUNE, turbo: TURBO_TUNE };

export function createAudio() {
  let AC = null;
  let muted = false;
  let track = null;
  const bands = {};
  let noiseBuffer = null;
  let engineTrack = null;
  const live = new Set();
  let nextNote = 0;
  let musicStep = 0;
  let restUntil = 0;
  let engineOsc = null;
  let engineOsc2 = null;
  let engineGain = null;
  let engineFilter = null;
  let hidden = false;
  let nextSkid = 0;
  let pulseClock = 0;

  let unlocked = false;

  function ensure() {
    if (AC) return AC;
    const Ctor = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!Ctor) return null;
    try {
      if (typeof navigator !== 'undefined' && navigator.audioSession && navigator.audioSession.type !== 'playback') {
        navigator.audioSession.type = 'playback';
      }
    } catch (_) {}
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
    if (!AC) return;
    if (AC.state === 'suspended' || AC.state === 'interrupted') {
      try { AC.resume(); } catch (_) {}
      if (!unlocked && typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent || '') && typeof AC.createBuffer === 'function' && typeof AC.createBufferSource === 'function') {
        try {
          const src = AC.createBufferSource();
          src.buffer = AC.createBuffer(1, 1, 22050);
          src.connect(AC.destination);
          release(src, []);
          src.start(0);
          unlocked = true;
        } catch (_) {}
      }
    }
  }

  function release(source, nodes) {
    live.add(source);
    source.onended = () => {
      live.delete(source);
      for (const node of [source, ...nodes]) node.disconnect();
    };
  }

  function stopBands(instant) {
    for (const band of Object.values(bands)) band.stop(instant);
  }

  function silence(instant) {
    for (const source of live) {
      try { source.stop(); } catch (_) {}
    }
    stopBands(instant);
  }

  function setHidden(flag) {
    const next = !!flag;
    if (next === hidden) return;
    hidden = next;
    if (hidden) {
      silence(true);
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
      if (AC && (AC.state === 'suspended' || AC.state === 'interrupted')) {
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
      noise(0.12, 0.08);
      tone({ freq: 240, dur: 0.08, vol: 0.11, delay: 0 });
      tone({ freq: 180, dur: 0.09, vol: 0.11, delay: 0.07 });
      tone({ freq: 130, dur: 0.11, vol: 0.11, delay: 0.14 });
    },
    scrape() {
      resume();
      noise(0.16, 0.09);
      tone({ freq: 150, endFreq: 70, dur: 0.14, vol: 0.1, type: 'triangle' });
    },
    tick(overtake) {
      if (overtake) {
        tone({ freq: 1568, dur: 0.035, vol: 0.055 });
        tone({ freq: 2093, dur: 0.05, vol: 0.055, delay: 0.04 });
      } else {
        tone({ freq: 988, dur: 0.025, vol: 0.035 });
      }
    },
    start() {
      resume();
      setTrack(null);
      tone({ freq: 1046, dur: 0.07, vol: 0.08, delay: 0 });
      tone({ freq: 1318, dur: 0.07, vol: 0.08, delay: 0.08 });
      tone({ freq: 1568, dur: 0.11, vol: 0.08, delay: 0.16 });
    },
    gameover() {
      resume();
      setTrack(null);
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
    apex() {
      [587, 740, 880, 1175].forEach((freq, i) => tone({ freq, dur: 0.16, vol: 0.05, delay: i * 0.055, type: 'triangle' }));
    },
    gutter(slot) {
      if (muted || hidden || !AC) return;
      if (slot > 1) {
        noiseHit('bandpass', 1600, 0.035, 0.07, AC.currentTime, AC.destination);
        return;
      }
      bands[track]?.dip?.(DIP.share, DIP.seconds);
      tone({ freq: 140, endFreq: 100, dur: 0.12, vol: 0.13, type: 'triangle' });
      noiseHit('bandpass', 1600, 0.07, 0.12, AC.currentTime, AC.destination);
    },
    rail() {
      resume();
      noise(0.48, 0.1);
      tone({ freq: 170, endFreq: 48, dur: 0.42, vol: 0.1, type: 'sawtooth' });
    },
    slip() {
      tone({ freq: 1500, endFreq: 420, dur: 0.38, vol: 0.05, type: 'triangle' });
    },
    drift(chain) {
      tone({ freq: 880 * 2 ** ((chain * 2) / 12), dur: 0.07, vol: 0.05, type: 'triangle' });
    },
    chime() {
      tone({ freq: 1318, dur: 0.045, vol: 0.07, delay: 0 });
      tone({ freq: 1760, dur: 0.09, vol: 0.07, delay: 0.05 });
    },
    win() {
      resume();
      setTrack(null);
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

  function chipStep(at) {
    const { melody, bass } = CHIP_TUNES[track];
    const m = melody[musicStep % melody.length];
    if (m) tone({ freq: mtof(m), dur: 0.115, vol: 0.035, at, type: 'square' });
    const b = bass[musicStep % bass.length];
    if (b) tone({ freq: mtof(b), dur: 0.12, vol: 0.029, at, type: 'square' });
  }

  function bandStep(at) {
    bands[track] ||= BANDS[track](AC);
    bands[track].play(musicStep, at);
  }

  const PLAYERS = {
    ...Object.fromEntries(Object.entries(CHIP_TUNES).map(([era, { step, melody }]) => [era, { step, play: chipStep, length: melody.length }])),
    'sixteen-bit': { step: COAST_TUNE.step, play: bandStep, length: COAST_STEPS },
    'thirty-two-bit': { step: RAVE_TUNE.step, play: bandStep, length: RAVE_STEPS },
    ...Object.fromEntries(Object.entries(CLUB_TUNES).map(([era, tune]) => [era, { step: tune.step, play: bandStep, length: clubSteps(tune), rest: RESTS[era] }])),
  };

  function scheduleMusic() {
    const player = PLAYERS[track];
    if (!AC || muted || !player || AC.state !== 'running') return;
    const now = AC.currentTime;
    if (now < restUntil) return;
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
    const { skid } = engineOf();
    if (skid) noiseHit('bandpass', skid[0], 0.12, skid[1], AC.currentTime, AC.destination);
    else tone({ freq: 1750, endFreq: 1450, dur: 0.1, vol: 0.018, type: 'sawtooth' });
  }

  function engineOf() {
    return ENGINES[engineTrack] || ENGINES['eight-bit'];
  }

  function engineVoice(opts) {
    const { speed, gears, gearDrop } = engineOf();
    const { types, base, range, cutoff, bright, level, lift = 1, ratio = 0.5 } = engineOf();
    const pace = shifted(enginePace(opts.speedKmh, speed), gears, gearDrop);
    return {
      types, base: (base + pace * range) * (opts.boost ? lift : 1),
      cutoff: cutoff + Math.min(1, pace) * bright, level, ratio,
    };
  }

  function updateEngine(opts) {
    if (!engineGain || !engineOsc || !engineOsc2 || !AC) return false;
    const now = AC.currentTime;
    const on = !!opts.engine && !opts.paused && !muted && now >= restUntil;
    const { types, base, cutoff, level, ratio } = engineVoice(opts);
    try {
      [engineOsc.type, engineOsc2.type] = types;
      engineGain.gain.setTargetAtTime(on ? level : 0.0001, now, 0.05);
      engineOsc.frequency.setTargetAtTime(base, now, 0.08);
      engineOsc2.frequency.setTargetAtTime(base * ratio, now, 0.08);
      engineFilter.frequency.setTargetAtTime(cutoff * (opts.tunnel ? 1.35 : 1), now, 0.25);
      engineFilter.Q.setTargetAtTime(opts.tunnel ? 10 : 1, now, 0.25);
    } catch (_) {}
    return on;
  }

  // CRT engine pulse: short square ticks whose cadence and pitch follow real speed.
  function updatePulse(dt, opts, on) {
    const { pulse } = engineOf();
    if (!pulse || !on) {
      pulseClock = 0;
      return;
    }
    const t = Math.min(1, enginePace(opts.speedKmh, pulse.span));
    const gap = pulse.gaps[0] + (pulse.gaps[1] - pulse.gaps[0]) * t;
    const freq = pulse.freqs[0] + (pulse.freqs[1] - pulse.freqs[0]) * t;
    pulseClock += dt || 0;
    if (pulseClock < gap) return;
    pulseClock -= gap;
    tone({ freq, dur: pulse.dur, vol: pulse.vol, type: 'square' });
  }

  function setTrack(next) {
    if (next === track) return;
    stopBands();
    const from = track;
    track = next;
    restUntil = from && AC ? AC.currentTime + (PLAYERS[next]?.rest || 0) : 0;
    musicStep = 0;
    nextNote = 0;
  }

  function update(dt, opts = {}) {
    if (hidden) return;
    setTrack((!opts.paused && opts.track) || null);
    engineTrack = opts.track || engineTrack;
    if (AC && (track || opts.engine)) {
      ensureEngine();
      resume();
    }
    const on = updateEngine(opts);
    updatePulse(dt, opts, on);
    if (opts.skid && !opts.paused) screech();
    scheduleMusic();
  }

  return { ensure, resume, setHidden, setMuted, isMuted, silence, sfx, update };
}
