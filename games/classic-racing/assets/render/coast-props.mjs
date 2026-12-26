import { px } from './eight-bit-world.mjs';
import { createGrid, createSprite, runsOf, drawSprite } from './pixel-runs.mjs';

const SHADE = '#b4a08c';
const LEAF = ['#00483c', '#006151', '#009200', '#30b428', '#90cc50'];
const BARK = ['#5c4434', '#8a6a50', '#b49070', '#dcc4a4'];
const PALM_N = 96;
const PALM_CELL = 230 / PALM_N;
// Reach across, lift and sag of each leaf, back leaves first; the last four only fit in large drawings.
const FRONDS = [
  [-0.24, -0.34, 0.16], [0.26, -0.33, 0.16], [0.05, -0.36, 0.1], [-0.42, -0.2, 0.3], [0.43, -0.18, 0.32],
  [-0.46, -0.02, 0.36], [0.47, 0, 0.36], [-0.3, 0.1, 0.34], [0.31, 0.1, 0.36], [-0.12, 0.12, 0.26], [0.13, 0.12, 0.28],
];

function leafInk(depth, dark) {
  if (depth < 0.12) return LEAF[4 - dark];
  if (depth < 0.42) return LEAF[3 - dark];
  return LEAF[depth < 0.75 ? 2 - dark : 1 - dark];
}

function stampFrond(grid, n, [reach, lift, sag], index) {
  const dark = reach > 0.1 ? 1 : 0;
  const comb = n > 60 ? 2 : 1;
  const hang = n > 36 ? 0.18 : 0.1;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = n * (0.5 + reach * t);
    const y = n * (0.36 + lift * Math.sin(t * 2.2) * 0.75 + sag * t * t);
    const length = [1, 0.62, 0.18][(Math.floor(x / comb) + index) % 3];
    const drop = n * hang * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.86)) * length;
    for (let k = 0; k <= drop; k++) grid.put(x, y + k, leafInk(k / (drop + 1), dark));
  }
}

function stampTrunk(grid, n, lean) {
  const top = n * 0.36;
  const cell = n / 96;
  for (let y = Math.round(top); y < grid.h; y++) {
    const t = (y - top) / (grid.h - top);
    const x = n * (0.5 + lean * (0.17 * t * t - 0.05 * Math.sin(t * Math.PI)));
    const width = Math.max(1, Math.round((4 + t * 1.5 + (t > 0.95 ? 2 : 0)) * cell));
    const ring = y % 6;
    for (let k = 0; k < width; k++) {
      const side = 3 - Math.floor((k * 4) / width);
      grid.put(x - width / 2 + k, y, BARK[Math.max(0, side - [2, 1, 0, 0, 0, 0][ring])]);
    }
  }
}

function stampCoconuts(grid, n) {
  const size = Math.round(n / 24);
  for (const [dx, dy] of [[-0.045, 0.01], [0.02, 0.02], [-0.01, 0.045]]) {
    for (let i = 0; i < size * size; i++) grid.put(n * (0.5 + dx) + (i % size), n * (0.36 + dy) + Math.floor(i / size), i ? '#683c18' : '#c08848');
  }
}

function buildPalm(n, lean) {
  const grid = createGrid(n, Math.round(n * 1.45));
  FRONDS.slice(0, 3).forEach((frond, i) => stampFrond(grid, n, frond, i));
  stampTrunk(grid, n, lean);
  FRONDS.slice(3, n > 36 ? 11 : 7).forEach((frond, i) => stampFrond(grid, n, frond, i));
  stampCoconuts(grid, n);
  return { k: PALM_N / n, ...runsOf(grid) };
}

// Each size is drawn on its own grid: shrinking one drawing would close the gaps between leaves.
const PALM_SIZES = [64, 40, 30, 22, 16, 10];
const PALMS = [-1, 1].map((lean) => PALM_SIZES.map((n) => buildPalm(n, lean)));

// Leaf shadow lying on the sand behind the trunk: distance, height and length of each streak.
const PALM_SHADOW = [[-8, 5, 130], [70, 13, 120], [96, 18, 130], [60, 9, 150], [128, 23, 70]];

export function drawPalm(ctx, x, y, scale, index) {
  const variant = index % 2;
  const foot = 0.5 + (variant ? 0.17 : -0.17);
  for (const [dx, dy, w] of PALM_SHADOW) px(ctx, x + dx * scale, y - dy * scale, w * scale, 5 * scale, SHADE);
  const cell = PALM_CELL * scale;
  drawSprite(ctx, PALMS[variant], x - foot * PALM_N * cell, y - Math.round(PALM_N * 1.45) * cell, cell, 2.2);
}

const SIGN_W = 66;
const SIGN_H = 106;

function fill(grid, x, y, w, h, ink) {
  for (let i = 0; i < w * h; i++) grid.put(x + (i % w), y + Math.floor(i / w), ink);
}

