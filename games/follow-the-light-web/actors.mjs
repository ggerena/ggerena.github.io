import { PALETTE } from './sprites.mjs';
import { TILT, px, py, ellipse, floorEllipse, clamp01, ease, seeded } from './view.mjs';
import { sourceFlash } from './pulse.mjs';

const SPECTER_LAYERS = 13;
const HAND_LAYERS = 11;
const CORPSE_PARTS = [
  [-0.36, 0, 0.11, 0.1, 'skin'],
  [-0.08, 0, 0.19, 0.12, 'cloth'],
  [-0.06, -0.15, 0.15, 0.035, 'cloth'],
  [-0.06, 0.15, 0.15, 0.035, 'cloth'],
  [0.11, -0.16, 0.045, 0.035, 'skin'],
  [0.11, 0.16, 0.045, 0.035, 'skin'],
  [0.26, -0.055, 0.17, 0.045, 'cloth'],
  [0.26, 0.055, 0.17, 0.045, 'cloth'],
  [0.45, -0.06, 0.035, 0.04, 'skin'],
  [0.45, 0.06, 0.035, 0.04, 'skin'],
];

function specterRadius(f, t, i) {
  if (f < 0.62) {
    const hem = f < 0.18 ? Math.sin(t * 6 + i * 2) * 0.02 : 0;
    return 0.24 + 0.05 * (1 - f / 0.62) + hem;
  }
  const k = (f - 0.62) / 0.38;
  return 0.24 * Math.sqrt(Math.max(0.03, 1 - k * k));
}

export function drawSpecter(ctx, v, s) {
  const height = 1.3 * s.scale;
  for (let i = 0; i < SPECTER_LAYERS; i++) {
    const f = i / (SPECTER_LAYERS - 1);
    const z = s.z + f * height;
    if (z < 0) continue;
    const r = specterRadius(f, s.t, i) * s.scale;
    const sway = Math.sin(s.t * 3 + i * 0.55) * 0.035 * (1 - f) + s.lean * f;
    ctx.globalAlpha = s.alpha * (0.25 + 0.6 * f);
    ctx.fillStyle = s.ramp[i];
    floorEllipse(ctx, v, s.x + sway, s.y, z, r);
  }
  if (s.z + 0.72 * height >= 0) drawEyes(ctx, v, s, height);
  ctx.globalAlpha = 1;
}

function drawEyes(ctx, v, s, height) {
  const z = s.z + 0.7 * height;
  const front = s.y + 0.17 * s.scale;
  const off = (s.face || 0) * 0.04 * s.scale;
  ctx.globalAlpha = s.alpha * 0.9;
  ctx.fillStyle = s.eye || '#0a0e18';
  for (const side of [-1, 1]) {
    const ex = px(v, s.x + off + side * 0.075 * s.scale);
    ellipse(ctx, ex, py(v, front, z), 0.034 * v.tp * s.scale, 0.055 * v.tp * s.scale);
  }
}

export function drawGhost(ctx, v, g) {
  const gh = g.ghost;
  drawTrail(ctx, v, gh);
  const jitter = gh.shake ? (Math.random() - 0.5) * 0.06 * gh.shake : 0;
  drawSpecter(ctx, v, {
    x: gh.x + jitter, y: gh.y, z: gh.z, alpha: gh.alpha, t: g.t, scale: 1,
    ramp: PALETTE.ghost, face: gh.face, lean: gh.vx * 0.025,
  });
}

function drawTrail(ctx, v, gh) {
  ctx.fillStyle = '#b8cbff';
  for (const p of gh.trail) {
    ctx.globalAlpha = 0.13 * p.life * gh.alpha;
    floorEllipse(ctx, v, p.x, p.y, p.z + 0.3, 0.17 * p.life);
  }
  ctx.globalAlpha = 1;
}

export function drawSoul(ctx, v, g, s) {
  const flicker = 0.3 + 0.12 * Math.sin(s.phase * 2.1);
  drawSpecter(ctx, v, {
    x: s.x, y: s.y, z: 0.32 + Math.sin(s.phase * 1.7) * 0.06, alpha: s.alpha * (s.own ? flicker + 0.12 : flicker),
    t: g.t + s.phase, scale: 0.82, ramp: s.own ? PALETTE.own : PALETTE.soul, face: 0, lean: 0,
  });
}

export function drawFloorShadow(ctx, v, x, y, z, alpha) {
  ctx.globalAlpha = 0.42 * alpha * clamp01(1 - z * 0.45);
  ctx.fillStyle = '#020307';
  floorEllipse(ctx, v, x, y, 0.01, 0.22 * (1 - Math.min(0.45, Math.max(0, z) * 0.45)));
  ctx.globalAlpha = 1;
}

