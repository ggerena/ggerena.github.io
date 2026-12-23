import { px } from './eight-bit-world.mjs';

const PALM = [
  '..........aaa......aaaa.........',
  '.....aaaabbbaa...aabbbbaaa......',
  '...aabbbbbbbbaa.aabbbbbbbbaa....',
  '..abbbbcccbbbbaaabbbccccbbbba...',
  '.abbccc..ccbbbbabbbcc...ccbbba..',
  '.abcc..aaaabbbbbbbbaaaa...ccba..',
  'abc..aabbbbbbbdbbbbbbbbaa...cba.',
  'ac..abbbbccccbddbccccbbbba...ca.',
  'c..abbcc...cbdedbc...ccbbba...c.',
  '...abc....cbbdeddbc....ccba.....',
  '..abc.....cb.tdt.bc......cba....',
  '..ac......c..Tt..cb.......ca....',
  '..c..........Tt...c........c....',
];
const PALM_INK = { a: '#80e030', b: '#28a838', c: '#107048', d: '#885020', e: '#e09840', t: '#d09050', T: '#805030' };
const runs = PALM.flatMap((row, y) => [...row.matchAll(/([a-zA-Z])\1*/g)].map((m) => [m.index, y, m[0].length, m[1]]));

export function drawPalm(ctx, x, y, scale, side) {
  const cell = 7 * scale;
  const top = y - 44 * cell;
  for (let i = 0; i < 16; i++) {
    const lean = side * (1 - (i / 15)) ** 2 * -5 * cell;
    const ty = top + (12 + i * 2) * cell;
    px(ctx, x + lean - cell, ty, cell * 2.4, cell * 2 + 1, i % 2 ? '#805030' : '#a06838');
    px(ctx, x + lean - cell, ty, cell, cell * 2 + 1, i % 2 ? '#c08848' : '#e0a860');
  }
  const left = x - side * 5 * cell - 14 * cell;
  for (const [cx, cy, w, key] of runs) {
    const x0 = Math.round(left + cx * cell);
    const y0 = Math.round(top + cy * cell);
    px(ctx, x0, y0, Math.round(left + (cx + w) * cell) - x0, Math.round(top + (cy + 1) * cell) - y0, PALM_INK[key]);
  }
}

export function drawBush(ctx, x, y, scale) {
  for (const [dx, h, w, color] of [[-60, 34, 120, '#107048'], [-46, 48, 70, '#28a838'], [-30, 54, 34, '#80e030'], [14, 40, 30, '#58c838']]) {
    px(ctx, x + dx * scale, y - h * scale, w * scale, h * scale * 0.8, color);
  }
  for (const dx of [-40, -8, 26]) px(ctx, x + dx * scale, y - 30 * scale, 9 * scale, 8 * scale, '#ff60a0');
}

export function drawBoard(ctx, x, y, scale, index) {
  const [back, front] = [['#f03878', '#ffe068'], ['#2060d0', '#ffffff'], ['#f88020', '#fff0b0']][index % 3];
  px(ctx, x - 70 * scale, y - 60 * scale, 8 * scale, 60 * scale, '#606078');
  px(ctx, x + 62 * scale, y - 60 * scale, 8 * scale, 60 * scale, '#606078');
  px(ctx, x - 90 * scale, y - 140 * scale, 180 * scale, 84 * scale, '#ffffff');
  px(ctx, x - 84 * scale, y - 134 * scale, 168 * scale, 72 * scale, back);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 5; k++) {
    const step = 10 * scale;
    px(ctx, x + (-60 + i * 44) * scale + (2 - Math.abs(k - 2)) * step, y - (124 - k * 11) * scale, step * 1.8, 11 * scale + 1, front);
  }
}
