export const GAME_ID = 'youre-already-dead';

export const ROOM = {
  halfWidth: 6.4,
  back: 15,
  front: -32,
  height: 6.2,
  spawn: { x: 0, z: 5.4 },
  hoverY: 1.05,
  portal: { x: 0, y: 2.25, z: -31.4, radius: 1.95, trigger: -29.8 },
};

export const PATH = [
  { x: 0, z: 5.4 },
  { x: -2.4, z: 1.6 },
  { x: -2.45, z: -1.0 },
  { x: 2.45, z: -6.4 },
  { x: -2.45, z: -11.8 },
  { x: 2.45, z: -17.2 },
  { x: -2.45, z: -23.2 },
  { x: 0, z: -27.4 },
  { x: 0, z: -29.8 },
];

export const HANDS = [
  { x: -4.95, z: -1.0, r: 2.2 },
  { x: 4.95, z: -6.4, r: 2.2 },
  { x: -4.95, z: -11.8, r: 2.2 },
  { x: 4.95, z: -17.2, r: 2.2 },
  { x: -4.95, z: -23.2, r: 2.2 },
];

export const COLUMN_Z = [9.2, 3.2, -1.8, -6.8, -11.8, -16.8, -21.8, -26.8];

export const TUNING = {
  introSeconds: 1.8,
  ascendSeconds: 1.8,
  moveSpeed: 1.45,
  grabbedSpeed: 0.65,
  energyMax: 100,
  drainPerSec: 24,
  regenPerSec: 16,
  waypointRadius: 1.8,
  offPathLimit: 2.8,
  pulseInterval: 2.3,
  pulseSpeed: 16,
  soulLight: 38,
  bounds: { x: 5.2, zMin: -31.0, zMax: 7.2 },
};