export function drawCorpse(ctx, v, g) {
  const c = g.corpse;
  const shiver = g.state === 'intro' ? Math.sin(g.t * 38) * 0.012 * g.detach : 0;
  for (let i = 0; i < 4; i++) {
    const shrink = 1 - i * 0.13;
    for (const [dx, dy, rx, ry, mat] of CORPSE_PARTS) {
      ctx.fillStyle = PALETTE[mat][i];
      const cx = px(v, c.x + dx * 1.2 + shiver);
      const cy = py(v, c.y - 0.08 + dy, i * 0.06);
      ellipse(ctx, cx, cy, rx * shrink * v.tp * 1.2, ry * shrink * v.tp * TILT * 1.2);
    }
  }
}

export function drawCrackStar(ctx, v, x, y, seed, life) {
  const rnd = seeded(seed);
  ctx.globalAlpha = clamp01(life * 1.6);
  ctx.lineWidth = Math.max(1, v.tp * 0.03);
  ctx.strokeStyle = '#04050a';
  ctx.beginPath();
  for (let b = 0; b < 6; b++) crackBranch(ctx, v, x, y, rnd, life);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function crackBranch(ctx, v, x, y, rnd, life) {
  let ang = rnd() * Math.PI * 2;
  const len = (0.22 + rnd() * 0.45) * life;
  let cx = x;
  let cy = y;
  ctx.moveTo(px(v, cx), py(v, cy));
  for (let s = 0; s < 3; s++) {
    ang += (rnd() - 0.5) * 1.1;
    cx += Math.cos(ang) * len / 3;
    cy += Math.sin(ang) * len / 3;
    ctx.lineTo(px(v, cx), py(v, cy));
  }
}

export function drawHand(ctx, v, g, h) {
  const e = ease(h.emerge);
  ctx.globalAlpha = 0.9 * clamp01(h.emerge * 2);
  ctx.fillStyle = '#010205';
  floorEllipse(ctx, v, h.x, h.y, 0, 0.22);
  drawCrackStar(ctx, v, h.x, h.y, h.seed, 0.7 * clamp01(h.emerge * 1.5));
  const dx = g.ghost.x - h.x;
  const dy = g.ghost.y - h.y;
  const d = Math.hypot(dx, dy) || 1;
  const arm = { x: h.x, y: h.y, nx: dx / d, ny: dy / d, lean: 0.12 + 0.12 * h.reach, base: -(1 - e) * 1.25, t: g.t + h.seed, curl: h.curl };
  for (let i = 0; i < HAND_LAYERS; i++) handLayer(ctx, v, arm, i);
  ctx.globalAlpha = 1;
}

function handLayer(ctx, v, arm, i) {
  const f = i / (HAND_LAYERS - 1);
  const z = arm.base + f * 1.25;
  if (z < 0) return;
  const bend = arm.lean * f * f;
  const x = arm.x + arm.nx * bend + Math.sin(arm.t * 5 + f * 3) * 0.02 * f;
  const y = arm.y + arm.ny * bend;
  ctx.fillStyle = PALETTE.hand[i];
  ctx.globalAlpha = 1;
  if (f < 0.6) floorEllipse(ctx, v, x, y, z, 0.085 * (1 - f * 0.25));
  else if (f < 0.8) floorEllipse(ctx, v, x, y, z, 0.14);
  else fingers(ctx, v, x, y, z, arm);
}

function fingers(ctx, v, x, y, z, arm) {
  const spread = 1 - arm.curl * 0.55;
  for (let k = -1.5; k <= 1.5; k += 1) {
    const fx = x + (-arm.ny) * k * 0.068 * spread + arm.nx * arm.curl * 0.05;
    const fy = y + arm.nx * k * 0.068 * spread + arm.ny * arm.curl * 0.05;
    floorEllipse(ctx, v, fx, fy, z, 0.038);
  }
}

export function drawLightOrb(ctx, v, g) {
  const L = g.maze.light;
  const x = L.x + 0.5;
  const y = L.y + 0.5;
  drawAltar(ctx, v, x, y);
  const flash = sourceFlash(g.pulseT);
  const zc = 1 + Math.sin(g.t * 1.6) * 0.08;
  drawOrb(ctx, v, { x, y, z: zc, r: 0.28 + flash * 0.04 }, PALETTE.orb);
}

export function drawOrb(ctx, v, o, ramp) {
  const n = ramp.length;
  for (let i = 0; i < n; i++) {
    const f = (i / (n - 1)) * 2 - 1;
    ctx.fillStyle = ramp[i];
    floorEllipse(ctx, v, o.x, o.y, o.z + f * o.r * 1.5, o.r * Math.sqrt(Math.max(0.05, 1 - f * f)));
  }
}

function drawAltar(ctx, v, x, y) {
  PALETTE.altar.forEach((col, i) => {
    ctx.fillStyle = col;
    const s = 0.36 - i * 0.03;
    const X = px(v, x - s);
    ctx.fillRect(X, py(v, y - s, i * 0.06), px(v, x + s) - X, s * 2 * v.tp * TILT);
  });
}
