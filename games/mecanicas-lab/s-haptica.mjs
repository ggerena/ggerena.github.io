import { PAD, TAU, clamp, lerp, dist, rand, stackEllipse, glow, drawLabel, hsl, mechanic } from './render25d.mjs';
import { touchPair, area } from './s-util.mjs';

const HALF = 46;
const OPEN_HOLD = 0.25;
const DOUBLE_TAP = 450;

const makeBoxes = (env) => ({
  env,
  drag: { on: false, x: 0, y: 0, t0: 0 },
  boxes: [],
  gem: 0,
  over: -1,
  beat: 0,
  lastUp: 0,
  held: 0,
  clock: 0,
  reveal: 0,
  score: 0,
});

const layoutBoxes = (s) => {
  const { cx, cy } = area(s.env);
  const dx = Math.min(s.env.size.w * 0.25, 110);
  const dy = Math.min(s.env.size.h * 0.17, 120);
  return [-1, 1].flatMap((r) => [-1, 1].map((c) => ({ x: cx + c * dx, y: cy + r * dy, pulse: 0, wrong: 0, open: 0 })));
};

const newRound = (s) => {
  s.gem = Math.floor(Math.random() * 4);
  s.boxes.forEach((b) => Object.assign(b, { pulse: 0, wrong: 0, open: 0 }));
  s.over = -1;
};

const resetBoxes = (s) => {
  s.boxes = layoutBoxes(s);
  Object.assign(s, { score: 0, reveal: 0, held: 0, beat: 0 });
  s.drag.on = false;
  newRound(s);
};

const boxAt = (s, x, y) => s.boxes.findIndex((b) => Math.abs(b.x - x) < HALF && Math.abs(b.y - y) < HALF);

const touchBox = (s, p) => {
  const i = boxAt(s, p.x, p.y);
  if (i !== s.over) Object.assign(s, { over: i, held: 0, beat: 0 });
  Object.assign(s.drag, { on: true, x: p.x, y: p.y });
};

const downBoxes = (s, p) => {
  s.drag.t0 = performance.now();
  touchBox(s, p);
};

const openBox = (s, i) => {
  const box = s.boxes[i];
  if (i !== s.gem) {
    box.wrong = 0.5;
    s.env.audio.tone(150, 0.2, { type: 'square', vol: 0.06 });
    return;
  }
  box.open = 1;
  s.reveal = 1.1;
  s.score++;
  s.env.fx.burst(box.x, box.y, 30, 150, 230, 0.8);
  s.env.audio.chord(s.score, 4);
};

const upBoxes = (s, p) => {
  const i = boxAt(s, p.x, p.y);
  const now = performance.now();
  const dbl = now - s.lastUp < DOUBLE_TAP;
  s.lastUp = now;
  s.drag.on = false;
  s.over = -1;
  if (i >= 0 && s.reveal <= 0 && (s.held >= OPEN_HOLD || dbl)) openBox(s, i);
};

const heatOf = (s, i) => (i === s.gem ? 1 : 0.22);

const buzz = (s, dt) => {
  s.held += dt;
  s.beat -= dt;
  if (s.beat > 0) return;
  const heat = heatOf(s, s.over);
  s.env.sensors.haptic.pulse(heat > 0.5 ? 70 : 12);
  s.beat = lerp(0.85, 0.17, heat);
  s.boxes[s.over].pulse = 0.4 + heat * 0.6;
};

const updateBoxes = (s, dt) => {
  s.clock += dt;
  if (s.over >= 0 && s.reveal <= 0) buzz(s, dt);
  s.boxes.forEach((b) => Object.assign(b, { pulse: Math.max(0, b.pulse - dt * 3), wrong: Math.max(0, b.wrong - dt) }));
  if (s.reveal > 0 && (s.reveal -= dt) <= 0) newRound(s);
};

const drawCube = (g, b, i, s) => {
  const spin = Math.sin(s.clock * 0.9 + i) * 0.35;
  const sc = 1 + b.pulse * 0.12 + Math.sin(b.wrong * 40) * (b.wrong > 0 ? 0.05 : 0);
  g.save();
  g.translate(b.x, b.y);
  g.scale(sc, sc * 0.82);
  g.rotate(spin);
  for (let k = 0; k < 6; k++) {
    g.fillStyle = hsl(i === s.over ? 190 : 250, 60, 22 + k * 6, 1);
    g.fillRect(-HALF * 0.8, -HALF * 0.8 - k * 2, HALF * 1.6, HALF * 1.6);
  }
  g.strokeStyle = hsl(200, 90, 70, 0.4 + b.pulse * 0.5);
  g.lineWidth = 2;
  g.strokeRect(-HALF * 0.8, -HALF * 0.8 - 10, HALF * 1.6, HALF * 1.6);
  g.restore();
};

const drawBoxes = (s, g) => {
  s.boxes.forEach((b, i) => {
    drawCube(g, b, i, s);
    if (b.pulse > 0.05) glow(g, b.x, b.y, 80, i === s.gem ? 50 : 210, b.pulse * 0.4);
    if (b.open > 0 || (s.reveal > 0 && i === s.gem)) stackEllipse(g, { x: b.x, y: b.y - 18, rx: 14, layers: 6, hue: 50, taper: 0.5 });
  });
  const live = s.env.sensors.haptic.supported;
  drawLabel(g, live ? 'mantén el dedo sobre cada caja: la gema vibra fuerte' : 'sin vibración: mira el pulso · mantén y suelta', s.env.size.w / 2, s.env.size.h - 16, 0.6);
};

