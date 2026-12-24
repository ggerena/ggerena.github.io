import * as THREE from './assets/vendor/three.module.min.js';
import { ROOM } from './config.mjs';
import { mesh } from './gfx.mjs';

const MATS = {
  stone: new THREE.MeshStandardMaterial({ color: 0x2b3550, roughness: 0.95, flatShading: true }),
  robe: new THREE.MeshStandardMaterial({ color: 0x5a2836, roughness: 0.9, flatShading: true }),
  leg: new THREE.MeshStandardMaterial({ color: 0x232a3d, roughness: 0.95, flatShading: true }),
  pillow: new THREE.MeshStandardMaterial({ color: 0x1a2032, roughness: 1, flatShading: true }),
  skin: new THREE.MeshStandardMaterial({ color: 0xb9b2a0, roughness: 0.85, flatShading: true }),
};

const LIMB = new THREE.BoxGeometry(0.16, 0.16, 0.62);

export function buildCadaver(scene) {
  const group = new THREE.Group();
  group.position.set(ROOM.spawn.x, 0, ROOM.spawn.z + 0.2);
  const parts = [
    mesh(new THREE.BoxGeometry(1.34, 0.34, 2.7), MATS.stone, 0, 0.17, 0),
    mesh(new THREE.BoxGeometry(0.58, 0.24, 0.8), MATS.robe, 0, 0.46, -0.08),
    mesh(new THREE.BoxGeometry(0.5, 0.2, 0.34), MATS.robe, 0, 0.44, 0.46),
    mesh(new THREE.BoxGeometry(0.46, 0.12, 0.42), MATS.pillow, 0, 0.4, -0.66),
    mesh(new THREE.IcosahedronGeometry(0.19, 0), MATS.skin, 0, 0.47, -0.66),
    mesh(new THREE.BoxGeometry(0.19, 0.18, 0.62), MATS.leg, -0.14, 0.43, 0.94),
    mesh(new THREE.BoxGeometry(0.19, 0.18, 0.62), MATS.leg, 0.14, 0.43, 0.94),
    mesh(LIMB, MATS.robe, -0.37, 0.43, -0.05),
    mesh(LIMB, MATS.robe, 0.37, 0.43, -0.05),
  ];
  group.add(...parts);
  scene.add(group);
}
