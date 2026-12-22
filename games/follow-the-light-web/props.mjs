import { PALETTE } from './sprites.mjs';
import { TILT, px, py, floorEllipse, ease } from './view.mjs';
import { drawSpecter, drawOrb } from './actors.mjs';

const FLAME_SPRITES = ['blue', 'white', 'red'];
const CUCO_SCALE = 1.25;
const EYE_Z = 0.05 + 0.7 * 1.3 * CUCO_SCALE;

function post(ctx, v, x, y, r) {
  PALETTE.altar.forEach((col, i) => {
    ctx.fillStyle = col;
    floorEllipse(ctx, v, x, y, i * 0.1, r - i * 0.04);
  });
}

export function drawLamp(ctx, v, g, l) {
  post(ctx, v, l.x, l.y, 0.17);
  const ramp = l.glow > 0.35 ? PALETTE.lamp : PALETTE.lampOff;
  drawOrb(ctx, v, { x: l.x, y: l.y, z: 0.85 + Math.sin(g.t * 2 + l.x) * 0.05, r: 0.13 }, ramp);
}

function pop(l) {
  return l.flash >= 0 && l.flash < 0.4 ? 1 - l.flash / 0.4 : 0;
}

export function drawPedestal(ctx, v, g, l) {
  post(ctx, v, l.x, l.y, 0.3);
  const z = 0.55 + Math.sin(g.t * 3 + l.x) * 0.03;
  drawOrb(ctx, v, { x: l.x, y: l.y, z, r: 0.12 + pop(l) * 0.05 }, PALETTE.flames[l.state]);
}

export function drawCuco(ctx, v, g, c) {
  if (c.alpha < 0.02) return;
  drawSpecter(ctx, v, {
    x: c.x, y: c.y, z: 0.05 + Math.sin(c.t * 2) * 0.04, alpha: c.alpha, t: c.t, scale: CUCO_SCALE,
    ramp: PALETTE.cuco, face: c.face, lean: 0, eye: '#ff4030',
  });
}

export function drawGates(ctx, v, g) {
  const draw = g.bridge > 0 ? plank : phantom;
  (g.maze.marks.B || []).forEach(p => draw(ctx, v, g, p));
}

function plank(ctx, v, g, p) {
  ctx.globalAlpha = g.bridge;
  ctx.fillStyle = PALETTE.plank;
  for (let k = 0; k < 4; k++) {
    ctx.fillRect(px(v, p.x + 0.06), py(v, p.y + 0.04 + k * 0.25), 0.88 * v.tp, 0.18 * v.tp * TILT);
  }
  ctx.globalAlpha = 1;
}

function phantom(ctx, v, g, p) {
  ctx.globalAlpha = 0.22 + 0.14 * Math.sin(g.t * 2.4);
  ctx.strokeStyle = '#f4f6ff';
  ctx.lineWidth = Math.max(1, v.dpr * 1.5);
  ctx.setLineDash([4 * v.dpr, 4 * v.dpr]);
  ctx.strokeRect(px(v, p.x + 0.08), py(v, p.y + 0.08), 0.84 * v.tp, 0.84 * v.tp * TILT);
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}

function flarePos(f) {
  const k = ease(f.t);
  return { x: f.from.x + (f.to.x - f.from.x) * k, y: f.from.y + (f.to.y - f.from.y) * k };
}

export function propHoles(g, hole) {
  g.lamps.list.forEach(l => hole(l.x, l.y, 2.4 * l.glow, l.glow));
  g.puzzle.lights.forEach(l => hole(l.x, l.y, 1.3, 0.7));
  const f = g.lamps.flare;
  if (!f) return;
  const p = flarePos(f);
  hole(p.x, p.y, 1.7, 1 - f.t * 0.6);
  hole(f.to.x, f.to.y, 3.2, 1 - f.t);
}

export function propGlows(g, add, sprites) {
  g.lamps.list.forEach(l => {
    add(sprites.gold, l.x, l.y, 0.5, 1.3, 0.55 * l.glow);
    add(sprites.core, l.x, l.y, 0.85, 0.42, l.glow);
  });
  g.puzzle.lights.forEach(l => add(sprites[FLAME_SPRITES[l.state]], l.x, l.y, 0.55, 0.9 + pop(l) * 0.4, 0.55 + pop(l) * 0.4));
  const f = g.lamps.flare;
  if (f) add(sprites.core, flarePos(f).x, flarePos(f).y, 0.9, 0.5, 1 - f.t * 0.5);
  if (g.cuco) cucoEyes(g.cuco, add, sprites);
}

function cucoEyes(c, add, sprites) {
  const a = c.state === 'sleep' ? 0.3 + 0.2 * Math.sin(c.t * 1.3) : c.alpha * 0.75;
  const off = c.face * 0.05;
  for (const side of [-1, 1]) add(sprites.red, c.x + off + side * 0.1, c.y + 0.21, EYE_Z, 0.2, a);
}
