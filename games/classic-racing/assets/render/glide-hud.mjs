import { levelProgress } from '../eras.mjs';
import { trickCue } from '../tricks.mjs';
import { rpmOf } from './coast-hud.mjs';

const ROUND = '"Arial Rounded MT Bold", "Trebuchet MS", Arial, sans-serif';
const THIN = '"Segoe UI", "Helvetica Neue", system-ui, sans-serif';

export function readout(state, T) {
  const { share, text: goal } = levelProgress(state);
  return {
    speed: Math.round(state.sim.speed),
    share,
    goal,
    score: String(Math.min(9999, state.score)),
    label: T.score || 'SCORE',
    lives: state.lives,
    coins: `●${state.pickups}`,
    boost: state.sim.boost > 0,
    nitro: state.sim.nitro,
    cells: state.sim.cfg.NITRO?.full || 0,
    cue: trickCue(state, T),
    drift: state.sim.driftShow > 0 ? `DRIFT +${state.sim.driftPaid}` : '',
  };
}

function write(ctx, text, x, y, { size, font = THIN, weight = 700, color = '#ffffff', align = 'left', edge = '', max = 150 }) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  if (edge) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = size * 0.26;
    ctx.strokeStyle = edge;
    ctx.strokeText(text, x, y, max);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y, max);
}

function arc(ctx, [x, y, radius], from, to, width, color) {
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, from, to);
  ctx.stroke();
}

