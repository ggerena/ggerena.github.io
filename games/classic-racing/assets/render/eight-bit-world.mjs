import { SCREEN_W as W, SCREEN_H as H, clamp01 } from '../transition.mjs';
import { tickMsForEra } from '../eras.mjs';

export const VIEW_HORIZON_Y = 104;
export const PLAYER_Y = 270;
export const VANISH_X = W / 2;

const DEPTH = H - VIEW_HORIZON_Y;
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

function roadHalf(y) {
  return 26 + (184 * (y - VIEW_HORIZON_Y)) / DEPTH;
}

function curbWidth(y) {
  return 2 + (10 * (y - VIEW_HORIZON_Y)) / DEPTH;
}

export function laneCenter(lane, half) {
  return VANISH_X + ((lane - 1) * half * 2) / 3;
}

export function tickFraction(state) {
  return clamp01(state.tickAcc / tickMsForEra(state.era, state.passed));
}

export function project(row, f) {
  const t = Math.min(1, (row + f) / 4);
  const p = 0.06 + 0.94 * t ** 1.8;
  const y = VIEW_HORIZON_Y + 166 * p;
  return { y, half: roadHalf(y), scale: 0.16 + 0.84 * p };
}

function quad(ctx, color, y0, y1, left0, right0, left1, right1) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(left0, y0);
  ctx.lineTo(right0, y0);
  ctx.lineTo(right1, y1);
  ctx.lineTo(left1, y1);
  ctx.closePath();
  ctx.fill();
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

function depthY(t) {
  return VIEW_HORIZON_Y + t ** 1.8 * DEPTH;
}

function bandLoop(phase, count, cb) {
  const base = Math.floor(phase);
  const frac = phase - base;
  for (let i = 0; i <= count; i++) {
    const t0 = Math.max(0, (i - 1 + frac) / count);
    const t1 = Math.min(1, (i + frac) / count);
    if (t1 > t0) cb(depthY(t0), depthY(t1), Math.abs(i - base) % 2 === 0);
  }
}

function drawCloud(ctx, x, y, w) {
  px(ctx, x + w * 0.3, y - 8, w * 0.35, 5, '#ffffff');
  px(ctx, x + w * 0.15, y - 4, w * 0.65, 5, '#ffffff');
  px(ctx, x, y, w, 7, '#ffffff');
  px(ctx, x + 6, y + 7, w - 12, 3, '#cfeaff');
}

function drawSky(ctx, state, shift) {
  px(ctx, 0, 0, W, VIEW_HORIZON_Y, '#6CC8FC');
  px(ctx, 0, VIEW_HORIZON_Y - 16, W, 16, '#9CDCFC');
  const span = W + 90;
  const drift = state.distance * 0.04;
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

function drawGrass(ctx, state) {
  px(ctx, 0, VIEW_HORIZON_Y, W, DEPTH, '#38B838');
  bandLoop(state.distance * 0.04, 8, (y0, y1, even) => {
    if (even) px(ctx, 0, y0, W, y1 - y0 + 1, '#58D038');
  });
}

function drawCurbs(ctx, state) {
  bandLoop(state.distance * 0.06, 14, (y0, y1, even) => {
    const color = even ? '#E03028' : '#f4f4f4';
    for (const side of [-1, 1]) {
      const in0 = VANISH_X + side * roadHalf(y0);
      const in1 = VANISH_X + side * roadHalf(y1);
      quad(ctx, color, y0, y1, in0, in0 + side * curbWidth(y0), in1, in1 + side * curbWidth(y1));
    }
  });
}

function drawDashes(ctx, state) {
  bandLoop(state.distance * 0.05, 10, (y0, y1, even) => {
    if (!even) return;
    const w0 = 1 + (y0 - VIEW_HORIZON_Y) / 90;
    const w1 = 1 + (y1 - VIEW_HORIZON_Y) / 90;
    for (const side of [-1, 1]) {
      const x0 = VANISH_X + (side * roadHalf(y0)) / 3;
      const x1 = VANISH_X + (side * roadHalf(y1)) / 3;
      quad(ctx, '#f4f4f4', y0, y1, x0 - w0 / 2, x0 + w0 / 2, x1 - w1 / 2, x1 + w1 / 2);
    }
  });
}

function drawRoad(ctx, state) {
  const top = roadHalf(VIEW_HORIZON_Y);
  const bottom = roadHalf(H);
  quad(ctx, '#74747C', VIEW_HORIZON_Y, H, VANISH_X - top, VANISH_X + top, VANISH_X - bottom, VANISH_X + bottom);
  drawDashes(ctx, state);
  drawCurbs(ctx, state);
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

function drawSign(ctx, word, side, baseY) {
  const size = clamp01((baseY - VIEW_HORIZON_Y) / 166);
  const w = 10 + 62 * size;
  const h = 5 + 27 * size;
  const inner = VANISH_X + side * (roadHalf(baseY) + curbWidth(baseY) + 4);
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

function drawSigns(ctx, state) {
  const scroll = state.distance * 0.0045;
  const signs = SIGN_WORDS.map((word, k) => ({ word, side: k % 2 === 0 ? -1 : 1, t: (scroll + k / 4) % 1 }));
  signs.sort((a, b) => a.t - b.t);
  for (const s of signs) drawSign(ctx, s.word, s.side, depthY(s.t));
}

export function drawWorld(ctx, state, steer) {
  const shift = Math.round(-steer * 5);
  drawSky(ctx, state, shift);
  drawHorizon(ctx, shift);
  drawGrass(ctx, state);
  drawRoad(ctx, state);
  drawSigns(ctx, state);
}
