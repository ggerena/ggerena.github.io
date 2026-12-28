// Brushed metal scoreboard: gold progress, silver position, rev counter with red zone and speed in km/h.
import { levelProgress } from '../eras.mjs';
import { trickCue } from '../tricks.mjs';
import { APEX_CFG, OVAL_CFG, curveNow } from '../road-sim.mjs';
import { formatStr } from '../i18n.mjs';
import { drawHeart } from './eight-bit.mjs';
import { drawDigit, rpmOf } from './coast-hud.mjs';

const BIG = '900 27px "Arial Black", "Arial Bold", Arial, sans-serif';
const LABEL = '900 13px "Arial Black", "Arial Bold", Arial, sans-serif';
const GOLD = ['#fff6b8', '#f0b820', '#a86808', '#ffe070'];
const SILVER = ['#ffffff', '#b8c0cc', '#687080', '#f0f4fa'];
const FIRE = ['#fff8a0', '#ffc818', '#e84010', '#ffd048'];
const INK = '#14141c';

function metal(ctx, colors, top, height) {
  const paint = ctx.createLinearGradient(0, top, 0, top + height);
  colors.forEach((color, i) => paint.addColorStop([0, 0.45, 0.62, 1][i], color));
  return paint;
}

function text(ctx, value, x, y, { font = LABEL, fill, align = 'left', max = 130, edge = 3 }) {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.lineJoin = 'round';
  ctx.lineWidth = edge;
  ctx.strokeStyle = INK;
  ctx.strokeText(value, x, y, max);
  ctx.fillStyle = fill;
  ctx.fillText(value, x, y, max);
}

function plate(ctx, label, value, [x, width], colors, ink) {
  ctx.fillStyle = metal(ctx, ['#f8f8fc', '#a0a4ac', '#686c74', '#d8dce4'], 5, 13);
  ctx.fillRect(x, 5, width, 13);
  text(ctx, label, x + width / 2, 12, { fill: ink, align: 'center', max: width - 6, edge: 2 });
  text(ctx, value, x + width / 2, 34, { font: BIG, fill: metal(ctx, colors, 23, 22), align: 'center', max: width + 14, edge: 4 });
}

const DIAL = { x: 392, y: 272, radius: 40 };
const DIAL_FROM = Math.PI * 0.72;
const DIAL_SPAN = Math.PI * 1.32;
const MARKS = 20;

function ray(ctx, turn, from, to) {
  const angle = DIAL_FROM + DIAL_SPAN * turn;
  ctx.beginPath();
  ctx.moveTo(DIAL.x + Math.cos(angle) * from, DIAL.y + Math.sin(angle) * from);
  ctx.lineTo(DIAL.x + Math.cos(angle) * to, DIAL.y + Math.sin(angle) * to);
  ctx.stroke();
}

function drawDial(ctx, speed) {
  const { x, y, radius } = DIAL;
  ctx.fillStyle = 'rgba(12, 14, 28, 0.42)';
  ctx.beginPath();
  ctx.arc(x, y, radius + 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f01010';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(x, y, radius - 4, DIAL_FROM + DIAL_SPAN * 0.8, DIAL_FROM + DIAL_SPAN);
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  for (let i = 0; i <= MARKS; i++) {
    ctx.lineWidth = i % 2 ? 1 : 2.6;
    ray(ctx, i / MARKS, radius - (i % 2 ? 6 : 10), radius);
  }
  ctx.lineWidth = 2.4;
  ray(ctx, rpmOf(speed), -6, radius - 5);
}

function drawSpeed(ctx, speed, hot) {
  [...String(speed).padStart(3, ' ')].forEach((char, i) => {
    if (char === ' ') return;
    drawDigit(ctx, Number(char), 341 + i * 16, 293, INK);
    drawDigit(ctx, Number(char), 340 + i * 16, 292, hot ? '#30f0ff' : '#e8f020');
  });
  text(ctx, 'km/h', 432, 304, { fill: '#ffffff', align: 'right', max: 40 });
}

const MAP = [[8, 40], [8, 22], [20, 14], [17, 4], [26, 0], [52, 10], [54, 16], [40, 20], [36, 28], [58, 27], [62, 34], [50, 42], [8, 40]];
const OVAL_MAP = [[30, 42], [54, 42], [66, 34], [67, 20], [58, 10], [40, 12], [24, 6], [10, 12], [4, 26], [12, 38], [30, 42]];

function mapPoint(MAP, share) {
  const legs = MAP.slice(1).map(([x, y], i) => Math.hypot(x - MAP[i][0], y - MAP[i][1]));
  const loop = legs.reduce((sum, leg) => sum + leg, 0);
  let left = share * loop;
  const i = legs.findIndex((leg) => (left -= leg) <= 0);
  const [from, to] = [MAP[Math.max(0, i)], MAP[Math.max(0, i) + 1]];
  const t = 1 + left / legs[Math.max(0, i)];
  return from.map((v, k) => v + (to[k] - v) * t);
}

// Speedway gauge: a blue panel with a climbing bar graph and the speed in big yellow figures.
const BARS = 12;

function drawPanel(ctx, speed, hot) {
  ctx.fillStyle = '#1030a0';
  ctx.fillRect(322, 254, 112, 56);
  ctx.fillStyle = '#ffd018';
  ctx.fillRect(322, 254, 112, 3);
  const lit = Math.round(rpmOf(speed) * BARS);
  for (let i = 0; i < BARS; i++) {
    ctx.fillStyle = i >= lit ? '#0c1c60' : i > 9 ? '#ff3020' : '#40e060';
    ctx.fillRect(328 + i * 8.5, 276 - i, 6, 4 + i);
  }
  text(ctx, String(speed), 392, 297, { font: BIG, fill: hot ? '#30f0ff' : '#ffe040', align: 'right', max: 66, edge: 4 });
  text(ctx, 'km/h', 430, 302, { fill: '#ffffff', align: 'right', max: 34 });
}

function drawClock(ctx, speed, hot) {
  drawDial(ctx, speed);
  drawSpeed(ctx, speed, hot);
}

export const RIDGE_BOARD = { cfg: APEX_CFG, map: MAP, badge: 'era32', plates: '#f01820', gauge: drawClock };
export const OVAL_BOARD = { cfg: OVAL_CFG, map: OVAL_MAP, badge: 'eraOval', plates: '#ffe060', gauge: drawPanel };

function drawMap(ctx, sim, { cfg, map }) {
  const [left, top] = [8, 50];
  for (const [width, color] of [[4, INK], [2, '#d0dcf0']]) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.beginPath();
    map.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](left + x, top + y));
    ctx.stroke();
  }
  const share = sim.cfg === cfg ? (sim.distance % cfg.track.lap) / cfg.track.lap : 0;
  const [x, y] = mapPoint(map, share);
  ctx.fillStyle = '#ff3010';
  ctx.fillRect(left + x - 3, top + y - 3, 6, 6);
}

