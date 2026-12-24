import * as THREE from './assets/vendor/three.module.min.js';
import { ROOM } from './config.mjs';
import { mesh, sprite } from './gfx.mjs';

const CENTER = ROOM.portal;

function noFog(color, extra = {}) {
  return new THREE.MeshBasicMaterial({ color, fog: false, ...extra });
}

export function buildPortal(scene) {
  const group = new THREE.Group();
  group.position.set(CENTER.x, 0, CENTER.z);
  const stone = new THREE.MeshStandardMaterial({ color: 0x45557a, roughness: 0.85, flatShading: true });
  const pillar = new THREE.BoxGeometry(0.75, 4.6, 1.0);
  const disc = mesh(new THREE.CircleGeometry(1.9, 12), noFog(0xfff1c8), 0, CENTER.y, 0.55);
  const ring = mesh(new THREE.TorusGeometry(1.65, 0.1, 4, 12), noFog(0xffcf73), 0, CENTER.y, 0.62);
  const halo = mesh(new THREE.CircleGeometry(2.9, 12), noFog(0xffc56b, { transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }), 0, CENTER.y, 0.5);
  const glow = sprite({ color: 0xffb84f, opacity: 0.85 }, 9, 0, CENTER.y, 0.7);
  const light = new THREE.PointLight(0xffd287, 60, 28, 1.6);
  light.position.set(0, CENTER.y + 0.3, 2.4);
  group.add(
    mesh(pillar, stone, -2.25, 2.3, 0),
    mesh(pillar, stone, 2.25, 2.3, 0),
    mesh(new THREE.BoxGeometry(5.5, 0.8, 1.1), stone, 0, 4.95, 0),
    disc,
    halo,
    ring,
    glow,
    light,
  );
  scene.add(group);

  function update(t, boost = 1) {
    const flicker = 0.9 + 0.1 * Math.sin(t * 7.3) + 0.04 * Math.sin(t * 17.1);
    glow.material.opacity = Math.min(1, 0.72 * flicker * boost);
    const scale = (8.5 + Math.sin(t * 2.1) * 0.5) * (0.85 + 0.25 * boost);
    glow.scale.set(scale, scale, 1);
    halo.material.opacity = Math.min(1, 0.22 * boost);
    halo.scale.setScalar(1 + 0.08 * Math.sin(t * 3.1));
    ring.rotation.z = t * 0.55;
    disc.scale.setScalar(1 + 0.04 * Math.sin(t * 5.2));
    light.intensity = 60 * flicker * boost;
  }

  return { update };
}
