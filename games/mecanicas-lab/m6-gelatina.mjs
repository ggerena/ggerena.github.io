import { PAD, dist, rand, stackEllipse, groundShadow, glow, hsl, bounceInArena, mechanic } from './render25d.mjs';

const R = 20;
const PIN_R = 13;
const MAX_STRETCH = 170;
const LAUNCH = 7.2;
const BRAKE = 7;
const PIN_COUNT = 6;
const LIFT = 10;

const makeState = (env) => ({
  env,
  jelly: { x: 0, y: 0, vx: 0, vy: 0 },
  squash: { amt: 0, vel: 0, ang: 0 },
  drag: { on: false, ax: 0, ay: 0, px: 0, py: 0 },
  voice: env.audio.voice(),
  pins: [],
  score: 0,
  streak: 0,
});

const pinSpot = (s) => {
  const { w, h } = s.env.size;
  for (let i = 0; i < 30; i++) {
    const x = rand(PAD + 40, w - PAD - 40);
    const y = rand(PAD + 60, h - PAD - 60);
    if (dist(x, y, s.jelly.x, s.jelly.y) > 110 && s.pins.every((p) => dist(x, y, p.x, p.y) > 80)) return { x, y };
  }
  return { x: w / 2, y: h * 0.25 };
};

const reset = (s) => {
  Object.assign(s.jelly, { x: s.env.size.w / 2, y: s.env.size.h * 0.7, vx: 190, vy: -150 });
  Object.assign(s.squash, { amt: 0, vel: 0, ang: 0 });
  s.drag.on = false;
  s.pins.length = 0;
  for (let i = 0; i < PIN_COUNT; i++) s.pins.push({ ...pinSpot(s), wait: 0, fall: 0 });
  Object.assign(s, { score: 0, streak: 0 });
  s.voice.stop();
};

const pull = (drag) => {
  const dx = drag.px - drag.ax;
  const dy = drag.py - drag.ay;
  const raw = Math.hypot(dx, dy);
  const len = Math.min(raw, MAX_STRETCH);
  const k = len / (raw || 1);
  return { dx: dx * k, dy: dy * k, len, s: len / MAX_STRETCH };
};

const down = (s, p) => {
  Object.assign(s.drag, { on: true, ax: p.x, ay: p.y, px: p.x, py: p.y });
  s.env.audio.tone(200, 0.1, { to: 140, type: 'triangle', vol: 0.1 });
};

const move = (s, p) => {
  Object.assign(s.drag, { px: p.x, py: p.y });
};

const up = (s) => {
  if (!s.drag.on) return;
  const v = pull(s.drag);
  s.drag.on = false;
  s.voice.stop();
  if (v.len < 12) return;
  Object.assign(s.jelly, { vx: -v.dx * LAUNCH, vy: -v.dy * LAUNCH });
  s.streak = 0;
  s.env.audio.tone(180, 0.25, { to: 520, type: 'sawtooth', vol: 0.08 });
  s.env.audio.noise(0.12, 0.1, 1200);
  s.env.cam.kick(2 + v.s * 3);
};

const stepSquash = (s, dt) => {
  const { squash, drag } = s;
  const v = drag.on ? pull(drag) : { s: 0, dx: 0, dy: 0, len: 0 };
  if (drag.on && v.len > 6) squash.ang = Math.atan2(v.dy, v.dx);
  squash.vel += (-190 * (squash.amt - 0.85 * v.s) - 8 * squash.vel) * dt;
  squash.amt += squash.vel * dt;
  if (drag.on) s.voice.set(120 + v.s * 220, 0.04 + v.s * 0.06);
};

const onWall = (s, hit) => {
  if (hit.speed < 80) return;
  Object.assign(s.squash, { ang: Math.atan2(hit.ny, hit.nx), amt: -Math.min(0.45, hit.speed / 1500), vel: 0 });
  s.env.audio.tone(110 + hit.speed * 0.1, 0.12, { to: 70, vol: 0.18 });
  s.env.fx.burst(s.jelly.x, s.jelly.y, 6, 320, 100, 0.3);
};

