import { PAD, clamp, dist, rand, stackDisc, stackEllipse, groundShadow, glow, drawLabel, hsl, mechanic } from './render25d.mjs';

const TOWER_R = 20;
const TIP_R = 11;
const GOAL_R = 46;
const SOLID_TIME = 1.4;
const WALK = 430;
const SHADOW_K = 3;
const MIN_LAMP = 56;

const makeState = (env) => ({
  env,
  level: { tower: { x: 0, y: 0 }, goal: { x: 0, y: 0 }, start: { x: 0, y: 0 }, band: { x: 0, y: 0, w: 0, h: 0 }, vertical: false },
  lamp: { x: 0, y: 0 },
  hero: { x: 0, y: 0, fall: 0 },
  grab: { on: false, ox: 0, oy: 0 },
  mode: 'aim',
  bridge: null,
  walk: null,
  timer: 0,
  score: 0,
  streak: 0,
  clock: 0,
});

const mapper = (w, h, vertical, flip) => (a, b) => {
  const aa = flip ? (vertical ? w : h) - a : a;
  return vertical ? { x: aa, y: b } : { x: b, y: aa };
};

const nearestOnSegment = (a, b, p) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return { x: a.x + dx * t, y: a.y + dy * t };
};

const castShadow = (lamp, tower) => {
  const dx = tower.x - lamp.x;
  const dy = tower.y - lamp.y;
  const d = Math.max(Math.hypot(dx, dy), 1);
  const ux = dx / d;
  const uy = dy / d;
  const tip = { x: tower.x + ux * d * SHADOW_K, y: tower.y + uy * d * SHADOW_K };
  const side = (p, r, k) => ({ x: p.x - uy * r * k, y: p.y + ux * r * k });
  const poly = [side(tower, TOWER_R, 1), side(tip, TIP_R, 1), side(tip, TIP_R, -1), side(tower, TOWER_R, -1)];
  return { base: { x: tower.x, y: tower.y }, tip, ux, uy, poly };
};

const connects = (shadow, goal) => {
  const near = nearestOnSegment(shadow.base, shadow.tip, goal);
  return dist(goal.x, goal.y, near.x, near.y) < GOAL_R * 0.8;
};

const polyPath = (g, poly) => {
  g.beginPath();
  poly.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
  g.closePath();
};

const resetMode = (s) => {
  Object.assign(s, { mode: 'aim', bridge: null, walk: null });
  Object.assign(s.hero, s.level.start, { fall: 0 });
};

const buildLevel = (s) => {
  const { w, h } = s.env.size;
  const { level } = s;
  const vertical = Math.random() < 0.5;
  const A = vertical ? w : h;
  const B = vertical ? h : w;
  const T = clamp(Math.min(w, h) * 0.3, 90, 130);
  const map = mapper(w, h, vertical, Math.random() < 0.5);
  const aTower = Math.max(PAD + 40, A / 2 - T / 2 - 30);
  const bTower = rand(B * 0.3, B * 0.7);
  const side = bTower < B / 2 ? 1 : -1;
  level.vertical = vertical;
  level.band = vertical
    ? { x: w / 2 - T / 2, y: PAD, w: T, h: h - PAD * 2 }
    : { x: PAD, y: h / 2 - T / 2, w: w - PAD * 2, h: T };
  level.tower = map(aTower, bTower);
  const bGoal = clamp(bTower + rand(-0.35, 0.35) * B, B * 0.15, B * 0.85);
  level.goal = map(Math.min(A - PAD - 50, A / 2 + T / 2 + 60), bGoal);
  level.start = map(aTower, clamp(bTower + side * 90, PAD + 20, B - PAD - 20));
  Object.assign(s.lamp, map(Math.max(PAD + 10, aTower - 40), clamp(bTower - side * 70, PAD + 10, B - PAD - 10)));
};

const lampReach = (s) => {
  const { tower, goal } = s.level;
  const { w, h } = s.env.size;
  const gap = dist(tower.x, tower.y, goal.x, goal.y);
  const d = Math.max(MIN_LAMP + 10, (gap / SHADOW_K) * 1.15);
  const x = tower.x - ((goal.x - tower.x) / gap) * d;
  const y = tower.y - ((goal.y - tower.y) / gap) * d;
  return x > PAD + 10 && x < w - PAD - 10 && y > PAD + 10 && y < h - PAD - 10;
};

const newLevel = (s) => {
  for (let i = 0; i < 30; i++) {
    buildLevel(s);
    if (lampReach(s)) break;
  }
  resetMode(s);
};

const reset = (s) => {
  Object.assign(s, { score: 0, streak: 0 });
  newLevel(s);
};

const inBand = (b, p) => p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h;

