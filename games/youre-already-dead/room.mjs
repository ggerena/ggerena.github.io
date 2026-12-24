import * as THREE from './assets/vendor/three.module.min.js';
import { ROOM, COLUMN_Z, PATH } from './config.mjs';
import { mesh } from './gfx.mjs';
import { buildCadaver } from './cadaver.mjs';
import { buildPortal } from './portal.mjs';

const WIDTH = ROOM.halfWidth * 2;
const LENGTH = ROOM.back - ROOM.front;
const MID_Z = (ROOM.back + ROOM.front) / 2;

const MATERIALS = {
  floor: new THREE.MeshStandardMaterial({ color: 0x1b2334, roughness: 0.95, flatShading: true }),
  flag: new THREE.MeshStandardMaterial({ color: 0x2a3550, roughness: 0.9, flatShading: true }),
  wall: new THREE.MeshStandardMaterial({ color: 0x2b3650, roughness: 0.95, flatShading: true }),
  trim: new THREE.MeshStandardMaterial({ color: 0x3c4a6c, roughness: 0.9, flatShading: true }),
  column: new THREE.MeshStandardMaterial({ color: 0x394766, roughness: 0.9, flatShading: true }),
  dark: new THREE.MeshStandardMaterial({ color: 0x0d111b, roughness: 1, flatShading: true }),
  ember: new THREE.MeshBasicMaterial({ color: 0x7fb2ff, fog: false }),
};

const SCONCES = [
  { x: -ROOM.halfWidth + 0.25, z: -4.5, lit: true },
  { x: ROOM.halfWidth - 0.25, z: -14.5, lit: true },
  { x: -ROOM.halfWidth + 0.25, z: -24.5, lit: false },
];

function addFloor(scene) {
  scene.add(mesh(new THREE.BoxGeometry(WIDTH + 1, 0.4, LENGTH + 1), MATERIALS.floor, 0, -0.2, MID_Z));
  addPathFlags(scene);
  addRubble(scene);
}

function addPathFlags(scene) {
  const points = [...PATH, { x: ROOM.portal.x, z: ROOM.portal.z + 0.9 }];
  const slab = new THREE.BoxGeometry(1.35, 0.07, 1.05);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const steps = Math.max(1, Math.round(Math.hypot(dx, dz) / 1.7));
    const angle = Math.atan2(dx, dz);
    for (let s = 0; s < steps; s++) {
      const f = (s + 0.5) / steps;
      const stone = mesh(slab, MATERIALS.flag, a.x + dx * f, 0.035, a.z + dz * f);
      stone.rotation.y = angle;
      stone.scale.set(0.82 + 0.2 * ((s + i) % 3), 1, 0.86);
      scene.add(stone);
    }
  }
}

function addRubble(scene) {
  const geo = new THREE.BoxGeometry(0.9, 0.09, 0.7);
  for (let i = 0; i < 12; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (3.4 + ((i * 7) % 5) * 0.45);
    const z = 3 - i * 2.3;
    const rock = mesh(geo, MATERIALS.dark, x, 0.03, z);
    rock.rotation.y = (i * 1.7) % 3.1;
    rock.scale.set(0.6 + (i % 3) * 0.25, 1, 0.6 + ((i + 1) % 3) * 0.3);
    scene.add(rock);
  }
}

function addWalls(scene) {
  const sideWall = new THREE.BoxGeometry(0.8, ROOM.height, LENGTH + 0.8);
  const endWall = new THREE.BoxGeometry(WIDTH + 1.6, ROOM.height, 0.8);
  const trim = new THREE.BoxGeometry(0.35, 0.7, LENGTH);
  for (const side of [-1, 1]) {
    const x = side * (ROOM.halfWidth + 0.4);
    scene.add(mesh(sideWall, MATERIALS.wall, x, ROOM.height / 2, MID_Z));
    scene.add(mesh(trim, MATERIALS.trim, side * (ROOM.halfWidth - 0.17), 0.35, MID_Z));
  }
  scene.add(mesh(endWall, MATERIALS.wall, 0, ROOM.height / 2, ROOM.back + 0.4));
  scene.add(mesh(endWall, MATERIALS.wall, 0, ROOM.height / 2, ROOM.front - 0.4));
  scene.add(mesh(new THREE.BoxGeometry(WIDTH + 1.6, 0.4, LENGTH + 0.8), MATERIALS.dark, 0, ROOM.height + 0.2, MID_Z));
  const beam = new THREE.BoxGeometry(WIDTH, 0.35, 0.45);
  for (const z of COLUMN_Z) scene.add(mesh(beam, MATERIALS.dark, 0, ROOM.height - 0.18, z));
}

function addColumns(scene) {
  const shaft = new THREE.CylinderGeometry(0.42, 0.52, ROOM.height - 0.7, 7);
  const block = new THREE.BoxGeometry(1.3, 0.35, 1.3);
  const x = ROOM.halfWidth - 0.95;
  for (const z of COLUMN_Z) {
    for (const side of [-1, 1]) {
      const column = new THREE.Group();
      column.add(
        mesh(shaft, MATERIALS.column, 0, ROOM.height / 2, 0),
        mesh(block, MATERIALS.trim, 0, 0.175, 0),
        mesh(block, MATERIALS.trim, 0, ROOM.height - 0.175, 0),
      );
      column.position.set(side * x, 0, z);
      scene.add(column);
    }
  }
}

function addSconces(scene) {
  const coldLights = [];
  const bracket = new THREE.BoxGeometry(0.22, 0.16, 0.55);
  const ember = new THREE.OctahedronGeometry(0.17, 0);
  SCONCES.forEach((item, index) => {
    const y = 2.7;
    scene.add(mesh(bracket, MATERIALS.dark, item.x, y - 0.22, item.z));
    const flame = mesh(ember, MATERIALS.ember, item.x + Math.sign(item.x) * -0.12, y, item.z);
    scene.add(flame);
    if (!item.lit) return;
    const light = new THREE.PointLight(0x5f8fe6, 24, 16, 1.8);
    light.position.set(item.x * 0.82, y, item.z);
    scene.add(light);
    coldLights.push({ light, base: 24, phase: index * 2.1 });
  });
  return coldLights;
}

function pulseLights(coldLights, t) {
  for (const item of coldLights) {
    item.light.intensity = item.base * (0.88 + 0.12 * Math.sin(t * 6 + item.phase));
  }
}

export function buildRoom(scene) {
  addFloor(scene);
  addWalls(scene);
  addColumns(scene);
  const coldLights = addSconces(scene);
  buildCadaver(scene);
  const portal = buildPortal(scene);

  function update(t, boost = 1) {
    portal.update(t, boost);
    pulseLights(coldLights, t);
  }

  return { update };
}
