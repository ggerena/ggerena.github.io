import { PAD, TAU, clamp, lerp, stackDisc, groundShadow, glow, drawLabel, hsl, mechanic } from './render25d.mjs';

const FACE = [
  { id: 0, name: 'A', dx: 0, dy: 1, hue: 140 },
  { id: 1, name: 'B', dx: 1, dy: 0, hue: 10 },
  { id: 2, name: 'X', dx: -1, dy: 0, hue: 210 },
  { id: 3, name: 'Y', dx: 0, dy: -1, hue: 50 },
];
const SMALL = [
  { id: 4, name: 'L', fx: 0.25, fy: 0.14, wide: true },
  { id: 5, name: 'R', fx: 0.75, fy: 0.14, wide: true },
  { id: 8, name: 'Select', fx: 0.4, fy: 0.26, wide: false },
  { id: 9, name: 'Start', fx: 0.6, fy: 0.26, wide: false },
];
const ARMS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const SWAPPED = { 0: 1, 1: 0 };
const ARENA_SPEED = 230;
const ARENA_R = 15;
const DASH_TIME = 0.18;
const BTN = { w: 118, h: 38 };

const mapping = { swap: false };

const slot = (id) => (mapping.swap && id in SWAPPED ? SWAPPED[id] : id);
const faceName = (f) => FACE.find((x) => x.id === slot(f.id)).name;
const padOf = (s) => s.env.sensors.pad.read();
const lit = (s, id) => Boolean(s.pad.buttons[id]);

const makeZone = (env) => ({ env, pad: padOf({ env }), rumbleAt: -9, clock: 0 });

const hitBtn = (rect, p) => Math.abs(p.x - rect.x) < BTN.w / 2 && Math.abs(p.y - rect.y) < BTN.h / 2;

const btnRects = (s) => {
  const { w, h } = s.env.size;
  return { swap: { x: w * 0.3, y: h - 44 }, rumble: { x: w * 0.7, y: h - 44 } };
};

const tapZone = (s, p) => {
  const r = btnRects(s);
  if (hitBtn(r.swap, p)) mapping.swap = !mapping.swap;
  if (!hitBtn(r.rumble, p)) return;
  s.rumbleAt = s.clock;
  s.env.sensors.pad.rumble();
};

const updateZone = (s, dt) => {
  s.clock += dt;
  s.pad = padOf(s);
};

const drawKey = (g, x, y, r, on, hue, text) => {
  groundShadow(g, x, y + 6, r, r * 0.45);
  if (on) glow(g, x, y, r * 2.4, hue, 0.7);
  stackDisc(g, x, y, r, on ? 4 : 7, on ? hue : 232, { lift: on ? 0 : 5, bulge: 0.3 });
  if (text) drawLabel(g, text, x, y + 4 - (on ? 0 : 5), 1, Math.max(11, r * 0.8));
};

const drawDpad = (s, g, cx, cy, r) => {
  const d = s.pad.dir;
  ARMS.forEach(([dx, dy]) => {
    const on = (dx !== 0 && d.x === dx) || (dy !== 0 && d.y === dy);
    drawKey(g, cx + dx * r * 1.7, cy + dy * r * 1.7, r * 0.75, on, 190, '');
  });
  drawLabel(g, 'cruceta', cx, cy + 4, 0.5, 10);
};

const drawFace = (s, g, cx, cy, r) => {
  FACE.forEach((f) => drawKey(g, cx + f.dx * r * 1.7, cy + f.dy * r * 1.7, r * 0.75, lit(s, f.id), f.hue, faceName(f)));
};

const drawSmall = (s, g) => {
  const { w, h } = s.env.size;
  SMALL.forEach((k) => {
    drawKey(g, w * k.fx, h * k.fy, k.wide ? 24 : 15, lit(s, k.id), 200, k.wide ? k.name : '');
    if (!k.wide) drawLabel(g, k.name, w * k.fx, h * k.fy + 30, 0.55, 10);
  });
};

const drawStick = (g, cx, cy, v, pressed) => {
  g.strokeStyle = hsl(220, 50, 55, 0.5);
  g.lineWidth = 2;
  g.beginPath();
  g.arc(cx, cy, 34, 0, TAU);
  g.stroke();
  drawKey(g, cx + v.x * 22, cy + v.y * 22, 14, Boolean(pressed) || Math.hypot(v.x, v.y) > 0.4, 280, '');
};

const drawButton = (g, rect, text, on) => {
  g.fillStyle = on ? hsl(190, 80, 55, 0.9) : 'rgba(120,150,255,0.18)';
  g.strokeStyle = hsl(200, 80, 70, 0.7);
  g.lineWidth = 2;
  g.beginPath();
  g.roundRect(rect.x - BTN.w / 2, rect.y - BTN.h / 2, BTN.w, BTN.h, 10);
  g.fill();
  g.stroke();
  drawLabel(g, text, rect.x, rect.y + 5, 1, 14);
};

const drawHeader = (s, g) => {
  const { w } = s.env.size;
  const p = s.pad;
  const name = p.connected ? p.id.replace(/\(.*?\)/g, '').trim().slice(0, 42) : 'Sin control: conéctalo y pulsa un botón';
  drawLabel(g, name, w / 2, PAD + 14, p.connected ? 1 : 0.6, 13);
  if (p.connected) drawLabel(g, p.standard ? 'mapeo estándar' : 'mapeo propio', w / 2, PAD + 30, 0.5, 11);
};

