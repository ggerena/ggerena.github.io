import { SCREEN_W as W } from '../transition.mjs';
import { curveNow } from '../road-sim.mjs';
import { px } from './eight-bit-world.mjs';
import { ROW_H, FAR, createCoastView, project } from './coast-view.mjs';
import { drawSky, drawTreeline } from './coast-sky.mjs';
import { drawSea, drawLand } from './coast-shore.mjs';
import { drawPalm, drawCurveSign, drawParasol, drawBush } from './coast-props.mjs';

const cyc = (at, period) => ((at % period) + period) % period;

const DASHES = [-0.5, 0, 0.5];

function drawAsphalt(ctx, view, { y, z }) {
  const at = view.scroll + z;
  const { x, half } = project(view, z);
  const band = (from, to, color) => {
    if (x + to * half > 0 && x + from * half < W) px(ctx, x + from * half, y, Math.max(1, (to - from) * half), ROW_H, color);
  };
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
  if (k % 5 === 2) return { z, side: 1.75, draw: drawParasol };
  if (k % 5 === 4) return { z, side: 1.55 + (k % 2) * 0.6, draw: drawBush };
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
