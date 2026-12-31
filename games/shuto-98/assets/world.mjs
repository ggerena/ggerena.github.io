import * as THREE from './vendor/three.module.min.js';
import { idx } from './track.mjs';
import { rng, U } from './ps1.mjs';
import { mix, mul, pointsObj } from './geometry.mjs';
import { buildRoad } from './world-road.mjs';
import { buildBridge, buildTokyoTower, buildWheel } from './world-landmarks.mjs';
import { buildCity, buildGround } from './world-city.mjs';
import { buildSky } from './world-sky.mjs';

export { GB, obox } from './geometry.mjs';

const stripe = (s, h) => { const d = Math.abs((((s + h * 1.4) % 6) + 6) % 6 - 3); return (1 - d / 3) ** 2; };

function tunnelEnds(N, isTun) {
  let tStart = -1, tEnd = -1;
  for (let i = 0; i < N; i++) {
    if (isTun(i) && !isTun(i - 1)) tStart = i;
    if (isTun(i) && !isTun(i + 1)) tEnd = i;
  }
  return { tStart, tEnd };
}

function exitFactors({ N, ds, isTun, tEnd }) {
  const exitF = new Float32Array(N);
  for (let i = 0; i < N; i++) if (isTun(i) && tEnd >= 0) exitF[i] = Math.max(0, 1 - (((tEnd - i) % N + N) % N) * ds / 45);
  return exitF;
}

function lampPositions({ L, ds, isTun }) {
  const lampS = [];
  for (let s = 13; s < L - 6; s += 26) if (!isTun(Math.round(s / ds))) lampS.push(s);
  return lampS;
}

function createLayout(tr) {
  const { N, ds, length: L } = tr;
  const isTun = i => (tr.flags[idx(tr, i)] & 1) !== 0;
  const isBridge = i => (tr.flags[idx(tr, i)] & 2) !== 0;
  const base = { tr, N, ds, L, isTun, isBridge, ...tunnelEnds(N, isTun) };
  const exitF = exitFactors(base), lampS = lampPositions(base);
  const P = (i, d, h) => {
    const j = idx(tr, i);
    return [tr.x[j] + tr.rx[j] * d, tr.y[j] + d * Math.sin(tr.bank[j]) + h, tr.z[j] + tr.rz[j] * d];
  };
  const along = (i, d, h, off) => { const p = P(i, d, h); return [p[0] + tr.tx[i] * off, p[1], p[2] + tr.tz[i] * off]; };
  const nearLamp = s => lampS.reduce((m, l) => Math.min(m, Math.abs(s - l), L - Math.abs(s - l)), 1e9);
  const rowCol = (i, h = 0) => {
    const s = i * ds;
    if (isTun(i)) return mul([1.0, 0.6, 0.3], (0.62 + 0.62 * stripe(s, h)) * (1 + 0.7 * exitF[idx(tr, i)]));
    return mix([0.6, 0.53, 0.68], [1.05, 0.88, 0.72], Math.max(0, 1 - nearLamp(s) / 12));
  };
  return { ...base, exitF, lampS, P, along, nearLamp, rowCol };
}

function roadGlint({ tr, N, ds, isTun, exitF, nearLamp }, neonGlow) {
  const glint = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const s = i * ds;
    let c;
    if (isTun(i)) c = mul([1.0, 0.55, 0.2], 0.55 * stripe(s, 6.7) + 0.35 * exitF[i]);
    else c = mul([1.0, 0.82, 0.55], 0.8 * Math.max(0, 1 - nearLamp(s) / 6) ** 2);
    for (const g of neonGlow) {
      const dd = Math.hypot(g[0] - tr.x[i], g[2] - tr.z[i]);
      if (dd < 38) c = mix(c, [c[0] + g[3] * 2.4, c[1] + g[4] * 2.4, c[2] + g[5] * 2.4], 1 - dd / 38);
    }
    glint.set(c, i * 3);
  }
  return glint;
}

export function buildWorld(scene, tr, T) {
  const root = new THREE.Group();
  scene.add(root);
  const add = (gb, mat) => root.add(new THREE.Mesh(gb.geo(), mat));
  const W = { ...createLayout(tr), root, add, T, R: rng(1998) };
  const { lampGlow, tunGlow } = buildRoad(W);
  const bridgeLights = buildBridge(W);
  const { neonGlow, redLights } = buildCity(W);
  buildGround(W);
  const towerLights = buildTokyoTower(W);
  const wheel = buildWheel(W);
  const glows = [[lampGlow, 4.2], [tunGlow, 2.4], [neonGlow, 11], [bridgeLights, 3.2], [towerLights, 7]];
  for (const [list, size] of glows) root.add(pointsObj(list, size, T.glow));
  const aviation = pointsObj(redLights, 5, T.glow);
  root.add(aviation);
  const sky = buildSky(scene);

  return {
    root, glint: roadGlint(W, neonGlow), exitF: W.exitF,
    update(t, cam) {
      sky.position.copy(cam.position);
      wheel.rotation.z = t * 0.05;
      aviation.material.opacity = (Math.floor(t * 1.2) % 2) ? 1 : 0.15;
      U.uTime.value = t;
    },
  };
}
