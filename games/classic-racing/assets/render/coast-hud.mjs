import { levelProgress } from '../eras.mjs';
import { trickCue } from '../tricks.mjs';
import { px } from './eight-bit-world.mjs';
import { drawHeart } from './eight-bit.mjs';

const FONT = '900 15px ui-monospace, monospace';
const DARK = '#101018';

function outlined(ctx, text, x, y, color, align = 'left', maxWidth = 130) {
  ctx.font = FONT;
  ctx.textAlign = align;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = DARK;
  ctx.strokeText(text, x, y, maxWidth);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y, maxWidth);
}

function pill(ctx, text, x, width, color) {
  px(ctx, x + 2, 8, width, 21, DARK);
  px(ctx, x, 6, width, 21, '#fbfbfb');
  px(ctx, x + 2, 8, width - 4, 17, color);
  ctx.font = FONT;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fbfbfb';
  ctx.fillText(text, x + width / 2, 17, width - 10);
}

// Seven segments per digit: x, y, w, h in a 12 x 20 box.
const SEGMENTS = [[2, 0, 8, 3], [9, 2, 3, 7], [9, 11, 3, 7], [2, 17, 8, 3], [0, 11, 3, 7], [0, 2, 3, 7], [2, 8, 8, 3]];
const DIGITS = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111];

export function drawDigit(ctx, digit, x, y, color) {
  SEGMENTS.forEach(([dx, dy, w, h], i) => {
    if (DIGITS[digit] & (1 << i)) px(ctx, x + dx + Math.round((20 - dy) / 6), y + dy, w, h, color);
  });
}

const GEARS = [0, 80, 135, 190, 250, 310];

export const gearOf = (speed) => {
  const gear = GEARS.findIndex((top) => speed < top);
  return gear < 0 ? GEARS.length - 1 : Math.max(1, gear);
};

export function rpmOf(speed) {
  const gear = gearOf(speed);
  const low = GEARS[gear - 1];
  return Math.min(1, 0.35 + (0.65 * (speed - low)) / (GEARS[gear] - low));
}

const BARS = 16;

function drawRpm(ctx, speed) {
  const lit = Math.round(rpmOf(speed) * BARS);
  px(ctx, 8, 305, BARS * 6 + 2, 10, DARK);
  for (let i = 0; i < BARS; i++) {
    const color = i > 13 ? '#fb2808' : i > 9 ? '#61e36a' : '#d3e3f3';
    px(ctx, 10 + i * 6, 307, 4, 6, i < lit ? color : '#48485a');
  }
}

function drawSpeed(ctx, speed, boosting) {
  [...String(speed).padStart(3, ' ')].forEach((char, i) => {
    if (char === ' ') return;
    drawDigit(ctx, Number(char), 12 + i * 17, 284, DARK);
    drawDigit(ctx, Number(char), 10 + i * 17, 282, boosting ? '#30f0ff' : '#fb2808');
  });
  outlined(ctx, 'km/h', 66, 294, '#fbba59', 'left', 36);
  drawRpm(ctx, speed);
}

// Nitro bottles left in this level.
function drawBottles(ctx, { cfg, tricks }) {
  for (let i = 0; i < cfg.CHARGES; i++) {
    const left = 124 + i * 14;
    px(ctx, left, 296, 10, 19, DARK);
    px(ctx, left + 3, 292, 4, 4, DARK);
    px(ctx, left + 2, 298, 6, 15, i < cfg.CHARGES - tricks ? '#30f0ff' : '#48485a');
  }
}

export function drawCoastHud(ctx, state, T) {
  ctx.textBaseline = 'middle';
  pill(ctx, T.score || 'SCORE', 8, 58, '#b200a2');
  outlined(ctx, String(Math.min(9999, Math.max(0, state.score))), 72, 17, '#fbfbfb', 'left', 48);
  pill(ctx, T.progress || 'PROGRESS', 132, 88, '#00a884');
  outlined(ctx, levelProgress(state).text, 278, 17, '#ffff30', 'right');
  for (let i = 0; i < 3; i++) drawHeart(ctx, 304 + i * 18, 10, i < state.lives ? '#f30030' : '#184878');
  drawSpeed(ctx, Math.round(state.sim.speed), state.sim.boost > 0);
  drawBottles(ctx, state.sim);
  const cue = trickCue(state, T);
  if (cue) outlined(ctx, cue.text, 220, 52, cue.done ? '#30f0ff' : '#ffff30', 'center');
  outlined(ctx, T.era16 || 'COAST', 430, 307, '#f3f300', 'right');
}
