import * as THREE from './vendor/three.module.min.js';
import { HALF_W, WALL_H, SHORE_Z, idx } from './track.mjs';
import { ps1Material, AFFINE, rng, U } from './ps1.mjs';

export class GB {
  constructor() { this.p = []; this.n = []; this.c = []; this.uv = []; this.ix = []; }
  v(x, y, z, u, v, c, n) {
    this.p.push(x, y, z); this.uv.push(u, v); this.c.push(c[0], c[1], c[2]);
    if (n) this.n.push(n[0], n[1], n[2]); else this.n.push(0, 1, 0);
    return this.p.length / 3 - 1;
  }
  q(a, b, c, d) { this.ix.push(a, b, c, a, c, d); }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.ix);
    g.computeBoundingSphere();
    return g;
  }
}

const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const SUN = [-0.62, -0.72];

export function obox(gb, cx, cz, y0, y1, ax, az, a, b, col, us = 16, top = true) {
  const bx = -az, bz = ax;
  const faces = [
    [ax, az, bx, bz, a, b], [-ax, -az, -bx, -bz, a, b], [bx, bz, -ax, -az, b, a], [-bx, -bz, ax, az, b, a],
  ];
  const h = y1 - y0;
  for (const [nx, nz, tx, tz, dn, dt] of faces) {
    const shade = 0.62 + 0.38 * Math.max(0, nx * SUN[0] + nz * SUN[1]);
    const c = mul(col, shade);
    const ox = cx + nx * dn, oz = cz + nz * dn;
    const w = dt * 2;
    const n = [nx, 0, nz];
    const p0 = gb.v(ox - tx * dt, y0, oz - tz * dt, 0, 0, c, n);
    const p1 = gb.v(ox + tx * dt, y0, oz + tz * dt, w / us, 0, c, n);
    const p2 = gb.v(ox + tx * dt, y1, oz + tz * dt, w / us, h / us, c, n);
    const p3 = gb.v(ox - tx * dt, y1, oz - tz * dt, 0, h / us, c, n);
    gb.q(p0, p3, p2, p1);
  }
  if (top) {
    const c = mul(col, 0.3);
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => gb.v(cx + ax * a * i + bx * b * j, y1, cz + az * a * i + bz * b * j, 0.01, 0.01, c));
    gb.q(corners[0], corners[3], corners[2], corners[1]);
  }
}

function prism(gb, b0, t0, hb, ht, bands, colA, colB) {
  for (let k = 0; k < bands; k++) {
    const f0 = k / bands, f1 = (k + 1) / bands;
    const c = k % 2 ? colB : colA;
    const P = (f, sx, sz) => {
      const cx = b0[0] + (t0[0] - b0[0]) * f, cy = b0[1] + (t0[1] - b0[1]) * f, cz = b0[2] + (t0[2] - b0[2]) * f;
      const hh = hb + (ht - hb) * f;
      return [cx + sx * hh, cy, cz + sz * hh];
    };
    const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let s = 0; s < 4; s++) {
      const A = ring[s], B = ring[(s + 1) % 4];
      const a0 = P(f0, ...A), b0p = P(f0, ...B), b1 = P(f1, ...B), a1 = P(f1, ...A);
      const i0 = gb.v(...a0, 0, 0, c), i1 = gb.v(...b0p, 1, 0, c), i2 = gb.v(...b1, 1, 1, c), i3 = gb.v(...a1, 0, 1, c);
      gb.q(i0, i1, i2, i3);
    }
  }
}

