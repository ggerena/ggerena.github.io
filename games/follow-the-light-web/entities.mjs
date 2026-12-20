import { collideCircle, isWall, neighborTiles } from './maze.mjs';

const GHOST_SPEED = 2.9;
const GHOST_RADIUS = 0.27;
export const HOVER = 0.6;
const HAND_SPEED = 1.45;
const MAX_HANDS = 3;
const MAX_OWN_SOULS = 5;

export function createGhost(x, y) {
  return { x, y, vx: 0, vy: 0, z: 0, alpha: 0, face: 1, trail: [], trailT: 0, grab: null, sink: 0, escape: 0, grace: 0, shake: 0 };
}

export function moveGhost(g, maze, input, dt) {
  const k = 1 - Math.exp(-dt * 7);
  g.vx += (input.x * GHOST_SPEED - g.vx) * k;
  g.vy += (input.y * GHOST_SPEED - g.vy) * k;
  corridorAssist(g, input, dt);
  g.x += g.vx * dt;
  g.y += g.vy * dt;
  collideCircle(maze, g, GHOST_RADIUS);
  collideCircle(maze, g, GHOST_RADIUS);
  if (Math.abs(g.vx) > 0.2) g.face = Math.sign(g.vx);
}

function corridorAssist(g, input, dt) {
  const ax = Math.abs(input.x);
  const ay = Math.abs(input.y);
  const rate = Math.min(1, dt * 7);
  if (ax > ay * 1.6) g.y += (Math.floor(g.y) + 0.5 - g.y) * rate * ax;
  else if (ay > ax * 1.6) g.x += (Math.floor(g.x) + 0.5 - g.x) * rate * ay;
}

export function updateTrail(g, dt) {
  g.trailT -= dt;
  g.trail.forEach(p => { p.life -= dt * 1.6; });
  g.trail = g.trail.filter(p => p.life > 0);
  const speed = Math.hypot(g.vx, g.vy);
  if (g.trailT > 0 || speed < 0.4) return;
  g.trailT = 0.05;
  g.trail.push({ x: g.x, y: g.y, z: g.z, life: 1 });
}

export function createSoul(tx, ty, own = false) {
  return { x: tx + 0.5, y: ty + 0.5, tx, ty, px: tx, py: ty, hx: tx, hy: ty, own, phase: Math.random() * 6.28, alpha: own ? 0 : 1, speed: own ? 0.45 : 0.75 };
}

export function updateSoul(s, maze, dt) {
  s.phase += dt;
  s.alpha = Math.min(1, s.alpha + dt * 0.5);
  const cx = s.tx + 0.5;
  const cy = s.ty + 0.5;
  const dx = cx - s.x;
  const dy = cy - s.y;
  const d = Math.hypot(dx, dy);
  const step = s.speed * dt;
  if (d > step) {
    s.x += (dx / d) * step;
    s.y += (dy / d) * step;
    return;
  }
  s.x = cx;
  s.y = cy;
  pickSoulTarget(s, maze);
}

function pickSoulTarget(s, maze) {
  let options = neighborTiles(maze, s.tx, s.ty).filter(n => n.x !== s.px || n.y !== s.py);
  if (s.own) options = options.filter(n => Math.abs(n.x - s.hx) + Math.abs(n.y - s.hy) <= 3);
  if (!options.length) options = [{ x: s.px, y: s.py }];
  const next = options[Math.floor(Math.random() * options.length)];
  s.px = s.tx;
  s.py = s.ty;
  s.tx = next.x;
  s.ty = next.y;
}

export function addOwnSoul(souls, g) {
  souls.push(createSoul(Math.floor(g.x), Math.floor(g.y), true));
  const own = souls.filter(s => s.own);
  if (own.length > MAX_OWN_SOULS) souls.splice(souls.indexOf(own[0]), 1);
}

function createHand(x, y) {
  return { x, y, emerge: 0, retract: false, seed: Math.random() * 1000, reach: 0, curl: 0 };
}

export function spawnHandNear(hands, g, maze) {
  if (hands.filter(h => !h.retract).length >= MAX_HANDS) return null;
  const spots = handSpots(g, maze);
  if (!spots.length) return null;
  const spot = spots[Math.floor(Math.random() * spots.length)];
  const hand = createHand(spot.x, spot.y);
  hands.push(hand);
  return hand;
}

function handSpots(g, maze) {
  const tx = Math.floor(g.x);
  const ty = Math.floor(g.y);
  const tiles = [{ x: tx, y: ty }, ...neighborTiles(maze, tx, ty)];
  return tiles
    .map(t => ({ x: t.x + 0.3 + Math.random() * 0.4, y: t.y + 0.3 + Math.random() * 0.4 }))
    .filter(p => {
      const d = Math.hypot(p.x - g.x, p.y - g.y);
      return d > 0.55 && d < 1.7;
    });
}

export function updateHand(h, g, maze, dt, active) {
  if (!active || h.retract) {
    h.retract = true;
    h.emerge -= dt * 1.5;
    h.curl = Math.max(0, h.curl - dt * 2);
    return h.emerge > 0;
  }
  h.emerge = Math.min(1, h.emerge + dt * 1.7);
  if (g.grab === h) {
    h.curl = Math.min(1, h.curl + dt * 4);
    return true;
  }
  if (h.emerge >= 0.85) chase(h, g, maze, dt);
  return true;
}

function chase(h, g, maze, dt) {
  const dx = g.x - h.x;
  const dy = g.y - h.y;
  const d = Math.hypot(dx, dy) || 1;
  const nx = h.x + (dx / d) * HAND_SPEED * dt;
  const ny = h.y + (dy / d) * HAND_SPEED * dt;
  if (!isWall(maze, Math.floor(nx), Math.floor(h.y))) h.x = nx;
  if (!isWall(maze, Math.floor(h.x), Math.floor(ny))) h.y = ny;
  h.reach = Math.min(1, h.reach + dt * 2);
}

export function handTouches(h, g) {
  return !h.retract && h.emerge > 0.8 && Math.hypot(h.x - g.x, h.y - g.y) < 0.4;
}

export function updateCracks(cracks, g, level, dt) {
  cracks.forEach(c => {
    c.life = level > 0 ? Math.min(level, c.life + dt * 1.5) : c.life - dt * 0.8;
  });
  const alive = cracks.filter(c => c.life > 0);
  if (level <= 0) return alive;
  const near = alive.some(c => Math.hypot(c.x - g.x, c.y - g.y) < 1.1);
  if (!near) alive.push({ x: g.x, y: g.y, seed: Math.random() * 1000, life: 0.01 });
  return alive.slice(-5);
}

export function updateMotes(motes, light, dt) {
  motes.forEach(m => {
    m.z += m.vz * dt;
    m.x += Math.sin(m.z * 3 + m.seed) * dt * 0.15;
    m.life -= dt;
  });
  const alive = motes.filter(m => m.life > 0);
  if (Math.random() < dt * 9) alive.push(newMote(light));
  return alive;
}

function newMote(light) {
  return {
    x: light.x + 0.5 + (Math.random() - 0.5) * 1.6,
    y: light.y + 0.5 + (Math.random() - 0.5) * 1.2,
    z: Math.random() * 0.3,
    vz: 0.3 + Math.random() * 0.4,
    life: 1.8 + Math.random() * 1.4,
    seed: Math.random() * 6.28,
  };
}
