import { PAD, TAU, clamp, dist, rand, lerp, ease, stackDisc, groundShadow, glow, hsl, mechanic } from './render25d.mjs';

const MAX_AGE = 5;
const MIN_STEP = 7;
const MIN_AREA = 1800;
const SPARK_COUNT = 14;
const SPARK_R = 6;
const LOOP_TIME = 0.7;

const makeState = (env) => ({
  env,
  needle: { x: 0, y: 0 },
  target: { on: false, x: 0, y: 0 },
  thread: [],
  sparks: [],
  loops: [],
  score: 0,
  combo: 0,
  comboTimer: 0,
  clock: 0,
});

const cross = (ax, ay, bx, by) => ax * by - ay * bx;

const intersect = (p, q, r, s) => {
  const rx = q.x - p.x;
  const ry = q.y - p.y;
  const sx = s.x - r.x;
  const sy = s.y - r.y;
  const den = cross(rx, ry, sx, sy);
  if (Math.abs(den) < 1e-6) return null;
  const t = cross(r.x - p.x, r.y - p.y, sx, sy) / den;
  const u = cross(r.x - p.x, r.y - p.y, rx, ry) / den;
  const inside = t >= 0 && t <= 1 && u >= 0 && u <= 1;
  return inside ? { x: p.x + t * rx, y: p.y + t * ry } : null;
};

const polyArea = (poly) => {
  const total = poly.reduce((acc, p, i) => {
    const q = poly[(i + 1) % poly.length];
    return acc + cross(p.x, p.y, q.x, q.y);
  }, 0);
  return Math.abs(total) / 2;
};

const crossesEdge = (a, b, x, y) => a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x;

const inPoly = (poly, x, y) => {
  const flips = poly.filter((a, i) => crossesEdge(a, poly[(i + poly.length - 1) % poly.length], x, y));
  return flips.length % 2 === 1;
};

const centroid = (poly) => {
  const sum = poly.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / poly.length, y: sum.y / poly.length };
};

const spawnSpark = (s) => {
  const { w, h } = s.env.size;
  s.sparks.push({ x: rand(PAD + 30, w - PAD - 30), y: rand(PAD + 30, h - PAD - 30), a: rand(0, TAU), t: 0, cap: false, sx: 0, sy: 0 });
};

const reset = (s) => {
  Object.assign(s.needle, { x: s.env.size.w / 2, y: s.env.size.h / 2 });
  Object.assign(s, { thread: [], sparks: [], loops: [], score: 0, combo: 0 });
  s.target.on = false;
  for (let i = 0; i < SPARK_COUNT; i++) spawnSpark(s);
};

const startLoop = (s, poly) => {
  const caught = s.sparks.filter((sp) => !sp.cap && inPoly(poly, sp.x, sp.y));
  for (const sp of caught) Object.assign(sp, { cap: true, sx: sp.x, sy: sp.y });
  s.loops.push({ poly, c: centroid(poly), t: 0, caught });
  s.env.audio.tone(300, 0.2, { to: 600, type: 'triangle', vol: 0.1 });
};

const findCrossing = (thread) => {
  const n = thread.length;
  for (let i = 0; i < n - 3; i++) {
    const x = intersect(thread[i], thread[i + 1], thread[n - 2], thread[n - 1]);
    if (!x) continue;
    const poly = [x, ...thread.slice(i + 1, n - 1)];
    if (polyArea(poly) >= MIN_AREA) return { x, poly };
  }
  return null;
};

const tryClose = (s) => {
  if (s.thread.length < 8) return;
  const found = findCrossing(s.thread);
  if (!found) return;
  startLoop(s, found.poly);
  s.thread = [{ x: found.x.x, y: found.x.y, age: 0 }];
};

const addPoint = (s, x, y) => {
  s.thread.push({ x, y, age: 0 });
  tryClose(s);
};

const down = (s, p) => {
  Object.assign(s.needle, { x: p.x, y: p.y });
  Object.assign(s.target, { on: true, x: p.x, y: p.y });
  s.thread = [{ x: p.x, y: p.y, age: 0 }];
};

const move = (s, p) => {
  Object.assign(s.target, { x: p.x, y: p.y });
};

const up = (s, p) => {
  if (s.target.on) {
    const x = p ? p.x : s.target.x;
    const y = p ? p.y : s.target.y;
    Object.assign(s.needle, { x, y });
    const last = s.thread[s.thread.length - 1];
    if (!last || dist(last.x, last.y, x, y) >= 2) addPoint(s, x, y);
  }
  s.target.on = false;
};

const follow = (s, dt) => {
  const { needle, target, thread } = s;
  const k = Math.min(1, dt * 18);
  needle.x += (target.x - needle.x) * k;
  needle.y += (target.y - needle.y) * k;
  const last = thread[thread.length - 1];
  if (!last || dist(last.x, last.y, needle.x, needle.y) >= MIN_STEP) addPoint(s, needle.x, needle.y);
};

const ageThread = (s, dt) => {
  for (const p of s.thread) p.age += dt;
  while (s.thread.length && s.thread[0].age > MAX_AGE) s.thread.shift();
};

