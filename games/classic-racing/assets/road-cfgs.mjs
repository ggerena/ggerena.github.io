import {
  CIRCUIT, COAST_ROAD, APEX_ROAD, OVAL_ROAD, ANTIGRAV_ROAD, MEADOW_ROAD, NEON_ROAD, STREET_ROAD, GOLDEN_ROAD,
  STRAIGHT_ROAD, NIGHT_ROAD, TURBO_ROAD, SUMMIT, SUMMIT_ROAD,
} from './track.mjs';
import { createLine } from './road-line.mjs';
import { CIRCUIT_HIT, GRIP_HIT, SHIP_HIT, STOCK_HIT, TOURING_HIT, TUNER_HIT } from './road-hits.mjs';

const LEFT = -2 / 3;

export function coin(x, z) {
  return { kind: 'coin', x, z, prevZ: z, done: false };
}

export function pad(x, z) {
  return { kind: 'pad', x, z, prevZ: z, done: false };
}

// BITE_S: seconds for the brakes to bite; GRIP_S: delay of the tyres; EYE_S: delay of the camera; LIFT: share of speed left before a corner.
export const ROAD = {
  MAX_STEP: 1 / 60,
  STEER_IN_S: 0.14,
  STEER_OUT_S: 0.11,
  LATERAL: 1.7,
  X_LIMIT: 1.2,
  GRASS_X: 0.95,
  SIGN_X: 1.1,
  PUSH: 0.8,
  START_KMH: 100,
  CRUISE_KMH: 180,
  CRUISE_S: 12,
  RECOVER: 60,
  GRASS_BRAKE: 90,
  BITE_S: 0,
  GRIP_S: 0,
  EYE_S: 0,
  SKID_CURVE: 0.6,
  LIFT: 0,
  LIFT_M: 28,
  CRASH_BRAKE: 450,
  RESPAWN_KMH: 60,
  INVULN_S: 1.5,
  QUIET_S: 2.5,
  ROW_S: 2.45,
  FIRST_ROW_S: 1.4,
  SPAWN_Z: 38,
  CAR_LENGTH: 1.5,
  CAR_HIT: 0.32,
  SWAY: 0.07,
  MERGE_EVERY: 3,
  COIN_HIT: 0.25,
  HALF_PX: 220,
  LANE_X: [LEFT, 0, 2 / 3],
  COLORS: 3,
  CLOSING: { base: 35, extra: 20, span: 16 },
  COIN_CHANCE: 0.6,
  COIN_BEHIND: 0,
  TRUCK_EVERY: 0,
  HAZARD_FIRST: 0,
  PAD_S: 0,
  GROUND: 1,
  track: CIRCUIT,
  twoCarChance: (passed) => (passed >= 10 ? 0.3 : 0),
  opening: () => [-0.5, -0.17, 0.17, 0.5].map((x, i) => coin(x, 7 + i * 4)),
};

const DIRECT = { STEER_IN_S: 0.05, STEER_OUT_S: 0.04, COIN_CHANCE: 0, opening: () => [] };

const TOPDOWN_CFG = {
  ...ROAD,
  ...DIRECT,
  GROUND: 0.22,
  LATERAL: 1.6,
  PUSH: 0,
  X_LIMIT: 0.84,
  CAR_HIT: 0.34,
  START_KMH: 90,
  CRUISE_KMH: 110,
  RESPAWN_KMH: 90,
  ROW_S: 1.7,
  FIRST_ROW_S: 0.8,
  SPAWN_Z: 13,
  CLOSING: { base: 16, extra: 3, span: 6 },
  track: STRAIGHT_ROAD,
  twoCarChance: () => 0,
};

export const CRT_CFG = {
  ...TOPDOWN_CFG, STEER_IN_S: 0.016, STEER_OUT_S: 0.016, LATERAL: 1.5, TRUCK_EVERY: 4, MERGE_EVERY: 0, HAZARD: 'oil', HAZARD_FIRST: 5, HAZARD_S: 3.4,
};

export const NIGHT_CFG = {
  ...ROAD,
  ...DIRECT,
  STEER_IN_S: 0.08,
  STEER_OUT_S: 0.033,
  LATERAL: 1.65,
  START_KMH: 90,
  CRUISE_KMH: 130,
  RESPAWN_KMH: 80,
  FIRST_ROW_S: 3,
  ROW_S: 3,
  MERGE_EVERY: 0,
  track: NIGHT_ROAD,
  twoCarChance: () => 0,
};

export const MONACO_CFG = {
  ...TOPDOWN_CFG, STEER_IN_S: 0.033, STEER_OUT_S: 0.016, LATERAL: 1.65, HAZARD: 'bridge', HAZARD_FIRST: 2, HAZARD_S: 3, ROW_S: 1.65,
};

