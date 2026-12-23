// Synthesized audio for Classic Racing: piezoelectric beeps (LCD) and
// square-wave 8-bit music + engine hum (8-bit). No audio files.

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

const MELODY = [76, 79, 83, 84, 83, 79, 76, 74, 72, 76, 79, 81, 79, 76, 72, 0,
  74, 76, 79, 83, 84, 83, 79, 76, 74, 76, 79, 84, 83, 79, 76, 0];
const BASS = [52, 0, 52, 0, 55, 0, 52, 0, 48, 0, 48, 0, 50, 0, 50, 0,
  50, 0, 50, 0, 55, 0, 55, 0, 52, 0, 52, 0, 48, 0, 48, 0];
const STEP_S = 0.135;

function enginePace(speedKmh = 100) {
  return Math.max(0, Math.min(1.2, (speedKmh - 60) / 120));
}

export function createAudio() {
  let AC = null;
  let muted = false;
  let musicOn = false;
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

  function setHidden(flag) {
    const next = !!flag;
    if (next === hidden) return;
    hidden = next;
    if (hidden) {
      musicOn = false;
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
      src.start();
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
      musicOn = false;
      musicStep = 0;
      nextNote = 0;
      tone({ freq: 1046, dur: 0.07, vol: 0.08, delay: 0 });
      tone({ freq: 1318, dur: 0.07, vol: 0.08, delay: 0.08 });
      tone({ freq: 1568, dur: 0.11, vol: 0.08, delay: 0.16 });
    },
    gameover() {
      resume();
      musicOn = false;
      tone({ freq: 392, dur: 0.12, vol: 0.09, delay: 0 });
      tone({ freq: 330, dur: 0.12, vol: 0.09, delay: 0.15 });
      tone({ freq: 262, dur: 0.28, vol: 0.09, delay: 0.3 });
    },
    pause(on) {
      tone({ freq: on ? 520 : 780, dur: 0.045, vol: 0.06 });
    },
    coin() {
      tone({ freq: 1318, dur: 0.045, vol: 0.07, delay: 0 });
      tone({ freq: 1760, dur: 0.09, vol: 0.07, delay: 0.05 });
    },
    win() {
      resume();
      musicOn = false;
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

  function scheduleMusic() {
    if (!AC || muted || !musicOn || AC.state !== 'running') return;
    const now = AC.currentTime;
    if (nextNote < now || nextNote > now + 0.4) nextNote = now + 0.03;
    while (nextNote < now + 0.16) {
      const m = MELODY[musicStep % MELODY.length];
      if (m) tone({ freq: mtof(m), dur: 0.115, vol: 0.05, at: nextNote, type: 'square' });
      const b = BASS[musicStep % BASS.length];
      if (b) tone({ freq: mtof(b), dur: 0.12, vol: 0.042, at: nextNote, type: 'square' });
      nextNote += STEP_S;
      musicStep = (musicStep + 1) % MELODY.length;
    }
  }

  function screech() {
    if (!AC || AC.currentTime < nextSkid) return;
    nextSkid = AC.currentTime + 0.11;
    tone({ freq: 1750, endFreq: 1450, dur: 0.1, vol: 0.018, type: 'sawtooth' });
  }

  function update(dt, opts = {}) {
    void dt;
    if (hidden) return;
    const wantMusic = !!opts.music && !opts.paused;
    if (wantMusic !== musicOn) {
      musicOn = wantMusic;
      nextNote = 0;
      if (!musicOn) musicStep = 0;
    }
    if (AC && (wantMusic || opts.engine)) {
      ensureEngine();
      resume();
    }
    if (engineGain && engineOsc && engineOsc2 && AC) {
      const now = AC.currentTime;
      const on = !!opts.engine && !opts.paused && !muted && musicOn !== null;
      const targetGain = on ? 0.024 : 0.0001;
      try {
        engineGain.gain.setTargetAtTime(targetGain, now, 0.05);
        const pace = enginePace(opts.speedKmh);
        const base = 46 + pace * 56;
        engineOsc.frequency.setTargetAtTime(base, now, 0.08);
        engineOsc2.frequency.setTargetAtTime(base * 0.5, now, 0.08);
        engineFilter.frequency.setTargetAtTime(360 + pace * 240, now, 0.25);
      } catch (_) {}
    }
    if (opts.skid && !opts.paused) screech();
    if (wantMusic) scheduleMusic();
  }

  return { ensure, resume, setHidden, setMuted, isMuted, sfx, update };
}