function dots(ctx, count, { x, y, gap, radius, on, off }) {
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < count ? on : off;
    ctx.beginPath();
    ctx.arc(x + i * gap, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

const FROM = Math.PI * 0.75;
const SWEEP = Math.PI * 1.5;

function needle(ctx, [x, y, radius], turn) {
  const angle = FROM + SWEEP * turn;
  ctx.fillStyle = '#ff4a2c';
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  ctx.lineTo(x + Math.cos(angle + 1.6) * 5, y + Math.sin(angle + 1.6) * 5);
  ctx.lineTo(x + Math.cos(angle - 1.6) * 5, y + Math.sin(angle - 1.6) * 5);
  ctx.fill();
  arc(ctx, [x, y, 3], 0, 6.3, 6, '#ffffff');
}

export function drawAnalogHud(ctx, info) {
  const edge = '#1c3a78';
  const dial = [388, 262, 42];
  arc(ctx, [388, 262, 24], 0, 6.3, 48, 'rgba(18, 36, 84, 0.62)');
  arc(ctx, dial, FROM, FROM + SWEEP, 7, '#ffffff');
  arc(ctx, dial, FROM + SWEEP * 0.8, FROM + SWEEP, 7, '#ff5a3c');
  needle(ctx, [388, 262, 36], rpmOf(info.speed));
  write(ctx, String(info.speed), 388, 288, { size: 21, font: ROUND, color: info.boost ? '#7df4ff' : '#ffe14d', edge, align: 'center' });
  write(ctx, 'km/h', 388, 305, { size: 11, font: ROUND, edge, align: 'center' });
  write(ctx, info.label, 12, 17, { size: 13, font: ROUND, color: '#ffe14d', edge, max: 60 });
  write(ctx, info.score, 12, 38, { size: 24, font: ROUND, edge });
  write(ctx, info.goal, 220, 22, { size: 24, font: ROUND, color: '#ffe14d', edge, align: 'center' });
  dots(ctx, info.lives, { x: 382, y: 20, gap: 21, radius: 8, on: '#ff4a5c', off: 'rgba(18, 36, 84, 0.5)' });
  write(ctx, info.coins, 432, 44, { size: 15, font: ROUND, color: '#ffe14d', edge, align: 'right' });
  write(ctx, info.drift, 220, 72, { size: 26, font: ROUND, color: '#ffb02c', edge, align: 'center', max: 220 });
}

function riskCells(ctx, { cells, nitro, boost }) {
  for (let i = 0; i < cells; i++) {
    ctx.fillStyle = boost || i < nitro ? '#ffcf7a' : 'rgba(160, 200, 255, 0.25)';
    ctx.fillRect(282 + i * 20, 296, 16, 5);
  }
}

export function drawArcHud(ctx, info) {
  const cyan = info.boost ? '#ffffff' : '#5fe6ff';
  const dial = [380, 262, 46];
  arc(ctx, dial, FROM, FROM + SWEEP, 2, 'rgba(160, 200, 255, 0.35)');
  arc(ctx, dial, FROM, FROM + SWEEP * rpmOf(info.speed), 3.5, cyan);
  arc(ctx, [380, 262, 52], FROM + SWEEP * 0.84, FROM + SWEEP, 1.5, '#ff5a7a');
  write(ctx, String(info.speed), 380, 260, { size: 32, weight: 300, align: 'center' });
  write(ctx, 'km/h', 380, 283, { size: 11, weight: 400, color: '#b8d4ff', align: 'center' });
  write(ctx, info.label, 14, 16, { size: 11, weight: 600, color: '#8fc8ff' });
  write(ctx, info.score, 14, 36, { size: 24, weight: 300 });
  write(ctx, info.goal, 220, 18, { size: 17, weight: 400, align: 'center' });
  ctx.fillStyle = 'rgba(160, 200, 255, 0.3)';
  ctx.fillRect(160, 32, 120, 2);
  ctx.fillStyle = cyan;
  ctx.fillRect(160, 32, 120 * info.share, 2);
  dots(ctx, info.lives, { x: 394, y: 17, gap: 15, radius: 4.5, on: '#ff5a7a', off: 'rgba(160, 200, 255, 0.25)' });
  write(ctx, info.coins, 430, 37, { size: 13, weight: 600, color: '#ffcf7a', align: 'right' });
  riskCells(ctx, info);
  if (info.cue) write(ctx, info.cue.text, 220, 66, { size: 23, weight: 500, color: info.cue.done ? '#7cdcff' : '#ffcf7a', align: 'center', max: 300 });
}

const LIME = '#7cff9c';

function nitroCells(ctx, { nitro, boost, cells }) {
  for (let i = 0; i < cells; i++) {
    ctx.fillStyle = boost || i < nitro ? '#5cc8ff' : 'rgba(120, 200, 255, 0.22)';
    ctx.beginPath();
    ctx.moveTo(300 + i * 13, 306);
    ctx.lineTo(306 + i * 13, 280);
    ctx.lineTo(315 + i * 13, 280);
    ctx.lineTo(309 + i * 13, 306);
    ctx.closePath();
    ctx.fill();
  }
  write(ctx, 'N₂O', 320, 268, { size: 12, weight: 800, color: '#5cc8ff', edge: '#04101c', align: 'center' });
}

export function drawStreetHud(ctx, info) {
  const edge = '#04101c';
  const dial = [392, 268, 40];
  arc(ctx, [392, 268, 22], 0, 6.3, 44, 'rgba(4, 14, 22, 0.66)');
  arc(ctx, dial, FROM, FROM + SWEEP, 4, 'rgba(124, 255, 156, 0.28)');
  arc(ctx, dial, FROM, FROM + SWEEP * rpmOf(info.speed), 5, info.boost ? '#5cc8ff' : LIME);
  arc(ctx, [392, 268, 46], FROM + SWEEP * 0.82, FROM + SWEEP, 2.5, '#ff4a6a');
  write(ctx, String(info.speed), 392, 266, { size: 27, weight: 800, align: 'center', edge });
  write(ctx, 'km/h', 392, 286, { size: 12, weight: 700, color: LIME, align: 'center', edge });
  nitroCells(ctx, info);
  write(ctx, info.label, 12, 16, { size: 13, weight: 800, color: LIME, edge, max: 60 });
  write(ctx, info.score, 12, 37, { size: 24, weight: 800, edge });
  write(ctx, info.goal, 220, 19, { size: 22, weight: 800, align: 'center', edge });
  ctx.fillStyle = 'rgba(4, 14, 22, 0.7)';
  ctx.fillRect(160, 34, 120, 5);
  ctx.fillStyle = LIME;
  ctx.fillRect(160, 34, 120 * info.share, 5);
  dots(ctx, info.lives, { x: 388, y: 17, gap: 19, radius: 6.5, on: '#ff4a6a', off: 'rgba(4, 14, 22, 0.6)' });
  write(ctx, info.coins, 432, 38, { size: 14, weight: 800, color: '#ffcf4a', align: 'right', edge });
  if (info.cue) write(ctx, info.cue.text, 220, 72, { size: info.cue.done ? 27 : 20, weight: 900, color: info.cue.done ? '#7cdcff' : '#ffe14d', align: 'center', max: 300, edge });
  else write(ctx, info.drift, 220, 72, { size: 24, weight: 900, color: '#ffcf4a', align: 'center', max: 220, edge });
}

export function drawFloatingHud(ctx, info) {
  ctx.shadowColor = 'rgba(40, 24, 16, 0.55)';
  ctx.shadowBlur = 6;
  write(ctx, String(info.speed), 402, 288, { size: 46, weight: 200, align: 'right' });
  write(ctx, 'km/h', 407, 298, { size: 11, weight: 500, max: 30 });
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fillRect(312, 312, 118, 1.5);
  ctx.fillStyle = info.boost ? '#ffd68a' : '#ffffff';
  ctx.fillRect(312, 311.5, 118 * rpmOf(info.speed), 2.5);
  write(ctx, info.goal, 18, 20, { size: 19, weight: 300 });
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fillRect(18, 35, 92, 1.5);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(18, 34.5, 92 * info.share, 2.5);
  write(ctx, info.score, 422, 20, { size: 19, weight: 300, align: 'right' });
  dots(ctx, info.lives, { x: 396, y: 37, gap: 12, radius: 3, on: '#ffffff', off: 'rgba(255, 255, 255, 0.3)' });
  write(ctx, info.drift, 220, 62, { size: 22, weight: 200, align: 'center', max: 220 });
}
