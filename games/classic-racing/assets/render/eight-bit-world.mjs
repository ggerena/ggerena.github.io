import { SCREEN_W as W, SCREEN_H as H, HORIZON_Y, clamp01, roadHalfAtY } from '../transition.mjs';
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
  const y1 = Math.max(HORIZON_Y, bottomY);
  const top = roadHalfAtY(HORIZON_Y);
  const bottom = roadHalfAtY(y1);
  ctx.moveTo(VANISH_X - top, HORIZON_Y);
  ctx.lineTo(VANISH_X + top, HORIZON_Y);
  ctx.lineTo(VANISH_X + bottom, y1);
  ctx.lineTo(VANISH_X - bottom, y1);
  ctx.closePath();
}

const PANORAMA = 880;
const COL = 4;
const SKY = [[0, '#1E6EFF'], [68, '#2E72FF'], [91, '#4270FF'], [114, '#5270FF'], [137, '#6470FF']];
const CLOUD = [
  '..............aaa..aa.a.........',
  '.........aaaaaaaaaa.aaa.........',
  '......aaaaabbaaaaaaaaaaaa.......',
  '....aaaabbbbaaabaaaaaaaaaa.aaa..',
  '..aaaaabbbaaaabbaaaa.aaaaaaaaaaa',
  '.aaaabbaaaaabbb...aaaaaaa..aaa..',
  'aaaaaaaaaaaa........aaa.........',
];

// [centre, half width, height] in panorama pixels
const SIERRA = [[420, 330, 26], [800, 90, 22], [150, 60, 14]];
const HILLS = [[40, 110, 17], [150, 70, 13], [320, 90, 8], [470, 60, 12], [560, 80, 20], [640, 70, 22], [760, 90, 12], [860, 70, 16]];

function ridge(peaks, tooth) {
  return Array.from({ length: PANORAMA / COL }, (_, c) => {
    const x = c * COL;
    const top = Math.max(0, ...peaks.map(([at, half, h]) => h * Math.min(1, 2 * (1 - Math.abs(x - at) / half))));
    return top <= 0 ? 0 : Math.max(2, Math.round((top + tooth[c % tooth.length]) / 2) * 2);
  });
}

const LAYERS = [
  { color: '#2F5566', heights: ridge(SIERRA, [0, 2, 4, 6, 4, 2, 0, 0]) },
  { color: '#7A4524', heights: ridge(HILLS, [0, 2, 2, 4, 2, 0]) },
];

function wrap(x) {
  return ((x % PANORAMA) + PANORAMA) % PANORAMA;
}

function drawCloud(ctx, x, y) {
  CLOUD.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch !== '.') px(ctx, x + c * 2, y + r * 2, 2, 2, ch === 'a' ? '#ffffff' : '#d8dce8');
  }));
}

function drawSky(ctx, shift) {
  for (const [y, color] of SKY) px(ctx, 0, y, W, VIEW_HORIZON_Y - y, color);
  drawCloud(ctx, wrap(210 + shift * 0.5 + 80) - 80, 76);
  drawCloud(ctx, wrap(620 + shift * 0.5 + 80) - 80, 92);
}

function drawVolcano(ctx, shift) {
  const cx = wrap(96 + shift + 80) - 80;
  for (let r = 0; r < 16; r++) {
    const half = 6 + r * 3;
    const y = VIEW_HORIZON_Y - 32 + r * 2;
    px(ctx, cx - half, y, half * 2, 2, r < 9 ? '#ffffff' : '#4A6FB8');
    if (r > 1 && r < 9) px(ctx, cx + half * 0.3, y, half * 0.5, 2, '#d8dce8');
    if (r > 8 && r < 12) for (const k of [-0.6, -0.1, 0.4]) px(ctx, cx + half * k, y, 14 - r, 2, '#ffffff');
  }
}

function drawLayer(ctx, layer, shift) {
  const offset = wrap(-shift);
  const first = Math.floor(offset / COL);
  for (let k = 0; k <= W / COL; k++) {
    const h = layer.heights[(first + k) % layer.heights.length];
    px(ctx, k * COL - (offset % COL), VIEW_HORIZON_Y - h, COL, h, layer.color);
  }
}

function drawHorizon(ctx, shift) {
  drawVolcano(ctx, shift);
  for (const layer of LAYERS) drawLayer(ctx, layer, shift);
}

function onStripe(at, period, on) {
  return ((at % period) + period) % period < on;
}

// Joins one strip with the next one so slanted lines stay continuous in tight bends.
function drawSlanted(ctx, y, x, nextX, w, color) {
  px(ctx, Math.min(x, nextX) - w / 2, y, w + Math.min(40, Math.abs(nextX - x)), STRIP_H, color);
}

function drawStrip(ctx, view, i) {
  const y = VIEW_HORIZON_Y + i * STRIP_H;
  const at = view.scroll + Z_TABLE[i];
  const { x, half } = projectPoint(view, Z_TABLE[i]);
  const next = projectPoint(view, Z_TABLE[Math.max(0, i - 1)]);
  const curb = curbWidth(y);
  const period = y < 188 ? 16 : 4;
  px(ctx, x - half - curb, y, (half + curb) * 2, STRIP_H, onStripe(at, period, period / 2) ? '#DC2814' : '#E4E4E4');
  px(ctx, x - half, y, half * 2, STRIP_H, '#525252');
  const edge = onStripe(at, 24, 8) ? '#E0E010' : '#E4E4E4';
  const w = Math.max(1, half * 0.02);
  for (const side of [-0.92, 0.92]) drawSlanted(ctx, y, x + side * half, next.x + side * next.half, w, edge);
  if (onStripe(at, 6, 2.4)) drawSlanted(ctx, y, x, next.x, Math.max(1, half * 0.05), '#E4E4E4');
}

function drawWord(ctx, word, cx, cy, cell) {
  let x = cx - ((word.length * 4 - 1) * cell) / 2;
  for (const ch of word) {
    const bits = GLYPHS[ch];
    for (let i = 0; i < 15; i++) {
      if (bits[i] === '1') px(ctx, x + (i % 3) * cell, cy - 2.5 * cell + Math.floor(i / 3) * cell, cell, cell, '#DC2814');
    }
    x += 4 * cell;
  }
}

function drawSign(ctx, word, side, at) {
  const baseY = at.y;
  const size = clamp01((baseY - VIEW_HORIZON_Y) / 110);
  const w = 10 + 62 * size;
  const h = 5 + 27 * size;
  const inner = at.x + side * (at.half + curbWidth(baseY) + 4);
  const x = side < 0 ? inner - w : inner;
  const post = Math.max(1, 4 * size);
  const top = baseY - h * 1.7;
  px(ctx, x + w * 0.15, top + h, post, h * 0.7, '#30303c');
  px(ctx, x + w * 0.85 - post, top + h, post, h * 0.7, '#30303c');
  px(ctx, x, top, w, h, '#6a1c9c');
  px(ctx, x + 1, top + 1, w - 2, h - 2, '#f4f4f4');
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
  drawSky(ctx, shift);
  drawHorizon(ctx, shift);
  px(ctx, 0, VIEW_HORIZON_Y, W, H - VIEW_HORIZON_Y, '#419E0C');
  for (let i = 0; i < STRIPS; i++) drawStrip(ctx, view, i);
  drawSigns(ctx, view);
  return view;
}
