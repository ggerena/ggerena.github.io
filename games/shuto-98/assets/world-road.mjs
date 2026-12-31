import * as THREE from './vendor/three.module.min.js';
import { HALF_W, WALL_H, idx } from './track.mjs';
import { ps1Material, AFFINE } from './ps1.mjs';
import { GB, UNIT_UV, WHITE, face, mul, obox } from './geometry.mjs';

const EDGE = HALF_W + 0.5;
const LANES = [-8, -6, -4, -2, 0, 2, 4, 6, 8].map(d => d * HALF_W / 8);
const TUN_PTS = [
  ...[WALL_H, 3.1, 5.0, 6.8].map(h => [-HALF_W, h, (h - WALL_H) / 1.9]),
  ...[-4, 0, 4].map(d => [d * HALF_W / 8, 6.8, 2.95 + (d + HALF_W) / 4]),
  ...[6.8, 5.0, 3.1, WALL_H].map(h => [HALF_W, h, 7 + (6.8 - h) / 1.9]),
];

function wallRow(W, gbs, i, sg, col) {
  const { tr, P } = W;
  const tunnel = W.isTun(i);
  const sk = tunnel ? -tr.y[idx(tr, i)] : -1.8;
  const top = tunnel ? W.rowCol(i, WALL_H) : col;
  const a = P(i, sg * HALF_W, 0), b = P(i, sg * HALF_W, WALL_H), c = P(i, sg * EDGE, WALL_H), d = P(i, sg * EDGE, sk);
  const u = i * W.ds / 8;
  return [
    gbs.wall.v(...a, u, 0.02, col), gbs.wall.v(...b, u, 1, top), gbs.wall.v(...c, u, 1, top),
    gbs.deck.v(...c, u, 0, mul(col, 0.8)), gbs.deck.v(...d, u, (WALL_H - sk) / 8, mul(col, 0.55)),
  ];
}

function tunnelRow(W, gb, i) {
  return TUN_PTS.map(([d, h, u]) => gb.v(...W.P(i, d, h), u, i * W.ds / 4, mul(W.rowCol(i, h + Math.abs(d) * 0.3), h > 6.5 ? 0.85 : 1)));
}

function surfaceRow(W, gbs, i) {
  const s = i * W.ds;
  const col = W.rowCol(i);
  return {
    road: LANES.map(d => gbs.road.v(...W.P(i, d, 0), (d + HALF_W) / (HALF_W * 2), s / 16, col)),
    walls: [-1, 1].map(sg => wallRow(W, gbs, i, sg, col)),
    under: [-1, 1].map(sg => gbs.deck.v(...W.P(i, sg * EDGE, -1.8), sg * 1.1, s / 8, mul(col, 0.4))),
    tun: W.isTun(i) ? tunnelRow(W, gbs.tun, i) : null,
  };
}

function strip(gb, a, b) {
  for (let k = 0; k < a.length - 1; k++) gb.q(a[k], a[k + 1], b[k + 1], b[k]);
}

function joinRows(gbs, prev, cur) {
  strip(gbs.road, prev.road, cur.road);
  prev.walls.forEach((a, w) => {
    const b = cur.walls[w];
    strip(gbs.wall, a.slice(0, 3), b.slice(0, 3));
    strip(gbs.deck, a.slice(3), b.slice(3));
  });
  if (!cur.tun) strip(gbs.deck, prev.under, cur.under);
  if (prev.tun && cur.tun) strip(gbs.tun, prev.tun, cur.tun);
}

function buildSurfaces(W) {
  const gbs = { road: new GB(), wall: new GB(), deck: new GB(), tun: new GB() };
  let prev = null;
  for (let i = 0; i <= W.N; i++) {
    const cur = surfaceRow(W, gbs, i);
    if (prev) joinRows(gbs, prev, cur);
    prev = cur;
  }
  return gbs;
}

function buildPillars(W) {
  const { tr, isTun } = W;
  const pil = new GB();
  for (let i = 0; i < W.N; i += 16) {
    if (isTun(i) || W.isBridge(i) || isTun(i + 8) || isTun(i - 8)) continue;
    const y = tr.y[i] - 1.8;
    const ax = tr.rx[i], az = tr.rz[i];
    obox(pil, tr.x[i], tr.z[i], 0, y - 1.3, ax, az, 1.3, 1.3, [0.62, 0.56, 0.66], 8, false);
    obox(pil, tr.x[i], tr.z[i], y - 1.4, y, ax, az, HALF_W + 0.6, 1.1, [0.7, 0.62, 0.72], 8, false);
  }
  return pil;
}