const placeLamp = (s, x, y) => {
  const { w, h } = s.env.size;
  const t = s.level.tower;
  let nx = clamp(x, PAD + 10, w - PAD - 10);
  let ny = clamp(y, PAD + 10, h - PAD - 10);
  const d = dist(nx, ny, t.x, t.y);
  if (d < MIN_LAMP) {
    nx = d < 1 ? t.x + MIN_LAMP : t.x + ((nx - t.x) * MIN_LAMP) / d;
    ny = t.y + ((ny - t.y) * MIN_LAMP) / Math.max(d, 1);
  }
  Object.assign(s.lamp, { x: nx, y: ny });
};

const down = (s, p) => {
  if (s.mode !== 'aim') return;
  const { lamp, grab } = s;
  const near = dist(p.x, p.y, lamp.x, lamp.y) < 70;
  Object.assign(grab, { on: true, ox: near ? lamp.x - p.x : 0, oy: near ? lamp.y - p.y : 0 });
  placeLamp(s, p.x + grab.ox, p.y + grab.oy);
  s.env.audio.tone(520, 0.08, { vol: 0.08 });
};

const move = (s, p) => {
  if (s.grab.on) placeLamp(s, p.x + s.grab.ox, p.y + s.grab.oy);
};

const makePath = (s, sh) => {
  const foot = { x: sh.base.x + sh.ux * (TOWER_R + 8), y: sh.base.y + sh.uy * (TOWER_R + 8) };
  const cross = nearestOnSegment(sh.base, sh.tip, s.level.goal);
  return { path: [foot, cross, { x: s.level.goal.x, y: s.level.goal.y }], idx: 0 };
};

const solidify = (s) => {
  const sh = castShadow(s.lamp, s.level.tower);
  const valid = connects(sh, s.level.goal);
  Object.assign(s, { bridge: { sh, valid, t: SOLID_TIME }, mode: 'solid', walk: valid ? makePath(s, sh) : null });
  s.env.cam.kick(3);
  if (valid) return s.env.audio.chord(s.streak + 1, 3);
  s.streak = 0;
  s.env.audio.tone(150, 0.3, { type: 'sawtooth', to: 90, vol: 0.1 });
};

const up = (s) => {
  if (!s.grab.on) return;
  s.grab.on = false;
  if (s.mode === 'aim') solidify(s);
};

const stepWalk = (s, dt) => {
  const { hero, walk } = s;
  let budget = WALK * dt;
  while (budget > 0 && walk.idx < walk.path.length) {
    const p = walk.path[walk.idx];
    const d = dist(hero.x, hero.y, p.x, p.y);
    const k = Math.min(1, budget / Math.max(d, 1e-6));
    hero.x += (p.x - hero.x) * k;
    hero.y += (p.y - hero.y) * k;
    budget -= d;
    if (k >= 1) walk.idx++;
  }
};

const arrive = (s) => {
  const { goal } = s.level;
  s.score++;
  s.streak++;
  Object.assign(s, { mode: 'win', timer: 0.9 });
  s.env.fx.burst(goal.x, goal.y, 30, 150, 240, 0.8);
  s.env.audio.chord(s.streak + 2, 4);
  s.env.cam.kick(5);
};

const fall = (s) => {
  Object.assign(s, { mode: 'fall', timer: 0, streak: 0 });
  s.env.audio.tone(400, 0.5, { to: 70, type: 'triangle', vol: 0.15 });
};

const stepSolid = (s, dt) => {
  s.bridge.t -= dt;
  if (s.walk) stepWalk(s, dt);
  if (s.walk && s.walk.idx >= s.walk.path.length) return arrive(s);
  if (s.bridge.t > 0) return;
  if (inBand(s.level.band, s.hero)) return fall(s);
  Object.assign(s, { mode: 'aim', bridge: null, walk: null });
};

const stepEnd = (s, dt) => {
  const falling = s.mode === 'fall';
  s.timer += falling ? dt / 0.6 : -dt;
  if (s.bridge) s.bridge.t -= dt;
  if (falling) s.hero.fall = clamp(s.timer, 0, 1);
  if (falling ? s.timer < 1 : s.timer > 0) return;
  if (falling) resetMode(s);
  else newLevel(s);
};

const update = (s, dt) => {
  s.clock += dt;
  if (s.mode === 'solid') stepSolid(s, dt);
  else if (s.mode !== 'aim') stepEnd(s, dt);
};

const bandGradient = (g, b, vertical) => {
  const grad = vertical ? g.createLinearGradient(b.x, 0, b.x + b.w, 0) : g.createLinearGradient(0, b.y, 0, b.y + b.h);
  grad.addColorStop(0, '#050414');
  grad.addColorStop(0.5, '#150b33');
  grad.addColorStop(1, '#050414');
  return grad;
};