// Bent arrow: a quarter ring for the bend, then the shaft and the head.
function stampArrow(grid, dir) {
  const put = (x, y) => grid.put(dir < 0 ? x : SIGN_W - 1 - x, y, y > 40 ? '#c80000' : '#f30000');
  for (let y = 0; y < 38; y++) {
    for (let x = 0; x < 42; x++) {
      const ring = Math.hypot(x - 26, y - 24);
      const bend = x >= 26 && y <= 24 && ring > 6 && ring < 17;
      const leg = y > 24 && x > 32 && x < 43;
      const shaft = x >= 13 && x < 26 && y > 7 && y < 18;
      const head = x < 14 && Math.abs(y - 12.5) < x * 0.95 + 0.5;
      if (bend || leg || shaft || head) put(x + 11, y + 9);
    }
  }
}

function stampBoard(grid) {
  fill(grid, 0, 0, SIGN_W, 53, '#606c90');
  fill(grid, 0, 0, SIGN_W - 1, 52, '#b2c3e3');
  fill(grid, 2, 2, SIGN_W - 5, 48, '#92b251');
  fill(grid, 2, 4, SIGN_W - 5, 44, '#d0dcf0');
  fill(grid, 5, 4, SIGN_W - 11, 44, '#fbfbfb');
  for (let i = 0; i < 9; i++) {
    fill(grid, 50 + i, 5 + i, 3, 1, '#c0d0ec');
    fill(grid, 5, 38 + i, i + 1, 1, '#d8e4f4');
  }
}

const LETTERS = ['##..#.##.#..##', '#..##.#..##.#.', '##.#..##.#.##.', '.#.##.#.##..##'];

function stampPlaque(grid) {
  fill(grid, 2, 57, SIGN_W - 4, 15, '#f30000');
  fill(grid, 5, 57, SIGN_W - 7, 12, '#00a2d3');
  fill(grid, 6, 59, SIGN_W - 10, 10, '#fbfbfb');
  fill(grid, 6, 67, SIGN_W - 10, 2, '#b2c3e3');
  LETTERS.forEach((row, y) => [...row].forEach((dot, x) => dot === '#' && fill(grid, 12 + x * 3, 60 + y * 2, 3, 2, '#202090')));
}

function buildSign(dir) {
  const grid = createGrid(SIGN_W, SIGN_H);
  for (const [x, w, ink] of [[29, 2, '#b2c3e3'], [31, 4, '#fbfbfb'], [35, 2, '#0082b3']]) fill(grid, x, 52, w, 52, ink);
  fill(grid, 25, 102, 16, 2, '#fbfbfb');
  fill(grid, 25, 104, 16, 2, '#8c9cb8');
  stampBoard(grid);
  stampPlaque(grid);
  stampArrow(grid, dir);
  return createSprite(grid);
}

const SIGNS = [-1, 1].map(buildSign);

export function drawCurveSign(ctx, x, y, scale, dir) {
  px(ctx, x, y - 6 * scale, 70 * scale, 4 * scale, SHADE);
  px(ctx, x + 60 * scale, y - 14 * scale, 130 * scale, 9 * scale, SHADE);
  drawSprite(ctx, SIGNS[dir < 0 ? 0 : 1], x - SIGN_W * scale, y - SIGN_H * 2 * scale, 2 * scale, 1);
}

function buildParasol() {
  const grid = createGrid(48, 52);
  fill(grid, 23, 8, 2, 43, '#f3f3f3');
  fill(grid, 25, 8, 1, 43, '#8c9cb8');
  for (let y = 0; y < 18; y++) {
    const half = Math.sqrt(1 - (1 - (y + 1) / 18) ** 2) * 23;
    for (let x = -half; x < half; x++) {
      const stripe = Math.floor((x / half) * 2.5 + 2.5) % 2;
      const dim = y > 14 || x > half * 0.6;
      grid.put(24 + x, y + 1, stripe ? (dim ? '#c8d0e0' : '#fbfbfb') : (dim ? '#b81848' : '#f83868'));
    }
  }
  fill(grid, 2, 47, 18, 2, '#30b8dc');
  fill(grid, 1, 49, 18, 2, '#fbe068');
  return createSprite(grid);
}

function buildBush() {
  const grid = createGrid(56, 26);
  for (const [cx, cy, r] of [[14, 16, 11], [40, 17, 10], [27, 13, 13], [8, 21, 7], [48, 22, 7], [28, 22, 11]]) {
    for (let i = 0; i < 4 * r * r; i++) {
      const dx = (i % (2 * r)) - r;
      const dy = Math.floor(i / (2 * r)) - r;
      const far = Math.hypot(dx, dy) / r;
      if (far > 1 - ((dx * 3 + dy) & 3) * 0.05) continue;
      const light = -(dx + dy * 1.5) / r;
      grid.put(cx + dx, cy + dy, LEAF[light > 1 ? 4 : light > 0.4 ? 3 : light > -0.5 ? 2 : 1]);
    }
  }
  return createSprite(grid);
}

const PARASOL = buildParasol();
const BUSH = buildBush();

export function drawParasol(ctx, x, y, scale) {
  px(ctx, x + 14 * scale, y - 12 * scale, 100 * scale, 8 * scale, SHADE);
  drawSprite(ctx, PARASOL, x - 53 * scale, y - 114 * scale, 2.2 * scale, 1.2);
}

export function drawBush(ctx, x, y, scale) {
  px(ctx, x - 40 * scale, y - 6 * scale, 120 * scale, 6 * scale, SHADE);
  drawSprite(ctx, BUSH, x - 62 * scale, y - 57 * scale, 2.2 * scale, 1.2);
}
