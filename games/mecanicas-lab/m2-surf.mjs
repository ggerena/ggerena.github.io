import { PAD, dist, rand, pick, createTrail, stackDisc, groundShadow, glow, hsl, bounceInArena, mechanic } from './render25d.mjs';

const DIRS = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];
const SPEED = 270;
const WINDOW = 84;
const SWIPE_MIN = 34;
const HERO_R = 15;
const NODE_R = 10;

const makeState = (env) => ({
  env,
  hero: { x: 0, y: 0, vx: 0, vy: 0 },
  swipe: { sx: 0, sy: 0, done: true },
  trail: createTrail(0.5),
  waves: [],
  nodes: [],
  waveTimer: 0,
  nodeTimer: 0,
  score: 0,
  combo: 0,
  boost: 0,
  flash: 0,
  clock: 0,
});

const span = (d, w, h) => {
  const vals = [0, w * d.x, h * d.y, w * d.x + h * d.y];
  return [Math.min(...vals), Math.max(...vals)];
};

const delta = (s, wave) => wave.f - (s.hero.x * wave.d.x + s.hero.y * wave.d.y);

const reset = (s) => {
  Object.assign(s.hero, { x: s.env.size.w / 2, y: s.env.size.h / 2, vx: 0, vy: 0 });
  Object.assign(s, { waves: [], nodes: [], waveTimer: 0.5, nodeTimer: 0.2, score: 0, combo: 0, boost: 0 });
  s.trail.clear();
};

const spawnWave = (s) => {
  const d = pick(DIRS);
  const [lo, hi] = span(d, s.env.size.w, s.env.size.h);
  s.waves.push({ d, f: lo - 30, end: hi + 30, surfed: false, missed: false });
  s.env.audio.tone(90, 0.3, { vol: 0.12 });
};

const spawnNode = (s) => {
  const { w, h } = s.env.size;
  s.nodes.push({ x: rand(PAD + 30, w - PAD - 30), y: rand(PAD + 30, h - PAD - 30), life: 5 });
};

const findWave = (s, ux, uy) =>
  s.waves.find((wave) => !wave.surfed && Math.abs(delta(s, wave)) < WINDOW && wave.d.x * ux + wave.d.y * uy > 0.62);

const surf = (s, wave, ux, uy) => {
  const { hero, env } = s;
  wave.surfed = true;
  s.combo++;
  s.boost = 2.2;
  s.flash = 0.3;
  s.score += 5 * s.combo;
  hero.vx = ux * (700 + s.combo * 20);
  hero.vy = uy * (700 + s.combo * 20);
  env.fx.burst(hero.x, hero.y, 26, 50, 260, 0.7);
  env.cam.kick(5);
  env.audio.tone(380, 0.3, { to: 900 + s.combo * 40, type: 'triangle', vol: 0.18 });
  env.audio.note(s.combo + 2, 0.4, { vol: 0.14 });
};

const nudge = (s, ux, uy) => {
  s.hero.vx += ux * 240;
  s.hero.vy += uy * 240;
  s.env.audio.tone(260, 0.07, { type: 'triangle', vol: 0.08 });
};

const doSwipe = (s, dx, dy) => {
  s.swipe.done = true;
  const len = Math.hypot(dx, dy) || 1;
  const wave = findWave(s, dx / len, dy / len);
  if (wave) surf(s, wave, dx / len, dy / len);
  else nudge(s, dx / len, dy / len);
};

const down = (s, p) => {
  Object.assign(s.swipe, { sx: p.x, sy: p.y, done: false });
};

const move = (s, p) => {
  const { swipe } = s;
  if (swipe.done) return;
  const dx = p.x - swipe.sx;
  const dy = p.y - swipe.sy;
  if (Math.hypot(dx, dy) > SWIPE_MIN) doSwipe(s, dx, dy);
};

const up = (s, p) => {
  const { swipe } = s;
  if (swipe.done) return;
  const dx = p.x - swipe.sx;
  const dy = p.y - swipe.sy;
  if (Math.hypot(dx, dy) > 16) doSwipe(s, dx, dy);
  swipe.done = true;
};

const missWave = (s, wave) => {
  wave.missed = true;
  if (s.combo === 0) return;
  s.combo = 0;
  s.env.audio.tone(170, 0.25, { type: 'sawtooth', to: 90, vol: 0.1 });
};

const stepWaves = (s, dt) => {
  s.waveTimer -= dt;
  if (s.waveTimer <= 0) {
    spawnWave(s);
    s.waveTimer = rand(1.8, 2.2);
  }
  for (const wave of s.waves) {
    wave.f += SPEED * dt;
    if (!wave.surfed && !wave.missed && delta(s, wave) > WINDOW) missWave(s, wave);
  }
  s.waves = s.waves.filter((wave) => wave.f < wave.end);
};

const collect = (s, node) => {
  s.score += 10 * (1 + Math.min(s.combo, 9));
  s.env.fx.burst(node.x, node.y, 12, 48, 160, 0.5);
  s.env.audio.bell(5 + Math.min(s.combo, 8), 0.1);
  node.life = 0;
};

