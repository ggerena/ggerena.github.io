import { px } from './eight-bit-world.mjs';
import { createGrid, runsOf, drawRuns } from './pixel-runs.mjs';

const LEAF = ['#006151', '#009200', '#61c241'];
const BARK = ['#8a6a50', '#c8a880'];
const FRONDS = [[-0.36, -0.22], [0.36, -0.22], [-0.17, -0.3], [0.17, -0.3], [-0.46, -0.06], [0.46, -0.06], [-0.34, 0.1], [0.34, 0.1]];

function stampFrond(grid, n, [dx, dy], variant) {
  const steps = Math.ceil(n * 0.9);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = n * (0.5 + dx * t);
    const y = n * (0.34 + dy * t * (1 - t) * 2.4 + 0.2 * t * t + variant * dx * t * 0.12);
    const drop = n * 0.12 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.1)) * (i % 3 ? 1 : 0.5);
    for (let k = 0; k <= drop; k++) grid.put(x, y + k, LEAF[k < drop * 0.3 ? 2 : k < drop * 0.65 ? 1 : 0]);
  }
}

function stampTrunk(grid, n, variant) {
  const width = Math.max(1, Math.round(n * 0.05));
  for (let y = Math.round(n * 0.36); y < grid.h; y++) {
    const t = (y - n * 0.36) / (grid.h - n * 0.36);
    const x = n * (0.5 + variant * 0.12 * t * t);
    for (let k = 0; k < width; k++) grid.put(x + k, y, BARK[k * 2 < width && y % 4 ? 1 : 0]);
  }
}

function buildPalm(n, variant) {
  const grid = createGrid(n, Math.round(n * 1.5));
  stampTrunk(grid, n, variant);
  for (const frond of FRONDS) stampFrond(grid, n, frond, variant);
  return runsOf(grid);
}

const SIZES = [10, 20, 40];
const PALMS = [-1, 1].map((variant) => SIZES.map((n) => buildPalm(n, variant)));
const PALM_W = 230;

export function drawPalm(ctx, x, y, scale, index) {
  const width = PALM_W * scale;
  const size = SIZES.findIndex((n) => width < n * 2.6);
  const variant = index % 2;
  const sprite = PALMS[variant][size < 0 ? SIZES.length - 1 : size];
  const cell = width / sprite.w;
  px(ctx, x - 150 * scale, y - 4 * scale, 170 * scale, 9 * scale, '#a89888');
  drawRuns(ctx, sprite, x - (0.5 + (variant ? 0.12 : -0.12)) * width, y - sprite.h * cell, cell);
}

// Chunky bent arrow pointing left; mirrored for right-hand bends.
const ARROW = ['....#.......', '...##.......', '..#########.', '.###########', '..##########', '...##....###', '....#....###', '.........###', '.........###'];
const ARROW_RUNS = [-1, 1].map((dir) => {
  const grid = createGrid(12, 9);
  ARROW.forEach((row, y) => [...row].forEach((c, x) => c === '#' && grid.put(dir < 0 ? x : 11 - x, y, '#f30000')));
  return runsOf(grid);
});

export function drawCurveSign(ctx, x, y, scale, dir) {
  const box = (dx, dy, w, h, color) => px(ctx, x + dx * scale, y - dy * scale, w * scale, h * scale, color);
  box(-6, 92, 12, 92, '#f3f3f3');
  box(2, 92, 4, 92, '#00a2d3');
  box(-66, 210, 132, 100, '#b2c3e3');
  box(-61, 205, 122, 90, '#fbfbfb');
  box(-61, 108, 122, 20, '#f30000');
  box(-57, 105, 114, 14, '#fbfbfb');
  for (let i = 0; i < 5; i++) box(-48 + i * 21, 102, 13, 8, '#202090');
  drawRuns(ctx, ARROW_RUNS[dir < 0 ? 0 : 1], x - 48 * scale, y - 196 * scale, 8 * scale);
}
