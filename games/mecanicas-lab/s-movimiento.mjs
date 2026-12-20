import { PAD, TAU, clamp, dist, rand, stackDisc, stackEllipse, groundShadow, glow, drawLabel, hsl, mechanic } from './render25d.mjs';
import { tapLike } from './s-util.mjs';

const BALL_R = 14;
const GEMS = 4;
const HOLES = 3;
const ACCEL = 620;
const GRAVITY = 900;
const GOALS = 3;
const CRYSTALS = 6;

const tiltOf = (s) => {
  const m = s.env.sensors.motion;
  if (m.active && m.read().hasTilt) return m.read().tilt;
  if (!s.drag.on) return { x: 0, y: 0 };
  const { w, h } = s.env.size;
  return { x: clamp((s.drag.x - w / 2) / (w * 0.35), -1, 1), y: clamp((s.drag.y - h / 2) / (h * 0.35), -1, 1) };
};

const spotAway = (s, list, gap) => {
  const { w, h } = s.env.size;
  for (let i = 0; i < 30; i++) {
    const p = { x: rand(PAD + 50, w - PAD - 50), y: rand(PAD + 70, h - PAD - 50) };
    if (dist(p.x, p.y, w / 2, h / 2) > 90 && list.every((q) => dist(p.x, p.y, q.x, q.y) > gap)) return p;
  }
  return { x: w * 0.25, y: h * 0.25 };
};

const makeTray = (env) => ({
  env,
  drag: { on: false, x: 0, y: 0 },
  ball: { x: 0, y: 0, vx: 0, vy: 0, fall: 0 },
  holes: [],
  gems: [],
  tilt: { x: 0, y: 0 },
  score: 0,
});

const fillSpots = (s, count, gap, extra) => {
  const list = [];
  for (let i = 0; i < count; i++) list.push({ ...spotAway(s, list, gap), ...extra });
  return list;
};

const resetTray = (s) => {
  const { w, h } = s.env.size;
  Object.assign(s.ball, { x: w / 2, y: h / 2, vx: 0, vy: 0, fall: 0 });
  s.holes = fillSpots(s, HOLES, 120, { r: 26 });
  s.gems = fillSpots(s, GEMS, 80, {}).filter((g) => s.holes.every((q) => dist(g.x, g.y, q.x, q.y) > 52));
  s.drag.on = false;
  s.score = 0;
  s.env.sensors.motion.calibrate();
};

const dragTo = (s, p) => {
  Object.assign(s.drag, { on: true, x: p.x, y: p.y });
};

const dropBall = (s) => {
  s.ball.fall = 0.001;
  s.env.audio.tone(300, 0.3, { to: 70, type: 'triangle', vol: 0.12 });
  s.score = Math.max(0, s.score - 1);
};

const collectGems = (s) => {
  s.gems = s.gems.filter((g) => {
    if (dist(g.x, g.y, s.ball.x, s.ball.y) > BALL_R + 12) return true;
    s.score++;
    s.env.fx.burst(g.x, g.y, 14, 50, 150, 0.6);
    s.env.audio.bell(s.score, 0.1);
    return false;
  });
  if (s.gems.length < 2) s.gems.push(spotAway(s, s.gems.concat(s.holes), 80));
};

const rollBall = (s, dt) => {
  const { ball } = s;
  ball.vx += s.tilt.x * ACCEL * dt - ball.vx * 1.4 * dt;
  ball.vy += s.tilt.y * ACCEL * dt - ball.vy * 1.4 * dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const { w, h } = s.env.size;
  const out = ball.x < PAD + 6 || ball.x > w - PAD - 6 || ball.y < PAD + 6 || ball.y > h - PAD - 6;
  if (out || s.holes.some((q) => dist(q.x, q.y, ball.x, ball.y) < q.r - 6)) dropBall(s);
};

const respawn = (s) => {
  const { w, h } = s.env.size;
  Object.assign(s.ball, { x: w / 2, y: h / 2, vx: 0, vy: 0, fall: 0 });
};

const updateTray = (s, dt) => {
  s.tilt = tiltOf(s);
  if (s.ball.fall > 0) {
    s.ball.fall += dt;
    if (s.ball.fall > 0.55) respawn(s);
    return;
  }
  rollBall(s, dt);
  collectGems(s);
};

const drawTray = (s, g) => {
  const { w, h } = s.env.size;
  const px = -s.tilt.x * 7;
  const py = -s.tilt.y * 7;
  g.fillStyle = 'rgba(95,216,255,0.06)';
  g.fillRect(PAD + 6 + px, PAD + 6 + py, w - PAD * 2 - 12, h - PAD * 2 - 12);
  for (const q of s.holes) {
    g.fillStyle = '#02030a';
    g.beginPath();
    g.ellipse(q.x + px, q.y + py, q.r, q.r * 0.7, 0, 0, TAU);
    g.fill();
  }
  for (const gem of s.gems) {
    glow(g, gem.x + px * 1.6, gem.y + py * 1.6 - 8, 34, 50, 0.4);
    stackEllipse(g, { x: gem.x + px * 1.6, y: gem.y + py * 1.6, rx: 11, layers: 5, hue: 50, taper: 0.5, lift: 6 });
  }
  const sc = Math.max(0.05, 1 - s.ball.fall * 1.8);
  groundShadow(g, s.ball.x + s.tilt.x * 6, s.ball.y + 6, BALL_R * sc, BALL_R * sc * 0.5);
  stackDisc(g, s.ball.x, s.ball.y, BALL_R * sc, 8, 195, { bulge: 0.5, lift: 9 });
  drawLabel(g, s.env.sensors.motion.active ? 'inclina el celular' : 'arrastra: inclinas la bandeja', w / 2, h - 18, 0.6);
};

