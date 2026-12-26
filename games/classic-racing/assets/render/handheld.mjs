import { SCREEN_W as W, SCREEN_H as H } from '../transition.mjs';
import { px } from './eight-bit-world.mjs';
import { drawLcd } from './lcd.mjs';

export const FULL = { x: 0, y: 0, w: W, h: H };
export const GLASS = { x: 44, y: 20, w: W * 0.8, h: H * 0.8 };

function rounded(ctx, x, y, w, h, color) {
  px(ctx, x + 6, y, w - 12, h, color);
  px(ctx, x + 2, y + 2, w - 4, h - 4, color);
  px(ctx, x, y + 6, w, h - 12, color);
}

function drawShell(ctx) {
  px(ctx, 0, 0, W, H, '#2a2018');
  rounded(ctx, 4, 2, W - 8, H - 4, '#6c1822');
  rounded(ctx, 6, 4, W - 12, H - 10, '#a82c38');
  rounded(ctx, 14, 8, W - 28, H - 28, '#d8c890');
  rounded(ctx, GLASS.x - 8, GLASS.y - 7, GLASS.w + 16, GLASS.h + 14, '#30302c');
  for (const x of [22, W - 30]) for (let i = 0; i < 5; i++) px(ctx, x, 118 + i * 12, 8, 5, '#7c6c40');
  for (const x of [70, W - 110]) rounded(ctx, x, H - 25, 40, 13, '#301418');
}

export function drawHandheld(ctx, state, opts = {}) {
  ctx.save();
  drawShell(ctx);
  ctx.beginPath();
  ctx.rect(GLASS.x, GLASS.y, GLASS.w, GLASS.h);
  ctx.clip();
  ctx.translate(GLASS.x, GLASS.y);
  ctx.scale(GLASS.w / W, GLASS.h / H);
  drawLcd(ctx, state, opts);
  ctx.restore();
}

export function screenAt(t) {
  const mix = (from, to) => from + (to - from) * t;
  return { x: mix(FULL.x, GLASS.x), y: mix(FULL.y, GLASS.y), w: mix(FULL.w, GLASS.w), h: mix(FULL.h, GLASS.h) };
}
