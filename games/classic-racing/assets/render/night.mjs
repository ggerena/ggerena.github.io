import { SCREEN_W as W, SCREEN_H as H } from '../transition.mjs';
import { px } from './eight-bit-world.mjs';
import { VIEW_HORIZON_Y, createView, projectPoint } from './road-projection.mjs';
import { drawArcadeHud, drawArcadeSigns } from './arcade-hud.mjs';

const POST_GAP = 7;
const POST_FAR = 84;
const POST_X = 1.12;
const HUD = { strip: '#000000', label: '#9a9a9a', ink: '#ffffff', life: '#ffffff', spent: '#343434' };
const HOOD = {
  body: '#161616', flash: '#363636', panel: '#444444', flashPanel: '#7c7c7c',
  ridge: '#626262', crease: '#a8a8a8', chrome: '#f4f4f4', shade: '#c8c8c8', lens: '#ededed',
};
export const HOOD_TONES = Object.values(HOOD);
const HOOD_BLINK = { ...HOOD, body: HOOD.flash, panel: HOOD.flashPanel };
// Classic hood silhouette anchored to the bottom 40 px, widest near the driver.
const HOOD_TOP = H - 40;
const HOOD_HW = [52, 62, 74, 88, 104, 120, 138, 156, 172, 188];
const PANEL_HW = [34, 40, 48, 58, 70, 82, 96];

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

function hoodRows(ctx, half, top, tone) {
  const cx = W / 2;
  for (let i = 0; i < half.length; i++) {
    px(ctx, cx - half[i], top + i * 4, half[i] * 2, 4, tone);
  }
}

function hoodStripes(ctx) {
  const cx = W / 2;
  for (let row = 0; row < 8; row++) {
    const outer = 6 + row * 2;
    const inner = 2 + (row >> 1) * 2;
    px(ctx, cx - outer, HOOD_TOP + row * 4, outer * 2, 4, HOOD.ridge);
    px(ctx, cx - inner, HOOD_TOP + row * 4, inner * 2, 4, HOOD.crease);
  }
}

function hoodFenders(ctx) {
  const cx = W / 2;
  for (let row = 1; row < HOOD_HW.length - 1; row++) {
    const x = HOOD_HW[row];
    px(ctx, cx - x + 4, HOOD_TOP + row * 4, 6, 4, HOOD.ridge);
    px(ctx, cx + x - 10, HOOD_TOP + row * 4, 6, 4, HOOD.ridge);
  }
}

function hoodLights(ctx) {
  const cx = W / 2;
  for (let row = 1; row <= 3; row++) {
    const offset = HOOD_HW[row] - 20;
    const backing = row === 2 ? 20 : 16;
    for (const side of [-1, 1]) {
      const x = cx + side * offset;
      px(ctx, x - backing / 2, HOOD_TOP + row * 4, backing, 4, HOOD.shade);
      px(ctx, x - backing / 2 + 3, HOOD_TOP + row * 4, backing - 6, 4, HOOD.lens);
    }
  }
}

function drawHood(ctx, { phase, blinkPhase }) {
  const tones = phase === 'crash' && blinkPhase ? HOOD_BLINK : HOOD;
  const cx = W / 2;
  hoodRows(ctx, HOOD_HW, HOOD_TOP, tones.body);
  hoodRows(ctx, PANEL_HW, HOOD_TOP + 4, tones.panel);
  px(ctx, cx - 40, HOOD_TOP, 80, 4, HOOD.chrome);
  for (const side of [-1, 1]) px(ctx, cx + side * 42 - 6, HOOD_TOP + 4, 12, 4, HOOD.shade);
  hoodStripes(ctx);
  hoodFenders(ctx);
  hoodLights(ctx);
  px(ctx, cx - 160, HOOD_TOP + 32, 320, 4, HOOD.chrome);
  for (const side of [-1, 1]) px(ctx, cx + side * 122 - 8, HOOD_TOP + 36, 16, 4, HOOD.shade);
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