const CUE_S = 16;
const HINT = LABEL.replace('13px', '17px');
const YELLOW = '#ffe040';

// The slide is taught until the first one: which way to hold and when to let go.
function lessonOf({ sim, drifts, blinkPhase, phase }, T, { cfg }) {
  if (phase !== 'play' || drifts || !sim.cfg.DRIFT) return '';
  if (sim.drift) return formatStr(T.driftRelease || '{arrow}', { arrow: sim.steer < 0 ? '◄' : '►' });
  const ahead = sim.cfg === cfg ? curveNow(sim, sim.distance + 30) : 0;
  if (sim.time > CUE_S || Math.abs(ahead) < 0.4 || blinkPhase) return '';
  return formatStr(T.driftCue || '{arrow}', { arrow: ahead < 0 ? '◄' : '►' });
}

function noticeOf(state, T, look) {
  const { sim } = state;
  if (sim.driftShow > 0) return { text: `DRIFT +${sim.driftPaid}`, font: BIG, fire: true };
  const trick = trickCue(state, T);
  if (trick) return trick.done ? { text: trick.text, font: BIG, fill: '#30f0ff' } : { text: trick.text, font: HINT, fill: YELLOW };
  return { text: lessonOf(state, T, look), font: HINT, fill: YELLOW };
}

function drawNotice(ctx, state, T, look) {
  const notice = noticeOf(state, T, look);
  if (!notice.text) return;
  text(ctx, notice.text, 220, 74, { font: notice.font, fill: notice.fire ? metal(ctx, FIRE, 63, 22) : notice.fill, align: 'center', max: 300, edge: 5 });
}

export function drawApexHud(ctx, state, T, look = RIDGE_BOARD) {
  const { sim, score, lives, pickups } = state;
  const level = levelProgress(state);
  const speed = Math.round(sim.speed);
  ctx.textBaseline = 'middle';
  text(ctx, T.score || 'SCORE', 8, 12, { fill: '#f01820', max: 44, edge: 2 });
  text(ctx, String(Math.min(9999, score)), 56, 12, { fill: '#ffffff', max: 50 });
  for (let i = 0; i < 3; i++) drawHeart(ctx, 8 + i * 17, 26, i < lives ? '#f01830' : '#283858');
  plate(ctx, T.progress || 'PROGRESS', level.text, [122, 94], GOLD, look.plates);
  const [label, value] = level.timed ? [T.passes || 'PASSED', level.passes] : [T.position || 'POSITION', level.total - level.done + 1];
  plate(ctx, label, String(value), [232, 94], SILVER, look.plates);
  text(ctx, `●${pickups}`, 432, 12, { fill: '#ffd23f', align: 'right', max: 60 });
  text(ctx, T[look.badge] || '32 BIT', 432, 30, { fill: '#c8e0ff', align: 'right', max: 92 });
  drawMap(ctx, sim, look);
  look.gauge(ctx, speed, sim.boost > 0);
  drawNotice(ctx, state, T, look);
}
