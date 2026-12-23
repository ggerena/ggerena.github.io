import { SCREEN_W as W, SCREEN_H as H } from '../transition.mjs';
import { px } from './eight-bit-world.mjs';
import { HORIZON, ROW_H, FAR, createCoastView, project } from './coast-view.mjs';
import { drawPalm, drawBush, drawBoard } from './coast-props.mjs';

const PANORAMA = 880;
const SKY = [[0, '#0878e8'], [36, '#1890f0'], [66, '#30a8f8'], [92, '#58c0f8'], [114, '#88d8f8'], [134, '#b8ecf8'], [150, '#e0f8f0']];
const SEA = [[0, '#58d0e8'], [3, '#1890d8'], [9, '#1078d0'], [22, '#0868c0'], [48, '#0858b0']];
const wrap = (x) => ((x % PANORAMA) + PANORAMA) % PANORAMA;
const cyc = (at, period) => ((at % period) + period) % period;

const PUFFS = [[18, 0, 30], [10, 6, 50], [44, 8, 40], [2, 13, 96], [-10, 20, 124]];
const CLOUDS = [[60, 84, 1], [250, 62, 1.5], [470, 92, 0.8], [640, 70, 1.3], [790, 96, 0.7]];

function drawCloud(ctx, x, y, s) {
  for (const [dx, dy, w] of PUFFS) px(ctx, x + dx * s, y + dy * s, w * s, 8 * s, '#ffffff');
  px(ctx, x + 4 * s, y + 20 * s, 88 * s, 4 * s, '#d8ecfc');
  px(ctx, x - 10 * s, y + 25 * s, 124 * s, 4 * s, '#b0d4f0');
}

function drawSky(ctx, shift) {
  for (const [y, color] of SKY) px(ctx, 0, y, W, HORIZON - y, color);
  for (const [x, y, s] of CLOUDS) drawCloud(ctx, wrap(x + shift * 0.4 + 200) - 200, y, s);
}

function drawSea(ctx, clock) {
  for (const [y, color] of SEA) px(ctx, 0, HORIZON + y, W, H - HORIZON - y, color);
  for (let i = 0; i < 34; i++) {
    const depth = 3 + ((i * 37) % 90);
    const x = (i * 97 + Math.floor(clock * 3 + i) * 7) % W;
    px(ctx, x, HORIZON + depth, 5 + depth * 0.3, 1 + depth * 0.02, i % 3 ? '#48b0e8' : '#c8f4ff');
  }
}

function drawHeadland(ctx, shift) {
  for (const [at, half, h, color] of [[330, 150, 24, '#5898a8'], [420, 110, 15, '#488868'], [760, 90, 13, '#68a8b8']]) {
    const cx = wrap(at + shift + 160) - 160;
    for (let k = 0; k < h; k += 2) {
      const w = half * Math.sqrt(1 - k / h);
      px(ctx, cx - w, HORIZON - k - 2, w * 2, 2, color);
    }
  }
}

const EDGE = 1.5;

function drawLand(ctx, view, { y, z }) {
  const at = view.scroll + z;
  const { x, half } = project(view, z);
  const light = cyc(at, 24) < 12;
  const coast = x - half * (EDGE + 0.1 * Math.sin(at / 17));
  const foam = Math.max(1, half * 0.09);
  px(ctx, coast - foam, y, foam, ROW_H, light ? '#ffffff' : '#a8ecf4');
  px(ctx, coast, y, W - coast, ROW_H, light ? '#f8d890' : '#f0c878');
  px(ctx, x + half * 1.45, y, W, ROW_H, light ? '#70c840' : '#58b438');
}

function drawAsphalt(ctx, view, { y, z }) {
  const at = view.scroll + z;
  const { x, half } = project(view, z);
  const band = (from, to, color) => px(ctx, x + from * half, y, Math.max(1, (to - from) * half), ROW_H, color);
  band(-1.1, 1.1, cyc(at, 12) < 6 ? '#f8f8f8' : '#e84048');
  band(-1.02, 1.02, cyc(at, 24) < 12 ? '#888898' : '#808090');
  band(-0.97, -0.945, '#ffffff');
  band(0.945, 0.97, '#ffffff');
  band(-0.028, -0.01, '#ffd020');
  band(0.01, 0.028, '#ffd020');
  if (cyc(at, 12) >= 5) return;
  band(-0.51, -0.49, '#ffffff');
  band(0.49, 0.51, '#ffffff');
}

const PAD_LENGTH = 14;

function drawPads(ctx, view, pads, { y, z }) {
  for (const pad of pads) {
    const along = z - pad.z + PAD_LENGTH / 2;
    if (along < 0 || along > PAD_LENGTH) continue;
    const { x, half } = project(view, z, pad.x);
    px(ctx, x - half * 0.2, y, half * 0.4, ROW_H, '#1838a0');
    const spread = ((PAD_LENGTH - along) % 4.7) / 4.7;
    for (const side of [-1, 1]) px(ctx, x + side * half * 0.15 * spread - half * 0.035, y, half * 0.07, ROW_H, pad.done ? '#ffffff' : '#30f0ff');
  }
}

const GAP = 14;

function roadside(view, gap) {
  const props = [];
  const first = Math.ceil(view.scroll / gap);
  for (let k = first; k * gap - view.scroll < FAR; k++) {
    const z = k * gap - view.scroll;
    const kind = k % 9 === 4 ? drawBoard : k % 3 === 2 ? drawBush : drawPalm;
    props.push({ z, draw: (ctx) => {
      const right = project(view, z, kind === drawBoard ? 1.6 : 1.38);
      kind(ctx, right.x, right.y, right.scale, kind === drawPalm ? 1 : k);
    } });
    if (k % 2 === 0) props.push({ z: z + 0.1, draw: (ctx) => {
      const left = project(view, z, -1.28);
      drawPalm(ctx, left.x, left.y, left.scale, -1);
    } });
  }
  return props;
}

export function drawCoast(ctx, state, sprites) {
  const view = createCoastView(state);
  drawSky(ctx, view.shift);
  drawHeadland(ctx, view.shift);
  drawSea(ctx, state.reducedMotion ? 0 : state.clock);
  const pads = state.sim.objects.filter((item) => item.kind === 'pad');
  const queue = [...roadside(view, state.reducedMotion ? GAP * 2 : GAP), ...sprites(view)].sort((a, b) => a.z - b.z);
  for (const row of view.rows) {
    while (queue.length && queue[queue.length - 1].z >= row.z) queue.pop().draw(ctx);
    drawLand(ctx, view, row);
    drawAsphalt(ctx, view, row);
    drawPads(ctx, view, pads, row);
  }
  while (queue.length) queue.pop().draw(ctx);
  return view;
}