const stepJelly = (s, dt) => {
  const { jelly, drag } = s;
  const f = Math.exp(-(drag.on ? BRAKE : 0.35) * dt);
  jelly.vx *= f;
  jelly.vy *= f;
  const speed = Math.hypot(jelly.vx, jelly.vy);
  if (!drag.on && speed < 8) Object.assign(jelly, { vx: 0, vy: 0 });
  jelly.x += jelly.vx * dt;
  jelly.y += jelly.vy * dt;
  const hit = bounceInArena(jelly, R, s.env.size.w, s.env.size.h, 0.86);
  if (hit) onWall(s, hit);
  if (!drag.on && speed < 40) s.streak = 0;
};

const knock = (s, pin) => {
  Object.assign(pin, { wait: 1.1, fall: 0 });
  s.streak++;
  s.score += 10 * s.streak;
  s.jelly.vx *= 0.92;
  s.jelly.vy *= 0.92;
  s.squash.amt = -0.3;
  s.env.fx.burst(pin.x, pin.y, 16, 25, 220, 0.6);
  s.env.audio.bell(s.streak + 2);
  s.env.audio.noise(0.08, 0.12, 2400);
  s.env.cam.kick(3);
};

const stepPin = (s, pin, dt, speed) => {
  if (pin.wait > 0) {
    pin.wait -= dt;
    pin.fall = Math.min(1, pin.fall + dt * 3);
    if (pin.wait <= 0) Object.assign(pin, pinSpot(s), { fall: 0 });
    return;
  }
  if (speed > 110 && dist(s.jelly.x, s.jelly.y, pin.x, pin.y) < R + PIN_R) knock(s, pin);
};

const update = (s, dt) => {
  stepSquash(s, dt);
  stepJelly(s, dt);
  const speed = Math.hypot(s.jelly.vx, s.jelly.vy);
  for (const pin of s.pins) stepPin(s, pin, dt, speed);
};

const drawPin = (g, pin) => {
  const alive = pin.wait <= 0;
  const a = alive ? 1 : 1 - pin.fall;
  if (a <= 0.02) return;
  const sink = alive ? 0 : pin.fall * 12;
  groundShadow(g, pin.x, pin.y + 3, PIN_R, PIN_R * 0.5, 0.35 * a);
  stackEllipse(g, { x: pin.x, y: pin.y, rx: PIN_R, layers: 6, hue: 28, taper: 0.3, alpha: a, lift: -sink });
  stackEllipse(g, { x: pin.x, y: pin.y, rx: PIN_R * 0.6, layers: 5, hue: 12, bulge: 0.4, alpha: a, lift: 10 - sink });
};

const drawTension = (g, jelly, drag) => {
  const v = pull(drag);
  const jx = jelly.x;
  const jy = jelly.y - LIFT;
  g.lineCap = 'round';
  g.strokeStyle = hsl(320 - v.s * 40, 95, 70, 0.4 + 0.5 * v.s);
  g.lineWidth = 2 + v.s * 5;
  g.beginPath();
  g.moveTo(jx, jy);
  g.lineTo(jx + v.dx, jy + v.dy);
  g.stroke();
  g.strokeStyle = hsl(150, 90, 70, 0.7);
  g.lineWidth = 2;
  g.setLineDash([4, 7]);
  g.beginPath();
  g.moveTo(jx, jy);
  g.lineTo(jx - v.dx * 0.9, jy - v.dy * 0.9);
  g.stroke();
  g.setLineDash([]);
  glow(g, jx + v.dx, jy + v.dy, 36, 320, 0.5);
};

const drawJelly = (g, jelly, squash) => {
  const a = squash.amt;
  const rx = R * (1 + a * 0.9);
  const ry = (R * 0.62) / (1 + Math.max(-0.5, a) * 0.5);
  groundShadow(g, jelly.x, jelly.y + 4, rx * 0.95, ry * 0.8, 0.4);
  glow(g, jelly.x, jelly.y - LIFT, 46, 320, 0.28);
  stackEllipse(g, { x: jelly.x, y: jelly.y, rx, ry, rot: squash.ang, layers: 10, hue: 320, bulge: 0.35, alpha: 0.92, lift: LIFT, step: 1.5 });
};

const draw = (s, g) => {
  for (const pin of s.pins) drawPin(g, pin);
  if (s.drag.on) drawTension(g, s.jelly, s.drag);
  drawJelly(g, s.jelly, s.squash);
};

const status = (s) => `Puntos ${s.score}${s.streak > 1 ? ` · rebote ×${s.streak}` : ''}`;

export const createGelatina = (env) =>
  mechanic('Arrastra al revés para frenar · suelta y rebota', makeState(env), { reset, down, move, up, update, draw, status });
