import * as THREE from './vendor/three.module.min.js';
import { ps1Material } from './ps1.mjs';

const SHAPES = {
  terraz: {
    body: [
      [-2.2, 0.8, 0.3, 0.78, 0.02], [-2.05, 0.86, 0.24, 0.86, 0.03], [-1.55, 0.94, 0.22, 0.88, 0.04],
      [-0.9, 0.88, 0.2, 0.84, 0.05], [-0.1, 0.86, 0.2, 0.82, 0.06], [0.8, 0.88, 0.2, 0.76, 0.06],
      [1.45, 0.93, 0.22, 0.71, 0.05], [1.95, 0.84, 0.26, 0.58, 0.03], [2.2, 0.66, 0.3, 0.46, 0.01],
    ],
    cabin: [[-1.75, 0.7, 0.86, 0.87], [-0.95, 0.66, 0.85, 1.2], [-0.15, 0.64, 0.83, 1.25], [0.45, 0.66, 0.8, 1.19], [1.05, 0.72, 0.75, 0.77]],
    wz: [1.42, -1.42], wx: 0.8, tailY: 0.68, headY: 0.42, rearZ: -2.2, frontZ: 2.2, wing: [0.98, 1.5, 0.28, -1.95],
  },
  akasaka: {
    body: [
      [-2.25, 0.84, 0.32, 0.84, 0.01], [-2.1, 0.9, 0.26, 0.91, 0.02], [-1.5, 0.96, 0.24, 0.92, 0.03],
      [-0.8, 0.93, 0.22, 0.88, 0.03], [0.0, 0.92, 0.22, 0.82, 0.04], [0.9, 0.93, 0.22, 0.74, 0.05],
      [1.5, 0.95, 0.24, 0.67, 0.04], [2.0, 0.86, 0.27, 0.55, 0.02], [2.25, 0.72, 0.3, 0.45, 0.01],
    ],
    cabin: [[-1.6, 0.72, 0.9, 0.91], [-0.9, 0.68, 0.89, 1.2], [0.1, 0.66, 0.85, 1.22], [0.75, 0.7, 0.78, 1.06], [1.25, 0.76, 0.71, 0.73]],
    wz: [1.45, -1.48], wx: 0.82, tailY: 0.72, headY: 0.4, rearZ: -2.25, frontZ: 2.25, wing: [1.1, 1.7, 0.36, -1.98],
  },
};