function buildLamps(W) {
  const { tr, P } = W;
  const gb = new GB(), glow = [];
  W.lampS.forEach((s, k) => {
    const i = Math.round(s / W.ds);
    const sg = k % 2 ? 1 : -1;
    const base = P(i, sg * (HALF_W + 0.9), 0);
    obox(gb, base[0], base[2], base[1], base[1] + 9, tr.rx[i], tr.rz[i], 0.14, 0.14, [0.55, 0.55, 0.6], 4, true);
    const mid = P(i, sg * (HALF_W - 0.6), 0);
    obox(gb, mid[0], mid[2], base[1] + 8.7, base[1] + 9, tr.rx[i], tr.rz[i], 1.5, 0.14, [0.55, 0.55, 0.6], 4, true);
    const head = P(i, sg * (HALF_W - 2.0), 0);
    glow.push([head[0], base[1] + 8.5, head[2], 1.0, 0.8, 0.55]);
  });
  return { gb, glow };
}

function buildTunnelLamps(W) {
  const { P } = W;
  const gb = new GB(), glow = [];
  for (let i = 0; i < W.N; i += 3) {
    if (!W.isTun(i)) continue;
    for (const sg of [-1, 1]) {
      const p = P(i, sg * (HALF_W - 0.9), 6.7);
      const out = sg * (HALF_W - 0.6), inn = sg * (HALF_W - 1.2);
      const pts = [[out, -0.8], [inn, -0.8], [inn, 0.8], [out, 0.8]].map(([d, along]) => W.along(i, d, 6.75, along));
      face(gb, pts, [[0, 0], [0, 0], [0, 0], [0, 0]], [1.4, 0.95, 0.45]);
      glow.push([p[0], p[1] - 0.3, p[2], 1.0, 0.55, 0.18]);
    }
  }
  return { gb, glow };
}

function buildPortals(W, signs) {
  const { tr, P, tStart, tEnd } = W;
  const facade = new GB();
  for (const pi of [tStart, tEnd]) {
    if (pi < 0) continue;
    const quad = (d0, d1, h0, h1) => {
      const corners = [[d0, h0], [d1, h0], [d1, h1], [d0, h1]];
      face(facade, corners.map(([d, h]) => P(pi, d, h)), corners.map(([d, h]) => [d / 8, h / 8]), [0.55, 0.48, 0.55]);
    };
    const yb = -tr.y[pi];
    quad(-30, -HALF_W, yb, 15); quad(HALF_W, 30, yb, 15); quad(-HALF_W, HALF_W, 6.8, 15);
    signs.push({ i: pi, d: 0, h: 9.2, w: 12, hh: 3, tex: W.T.banner('首都高 トンネル', '#0d7a45', '#ffffff'), face: pi === tStart ? -1 : 1 });
  }
  return facade;
}

function buildTunnelRoof(W, deck) {
  const { tr, R, tStart, tEnd } = W;
  if (tStart < 0) return;
  for (let i = tStart + 8; i < tEnd - 8; i += 10) {
    const y0 = tr.y[i] + 7.2;
    obox(deck, tr.x[i], tr.z[i], y0, y0 + 4 + R() * 6, tr.rx[i], tr.rz[i], HALF_W + 6 + R() * 6, 10.5, [0.5, 0.45, 0.55], 8, true);
  }
}

