import * as THREE from './vendor/three.module.min.js';
import { ps1Material, rng } from './ps1.mjs';
import { SUN, mix, pointsObj } from './geometry.mjs';

function skyColor(e, glow) {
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
}

function skyDome() {
  const geo = new THREE.SphereGeometry(2400, 32, 16);
  const pos = geo.attributes.position;
  const col = [];
  const sunH = Math.hypot(SUN[0], SUN[1]);
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k), z = pos.getZ(k);
    const hl = Math.hypot(x, z) || 1;
    const az = (x / hl) * (SUN[0] / sunH) + (z / hl) * (SUN[1] / sunH);
    col.push(...skyColor(pos.getY(k) / 2400, Math.max(0, az) ** 2));
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(geo, ps1Material({ vertexColors: true, fog: false, snap: false, side: THREE.BackSide, depthWrite: false }));
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  return mesh;
}

function sunDisc() {
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(125, 24), ps1Material({ color: [1.0, 0.9, 0.65], fog: false, snap: false, depthWrite: false }));
  mesh.position.copy(new THREE.Vector3(SUN[0], 0.08, SUN[1]).normalize().multiplyScalar(2250));
  mesh.lookAt(0, 0, 0);
  mesh.renderOrder = -9;
  return mesh;
}

function starField() {
  const stars = [];
  const R = rng(7);
  for (let k = 0; k < 120; k++) {
    const th = R() * Math.PI * 2, el = 0.48 + R() * 0.9;
    const v = 0.14 + R() * 0.16;
    stars.push([Math.cos(th) * Math.cos(el) * 2300, Math.sin(el) * 2300, Math.sin(th) * Math.cos(el) * 2300, v, v, v * 1.1]);
  }
  return pointsObj(stars, 1.6, null, { atten: false });
}

export function buildSky(scene) {
  const sky = new THREE.Group();
  sky.add(skyDome(), sunDisc(), starField());
  sky.renderOrder = -10;
  scene.add(sky);
  return sky;
}
