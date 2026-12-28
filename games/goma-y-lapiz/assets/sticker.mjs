import { makeCanvas } from './paper.mjs';

const RIM = '#FBF4E2';
const SHADOW = '#1C1A28';
const RING = Array.from({ length: 8 }, (_, i) => [Math.cos((i / 8) * Math.PI * 2), Math.sin((i / 8) * Math.PI * 2)]);
const buffers = new Map();

function getBuffer(name, size) {
  if (!buffers.has(name)) buffers.set(name, { size, art: makeCanvas(size, size), tint: makeCanvas(size, size) });
  return buffers.get(name);
}

function tintBuffer(buf, color) {
  const { ctx } = buf.tint;
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, buf.size, buf.size);
  ctx.globalCompositeOperation = 'source-over';
}

export function drawSticker(ctx, name, x, y, size, paint, opts = {}) {
  const { rim = 2.2, lift = 3 } = opts;
  const buf = getBuffer(name, size);
  const { art, tint } = buf;
  const half = size / 2;
  art.ctx.clearRect(0, 0, size, size);
  art.ctx.save();
  art.ctx.translate(half, half);
  paint(art.ctx);
  art.ctx.restore();
  tint.ctx.clearRect(0, 0, size, size);
  tint.ctx.drawImage(art.canvas, 0, 0, size, size);

  const left = x - half;
  const top = y - half;
  tintBuffer(buf, SHADOW);
  ctx.save();
  ctx.globalAlpha *= 0.3;
  ctx.drawImage(tint.canvas, left + lift, top + lift + 1.5, size, size);
  ctx.restore();
  tintBuffer(buf, RIM);
  for (const [dx, dy] of RING) ctx.drawImage(tint.canvas, left + dx * rim, top + dy * rim, size, size);
  ctx.drawImage(art.canvas, left, top, size, size);
}