function loftBody(stations, body, trim) {
  const pos = [], col = [], ix = [];
  const ring = ([, w, y0, y1, cr]) => {
    const h = y1 - y0;
    return [[w * 0.88, y0], [w, y0 + h * 0.38], [w * 0.97, y1 - 0.07], [w * 0.8, y1], [w * 0.34, y1 + cr],
      [-w * 0.34, y1 + cr], [-w * 0.8, y1], [-w * 0.97, y1 - 0.07], [-w, y0 + h * 0.38], [-w * 0.88, y0]];
  };
  const trimSet = new Set([0, 1, 8, 9]);
  const R = 10, S = stations.length;
  stations.forEach(st => ring(st).forEach(([x, y], j) => { pos.push(x, y, st[0]); col.push(...(trimSet.has(j) ? trim : body)); }));
  for (let k = 0; k < S - 1; k++) for (let j = 0; j < R; j++) {
    const a = k * R + j, b = k * R + (j + 1) % R, c = (k + 1) * R + (j + 1) % R, d = (k + 1) * R + j;
    ix.push(a, b, c, a, c, d);
  }
  const rs = stations[0], fs = stations[S - 1];
  const rc = pos.length / 3; pos.push(0, (rs[2] + rs[3]) / 2, rs[0] - 0.04); col.push(...body);
  const fc = pos.length / 3; pos.push(0, (fs[2] + fs[3]) / 2, fs[0] + 0.03); col.push(...body);
  for (let j = 0; j < R; j++) {
    ix.push(rc, (j + 1) % R, j);
    ix.push(fc, (S - 1) * R + j, (S - 1) * R + (j + 1) % R);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

function loftCabin(stations) {
  const pos = [], ix = [];
  const R = 6;
  for (const [z, w, yb, yr] of stations) {
    const pts = [[w, yb], [w * 0.9, yb + (yr - yb) * 0.75], [w * 0.72, yr], [-w * 0.72, yr], [-w * 0.9, yb + (yr - yb) * 0.75], [-w, yb]];
    for (const [x, y] of pts) pos.push(x, y, z);
  }
  for (let k = 0; k < stations.length - 1; k++) for (let j = 0; j < R - 1; j++) {
    const a = k * R + j, b = k * R + j + 1, c = (k + 1) * R + j + 1, d = (k + 1) * R + j;
    ix.push(a, b, c, a, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

export function buildCar(shapeId, color, trim, T) {
  const S = SHAPES[shapeId] || SHAPES.terraz;
  const group = new THREE.Group();
  const chassis = new THREE.Group();
  group.add(chassis);
  const bodyMat = ps1Material({ lit: true, spec: [0.9, 22], vertexColors: true, emit: 0.14 });
  chassis.add(new THREE.Mesh(loftBody(S.body, color, trim), bodyMat));
  const glassMat = ps1Material({ lit: true, spec: [1.2, 36], color: [0.05, 0.07, 0.14] });
  chassis.add(new THREE.Mesh(loftCabin(S.cabin), glassMat));
  const c1 = S.cabin[1], c2 = S.cabin[2];
  const roofG = new THREE.BufferGeometry();
  roofG.setAttribute('position', new THREE.Float32BufferAttribute([
    c1[1] * 0.66, c1[3] + 0.012, c1[0] + 0.1, -c1[1] * 0.66, c1[3] + 0.012, c1[0] + 0.1,
    -c2[1] * 0.66, c2[3] + 0.012, c2[0] + 0.2, c2[1] * 0.66, c2[3] + 0.012, c2[0] + 0.2,
  ], 3));
  roofG.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  roofG.setIndex([0, 1, 2, 0, 2, 3]);
  chassis.add(new THREE.Mesh(roofG, ps1Material({ lit: true, spec: [0.9, 22], color, side: THREE.DoubleSide, emit: 0.14 })));
  const [wy, ww, wd, wz] = S.wing;
  const wingMat = ps1Material({ lit: true, spec: [0.7, 18], color, emit: 0.1 });
  const wing = new THREE.Mesh(new THREE.BoxGeometry(ww, 0.05, wd), wingMat);
  wing.position.set(0, wy, wz);
  chassis.add(wing);
  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.12), wingMat);
    post.position.set(sx * ww * 0.36, wy - 0.08, wz);
    chassis.add(post);
  }
  const tailMat = ps1Material({ color: [0.75, 0.05, 0.05], fogMul: 0.5 });
  const tail = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.11, 0.05), tailMat);
  tail.position.set(0, S.tailY, S.rearZ - 0.01);
  chassis.add(tail);
  const headMat = ps1Material({ color: [1.0, 0.95, 0.75], fogMul: 0.5 });
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.05), headMat);
    hl.position.set(sx * 0.45, S.headY, S.frontZ - 0.02);
    chassis.add(hl);
  }
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), ps1Material({ map: T.plate, color: [0.95, 0.95, 0.95] }));
  plate.position.set(0, 0.46, S.rearZ - 0.035);
  plate.rotation.y = Math.PI;
  chassis.add(plate);
  const glows = [];
  for (const sx of [-1, 1]) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: new THREE.Color(1, 0.12, 0.08), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    sp.position.set(sx * 0.56, S.tailY, S.rearZ - 0.12);
    sp.scale.setScalar(0.8);
    chassis.add(sp);
    glows.push(sp);
  }
  const tireMat = ps1Material({ lit: true, spec: [0.2, 8], color: [0.09, 0.09, 0.1] });
  const hubMat = ps1Material({ lit: true, spec: [0.8, 16], color: [0.75, 0.76, 0.8] });
  const tireG = new THREE.CylinderGeometry(0.33, 0.33, 0.24, 10, 1).rotateZ(Math.PI / 2);
  const hubG = new THREE.CylinderGeometry(0.2, 0.2, 0.245, 6, 1).rotateZ(Math.PI / 2);
  const wheels = [], pivots = [];
  for (const z of S.wz) for (const sx of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(sx * S.wx, 0.33, z);
    const w = new THREE.Group();
    w.add(new THREE.Mesh(tireG, tireMat));
    w.add(new THREE.Mesh(hubG, hubMat));
    pivot.add(w);
    group.add(pivot);
    wheels.push(w);
    if (z > 0) pivots.push(pivot);
  }
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 4.7).rotateX(-Math.PI / 2), ps1Material({ color: [0, 0, 0], transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true }));
  shadow.position.y = 0.03;
  group.add(shadow);
  let spin = 0;
  return {
    group, chassis, rear: Math.abs(S.wz[1]), wx: S.wx,
    update(dt, car) {
      spin += (car.v * dt) / 0.33;
      for (const w of wheels) w.rotation.x = spin;
      for (const p of pivots) p.rotation.y = -car.steer * 0.42;
      const b = car.brake > 0.2 ? 1 : 0;
      tailMat.uniforms.uTint.value.setRGB(b ? 1.3 : 0.75, b ? 0.12 : 0.05, b ? 0.1 : 0.05);
      for (const g of glows) g.scale.setScalar(b ? 1.5 : 0.8);
    },
    dispose() {
      group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    },
  };
}

