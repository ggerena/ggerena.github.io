import { px } from './eight-bit-world.mjs';
import { projectPoint } from './road-projection.mjs';

export const GATE_Z = 90;
export const GATE_Z_REDUCED = 30;

export const GATE_SKINS = {
  pixel: { label: '16 BIT', post: ['#f4f4f4', '#e63946', '#ff8a90', '#8a2440'], band: ['#141a3a', '#202c60', '#ff3ea5', '#ffb0dc'] },
  metal: { label: '32 BIT', post: ['#c8d0dc', '#1838d0', '#6888ff', '#0c1c70'], band: ['#30343c', '#5c6470', '#e01820', '#ff8080'] },
};

export function gateRect(view, progress, reduced = false, projector = projectPoint) {
  const at = projector(view, (reduced ? GATE_Z_REDUCED : GATE_Z) * (1 - progress));
  const half = at.half * 1.32;
  const top = at.y - at.half * 0.75;
  return { x: at.x - half, y: top, w: half * 2, h: at.y - top, unit: at.half / 220 };
}

function drawPost(ctx, left, y, post, h, outer, [base, stripe, shine, dark]) {
  px(ctx, left - post * 0.3, y + h - post * 0.4, post * 1.6, post * 0.4, '#7c88a4');
  px(ctx, left, y, post, h, base);
  for (let k = 0; k < 10; k += 2) {
    px(ctx, left, y + (h * k) / 10, post, h / 10, stripe);
    px(ctx, left, y + (h * k) / 10, post * 0.25, h / 10, shine);
  }
  px(ctx, left + post * 0.72, y, post * 0.28, h, dark);
  for (let k = 0; k < 3; k++) px(ctx, left + (outer * post * (k + 2)) / 2, y + k * post * 0.35, post * 0.8, post * 0.4, k % 2 ? '#ffe14d' : '#39d7ff');
}

const CHECKS = 28;

function drawBanner(ctx, x, y, w, band, [ground, middle, top, shine]) {
  px(ctx, x, y - band, w, band, ground);
  px(ctx, x, y - band * 0.62, w, band * 0.3, middle);
  px(ctx, x, y - band, w, band * 0.14, top);
  px(ctx, x, y - band, w, band * 0.05, shine);
  px(ctx, x, y - band * 0.14, w, band * 0.14, '#39d7ff');
  px(ctx, x, y - band * 0.05, w, band * 0.05, '#1880b0');
  for (let i = 0; i < CHECKS; i++) {
    const edge = Math.min(i, CHECKS - 1 - i);
    if (edge > 6) continue;
    px(ctx, x + (w * i) / CHECKS, y - band * (i % 2 ? 0.5 : 0.8), w / CHECKS, band * 0.3, '#f4f4f4');
  }
  for (const at of [0.27, 0.71]) px(ctx, x + w * at, y - band * 0.8, w * 0.02, band * 0.6, '#ffe14d');
}

export function drawGate(ctx, gate, { label, post: postInks, band: bandInks }) {
  const { x, y, w, h, unit } = gate;
  const post = Math.max(2, 16 * unit);
  const band = Math.max(5, 44 * unit);
  drawPost(ctx, x - post, y - band, post, h + band, -1, postInks);
  drawPost(ctx, x + w, y - band, post, h + band, 1, postInks);
  drawBanner(ctx, x, y, w, band, bandInks);
  ctx.font = `900 ${Math.max(6, Math.round(band * 0.6))}px ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#a04000';
  ctx.fillText(label, x + w / 2 + band * 0.05, y - band * 0.45, w * 0.4);
  ctx.fillStyle = '#ffe14d';
  ctx.fillText(label, x + w / 2, y - band / 2, w * 0.4);
}
