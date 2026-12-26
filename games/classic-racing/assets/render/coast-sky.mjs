import { SCREEN_W as W } from '../transition.mjs';
import { px } from './eight-bit-world.mjs';
import { HORIZON } from './coast-view.mjs';
import { createGrid, runsOf } from './pixel-runs.mjs';

const PANORAMA = 960;
const CELL = 2;
const COLS = PANORAMA / CELL;
const ROWS = 76;
const SKY = [[0, '#0092fb'], [140, '#18a0fb'], [168, '#40b4fb'], [186, '#78d0fb']];
// Light on the cloud, from the upper left, and its colour.
const TONES = [[0.4, '#fdfdfd'], [0.12, '#e6eef7'], [-0.16, '#cddbec'], [-9, '#b0c6de']];
const wrap = (x) => ((x % PANORAMA) + PANORAMA) % PANORAMA;

// [centre, half width, height] of each cumulus, in cells; the back masses are painted first.
const MASSES = [[54, 70, 70], [393, 76, 61], [225, 60, 46], [138, 52, 37], [312, 54, 34], [465, 46, 31]];

// Lobes are spheres: the nearest one wins each cell, which leaves shaded creases between them.
// Light is worked out for pairs of rows, so equal rows merge and the outline keeps its full detail.
function stampLobe(grid, near, [cx, cy, r, front]) {
  const size = Math.ceil(2.2 * r);
  for (let i = 0; i < size * size; i++) {
    const x = Math.floor(cx - r * 1.1) + (i % size);
    const y = Math.floor(cy - r * 1.1) + Math.floor(i / size);
    const nx = (x - cx) / r;
    const ny = (y - cy) / r;
    const pair = ((y | 1) - cy) / r;
    const bump = 1 + 0.09 * Math.sin(Math.atan2(ny, nx) * 7 + cx);
    if (y < 0 || y >= ROWS || nx * nx + ny * ny > bump) continue;
    const nz = Math.sqrt(Math.max(0, 1 - nx * nx - pair * pair));
    const col = (x + COLS) % COLS;
    const cell = y * COLS + col;
    if (front + nz * r <= (near[cell] ?? -99)) continue;
    near[cell] = front + nz * r;
    const light = nz * 0.75 - nx * 0.5 - pair * 0.62 - 0.3 * (y / ROWS);
    grid.put(col, y, TONES.find(([from]) => light > from)[1]);
  }
}

// Specks read as noise and cost a rectangle each: any stripe under 4 cells takes the ink on its left.
function smooth({ cells }) {
  for (const row of cells) {
    let start = 0;
    for (let x = 1; x <= COLS; x++) {
      if (row[x] === row[start]) continue;
      if (x - start < 4 && start && row[start] && row[start - 1]) row.fill(row[start - 1], start, x);
      start = x;
    }
  }
}

function lobesOf([cx, half, height], count) {
  return Array.from({ length: count }, (_, i) => {
    const jitter = Math.sin(cx * 7 + i * 5.3);
    const across = ((i * 0.618 + cx * 0.13) % 1) * 2 - 1;
    const r = height * (0.17 + 0.1 * (1 - Math.abs(across)) + 0.04 * jitter);
    const up = i < 12 ? 1 : Math.max(0, ((i * 0.381) % 1) - 0.2);
    const crown = height * Math.sqrt(1.1 - across * across) - r;
    return [cx + across * half, ROWS - 2 - crown * up, r, (1 - up) * height * 0.35];
  });
}

function buildClouds() {
  const grid = createGrid(COLS, ROWS);
  for (let i = 0; i < COLS * 14; i++) grid.put(i % COLS, ROWS - 1 - Math.floor(i / COLS), TONES[1][1]);
  for (const mass of MASSES) {
    const near = [];
    for (const lobe of lobesOf(mass, 26)) stampLobe(grid, near, lobe);
  }
  smooth(grid);
  return runsOf(grid).runs;
}

const ISLE_ROWS = 22;
// [centre, half width, height] in cells.
const PEAKS = [[70, 60, 13], [118, 40, 9], [300, 74, 15], [352, 40, 10]];
const ISLES = [[15, 14, 4], [60, 26, 6], [115, 18, 4], [210, 44, 7], [280, 20, 5], [340, 36, 7], [425, 26, 5]];
const FAR_PALMS = [38, 46, 74, 120, 192, 222, 230, 280, 330, 352, 421];
const ISLE_INK = ['#00500c', '#007a10', '#00a200', '#40c030'];

function stampMound(grid, [cx, half, height], inkAt) {
  for (let x = -half; x <= half; x++) {
    const rough = Math.sin((x | 3) * 0.7 + cx) * 0.7 + Math.sin((x | 3) * 0.31) * 0.9;
    const top = height * Math.sqrt(1 - Math.min(1, Math.abs(x | 3) / half) ** 2) + rough;
    for (let up = 0; up < top; up++) grid.put((cx + x + COLS) % COLS, ISLE_ROWS - 1 - up, inkAt(top - up, x / half));
  }
}

function stampFarPalm(grid, x, i) {
  const base = ISLE_ROWS - 4;
  const tall = 6 + (i % 3) * 2;
  for (let up = 0; up < tall; up++) grid.put(x + (up > tall / 2 ? 1 : 0), base - up, '#6c5038');
  for (const [dx, dy] of [[-3, 1], [-2, 0], [-1, -1], [0, 0], [1, -1], [2, -1], [3, 0], [4, 1], [1, 0]]) grid.put(x + 1 + dx, base - tall + dy, dx > 1 ? ISLE_INK[1] : ISLE_INK[2]);
}

function buildIsles() {
  const grid = createGrid(COLS, ISLE_ROWS);
  for (const peak of PEAKS) stampMound(grid, peak, (depth, side) => (side > 0.15 && depth > 2 ? '#7898d8' : '#90b4e8'));
  FAR_PALMS.forEach((x, i) => stampFarPalm(grid, x, i));
  for (const isle of ISLES) stampMound(grid, isle, (depth) => ISLE_INK[3 - Math.min(3, Math.floor(depth / 1.7))]);
  return runsOf(grid).runs;
}

const CLOUDS = buildClouds();
const FAR_ISLES = buildIsles();

function drawPanorama(ctx, runs, top, shift) {
  for (const [cx, cy, w, h, ink] of runs) {
    const left = wrap(cx * CELL + shift + 400) - 400;
    if (left < W && left + w * CELL > 0) px(ctx, left, top + cy * CELL, w * CELL, h * CELL, ink);
  }
}

export function drawSky(ctx, shift) {
  for (const [y, color] of SKY) px(ctx, 0, y, W, HORIZON - y, color);
  drawPanorama(ctx, CLOUDS, HORIZON - ROWS * CELL, Math.round(shift * 0.4));
}

export function drawTreeline(ctx, shift) {
  drawPanorama(ctx, FAR_ISLES, HORIZON - ISLE_ROWS * CELL - 1, shift);
  px(ctx, 0, HORIZON - 3, W, 3, '#8271d3');
  px(ctx, 0, HORIZON - 1, W, 2, '#00b2d3');
  for (let i = 0; i < 18; i++) px(ctx, wrap(i * 53 + shift + 60) - 60, HORIZON - 3 + (i % 2), 14 + (i % 4) * 5, 1, i % 3 ? '#00b2d3' : '#c0b8f0');
}
