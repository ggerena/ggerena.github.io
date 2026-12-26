// Sea, foam and sand, painted row by row.
import { SCREEN_W as W, SCREEN_H as H } from '../transition.mjs';
import { px } from './eight-bit-world.mjs';
import { HORIZON, ROW_H, project } from './coast-view.mjs';

const SEA = [[0, '#0082c8'], [4, '#0092d3'], [9, '#28b0dc'], [16, '#48c8dc'], [26, '#61d3dc'], [40, '#71e3d3'], [58, '#92ecdc']];
const SHORE = 1.24;
const GLINTS = ['#c8f4ff', '#48b0e8', '#c8f4ff', '#30f0e0', '#48b0e8'];
const cyc = (at, period) => ((at % period) + period) % period;
const hash = (n) => cyc(Math.sin(n * 127.1) * 43758.5, 1);

export function drawSea(ctx, clock) {
  for (const [y, color] of SEA) px(ctx, 0, HORIZON + y, W, H - HORIZON - y, color);
  for (let i = 0; i < 84; i++) {
    const depth = 2 + ((i * 29) % 73) * ((i % 5) + 2) / 6;
    const x = (i * 97 + Math.floor(clock * 3 + i) * 4) % (W + 20) - 20;
    px(ctx, x, HORIZON + depth, 4 + depth * (0.2 + (i % 3) * 0.12), 1 + depth * 0.025, GLINTS[i % 5]);
  }
}

// Distance from the shore, thickness and colour of each breaker line; they swell, roll in and fade.
const WAVES = [[1.15, 0.05, '#b8f4ec'], [0.72, 0.07, '#e4fbf4']];

function drawBreakers(ctx, y, half, coast, at, clock) {
  WAVES.forEach(([reach, thick, ink], i) => {
    const roll = cyc(clock * 0.22 + i * 0.5, 1);
    const crest = Math.sin(at / (4 + i) + i * 2 + clock * 0.6);
    if (crest < -0.35) return;
    const x = coast - half * (reach - roll * 0.4 + 0.05 * Math.sin(at / 6 + i));
    const width = half * thick * (1 + crest) * Math.sin(Math.PI * roll);
    px(ctx, x, y, width, ROW_H, ink);
    px(ctx, x + width, y, width * 0.6, ROW_H, '#38bcc8');
  });
}

function drawSandMarks(ctx, y, x, half, at) {
  const patch = Math.floor(at / 3);
  for (let i = 0; i < 2; i++) {
    const seed = hash(patch * 2 + i);
    if (seed > 0.7) continue;
    const left = x + half * (1.2 + seed * 2.6);
    if (left < W) px(ctx, left, y, half * (0.08 + 0.2 * hash(patch + i * 9)), ROW_H, i ? '#f8ecdc' : '#d0bca4');
  }
}

export function drawLand(ctx, view, { y, z }, clock) {
  const at = view.scroll + z;
  const { x, half } = project(view, z);
  if (x < half && x + half > W) return;
  const coast = x - half * (SHORE + 0.07 * Math.sin(at / 17));
  const swell = half * (0.1 + 0.05 * Math.sin(at / 5 + clock * 2.2));
  if (coast > 0) {
    drawBreakers(ctx, y, half, coast, at, clock);
    px(ctx, coast - swell * 2.6, y, swell * 1.7, ROW_H, '#b0f0e0');
    px(ctx, coast - swell * (1.5 + 0.3 * Math.sin(at * 1.9)), y, swell * 1.8, ROW_H, '#fbfbfb');
    px(ctx, coast, y, half * 0.05, ROW_H, '#b09c84');
  }
  px(ctx, coast + half * 0.04, y, W - coast, ROW_H, '#d3c0a8');
  px(ctx, coast + half * 0.09, y, W - coast, ROW_H, cyc(at, 24) < 12 ? '#ebdbcb' : '#e5d5c4');
  const dune = x + half * (1.9 + 0.25 * Math.sin(at / 11) + 0.1 * Math.sin(at / 4));
  if (dune < W) px(ctx, dune, y, half * (0.5 + 0.3 * Math.sin(at / 7)), ROW_H, '#dccab6');
  drawSandMarks(ctx, y, x, half, at);
}
