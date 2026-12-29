import { LIVES, phaseMs } from './game.mjs';
import { INK, RED, WASHI, GOLD, shape, curve, at, label, bigLabel, pillLabel, sheep, oniBust, mikan } from './art.mjs';
import { BOSS_ID } from './microgames.mjs';
import { drawBellMiss, isBellMiss } from './microart-bell.mjs';
import { drawGesture } from './gesture.mjs';
import { rays } from './scenery.mjs';
import { t } from './i18n.mjs';

export function drawHud(c, { layout, game, lang }) {
  c.fillStyle = 'rgba(255, 248, 231, 0.9)';
  c.fillRect(0, 0, layout.w, 70);
  for (let i = 0; i < LIVES; i += 1) {
    c.globalAlpha = i < game.lives ? 1 : 0.2;
    at(c, { x: 26 + i * 37, y: 39, s: 0.76 }, () => mikan(c));
  }
  c.globalAlpha = 1;
  label(c, `○ ${game.won}`, { x: 151, y: 38, size: 24, color: RED, align: 'center' });
  const right = layout.w - 126;
  label(c, t(lang, 'score'), { x: right, y: 22, size: 13, align: 'right' });
  label(c, String(game.score), { x: right, y: 46, size: 24, align: 'right' });
}

function timeColor(left) {
  if (left > 0.5) return GOLD;
  return left > 0.25 ? '#F07A1E' : RED;
}

export function drawTime(c, { layout, game }) {
  const [x, y, w] = layout.time;
  const ms = game.phase === 'act' ? phaseMs(game) - game.t : phaseMs(game);
  const left = game.phase === 'act' ? ms / phaseMs(game) : 1;
  const bar = w - 48;
  shape(c, WASHI, () => c.roundRect(x, y, bar, 34, 14), 5);
  shape(c, timeColor(left), () => c.roundRect(x + 4, y + 4, Math.max(14, (bar - 8) * left), 26, 10), 0);
  if (game.phase === 'act') label(c, String(Math.ceil(ms / 1000)), { x: x + w, y: y + 18, size: 32, align: 'right', color: timeColor(left) });
}

function band(c, height, color) {
  c.fillStyle = color;
  c.fillRect(-500, -height / 2, 1000, height);
}

const orderOf = ({ lang, game }) => t(lang, `order_${game.micro.id}`);
const hintOf = ({ lang, game }) => t(lang, `hint_${game.micro.id}`);

export function drawOrder(c, view) {
  const { layout } = view;
  bigLabel(c, orderOf(view), { x: layout.w / 2, y: layout.orderY, size: 34, width: 330 });
  pillLabel(c, hintOf(view), { x: layout.w / 2, y: layout.orderY + 34, size: 19, width: 330 });
}

function drawMascots(c, { game, now }) {
  sheep(c, { x: -112, y: 118, s: 0.8, mood: 'oops', lost: LIVES - game.lives, bob: Math.sin(now / 40) * 2 });
  at(c, { x: 112, y: 122 - Math.abs(Math.sin(now / 55)) * 14, s: 1.05 }, () => oniBust(c, { laughing: true }));
}

function drawLoss(c, view) {
  const { micro } = view.game;
  if (isBellMiss(micro)) drawBellMiss(c, micro);
  else drawMascots(c, view);
}

const MARK_SPOTS = {
  fukuwarai: { x: -132, y: -128, size: 0.6 },
  koma: { x: -120, y: -60, size: 0.6 },
  daruma: { x: 0, y: 112, size: 0.6 },
};
const MARK_SPOT = { x: 0, y: -62, size: 1 };

function resultMark(c, win) {
  const color = win ? '#FFD84A' : '#FF5A4A';
  [[INK, 34], [color, 21]].forEach(([stroke, width]) => curve(c, stroke, width, () => {
    if (win) {
      c.arc(0, 0, 52, 0, Math.PI * 2);
      return;
    }
    c.moveTo(-42, -42);
    c.lineTo(42, 42);
    c.moveTo(42, -42);
    c.lineTo(-42, 42);
  }));
}

export const OVERLAYS = {
  intro(c, view) {
    const { game, still, layout, micro } = view;
    const { y, band: height, order, hint } = layout.intro;
    const pop = still ? 1 : 1 + 0.5 * Math.max(0, 1 - game.t / 160);
    at(c, { y }, () => band(c, height, RED));
    bigLabel(c, orderOf(view), { x: order[0], y: y + order[1], size: order[2], width: 330, pop });
    pillLabel(c, hintOf(view), { x: hint[0], y: y + hint[1], size: 21, width: 330 });
    drawGesture(c, micro, game.t);
  },
  act(c, { game }) {
    if (game.learned) return;
    c.globalAlpha = 0.6;
    drawGesture(c, game.micro, game.t, true);
    c.globalAlpha = 1;
  },
  result(c, view) {
    const { game, lang, age } = view;
    const win = game.micro.outcome === 'win';
    if (!win) drawLoss(c, view);
    const { size, ...spot } = MARK_SPOTS[game.micro.id] || MARK_SPOT;
    if (!win || game.micro.id !== BOSS_ID) at(c, { ...spot, s: size * Math.min(1, 0.6 + age / 200) }, () => resultMark(c, win));
    at(c, { y: 36 }, () => band(c, 58, 'rgba(43, 35, 32, 0.82)'));
    bigLabel(c, t(lang, `why_${game.micro.why}`), { x: 0, y: 36, size: 40, width: 330 });
  },
  speed(c, { game, lang, now, still }) {
    if (!still) rays(c, now);
    const pop = still ? 1 : 1 + 0.07 * Math.sin(now / 60);
    band(c, 170, 'rgba(43, 35, 32, 0.82)');
    bigLabel(c, t(lang, 'speed'), { x: 0, y: -18, size: 72, width: 330, color: '#FFD84A', pop });
    bigLabel(c, '▶'.repeat(game.level), { x: 0, y: 48, size: 34, width: 330 });
  },
};
