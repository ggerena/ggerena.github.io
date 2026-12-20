import { PAD, clamp, dist, rand, createTrail, stackDisc, stackEllipse, groundShadow, glow, hsl, bounceInArena, mechanic } from './render25d.mjs';

const BALL_R = 15;
const BELL_R = 22;
const MIN_ORBIT = 42;
const MAX_OMEGA = 20;
const FLOAT = 12;

const makeState = (env) => ({
  env,
  ball: { x: 0, y: 0, vx: 0, vy: 0 },
  orbit: { on: false, ax: 0, ay: 0, tx: 0, ty: 0, r: 0, r0: 0, a: 0, w: 0, time: 0 },
  trail: createTrail(0.55),
  voice: env.audio.voice(),
  bells: [],
  score: 0,
  combo: 0,
  clock: 0,
});

const freeSpot = (s) => {
  const { w, h } = s.env.size;
  for (let i = 0; i < 24; i++) {
    const x = rand(PAD + 50, w - PAD - 50);
    const y = rand(PAD + 70, h - PAD - 50);
    if (dist(x, y, s.ball.x, s.ball.y) > 140 && s.bells.every((b) => dist(x, y, b.x, b.y) > 100)) return { x, y };
  }
  return { x: w / 2, y: h * 0.28 };
};

const reset = (s) => {
  const { w, h } = s.env.size;
  Object.assign(s.ball, { x: w / 2, y: h * 0.68, vx: 0, vy: 0 });
  s.bells.length = 0;
  for (let i = 0; i < 4; i++) s.bells.push({ ...freeSpot(s), t: 0, wait: 0 });
  Object.assign(s, { score: 0, combo: 0 });
  s.orbit.on = false;
  s.trail.clear();
  s.voice.stop();
};

const down = (s, p) => {
  const { ball, orbit } = s;
  const dx = ball.x - p.x;
  const dy = ball.y - p.y;
  const r = Math.max(Math.hypot(dx, dy), 1);
  const spin = (dx * ball.vy - dy * ball.vx) / (r * r);
  const w = Math.abs(spin) > 0.5 ? spin : (Math.random() < 0.5 ? -1 : 1) * 3;
  Object.assign(orbit, { on: true, ax: p.x, ay: p.y, tx: p.x, ty: p.y, r, r0: r, a: Math.atan2(dy, dx), w, time: 0 });
  s.env.audio.tone(220, 0.15, { to: 440, vol: 0.12 });
};

const move = (s, p) => {
  s.orbit.tx = p.x;
  s.orbit.ty = p.y;
};

const up = (s) => {
  if (!s.orbit.on) return;
  const { ball, env } = s;
  s.orbit.on = false;
  s.voice.stop();
  const sp = Math.hypot(ball.vx, ball.vy) || 1;
  const k = clamp(sp, 340, 1100) / sp;
  ball.vx *= k;
  ball.vy *= k;
  env.audio.tone(300, 0.25, { to: 900, type: 'sawtooth', vol: 0.07 });
  env.audio.noise(0.15, 0.1, 1800);
};

const stepOrbit = (s, dt) => {
  const { ball, orbit } = s;
  const { w, h } = s.env.size;
  orbit.time += dt;
  const k = Math.min(1, dt * 10);
  orbit.ax += (orbit.tx - orbit.ax) * k;
  orbit.ay += (orbit.ty - orbit.ay) * k;
  const dir = Math.sign(orbit.w) || 1;
  orbit.w = dir * Math.min(MAX_OMEGA, Math.abs(orbit.w) + dt * 7);
  const target = Math.max(MIN_ORBIT, orbit.r0 - orbit.time * 90);
  orbit.r += (target - orbit.r) * Math.min(1, dt * 3);
  orbit.a += orbit.w * dt;
  ball.x = clamp(orbit.ax + Math.cos(orbit.a) * orbit.r, PAD + BALL_R, w - PAD - BALL_R);
  ball.y = clamp(orbit.ay + Math.sin(orbit.a) * orbit.r, PAD + BALL_R, h - PAD - BALL_R);
  ball.vx = -Math.sin(orbit.a) * orbit.r * orbit.w;
  ball.vy = Math.cos(orbit.a) * orbit.r * orbit.w;
  s.voice.set(150 + Math.abs(orbit.w) * 42, 0.05 + Math.abs(orbit.w) * 0.003);
};