export function createEffects(scene, T) {
  const smoke = [];
  for (let k = 0; k < 56; k++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: new THREE.Color(0.82, 0.78, 0.86), transparent: true, depthWrite: false, opacity: 0 }));
    sp.visible = false;
    scene.add(sp);
    smoke.push({ sp, life: 1, vx: 0, vz: 0 });
  }
  let si = 0;
  const MAXQ = 420;
  const pos = new Float32Array(MAXQ * 4 * 3);
  const ix = [];
  for (let q = 0; q < MAXQ; q++) { const b = q * 4; ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const sg = new THREE.BufferGeometry();
  const pa = new THREE.BufferAttribute(pos, 3);
  pa.setUsage(THREE.DynamicDrawUsage);
  sg.setAttribute('position', pa);
  sg.setIndex(ix);
  const skidMesh = new THREE.Mesh(sg, ps1Material({ color: [0.04, 0.03, 0.05], transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, side: THREE.DoubleSide }));
  skidMesh.frustumCulled = false;
  skidMesh.renderOrder = 1;
  scene.add(skidMesh);
  let qi = 0;
  const last = new Map();
  return {
    puff(x, y, z, vx, vz) {
      const p = smoke[si]; si = (si + 1) % smoke.length;
      p.life = 0; p.vx = vx; p.vz = vz;
      p.sp.position.set(x, y + 0.3, z);
      p.sp.visible = true;
    },
    skid(key, x, y, z, rx, rz) {
      const l = last.get(key);
      last.set(key, [x, y, z]);
      if (!l || (l[0] - x) ** 2 + (l[2] - z) ** 2 > 9) return;
      const w = 0.14, b = qi * 12;
      pos.set([l[0] - rx * w, l[1], l[2] - rz * w, l[0] + rx * w, l[1], l[2] + rz * w, x + rx * w, y, z + rz * w, x - rx * w, y, z - rz * w], b);
      qi = (qi + 1) % MAXQ;
      pa.needsUpdate = true;
    },
    endSkid(key) { last.delete(key); },
    clear() {
      pos.fill(0); pa.needsUpdate = true; last.clear();
      for (const p of smoke) { p.life = 1; p.sp.visible = false; }
    },
    update(dt) {
      for (const p of smoke) {
        if (p.life >= 1) continue;
        p.life += dt / 0.95;
        if (p.life >= 1) { p.sp.visible = false; continue; }
        p.sp.position.x += p.vx * dt; p.sp.position.z += p.vz * dt; p.sp.position.y += dt * 0.7;
        p.sp.scale.setScalar(0.9 + p.life * 3.4);
        p.sp.material.opacity = 0.42 * (1 - p.life);
      }
    },
  };
}
