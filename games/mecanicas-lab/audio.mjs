const SCALE = [0, 2, 4, 7, 9];
const MASTER_GAIN = 0.6;

export const noteFreq = (step) => {
  const octave = Math.floor(step / 5);
  const idx = ((step % 5) + 5) % 5;
  return 261.63 * 2 ** ((SCALE[idx] + 12 * octave) / 12);
};

const live = (a) => a.ac !== null && !a.muted;

const unlock = (a) => {
  if (!a.ac) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    a.ac = new Ctor();
    a.master = a.ac.createGain();
    a.master.gain.value = a.muted ? 0 : MASTER_GAIN;
    a.master.connect(a.ac.destination);
  }
  if (a.ac.state === 'suspended') a.ac.resume().catch(() => {});
};

const tone = (a, freq, dur = 0.12, o = {}) => {
  if (!live(a)) return;
  const { ac } = a;
  const t0 = ac.currentTime + (o.delay || 0);
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = o.type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(o.vol || 0.2, t0 + 0.008);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp);
  amp.connect(a.master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.03);
};

const note = (a, step, dur = 0.2, o = {}) => tone(a, noteFreq(step), dur, o);

const chord = (a, base, count = 3, vol = 0.12) => {
  for (let i = 0; i < count; i++) note(a, base + i * 2, 0.45, { vol, type: 'triangle', delay: i * 0.045 });
};

const bell = (a, step, vol = 0.16) => {
  const f = noteFreq(step);
  tone(a, f, 0.6, { vol });
  tone(a, f * 2.76, 0.3, { vol: vol * 0.35 });
  tone(a, f * 5.4, 0.15, { vol: vol * 0.2 });
};

const noiseBuffer = (ac, dur) => {
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  return buf;
};

const noise = (a, dur = 0.1, vol = 0.15, freq = 800) => {
  if (!live(a)) return;
  const { ac } = a;
  const src = ac.createBufferSource();
  const filt = ac.createBiquadFilter();
  const amp = ac.createGain();
  src.buffer = noiseBuffer(ac, dur);
  filt.type = 'bandpass';
  filt.frequency.value = freq;
  amp.gain.value = vol;
  src.connect(filt);
  filt.connect(amp);
  amp.connect(a.master);
  src.start();
};

const startVoice = (a, v) => {
  v.osc = a.ac.createOscillator();
  v.amp = a.ac.createGain();
  v.osc.type = 'triangle';
  v.amp.gain.value = 0;
  v.osc.connect(v.amp);
  v.amp.connect(a.master);
  v.osc.start();
};

const voiceStop = (a, v) => {
  if (v.amp) v.amp.gain.setTargetAtTime(0, a.ac.currentTime, 0.04);
};

const voiceSet = (a, v, freq, vol) => {
  if (a.muted) return voiceStop(a, v);
  if (!v.osc && a.ac) startVoice(a, v);
  if (!v.osc) return;
  v.osc.frequency.setTargetAtTime(freq, a.ac.currentTime, 0.05);
  v.amp.gain.setTargetAtTime(vol, a.ac.currentTime, 0.05);
};

const voice = (a) => {
  const v = { osc: null, amp: null };
  return { set: (freq, vol) => voiceSet(a, v, freq, vol), stop: () => voiceStop(a, v) };
};

const setMuted = (a, value) => {
  a.muted = value;
  if (a.master) a.master.gain.setTargetAtTime(value ? 0 : MASTER_GAIN, a.ac.currentTime, 0.02);
};

export function createAudio() {
  const a = { ac: null, master: null, muted: false };
  return {
    unlock: () => unlock(a),
    tone: (...args) => tone(a, ...args),
    note: (...args) => note(a, ...args),
    chord: (...args) => chord(a, ...args),
    bell: (...args) => bell(a, ...args),
    noise: (...args) => noise(a, ...args),
    voice: () => voice(a),
    setMuted: (value) => setMuted(a, value),
    isMuted: () => a.muted,
    pause: () => a.ac && a.ac.suspend().catch(() => {}),
    resume: () => a.ac && !a.muted && a.ac.resume().catch(() => {}),
  };
}
