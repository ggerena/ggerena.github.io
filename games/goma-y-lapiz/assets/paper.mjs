import { LOGICAL_H, LOGICAL_W, createRng } from './rules.mjs';

const SCALE = 2;
const SHADOW = 'rgba(28,26,40,0.42)';

export function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * SCALE);
  canvas.height = Math.round(h * SCALE);
  const ctx = canvas.getContext('2d');
  ctx.scale(SCALE, SCALE);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  return { canvas, ctx };
}

export function castShadow(ctx, dx, dy, blur, color = SHADOW) {
  ctx.shadowColor = color;
  ctx.shadowOffsetX = dx * SCALE;
  ctx.shadowOffsetY = dy * SCALE;
  ctx.shadowBlur = blur * SCALE;
}

export function clearShadow(ctx) {
  ctx.shadowColor = 'transparent';
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  ctx.shadowBlur = 0;
}

function scatter(ctx, rng, count, size) {
  for (let i = 0; i < count; i += 1) {
    const s = size * (0.5 + rng());
    ctx.fillRect(rng() * LOGICAL_W, rng() * LOGICAL_H, s, s);
  }
}

export function risoGrain(ctx, theme, seed, count = 5200) {
  const rng = createRng(seed);
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = 0.34;
  ctx.fillStyle = theme.speck;
  scatter(ctx, rng, count, 0.9);
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = theme.glow;
  scatter(ctx, rng, count, 0.8);
  ctx.restore();
}

export function paperFibers(ctx, theme, seed, count = 90) {
  const rng = createRng(seed);
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.lineWidth = 0.6;
  for (let i = 0; i < count; i += 1) {
    const x = rng() * LOGICAL_W;
    const y = rng() * LOGICAL_H;
    const a = rng() * Math.PI * 2;
    const len = 6 + rng() * 14;
    ctx.globalAlpha = 0.18 + rng() * 0.25;
    ctx.strokeStyle = i % 2 ? theme.speck : theme.glow;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a + 0.6) * len * 0.6, y + Math.sin(a + 0.6) * len * 0.6, x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.restore();
}

function crease(ctx, theme, x0, y0, x1, y1) {
  const horizontal = Math.abs(x1 - x0) > Math.abs(y1 - y0);
  const dx = horizontal ? 0 : 1.2;
  const dy = horizontal ? 1.2 : 0;
  ctx.lineWidth = 5;
  ctx.globalAlpha = 0.1;
  ctx.strokeStyle = theme.speck;
  ctx.beginPath();
  ctx.moveTo(x0 + dx * 3, y0 + dy * 3);
  ctx.lineTo(x1 + dx * 3, y1 + dy * 3);
  ctx.stroke();
  ctx.lineWidth = 0.9;
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = theme.glow;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

export function foldMarks(ctx, theme) {
  ctx.save();
  crease(ctx, theme, 0, 238, LOGICAL_W, 233);
  crease(ctx, theme, 0, 414, LOGICAL_W, 419);
  crease(ctx, theme, 213, 0, 209, LOGICAL_H);
  ctx.restore();
}

export function tearTo(ctx, x0, y0, x1, y1, seed, amp = 2.2) {
  const rng = createRng(seed);
  const len = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(2, Math.round(len / 7));
  const nx = -(y1 - y0) / (len || 1);
  const ny = (x1 - x0) / (len || 1);
  for (let i = 1; i <= steps; i += 1) {
    const k = i / steps;
    const off = i === steps ? 0 : (rng() - 0.5) * 2 * amp;
    ctx.lineTo(x0 + (x1 - x0) * k + nx * off, y0 + (y1 - y0) * k + ny * off);
  }
}

export function halftone(ctx, box, color, radiusAt, step = 6) {
  ctx.fillStyle = color;
  ctx.beginPath();
  let odd = false;
  for (let y = box.y; y < box.y + box.h; y += step) {
    odd = !odd;
    for (let x = box.x + (odd ? step / 2 : 0); x < box.x + box.w; x += step) {
      const r = radiusAt(x, y);
      if (r <= 0.25) continue;
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }
  }
  ctx.fill();
}
