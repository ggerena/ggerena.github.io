import { PAD, TAU, clamp, lerp, rand, stackEllipse, stackDisc, glow, drawLabel, hsl, mechanic } from './render25d.mjs';

const LIGHT_T = 5;
const WARN_T = 1.2;
const SHADOW_T = 2.2;
const COLS = 3;
const SPARKS = 4;

const lightOf = (s) => {
  const cam = s.env.sensors.camera;
  if (cam.active && cam.read().ready) return cam.read().light;
  return s.drag.on ? 0.05 : 0.95;
};

const makeShade = (env) => ({ env, drag: { on: false }, light: 1, phase: 'light', t: 0, charge: 0, hurt: 0, score: 0, clock: 0 });

const resetShade = (s) => {
  Object.assign(s, { light: 1, phase: 'light', t: 0, charge: 0, hurt: 0, score: 0, clock: 0 });
  s.drag.on = false;
};

const NEXT = { light: 'warn', warn: 'shadow', shadow: 'light' };

const nextPhase = (s) => {
  Object.assign(s, { phase: NEXT[s.phase], t: 0 });
  if (s.phase === 'light') s.env.fx.burst(s.env.size.w / 2, s.env.size.h / 2, 12, 50, 120, 0.5);
};

const phaseLength = (s) => ({ light: LIGHT_T, warn: WARN_T, shadow: SHADOW_T })[s.phase];

const chargeStep = (s, dt) => {
  if (s.phase === 'light') s.charge += dt * 0.28 * s.light;
  if (s.phase === 'shadow' && s.light > 0.45) {
    s.charge -= dt * 0.55;
    s.hurt = 1;
  }
  s.charge = clamp(s.charge, 0, 1);
  if (s.charge < 1) return;
  s.charge = 0;
  s.score++;
  s.env.fx.burst(s.env.size.w / 2, s.env.size.h * 0.45, 26, 48, 230, 0.8);
  s.env.audio.chord(s.score, 4);
};

const updateShade = (s, dt) => {
  s.clock += dt;
  s.light = lerp(s.light, lightOf(s), Math.min(1, dt * 12));
  s.t += dt;
  if (s.t >= phaseLength(s)) nextPhase(s);
  chargeStep(s, dt);
  s.hurt = Math.max(0, s.hurt - dt * 3);
};

const drawShield = (g, cx, cy, cover) => {
  if (cover < 0.1) return;
  g.strokeStyle = hsl(205, 90, 70, cover * 0.9);
  g.lineWidth = 5;
  g.beginPath();
  g.ellipse(cx, cy - 6, 78, 66, 0, Math.PI, TAU);
  g.stroke();
  g.fillStyle = hsl(205, 90, 60, cover * 0.18);
  g.fill();
};

const drawShade = (s, g) => {
  const { w, h } = s.env.size;
  const cx = w / 2;
  const cy = h * 0.5;
  const dark = s.phase === 'shadow' ? 1 : s.phase === 'warn' ? s.t / WARN_T : 0;
  glow(g, cx, cy, 130 + s.charge * 70, 48, 0.15 + s.charge * 0.55 + (s.phase === 'light' ? s.light * 0.2 : 0));
  stackEllipse(g, { x: cx, y: cy + 10, rx: 26, layers: 14, hue: 48, taper: 0.7, step: 2.4, lift: 4 });
  drawShield(g, cx, cy, 1 - s.light);
  g.fillStyle = `rgba(20,0,40,${dark * 0.5 + s.hurt * 0.25})`;
  g.fillRect(PAD, PAD, w - PAD * 2, h - PAD * 2);
  const label = { light: '☀ luz: destapa y carga', warn: '⚠ viene sombra: ¡tapa!', shadow: '☾ sombra: mantén tapado' }[s.phase];
  drawLabel(g, label, cx, h * 0.18, 0.9, 16);
  drawLabel(g, s.env.sensors.camera.active ? 'cubre la cámara frontal con la mano' : 'mantén el dedo = tapar', cx, h - 16, 0.6);
};

