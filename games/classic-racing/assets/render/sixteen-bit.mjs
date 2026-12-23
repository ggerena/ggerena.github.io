import { SCREEN_W as W } from '../transition.mjs';
import { cruiseSpeed } from '../road-sim.mjs';
import { px } from './eight-bit-world.mjs';
import { drawPixelCoin, drawExplosion } from './eight-bit-cars.mjs';
import { poseFor, blinksOut, shake, showsCue, drawCue } from './eight-bit.mjs';
import { createCoastView, project, lateralOf, FAR } from './coast-view.mjs';
import { drawCoast } from './coast-world.mjs';
import { drawCoastHud } from './coast-hud.mjs';
import { drawConvertible, drawTrafficCar } from './coast-cars.mjs';

const FOOT = 1.3;
const BASE_Y = 296;
const LINES = [[8, 176], [26, 232], [14, 262], [404, 190], [386, 248], [398, 272]];

function turnFor(view, z) {
  const bendAt = (at) => {
    const point = project(view, at);
    return (point.x - W / 2) / point.half;
  };
  const slope = bendAt(z + 9) - bendAt(z + 8);
  return Math.abs(slope) > 0.03 ? Math.sign(slope) : 0;
}

function drawItem(ctx, state, view, item) {
  const at = project(view, item.z, lateralOf(state.sim, item.x));
  const ground = project(view, item.z - FOOT).y;
  if (item.kind === 'coin') drawPixelCoin(ctx, at.x, ground - 14 * at.scale, at.scale, state.clock);
  else drawTrafficCar(ctx, at.x, ground, at.scale, item.color, turnFor(view, item.z));
}

function trafficSprites(state) {
  return (view) => state.sim.objects
    .filter((item) => item.kind !== 'pad' && item.z > -2.5 && item.z < FAR)
    .map((item) => ({ z: item.z - FOOT, draw: (ctx) => drawItem(ctx, state, view, item) }));
}

export function isBraking(sim) {
  return sim.offroad || sim.calming || (sim.boost <= 0 && sim.speed > cruiseSpeed(sim) + 0.5);
}

function drawTyreSmoke(ctx, state, x) {
  const puff = state.reducedMotion ? 0 : Math.floor(state.clock * 14) % 3;
  for (const side of [-1, 1]) {
    const at = x + side * 42 + side * puff * 4;
    px(ctx, at - 8, 292 - puff * 3, 16 + puff * 2, 8 + puff, '#c8d0e0');
    px(ctx, at - 5 + side * 6, 286 - puff * 4, 10 + puff * 2, 7 + puff, '#ffffff');
  }
}

function drawBoost(ctx, state, x) {
  const flick = state.reducedMotion ? 0 : Math.floor(state.clock * 20) % 2;
  for (const side of [-1, 1]) {
    px(ctx, x + side * 18 - 3, 288, 6, 10, flick ? '#ffffff' : '#30f0ff');
    px(ctx, x + side * 18 - 1, 290, 2, 5, flick ? '#30f0ff' : '#ffffff');
  }
  if (state.reducedMotion) return;
  LINES.forEach(([lx, ly], i) => px(ctx, lx, ly + ((Math.floor(state.clock * 30) + i) % 3) * 6, 28, 2, '#ffffff'));
}

function drawPlayer(ctx, state, x) {
  if (state.phase === 'crash') {
    drawExplosion(ctx, x, BASE_Y - 26, 1.25, state.blinkPhase);
    return;
  }
  if ((state.phase === 'over' && !state.won) || blinksOut(state)) return;
  const { sim } = state;
  const y = BASE_Y + shake(state);
  const wind = state.reducedMotion ? 0 : Math.floor(state.clock * 7) % 2;
  drawConvertible(ctx, x, y, { pose: poseFor(state), braking: isBraking(sim), wind });
  if (sim.skid) drawTyreSmoke(ctx, state, x);
  if (sim.boost > 0) drawBoost(ctx, state, x);
}

function drawGoldBand(ctx, view) {
  const { half } = project(view, 0);
  px(ctx, W / 2 - half, 262, half * 2, 24, '#e0a500');
  px(ctx, W / 2 - half, 266, half * 2, 16, '#ffd23f');
}

export function coastPlayerX(state, view = createCoastView(state)) {
  return project(view, 0, lateralOf(state.sim)).x;
}

export function drawSixteenBitPlayer(ctx, state) {
  drawPlayer(ctx, state, coastPlayerX(state));
}

export function drawSixteenBit(ctx, state, { T = {}, hidePlayer = false, goldBand = false } = {}) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const view = drawCoast(ctx, state, trafficSprites(state));
  if (goldBand) drawGoldBand(ctx, view);
  const x = coastPlayerX(state, view);
  if (!hidePlayer) drawPlayer(ctx, state, x);
  if (showsCue(state)) drawCue(ctx, x);
  drawCoastHud(ctx, state, T);
  ctx.restore();
}

export function drawSixteenBitIcon(ctx, x, y, size = 72) {
  ctx.save();
  const s = size;
  px(ctx, x, y, s, s * 0.45, '#0092fb');
  px(ctx, x, y + s * 0.45, s, s * 0.55, '#61d3dc');
  px(ctx, x + s * 0.3, y + s * 0.45, s * 0.7, s * 0.55, '#ebdbcb');
  px(ctx, x + s * 0.18, y + s * 0.6, s * 0.66, s * 0.4, '#929292');
  drawConvertible(ctx, x + s * 0.5, y + s * 0.9, { scale: s / 140 });
  ctx.strokeStyle = '#30304a';
  ctx.lineWidth = Math.max(2, s * 0.04);
  ctx.strokeRect(x + 1, y + 1, s - 2, s - 2);
  ctx.restore();
}
