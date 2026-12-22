import { neighborTiles } from './maze.mjs';
import { inStrongLight } from './lamps.mjs';

const SPEED = 1.95;
const RUSH = 2.35;
const LOSE = 10;
const HEAR = 9;
const FADE = 1.6;
const REFORM = 3.5;
const CATCH = 0.48;
const GIVE_UP = 1.4;

export function createCuco(maze, mode, delay = 0) {
  const den = maze.marks.C?.[0];
  if (!den || !mode) return null;
  const c = { den, mode, t: 0, face: 1, field: null, key: -1, near: 0 };
  toDen(c);
  return Object.assign(c, { state: mode === 'sleep' ? 'sleep' : 'wait', timer: delay, alpha: 0 });
}

function toDen(c) {
  Object.assign(c, { x: c.den.x + 0.5, y: c.den.y + 0.5, tx: c.den.x, ty: c.den.y, stuck: 0 });
}

export function wakeCuco(c) {
  if (c?.state !== 'sleep') return false;
  Object.assign(c, { state: 'wait', timer: 0.6, alpha: 0.3 });
  return true;
}

export function dissipate(c) {
  Object.assign(c, { state: 'fade', timer: REFORM });
}

const STEPS = { sleep: () => null, wait: waitStep, hunt: huntStep, fade: fadeStep };

export function updateCuco(c, g, dt) {
  c.t += dt;
  c.near = c.state === 'hunt' || c.state === 'wait' ? closeness(pathDist(c, c.tx, c.ty)) : 0;
  return STEPS[c.state](c, g, dt);
}

function closeness(d) {
  return d < 0 ? 0 : Math.max(0, 1 - d / HEAR);
}

function pathDist(c, x, y) {
  if (!c.field) return -1;
  return c.field[y * c.w + x];
}

function waitStep(c, g, dt) {
  c.timer -= dt;
  c.alpha = Math.min(1, c.alpha + dt * 0.7);
  const d = pathDist(c, c.tx, c.ty);
  if (c.timer <= 0 && d >= 0 && d <= LOSE) c.state = 'hunt';
  return null;
}

function huntStep(c, g, dt) {
  const d = pathDist(c, c.tx, c.ty);
  if (d < 0 || d > LOSE || c.stuck > GIVE_UP) {
    dissipate(c);
    return null;
  }
  if (atTile(c)) chooseTile(c, g, dt);
  const goal = d === 0 ? g.ghost : { x: c.tx + 0.5, y: c.ty + 0.5 };
  glide(c, goal, (d < 3 ? RUSH : SPEED) * dt);
  return caught(c, g) ? 'catch' : null;
}

function atTile(c) {
  return Math.hypot(c.tx + 0.5 - c.x, c.ty + 0.5 - c.y) < 0.05;
}

function chooseTile(c, g, dt) {
  const here = pathDist(c, c.tx, c.ty);
  if (here === 0) return;
  const next = neighborTiles(g.maze, c.tx, c.ty)
    .filter(n => !inStrongLight(g, n.x + 0.5, n.y + 0.5))
    .map(n => ({ x: n.x, y: n.y, d: pathDist(c, n.x, n.y) }))
    .filter(n => n.d >= 0 && n.d < here)
    .sort((a, b) => a.d - b.d)[0];
  c.stuck = next ? 0 : c.stuck + dt;
  if (!next) return;
  c.tx = next.x;
  c.ty = next.y;
}

function glide(c, goal, step) {
  const dx = goal.x - c.x;
  const dy = goal.y - c.y;
  const d = Math.hypot(dx, dy);
  if (Math.abs(dx) > 0.05) c.face = Math.sign(dx);
  const k = d > step ? step / d : 1;
  c.x += dx * k;
  c.y += dy * k;
}

function caught(c, g) {
  const gh = g.ghost;
  if (c.alpha < 0.6 || gh.grace > 0) return false;
  if (Math.hypot(gh.x - c.x, gh.y - c.y) > CATCH) return false;
  return !inStrongLight(g, gh.x, gh.y);
}

function fadeStep(c, g, dt) {
  c.alpha = Math.max(0, c.alpha - dt / FADE);
  c.timer -= dt;
  if (c.alpha > 0 || c.timer > 0) return null;
  toDen(c);
  const d = pathDist(c, c.tx, c.ty);
  if (d < 0 || d >= 5) Object.assign(c, { state: 'wait', timer: 1.2 });
  return null;
}

export function trackGhost(c, maze, tile, field) {
  c.key = tile.i;
  c.w = maze.w;
  c.field = field;
}