function pointsObj(list, size, tex, opts = {}) {
  const pos = [], col = [];
  for (const p of list) { pos.push(p[0], p[1], p[2]); col.push(p[3], p[4], p[5]); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.PointsMaterial({
    size, map: tex, vertexColors: true, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, sizeAttenuation: opts.atten ?? true, opacity: opts.opacity ?? 1,
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  return p;
}

export function buildWorld(scene, tr, T) {
  const R = rng(1998);
  const N = tr.N, ds = tr.ds, L = tr.length;
  const root = new THREE.Group();
  scene.add(root);
  const P = (i, d, h) => {
    const j = idx(tr, i);
    return [tr.x[j] + tr.rx[j] * d, tr.y[j] + d * Math.sin(tr.bank[j]) + h, tr.z[j] + tr.rz[j] * d];
  };
  const isTun = i => (tr.flags[idx(tr, i)] & 1) !== 0;
  const isBridge = i => (tr.flags[idx(tr, i)] & 2) !== 0;
  let tStart = -1, tEnd = -1;
  for (let i = 0; i < N; i++) { if (isTun(i) && !isTun(i - 1)) tStart = i; if (isTun(i) && !isTun(i + 1)) tEnd = i; }
  const exitF = new Float32Array(N);
  for (let i = 0; i < N; i++) if (isTun(i) && tEnd >= 0) exitF[i] = Math.max(0, 1 - (((tEnd - i) % N + N) % N) * ds / 45);
  const stripe = (s, h) => { const d = Math.abs((((s + h * 1.4) % 6) + 6) % 6 - 3); return (1 - d / 3) ** 2; };

  const lampS = [];
  for (let s = 13; s < L - 6; s += 26) {
    const i = Math.round(s / ds);
    if (!isTun(i)) lampS.push(s);
  }
  const nearLamp = s => {
    let m = 1e9;
    for (const l of lampS) { const d = Math.min(Math.abs(s - l), L - Math.abs(s - l)); if (d < m) m = d; }
    return m;
  };
  const rowCol = (i, h = 0) => {
    const s = i * ds;
    if (isTun(i)) return mul([1.0, 0.6, 0.3], (0.62 + 0.62 * stripe(s, h)) * (1 + 0.7 * exitF[idx(tr, i)]));
    const p = Math.max(0, 1 - nearLamp(s) / 12);
    return mix([0.6, 0.53, 0.68], [1.05, 0.88, 0.72], p);
  };

  const road = new GB(), wall = new GB(), deck = new GB(), tun = new GB();
  const lanes = [-8, -6, -4, -2, 0, 2, 4, 6, 8].map(d => d * HALF_W / 8);
  const rows = N;
  const TUN_PTS = [];
  for (const h of [WALL_H, 3.1, 5.0, 6.8]) TUN_PTS.push([-HALF_W, h, (h - WALL_H) / 1.9]);
  for (const d of [-4, 0, 4]) TUN_PTS.push([d * HALF_W / 8, 6.8, 2.95 + (d + HALF_W) / 4]);
  for (const h of [6.8, 5.0, 3.1, WALL_H]) TUN_PTS.push([HALF_W, h, 7 + (6.8 - h) / 1.9]);
  let prev = null;
  for (let r = 0; r <= rows; r++) {
    const i = r;
    const s = i * ds;
    const vv = s / 16;
    const col = rowCol(i);
    const tunnel = isTun(i);
    const cur = {
      road: lanes.map(d => { const p = P(i, d, 0); return road.v(p[0], p[1], p[2], (d + HALF_W) / (HALF_W * 2), vv, col); }),
      walls: [-1, 1].map(sg => {
        const sk = tunnel ? -tr.y[idx(tr, i)] : -1.8;
        const a = P(i, sg * HALF_W, 0), b = P(i, sg * HALF_W, WALL_H), c = P(i, sg * (HALF_W + 0.5), WALL_H), d = P(i, sg * (HALF_W + 0.5), sk);
        const u = s / 8;
        return [
          wall.v(...a, u, 0.02, col), wall.v(...b, u, 1, tunnel ? rowCol(i, WALL_H) : col), wall.v(...c, u, 1, tunnel ? rowCol(i, WALL_H) : col),
          deck.v(...c, u, 0, mul(col, 0.8)), deck.v(...d, u, (WALL_H - sk) / 8, mul(col, 0.55)),
        ];
      }),
      under: [-1, 1].map(sg => { const p = P(i, sg * (HALF_W + 0.5), -1.8); return deck.v(...p, sg * 1.1, s / 8, mul(col, 0.4)); }),
      tun: tunnel ? TUN_PTS.map(([d, h, u]) => tun.v(...P(i, d, h), u, s / 4, mul(rowCol(i, h + Math.abs(d) * 0.3), h > 6.5 ? 0.85 : 1))) : null,
    };
    if (prev) {
      for (let k = 0; k < lanes.length - 1; k++) road.q(prev.road[k], prev.road[k + 1], cur.road[k + 1], cur.road[k]);
      for (let w = 0; w < 2; w++) {
        const a = prev.walls[w], b = cur.walls[w];
        wall.q(a[0], a[1], b[1], b[0]);
        wall.q(a[1], a[2], b[2], b[1]);
        deck.q(a[3], a[4], b[4], b[3]);
      }
      if (!tunnel) deck.q(prev.under[0], prev.under[1], cur.under[1], cur.under[0]);
      if (prev.tun && cur.tun) for (let k = 0; k < TUN_PTS.length - 1; k++) tun.q(prev.tun[k], prev.tun[k + 1], cur.tun[k + 1], cur.tun[k]);
    }
    prev = cur;
  }

  const roadMat = ps1Material({ map: T.road, affine: AFFINE, vertexColors: true, side: THREE.DoubleSide });
  const wallMat = ps1Material({ map: T.wall, affine: AFFINE, vertexColors: true, side: THREE.DoubleSide });
  const deckMat = ps1Material({ map: T.concrete, affine: AFFINE, vertexColors: true, side: THREE.DoubleSide });
  const tunMat = ps1Material({ map: T.tunnel, affine: AFFINE, vertexColors: true, side: THREE.DoubleSide });

  const pil = new GB();
  for (let i = 0; i < N; i += 16) {
    if (isTun(i) || isBridge(i) || isTun(i + 8) || isTun(i - 8)) continue;
    const y = tr.y[i] - 1.8;
    const ax = tr.rx[i], az = tr.rz[i];
    obox(pil, tr.x[i], tr.z[i], 0, y - 1.3, ax, az, 1.3, 1.3, [0.62, 0.56, 0.66], 8, false);
    obox(pil, tr.x[i], tr.z[i], y - 1.4, y, ax, az, HALF_W + 0.6, 1.1, [0.7, 0.62, 0.72], 8, false);
  }

  const lampGB = new GB(), lampGlow = [], tunGlow = [];
  lampS.forEach((s, k) => {
    const i = Math.round(s / ds);
    const sg = k % 2 ? 1 : -1;
    const base = P(i, sg * (HALF_W + 0.9), 0);
    obox(lampGB, base[0], base[2], base[1], base[1] + 9, tr.rx[i], tr.rz[i], 0.14, 0.14, [0.55, 0.55, 0.6], 4, true);
    const mid = P(i, sg * (HALF_W - 0.6), 0);
    obox(lampGB, mid[0], mid[2], base[1] + 8.7, base[1] + 9, tr.rx[i], tr.rz[i], 1.5, 0.14, [0.55, 0.55, 0.6], 4, true);
    const head = P(i, sg * (HALF_W - 2.0), 0);
    lampGlow.push([head[0], base[1] + 8.5, head[2], 1.0, 0.8, 0.55]);
  });
  const tunLampGB = new GB();
  for (let i = 0; i < N; i += 3) {
    if (!isTun(i)) continue;
    for (const sg of [-1, 1]) {
      const p = P(i, sg * (HALF_W - 0.9), 6.7);
      const A = (dd, al) => { const q = P(i, dd, 6.75); return [q[0] + tr.tx[i] * al, q[1], q[2] + tr.tz[i] * al]; };
      const a = A(sg * (HALF_W - 0.6), -0.8), b = A(sg * (HALF_W - 1.2), -0.8), c = A(sg * (HALF_W - 1.2), 0.8), d = A(sg * (HALF_W - 0.6), 0.8);
      const cc = [1.4, 0.95, 0.45];
      const v0 = tunLampGB.v(...a, 0, 0, cc), v1 = tunLampGB.v(...b, 0, 0, cc), v2 = tunLampGB.v(...c, 0, 0, cc), v3 = tunLampGB.v(...d, 0, 0, cc);
      tunLampGB.q(v0, v1, v2, v3);
      tunGlow.push([p[0], p[1] - 0.3, p[2], 1.0, 0.55, 0.18]);
    }
  }
  const facade = new GB();
  const signGroups = [];
  for (const pi of [tStart, tEnd]) {
    if (pi < 0) continue;
    const col = [0.55, 0.48, 0.55];
    const quad = (d0, d1, h0, h1) => {
      const a = P(pi, d0, h0), b = P(pi, d1, h0), c = P(pi, d1, h1), d = P(pi, d0, h1);
      facade.q(facade.v(...a, d0 / 8, h0 / 8, col), facade.v(...b, d1 / 8, h0 / 8, col), facade.v(...c, d1 / 8, h1 / 8, col), facade.v(...d, d0 / 8, h1 / 8, col));
    };
    const yb = -tr.y[pi];
    quad(-30, -HALF_W, yb, 15); quad(HALF_W, 30, yb, 15); quad(-HALF_W, HALF_W, 6.8, 15);
    signGroups.push({ i: pi, d: 0, h: 9.2, w: 12, hh: 3, tex: T.banner('首都高 トンネル', '#0d7a45', '#ffffff'), face: pi === tStart ? -1 : 1 });
  }
  for (let i = tStart + 8; i < tEnd - 8; i += 10) {
    if (tStart < 0) break;
    const y0 = tr.y[i] + 7.2;
    obox(deck, tr.x[i], tr.z[i], y0, y0 + 4 + R() * 6, tr.rx[i], tr.rz[i], HALF_W + 6 + R() * 6, 10.5, [0.5, 0.45, 0.55], 8, true);
  }

  const gantS = [0, 75, L * 0.3, L * 0.8];
  const gant = new GB();
  const gTexts = [['首都高 C1', 'START  銀座・渋谷'], ['首都高 C1', '銀座・渋谷'], ['C1  新宿', '東京・霞が関'], ['首都高', '湾岸線 BAY']];
  gantS.forEach((s0, k) => {
    let i = Math.round(s0 / ds);
    while (isTun(i) || isBridge(i)) i += 10;
    i = idx(tr, i);
    for (const sg of [-1, 1]) {
      const b = P(i, sg * (HALF_W + 1.0), 0);
      obox(gant, b[0], b[2], b[1] - 1.8, b[1] + 7.6, tr.rx[i], tr.rz[i], 0.35, 0.35, [0.5, 0.52, 0.56], 4, true);
    }
    const m = P(i, 0, 0);
    obox(gant, m[0], m[2], m[1] + 7.0, m[1] + 7.6, tr.rx[i], tr.rz[i], HALF_W + 1.2, 0.3, [0.5, 0.52, 0.56], 4, true);
    signGroups.push({ i, d: k === 0 ? 0 : -3.2, h: 4.4, w: 8.4, hh: 3.1, tex: T.sign(gTexts[k][0], gTexts[k][1]), face: -1 });
    if (k > 0) signGroups.push({ i, d: 3.6, h: 4.4, w: 5.6, hh: 3.1, tex: T.sign(k === 3 ? '出口' : 'C1', k === 3 ? 'EXIT 芝浦' : '東京タワー'), face: -1 });
  });
  const startLine = new GB();
  {
    const cc = [1, 1, 1];
    const a = P(0, -HALF_W, 0.04), b = P(0, HALF_W, 0.04), c = P(1, HALF_W, 0.04), d = P(1, -HALF_W, 0.04);
    startLine.q(startLine.v(...a, 0, 0, cc), startLine.v(...b, 4, 0, cc), startLine.v(...c, 4, 1, cc), startLine.v(...d, 0, 1, cc));
  }

  const chev = new GB();
  let lastChev = -99;
  for (let i = 0; i < N; i++) {
    if (Math.abs(tr.ks[i]) < 1 / 75 || isTun(i) || i - lastChev < 6) continue;
    lastChev = i;
    const sg = tr.ks[i] < 0 ? -1 : 1;
    const d = sg * (HALF_W - 0.02);
    const a = P(i, d, 0.2), b = P(i + 2, d, 0.2), c = P(i + 2, d, 1.9), e = P(i, d, 1.9);
    const cc = [1.15, 1.0, 0.9];
    chev.q(chev.v(...a, 0, 0, cc), chev.v(...b, 1, 0, cc), chev.v(...c, 1, 1, cc), chev.v(...e, 0, 1, cc));
  }

  const add = (gb, mat, order) => { const m = new THREE.Mesh(gb.geo(), mat); if (order) m.renderOrder = order; root.add(m); return m; };
  add(road, roadMat); add(wall, wallMat); add(deck, deckMat); add(tun, tunMat); add(pil, deckMat);
  add(lampGB, ps1Material({ lit: true, vertexColors: true }));
  add(tunLampGB, ps1Material({ vertexColors: true, fogMul: 0.4 }));
  add(facade, deckMat);
  add(gant, ps1Material({ lit: true, vertexColors: true, spec: [0.4, 12] }));
  add(startLine, ps1Material({ map: T.checker, affine: AFFINE, vertexColors: true, side: THREE.DoubleSide, polygonOffset: true }));
  add(chev, ps1Material({ map: T.chevron, affine: 0.3, vertexColors: true, side: THREE.DoubleSide, scroll: [-1.2, 0], fogMul: 0.45 }));

  for (const sgn of signGroups) {
    const gb = new GB();
    const i = sgn.i;
    const off = sgn.face * 0.4;
    const Q = (d, h) => { const p = P(i, d, h); return [p[0] + tr.tx[i] * off, p[1], p[2] + tr.tz[i] * off]; };
    const cc = [1, 1, 1];
    const a = Q(sgn.d - sgn.w / 2, sgn.h), b = Q(sgn.d + sgn.w / 2, sgn.h), c = Q(sgn.d + sgn.w / 2, sgn.h + sgn.hh), d = Q(sgn.d - sgn.w / 2, sgn.h + sgn.hh);
    gb.q(gb.v(...a, 0, 0, cc), gb.v(...b, 1, 0, cc), gb.v(...c, 1, 1, cc), gb.v(...d, 0, 1, cc));
    add(gb, ps1Material({ map: sgn.tex, affine: 0.3, vertexColors: true, side: THREE.DoubleSide, fogMul: 0.7 }));
  }

  const bRows = [];
  for (let i = 0; i < N; i++) if (isBridge(i)) bRows.push(i);
  const bridgeLights = [], cableVerts = [];
  if (bRows.length > 10) {
    const i0 = bRows[0], i1 = bRows[bRows.length - 1];
    const span = i1 - i0;
    const tA = i0 + Math.round(span * 0.27), tB = i0 + Math.round(span * 0.73);
    const H = 48;
    const tow = new GB();
    const white = [0.92, 0.92, 0.96];
    for (const ti of [tA, tB]) {
      for (const sg of [-1, 1]) {
        const b = P(ti, sg * (HALF_W + 1.8), 0);
        obox(tow, b[0], b[2], 0, tr.y[ti] + H + 4, tr.rx[ti], tr.rz[ti], 1.1, 1.4, white, 6, true);
        bridgeLights.push([b[0], tr.y[ti] + H + 4.5, b[2], 1, 0.15, 0.1]);
      }
      const m = P(ti, 0, 0);
      for (const hy of [-3, H * 0.55, H + 2.5]) obox(tow, m[0], m[2], tr.y[ti] + hy, tr.y[ti] + hy + 1.6, tr.rx[ti], tr.rz[ti], HALF_W + 2.6, 0.9, white, 6, true);
    }
    add(tow, ps1Material({ lit: true, vertexColors: true, spec: [0.3, 10], emit: 0.25 }));
    const ch = (i) => {
      if (i <= tA) return 2 + (H - 2) * Math.pow((i - i0) / (tA - i0), 1.6);
      if (i >= tB) return 2 + (H - 2) * Math.pow((i1 - i) / (i1 - tB), 1.6);
      const f = 2 * (i - tA) / (tB - tA) - 1;
      return 3.5 + (H - 3.5) * f * f;
    };
    for (const sg of [-1, 1]) {
      let last = null;
      for (let i = i0; i <= i1; i += 2) {
        const p = P(i, sg * (HALF_W + 1.4), ch(i));
        if (last) cableVerts.push(...last, ...p);
        last = p;
        if ((i - i0) % 4 === 0) {
          const r = P(i, sg * (HALF_W + 1.4), WALL_H);
          cableVerts.push(...p, ...r);
        }
        if ((i - i0) % 5 === 0) bridgeLights.push([p[0], p[1], p[2], ...(((i - i0) / 5) % 2 ? [0.9, 0.95, 1.0] : [0.4, 0.75, 1.0])]);
      }
    }
    const cg = new THREE.BufferGeometry();
    cg.setAttribute('position', new THREE.Float32BufferAttribute(cableVerts, 3));
    root.add(new THREE.LineSegments(cg, new THREE.LineBasicMaterial({ color: new THREE.Color(0.78, 0.8, 0.92) })));
  }

  const cx0 = 270, cz0 = -170;
  const trackClear = (x, z, rad, step = 3) => {
    const lim = (HALF_W + 7 + rad) ** 2;
    for (let i = 0; i < N; i += step) if ((tr.x[i] - x) ** 2 + (tr.z[i] - z) ** 2 < lim) return false;
    return true;
  };
  const placed = [];
  const freeSpot = (x, z, rad) => placed.every(p => (p[0] - x) ** 2 + (p[1] - z) ** 2 > (p[2] + rad) ** 2);
  const bNear = [new GB(), new GB(), new GB()];
  const bFar = [new GB(), new GB(), new GB()];
  const neonWords = ['東京', '渋谷', '新宿', '銀座', '首都高', 'カラオケ', 'ホテル', '居酒屋', 'ラーメン', '電器'];
  const neonColors = ['#ff4fa8', '#4ff0ff', '#ffe14f', '#ff5a3c', '#7dff6a', '#ffffff', '#c07bff', '#ff9a2e', '#ff4fa8', '#4ff0ff'];
  const neonGB = neonWords.map(() => new GB());
  const neonGlow = [], redLights = [];
  const tint = () => { const k = R(); return k < 0.33 ? [1.0, 0.92, 0.95] : k < 0.66 ? [0.85, 0.9, 1.05] : [1.05, 0.95, 0.85]; };
  const building = (x, z, ax, az, a, b, h, near, base = 0) => {
    const g = (near ? bNear : bFar)[Math.floor(R() * 3)];
    obox(g, x, z, base, base + h, ax, az, a, b, tint(), 16, true);
    placed.push([x, z, Math.hypot(a, b)]);
    if (h > 70) redLights.push([x, base + h + 1, z, 1.0, 0.1, 0.05]);
  };
  const addNeon = (x, z, ax, az, a, b, h, tx, tz) => {
    const faces = [[ax, az, a, -az, ax, b], [-ax, -az, a, az, -ax, b], [-az, ax, b, ax, az, a], [az, -ax, b, -ax, -az, a]];
    let best = faces[0], bd = -2;
    for (const f of faces) { const d = f[0] * tx + f[1] * tz; if (d > bd) { bd = d; best = f; } }
    const [nx, nz, dn, ux0, uz0, half] = best;
    const ux = nz, uz = -nx;
    const k = Math.floor(R() * neonWords.length);
    const len = [...neonWords[k]].length;
    const w = 3.2, hh = w * len;
    const y0 = 12 + R() * 8;
    if (y0 + hh > h - 2) return;
    const off = (R() - 0.5) * Math.max(0, half * 2 - w - 2);
    const ox = x + nx * (dn + 0.35) + ux * off, oz = z + nz * (dn + 0.35) + uz * off;
    const gb = neonGB[k];
    const cc = [1, 1, 1];
    const v0 = gb.v(ox - ux * w / 2, y0, oz - uz * w / 2, 0, 0, cc), v1 = gb.v(ox + ux * w / 2, y0, oz + uz * w / 2, 1, 0, cc);
    const v2 = gb.v(ox + ux * w / 2, y0 + hh, oz + uz * w / 2, 1, 1, cc), v3 = gb.v(ox - ux * w / 2, y0 + hh, oz - uz * w / 2, 0, 1, cc);
    gb.q(v0, v1, v2, v3);
    const col = new THREE.Color(neonColors[k]);
    neonGlow.push([ox + nx * 1.2, y0 + hh / 2, oz + nz * 1.2, col.r * 0.35, col.g * 0.35, col.b * 0.35]);
  };
  for (let i = 0; i < N; i += 6) {
    if (isTun(i)) continue;
    for (const sg of [-1, 1]) {
      if (R() < 0.3) continue;
      const a = 6 + R() * 8, b = 6 + R() * 9;
      const dist = HALF_W + 9 + R() * 32 + a;
      const x = tr.x[i] + tr.rx[i] * sg * dist, z = tr.z[i] + tr.rz[i] * sg * dist;
      if (z < SHORE_Z + 25) continue;
      const rad = Math.hypot(a, b);
      if (!trackClear(x, z, rad) || !freeSpot(x, z, rad * 0.85)) continue;
      const tall = R() < 0.14;
      const h = tall ? 75 + R() * 85 : 22 + R() * 45;
      const ax = tr.rx[i], az = tr.rz[i];
      building(x, z, ax, az, a, b, h, true);
      if (R() < 0.5) addNeon(x, z, ax, az, a, b, h, -sg * tr.rx[i], -sg * tr.rz[i]);
    }
  }
  for (let k = 0; k < 520; k++) {
    const x = -450 + R() * 1550, z = SHORE_Z + 30 + R() * 800;
    const a = 7 + R() * 12, b = 7 + R() * 12;
    const rad = Math.hypot(a, b);
    if (!trackClear(x, z, rad + 22, 6) || !freeSpot(x, z, rad)) continue;
    const ang = (Math.floor(R() * 4) * Math.PI) / 2 + 0.35;
    building(x, z, Math.cos(ang), Math.sin(ang), a, b, 15 + R() * (R() < 0.15 ? 150 : 55), true);
  }
  for (let k = 0; k < 220; k++) {
    const th = R() * Math.PI * 2, rr = 720 + R() * 650;
    const x = cx0 + Math.cos(th) * rr, z = cz0 + Math.sin(th) * rr;
    if (Math.hypot(x - 1250, z + 40) < 120) continue;
    const a = 12 + R() * 22, b = 12 + R() * 22;
    if (!trackClear(x, z, 300, 12)) continue;
    building(x, z, Math.cos(th), Math.sin(th), a, b, 40 + R() * (R() < 0.25 ? 220 : 90), false);
  }
  const winTex = [T.winWarm, T.winCool, T.winMix];
  bNear.forEach((g, k) => add(g, ps1Material({ map: winTex[k], affine: AFFINE, vertexColors: true })));
  bFar.forEach((g, k) => add(g, ps1Material({ map: winTex[k], affine: AFFINE, vertexColors: true, fogMul: 0.62 })));
  neonGB.forEach((g, k) => { if (g.p.length) add(g, ps1Material({ map: T.neon(neonWords[k], neonColors[k]), affine: 0.3, vertexColors: true, side: THREE.DoubleSide, fogMul: 0.55 })); });

  const groundGB = new GB(), waterGB = new GB();
  const grid = (gb, x0, x1, z0, z1, cell, us, col) => {
    const nx = Math.ceil((x1 - x0) / cell), nz = Math.ceil((z1 - z0) / cell);
    const id = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz;
      id.push(gb.v(x, 0, z, x / us, z / us, col));
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      gb.q(a, a + 1, a + nx + 2, a + nx + 1);
    }
  };
  grid(groundGB, -1700, 2300, SHORE_Z, 1500, 50, 128, [1, 1, 1]);
  grid(waterGB, -1700, 2300, -1900, SHORE_Z, 60, 48, [1, 1, 1]);
  add(groundGB, ps1Material({ map: T.ground, affine: 0.35, vertexColors: true, side: THREE.DoubleSide }));
  add(waterGB, ps1Material({ map: T.water, affine: 0.35, vertexColors: true, side: THREE.DoubleSide, scroll: [0.004, 0.012] }));

  const tower = new GB();
  const TX = 1250, TZ = -40;
  const red = [1.0, 0.36, 0.12], wht = [1.0, 0.9, 0.78];
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    prism(tower, [TX + sx * 34, 0, TZ + sz * 34], [TX + sx * 7, 128, TZ + sz * 7], 4.5, 1.8, 6, red, wht);
  }
  prism(tower, [TX, 118, TZ], [TX, 132, TZ], 15, 14, 1, [1.0, 0.85, 0.55], wht);
  prism(tower, [TX, 132, TZ], [TX, 225, TZ], 7.5, 3.2, 6, red, wht);
  prism(tower, [TX, 222, TZ], [TX, 229, TZ], 6.5, 6.5, 1, [1.0, 0.85, 0.55], wht);
  prism(tower, [TX, 229, TZ], [TX, 333, TZ], 1.6, 0.3, 8, wht, red);
  add(tower, ps1Material({ vertexColors: true, fogMul: 0.22 }));
  const towerLights = [];
  for (let y = 10; y < 330; y += 9) {
    const f = y < 128 ? 34 - 27 * (y / 128) : y < 225 ? 7.5 - 4.3 * ((y - 132) / 93) : 1.2;
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) towerLights.push([TX + sx * f, y, TZ + sz * f, 1.0, 0.72, 0.4]);
  }
  towerLights.push([TX, 335, TZ, 1, 0.2, 0.1]);

  const wheel = new THREE.Group();
  wheel.position.set(430, 72, -860);
  const wv = [], wl = [];
  const RW = 62, SEG = 48;
  for (let k = 0; k < SEG; k++) {
    const a0 = k / SEG * Math.PI * 2, a1 = (k + 1) / SEG * Math.PI * 2;
    wv.push(Math.cos(a0) * RW, Math.sin(a0) * RW, 0, Math.cos(a1) * RW, Math.sin(a1) * RW, 0);
    if (k % 4 === 0) wv.push(0, 0, 0, Math.cos(a0) * RW, Math.sin(a0) * RW, 0);
    const c = new THREE.Color().setHSL(k / SEG, 0.9, 0.6);
    wl.push([Math.cos(a0) * RW, Math.sin(a0) * RW, 0, c.r, c.g, c.b]);
  }
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(wv, 3));
  wheel.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: new THREE.Color(0.6, 0.55, 0.75) })));
  const wheelPts = pointsObj(wl, 7, T.glow);
  wheel.add(wheelPts);
  root.add(wheel);
  const legG = new THREE.BufferGeometry();
  legG.setAttribute('position', new THREE.Float32BufferAttribute([430, 72, -860, 395, 0, -860, 430, 72, -860, 465, 0, -860], 3));
  root.add(new THREE.LineSegments(legG, new THREE.LineBasicMaterial({ color: new THREE.Color(0.45, 0.4, 0.55) })));

  root.add(pointsObj(lampGlow, 4.2, T.glow));
  root.add(pointsObj(tunGlow, 2.4, T.glow));
  root.add(pointsObj(neonGlow, 11, T.glow));
  root.add(pointsObj(bridgeLights, 3.2, T.glow));
  root.add(pointsObj(towerLights, 7, T.glow));
  const aviation = pointsObj(redLights, 5, T.glow);
  root.add(aviation);

  const sky = new THREE.Group();
  const sg = new THREE.SphereGeometry(2400, 32, 16);
  const sp = sg.attributes.position;
  const sc = [];
  const stops = (e, glow) => {
    const pts = [
      [-1, [0.24, 0.16, 0.24]], [-0.04, [0.46, 0.30, 0.32]],
      [0, mix([0.92, 0.58, 0.44], [1.0, 0.80, 0.44], glow)],
      [0.09, mix([0.82, 0.50, 0.48], [1.0, 0.66, 0.38], glow * 0.85)],
      [0.24, mix([0.48, 0.40, 0.62], [0.76, 0.48, 0.52], glow * 0.7)],
      [0.55, [0.24, 0.32, 0.62]], [1, [0.14, 0.20, 0.46]],
    ];
    for (let k = 0; k < pts.length - 1; k++) {
      if (e <= pts[k + 1][0]) return mix(pts[k][1], pts[k + 1][1], (e - pts[k][0]) / (pts[k + 1][0] - pts[k][0]));
    }
    return pts[pts.length - 1][1];
  };
  const sunH = Math.hypot(SUN[0], SUN[1]);
  for (let k = 0; k < sp.count; k++) {
    const x = sp.getX(k), y = sp.getY(k), z = sp.getZ(k);
    const e = y / 2400;
    const hl = Math.hypot(x, z) || 1;
    const az = (x / hl) * (SUN[0] / sunH) + (z / hl) * (SUN[1] / sunH);
    sc.push(...stops(e, Math.max(0, az) ** 2));
  }
  sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
  const skyMesh = new THREE.Mesh(sg, ps1Material({ vertexColors: true, fog: false, snap: false, side: THREE.BackSide, depthWrite: false }));
  skyMesh.renderOrder = -10;
  skyMesh.frustumCulled = false;
  sky.add(skyMesh);
  const sunMesh = new THREE.Mesh(new THREE.CircleGeometry(125, 24), ps1Material({ color: [1.0, 0.9, 0.65], fog: false, snap: false, depthWrite: false }));
  const sd = new THREE.Vector3(SUN[0], 0.08, SUN[1]).normalize().multiplyScalar(2250);
  sunMesh.position.copy(sd);
  sunMesh.lookAt(0, 0, 0);
  sunMesh.renderOrder = -9;
  sky.add(sunMesh);
  const stars = [];
  const SR = rng(7);
  for (let k = 0; k < 120; k++) {
    const th = SR() * Math.PI * 2, el = 0.48 + SR() * 0.9;
    const v = 0.14 + SR() * 0.16;
    stars.push([Math.cos(th) * Math.cos(el) * 2300, Math.sin(el) * 2300, Math.sin(th) * Math.cos(el) * 2300, v, v, v * 1.1]);
  }
  const starPts = pointsObj(stars, 1.6, null, { atten: false });
  starPts.material.blending = THREE.AdditiveBlending;
  sky.add(starPts);
  sky.renderOrder = -10;
  scene.add(sky);

  const glint = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const s = i * ds;
    let c = [0, 0, 0];
    if (isTun(i)) c = mul([1.0, 0.55, 0.2], 0.55 * stripe(s, 6.7) + 0.35 * exitF[i]);
    else c = mul([1.0, 0.82, 0.55], 0.8 * Math.max(0, 1 - nearLamp(s) / 6) ** 2);
    for (const g of neonGlow) {
      const dd = Math.hypot(g[0] - tr.x[i], g[2] - tr.z[i]);
      if (dd < 38) c = mix(c, [c[0] + g[3] * 2.4, c[1] + g[4] * 2.4, c[2] + g[5] * 2.4], 1 - dd / 38);
    }
    glint.set(c, i * 3);
  }

  return {
    root, glint, exitF,
    update(t, cam) {
      sky.position.copy(cam.position);
      wheel.rotation.z = t * 0.05;
      aviation.material.opacity = (Math.floor(t * 1.2) % 2) ? 1 : 0.15;
      U.uTime.value = t;
    },
  };
}