const wanderSpark = (sp, dt, w, h) => {
  const lo = PAD + 8;
  sp.t = Math.min(1, sp.t + dt * 2);
  if (sp.cap) return;
  sp.a += rand(-1, 1) * dt * 5;
  sp.x = clamp(sp.x + Math.cos(sp.a) * 42 * dt, lo, w - lo);
  sp.y = clamp(sp.y + Math.sin(sp.a) * 42 * dt, lo, h - lo);
  if (sp.x <= lo || sp.x >= w - lo || sp.y <= lo || sp.y >= h - lo) sp.a += Math.PI;
};

const finishLoop = (s, loop) => {
  const n = loop.caught.length;
  if (n === 0) {
    s.combo = 0;
    s.env.audio.tone(200, 0.2, { to: 110, vol: 0.08 });
    return;
  }
  s.combo++;
  s.comboTimer = 4;
  s.score += n * n * 10 * s.combo;
  s.env.fx.burst(loop.c.x, loop.c.y, 10 + n * 5, 48, 200, 0.8);
  s.env.audio.chord(s.combo + 1, Math.min(6, n + 1), 0.14);
  s.env.cam.kick(2 + n);
};

const pullCaught = (loop) => {
  const k = ease(loop.t);
  for (const sp of loop.caught) {
    sp.x = lerp(sp.sx, loop.c.x, k);
    sp.y = lerp(sp.sy, loop.c.y, k);
  }
};

const stepLoops = (s, dt) => {
  for (const loop of s.loops) {
    loop.t += dt / LOOP_TIME;
    pullCaught(loop);
  }
  const done = s.loops.filter((loop) => loop.t >= 1);
  done.forEach((loop) => finishLoop(s, loop));
  s.loops = s.loops.filter((loop) => loop.t < 1);
  const gone = new Set(done.flatMap((loop) => loop.caught));
  s.sparks = s.sparks.filter((sp) => !gone.has(sp));
  while (s.sparks.length < SPARK_COUNT) spawnSpark(s);
};

const update = (s, dt) => {
  const { w, h } = s.env.size;
  s.clock += dt;
  s.comboTimer = Math.max(0, s.comboTimer - dt);
  if (s.comboTimer === 0) s.combo = 0;
  ageThread(s, dt);
  if (s.target.on) follow(s, dt);
  for (const sp of s.sparks) wanderSpark(sp, dt, w, h);
  stepLoops(s, dt);
};

const strokeChunk = (g, thread, from, shift) => {
  const to = Math.min(from + 3, thread.length - 1);
  g.beginPath();
  g.moveTo(thread[from].x, thread[from].y + shift);
  for (let j = from + 1; j <= to; j++) g.lineTo(thread[j].x, thread[j].y + shift);
  g.stroke();
};

const drawChunkLight = (g, thread, i) => {
  const k = 1 - thread[i].age / MAX_AGE;
  g.strokeStyle = hsl(195, 95, 62, 0.28 * k);
  g.lineWidth = 11;
  strokeChunk(g, thread, i, 0);
  g.strokeStyle = hsl(190, 100, 85, 0.95 * k);
  g.lineWidth = 3;
  strokeChunk(g, thread, i, 0);
};

const drawThread = (g, thread) => {
  if (thread.length < 2) return;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = 'rgba(0,0,0,0.25)';
  g.lineWidth = 5;
  for (let i = 0; i < thread.length - 1; i += 3) strokeChunk(g, thread, i, 10);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < thread.length - 1; i += 3) drawChunkLight(g, thread, i);
  g.globalCompositeOperation = 'source-over';
};

const drawLoop = (g, loop) => {
  const k = ease(loop.t);
  const shrink = 1 - 0.92 * k;
  g.beginPath();
  loop.poly.forEach((p, i) => {
    const x = loop.c.x + (p.x - loop.c.x) * shrink;
    const y = loop.c.y + (p.y - loop.c.y) * shrink;
    if (i) g.lineTo(x, y);
    else g.moveTo(x, y);
  });
  g.closePath();
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = hsl(48, 95, 60, 0.15 + 0.35 * k);
  g.fill();
  g.strokeStyle = hsl(48, 100, 75, 0.9);
  g.lineWidth = 3;
  g.stroke();
  g.globalCompositeOperation = 'source-over';
};

const drawSpark = (g, sp, clock) => {
  const bob = Math.sin(clock * 4 + sp.a * 3) * 2;
  groundShadow(g, sp.x, sp.y + 3, SPARK_R, SPARK_R * 0.5, 0.3 * sp.t);
  glow(g, sp.x, sp.y - 8, 26, 48, 0.45 * sp.t);
  stackDisc(g, sp.x, sp.y, SPARK_R * sp.t, 5, 48, { bulge: 0.5, lift: 8 + bob });
};

const draw = (s, g) => {
  const { needle } = s;
  for (const sp of s.sparks) drawSpark(g, sp, s.clock);
  drawThread(g, s.thread);
  for (const loop of s.loops) drawLoop(g, loop);
  glow(g, needle.x, needle.y - 8, 44, 190, s.target.on ? 0.5 : 0.25);
  groundShadow(g, needle.x, needle.y + 3, 9, 5, 0.35);
  stackDisc(g, needle.x, needle.y, 9, 7, 190, { bulge: 0.6, lift: 8 });
};

const status = (s) => `Puntos ${s.score}${s.combo > 1 ? ` · combo ×${s.combo}` : ''}`;

export const createCostura = (env) =>
  mechanic('Arrastra y cierra un lazo sobre las chispas', makeState(env), { reset, down, move, up, update, draw, status });
