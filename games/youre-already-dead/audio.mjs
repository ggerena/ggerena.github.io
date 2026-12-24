const MASTER_LEVEL = 0.85;
const NOISE_SECONDS = 2;
const VICTORY_NOTES = [523.25, 659.25, 783.99, 1046.5];
const PULSE_NOTES = [659.25, 783.99, 880, 987.77];

function setParam(param, value, time, constant = false) {
  if (constant) {
    param.cancelScheduledValues(time);
    param.setTargetAtTime(value, time, 0.02);
  } else {
    param.value = value;
  }
}

export function createAudio() {
  let ctx = null;
  let master = null;
  let whisperGain = null;
  let noiseBuffer = null;
  let muted = false;
  let grabbing = false;

  function tone(freq, { type = 'sine', dur = 0.8, gain = 0.1, to = 0, delay = 0 } = {}) {
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, start + dur);
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(gain, start + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(env);
    env.connect(master);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  function addOsc(type, freq, gain, dest, detune = 0) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    osc.detune.value = detune;
    env.gain.value = gain;
    osc.connect(env);
    env.connect(dest);
    osc.start();
  }

  function addLfo(freq, depth, dest) {
    const lfo = ctx.createOscillator();
    const env = ctx.createGain();
    lfo.frequency.value = freq;
    env.gain.value = depth;
    lfo.connect(env);
    env.connect(dest);
    lfo.start();
  }

  function startDrone() {
    const bus = ctx.createGain();
    bus.gain.value = 0.5;
    bus.connect(master);
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 150;
    lowpass.Q.value = 0.8;
    lowpass.connect(bus);
    addOsc('sawtooth', 43.65, 0.05, lowpass);
    addOsc('sine', 55, 0.07, lowpass, 7);
    addOsc('triangle', 82.41, 0.022, lowpass, -5);
    addLfo(0.07, 32, lowpass.frequency);
    addLfo(0.11, 0.12, bus.gain);
  }

  function startWhisper() {
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 780;
    filter.Q.value = 0.9;
    whisperGain = ctx.createGain();
    whisperGain.gain.value = 0;
    source.connect(filter);
    filter.connect(whisperGain);
    whisperGain.connect(master);
    addLfo(0.9, 240, filter.frequency);
    source.start();
  }

  function buildNoise() {
    const length = Math.floor(ctx.sampleRate * NOISE_SECONDS);
    noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  }

  function init() {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    ctx = new AudioCtor();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : MASTER_LEVEL;
    master.connect(ctx.destination);
    buildNoise();
    startDrone();
    startWhisper();
  }

  function unlock() {
    if (!ctx) init();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function pulse(step = 0) {
    if (!ctx) return;
    const base = PULSE_NOTES[step % PULSE_NOTES.length];
    tone(base, { dur: 0.95, gain: 0.07 });
    tone(base * 1.5, { dur: 0.7, gain: 0.032, delay: 0.03 });
    tone(base * 2.756, { dur: 0.5, gain: 0.014, delay: 0.02 });
  }

  function noiseBurst(dur, gain) {
    if (!ctx) return;
    const start = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    const env = ctx.createGain();
    env.gain.setValueAtTime(gain, start);
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    source.connect(filter);
    filter.connect(env);
    env.connect(master);
    source.start(start);
    source.stop(start + dur + 0.05);
  }

  function setGrab(active) {
    if (!ctx || active === grabbing) return;
    grabbing = active;
    const now = ctx.currentTime;
    setParam(whisperGain.gain, active ? 0.2 : 0, now, true);
    if (!active) return;
    tone(98, { type: 'sawtooth', dur: 0.35, gain: 0.11, to: 55 });
    tone(61, { type: 'triangle', dur: 0.4, gain: 0.09, to: 40 });
  }

  function victory() {
    VICTORY_NOTES.forEach((freq, index) => {
      const delay = index * 0.14;
      tone(freq, { type: 'triangle', dur: 1.1, gain: 0.085, delay });
      tone(freq * 2, { dur: 0.7, gain: 0.03, delay });
    });
    tone(130.81, { dur: 2.2, gain: 0.075 });
    tone(196, { dur: 2.2, gain: 0.05, delay: 0.1 });
  }

  function death() {
    tone(220, { type: 'sawtooth', dur: 1.3, gain: 0.1, to: 55 });
    tone(110, { type: 'triangle', dur: 1.5, gain: 0.11, to: 36, delay: 0.08 });
    noiseBurst(1.1, 0.12);
  }

  function setMuted(value) {
    muted = Boolean(value);
    if (ctx) setParam(master.gain, muted ? 0 : MASTER_LEVEL, ctx.currentTime, true);
  }

  function suspend() {
    ctx?.suspend().catch(() => {});
  }

  function resume() {
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  return {
    unlock,
    pulse,
    setGrab,
    victory,
    death,
    setMuted,
    suspend,
    resume,
    isMuted: () => muted,
  };
}
