import { PAD, dist, rand, createTrail, stackDisc, stackEllipse, groundShadow, glow, drawLabel, hsl, bounceInArena, mechanic } from './render25d.mjs';

const DELAY = 2;
const PLATE_R = 38;
const HERO_R = 15;

const makeState = (env) => ({
  env,
  hero: { x: 0, y: 0, vx: 0, vy: 0 },
  aim: { on: false, x: 0, y: 0 },
  heroTrail: createTrail(0.45),
  echoTrail: createTrail(0.6),
  hist: [],
  echo: null,
  plates: [],
  clock: 0,
  hold: 0,
  score: 0,
});

const covers = (plate, who) => who !== null && dist(plate.x, plate.y, who.x, who.y) < PLATE_R;

const farFrom = (p, who, gap) => !who || dist(p.x, p.y, who.x, who.y) > gap;

const makePair = (s) => {
  const { w, h } = s.env.size;
  const spot = () => ({ x: rand(PAD + 60, w - PAD - 60), y: rand(PAD + 80, h - PAD - 60), press: 0 });
  let pair = [spot(), spot()];
  for (let i = 0; i < 40; i++) {
    const apart = dist(pair[0].x, pair[0].y, pair[1].x, pair[1].y) > 170;
    if (apart && pair.every((p) => farFrom(p, s.hero, 90) && farFrom(p, s.echo, 90))) break;
    pair = [spot(), spot()];
  }
  return pair;
};

const reset = (s) => {
  Object.assign(s.hero, { x: s.env.size.w / 2, y: s.env.size.h * 0.55, vx: 0, vy: 0 });
  Object.assign(s, { hist: [], echo: null, clock: 0, hold: 0, score: 0 });
  s.aim.on = false;
  s.heroTrail.clear();
  s.echoTrail.clear();
  s.plates = makePair(s);
};

const down = (s, p) => {
  Object.assign(s.aim, { on: true, x: p.x, y: p.y });
  s.env.audio.tone(330, 0.08, { vol: 0.08 });
};

const move = (s, p) => {
  Object.assign(s.aim, { x: p.x, y: p.y });
};

const up = (s) => {
  s.aim.on = false;
};

const sample = (hist, t) => {
  for (let i = 1; i < hist.length; i++) {
    if (hist[i].t < t) continue;
    const a = hist[i - 1];
    const b = hist[i];
    const k = (t - a.t) / Math.max(b.t - a.t, 1e-6);
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
  }
  return hist.length ? { ...hist[hist.length - 1] } : null;
};

const stepHero = (s, dt) => {
  const { hero, aim } = s;
  const ax = aim.on ? (aim.x - hero.x) * 55 - hero.vx * 9 : -hero.vx * 3;
  const ay = aim.on ? (aim.y - hero.y) * 55 - hero.vy * 9 : -hero.vy * 3;
  hero.vx += ax * dt;
  hero.vy += ay * dt;
  hero.x += hero.vx * dt;
  hero.y += hero.vy * dt;
  const hit = bounceInArena(hero, HERO_R, s.env.size.w, s.env.size.h, 0.5);
  if (hit && hit.speed > 150) s.env.audio.tone(160, 0.08, { type: 'triangle', vol: 0.08 });
};

const record = (s) => {
  const { hist, hero } = s;
  hist.push({ t: s.clock, x: hero.x, y: hero.y });
  while (hist.length > 2 && hist[1].t < s.clock - DELAY - 0.3) hist.shift();
  s.echo = s.clock >= DELAY ? sample(hist, s.clock - DELAY) : null;
  s.heroTrail.push(hero.x, hero.y);
  if (s.echo) s.echoTrail.push(s.echo.x, s.echo.y);
};

const activate = (s) => {
  s.score++;
  s.hold = 0;
  for (const p of s.plates) s.env.fx.burst(p.x, p.y, 22, 160, 220, 0.8);
  s.env.audio.chord(s.score, 4);
  s.env.cam.kick(4);
  s.plates = makePair(s);
};

const stepPlates = (s, dt) => {
  const [a, b] = s.plates;
  const { hero, echo } = s;
  const ok = (covers(a, hero) && covers(b, echo)) || (covers(b, hero) && covers(a, echo));
  for (const p of s.plates) {
    const on = covers(p, hero) || covers(p, echo);
    p.press += ((on ? 1 : 0) - p.press) * Math.min(1, dt * 14);
  }
  s.hold = ok ? s.hold + dt : Math.max(0, s.hold - dt * 2);
  if (s.hold > 0.14) activate(s);
};

const update = (s, dt) => {
  s.clock += dt;
  stepHero(s, dt);
  record(s);
  s.heroTrail.update(dt);
  s.echoTrail.update(dt);
  stepPlates(s, dt);
};

const drawPlate = (g, p) => {
  const lift = 4 * (1 - p.press);
  glow(g, p.x, p.y, 80, 160, 0.12 + 0.4 * p.press);
  stackEllipse(g, { x: p.x, y: p.y, rx: PLATE_R, layers: 4, hue: 160, step: 2, lift });
  g.strokeStyle = hsl(160, 90, 70, 0.4 + 0.5 * p.press);
  g.lineWidth = 2;
  g.beginPath();
  g.ellipse(p.x, p.y - lift - 6, PLATE_R * 0.6, PLATE_R * 0.33, 0, 0, Math.PI * 2);
  g.stroke();
};

const drawLink = (g, plates, hold) => {
  const [a, b] = plates;
  g.strokeStyle = hsl(160, 90, 70, 0.15 + Math.min(1, hold * 6) * 0.6);
  g.lineWidth = 2;
  g.setLineDash([5, 8]);
  g.beginPath();
  g.moveTo(a.x, a.y);
  g.lineTo(b.x, b.y);
  g.stroke();
  g.setLineDash([]);
};

const drawWho = (g, who, hue, alpha) => {
  groundShadow(g, who.x, who.y + 4, HERO_R * 0.9, HERO_R * 0.45, 0.35 * alpha);
  stackDisc(g, who.x, who.y, HERO_R, 9, hue, { bulge: 0.55, lift: 10, alpha });
};

const draw = (s, g) => {
  drawLink(g, s.plates, s.hold);
  for (const p of s.plates) drawPlate(g, p);
  s.echoTrail.draw(g, 290, 7, 0.8);
  s.heroTrail.draw(g, 190, 8);
  if (s.echo) drawWho(g, s.echo, 290, 0.55);
  drawWho(g, s.hero, 190, 1);
  if (s.clock < DELAY) drawLabel(g, `eco en ${Math.ceil(DELAY - s.clock)}`, s.hero.x, s.hero.y - 40, 0.6);
};

const status = (s) => `Pares ${s.score}`;

export const createEco = (env) =>
  mechanic('Tu eco te copia en 2 s: pisen las dos placas', makeState(env), { reset, down, move, up, update, draw, status });