export const createBandeja = (env) =>
  mechanic('Inclina el celular: rueda la esfera a las gemas sin caer por bordes ni agujeros', makeTray(env), {
    reset: resetTray,
    down: dragTo,
    move: dragTo,
    up: (s) => (s.drag.on = false),
    update: updateTray,
    draw: drawTray,
    status: (s) => `Gemas ${s.score}`,
  });

const makeJolt = (env) => ({
  env,
  ball: { y: 0, vy: 0 },
  goals: [],
  crystals: [],
  down: { t: 0 },
  clock: 0,
  slam: 0,
  score: 0,
});

const goalSet = (s) => {
  const { w, h } = s.env.size;
  return Array.from({ length: GOALS }, (_, i) => ({ x: w / 2, y: h * (0.28 - i * 0.09), pts: i + 1, hit: 0 }));
};

const crystalRing = (s) => {
  const { w, h } = s.env.size;
  return Array.from({ length: CRYSTALS }, (_, i) => ({
    x: w / 2 + Math.cos((i / CRYSTALS) * TAU) * 86,
    y: h * 0.52 + Math.sin((i / CRYSTALS) * TAU) * 52,
    back: 0,
  }));
};

const floorOf = (s) => s.env.size.h - PAD - 40;

const resetJolt = (s) => {
  Object.assign(s, { score: 0, slam: 0, clock: 0 });
  s.ball = { y: floorOf(s), vy: 0 };
  s.goals = goalSet(s);
  s.crystals = crystalRing(s);
};

const launch = (s, power) => {
  s.ball.vy = -(520 + power * 780);
  s.env.audio.tone(220, 0.18, { to: 520, type: 'triangle', vol: 0.12 });
};

const slam = (s, power) => {
  s.ball.vy = Math.max(s.ball.vy, 0) + 500 + power * 700;
  s.slam = 1;
  s.env.cam.kick(5);
};

const shatter = (s) => {
  const alive = s.crystals.filter((c) => c.back <= 0);
  alive.forEach((c) => {
    c.back = 1.4;
    s.env.fx.burst(c.x, c.y, 10, 280, 170, 0.6);
  });
  s.score += alive.length;
  if (alive.length) s.env.audio.chord(s.score, 3);
  s.env.cam.kick(7);
};

const applyEvent = (s, ev) => {
  if (ev.type === 'up') launch(s, ev.power);
  else if (ev.type === 'down') slam(s, ev.power);
  else shatter(s);
};

const downJolt = (s) => {
  s.down.t = performance.now();
};

const upJolt = (s, p) => {
  if (tapLike(p, s.down.t)) return shatter(s);
  if (Math.abs(p.vy) > 700) applyEvent(s, { type: p.vy < 0 ? 'up' : 'down', power: Math.min(1, Math.abs(p.vy) / 2200) });
};

const stepBall = (s, dt) => {
  const b = s.ball;
  b.vy += GRAVITY * dt;
  b.y += b.vy * dt;
  if (b.y > floorOf(s)) Object.assign(b, { y: floorOf(s), vy: -Math.abs(b.vy) * 0.25 });
  if (b.y < PAD + 16) Object.assign(b, { y: PAD + 16, vy: Math.abs(b.vy) * 0.3 });
  for (const goal of s.goals) {
    goal.hit = Math.max(0, goal.hit - dt);
    if (goal.hit <= 0 && b.vy < 0 && b.y <= goal.y + 10) tagGoal(s, goal);
  }
};

const tagGoal = (s, goal) => {
  goal.hit = 1;
  s.score += goal.pts;
  s.env.fx.burst(goal.x, goal.y, 18, 160, 200, 0.6);
  s.env.audio.bell(s.score, 0.12);
};

const updateJolt = (s, dt) => {
  s.clock += dt;
  s.slam = Math.max(0, s.slam - dt * 3);
  s.env.sensors.motion.take().forEach((ev) => applyEvent(s, ev));
  s.crystals.forEach((c) => (c.back = Math.max(0, c.back - dt)));
  stepBall(s, dt);
};

const drawGoal = (g, goal) => {
  glow(g, goal.x, goal.y, 46, 160, 0.15 + goal.hit * 0.5);
  g.strokeStyle = hsl(160, 90, 70, 0.4 + goal.hit * 0.5);
  g.lineWidth = 3;
  g.beginPath();
  g.ellipse(goal.x, goal.y, 30, 14, 0, 0, TAU);
  g.stroke();
};

const drawJolt = (s, g) => {
  const { w } = s.env.size;
  s.goals.forEach((goal) => drawGoal(g, goal));
  for (const c of s.crystals) {
    if (c.back > 0) continue;
    glow(g, c.x, c.y - 6, 26, 280, 0.35);
    stackEllipse(g, { x: c.x, y: c.y, rx: 9, layers: 7, hue: 280, taper: 0.8, lift: 4 });
  }
  const b = s.ball;
  const air = Math.max(0, floorOf(s) - b.y);
  groundShadow(g, w / 2, floorOf(s) + 8, Math.max(6, 20 - air * 0.05), 7);
  stackDisc(g, w / 2, b.y, BALL_R + s.slam * 4, 8, 20, { bulge: 0.5, lift: 8 });
  drawLabel(g, s.env.sensors.motion.active ? 'golpe arriba/abajo · sacude para romper' : 'desliza rápido arriba/abajo · toca para romper', w / 2, s.env.size.h - 16, 0.6);
};

export const createSacudir = (env) =>
  mechanic('Golpe vertical lanza la bola a las metas; una sacudida rompe los cristales', makeJolt(env), {
    reset: resetJolt,
    down: downJolt,
    move: () => {},
    up: upJolt,
    update: updateJolt,
    draw: drawJolt,
    status: (s) => `Puntos ${s.score}`,
  });
