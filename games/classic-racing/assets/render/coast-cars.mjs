import { px } from './eight-bit-world.mjs';

const CONVERTIBLE = [
  [0, -51, 13, 20, 13, 'k'], [0, 31, 13, 20, 13, 'k'], [0, -47, 9, 12, 4, 'g'], [0, 35, 9, 12, 4, 'g'],
  [0, -32, 12, 64, 7, 'n'], [0, -22, 9, 7, 4, 'c'], [0, 15, 9, 7, 4, 'c'],
  [2, -31, 55, 62, 3, 'c'], [2, -31, 52, 3, 14, 'c'], [2, 28, 52, 3, 14, 'c'], [2, -28, 52, 56, 12, 'v'], [2, -22, 51, 16, 3, 'V'],
  [2, -21, 56, 12, 5, 'w'], [2, -22, 52, 14, 3, 'W'], [2, -20, 49, 10, 7, 's'],
  [2, 9, 57, 13, 8, 'h'], [2, 8, 53, 4, 12, 'h'], [2, 12, 50, 8, 7, 's'], [2, 19, 52, 4, 10, 'h'],
  [2, -27, 45, 22, 9, 'n'], [2, 5, 45, 22, 9, 'n'], [2, -25, 44, 18, 2, 'g'], [2, 7, 44, 18, 2, 'g'],
  [1, -43, 40, 86, 7, 'D'], [1, -41, 40, 82, 2, 'L'], [1, -17, 38, 34, 1, 'n'], [1, -17, 36, 34, 1, 'n'], [1, -17, 34, 34, 1, 'n'],
  [0, -50, 34, 100, 6, 'o'], [0, -48, 34, 96, 2, 'L'],
  [0, -52, 28, 104, 18, 'o'], [0, -48, 27, 96, 10, 'n'], [0, -46, 26, 24, 7, 'r'], [0, 22, 26, 24, 7, 'r'],
  [0, -46, 26, 24, 2, 'R'], [0, 22, 26, 24, 2, 'R'], [0, -20, 25, 40, 1, 'g'], [0, -20, 22, 40, 1, 'g'],
  [0, -52, 16, 104, 2, 'D'], [0, -11, 17, 22, 6, 'y'], [0, -8, 15, 16, 2, 'n'],
];

const COUPE = [
  [0, -48, 12, 18, 12, 'k'], [0, 30, 12, 18, 12, 'k'], [0, -30, 11, 60, 6, 'n'],
  [2, -27, 52, 54, 3, 'L'], [2, -31, 49, 62, 14, 'o'], [2, -26, 47, 52, 11, 'v'], [2, -22, 46, 14, 3, 'V'],
  [1, -42, 36, 84, 6, 'o'], [1, -40, 36, 80, 2, 'L'],
  [0, -49, 30, 98, 19, 'o'], [0, -47, 30, 94, 2, 'L'], [0, -45, 25, 18, 7, 'r'], [0, 27, 25, 18, 7, 'r'],
  [0, -45, 25, 6, 7, 'a'], [0, 39, 25, 6, 7, 'a'], [0, -24, 25, 48, 7, 'D'], [0, -10, 24, 20, 6, 'w'], [0, -49, 14, 98, 3, 'D'],
];

const VAN = [
  [0, -44, 12, 16, 12, 'k'], [0, 28, 12, 16, 12, 'k'], [0, -28, 11, 56, 6, 'n'],
  [1, -42, 78, 84, 4, 'L'], [1, -45, 74, 90, 44, 'o'], [1, -37, 69, 74, 20, 'v'], [1, -33, 67, 20, 4, 'V'], [1, -1, 69, 2, 20, 'o'],
  [0, -46, 40, 92, 5, 'w'], [0, -46, 35, 92, 23, 'o'], [0, -44, 32, 9, 11, 'r'], [0, 35, 32, 9, 11, 'r'],
  [0, -11, 26, 22, 7, 'w'], [0, -47, 16, 94, 5, 'c'],
];

const INK = {
  k: '#101018', g: '#505060', n: '#20182a', c: '#c8d0e0', v: '#58a8d8', V: '#c8f0ff', w: '#ffffff', W: '#d0d0e0',
  s: '#f0b080', h: '#682c18', r: '#d01838', R: '#ff7088', y: '#ffe068', a: '#ffa020',
};
const paint = (o, L, D) => ({ ...INK, o, L, D });
const RED = paint('#e01828', '#ff7060', '#980c28');
const BRAKING = { ...RED, r: '#ff5060', R: '#ffe0d0' };
export const TRAFFIC = [
  [COUPE, paint('#f8c020', '#fff080', '#b06808')], [COUPE, paint('#2868d8', '#80b8ff', '#183880')],
  [VAN, paint('#30a890', '#90e8d0', '#187060')], [COUPE, paint('#f0f0f8', '#ffffff', '#9098b0')],
  [COUPE, paint('#8840b0', '#d090f0', '#502070')],
];

function drawBody(ctx, x, y, scale, pose, [shape, ink]) {
  px(ctx, x - 50 * scale, y - 2 * scale, 100 * scale, 5 * scale, '#484858');
  if (pose) {
    const side = pose > 0 ? x + 44 * scale : x - 60 * scale;
    px(ctx, side, y - 34 * scale, 16 * scale, 24 * scale, ink.D);
    px(ctx, side, y - 34 * scale, 16 * scale, 2 * scale, ink.o);
    px(ctx, side + 3 * scale, y - 15 * scale, 12 * scale, 13 * scale, ink.k);
  }
  for (const [layer, left, top, w, h, key] of shape) {
    const x0 = Math.round(x + (left + pose * layer * 5) * scale);
    const y0 = Math.round(y - top * scale);
    px(ctx, x0, y0, Math.round(x + (left + w + pose * layer * 5) * scale) - x0, Math.round(y - (top - h) * scale) - y0, ink[key]);
  }
}

export function drawConvertible(ctx, x, y, { pose = 0, braking = false, scale = 1 } = {}) {
  drawBody(ctx, x, y, scale, pose, [CONVERTIBLE, braking ? BRAKING : RED]);
}

export function drawTrafficCar(ctx, x, y, scale, color, pose = 0) {
  drawBody(ctx, x, y, scale, pose, TRAFFIC[(color || 0) % TRAFFIC.length]);
}
