import { SCREEN_W as W, clamp01 } from '../transition.mjs';
import {
  VIEW_HORIZON_Y, VANISH_X, STRIP_H, STRIPS, Z_TABLE, roadHalf, curbWidth, createView, projectPoint,
} from './road-projection.mjs';

const SIGN_GAP = 30;
const SIGN_WORDS = ['TURBO', '81', 'CLASSIC', 'GG'];
const GLYPHS = {
  1: '010110010010111',
  8: '111101111101111',
  A: '010101111101101',
  B: '110101110101110',
  C: '011100100100011',
  G: '011100101101011',
  I: '111010010010111',
  L: '100100100100111',
  O: '010101101101010',
  R: '110101110101101',
  S: '011100010001110',
  T: '111010010010010',
  U: '101101101101111',
};

export function px(ctx, x, y, w, h, color) {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
}

export function traceRoad(ctx, bottomY) {
  const y1 = Math.max(VIEW_HORIZON_Y, bottomY);
  const top = roadHalf(VIEW_HORIZON_Y) + curbWidth(VIEW_HORIZON_Y);
  const bottom = roadHalf(y1) + curbWidth(y1);
  ctx.moveTo(VANISH_X - top, VIEW_HORIZON_Y);
  ctx.lineTo(VANISH_X + top, VIEW_HORIZON_Y);
  ctx.lineTo(VANISH_X + bottom, y1);
  ctx.lineTo(VANISH_X - bottom, y1);
  ctx.closePath();
}

function drawCloud(ctx, x, y, w) {
  px(ctx, x + w * 0.3, y - 8, w * 0.35, 5, '#ffffff');
  px(ctx, x + w * 0.15, y - 4, w * 0.65, 5, '#ffffff');
  px(ctx, x, y, w, 7, '#ffffff');
  px(ctx, x + 6, y + 7, w - 12, 3, '#cfeaff');
}

function drawSky(ctx, scroll, shift) {
  px(ctx, 0, 0, W, VIEW_HORIZON_Y, '#6CC8FC');
  px(ctx, 0, VIEW_HORIZON_Y - 16, W, 16, '#9CDCFC');
  const span = W + 90;
  const drift = scroll * 0.2;
  for (let k = 0; k < 3; k++) {
    const x = ((((k * 165 + 420 - drift) % span) + span) % span) - 50;
    drawCloud(ctx, x + shift * 0.5, 62 + (k % 2) * 10, 34 + k * 8);
  }
}

function drawPeak(ctx, cx, topY, topHalf, slope, color) {
  for (let y = topY; y < VIEW_HORIZON_Y; y += 4) {
    const half = topHalf + (y - topY) * slope;
    px(ctx, cx - half, y, half * 2, 4, color);
  }
}

function drawHorizon(ctx, shift) {
  const range = [[20, 80], [95, 88], [265, 82], [340, 74], [425, 86]];
  for (const [cx, topY] of range) drawPeak(ctx, cx + shift, topY, 6, 1.8, '#3C64BC');
  const cx = 168 + shift;
  drawPeak(ctx, cx, 60, 10, 1.7, '#28489C');
  drawPeak(ctx, cx, 80, 44, 1.7, '#28489C');
  px(ctx, cx - 10, 60, 20, 5, '#f4f8fc');
  px(ctx, cx - 17, 65, 34, 5, '#f4f8fc');
  px(ctx, cx - 23, 70, 12, 6, '#f4f8fc');
  px(ctx, cx - 5, 70, 10, 10, '#f4f8fc');
  px(ctx, cx + 11, 70, 13, 5, '#f4f8fc');
}

function stripe(at, length) {
  return Math.floor(at / length) % 2 === 0;
}

function drawDashes(ctx, y, center, half) {
  const width = 1 + (y - VIEW_HORIZON_Y) / 90;
  for (const side of [-1, 1]) px(ctx, center + (side * half) / 3 - width / 2, y, width, STRIP_H, '#f4f4f4');
}

function drawStrip(ctx, view, i) {
  const y = VIEW_HORIZON_Y + i * STRIP_H;
  const at = view.scroll + Z_TABLE[i];
  const { x, half } = projectPoint(view, Z_TABLE[i]);
  const curb = curbWidth(y);
  px(ctx, 0, y, W, STRIP_H, stripe(at, 10) ? '#58D038' : '#38B838');
  px(ctx, x - half - curb, y, (half + curb) * 2, STRIP_H, stripe(at, 4) ? '#E03028' : '#f4f4f4');
  px(ctx, x - half, y, half * 2, STRIP_H, '#74747C');
  if (stripe(at, 6)) drawDashes(ctx, y, x, half);
}

function drawWord(ctx, word, cx, cy, cell) {
  let x = cx - ((word.length * 4 - 1) * cell) / 2;
  for (const ch of word) {
    const bits = GLYPHS[ch];
    for (let i = 0; i < 15; i++) {
      if (bits[i] === '1') px(ctx, x + (i % 3) * cell, cy - 2.5 * cell + Math.floor(i / 3) * cell, cell, cell, '#14182c');
    }
    x += 4 * cell;
  }
}

function drawSign(ctx, word, side, at) {
  const baseY = at.y;
  const size = clamp01((baseY - VIEW_HORIZON_Y) / 166);
  const w = 10 + 62 * size;
  const h = 5 + 27 * size;
  const inner = at.x + side * (at.half + curbWidth(baseY) + 4);
  const x = side < 0 ? inner - w : inner;
  const post = Math.max(1, 4 * size);
  const top = baseY - h * 1.7;
  px(ctx, x + w * 0.15, top + h, post, h * 0.7, '#30303c');
  px(ctx, x + w * 0.85 - post, top + h, post, h * 0.7, '#30303c');
  px(ctx, x, top, w, h, '#14182c');
  px(ctx, x + 1, top + 1, w - 2, h - 2, '#ffe14d');
  const cell = Math.floor(Math.min((w - 4) / (word.length * 4 - 1), (h - 4) / 5));
  if (cell >= 1) drawWord(ctx, word, x + w / 2, top + h / 2, cell);
}

function drawSigns(ctx, view) {
  const first = Math.floor(view.scroll / SIGN_GAP);
  for (let k = first + 4; k > first; k--) {
    const word = SIGN_WORDS[k % SIGN_WORDS.length];
    drawSign(ctx, word, k % 2 === 0 ? -1 : 1, projectPoint(view, k * SIGN_GAP - view.scroll));
  }
}

export function drawWorld(ctx, state) {
  const view = createView(state);
  const shift = Math.round(view.shift);
  drawSky(ctx, view.scroll, shift);
  drawHorizon(ctx, shift);
  for (let i = 0; i < STRIPS; i++) drawStrip(ctx, view, i);
  drawSigns(ctx, view);
  return view;
}
