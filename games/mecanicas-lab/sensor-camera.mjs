import { clamp } from './render25d.mjs';
import { openMedia, stopStream, errorText, makeApi, pct } from './sensor-util.mjs';

const W = 24;
const H = 18;
const VIDEO = { facingMode: 'user', width: 64, height: 48 };
const ZERO = { light: 1, raw: 0, motion: 0, cols: [0, 0, 0], ready: false };

const lumaAt = (d, i) => 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];

const scan = (p) => {
  const d = p.ctx.getImageData(0, 0, W, H).data;
  const cols = [0, 0, 0];
  let sum = 0;
  for (let i = 0; i < W * H; i++) {
    const l = lumaAt(d, i);
    sum += l;
    cols[Math.floor(((i % W) * 3) / W)] += Math.abs(l - p.prev[i]);
    p.prev[i] = l;
  }
  return { raw: sum / (W * H * 255), cols: cols.map((c) => clamp((c / ((W * H) / 3) / 255) * 7, 0, 1)) };
};

const measure = (p, out) => {
  p.ctx.drawImage(p.video, 0, 0, W, H);
  const { raw, cols } = scan(p);
  p.ref = Math.max(raw, p.ref * 0.998);
  const mirrored = cols.reverse();
  Object.assign(out, { raw, cols: mirrored, ready: true });
  out.light += (clamp(raw / Math.max(p.ref, 0.15), 0, 1) - out.light) * 0.5;
  out.motion = clamp((mirrored[0] + mirrored[1] + mirrored[2]) / 3, 0, 1);
};

const attach = async (p, stream) => {
  p.stream = stream;
  p.video = document.createElement('video');
  p.video.muted = true;
  p.video.playsInline = true;
  p.video.srcObject = stream;
  await p.video.play();
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  p.ctx = canvas.getContext('2d', { willReadFrequently: true });
  p.prev = new Float32Array(W * H);
  p.ref = 0;
};

export function createCamera() {
  const p = { gen: 0, t: 0, stream: null, video: null, ctx: null, prev: null, ref: 0, out: { ...ZERO, cols: [0, 0, 0] } };
  const api = makeApi('Activar cámara', 'Detener cámara', {});
  api.stop = () => {
    p.gen++;
    stopStream(p.stream);
    if (p.video) p.video.srcObject = null;
    Object.assign(p, { stream: null, video: null, ctx: null });
    Object.assign(p.out, ZERO, { cols: [0, 0, 0] });
    api.active = false;
  };
  api.start = async () => {
    const token = ++p.gen;
    api.error = '';
    try {
      await attach(p, await openMedia({ video: VIDEO }, () => token !== p.gen));
      api.active = token === p.gen;
      if (!api.active) api.stop();
    } catch (e) {
      const same = token === p.gen;
      api.stop();
      if (same) api.error = errorText(e);
    }
  };
  api.read = () => {
    const now = performance.now();
    if (api.active && p.ctx && p.video.readyState >= 2 && now - p.t > 60) {
      p.t = now;
      measure(p, p.out);
    }
    return p.out;
  };
  api.meter = () => {
    const m = api.read();
    return { v: m.light, text: `● Luz ${pct(m.light)} · Mov ${pct(m.motion)}` };
  };
  return api;
}
