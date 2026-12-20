import { PAD, clamp, lerp, rand, stackDisc, stackEllipse, groundShadow, glow, drawLabel, hsl, mechanic } from './render25d.mjs';

const CANDLES = 5;
const BAR_W = 22;
const RING_GAP = 130;
const RING_EVERY = 1.9;
const RING_SPEED = 120;

const breathOf = (s) => {
  const mic = s.env.sensors.mic;
  if (mic.active) {
    const m = mic.read();
    return clamp(Math.max(m.blow * 1.15, m.level * 0.8), 0, 1);
  }
  return s.drag.on ? clamp(1 - s.drag.y / s.env.size.h, 0.1, 1) : 0;
};

const makeBreath = (env) => ({
  env,
  drag: { on: false, y: 0 },
  breath: 0,
  zone: { c: 0.5, w: 0.2 },
  clock: 0,
  balloon: 0,
  flames: Array.from({ length: CANDLES }, () => ({ out: 0 })),
  score: 0,
  inside: false,
});

const resetBreath = (s) => {
  Object.assign(s, { breath: 0, clock: 0, balloon: 0, score: 0, inside: false });
  s.drag.on = false;
  s.flames.forEach((f) => (f.out = 0));
};

const downBreath = (s, p) => {
  Object.assign(s.drag, { on: true, y: p.y });
};

const moveBreath = (s, p) => {
  s.drag.y = p.y;
};

const upHold = (s) => {
  s.drag.on = false;
};

const stepFlames = (s, dt) => {
  for (const f of s.flames) {
    if (f.out > 0) f.out -= dt;
    else if (s.breath > 0.92) f.out = 1.1;
  }
};

const updateBreath = (s, dt) => {
  s.clock += dt;
  s.breath = lerp(s.breath, breathOf(s), Math.min(1, dt * 9));
  s.zone.c = 0.5 + 0.28 * Math.sin(s.clock * 0.55);
  s.inside = Math.abs(s.breath - s.zone.c) < s.zone.w / 2 && s.flames.some((f) => f.out <= 0);
  s.balloon = clamp(s.balloon + (s.inside ? dt * 0.14 : -dt * 0.05), 0, 1);
  if (s.inside) s.score += dt * 10;
  stepFlames(s, dt);
};

const barRect = (s) => {
  const { w, h } = s.env.size;
  return { x: w - PAD - BAR_W - 12, y: h * 0.2, h: h * 0.55 };
};

const drawBar = (g, s) => {
  const b = barRect(s);
  g.fillStyle = 'rgba(120,150,255,0.15)';
  g.fillRect(b.x, b.y, BAR_W, b.h);
  const top = b.y + b.h * (1 - s.zone.c - s.zone.w / 2);
  g.fillStyle = hsl(46, 90, 58, s.inside ? 0.85 : 0.45);
  g.fillRect(b.x, top, BAR_W, b.h * s.zone.w);
  const my = b.y + b.h * (1 - s.breath);
  g.fillStyle = s.inside ? '#fff2a8' : '#cfe0ff';
  g.fillRect(b.x - 6, my - 3, BAR_W + 12, 6);
};

const drawBalloon = (g, s) => {
  const { w, h } = s.env.size;
  const r = 26 + s.balloon * 54;
  const x = w * 0.36;
  const y = h * 0.36 - s.balloon * 14;
  g.strokeStyle = 'rgba(225,235,255,0.5)';
  g.beginPath();
  g.moveTo(x, y + r * 0.9);
  g.lineTo(x + 8, h * 0.62);
  g.stroke();
  groundShadow(g, x, h * 0.64, r * 0.7, r * 0.22);
  stackEllipse(g, { x, y, rx: r, ry: r * 1.1, layers: 10, hue: 340, step: 1.4, bulge: 0.2 });
};

const drawCandle = (g, f, x, y, breath) => {
  stackEllipse(g, { x, y, rx: 15, layers: 7, hue: 42, step: 2.2 });
  if (f.out > 0) return;
  const fh = 10 + breath * 26;
  const sway = breath * 8;
  glow(g, x + sway / 2, y - 28 - fh / 2, 32, 30, 0.35);
  g.fillStyle = hsl(36, 95, 62, 0.95);
  g.beginPath();
  g.ellipse(x + sway / 2, y - 22 - fh / 2, 5, fh / 2, 0.2 * sway, 0, Math.PI * 2);
  g.fill();
};

const drawBreath = (s, g) => {
  const { w, h } = s.env.size;
  drawBalloon(g, s);
  s.flames.forEach((f, i) => drawCandle(g, f, w * 0.12 + (i * (w * 0.62)) / (CANDLES - 1), h * 0.82, s.breath));
  drawBar(g, s);
  const mic = s.env.sensors.mic.active;
  drawLabel(g, mic ? 'sopla suave: marcador dentro del dorado' : 'mantén el dedo: más arriba = más soplo', w / 2, h - 16, 0.6);
};

const statusBreath = (s) => `Soplo ${Math.floor(s.score)}`;

