import * as THREE from './vendor/three.module.min.js';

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

export const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const SUN = [-0.62, -0.72];
export const WHITE = [1, 1, 1];
export const UNIT_UV = [[0, 0], [1, 0], [1, 1], [0, 1]];

export function face(gb, pts, uvs, col) {
  gb.q(...pts.map((p, k) => gb.v(...p, ...uvs[k], col)));
}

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

export function prism(gb, b0, t0, hb, ht, bands, colA, colB) {
  const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const at = (f, [sx, sz]) => {
    const [cx, cy, cz] = mix(b0, t0, f);
    const hh = hb + (ht - hb) * f;
    return [cx + sx * hh, cy, cz + sz * hh];
  };
  for (let k = 0; k < bands; k++) {
    const f0 = k / bands, f1 = (k + 1) / bands;
    ring.forEach((A, s) => {
      const B = ring[(s + 1) % 4];
      face(gb, [at(f0, A), at(f0, B), at(f1, B), at(f1, A)], UNIT_UV, k % 2 ? colB : colA);
    });
  }
}

export function linesObj(verts, color) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: new THREE.Color(...color) }));
}

export function pointsObj(list, size, tex, opts = {}) {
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