export const createLatido = (env) =>
  mechanic('Mantén el dedo sobre cada caja: la que guarda la gema late más fuerte. Suelta o toca 2 veces para abrir', makeBoxes(env), {
    reset: resetBoxes,
    down: downBoxes,
    move: touchBox,
    up: upBoxes,
    update: updateBoxes,
    draw: drawBoxes,
    status: (s) => `Gemas ${s.score}`,
  });

const RING_MIN = 28;
const RING_MAX = 150;
const FALL = 70;
const TOLERANCE = 0.26;

const rotGap = (a, b) => {
  const d = Math.abs(a - b) % Math.PI;
  return Math.min(d, Math.PI - d);
};

const makePortal = (env) => ({
  env,
  drag: { on: false, x: 0, y: 0 },
  ring: { r: 70, rot: 0 },
  shapes: [],
  spawn: 0,
  fit: 0,
  flash: 0,
  score: 0,
});

const portalAt = (s) => ({ x: s.env.size.w / 2, y: s.env.size.h * 0.68 });

const resetPortal = (s) => {
  Object.assign(s, { shapes: [], spawn: 0.5, fit: 0, flash: 0, score: 0 });
  Object.assign(s.ring, { r: 70, rot: 0 });
  s.drag.on = false;
};

const dragPortal = (s, p) => {
  Object.assign(s.drag, { on: true, x: p.x, y: p.y });
};

const readRing = (s) => {
  const pair = touchPair(s.env);
  if (pair) return { r: dist(pair[0].x, pair[0].y, pair[1].x, pair[1].y) / 2, rot: Math.atan2(pair[1].y - pair[0].y, pair[1].x - pair[0].x) };
  if (!s.drag.on) return null;
  const c = portalAt(s);
  return { r: dist(c.x, c.y, s.drag.x, s.drag.y), rot: Math.atan2(s.drag.y - c.y, s.drag.x - c.x) };
};

const errOf = (s, shape) => Math.abs(s.ring.r - shape.r) / shape.r + (rotGap(s.ring.rot, shape.rot) / (Math.PI / 2)) * 0.5;

const fitOf = (s, shape) => (errOf(s, shape) <= TOLERANCE ? 1 : 0);

const settle = (s, shape) => {
  const ok = fitOf(s, shape) === 1;
  const c = portalAt(s);
  s.flash = ok ? 1 : -1;
  s.score += ok ? 1 : 0;
  s.env.fx.burst(c.x, c.y, ok ? 28 : 8, ok ? 160 : 0, 200, 0.6);
  if (ok) s.env.audio.chord(s.score, 3);
};

const updatePortal = (s, dt) => {
  const input = readRing(s);
  if (input) {
    s.ring.r = lerp(s.ring.r, clamp(input.r, RING_MIN, RING_MAX), Math.min(1, dt * 14));
    s.ring.rot = input.rot;
  }
  s.spawn -= dt;
  if (s.spawn <= 0) {
    s.shapes.push({ y: PAD + 10, r: rand(40, 120), rot: rand(0, Math.PI) });
    s.spawn = 3.6;
  }
  const line = portalAt(s).y;
  s.shapes.forEach((sh) => (sh.y += FALL * dt));
  s.shapes.filter((sh) => sh.y >= line).forEach((sh) => settle(s, sh));
  s.shapes = s.shapes.filter((sh) => sh.y < line);
  s.fit = s.shapes.length ? fitOf(s, s.shapes[0]) : 0;
  s.flash *= 0.93;
};

const ellipsePath = (g, x, y, r, rot) => {
  g.beginPath();
  g.ellipse(x, y, r, r * 0.55, rot, 0, TAU);
};

const drawPortal = (s, g) => {
  const c = portalAt(s);
  for (const sh of s.shapes) {
    g.fillStyle = 'rgba(255,255,255,0.12)';
    ellipsePath(g, c.x, sh.y, sh.r, sh.rot);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.45)';
    g.lineWidth = 2;
    g.stroke();
  }
  const good = s.fit === 1;
  glow(g, c.x, c.y, s.ring.r * 1.6, good ? 150 : 270, 0.12 + (good ? 0.25 : 0));
  g.strokeStyle = hsl(s.flash < -0.2 ? 0 : good ? 150 : 270, 90, 68, 0.95);
  g.lineWidth = 6;
  ellipsePath(g, c.x, c.y, s.ring.r, s.ring.rot);
  g.stroke();
  g.fillStyle = 'rgba(0,0,0,0.25)';
  ellipsePath(g, c.x, c.y + 8, s.ring.r, s.ring.rot);
  g.fill();
  drawLabel(g, '2 dedos: separa/junta y gira · 1 dedo: arrastra desde el centro', s.env.size.w / 2, s.env.size.h - 16, 0.6);
};

export const createPortal = (env) =>
  mechanic('Con 2 dedos estira, comprime y gira el aro hasta calzar con la silueta', makePortal(env), {
    reset: resetPortal,
    down: dragPortal,
    move: dragPortal,
    up: (s) => (s.drag.on = false),
    update: updatePortal,
    draw: drawPortal,
    status: (s) => `Calces ${s.score}`,
  });
