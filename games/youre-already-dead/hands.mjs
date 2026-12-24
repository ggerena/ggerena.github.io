import * as THREE from './assets/vendor/three.module.min.js';
import { HANDS } from './config.mjs';
import { mesh, ease, approach } from './gfx.mjs';

const WAKE_MARGIN = 0.9;

const FINGERS = [
  { x: -0.22, len: 0.82, splay: 0.16 },
  { x: -0.075, len: 1.0, splay: 0.05 },
  { x: 0.075, len: 0.95, splay: -0.05 },
  { x: 0.22, len: 0.78, splay: -0.16 },
];

const SLOTS = [
  { a: 0.3, r: 0.95 },
  { a: 1.55, r: 1.05 },
  { a: 2.85, r: 0.95 },
  { a: 4.15, r: 1.05 },
  { a: 5.4, r: 1.0 },
];

const HAND_MAT = new THREE.MeshStandardMaterial({
  color: 0x0d0d18,
  roughness: 0.92,
  metalness: 0.05,
  flatShading: true,
  emissive: 0x120a1e,
});

const PALM = new THREE.BoxGeometry(0.64, 0.2, 0.72);
const FINGER = new THREE.BoxGeometry(0.13, 0.14, 1);
const WRIST = new THREE.BoxGeometry(0.34, 0.9, 0.34);

function buildHand() {
  const hand = new THREE.Group();
  hand.add(mesh(PALM, HAND_MAT, 0, 0.16, 0), mesh(WRIST, HAND_MAT, 0, -0.3, 0.08));
  for (const finger of FINGERS) {
    const part = mesh(FINGER, HAND_MAT, finger.x, 0.2, -0.36 - finger.len / 2);
    part.scale.z = finger.len;
    part.rotation.set(0.22, finger.splay, 0);
    hand.add(part);
  }
  const thumb = mesh(FINGER, HAND_MAT, 0.41, 0.16, -0.1);
  thumb.scale.set(1.15, 1.15, 0.62);
  thumb.rotation.set(0.1, 0.95, 0.3);
  hand.add(thumb);
  return hand;
}

function buildZone(scene, def, index) {
  const root = new THREE.Group();
  root.position.set(def.x, 0, def.z);
  const poolMat = new THREE.MeshBasicMaterial({ color: 0x02030a, transparent: true, opacity: 0, depthWrite: false });
  const pool = new THREE.Mesh(new THREE.CircleGeometry(def.r * 0.95, 9), poolMat);
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.022;
  root.add(pool);
  const hands = SLOTS.map((slot, i) => {
    const angle = slot.a + index * 0.7;
    const ox = Math.cos(angle) * slot.r;
    const oz = Math.sin(angle) * slot.r;
    const item = buildHand();
    item.position.set(ox, -1.7, oz);
    root.add(item);
    return { mesh: item, ox, oz, delay: i * 0.06, phase: index * 1.3 + i * 0.85 };
  });
  scene.add(root);
  return { def, poolMat, hands, wake: 0 };
}

function poseHands(zone, soul, dist, t) {
  const { def, hands, wake } = zone;
  const reach = soul ? Math.max(0, 1 - dist / (def.r + 0.5)) : 0;
  for (const hand of hands) {
    const local = THREE.MathUtils.clamp((wake - hand.delay) / (1 - hand.delay), 0, 1);
    const out = ease(local);
    const pulse = Math.sin(t * 3.1 + hand.phase);
    const wx = def.x + hand.ox;
    const wz = def.z + hand.oz;
    if (soul) {
      hand.mesh.rotation.y = Math.atan2(-(soul.x - wx), -(soul.z - wz)) + Math.sin(t * 1.7 + hand.phase) * 0.12;
    }
    hand.mesh.position.y = -1.7 + out * (2.15 + 0.12 * pulse);
    hand.mesh.rotation.x = 0.1 + out * (0.45 * reach + 0.08 * pulse);
    hand.mesh.rotation.z = Math.sin(t * 2.2 + hand.phase) * 0.14 * out;
    hand.mesh.scale.setScalar(1 + 0.1 * out * reach);
  }
}

export function createHands(scene) {
  const zones = HANDS.map((def, index) => buildZone(scene, def, index));

  function reset() {
    for (const zone of zones) {
      zone.wake = 0;
      zone.poolMat.opacity = 0;
      for (const hand of zone.hands) hand.mesh.position.y = -1.7;
    }
  }

  function nearestIndex(x, z) {
    let best = -1;
    let bestDist = Infinity;
    zones.forEach((zone, index) => {
      const dist = (zone.def.x - x) ** 2 + (zone.def.z - z) ** 2;
      if (dist < bestDist) {
        bestDist = dist;
        best = index;
      }
    });
    return best;
  }

  function update(dt, t, soul, danger = false) {
    const near = soul ? nearestIndex(soul.x, soul.z) : -1;
    let grabbed = false;
    for (let i = 0; i < zones.length; i++) {
      const zone = zones[i];
      const dist = soul ? Math.hypot(soul.x - zone.def.x, soul.z - zone.def.z) : Infinity;
      const awake = Boolean(soul) && (dist < zone.def.r + WAKE_MARGIN || (danger && i === near));
      zone.wake = approach(zone.wake, awake ? 1 : 0, dt * (awake ? 2.6 : 1.6));
      if (soul && dist < zone.def.r && zone.wake > 0.55) grabbed = true;
      zone.poolMat.opacity = zone.wake * (0.5 + 0.06 * Math.sin(t * 2.2 + i));
      poseHands(zone, soul, dist, t);
    }
    return grabbed;
  }

  return { reset, update };
}
