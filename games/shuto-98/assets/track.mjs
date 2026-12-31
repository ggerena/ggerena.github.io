const CP = [
  [0, 18, 0], [250, 18, 0], [420, 18, -20], [520, 18, -110], [540, 16, -250], [470, 10, -360],
  [330, 5, -400], [170, 5, -390], [60, 9, -430], [20, 12, -520], [90, 15, -600], [230, 20, -620],
  [500, 24, -640], [760, 22, -620], [880, 19, -540], [900, 18, -380], [840, 18, -240], [900, 18, -100],
  [860, 18, 60], [740, 18, 160], [560, 18, 190], [380, 18, 150], [200, 18, 130], [20, 18, 120],
  [-110, 18, 120], [-154, 18, 102], [-172, 18, 58], [-154, 18, 14], [-100, 18, -3],
];
const SCALE = 0.75;
const STEPS = 48;

export const HALF_W = 8;
export const WALL_H = 1.2;
export const TUNNEL_U = [5.55, 7.7];
export const BRIDGE_U = [11.2, 13.8];
export const SHORE_Z = -420;

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export const wrapAngle = a => {
  a = (a + Math.PI) % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  return a - Math.PI;
};

function centripetal(P0, P1, P2, P3, t) {
  const d = (a, b) => Math.max(1e-6, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])));
  const t0 = 0, t1 = t0 + d(P0, P1), t2 = t1 + d(P1, P2), t3 = t2 + d(P2, P3);
  const tt = t1 + (t2 - t1) * t;
  const out = [0, 0, 0];
  for (let k = 0; k < 3; k++) {
    const A1 = P0[k] * (t1 - tt) / (t1 - t0) + P1[k] * (tt - t0) / (t1 - t0);
    const A2 = P1[k] * (t2 - tt) / (t2 - t1) + P2[k] * (tt - t1) / (t2 - t1);
    const A3 = P2[k] * (t3 - tt) / (t3 - t2) + P3[k] * (tt - t2) / (t3 - t2);
    const B1 = A1 * (t2 - tt) / (t2 - t0) + A2 * (tt - t0) / (t2 - t0);
    const B2 = A2 * (t3 - tt) / (t3 - t1) + A3 * (tt - t1) / (t3 - t1);
    out[k] = B1 * (t2 - tt) / (t2 - t1) + B2 * (tt - t1) / (t2 - t1);
  }
  return out;
}

function boxSmooth(src, radius, passes) {
  const N = src.length;
  let a = Float64Array.from(src);
  for (let p = 0; p < passes; p++) {
    const b = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      let s = 0;
      for (let k = -radius; k <= radius; k++) s += a[(i + k + N) % N];
      b[i] = s / (radius * 2 + 1);
    }
    a = b;
  }
  return a;
}

export function curveAhead(tr, si, reach, minK = 1 / 75) {
  for (let k = 0; k * tr.ds < reach; k++) {
    const c = tr.ks[(si + k) % tr.N];
    if (Math.abs(c) > minK) return { dist: k * tr.ds, dir: c < 0 ? 1 : -1 };
  }
  return null;
}

export function speedProfile(tr, aLat, brake, cap) {
  const N = tr.N;
  const v = new Float64Array(N);
  for (let i = 0; i < N; i++) v[i] = Math.min(cap, Math.sqrt(aLat / Math.max(Math.abs(tr.ks[i]), 1e-5)));
  for (let pass = 0; pass < 3; pass++) {
    for (let j = N - 1; j >= 0; j--) {
      const n = v[(j + 1) % N];
      v[j] = Math.min(v[j], Math.sqrt(n * n + 2 * brake * tr.ds));
    }
  }
  return v;
}

