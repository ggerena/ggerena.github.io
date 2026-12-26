import { SCREEN_W as W, SCREEN_H as H } from '../transition.mjs';
import { px } from './eight-bit-world.mjs';
import { VIEW_HORIZON_Y, createView, projectPoint } from './road-projection.mjs';
import { drawArcadeHud, drawArcadeSigns } from './arcade-hud.mjs';

const POST_GAP = 7;
const POST_FAR = 84;
const POST_X = 1.12;
const HUD = { strip: '#000000', label: '#9a9a9a', ink: '#ffffff', life: '#ffffff', spent: '#343434' };

export function nightView(state) {
  const view = createView(state);
  return { ...view, camX: state.sim.active ? state.sim.playerX : view.camX };
}

function glow(z) {
  const level = Math.round(255 * Math.max(0.28, Math.min(1, 1.15 - z / POST_FAR)));
  return `rgb(${level}, ${level}, ${level})`;
}

function drawBeam(ctx, view) {
  const reach = projectPoint(view, 34);
  for (const [spread, tone] of [[1.25, '#101010'], [0.8, '#1a1a1a']]) {
    ctx.fillStyle = tone;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 190 * spread, H);
    ctx.lineTo(reach.x - reach.half * spread, reach.y);
    ctx.lineTo(reach.x + reach.half * spread, reach.y);
    ctx.lineTo(W / 2 + 190 * spread, H);
    ctx.closePath();
    ctx.fill();
  }
}

function drawPosts(ctx, view) {
  const first = POST_GAP - (view.scroll % POST_GAP);
  for (let z = first + POST_FAR; z > -3; z -= POST_GAP) {
    for (const side of [-1, 1]) {
      const { x, y, scale } = projectPoint(view, z, side * POST_X);
      const size = Math.max(0.06, scale - 0.06);
      px(ctx, x - 7 * size, y - 74 * size, 14 * size, 74 * size, glow(z));
    }
  }
}

function drawRival(ctx, view, { x: lateral, z }) {
  const { x, y, scale } = projectPoint(view, z, lateral);
  const w = 92 * scale;
  px(ctx, x - w * 0.36, y - w * 0.52, w * 0.72, w * 0.24, '#2c2c2c');
  px(ctx, x - w / 2, y - w * 0.3, w, w * 0.26, '#4c4c4c');
  for (const side of [-1, 1]) px(ctx, x + side * w * 0.36 - w * 0.1, y - w * 0.24, w * 0.2, w * 0.13, '#ffffff');
}

function drawHood(ctx, { sim, phase, blinkPhase }) {
  const lean = sim.steer * 5;
  const tone = phase === 'crash' && blinkPhase ? '#8a8a8a' : '#5a5a5a';
  for (let i = 0; i < 6; i++) px(ctx, W / 2 - 58 - i * 9 + lean, H - 30 + i * 5, 116 + i * 18, 5, i ? '#242424' : tone);
  for (const side of [-1, 1]) px(ctx, W / 2 + side * 78 - 14 + lean, H - 22, 28, 8, '#d0d0d0');
}

export function drawNight(ctx, state, { T = {} } = {}) {
  const view = nightView(state);
  ctx.save();
  px(ctx, 0, 0, W, H, '#000000');
  px(ctx, 0, VIEW_HORIZON_Y, W, 1, '#1c1c1c');
  drawBeam(ctx, view);
  drawPosts(ctx, view);
  const rivals = state.sim.objects.filter((item) => item.kind === 'car' && item.z > -2 && item.z < POST_FAR);
  for (const item of rivals.sort((a, b) => b.z - a.z)) drawRival(ctx, view, item);
  drawHood(ctx, state);
  drawArcadeHud(ctx, state, T, HUD);
  drawArcadeSigns(ctx, state, T, HUD, W / 2);
  ctx.restore();
}

export function drawNightIcon(ctx, x, y, size) {
  px(ctx, x, y, size, size, '#000000');
  for (let i = 0; i < 5; i++) {
    const s = (i + 1) / 5;
    for (const side of [-1, 1]) px(ctx, x + size * (0.5 + side * (0.05 + 0.4 * s) - 0.03 * s), y + size * (0.4 + 0.12 * s), size * 0.07 * s, size * 0.42 * s, '#ffffff');
  }
}
