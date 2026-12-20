import { TAU, clamp, rand, stackEllipse, glow, drawLabel, hsl, mechanic } from './render25d.mjs';
import { angDiff, turn, rad, polar, area, headingSource } from './s-util.mjs';

const BEAM = 14;
const ECHOES = 5;
const NEEDLE_OK = 8;
const SEAL_TIME = 1.6;

const setupHeading = (s, p) => s.heading.aim(p);

const makeFaro = (env) => ({
  env,
  heading: headingSource(env),
  beam: 0,
  echoes: [],
  score: 0,
});

const newEcho = (s) => ({ deg: rand(0, 360), r: rand(0.5, 0.95), seen: 0, hold: 0 });

const resetFaro = (s) => {
  s.beam = s.heading.get();
  s.echoes = Array.from({ length: ECHOES }, () => newEcho(s));
  s.score = 0;
};

const radius = (s) => Math.min(s.env.size.w, s.env.size.h) * 0.42;

const stepEcho = (s, e, dt) => {
  const inside = Math.abs(angDiff(s.beam, e.deg)) < BEAM;
  e.seen = clamp(e.seen + (inside ? dt * 4 : -dt * 0.7), 0, 1);
  e.hold = inside ? e.hold + dt : 0;
  if (e.hold < 0.55) return e;
  const { cx, cy } = area(s.env);
  const at = polar(cx, cy, radius(s) * e.r, e.deg);
  s.env.fx.burst(at.x, at.y, 18, 55, 190, 0.7);
  s.env.audio.bell(s.score + 3, 0.12);
  s.score++;
  return newEcho(s);
};

const updateFaro = (s, dt) => {
  s.beam = turn(s.beam, s.heading.get(), dt * 10);
  s.echoes = s.echoes.map((e) => stepEcho(s, e, dt));
};

const drawBeam = (g, cx, cy, r, deg) => {
  const a = rad(deg - 90);
  const grad = g.createRadialGradient(cx, cy, 10, cx, cy, r * 1.1);
  grad.addColorStop(0, hsl(55, 95, 75, 0.55));
  grad.addColorStop(1, hsl(55, 95, 60, 0));
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(cx, cy);
  g.arc(cx, cy, r * 1.1, a - rad(BEAM), a + rad(BEAM));
  g.closePath();
  g.fill();
  g.globalCompositeOperation = 'source-over';
};

const drawEcho = (g, e, at) => {
  if (e.seen <= 0.02) return;
  glow(g, at.x, at.y, 40, 190, 0.5 * e.seen);
  stackEllipse(g, { x: at.x, y: at.y, rx: 11, layers: 6, hue: 190, alpha: e.seen, taper: 0.4, lift: 4 });
};

const drawFaro = (s, g) => {
  const { cx, cy } = area(s.env);
  const r = radius(s);
  g.strokeStyle = 'rgba(140,170,255,0.18)';
  g.lineWidth = 1;
  [0.5, 0.95].forEach((k) => {
    g.beginPath();
    g.arc(cx, cy, r * k, 0, TAU);
    g.stroke();
  });
  drawBeam(g, cx, cy, r, s.beam);
  s.echoes.forEach((e) => drawEcho(g, e, polar(cx, cy, r * e.r, e.deg)));
  stackEllipse(g, { x: cx, y: cy, rx: 14, layers: 12, hue: 40, taper: 0.45, step: 2.2 });
  const live = s.heading.live();
  drawLabel(g, live ? `rumbo ${Math.round(s.beam)}°` : 'arrastra en círculo', cx, cy + r + 34, 0.7);
};

export const createFaro = (env) =>
  mechanic('Gira el celular: el haz de luz revela y caza los ecos escondidos alrededor', makeFaro(env), {
    reset: resetFaro,
    down: setupHeading,
    move: setupHeading,
    up: () => {},
    update: updateFaro,
    draw: drawFaro,
    status: (s) => `Ecos ${s.score}`,
  });

const makeNorte = (env) => ({ env, heading: headingSource(env), cur: 0, target: 0, seal: 0, score: 0, pulse: 0 });

const pickTarget = (s) => {
  let t = rand(0, 360);
  while (Math.abs(angDiff(s.cur, t)) < 60) t = rand(0, 360);
  s.target = t;
};

const resetNorte = (s) => {
  s.cur = s.heading.get();
  pickTarget(s);
  Object.assign(s, { seal: 0, score: 0, pulse: 0 });
};

const updateNorte = (s, dt) => {
  s.cur = turn(s.cur, s.heading.get(), dt * 10);
  s.pulse = Math.max(0, s.pulse - dt * 2);
  const ok = Math.abs(angDiff(s.cur, s.target)) < NEEDLE_OK;
  s.seal = clamp(s.seal + (ok ? dt / SEAL_TIME : -dt * 0.8), 0, 1);
  if (s.seal < 1) return;
  s.score++;
  s.seal = 0;
  s.pulse = 1;
  s.env.fx.burst(s.env.size.w / 2, s.env.size.h / 2, 30, 48, 240, 0.9);
  s.env.audio.chord(s.score, 4);
  pickTarget(s);
};

const needle = (g, cx, cy, r, deg, color, width) => {
  const p = polar(cx, cy, r, deg);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(cx, cy);
  g.lineTo(p.x, p.y);
  g.stroke();
};

const drawDial = (g, cx, cy, r) => {
  g.strokeStyle = 'rgba(140,170,255,0.4)';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(cx, cy, r, 0, TAU);
  g.stroke();
  for (let d = 0; d < 360; d += 30) {
    const a = polar(cx, cy, r, d);
    const b = polar(cx, cy, r - (d % 90 === 0 ? 14 : 7), d);
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
    g.stroke();
  }
  drawLabel(g, 'N', cx, cy - r - 8, 0.8, 14);
};

const drawNorte = (s, g) => {
  const { cx, cy } = area(s.env);
  const r = Math.min(s.env.size.w, s.env.size.h) * 0.36;
  drawDial(g, cx, cy, r);
  glow(g, cx, cy, r * (1 + s.pulse * 0.4), 48, 0.15 + s.seal * 0.5);
  g.strokeStyle = hsl(48, 95, 62, 0.35 + s.seal * 0.6);
  g.lineWidth = 8;
  g.beginPath();
  g.arc(cx, cy, r * 0.62, -Math.PI / 2, -Math.PI / 2 + s.seal * TAU);
  g.stroke();
  const t = polar(cx, cy, r + 2, s.target);
  glow(g, t.x, t.y, 26, 48, 0.8);
  needle(g, cx, cy, r * 0.9, s.cur, '#ffffff', 5);
  stackEllipse(g, { x: cx, y: cy, rx: 9, layers: 5, hue: 48, taper: 0.4 });
  drawLabel(g, `ahora ${Math.round(s.cur)}° · objetivo ${Math.round(s.target)}°`, cx, cy + r + 40, 0.8, 14);
};

export const createNorte = (env) =>
  mechanic('Apunta al ángulo dorado y mantenlo hasta cargar el sello', makeNorte(env), {
    reset: resetNorte,
    down: setupHeading,
    move: setupHeading,
    up: () => {},
    update: updateNorte,
    draw: drawNorte,
    status: (s) => `Sellos ${s.score}`,
  });
