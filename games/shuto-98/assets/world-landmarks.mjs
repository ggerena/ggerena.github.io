import * as THREE from './vendor/three.module.min.js';
import { HALF_W, WALL_H } from './track.mjs';
import { ps1Material } from './ps1.mjs';
import { GB, linesObj, obox, pointsObj, prism } from './geometry.mjs';

const BRIDGE_H = 48;
const TX = 1250, TZ = -40;
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const WHEEL_R = 62, WHEEL_SEG = 48;

function cableHeight(i, { i0, i1, tA, tB }) {
  if (i <= tA) return 2 + (BRIDGE_H - 2) * Math.pow((i - i0) / (tA - i0), 1.6);
  if (i >= tB) return 2 + (BRIDGE_H - 2) * Math.pow((i1 - i) / (i1 - tB), 1.6);
  const f = 2 * (i - tA) / (tB - tA) - 1;
  return 3.5 + (BRIDGE_H - 3.5) * f * f;
}

function addBridgeTower({ tr, P }, gb, ti, lights) {
  const white = [0.92, 0.92, 0.96];
  const y = tr.y[ti], ax = tr.rx[ti], az = tr.rz[ti];
  for (const sg of [-1, 1]) {
    const b = P(ti, sg * (HALF_W + 1.8), 0);
    obox(gb, b[0], b[2], 0, y + BRIDGE_H + 4, ax, az, 1.1, 1.4, white, 6, true);
    lights.push([b[0], y + BRIDGE_H + 4.5, b[2], 1, 0.15, 0.1]);
  }
  const m = P(ti, 0, 0);
  for (const hy of [-3, BRIDGE_H * 0.55, BRIDGE_H + 2.5]) obox(gb, m[0], m[2], y + hy, y + hy + 1.6, ax, az, HALF_W + 2.6, 0.9, white, 6, true);
}

function addCable({ P }, span, d, verts, lights) {
  let last = null;
  for (let i = span.i0; i <= span.i1; i += 2) {
    const k = i - span.i0;
    const p = P(i, d, cableHeight(i, span));
    if (last) verts.push(...last, ...p);
    last = p;
    if (k % 4 === 0) verts.push(...p, ...P(i, d, WALL_H));
    if (k % 5 === 0) lights.push([...p, ...((k / 5) % 2 ? [0.9, 0.95, 1.0] : [0.4, 0.75, 1.0])]);
  }
}

export function buildBridge(W) {
  const rows = [], lights = [], verts = [];
  for (let i = 0; i < W.N; i++) if (W.isBridge(i)) rows.push(i);
  if (rows.length <= 10) return lights;
  const i0 = rows[0], i1 = rows[rows.length - 1];
  const tA = i0 + Math.round((i1 - i0) * 0.27), tB = i0 + Math.round((i1 - i0) * 0.73);
  const towers = new GB();
  for (const ti of [tA, tB]) addBridgeTower(W, towers, ti, lights);
  W.add(towers, ps1Material({ lit: true, vertexColors: true, spec: [0.3, 10], emit: 0.25 }));
  for (const sg of [-1, 1]) addCable(W, { i0, i1, tA, tB }, sg * (HALF_W + 1.4), verts, lights);
  W.root.add(linesObj(verts, [0.78, 0.8, 0.92]));
  return lights;
}

function towerHalfWidth(y) {
  if (y < 128) return 34 - 27 * (y / 128);
  return y < 225 ? 7.5 - 4.3 * ((y - 132) / 93) : 1.2;
}

export function buildTokyoTower(W) {
  const tower = new GB();
  const red = [1.0, 0.36, 0.12], wht = [1.0, 0.9, 0.78], deck = [1.0, 0.85, 0.55];
  for (const [sx, sz] of CORNERS) {
    prism(tower, [TX + sx * 34, 0, TZ + sz * 34], [TX + sx * 7, 128, TZ + sz * 7], 4.5, 1.8, 6, red, wht);
  }
  prism(tower, [TX, 118, TZ], [TX, 132, TZ], 15, 14, 1, deck, wht);
  prism(tower, [TX, 132, TZ], [TX, 225, TZ], 7.5, 3.2, 6, red, wht);
  prism(tower, [TX, 222, TZ], [TX, 229, TZ], 6.5, 6.5, 1, deck, wht);
  prism(tower, [TX, 229, TZ], [TX, 333, TZ], 1.6, 0.3, 8, wht, red);
  W.add(tower, ps1Material({ vertexColors: true, fogMul: 0.22 }));
  const lights = [];
  for (let y = 10; y < 330; y += 9) {
    const f = towerHalfWidth(y);
    for (const [sx, sz] of CORNERS) lights.push([TX + sx * f, y, TZ + sz * f, 1.0, 0.72, 0.4]);
  }
  lights.push([TX, 335, TZ, 1, 0.2, 0.1]);
  return lights;
}

export function buildWheel({ root, T }) {
  const wheel = new THREE.Group();
  wheel.position.set(430, 72, -860);
  const verts = [], lights = [];
  const rim = k => { const a = k / WHEEL_SEG * Math.PI * 2; return [Math.cos(a) * WHEEL_R, Math.sin(a) * WHEEL_R, 0]; };
  for (let k = 0; k < WHEEL_SEG; k++) {
    verts.push(...rim(k), ...rim(k + 1));
    if (k % 4 === 0) verts.push(0, 0, 0, ...rim(k));
    const c = new THREE.Color().setHSL(k / WHEEL_SEG, 0.9, 0.6);
    lights.push([...rim(k), c.r, c.g, c.b]);
  }
  wheel.add(linesObj(verts, [0.6, 0.55, 0.75]));
  wheel.add(pointsObj(lights, 7, T.glow));
  root.add(wheel);
  root.add(linesObj([430, 72, -860, 395, 0, -860, 430, 72, -860, 465, 0, -860], [0.45, 0.4, 0.55]));
  return wheel;
}