const drawBand = (s, g) => {
  const { band: b, vertical } = s.level;
  g.fillStyle = bandGradient(g, b, vertical);
  g.fillRect(b.x, b.y, b.w, b.h);
  g.fillStyle = 'rgba(90,110,220,0.25)';
  for (let i = 0; i < 6; i++) {
    if (vertical) g.fillRect(b.x + i * 2, b.y, 2, b.h);
    else g.fillRect(b.x, b.y + i * 2, b.w, 2);
  }
  g.strokeStyle = 'rgba(150,170,255,0.5)';
  g.lineWidth = 2;
  g.strokeRect(b.x, b.y, b.w, b.h);
};

const drawGoal = (s, g) => {
  const { goal } = s.level;
  const pulse = 0.5 + 0.5 * Math.sin(s.clock * 4);
  glow(g, goal.x, goal.y, 80, 150, 0.25 + 0.15 * pulse);
  stackEllipse(g, { x: goal.x, y: goal.y, rx: GOAL_R, layers: 3, hue: 160, step: 2 });
  drawLabel(g, 'meta', goal.x, goal.y + 5, 0.7);
};

const drawPreview = (s, g) => {
  const sh = castShadow(s.lamp, s.level.tower);
  const ok = connects(sh, s.level.goal);
  polyPath(g, sh.poly);
  g.fillStyle = 'rgba(0,0,10,0.62)';
  g.fill();
  g.strokeStyle = ok ? hsl(150, 90, 65, 0.9) : hsl(45, 90, 70, 0.55);
  g.lineWidth = 2;
  g.setLineDash([6, 6]);
  g.stroke();
  g.setLineDash([]);
};

const drawBridge = (s, g) => {
  const { sh, valid, t } = s.bridge;
  const a = clamp(t / SOLID_TIME, 0, 1);
  const alpha = (0.35 + 0.5 * a) * (a < 0.3 ? 0.55 + 0.45 * Math.sin(s.clock * 40) : 1);
  const hue = valid ? 185 : 350;
  const grad = g.createLinearGradient(sh.base.x, sh.base.y, sh.tip.x, sh.tip.y);
  grad.addColorStop(0, hsl(hue, 90, 60, alpha));
  grad.addColorStop(1, hsl(hue + 40, 90, 75, alpha));
  polyPath(g, sh.poly);
  g.fillStyle = grad;
  g.fill();
  g.strokeStyle = hsl(hue, 100, 78, Math.min(1, alpha + 0.2));
  g.lineWidth = 3;
  g.stroke();
  drawLabel(g, Math.max(0, t).toFixed(1), (sh.base.x + sh.tip.x) / 2, (sh.base.y + sh.tip.y) / 2 + 4, 0.9, 16);
};

const drawTower = (s, g) => {
  const t = s.level.tower;
  groundShadow(g, t.x, t.y + 4, TOWER_R + 4, (TOWER_R + 4) * 0.5, 0.45);
  stackEllipse(g, { x: t.x, y: t.y, rx: TOWER_R, layers: 26, hue: 265, step: 3.4, taper: 0.45 });
  glow(g, t.x, t.y - 88, 30, 280, 0.45);
};

const drawLamp = (s, g) => {
  const { lamp, level } = s;
  g.strokeStyle = hsl(48, 90, 70, 0.25);
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(lamp.x, lamp.y - 20);
  g.lineTo(level.tower.x, level.tower.y - 40);
  g.stroke();
  glow(g, lamp.x, lamp.y - 20, 150, 48, s.grab.on ? 0.4 : 0.28);
  groundShadow(g, lamp.x, lamp.y + 3, 9, 5, 0.35);
  stackDisc(g, lamp.x, lamp.y, 9, 7, 48, { bulge: 0.6, lift: 18 });
};

const drawHero = (s, g) => {
  const { hero } = s;
  const k = 1 - hero.fall;
  if (k <= 0.02) return;
  const bob = s.mode === 'solid' && s.walk ? Math.abs(Math.sin(s.clock * 20)) * 3 : 0;
  groundShadow(g, hero.x, hero.y + 3, 10 * k, 5 * k, 0.4);
  stackDisc(g, hero.x, hero.y, 11 * k, 8, 160, { bulge: 0.5, lift: 6 + bob });
};

const draw = (s, g) => {
  drawBand(s, g);
  drawGoal(s, g);
  if (s.bridge) drawBridge(s, g);
  else drawPreview(s, g);
  drawTower(s, g);
  drawHero(s, g);
  drawLamp(s, g);
};

const status = (s) => `Puentes ${s.score}${s.streak > 1 ? ` · racha ×${s.streak}` : ''}`;

export const createSombra = (env) =>
  mechanic('Arrastra el farol · suelta: la sombra es puente', makeState(env), { reset, down, move, up, update, draw, status });
