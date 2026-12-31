import { SHAPES, ring } from './shapes.mjs';
import { createBrush } from './brush.mjs';
import { drawCat, drawMate } from './cats.mjs';

const NEXT_SCALE = [0.92, 0.62, 0.48];

function createView(scene, brush, reduced, pulse) {
  const { w, h } = brush.size;
  const s = Math.max(0.72, Math.min(1.7, w / 430, h / 400));
  const catX = Math.max(158 * s, w * 0.3);
  return {
    brush, reduced, w, h, s, catX,
    lineY: h * 0.74,
    speed: (w - catX) / (scene.beatLen * 4),
    bounce: (o) => (o.state === 'hit' && !reduced ? 1 + 0.18 * pulse : 1),
  };
}

const obstacleX = (o, scene, view) => view.catX + (o.t - scene.now) * view.speed;

function drawLine(scene, view) {
  const { brush, s, w, lineY } = view;
  const peaks = scene.obstacles
    .filter((o) => o.type === 'peak')
    .map((o) => ({ o, x: obstacleX(o, scene, view) }))
    .filter(({ x }) => x > -60 * s && x < w + 60 * s);
  const points = [];
  const step = 15 * s;
  for (let x = -10; x <= w + step; x += step) {
    if (!peaks.some((p) => Math.abs(p.x - x) < 26 * s)) points.push([x, lineY]);
  }
  for (const { o, x } of peaks) {
    const k = o.state === 'miss' ? 0.35 : view.bounce(o);
    points.push(...SHAPES.peak.map(([px, py]) => [x + px * s, lineY + py * s * k]));
  }
  points.sort((a, b) => a[0] - b[0]);
  brush.stroke(points);
}

function drawSparks(x, y, u, count, { brush, reduced, s }) {
  const n = reduced ? Math.ceil(count / 2) : count;
  brush.ctx.globalAlpha = 1 - u;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI * (0.08 + (0.84 * i) / Math.max(1, n - 1));
    const r = (24 + 34 * u) * s;
    brush.stroke([[x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(a) * (r + 11 * s), y + Math.sin(a) * (r + 11 * s)]]);
  }
  brush.ctx.globalAlpha = 1;
}

function drawObstacle(o, scene, view) {
  const { brush, s, w, lineY } = view;
  const x = obstacleX(o, scene, view);
  if (x < -60 * s || x > w + 60 * s) return;
  if (o.type !== 'peak') {
    const missed = o.state === 'miss';
    const k = missed ? 0.6 : view.bounce(o);
    brush.stroke(SHAPES[o.type], { place: (px, py) => [x + px * s, lineY + py * s * k], wobble: missed ? 4 : 1 });
  }
  const age = scene.now - (o.hitAt ?? Infinity);
  if (age >= 0 && age < 0.32) drawSparks(x, lineY - 48 * s, age / 0.32, o.perfect ? 9 : 5, view);
}

function drawCountdown(x, y, left, { brush, s }) {
  if (left >= 1.2) return;
  const r = (34 + Math.max(0, left) * 18) * Math.min(1.2, s);
  brush.ctx.globalAlpha = 0.55;
  brush.stroke(ring(x, y, r, r, 28), { closed: true, wobble: 0.4 });
  brush.ctx.globalAlpha = 1;
}

function drawNext(scene, view) {
  const { brush, s, w, h } = view;
  const next = scene.obstacles.filter((o) => !o.state && o.t > scene.now - 0.13).slice(0, 3);
  const y = h * 0.2;
  const gap = Math.min(92, w * 0.21);
  next.forEach((o, i) => {
    const k = NEXT_SCALE[i] * Math.min(1.2, s);
    const x = w / 2 + (i - 1) * gap;
    const mid = o.type === 'diamond' ? 34 : 21;
    brush.stroke(SHAPES[o.type], { closed: o.type !== 'diamond', place: (px, py) => [x + px * k, y + (py + mid) * k], wobble: 0.6 });
    if (i === 0) drawCountdown(x, y, o.t - scene.now, view);
  });
}

function drawLabel({ label, now }, { brush, reduced, s, w, h }) {
  if (!label || now > label.until || now < label.at - 0.5) return;
  const { ctx } = brush;
  ctx.fillStyle = '#fff';
  ctx.font = `700 ${Math.round(19 * Math.min(1.35, s))}px "Trebuchet MS", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  const rise = reduced ? 0 : Math.min(1, (now - label.at) * 5) * 8;
  ctx.fillText(label.text, w / 2, h * 0.93 - rise + 8);
}

export function createRenderer(canvas, reduced) {
  const brush = createBrush(canvas);

  function draw(scene) {
    const phase = ((scene.beat % 1) + 1) % 1;
    const pulse = Math.exp(-phase * 5);
    const view = createView(scene, brush, reduced, pulse);
    brush.begin(reduced ? 0 : 1 + 2 * pulse, Math.floor(scene.now * 14) * 17);
    drawLine(scene, view);
    for (const o of scene.obstacles) drawObstacle(o, scene, view);
    for (let i = scene.band - 1; i >= 0; i--) drawMate(i, scene, view);
    drawCat(scene, view);
    if (scene.showNext) drawNext(scene, view);
    drawLabel(scene, view);
  }

  return { resize: brush.resize, draw };
}