function buildGantries(W, signs) {
  const { tr, P, T, L } = W;
  const steel = [0.5, 0.52, 0.56];
  const gant = new GB();
  const gantries = [
    { s: 0, text: ['首都高 C1', 'START  銀座・渋谷'] },
    { s: 75, text: ['首都高 C1', '銀座・渋谷'], side: ['C1', '東京タワー'] },
    { s: L * 0.3, text: ['C1  新宿', '東京・霞が関'], side: ['C1', '東京タワー'] },
    { s: L * 0.8, text: ['首都高', '湾岸線 BAY'], side: ['出口', 'EXIT 芝浦'] },
  ];
  for (const { s, text, side } of gantries) {
    let i = Math.round(s / W.ds);
    while (W.isTun(i) || W.isBridge(i)) i += 10;
    i = idx(tr, i);
    for (const sg of [-1, 1]) {
      const b = P(i, sg * (HALF_W + 1.0), 0);
      obox(gant, b[0], b[2], b[1] - 1.8, b[1] + 7.6, tr.rx[i], tr.rz[i], 0.35, 0.35, steel, 4, true);
    }
    const m = P(i, 0, 0);
    obox(gant, m[0], m[2], m[1] + 7.0, m[1] + 7.6, tr.rx[i], tr.rz[i], HALF_W + 1.2, 0.3, steel, 4, true);
    signs.push({ i, d: side ? -3.2 : 0, h: 4.4, w: 8.4, hh: 3.1, tex: T.sign(...text), face: -1 });
    if (side) signs.push({ i, d: 3.6, h: 4.4, w: 5.6, hh: 3.1, tex: T.sign(...side), face: -1 });
  }
  return gant;
}

function buildStartLine({ P }) {
  const gb = new GB();
  const pts = [P(0, -HALF_W, 0.04), P(0, HALF_W, 0.04), P(1, HALF_W, 0.04), P(1, -HALF_W, 0.04)];
  face(gb, pts, [[0, 0], [4, 0], [4, 1], [0, 1]], WHITE);
  return gb;
}

function buildChevrons(W) {
  const { tr, P } = W;
  const chev = new GB();
  let lastChev = -99;
  for (let i = 0; i < W.N; i++) {
    if (Math.abs(tr.ks[i]) < 1 / 75 || W.isTun(i) || i - lastChev < 6) continue;
    lastChev = i;
    const d = (tr.ks[i] < 0 ? -1 : 1) * (HALF_W - 0.02);
    face(chev, [P(i, d, 0.2), P(i + 2, d, 0.2), P(i + 2, d, 1.9), P(i, d, 1.9)], UNIT_UV, [1.15, 1.0, 0.9]);
  }
  return chev;
}

function addSign(W, { i, d, h, w, hh, tex, face: dir }) {
  const gb = new GB();
  const corners = [[d - w / 2, h], [d + w / 2, h], [d + w / 2, h + hh], [d - w / 2, h + hh]];
  face(gb, corners.map(([cd, ch]) => W.along(i, cd, ch, dir * 0.4)), UNIT_UV, WHITE);
  W.add(gb, ps1Material({ map: tex, affine: 0.3, vertexColors: true, side: THREE.DoubleSide, fogMul: 0.7 }));
}

export function buildRoad(W) {
  const { T, add } = W;
  const surface = map => ps1Material({ map, affine: AFFINE, vertexColors: true, side: THREE.DoubleSide });
  const signs = [];
  const { road, wall, deck, tun } = buildSurfaces(W);
  const [roadMat, wallMat, deckMat, tunMat] = [T.road, T.wall, T.concrete, T.tunnel].map(surface);
  const lamps = buildLamps(W), tunLamps = buildTunnelLamps(W);
  const facade = buildPortals(W, signs);
  buildTunnelRoof(W, deck);
  const gant = buildGantries(W, signs);
  add(road, roadMat); add(wall, wallMat); add(deck, deckMat); add(tun, tunMat); add(buildPillars(W), deckMat);
  add(lamps.gb, ps1Material({ lit: true, vertexColors: true }));
  add(tunLamps.gb, ps1Material({ vertexColors: true, fogMul: 0.4 }));
  add(facade, deckMat);
  add(gant, ps1Material({ lit: true, vertexColors: true, spec: [0.4, 12] }));
  add(buildStartLine(W), ps1Material({ map: T.checker, affine: AFFINE, vertexColors: true, side: THREE.DoubleSide, polygonOffset: true }));
  add(buildChevrons(W), ps1Material({ map: T.chevron, affine: 0.3, vertexColors: true, side: THREE.DoubleSide, scroll: [-1.2, 0], fogMul: 0.45 }));
  for (const sign of signs) addSign(W, sign);
  return { lampGlow: lamps.glow, tunGlow: tunLamps.glow };
}