const drawZone = (s, g) => {
  const { w, h } = s.env.size;
  drawHeader(s, g);
  drawSmall(s, g);
  drawDpad(s, g, w * 0.25, h * 0.42, 22);
  drawFace(s, g, w * 0.75, h * 0.42, 22);
  drawStick(g, w * 0.3, h * 0.65, s.pad.left, s.pad.buttons[10]);
  drawStick(g, w * 0.7, h * 0.65, s.pad.right, s.pad.buttons[11]);
  const r = btnRects(s);
  drawButton(g, r.swap, mapping.swap ? 'A⇄B activo' : 'A⇄B', mapping.swap);
  drawButton(g, r.rumble, s.pad.rumble ? 'Vibrar' : 'Sin vibración', s.clock - s.rumbleAt < 0.3);
};

const statusZone = (s) => (s.pad.connected ? `🎮 ${s.pad.buttons.filter(Boolean).length} botones` : 'sin control');

export const createZonaPad = (env) =>
  mechanic('Conecta el control USB-C y pulsa botones: se encienden al instante. A⇄B cambia A y B', makeZone(env), {
    reset: (s) => Object.assign(s, { rumbleAt: -9, clock: 0 }),
    down: tapZone,
    move: () => {},
    up: () => {},
    update: updateZone,
    draw: drawZone,
    status: statusZone,
  });

const makeArena = (env) => ({ env, pad: padOf({ env }), x: 0, y: 0, dash: 0, drag: { on: false, x: 0, y: 0 }, orbs: [], score: 0 });

const spawnOrb = (s) => ({
  x: PAD + 30 + Math.random() * (s.env.size.w - PAD * 2 - 60),
  y: PAD + 50 + Math.random() * (s.env.size.h - PAD * 2 - 90),
});

const resetArena = (s) => {
  Object.assign(s, { x: s.env.size.w / 2, y: s.env.size.h / 2, dash: 0, score: 0 });
  s.orbs = [spawnOrb(s), spawnOrb(s), spawnOrb(s)];
  s.drag.on = false;
};

const dragArena = (s, p) => Object.assign(s.drag, { on: true, x: p.x, y: p.y });

const fingerDir = (s) => {
  if (!s.drag.on) return { x: 0, y: 0 };
  const dx = s.drag.x - s.x;
  const dy = s.drag.y - s.y;
  const len = Math.hypot(dx, dy);
  return len < 6 ? { x: 0, y: 0 } : { x: dx / len, y: dy / len };
};

const arenaMove = (s) => {
  const p = s.pad;
  if (Math.hypot(p.left.x, p.left.y) > 0) return p.left;
  if (p.dir.x || p.dir.y) return { x: p.dir.x * 0.7, y: p.dir.y * 0.7 };
  return fingerDir(s);
};

const eatOrbs = (s) => {
  s.orbs = s.orbs.map((o) => {
    if (Math.hypot(o.x - s.x, o.y - s.y) > ARENA_R + 14) return o;
    s.score++;
    s.env.fx.burst(o.x, o.y, 16, 150, 200, 0.5);
    s.env.audio.bell(s.score + 2, 0.1);
    return spawnOrb(s);
  });
};

const updateArena = (s, dt) => {
  s.pad = padOf(s);
  const v = arenaMove(s);
  if ((s.pad.buttons[slot(0)] || s.pad.buttons[slot(1)]) && s.dash <= 0) s.dash = DASH_TIME;
  s.dash = Math.max(0, s.dash - dt);
  const speed = ARENA_SPEED * (s.dash > 0 ? 2.4 : 1);
  const { w, h } = s.env.size;
  s.x = clamp(s.x + v.x * speed * dt, PAD + ARENA_R, w - PAD - ARENA_R);
  s.y = clamp(s.y + v.y * speed * dt, PAD + ARENA_R + 20, h - PAD - ARENA_R);
  eatOrbs(s);
};

const drawArena = (s, g) => {
  const { w, h } = s.env.size;
  s.orbs.forEach((o) => {
    glow(g, o.x, o.y - 6, 28, 50, 0.45);
    stackDisc(g, o.x, o.y, 9, 5, 50, { bulge: 0.5, lift: 5 });
  });
  groundShadow(g, s.x, s.y + 8, ARENA_R, ARENA_R * 0.45);
  if (s.dash > 0) glow(g, s.x, s.y, 60, 190, lerp(0, 0.8, s.dash / DASH_TIME));
  stackDisc(g, s.x, s.y, ARENA_R, 8, 195, { bulge: 0.5, lift: 9 });
  drawLabel(g, s.pad.connected ? 'stick o cruceta: mover · A o B: impulso' : 'sin control: arrastra el dedo para mover', w / 2, h - 16, 0.6);
};

export const createArenaPad = (env) =>
  mechanic('Mini-arena: mueve con stick o cruceta, A/B da impulso. Prueba la latencia y recoge orbes', makeArena(env), {
    reset: resetArena,
    down: dragArena,
    move: dragArena,
    up: (s) => (s.drag.on = false),
    update: updateArena,
    draw: drawArena,
    status: (s) => `Orbes ${s.score}`,
  });
