import * as THREE from './vendor/three.module.min.js';
import { ps1Material } from './ps1.mjs';

const SHAPES = {
  terraz: {
    body: [
      [-2.02, 0.6, 0.36, 0.7, 0.02], [-1.93, 0.77, 0.28, 0.84, 0.03], [-1.62, 0.85, 0.23, 0.9, 0.04],
      [-0.9, 0.85, 0.2, 0.86, 0.05], [-0.1, 0.83, 0.2, 0.82, 0.06], [0.75, 0.85, 0.2, 0.76, 0.06],
      [1.4, 0.87, 0.22, 0.7, 0.05], [1.88, 0.79, 0.26, 0.57, 0.03], [2.1, 0.58, 0.3, 0.46, 0.01],
    ],
    cabin: [[-1.55, 0.66, 0.86, 0.9], [-0.9, 0.64, 0.85, 1.18], [-0.2, 0.62, 0.83, 1.23], [0.35, 0.64, 0.8, 1.17], [0.95, 0.7, 0.76, 0.78]],
    wz: [1.3, -1.3], wx: 0.78, tailY: 0.66, headY: 0.42, rearZ: -1.96, frontZ: 2.1,
    wing: [0.93, 1.2, 0.22, -1.86, 0], tail: 'round', tailX: [0.24, 0.5], head: [0.26, 0.07, 0.42], shadow: [1.95, 4.3],
  },
  akasaka: {
    body: [
      [-2.36, 0.95, 0.3, 0.84, 0.01], [-2.26, 0.98, 0.26, 0.9, 0.02], [-1.6, 0.99, 0.24, 0.92, 0.02],
      [-0.8, 0.97, 0.22, 0.88, 0.03], [0.0, 0.95, 0.22, 0.8, 0.04], [0.9, 0.96, 0.22, 0.72, 0.04],
      [1.55, 0.98, 0.24, 0.65, 0.03], [2.08, 0.9, 0.27, 0.54, 0.02], [2.36, 0.78, 0.3, 0.45, 0.01],
    ],
    cabin: [[-1.35, 0.72, 0.9, 0.92], [-0.75, 0.7, 0.88, 1.13], [0.15, 0.68, 0.84, 1.15], [0.75, 0.72, 0.78, 1.0], [1.3, 0.8, 0.72, 0.73]],
    wz: [1.52, -1.56], wx: 0.88, tailY: 0.72, headY: 0.4, rearZ: -2.36, frontZ: 2.36,
    wing: [1.24, 1.92, 0.42, -2.12, 0.34], tail: 'rect', tailX: [0.66], head: [0.52, 0.1, 0.56], shadow: [2.25, 4.9],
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

const shadowCache = new Map();
function shadowTex(id, S, sw, sl) {
  if (shadowCache.has(id)) return shadowCache.get(id);
  const W = 64, H = 128;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const blob = (x, y, rx, ry, a) => {
    g.save(); g.translate(x, y); g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(0.55, `rgba(0,0,0,${a * 0.6})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore();
  };
  blob(W / 2, H / 2, W * 0.5, H * 0.5, 0.45);
  for (const z of S.wz) for (const sx of [-1, 1]) blob(W * (0.5 + sx * S.wx / sw), H * (0.5 + z / sl), W * 0.13, H * 0.1, 0.6);
  const tex = new THREE.CanvasTexture(cv);
  tex.magFilter = THREE.LinearFilter;
  shadowCache.set(id, tex);
  return tex;
}

export function buildCar(shapeId, color, trim, T) {
  const S = SHAPES[shapeId] || SHAPES.terraz;
  const group = new THREE.Group();
  const chassis = new THREE.Group();
  group.add(chassis);
  const bodyMat = ps1Material({ lit: true, spec: [0.9, 22], vertexColors: true, emit: 0.14 });
  const flashMats = [bodyMat];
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
  const roofMat = ps1Material({ lit: true, spec: [0.9, 22], color, side: THREE.DoubleSide, emit: 0.14 });
  chassis.add(new THREE.Mesh(roofG, roofMat));
  const [wy, ww, wd, wz, ph] = S.wing;
  const wingMat = ps1Material({ lit: true, spec: [0.7, 18], color, emit: 0.1 });
  flashMats.push(roofMat, wingMat);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(ww, 0.05, wd), wingMat);
  wing.position.set(0, wy, wz);
  chassis.add(wing);
  if (ph > 0) for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, ph, 0.14), wingMat);
    post.position.set(sx * ww * 0.34, wy - ph / 2, wz + 0.04);
    chassis.add(post);
  }
  const tailMat = ps1Material({ color: [0.75, 0.05, 0.05], fogMul: 0.5 });
  if (S.tail === 'round') {
    const lampG = new THREE.CircleGeometry(0.09, 8).rotateY(Math.PI);
    for (const x of S.tailX) for (const sx of [-1, 1]) {
      const l = new THREE.Mesh(lampG, tailMat);
      l.position.set(sx * x, S.tailY, S.rearZ - 0.06 - 0.05 * x);
      chassis.add(l);
    }
  } else {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.06, 0.05), tailMat);
    bar.position.set(0, S.tailY, S.rearZ - 0.01);
    chassis.add(bar);
    for (const sx of [-1, 1]) {
      const blk = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.15, 0.05), tailMat);
      blk.position.set(sx * S.tailX[0], S.tailY, S.rearZ - 0.02);
      chassis.add(blk);
    }
  }
  const headMat = ps1Material({ color: [1.0, 0.95, 0.75], fogMul: 0.5 });
  const [hw, hh, hx] = S.head;
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(hw, hh, 0.05), headMat);
    hl.position.set(sx * hx, S.headY, S.frontZ - 0.02);
    chassis.add(hl);
  }
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), ps1Material({ map: T.plate, color: [0.95, 0.95, 0.95] }));
  plate.position.set(0, 0.46, S.rearZ - 0.035);
  plate.rotation.y = Math.PI;
  chassis.add(plate);
  const glows = [];
  for (const sx of [-1, 1]) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: new THREE.Color(1, 0.12, 0.08), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    sp.position.set(sx * S.tailX[S.tailX.length - 1], S.tailY, S.rearZ - 0.12);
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
  const [sw, sl] = [S.shadow[0] * 1.2, S.shadow[1] * 1.12];
  const shadowMat = ps1Material({ map: shadowTex(shapeId, S, sw, sl), color: [0, 0, 0], transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(sw, sl).rotateX(-Math.PI / 2), shadowMat);
  shadow.position.y = 0.03;
  group.add(shadow);
  let spin = 0;
  return {
    group, chassis, tails: glows, rear: Math.abs(S.wz[1]), wx: S.wx,
    update(dt, car, flash, fi = 0) {
      if (flash) for (const m of flashMats) m.uniforms.uFlash.value.setRGB(flash[fi], flash[fi + 1], flash[fi + 2]);
      spin += (car.v * dt) / 0.33;
      for (const w of wheels) w.rotation.x = spin;
      for (const p of pivots) p.rotation.y = -car.steer * 0.42;
      const b = car.brake > 0.2 ? 1 : 0;
      tailMat.uniforms.uTint.value.setRGB(b ? 1.3 : 0.75, b ? 0.12 : 0.05, b ? 0.1 : 0.05);
      for (const g of glows) g.scale.setScalar(b ? 1.5 : 0.8);
    },
    shadowMat,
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
  const TR_LIFE = 0.42, TR_MAX = 360;
  const tPos = new Float32Array(TR_MAX * 6), tCol = new Float32Array(TR_MAX * 6);
  const tg = new THREE.BufferGeometry();
  const tpa = new THREE.BufferAttribute(tPos, 3).setUsage(THREE.DynamicDrawUsage);
  const tca = new THREE.BufferAttribute(tCol, 3).setUsage(THREE.DynamicDrawUsage);
  tg.setAttribute('position', tpa);
  tg.setAttribute('color', tca);
  tg.setDrawRange(0, 0);
  const trailMesh = new THREE.LineSegments(tg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  trailMesh.frustumCulled = false;
  trailMesh.renderOrder = 2;
  scene.add(trailMesh);
  const trails = new Map();
  return {
    puff(x, y, z, vx, vz) {
      const p = smoke[si]; si = (si + 1) % smoke.length;
      p.life = 0; p.vx = vx; p.vz = vz;
      p.sp.position.set(x, y + 0.3, z);
      p.sp.visible = true;
    },
    skid(key, x, y, z, rx, rz) {
      const l = last.get(key);
      if (l && (l[0] - x) ** 2 + (l[2] - z) ** 2 < 0.01) return;
      last.set(key, [x, y, z]);
      if (!l || (l[0] - x) ** 2 + (l[2] - z) ** 2 > 9) return;
      const w = 0.14, b = qi * 12;
      pos.set([l[0] - rx * w, l[1], l[2] - rz * w, l[0] + rx * w, l[1], l[2] + rz * w, x + rx * w, y, z + rz * w, x - rx * w, y, z - rz * w], b);
      qi = (qi + 1) % MAXQ;
      pa.needsUpdate = true;
    },
    endSkid(key) { last.delete(key); },
    trail(key, x, y, z, on) {
      let a = trails.get(key);
      if (!a) { a = { pts: [], on: false }; trails.set(key, a); }
      const l = a.pts[a.pts.length - 1];
      if (on && (!a.on || !l || (l.x - x) ** 2 + (l.z - z) ** 2 > 0.25)) a.pts.push({ x, y, z, age: 0, link: a.on && !!l });
      a.on = on;
    },
    clear() {
      pos.fill(0); pa.needsUpdate = true; last.clear();
      trails.clear(); tg.setDrawRange(0, 0);
      for (const p of smoke) { p.life = 1; p.sp.visible = false; }
    },
    update(dt) {
      let n = 0;
      for (const { pts } of trails.values()) {
        for (const p of pts) p.age += dt;
        while (pts.length && pts[0].age > TR_LIFE) pts.shift();
        for (let k = 1; k < pts.length && n < TR_MAX; k++) {
          const p0 = pts[k - 1], p1 = pts[k];
          if (!p1.link || (p1.x - p0.x) ** 2 + (p1.z - p0.z) ** 2 > 64) continue;
          const f0 = 1 - p0.age / TR_LIFE, f1 = 1 - p1.age / TR_LIFE;
          tPos.set([p0.x, p0.y, p0.z, p1.x, p1.y, p1.z], n * 6);
          tCol.set([f0, f0 * 0.08, f0 * 0.05, f1, f1 * 0.08, f1 * 0.05], n * 6);
          n++;
        }
      }
      tg.setDrawRange(0, n * 2);
      tpa.needsUpdate = true; tca.needsUpdate = true;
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