export const createSoplo = (env) =>
  mechanic(
    'Sopla suave y constante: mantén el marcador en la zona dorada (sin mic: dedo)',
    makeBreath(env),
    { reset: resetBreath, down: downBreath, move: moveBreath, up: upHold, update: updateBreath, draw: drawBreath, status: statusBreath },
  );

const heightFraction = (s) => {
  const mic = s.env.sensors.mic;
  const { h } = s.env.size;
  if (s.drag.on) return clamp((s.drag.y - PAD) / (h - PAD * 2), 0, 1);
  if (!mic.active) return null;
  const m = mic.read();
  if (m.pitch > 0) return 1 - clamp(Math.log2(m.pitch / 90) / 2.3, 0, 1);
  return m.level > 0.06 ? 1 - clamp(m.level * 1.6, 0, 1) : null;
};

const makeFly = (env) => ({ env, drag: { on: false, y: 0 }, y: 0, rings: [], clock: 0, spawn: 0, score: 0, combo: 0, flash: 0 });

const resetFly = (s) => {
  Object.assign(s, { y: s.env.size.h * 0.6, rings: [], clock: 0, spawn: 1, score: 0, combo: 0, flash: 0 });
  s.drag.on = false;
};

const downFly = (s, p) => {
  Object.assign(s.drag, { on: true, y: p.y });
};

const upFly = (s) => {
  s.drag.on = false;
};

const spawnRing = (s) => {
  const { w, h } = s.env.size;
  s.rings.push({ x: w + 30, gapY: rand(h * 0.25, h * 0.75), done: false });
};

const judge = (s, ring) => {
  ring.done = true;
  const ok = Math.abs(s.y - ring.gapY) < RING_GAP / 2 - 12;
  s.combo = ok ? s.combo + 1 : 0;
  s.score += ok ? 1 : 0;
  s.flash = ok ? 1 : -1;
  s.env.fx.burst(s.env.size.w * 0.28, s.y, ok ? 16 : 8, ok ? 160 : 0, 150, 0.5);
  if (ok) s.env.audio.note(s.combo + 2, 0.2, { type: 'triangle', vol: 0.12 });
};

const updateFly = (s, dt) => {
  const { h } = s.env.size;
  s.clock += dt;
  const f = heightFraction(s);
  const target = f === null ? h - PAD - 40 : PAD + 30 + f * (h - PAD * 2 - 60);
  s.y = lerp(s.y, target, Math.min(1, dt * 6));
  s.spawn -= dt;
  if (s.spawn <= 0) {
    spawnRing(s);
    s.spawn = RING_EVERY;
  }
  for (const r of s.rings) {
    r.x -= RING_SPEED * dt;
    if (!r.done && r.x <= s.env.size.w * 0.28) judge(s, r);
  }
  s.rings = s.rings.filter((r) => r.x > -40);
  s.flash *= 0.92;
};

const drawRing = (g, r, h) => {
  g.fillStyle = hsl(200, 80, 60, 0.28);
  g.fillRect(r.x - 6, PAD, 12, r.gapY - RING_GAP / 2 - PAD);
  g.fillRect(r.x - 6, r.gapY + RING_GAP / 2, 12, h - PAD - r.gapY - RING_GAP / 2);
  glow(g, r.x, r.gapY, 70, 190, r.done ? 0.1 : 0.35);
  g.strokeStyle = hsl(190, 90, 70, r.done ? 0.3 : 0.9);
  g.lineWidth = 3;
  g.beginPath();
  g.ellipse(r.x, r.gapY, 12, RING_GAP / 2, 0, 0, Math.PI * 2);
  g.stroke();
};

const drawCreature = (g, s, x) => {
  const flap = Math.sin(s.clock * 14) * 10;
  const hue = s.flash < -0.2 ? 0 : 160;
  groundShadow(g, x, s.env.size.h - PAD - 8, 16 - (s.env.size.h - s.y) * 0.01, 6, 0.3);
  g.fillStyle = hsl(hue, 70, 62, 0.8);
  g.beginPath();
  g.ellipse(x - 6, s.y - 14 - flap, 22, 7, -0.5, 0, Math.PI * 2);
  g.fill();
  stackDisc(g, x, s.y, 16, 8, hue, { bulge: 0.5, lift: 8 });
};

const drawFly = (s, g) => {
  const { w, h } = s.env.size;
  s.rings.forEach((r) => drawRing(g, r, h));
  drawCreature(g, s, w * 0.28);
  drawLabel(g, s.env.sensors.mic.active ? 'canta grave = bajas · agudo o más fuerte = subes' : 'arrastra arriba / abajo', w / 2, h - 16, 0.6);
};

const statusFly = (s) => `Anillos ${s.score} · racha ${s.combo}`;

export const createTono = (env) =>
  mechanic('Tararea grave para bajar y agudo (o más fuerte) para subir; cruza los anillos', makeFly(env), {
    reset: resetFly,
    down: downFly,
    move: (s, p) => (s.drag.y = p.y),
    up: upFly,
    update: updateFly,
    draw: drawFly,
    status: statusFly,
  });