export const createLuz = (env) =>
  mechanic('Cámara tapada = oscuridad. Tapa cuando venga la sombra; destapa para cargar el cristal', makeShade(env), {
    reset: resetShade,
    down: (s) => (s.drag.on = true),
    move: () => {},
    up: (s) => (s.drag.on = false),
    update: updateShade,
    draw: drawShade,
    status: (s) => `Cristales ${s.score} · luz ${Math.round(s.light * 100)}%`,
  });

const makeAir = (env) => ({ env, sparks: [], wind: [0, 0, 0], hand: { col: 0, v: 0 }, score: 0 });

const colOf = (s, x) => clamp(Math.floor((x / s.env.size.w) * COLS), 0, COLS - 1);

const goalX = (s, col) => (s.env.size.w * (col * 2 + 1)) / (COLS * 2);

const newSpark = (s, col) => ({ col, x: goalX(s, col) + rand(-30, 30), y: s.env.size.h - PAD - 30, vx: 0, vy: 0 });

const resetAir = (s) => {
  s.sparks = Array.from({ length: SPARKS }, (_, i) => newSpark(s, i % COLS));
  s.wind = [0, 0, 0];
  Object.assign(s, { score: 0 });
  s.hand.v = 0;
};

const moveHand = (s, p) => {
  s.hand.col = colOf(s, p.x);
  s.hand.v = Math.min(1, Math.hypot(p.vx, p.vy) / 900);
};

const rawWind = (s) => {
  const cam = s.env.sensors.camera;
  if (cam.active && cam.read().ready) return cam.read().cols;
  return [0, 1, 2].map((k) => (k === s.hand.col ? s.hand.v : 0));
};

const stepSpark = (s, sp, dt) => {
  const col = colOf(s, sp.x);
  const push = s.wind[col];
  sp.vy += (160 - push * 760) * dt;
  sp.vx += (goalX(s, col) - sp.x) * 1.4 * push * dt - sp.vx * 1.2 * dt;
  sp.x = clamp(sp.x + sp.vx * dt, PAD + 10, s.env.size.w - PAD - 10);
  sp.y = Math.min(s.env.size.h - PAD - 12, sp.y + sp.vy * dt);
  if (sp.y > s.env.size.h - PAD - 13) sp.vy = 0;
  return sp.y < s.env.size.h * 0.16;
};

const updateAir = (s, dt) => {
  rawWind(s).forEach((v, k) => (s.wind[k] += (v - s.wind[k]) * Math.min(1, dt * 10)));
  s.hand.v *= 0.92;
  s.sparks = s.sparks.map((sp) => {
    if (!stepSpark(s, sp, dt)) return sp;
    s.score++;
    s.env.fx.burst(sp.x, sp.y, 16, 48, 200, 0.6);
    s.env.audio.bell(s.score + 2, 0.1);
    return newSpark(s, sp.col);
  });
};

const drawAir = (s, g) => {
  const { w, h } = s.env.size;
  for (let k = 0; k < COLS; k++) {
    const x = goalX(s, k);
    glow(g, x, h * 0.14, 50, 48, 0.2 + s.wind[k] * 0.4);
    g.strokeStyle = hsl(48, 90, 65, 0.55);
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(x, h * 0.14, 28, 11, 0, 0, TAU);
    g.stroke();
    g.fillStyle = hsl(205, 90, 65, 0.08 + s.wind[k] * 0.25);
    g.fillRect(x - w / 6 + 4, h * 0.2, w / 3 - 8, h * 0.74);
  }
  s.sparks.forEach((sp) => {
    glow(g, sp.x, sp.y - 6, 26, 48, 0.4);
    stackDisc(g, sp.x, sp.y, 9, 6, 48, { bulge: 0.5, lift: 6 });
  });
  drawLabel(g, s.env.sensors.camera.active ? 'agita la mano frente a la cámara' : 'mueve el dedo rápido en cada carril', w / 2, h - 16, 0.6);
};

export const createAire = (env) =>
  mechanic('Agita la mano frente a la cámara: el viento sube las chispas a los aros', makeAir(env), {
    reset: resetAir,
    down: moveHand,
    move: moveHand,
    up: () => {},
    update: updateAir,
    draw: drawAir,
    status: (s) => `Chispas ${s.score}`,
  });