// MAZE: streets and corners instead of lanes (rally-maze.mjs).
export const RALLY_CFG = { ...TOPDOWN_CFG, MAZE: true, MERGE_EVERY: 0 };

export const TURBO_CFG = {
  ...ROAD,
  ...DIRECT,
  STEER_IN_S: 0.05,
  STEER_OUT_S: 0.033,
  LATERAL: 1.85,
  PUSH: 0.12,
  START_KMH: 120,
  CRUISE_KMH: 190,
  ROW_S: 1.6,
  FIRST_ROW_S: 1,
  CLOSING: { base: 42, extra: 10, span: 8 },
  track: TURBO_ROAD,
  twoCarChance: (passed) => (passed >= 3 ? 0.4 : 0),
};

// CHARGES: nitro bottles available in the level; each one is picked up on the road and fires at once.
export const COAST_CFG = {
  ...ROAD,
  HALF_PX: 272,
  LANE_X: [-0.75, -0.25, 0.25, 0.75],
  LATERAL: 1.375,
  PUSH: 0.62,
  GRASS_X: 0.97,
  SIGN_X: 1.12,
  CAR_HIT: 0.26,
  SWAY: 0.05,
  COIN_HIT: 0.2,
  START_KMH: 180,
  CRUISE_KMH: 240,
  CRUISE_S: 10,
  RESPAWN_KMH: 90,
  RECOVER: 80,
  CRASH_BRAKE: 600,
  ROW_S: 1.8,
  FIRST_ROW_S: 1.2,
  SPAWN_Z: 60,
  COLORS: 5,
  CLOSING: { base: 58, extra: 14, span: 24 },
  COIN_CHANCE: 0.45,
  PAD_S: 5.5,
  PAD_Z: 170,
  PAD_HIT: 0.22,
  CHARGES: 3,
  BOOST_S: 1.2,
  BOOST_KMH: 45,
  BOOST_ACCEL: 180,
  track: COAST_ROAD,
  twoCarChance: (passed) => (passed >= 12 ? 0.5 : 0.3),
  opening: () => [-0.25, 0.25].map((x) => pad(x, 75)),
};

export const APEX_CFG = {
  ...COAST_CFG,
  START_KMH: 240,
  CRUISE_KMH: 300,
  CRUISE_S: 12,
  CAR_HIT: 0.23,
  GRIP_S: 0.045,
  BITE_S: 0.25,
  EYE_S: 0.12,
  RESPAWN_KMH: 120,
  RECOVER: 95,
  CRASH_BRAKE: 300,
  ROW_S: 1.7,
  FIRST_ROW_S: 6.5,
  SPAWN_Z: 72,
  COLORS: 6,
  CLOSING: { base: 72, extra: 12, span: 32 },
  COIN_CHANCE: 0.35,
  PAD_S: 0,
  CHARGES: 0,
  track: APEX_ROAD,
  twoCarChance: (passed) => (passed >= 16 ? 0.6 : 0.45),
  opening: () => [],
  HIT: CIRCUIT_HIT,
  DRIFT: { curve: 0.55, hold: 0.18, keep: 0.28, ease: 0.28, kmh: 0, lateral: 0.9, push: 0.2, tick: 0.4, max: 6, show: 0.9 },
};

// DRAFT: sitting behind a rival for `hold` seconds, between `near` and `far` metres, pays with a burst of speed.
export const OVAL_CFG = {
  ...APEX_CFG,
  START_KMH: 270,
  CRUISE_KMH: 320,
  CRUISE_S: 8,
  CAR_HIT: COAST_CFG.CAR_HIT,
  ROW_S: 1.6,
  FIRST_ROW_S: 2,
  SPAWN_Z: 76,
  CLOSING: { base: 73, extra: 7, span: 20 },
  LATERAL: 1.65,
  BOOST_KMH: 32,
  HIT: STOCK_HIT,
  DRIFT: null,
  track: OVAL_ROAD,
  twoCarChance: (passed) => (passed ? 0.5 : 0),
  DRAFT: { near: 14, far: 30, width: 0.17, hold: 0.24, boost: 0.8 },
};

export const ANTIGRAV_CFG = {
  ...APEX_CFG,
  START_KMH: 300,
  CRUISE_KMH: 360,
  CRUISE_S: 6,
  CAR_HIT: COAST_CFG.CAR_HIT,
  GRIP_S: 0,
  BITE_S: 0,
  ROW_S: 1.65,
  FIRST_ROW_S: 2,
  SPAWN_Z: 78,
  COLORS: 4,
  CLOSING: { base: 73, extra: 8, span: 20 },
  PAD_S: 3,
  LATERAL: 1.65,
  BOOST_KMH: 45,
  BOOST_S: 1.2,
  HAZARD: 'bridge',
  HAZARD_FIRST: 4,
  HAZARD_S: 4.5,
  HAZARD_Z: 170,
  HAZARD_WARN_S: 2.9,
  HIT: SHIP_HIT,
  DRIFT: null,
  opening: () => [-0.25, 0.25].map((x) => pad(x, 90)),
  track: ANTIGRAV_ROAD,
  twoCarChance: () => 0.4,
};

