import * as THREE from './assets/vendor/three.module.min.js';
import { ROOM, TUNING } from './config.mjs';
import { glowTexture, sprite } from './gfx.mjs';

const SPARK_COUNT = 26;
const SPARK_SPAN = 2.2;

function createSparks() {
  const seeds = Array.from({ length: SPARK_COUNT }, (_, i) => ({
    angle: (i / SPARK_COUNT) * Math.PI * 6.2,
    radius: 0.34 + (i % 5) * 0.11,
    speed: 0.5 + (i % 4) * 0.22,
    rise: 0.32 + (i % 3) * 0.15,
    offset: (i * 0.37) % SPARK_SPAN,
  }));
  const positions = new Float32Array(SPARK_COUNT * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    map: glowTexture(),
    color: 0xffdd99,
    size: 0.2,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return { points, seeds, positions, geometry, material };
}

function moveSparks(sparks, t, energy) {
  const { seeds, positions } = sparks;
  for (let i = 0; i < SPARK_COUNT; i++) {
    const seed = seeds[i];
    const swing = seed.angle + t * seed.speed;
    const radius = seed.radius * (0.85 + 0.15 * Math.sin(t * 2 + i));
    positions[i * 3] = Math.cos(swing) * radius;
    positions[i * 3 + 1] = ((seed.offset + t * seed.rise) % SPARK_SPAN) - SPARK_SPAN / 2;
    positions[i * 3 + 2] = Math.sin(swing) * radius;
  }
  sparks.geometry.attributes.position.needsUpdate = true;
  sparks.material.opacity = 0.35 + 0.5 * energy;
}

export function createSoul(scene) {
  const group = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.3, 1),
    new THREE.MeshBasicMaterial({ color: 0xfff2cc, fog: false }),
  );
  const tail = new THREE.Mesh(
    new THREE.ConeGeometry(0.27, 0.95, 6, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffc766, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, fog: false }),
  );
  tail.position.y = -0.62;
  tail.rotation.x = Math.PI;
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.045, 4, 12),
    new THREE.MeshBasicMaterial({ color: 0xffdb8a, fog: false }),
  );
  halo.rotation.x = Math.PI / 2.4;
  const aura = sprite({ color: 0xffc35c, opacity: 0.8 }, 2.8);
  const light = new THREE.PointLight(0xffc46b, TUNING.soulLight, 22, 1.6);
  light.position.y = 0.3;
  const sparks = createSparks();
  group.add(core, tail, halo, aura, light, sparks.points);
  scene.add(group);

  function place(x, z) {
    group.position.set(x, ROOM.hoverY, z);
  }

  function setVisible(visible) {
    group.visible = visible;
    if (!visible) light.intensity = 0;
  }

  function update(dt, t, { y, energy = 1, grabbed = false, scale = 1 }) {
    if (!group.visible) return;
    const jitter = grabbed ? 0.05 : 0;
    group.position.y = y + Math.sin(t * 2.7) * 0.07 + Math.sin(t * 41) * jitter;
    group.rotation.z = grabbed ? Math.sin(t * 37) * 0.06 : 0;
    group.scale.setScalar(scale);
    core.scale.setScalar(1 + 0.07 * Math.sin(t * 5.2) + (grabbed ? 0.1 * Math.sin(t * 31) : 0));
    halo.rotation.z += dt * 1.5;
    halo.rotation.y = Math.sin(t * 0.8) * 0.35;
    tail.rotation.y = t * 0.9;
    const glow = (0.45 + 0.55 * energy) * (0.9 + 0.1 * Math.sin(t * 6.4));
    aura.material.opacity = Math.min(1, 0.85 * glow);
    light.intensity = TUNING.soulLight * glow * scale;
    moveSparks(sparks, t, energy);
  }

  return { position: group.position, place, setVisible, update };
}

export function createFallenMarker(scene, x, z, index) {
  const group = new THREE.Group();
  const orb = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.24, 0),
    new THREE.MeshBasicMaterial({ color: 0xa9c8ff, fog: false }),
  );
  const aura = sprite({ color: 0x5f8fe6, opacity: 0.55 }, 1.8);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.055, 4, 10),
    new THREE.MeshStandardMaterial({ color: 0x263352, roughness: 1, flatShading: true }),
  );
  ring.rotation.x = Math.PI / 2;
  group.add(orb, aura, ring);
  group.position.set(x, 0.75, z);
  scene.add(group);
  return { group, orb, aura, phase: index * 1.9 };
}

export function updateFallenMarker(marker, t) {
  const { group, orb, aura, phase } = marker;
  group.position.y = 0.75 + Math.sin(t * 1.9 + phase) * 0.09;
  group.rotation.y = t * 0.8 + phase;
  orb.scale.setScalar(1 + 0.1 * Math.sin(t * 4 + phase));
  aura.material.opacity = 0.45 + 0.18 * Math.sin(t * 3.2 + phase);
}
