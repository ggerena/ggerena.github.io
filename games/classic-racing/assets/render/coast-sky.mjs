import { SCREEN_W as W } from '../transition.mjs';
import { px } from './eight-bit-world.mjs';
import { HORIZON } from './coast-view.mjs';
import { createGrid, runsOf } from './pixel-runs.mjs';

const PANORAMA = 960;
const CELL = 3;
const ROWS = 50;
const SKY = [[0, '#0092fb'], [150, '#18a0fb'], [176, '#40b4fb']];
const WHITE = '#fbfbfb';
const TINTS = [[0.3, '#cddff2'], [-0.1, '#e8f0f9']];
const wrap = (x) => ((x % PANORAMA) + PANORAMA) % PANORAMA;

// [centre, half width, height] of each cumulus, in cells; the back masses are painted first.
const MASSES = [[36, 46, 46], [262, 50, 40], [150, 40, 30], [92, 34, 24], [208, 36, 22], [310, 30, 20]];

function stampLobe(grid, cx, cy, r) {
  for (let y = Math.max(0, Math.ceil(cy - r)); y <= Math.min(ROWS - 1, cy + r); y++) {
    const half = Math.sqrt(r * r - (y - cy) ** 2);
    for (let x = Math.ceil(cx - half); x <= cx + half; x++) {
      const shade = ((x - cx) * 0.45 + (y - cy) * 0.9) / r;
      const tint = TINTS.find(([from]) => shade > from);
      grid.put((x + grid.w) % grid.w, y, tint ? tint[1] : WHITE);
    }
  }
}

function buildClouds() {
  const grid = createGrid(PANORAMA / CELL, ROWS);
  for (const [cx, half, height] of MASSES) {
    for (let level = 3; level >= 0; level--) {
      const count = 7 - level;
      for (let i = 0; i < count; i++) {
        const jitter = Math.sin(cx * 7 + level * 13 + i * 5);
        const across = (i + 0.5) / count * 2 - 1;
        const r = height * (0.27 - level * 0.02) + jitter * 1.6;
        const crown = 1 - across * across * 0.45;
        stampLobe(grid, cx + across * half * (1 - level * 0.17), ROWS - 2 - level * 0.24 * height * crown + jitter, r);
      }
    }
  }
  return runsOf(grid).runs;
}

const CLOUDS = buildClouds();

export function drawSky(ctx, shift) {
  for (const [y, color] of SKY) px(ctx, 0, y, W, HORIZON - y, color);
  const drift = Math.round(shift * 0.4);
  const top = HORIZON - ROWS * CELL;
  for (const [cx, cy, w, ink] of CLOUDS) {
    const left = wrap(cx * CELL + drift + 300) - 300;
    if (left < W && left + w * CELL > 0) px(ctx, left, top + cy * CELL, w * CELL, CELL, ink);
  }
}

const TREES = [[30, 26, 5], [120, 50, 8], [230, 34, 5], [420, 90, 10], [560, 40, 6], [680, 70, 9], [850, 50, 6]];

export function drawTreeline(ctx, shift) {
  px(ctx, 0, HORIZON - 3, W, 3, '#8271d3');
  px(ctx, 0, HORIZON - 1, W, 2, '#00b2d3');
  for (const [at, half, height] of TREES) {
    const cx = wrap(at + shift + 200) - 200;
    for (let k = 0; k < height; k += 2) {
      const w = half * Math.sqrt(1 - k / height);
      px(ctx, cx - w, HORIZON - k - 2, w * 2, 2, k < 2 ? '#006110' : '#00a200');
    }
  }
}