export const MEADOW_CFG = {
  ...APEX_CFG,
  START_KMH: 260,
  CRUISE_KMH: 310,
  CAR_HIT: COAST_CFG.CAR_HIT,
  ROW_S: 1.6,
  FIRST_ROW_S: 2.6,
  SPAWN_Z: 78,
  COLORS: 4,
  GRIP_S: 0.05,
  BITE_S: 0.35,
  LIFT: 0.05,
  CLOSING: { base: 76, extra: 8, span: 24 },
  HIT: TOURING_HIT,
  DRIFT: null,
  track: MEADOW_ROAD,
  twoCarChance: () => 0.55,
};

export const NEON_CFG = {
  ...MEADOW_CFG,
  START_KMH: 280,
  CRUISE_KMH: 320,
  ROW_S: 1.55,
  SPAWN_Z: 84,
  CLOSING: { base: 82, extra: 8, span: 24 },
  GRIP_S: 0.09,
  BITE_S: 0.7,
  LIFT: 0.06,
  EYE_S: 0.15,
  SKID_CURVE: 0.4,
  GRASS_BRAKE: 60,
  RECOVER: 70,
  CRASH_BRAKE: 750,
  HIT: null,
  BOOST_KMH: 30,
  track: NEON_ROAD,
  twoCarChance: (passed) => (passed ? 0.55 : 0),
  NITRO: { near: 0.42, full: 2, boost: 0.9, show: 0.8, bonus: 'riskBonus' },
};

// NITRO: passing a rival closer than `near` fills one of `full` cells; the last one fires the nitro.
export const STREET_CFG = {
  ...NEON_CFG,
  START_KMH: 285,
  CRUISE_KMH: 325,
  ROW_S: 1.45,
  SPAWN_Z: 88,
  CLOSING: { base: 85, extra: 8, span: 20 },
  GRIP_S: 0.03,
  BITE_S: 0.25,
  LIFT: 0.05,
  EYE_S: 0.12,
  SKID_CURVE: 0.6,
  GRASS_BRAKE: 90,
  RECOVER: 95,
  CRASH_BRAKE: 300,
  HIT: TUNER_HIT,
  BOOST_KMH: 55,
  track: STREET_ROAD,
  twoCarChance: () => 0.62,
  NITRO: { near: 0.42, full: 3, boost: 1.6, show: 0.8, bonus: 'nitroBonus' },
};

// LINE: a corner pays when the car keeps within `width` of the racing line for `hold` seconds, `apex` of them near the apex, and is still on it at the exit.
export const SUMMIT_CFG = {
  ...STREET_CFG,
  ROW_S: 1.4,
  twoCarChance: () => 0.65,
  START_KMH: 290,
  CRUISE_KMH: 330,
  LATERAL: 1.65,
  PUSH: 0.38,
  GRIP_S: 0,
  BITE_S: 0.14,
  LIFT: 0.09,
  EYE_S: 0.1,
  SKID_CURVE: 0.8,
  GRASS_BRAKE: 130,
  RECOVER: 130,
  COIN_CHANCE: 0,
  HIT: GRIP_HIT,
  BOOST_KMH: 24,
  BOOST_ACCEL: 110,
  NITRO: null,
  track: SUMMIT_ROAD,
  LINE: { path: createLine(SUMMIT), width: 0.2, hold: 0.85, apex: 0.2, apexFrom: 0.35, apexTo: 0.65, pay: 0.8, slip: 0.35, wait: 0.9, reach: 24, near: 0.32, boost: 1.4 },
};

export const GOLDEN_CFG = {
  ...NEON_CFG,
  START_KMH: 290,
  CRUISE_KMH: 330,
  ROW_S: 1.45,
  SPAWN_Z: 90,
  CLOSING: { base: 88, extra: 8, span: 24 },
  NITRO: null,
  track: GOLDEN_ROAD,
  twoCarChance: () => 0.6,
};

export const ROAD_CFGS = {
  crt: CRT_CFG,
  night: NIGHT_CFG,
  monaco: MONACO_CFG,
  rally: RALLY_CFG,
  turbo: TURBO_CFG,
  'eight-bit': ROAD,
  'sixteen-bit': COAST_CFG,
  'thirty-two-bit': APEX_CFG,
  oval: OVAL_CFG,
  antigrav: ANTIGRAV_CFG,
  'sixty-four-bit': MEADOW_CFG,
  'one-twenty-eight-bit': NEON_CFG,
  street: STREET_CFG,
  summit: SUMMIT_CFG,
  'modern-hd': GOLDEN_CFG,
};
