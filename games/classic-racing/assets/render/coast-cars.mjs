import { px } from './eight-bit-world.mjs';
import { drawSprite } from './pixel-runs.mjs';
import { CAR_W, CAR_H, HERO_ART, RIVAL_ART } from './coast-car-art.mjs';

const INK = {
  k: '#08080c', n: '#1c1822', g: '#44444e', G: '#80808c', c: '#b4bcc8', W: '#d8dce0', w: '#ffffff',
  U: '#3870a0', u: '#285078', v: '#68b0d8', V: '#b8e8f8',
  e: '#580010', r: '#980010', R: '#e83038', Q: '#ff9890', A: '#b05000', a: '#f09010',
  s: '#f0c098', S: '#b07860', h: '#683808', H: '#987020', y: '#f8e010', Y: '#d89800', z: '#fff8a0',
  i: '#f6ead0', I: '#c4b48c',
  b: '#2860c8', B: '#102878', l: '#88a8f0', p: '#d020a0', P: '#881070', t: '#c8b498', T: '#907c68',
};
const paint = ([o, M, L, D, E]) => ({ ...INK, o, M, L, D, E });
const RED = paint(['#e01828', '#ffc0b0', '#f86058', '#a80c20', '#680414']);
const BRAKING = { ...RED, e: '#c01018', r: '#ff3038', R: '#ff8070', Q: '#ffffff' };

export const TRAFFIC = [
  ['#f8c020', '#fff8c0', '#ffe068', '#c07808', '#704000'],
  ['#2868d8', '#b8d8ff', '#6098f0', '#183c98', '#0c2058'],
  ['#30a890', '#c0f8e0', '#68d0b8', '#187060', '#0c4438'],
  ['#f0f0f8', '#ffffff', '#ffffff', '#b0b8cc', '#707890'],
  ['#8840b0', '#e8b8f8', '#b070d8', '#582080', '#301048'],
].map(paint);

// Shadow falls to the right, like every other shadow on the coast.
function drawShadow(ctx, x, y, scale) {
  px(ctx, x - 48 * scale, y - 7 * scale, 112 * scale, 5 * scale, '#6c6c70');
  px(ctx, x - 50 * scale, y - 3 * scale, 108 * scale, 5 * scale, '#58585e');
}

function drawBody(ctx, x, y, scale, art, inks, finest) {
  drawShadow(ctx, x, y, scale);
  drawSprite(ctx, art, x - (CAR_W / 2) * scale, y - CAR_H * scale, scale, finest, inks);
}

export function drawConvertible(ctx, x, y, { pose = 0, braking = false, scale = 1, wind = 0 } = {}) {
  drawBody(ctx, x, y, scale, HERO_ART[wind][pose + 1], braking ? BRAKING : RED, 1);
}

export function drawTrafficCar(ctx, x, y, scale, color, pose = 0) {
  const model = (color || 0) % TRAFFIC.length;
  drawBody(ctx, x, y, scale, RIVAL_ART[model][pose + 1], TRAFFIC[model], 1);
}
