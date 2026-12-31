import * as THREE from './vendor/three.module.min.js';
import { HALF_W, SHORE_Z } from './track.mjs';
import { ps1Material, AFFINE } from './ps1.mjs';
import { GB, UNIT_UV, WHITE, face, obox } from './geometry.mjs';

const CX = 270, CZ = -170;
const NEON = [
  ['東京', '#ff4fa8'], ['渋谷', '#4ff0ff'], ['新宿', '#ffe14f'], ['銀座', '#ff5a3c'], ['首都高', '#7dff6a'],
  ['カラオケ', '#ffffff'], ['ホテル', '#c07bff'], ['居酒屋', '#ff9a2e'], ['ラーメン', '#ff4fa8'], ['電器', '#4ff0ff'],
];

const dist2 = (x0, z0, x1, z1) => (x0 - x1) ** 2 + (z0 - z1) ** 2;

function trackClear({ tr, N }, x, z, rad, step = 3) {
  const lim = (HALF_W + 7 + rad) ** 2;
  for (let i = 0; i < N; i += step) if (dist2(tr.x[i], tr.z[i], x, z) < lim) return false;
  return true;
}

const freeSpot = (city, x, z, rad) => city.placed.every(p => dist2(p[0], p[1], x, z) > (p[2] + rad) ** 2);

function tint(R) {
  const k = R();
  if (k < 0.33) return [1.0, 0.92, 0.95];
  return k < 0.66 ? [0.85, 0.9, 1.05] : [1.05, 0.95, 0.85];
}

function addBuilding(city, R, groups, { x, z, ax, az, a, b, h }) {
  const g = groups[Math.floor(R() * 3)];
  obox(g, x, z, 0, h, ax, az, a, b, tint(R), 16, true);
  city.placed.push([x, z, Math.hypot(a, b)]);
  if (h > 70) city.redLights.push([x, h + 1, z, 1.0, 0.1, 0.05]);
}

function facadeToward({ ax, az, a, b }, tx, tz) {
  const faces = [[ax, az, a, b], [-ax, -az, a, b], [-az, ax, b, a], [az, -ax, b, a]];
  const dot = f => f[0] * tx + f[1] * tz;
  return faces.reduce((best, f) => (dot(f) > dot(best) ? f : best));
}

function addNeon(city, R, box, tx, tz) {
  const [nx, nz, dn, half] = facadeToward(box, tx, tz);
  const ux = nz, uz = -nx;
  const k = Math.floor(R() * NEON.length);
  const [word, color] = NEON[k];
  const w = 3.2, hh = w * [...word].length;
  const y0 = 12 + R() * 8, y1 = y0 + hh;
  if (y1 > box.h - 2) return;
  const off = (R() - 0.5) * Math.max(0, half * 2 - w - 2);
  const ox = box.x + nx * (dn + 0.35) + ux * off, oz = box.z + nz * (dn + 0.35) + uz * off;
  const lx = ox - ux * w / 2, lz = oz - uz * w / 2, rx = ox + ux * w / 2, rz = oz + uz * w / 2;
  face(city.neon[k], [[lx, y0, lz], [rx, y0, rz], [rx, y1, rz], [lx, y1, lz]], UNIT_UV, WHITE);
  const col = new THREE.Color(color);
  city.neonGlow.push([ox + nx * 1.2, y0 + hh / 2, oz + nz * 1.2, col.r * 0.35, col.g * 0.35, col.b * 0.35]);
}

function placeRoadside(W, city, i, sg) {
  const { tr, R } = W;
  if (R() < 0.3) return;
  const a = 6 + R() * 8, b = 6 + R() * 9;
  const dist = HALF_W + 9 + R() * 32 + a;
  const ax = tr.rx[i], az = tr.rz[i];
  const x = tr.x[i] + ax * sg * dist, z = tr.z[i] + az * sg * dist;
  if (z < SHORE_Z + 25) return;
  const rad = Math.hypot(a, b);
  if (!trackClear(W, x, z, rad) || !freeSpot(city, x, z, rad * 0.85)) return;
  const h = R() < 0.14 ? 75 + R() * 85 : 22 + R() * 45;
  const box = { x, z, ax, az, a, b, h };
  addBuilding(city, R, city.near, box);
  if (R() < 0.5) addNeon(city, R, box, -sg * ax, -sg * az);
}

function placeBlock(W, city) {
  const { R } = W;
  const x = -450 + R() * 1550, z = SHORE_Z + 30 + R() * 800;
  const a = 7 + R() * 12, b = 7 + R() * 12;
  const rad = Math.hypot(a, b);
  if (!trackClear(W, x, z, rad + 22, 6) || !freeSpot(city, x, z, rad)) return;
  const ang = (Math.floor(R() * 4) * Math.PI) / 2 + 0.35;
  addBuilding(city, R, city.near, { x, z, ax: Math.cos(ang), az: Math.sin(ang), a, b, h: 15 + R() * (R() < 0.15 ? 150 : 55) });
}

function placeSkyline(W, city) {
  const { R } = W;
  const th = R() * Math.PI * 2, rr = 720 + R() * 650;
  const ax = Math.cos(th), az = Math.sin(th);
  const x = CX + ax * rr, z = CZ + az * rr;
  if (Math.hypot(x - 1250, z + 40) < 120) return;
  const a = 12 + R() * 22, b = 12 + R() * 22;
  if (!trackClear(W, x, z, 300, 12)) return;
  addBuilding(city, R, city.far, { x, z, ax, az, a, b, h: 40 + R() * (R() < 0.25 ? 220 : 90) });
}

export function buildCity(W) {
  const { T, add } = W;
  const city = {
    near: [new GB(), new GB(), new GB()], far: [new GB(), new GB(), new GB()], neon: NEON.map(() => new GB()),
    placed: [], neonGlow: [], redLights: [],
  };
  for (let i = 0; i < W.N; i += 6) {
    if (W.isTun(i)) continue;
    for (const sg of [-1, 1]) placeRoadside(W, city, i, sg);
  }
  for (let k = 0; k < 520; k++) placeBlock(W, city);
  for (let k = 0; k < 220; k++) placeSkyline(W, city);
  const winTex = [T.winWarm, T.winCool, T.winMix];
  city.near.forEach((g, k) => add(g, ps1Material({ map: winTex[k], affine: AFFINE, vertexColors: true })));
  city.far.forEach((g, k) => add(g, ps1Material({ map: winTex[k], affine: AFFINE, vertexColors: true, fogMul: 0.62 })));
  city.neon.forEach((g, k) => { if (g.p.length) add(g, ps1Material({ map: T.neon(...NEON[k]), affine: 0.3, vertexColors: true, side: THREE.DoubleSide, fogMul: 0.55 })); });
  return { neonGlow: city.neonGlow, redLights: city.redLights };
}

function grid(x0, x1, z0, z1, cell, us) {
  const gb = new GB();
  const nx = Math.ceil((x1 - x0) / cell), nz = Math.ceil((z1 - z0) / cell);
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz;
    gb.v(x, 0, z, x / us, z / us, WHITE);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i;
    gb.q(a, a + 1, a + nx + 2, a + nx + 1);
  }
  return gb;
}

export function buildGround({ T, add }) {
  add(grid(-1700, 2300, SHORE_Z, 1500, 50, 128), ps1Material({ map: T.ground, affine: 0.35, vertexColors: true, side: THREE.DoubleSide }));
  add(grid(-1700, 2300, -1900, SHORE_Z, 60, 48), ps1Material({ map: T.water, affine: 0.35, vertexColors: true, side: THREE.DoubleSide, scroll: [0.004, 0.012] }));
}