const onWall = (s, hit) => {
  if (hit.speed < 120) return;
  s.env.audio.tone(140 + hit.speed * 0.08, 0.1, { type: 'triangle', vol: 0.12 });
  s.env.fx.burst(s.ball.x, s.ball.y, 5, 200, 90, 0.3);
};

const stepFree = (s, dt) => {
  const { ball } = s;
  const f = Math.exp(-0.6 * dt);
  ball.vx *= f;
  ball.vy *= f;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const hit = bounceInArena(ball, BALL_R, s.env.size.w, s.env.size.h, 0.9);
  if (hit) onWall(s, hit);
  if (Math.hypot(ball.vx, ball.vy) < 45) s.combo = 0;
};

const hitBell = (s, bell) => {
  bell.wait = 0.5;
  s.combo++;
  s.score += 10 * s.combo;
  s.env.fx.burst(bell.x, bell.y, 18, 45, 220, 0.7);
  s.env.audio.bell(s.combo + 3);
  s.env.cam.kick(3);
};

const stepBell = (s, bell, dt) => {
  if (bell.wait > 0) {
    bell.wait -= dt;
    if (bell.wait <= 0) Object.assign(bell, freeSpot(s), { t: 0, wait: 0 });
    return;
  }
  bell.t = Math.min(1, bell.t + dt * 4);
  if (dist(s.ball.x, s.ball.y, bell.x, bell.y) < BELL_R + BALL_R) hitBell(s, bell);
};

const update = (s, dt) => {
  s.clock += dt;
  s.trail.update(dt);
  if (s.orbit.on) stepOrbit(s, dt);
  else stepFree(s, dt);
  if (s.orbit.on || Math.hypot(s.ball.vx, s.ball.vy) > 20) s.trail.push(s.ball.x, s.ball.y);
  for (const bell of s.bells) stepBell(s, bell, dt);
};

const drawAnchor = (g, orbit) => {
  glow(g, orbit.ax, orbit.ay, 70, 190, 0.5);
  g.strokeStyle = hsl(190, 90, 70, 0.35);
  g.lineWidth = 1.5;
  g.setLineDash([4, 6]);
  g.beginPath();
  g.arc(orbit.ax, orbit.ay, orbit.r, 0, Math.PI * 2);
  g.stroke();
  g.setLineDash([]);
};

const drawBell = (g, bell, clock) => {
  if (bell.wait > 0) return;
  const k = bell.t;
  const bob = Math.sin(clock * 3 + bell.x) * 2;
  groundShadow(g, bell.x, bell.y + 4, BELL_R * k, BELL_R * 0.5 * k);
  glow(g, bell.x, bell.y - 10, 44, 45, 0.25 * k);
  stackEllipse(g, { x: bell.x, y: bell.y, rx: BELL_R * k, layers: 8, hue: 45, taper: 0.35, lift: 4 + bob });
};

const drawBall = (g, s) => {
  const { ball } = s;
  s.trail.draw(g, 190, 9);
  groundShadow(g, ball.x, ball.y + 4, BALL_R * 0.9, BALL_R * 0.45, 0.4);
  glow(g, ball.x, ball.y - FLOAT, 40, 190, 0.3);
  stackDisc(g, ball.x, ball.y, BALL_R, 9, 190, { bulge: 0.55, lift: FLOAT });
};

const draw = (s, g) => {
  if (s.orbit.on) drawAnchor(g, s.orbit);
  for (const bell of s.bells) drawBell(g, bell, s.clock);
  drawBall(g, s);
};

const status = (s) => `Puntos ${s.score}${s.combo > 1 ? ` · combo ×${s.combo}` : ''}`;

export const createOrbita = (env) =>
  mechanic('Mantén para orbitar · suelta para lanzar', makeState(env), { reset, down, move, up, update, draw, status });