export function buildTrack() {
  const P = CP.map(p => [p[0] * SCALE, p[1], p[2] * SCALE]);
  const n = P.length;
  const dense = [];
  for (let i = 0; i < n; i++) {
    const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    for (let k = 0; k < STEPS; k++) {
      const q = centripetal(p0, p1, p2, p3, k / STEPS);
      dense.push({ x: q[0], y: q[1], z: q[2], u: i + k / STEPS });
    }
  }
  const M = dense.length;
  const cum = new Float64Array(M + 1);
  for (let i = 0; i < M; i++) {
    const a = dense[i], b = dense[(i + 1) % M];
    cum[i + 1] = cum[i] + Math.hypot(b.x - a.x, b.z - a.z);
  }
  const length = cum[M];
  const N = Math.round(length / 2);
  const ds = length / N;
  const x = new Float64Array(N), y = new Float64Array(N), z = new Float64Array(N), u = new Float64Array(N);
  let seg = 0;
  for (let j = 0; j < N; j++) {
    const target = j * ds;
    while (cum[seg + 1] < target) seg++;
    const a = dense[seg], b = dense[(seg + 1) % M];
    const f = (target - cum[seg]) / Math.max(1e-9, cum[seg + 1] - cum[seg]);
    x[j] = a.x + (b.x - a.x) * f;
    y[j] = a.y + (b.y - a.y) * f;
    z[j] = a.z + (b.z - a.z) * f;
    const ub = seg + 1 === M ? n : b.u;
    u[j] = a.u + (ub - a.u) * f;
  }
  const ySm = boxSmooth(y, 12, 2);
  const tx = new Float64Array(N), tz = new Float64Array(N), rx = new Float64Array(N), rz = new Float64Array(N);
  const head = new Float64Array(N), grade = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const a = (i - 1 + N) % N, b = (i + 1) % N;
    const dx = x[b] - x[a], dz = z[b] - z[a];
    const l = Math.hypot(dx, dz) || 1;
    tx[i] = dx / l; tz[i] = dz / l;
    rx[i] = -tz[i]; rz[i] = tx[i];
    head[i] = Math.atan2(tx[i], tz[i]);
    grade[i] = (ySm[b] - ySm[a]) / (2 * ds);
  }
  const k = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    k[i] = wrapAngle(head[(i + 2) % N] - head[(i - 2 + N) % N]) / (4 * ds);
  }
  const ks = boxSmooth(k, 4, 2);
  const lineRaw = new Float64Array(N);
  for (let i = 0; i < N; i++) lineRaw[i] = Math.max(-1, Math.min(1, -ks[i] * 650)) * (HALF_W - 2.6);
  const line = boxSmooth(lineRaw, 22, 3);
  const bank = new Float64Array(N);
  for (let i = 0; i < N; i++) bank[i] = Math.max(-0.13, Math.min(0.13, ks[i] * 6));
  const bankSm = boxSmooth(bank, 10, 2);
  const flags = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if (u[i] >= TUNNEL_U[0] && u[i] <= TUNNEL_U[1]) flags[i] |= 1;
    if (u[i] >= BRIDGE_U[0] && u[i] <= BRIDGE_U[1]) flags[i] |= 2;
  }
  return { N, ds, length, x, y: ySm, z, u, tx, tz, rx, rz, head, grade, k, ks, line, bank: bankSm, flags, cp: P };
}

export const idx = (tr, i) => ((i % tr.N) + tr.N) % tr.N;

export function sampleAt(tr, s) {
  const L = tr.length;
  s = ((s % L) + L) % L;
  const fi = s / tr.ds;
  const i = Math.floor(fi) % tr.N, j = (i + 1) % tr.N, f = fi - Math.floor(fi);
  const lerp = (arr) => arr[i] + (arr[j] - arr[i]) * f;
  return {
    i, f, s,
    x: lerp(tr.x), y: lerp(tr.y), z: lerp(tr.z),
    tx: tr.tx[i], tz: tr.tz[i], rx: tr.rx[i], rz: tr.rz[i],
    bank: lerp(tr.bank), grade: lerp(tr.grade), line: lerp(tr.line), flags: tr.flags[i],
  };
}

export function project(tr, px, pz, hint = -1, win = 16) {
  const N = tr.N;
  let best = 0, bd = Infinity;
  if (hint < 0) {
    for (let i = 0; i < N; i++) {
      const d = (tr.x[i] - px) ** 2 + (tr.z[i] - pz) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
  } else {
    for (let o = -win; o <= win; o++) {
      const i = (hint + o + N) % N;
      const d = (tr.x[i] - px) ** 2 + (tr.z[i] - pz) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
  }
  let i0 = best, i1 = (best + 1) % N;
  let ex = tr.x[i1] - tr.x[i0], ez = tr.z[i1] - tr.z[i0];
  let el = ex * ex + ez * ez;
  let f = ((px - tr.x[i0]) * ex + (pz - tr.z[i0]) * ez) / el;
  if (f < 0) {
    i1 = i0; i0 = (best - 1 + N) % N;
    ex = tr.x[i1] - tr.x[i0]; ez = tr.z[i1] - tr.z[i0];
    el = ex * ex + ez * ez;
    f = ((px - tr.x[i0]) * ex + (pz - tr.z[i0]) * ez) / el;
  }
  f = Math.max(0, Math.min(1, f));
  const len = Math.sqrt(el) || 1;
  const tx = ex / len, tz = ez / len;
  const rx = -tz, rz = tx;
  const cx = tr.x[i0] + ex * f, cz = tr.z[i0] + ez * f;
  const d = (px - cx) * rx + (pz - cz) * rz;
  return { i: i0, f, s: (i0 + f) * tr.ds, d, cx, cz, tx, tz, rx, rz };
}
