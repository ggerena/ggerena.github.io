import { clamp } from './render25d.mjs';
import { openMedia, stopStream, errorText, makeApi, pct } from './sensor-util.mjs';

const FFT = 2048;
const WIN = 1024;
const PITCH_LO = 80;
const PITCH_HI = 520;
const AUDIO = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
const ZERO = { level: 0, blow: 0, pitch: 0, centroid: 0 };

const autocorr = (td, lag) => {
  let sum = 0;
  for (let i = 0; i < WIN; i++) sum += td[i] * td[i + lag];
  return sum;
};

const peakIndex = (r, floor) => {
  for (let i = 1; i < r.length - 1; i++) {
    if (r[i] >= floor && r[i] >= r[i - 1] && r[i] >= r[i + 1]) return i;
  }
  return -1;
};

const findPitch = (td, rate) => {
  const lo = Math.floor(rate / PITCH_HI);
  const r0 = autocorr(td, 0);
  if (r0 < 1e-4) return 0;
  const r = [];
  for (let lag = lo; lag <= Math.ceil(rate / PITCH_LO); lag++) r.push(autocorr(td, lag) / r0);
  const best = Math.max(...r);
  const k = best < 0.45 ? -1 : peakIndex(r, best * 0.9);
  return k < 0 ? 0 : rate / (lo + k);
};

const binRange = (rate, f0, f1, len) => [Math.floor(f0 / (rate / FFT)), Math.min(len - 1, Math.ceil(f1 / (rate / FFT)))];

const bandAverage = (fd, rate, f0, f1) => {
  const [a, b] = binRange(rate, f0, f1, fd.length);
  let sum = 0;
  for (let i = a; i <= b; i++) sum += fd[i];
  return sum / ((b - a + 1) * 255);
};

const centroid = (fd, rate) => {
  const [a, b] = binRange(rate, 100, 4000, fd.length);
  let num = 0;
  let den = 0;
  for (let i = a; i <= b; i++) {
    num += i * (rate / FFT) * fd[i];
    den += fd[i];
  }
  return den > 0 ? num / den : 0;
};

const rmsOf = (td) => {
  let sum = 0;
  for (let i = 0; i < WIN; i++) sum += td[i] * td[i];
  return Math.sqrt(sum / WIN);
};

const measure = (p) => {
  const { an, td, fd, out, ctx } = p;
  an.getFloatTimeDomainData(td);
  an.getByteFrequencyData(fd);
  const level = clamp(rmsOf(td) * 5, 0, 1);
  out.level += (level - out.level) * 0.5;
  if (p.tick++ % 3 === 0) p.pitch = out.level > 0.04 ? findPitch(td, ctx.sampleRate) : 0;
  const band = bandAverage(fd, ctx.sampleRate, 1000, 5000);
  out.blow += (clamp((band - 0.05) * 3.2, 0, 1) * (p.pitch > 0 ? 0.4 : 1) - out.blow) * 0.4;
  out.pitch = p.pitch;
  out.centroid = centroid(fd, ctx.sampleRate);
};

const wire = (p, stream) => {
  p.stream = stream;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  p.ctx = new Ctor();
  p.an = p.ctx.createAnalyser();
  p.an.fftSize = FFT;
  p.td = new Float32Array(FFT);
  p.fd = new Uint8Array(p.an.frequencyBinCount);
  p.ctx.createMediaStreamSource(stream).connect(p.an);
  p.ctx.resume().catch(() => {});
};

export function createMic() {
  const p = { gen: 0, tick: 0, t: 0, pitch: 0, ctx: null, stream: null, an: null, td: null, fd: null, out: { ...ZERO } };
  const api = makeApi('Activar micrófono', 'Detener micrófono', {});
  api.stop = () => {
    p.gen++;
    stopStream(p.stream);
    if (p.ctx) p.ctx.close().catch(() => {});
    Object.assign(p, { stream: null, ctx: null, an: null, pitch: 0 });
    Object.assign(p.out, ZERO);
    api.active = false;
  };
  api.start = async () => {
    const token = ++p.gen;
    api.error = '';
    try {
      wire(p, await openMedia({ audio: AUDIO }, () => token !== p.gen));
      api.active = true;
    } catch (e) {
      const same = token === p.gen;
      api.stop();
      if (same) api.error = errorText(e);
    }
  };
  api.read = () => {
    const now = performance.now();
    if (api.active && now - p.t > 12) {
      p.t = now;
      measure(p);
    }
    return p.out;
  };
  api.meter = () => {
    const m = api.read();
    const tone = m.pitch > 0 ? ` · ${Math.round(m.pitch)} Hz` : '';
    return { v: m.level, text: `Vol ${pct(m.level)} · Soplo ${pct(m.blow)}${tone}` };
  };
  return api;
}
