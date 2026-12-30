import { SCREEN_W as W, isTransitioning } from '../transition.mjs';
import { eraInfo, levelProgress } from '../eras.mjs';
import { formatStr } from '../i18n.mjs';
import { px } from './eight-bit-world.mjs';
import { drawHeart } from './eight-bit.mjs';

const FONT = 'ui-monospace, monospace';
const STRIP_H = 26;

export function write(ctx, value, x, y, { color, size = 15, align = 'left', max = 130, shadow = '#000000' }) {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = shadow;
  ctx.fillText(value, x + 1, y + 1, max);
  ctx.fillStyle = color;
  ctx.fillText(value, x, y, max);
}

function drawFlagCount(ctx, state, T, ink) {
  const { done, total, timed } = levelProgress(state);
  if (timed || !eraInfo(state.era).flags || !T.flagsHud) return false;
  px(ctx, 130, 6, 2, 15, '#ffffff');
  px(ctx, 132, 6, 11, 9, '#ffe100');
  write(ctx, formatStr(T.flagsHud, { done, total, left: total - done }), 149, 14, { color: ink, max: 212 });
  return true;
}

export function drawArcadeHud(ctx, state, T, { strip, label, ink, life, spent }) {
  px(ctx, 0, 0, W, STRIP_H, strip);
  write(ctx, T.score || 'SCORE', 10, 14, { color: label, max: 62 });
  write(ctx, String(Math.min(9999, state.score)).padStart(4, '0'), 78, 14, { color: ink });
  const hunt = drawFlagCount(ctx, state, T, ink);
  if (!hunt) write(ctx, levelProgress(state).text, W / 2, 14, { color: ink, size: 18, align: 'center' });
  if (state.pickups && !hunt) write(ctx, `⚑${state.pickups}`, 352, 14, { color: label, align: 'right', max: 60 });
  for (let i = 0; i < 3; i++) drawHeart(ctx, 372 + i * 19, 8, i < state.lives ? life : spent);
}

function plate(ctx, text, y, { ink, strip }, size = 18) {
  ctx.font = `900 ${size}px ${FONT}`;
  const width = Math.min(W - 24, ctx.measureText(text).width + 28);
  px(ctx, (W - width) / 2, y - size * 0.85, width, size * 1.7, ink);
  px(ctx, (W - width) / 2 + 2, y - size * 0.85 + 2, width - 4, size * 1.7 - 4, strip);
  write(ctx, text, W / 2, y, { color: ink, size, align: 'center', max: W - 44 });
}

export const drawGoalSign = (ctx, text) => plate(ctx, text, 67, { ink: '#ffe14d', strip: '#0c1230' }, 17);

const cueVisible = (state) => state.phase === 'play' && !state.movedOnce && state.cueT < 3.5 && !state.blinkPhase && !isTransitioning(state);

export function drawArcadeSigns(ctx, state, T, inks, x) {
  if (state.phase === 'attract') {
    plate(ctx, T.attractTitle || 'CLASSIC RACING', 110, inks, 26);
    plate(ctx, T.attractSub || '', 152, inks, 13);
    if (!state.blinkPhase) plate(ctx, T.startHint || '', 196, inks, 16);
  } else if (state.phase === 'crash') {
    plate(ctx, T.crash || '', 110, inks, 22);
  } else if (cueVisible(state)) {
    write(ctx, '◄', x - 58, 262, { color: inks.ink, size: 28, align: 'center' });
    write(ctx, '►', x + 58, 262, { color: inks.ink, size: 28, align: 'center' });
  }
}
