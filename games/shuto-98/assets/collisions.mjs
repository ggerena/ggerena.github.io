import { HALF_W, clamp, project, wrapAngle } from './track.mjs';

const WALL_GRACE = 0.2;
const WALL_RAMP = 0.4;
const WALL_DRAG = 4;
const WALL_ALIGN = 0.9;
const AXLES = [-1.15, 1.15];

function setVel(c, vx, vz) {
  const m = Math.hypot(vx, vz);
  if (m < 1e-6) { c.v = 0; c.phi = c.h; return; }
  const dir = Math.atan2(vx, vz);
  if (Math.cos(dir - c.h) >= 0) { c.v = m; c.phi = dir; }
  else { c.v = -m; c.phi = c.h; }
}

function alignToWall(c, pr, g) {
  const th = Math.atan2(pr.tx, pr.tz);
  const fwd = Math.cos(c.h - th) >= 0 ? th : wrapAngle(th + Math.PI);
  c.h = wrapAngle(c.h + wrapAngle(fwd - c.h) * 0.3 * (1 - WALL_ALIGN * g));
  if (c.v > 0) c.phi = wrapAngle(c.phi + wrapAngle(fwd - c.phi) * 0.2 * (1 - WALL_ALIGN * g));
}

function bounceOffWall(c, pr, sg, dt) {
  const nx = -sg * pr.rx, nz = -sg * pr.rz;
  let vx = Math.sin(c.phi) * c.v, vz = Math.cos(c.phi) * c.v;
  const vn = vx * nx + vz * nz;
  if (vn >= 0) return;
  const impact = -vn;
  const e = impact > 4 ? 0.25 : 0;
  vx -= (1 + e) * vn * nx; vz -= (1 + e) * vn * nz;
  const sp = Math.hypot(vx, vz) || 0;
  let k = 1;
  if (impact > 3) k = 1 - Math.min(0.4, 0.03 + (impact / Math.max(Math.abs(c.v), 1)) * 0.6);
  else k = Math.max(0, 1 - (11 * dt) / Math.max(sp, 1));
  const g = clamp((c.wallT - WALL_GRACE) / WALL_RAMP, 0, 1);
  k *= 1 - dt * WALL_DRAG * g;
  setVel(c, vx * k, vz * k);
  alignToWall(c, pr, g);
  c.omega *= 0.5;
  if (impact > 3) c.drift = false;
  if (impact > 2) c.wallHit = Math.max(c.wallHit, impact);
}

export function collideWall(tr, c, dt) {
  const pr = project(tr, c.x, c.z, c.si);
  const lim = HALF_W - 1.0;
  c.si = pr.i;
  c.s = pr.s;
  c.d = pr.d;
  if (Math.abs(pr.d) <= lim) return;
  c.onWall = true;
  const sg = Math.sign(pr.d);
  const pen = pr.d - sg * lim;
  c.x -= pr.rx * pen; c.z -= pr.rz * pen;
  c.d = sg * lim;
  bounceOffWall(c, pr, sg, dt);
}

function deepestContact(A, B) {
  let best = null;
  for (const [oa, ob] of AXLES.flatMap(a => AXLES.map(b => [a, b]))) {
    const ax = A.x + Math.sin(A.h) * oa, az = A.z + Math.cos(A.h) * oa;
    const bx = B.x + Math.sin(B.h) * ob, bz = B.z + Math.cos(B.h) * ob;
    const dx = bx - ax, dz = bz - az;
    const dist = Math.hypot(dx, dz);
    const pen = 2.0 - dist;
    if (pen > (best ? best.pen : 0)) best = { pen, nx: dist > 1e-4 ? dx / dist : 1, nz: dist > 1e-4 ? dz / dist : 0 };
  }
  return best;
}

function exchangeImpulse(A, B, nx, nz) {
  const avx = Math.sin(A.phi) * A.v, avz = Math.cos(A.phi) * A.v;
  const bvx = Math.sin(B.phi) * B.v, bvz = Math.cos(B.phi) * B.v;
  const rel = (bvx - avx) * nx + (bvz - avz) * nz;
  if (rel >= 0) return;
  const j = -(1 + 0.3) * rel * 0.5;
  setVel(A, avx - j * nx, avz - j * nz);
  setVel(B, bvx + j * nx, bvz + j * nz);
  A.wallHit = Math.max(A.wallHit, Math.abs(rel) * 0.6);
  B.wallHit = Math.max(B.wallHit, Math.abs(rel) * 0.6);
}

function collidePair(tr, A, B, dt) {
  if (Math.abs(A.x - B.x) > 8 || Math.abs(A.z - B.z) > 8) return;
  const best = deepestContact(A, B);
  if (!best) return;
  const { pen, nx, nz } = best;
  A.x -= nx * pen * 0.5; A.z -= nz * pen * 0.5;
  B.x += nx * pen * 0.5; B.z += nz * pen * 0.5;
  exchangeImpulse(A, B, nx, nz);
  collideWall(tr, A, dt); collideWall(tr, B, dt);
}

export function collideCars(tr, cars, dt) {
  for (let a = 0; a < cars.length; a++) {
    for (let b = a + 1; b < cars.length; b++) collidePair(tr, cars[a], cars[b], dt);
  }
}
