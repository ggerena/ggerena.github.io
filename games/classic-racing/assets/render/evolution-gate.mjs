import { px } from './eight-bit-world.mjs';
import { projectPoint } from './road-projection.mjs';

export const GATE_Z = 90;
export const GATE_Z_REDUCED = 30;

export function gateRect(view, progress, reduced = false) {
  const at = projectPoint(view, (reduced ? GATE_Z_REDUCED : GATE_Z) * (1 - progress));
  const half = at.half * 1.32;
  const top = at.y - at.half * 0.75;
  return { x: at.x - half, y: top, w: half * 2, h: at.y - top, unit: at.half / 220 };
}

export function drawGate(ctx, gate, label) {
  const { x, y, w, h, unit } = gate;
  const post = Math.max(2, 16 * unit);
  const band = Math.max(5, 44 * unit);
  for (const left of [x - post, x + w]) {
    px(ctx, left, y - band, post, h + band, '#f4f4f4');
    for (let k = 0; k < 6; k += 2) px(ctx, left, y + (h * k) / 6, post, h / 6, '#e63946');
  }
  px(ctx, x, y - band, w, band, '#141a3a');
  px(ctx, x, y - band, w, band * 0.14, '#ff3ea5');
  px(ctx, x, y - band * 0.14, w, band * 0.14, '#39d7ff');
  for (let i = 0; i < 16; i++) if (i < 4 || i > 11) px(ctx, x + (w * i) / 16, y - band * (i % 2 ? 0.8 : 0.5), w / 16, band * 0.3, '#ffe14d');
  ctx.font = `900 ${Math.max(6, Math.round(band * 0.6))}px ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe14d';
  ctx.fillText(label, x + w / 2, y - band / 2, w * 0.5);
}