const stepNodes = (s, dt) => {
  s.nodeTimer -= dt;
  if (s.nodeTimer <= 0 && s.nodes.length < 6) {
    spawnNode(s);
    s.nodeTimer = 1.1;
  }
  const pickR = HERO_R + NODE_R + (s.boost > 0 ? 30 : 6);
  for (const node of s.nodes) {
    node.life -= dt;
    if (dist(s.hero.x, s.hero.y, node.x, node.y) < pickR) collect(s, node);
  }
  s.nodes = s.nodes.filter((node) => node.life > 0);
};

const stepHero = (s, dt) => {
  const { hero } = s;
  const f = Math.exp(-1.6 * dt);
  hero.vx *= f;
  hero.vy *= f;
  hero.x += hero.vx * dt;
  hero.y += hero.vy * dt;
  bounceInArena(hero, HERO_R, s.env.size.w, s.env.size.h, 0.7);
  if (Math.hypot(hero.vx, hero.vy) > 30) s.trail.push(hero.x, hero.y);
};

const update = (s, dt) => {
  s.clock += dt;
  s.boost = Math.max(0, s.boost - dt);
  s.flash = Math.max(0, s.flash - dt);
  s.trail.update(dt);
  stepHero(s, dt);
  stepWaves(s, dt);
  stepNodes(s, dt);
};

const drawChevrons = (g, px, py, d) => {
  g.lineWidth = 2;
  g.strokeStyle = hsl(195, 95, 75, 0.5);
  for (let k = -7; k <= 7; k++) {
    const cx = px - d.y * k * 56;
    const cy = py + d.x * k * 56;
    g.beginPath();
    g.moveTo(cx - d.x * 16 + d.y * 10, cy - d.y * 16 - d.x * 10);
    g.lineTo(cx, cy);
    g.lineTo(cx - d.x * 16 - d.y * 10, cy - d.y * 16 + d.x * 10);
    g.stroke();
  }
};

const drawWave = (s, g, wave) => {
  const { w, h } = s.env.size;
  const d = wave.d;
  const off = wave.f - (w / 2) * d.x - (h / 2) * d.y;
  const px = w / 2 + d.x * off;
  const py = h / 2 + d.y * off;
  const len = Math.max(w, h);
  g.globalCompositeOperation = 'lighter';
  g.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const o = -i * 13;
    g.strokeStyle = hsl(195, 95, 68, (0.75 - i * 0.18) * (wave.surfed ? 0.4 : 1));
    g.lineWidth = 5 - i;
    g.beginPath();
    g.moveTo(px + d.x * o + d.y * len, py + d.y * o - d.x * len - i * 2);
    g.lineTo(px + d.x * o - d.y * len, py + d.y * o + d.x * len - i * 2);
    g.stroke();
  }
  drawChevrons(g, px, py, d);
  g.globalCompositeOperation = 'source-over';
};

const drawNode = (g, node, clock) => {
  if (node.life < 1.2 && Math.floor(clock * 10) % 2 === 0) return;
  const bob = Math.sin(clock * 4 + node.x) * 2;
  groundShadow(g, node.x, node.y + 3, NODE_R, NODE_R * 0.5, 0.3);
  glow(g, node.x, node.y - 8, 28, 48, 0.4);
  stackDisc(g, node.x, node.y, NODE_R, 6, 48, { bulge: 0.5, lift: 8 + bob });
};

const drawReady = (g, hero, clock) => {
  g.strokeStyle = hsl(140, 90, 65, 0.6 + 0.3 * Math.sin(clock * 18));
  g.lineWidth = 3;
  g.beginPath();
  g.ellipse(hero.x, hero.y, 34, 19, 0, 0, Math.PI * 2);
  g.stroke();
};

const drawHero = (s, g) => {
  const { hero } = s;
  s.trail.draw(g, s.boost > 0 ? 48 : 175, 9);
  if (s.waves.some((wave) => !wave.surfed && Math.abs(delta(s, wave)) < WINDOW)) drawReady(g, hero, s.clock);
  groundShadow(g, hero.x, hero.y + 4, HERO_R * 0.9, HERO_R * 0.45, 0.4);
  if (s.boost > 0 || s.flash > 0) glow(g, hero.x, hero.y - 10, 70 + s.flash * 120, 48, 0.55);
  stackDisc(g, hero.x, hero.y, HERO_R, 9, 175, { bulge: 0.55, lift: 10 });
};

const draw = (s, g) => {
  for (const wave of s.waves) drawWave(s, g, wave);
  for (const node of s.nodes) drawNode(g, node, s.clock);
  drawHero(s, g);
};

const status = (s) => `Puntos ${s.score}${s.combo > 0 ? ` · surf ×${s.combo}` : ''}`;

export const createSurf = (env) =>
  mechanic('Desliza con la onda cuando te alcance', makeState(env), { reset, down, move, up, update, draw, status });
