import { SCREEN_W as W, SCREEN_H as H } from '../transition.mjs';
import { curveNow } from '../road-sim.mjs';
import { px } from './eight-bit-world.mjs';
import { HORIZON, ROW_H, FAR, createCoastView, project } from './coast-view.mjs';
import { drawSky, drawTreeline } from './coast-sky.mjs';
import { drawPalm, drawCurveSign } from './coast-props.mjs';

const SEA = [[0, '#0092d3'], [5, '#30b8dc'], [13, '#61d3dc'], [26, '#71e3d3'], [48, '#92ecdc']];
const SHORE = 1.24;
const cyc = (at, period) => ((at % period) + period) % period;

function drawSea(ctx, clock) {
  for (const [y, color] of SEA) px(ctx, 0, HORIZON + y, W, H - HORIZON - y, color);
  for (let i = 0; i < 80; i++) {
    const depth = 2 + ((i * 29) % 62);
    const x = (i * 97 + Math.floor(clock * 3 + i) * 5) % W;
    px(ctx, x, HORIZON + depth, 6 + depth * 0.4, 1 + depth * 0.03, i % 3 ? '#c8f4ff' : '#48b0e8');
  }
}

function drawLand(ctx, view, { y, z }, clock) {
  const at = view.scroll + z;
  const { x, half } = project(view, z);
  const light = cyc(at, 24) < 12;
  const coast = x - half * (SHORE + 0.07 * Math.sin(at / 17));
  const swell = half * (0.1 + 0.05 * Math.sin(at / 5 + clock * 2.2));
  px(ctx, coast - swell * 2.6, y, swell, ROW_H, '#d3f3e3');
  px(ctx, coast - swell, y, swell + 1, ROW_H, '#fbfbfb');
  px(ctx, coast, y, half * 0.05, ROW_H, '#c8b49c');
  px(ctx, coast + half * 0.05, y, W - coast, ROW_H, light ? '#ebdbcb' : '#e3d3c3');
}

const DASHES = [-0.5, 0, 0.5];

function drawAsphalt(ctx, view, { y, z }) {
  const at = view.scroll + z;
  const { x, half } = project(view, z);
  const band = (from, to, color) => px(ctx, x + from * half, y, Math.max(1, (to - from) * half), ROW_H, color);
  band(-1.1, 1.1, cyc(at, 12) < 6 ? '#fbfbfb' : '#b4b4bc');
  band(-1.04, 1.04, cyc(at, 24) < 12 ? '#9a9a9a' : '#929292');
  band(-0.98, -0.955, '#f3f3f3');
  band(0.955, 0.98, '#f3f3f3');
  if (cyc(at, 12) < 5) for (const lane of DASHES) band(lane - 0.014, lane + 0.014, '#fbfbfb');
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
const SIGN_EVERY = 4;
const SIGN_AHEAD = 45;

function propAt(state, view, k, z) {
  const bend = curveNow(state.sim, state.sim.distance + z + SIGN_AHEAD);
  if (k % SIGN_EVERY === 0 && Math.abs(bend) > 0.3) return { z, side: 1.42, draw: drawCurveSign, arg: Math.sign(bend) };
  return { z, side: 1.5 + (k % 3) * 0.32, draw: drawPalm, arg: k };
}

function roadside(state, view) {
  const props = [];
  const gap = state.reducedMotion ? GAP * 2 : GAP;
  for (let k = Math.ceil(view.scroll / gap); k * gap - view.scroll < FAR; k++) {
    const { z, side, draw, arg } = propAt(state, view, k, k * gap - view.scroll);
    props.push({ z, draw: (ctx) => {
      const at = project(view, z, side);
      draw(ctx, at.x, at.y, at.scale, arg);
    } });
  }
  return props;
}

export function drawCoast(ctx, state, sprites) {
  const view = createCoastView(state);
  const clock = state.reducedMotion ? 0 : state.clock;
  drawSky(ctx, view.shift);
  drawTreeline(ctx, view.shift);
  drawSea(ctx, clock);
  const pads = state.sim.objects.filter((item) => item.kind === 'pad');
  const queue = [...roadside(state, view), ...sprites(view)].sort((a, b) => a.z - b.z);
  for (const row of view.rows) {
    while (queue.length && queue[queue.length - 1].z >= row.z) queue.pop().draw(ctx);
    drawLand(ctx, view, row, clock);
    drawAsphalt(ctx, view, row);
    drawPads(ctx, view, pads, row);
  }
  while (queue.length) queue.pop().draw(ctx);
  return view;
}
