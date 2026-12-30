// Fixed circuit described by distance (metres). Positive curvature bends to the right.

export const RAMP_M = 40;

// [length, curvature]
export const SEGMENTS = [
  [150, 0], [160, 0.9], [120, 0], [170, -1], [140, 0], [140, 0.7], [180, -0.9],
  [150, 0], [190, 1], [120, 0], [150, -0.8], [170, 0.9], [150, 0], [160, -1],
];

export const TRACK_LENGTH = SEGMENTS.reduce((sum, [length]) => sum + length, 0);

export function ease(v) {
  const t = Math.max(0, Math.min(1, v));
  return t * t * (3 - 2 * t);
}

export const COAST = [
  [170, 0, 0], [190, 0.8, 3], [170, 0, 3], [200, -0.9, -5], [150, 0.5, -3], [180, 0, 5], [210, 1, 2],
  [160, -0.6, -6], [190, 0, -2], [200, -1, 4], [170, 0.7, 4], [180, 0, -5], [190, 0.9, -3], [180, -0.7, 3],
];

// [length, curvature, rise in metres, scenery]
export const APEX = [
  [240, 0, 0, 'city'], [180, 0.85, 2, 'city'], [140, 0, 2, 'city'],
  [220, -0.9, -4, 'tunnel'], [80, 0, 0, 'tunnel'], [180, 1, 0, 'tunnel'],
  [160, 0, 3, 'viaduct'], [200, -1, 3, 'viaduct'], [110, 0, 0, 'viaduct'], [170, 0.75, -2, 'viaduct'],
  [120, 0, 3, 'cliff'], [210, 0.95, 3, 'cliff'], [90, 0, -2, 'cliff'], [140, -0.85, -4, 'cliff'],
  [240, 0.9, -2, 'tunnel'],
  [150, 0, 0, 'city'], [150, -0.75, -2, 'city'], [120, 0, 0, 'city'],
];

// Superspeedway: long banked left-handers, a seaside stretch and packed grandstands.
export const OVAL = [
  [240, 0, 0, 'stands'], [260, -0.85, 0, 'bank'], [110, 0, 0, 'shore'], [190, 0.7, 2, 'shore'], [100, 0, 0, 'shore'],
  [210, -0.9, -2, 'stands'], [110, 0, 0, 'stands'], [280, -0.8, 0, 'bank'], [130, 0, 0, 'stands'],
];

export const ANTIGRAV = [
  [240, 0, 0, 'launch'], [170, 0.95, 5, 'skyway'], [90, 0, -4, 'skyway'], [180, -1, 4, 'skyway'], [100, 0, -5, 'towers'], [170, 0.85, 0, 'towers'],
  [200, -0.9, -3, 'tunnel'], [90, 0, 4, 'skyway'], [190, 1, -5, 'skyway'], [160, -0.8, 4, 'towers'], [120, 0, 0, 'launch'],
];

export const STREET = [
  [240, 0, 0, 'strip'], [170, -0.9, 0, 'strip'], [120, 0, 1.5, 'strip'], [190, 0.95, 0, 'harbor'], [130, 0, -1.5, 'harbor'],
  [180, -0.8, 0, 'harbor'], [150, 0, 2, 'flyover'], [170, 0.85, 0, 'flyover'], [140, 0, -2, 'flyover'], [180, -0.95, 0, 'strip'],
];

export const TOUGE = [
  [320, 0, 0, 'lookout'], [180, 0.8, -2, 'cliff'], [220, 0, 2, 'cliff'], [180, -0.85, -2, 'lookout'], [200, 0, 2, 'lookout'], [180, 0.9, -2, 'forest'],
  [150, 0, 2, 'forest'], [180, -0.9, -2, 'forest'], [130, 0, 2, 'lookout'], [180, 0.95, -2, 'cliff'], [180, 0, 2, 'lookout'],
];

// Mountain circuit: long corners joined by straights where the racing line crosses the road.
export const SUMMIT = [
  [240, 0, 0, 'pits'], [100, 0, 0, 'pits'], [280, 0.7, 3, 'forest'], [160, 0, 2, 'ridge'], [300, -0.85, -3, 'ridge'],
  [180, 0, -2, 'forest'], [260, -0.65, 2, 'forest'], [170, 0, 1, 'ridge'], [300, 0.9, -3, 'pits'], [140, 0, 0, 'pits'],
];

export const MEADOW = [
  [240, 0, 0, 'field'], [180, -0.8, 1.5, 'field'], [120, 0, 0, 'lake'], [200, 0.9, 1.5, 'lake'], [140, 0, -2, 'lake'],
  [180, 0.75, 0, 'forest'], [160, -0.95, 1, 'forest'], [130, 0, -2, 'forest'], [170, 0.8, 0, 'field'], [150, -0.7, 0, 'field'],
];

export const NEON = [
  [240, 0, 0, 'downtown'], [170, 0.9, 0, 'downtown'], [130, 0, 1.5, 'downtown'], [190, -0.95, 0, 'downtown'],
  [220, 0, 1, 'bridge'], [180, 0.7, 0, 'bridge'], [140, 0, -2.5, 'downtown'], [180, -0.85, 0, 'downtown'], [160, 0.95, 0, 'downtown'],
];

export const GOLDEN = [
  [240, 0, 0, 'valley'], [200, 0.8, 1.5, 'valley'], [150, 0, 0, 'coast'], [220, -0.9, 0, 'coast'], [160, 0.7, -2, 'coast'],
  [140, 0, 0, 'pines'], [190, -0.8, 1.5, 'pines'], [170, 0.95, -1, 'pines'], [150, 0, 0, 'valley'],
];

export const NIGHT = [
  [70, 0], [120, 0.8], [50, 0], [130, -0.95], [60, 0], [110, 0.9], [60, 0], [120, -0.8],
];

export const TURBO = [
  [120, 0, 0, 'city'], [130, 0.15, 0, 'city'], [70, 0, 0, 'city'],
  [60, 0, 0, 'tunnel'], [130, -0.15, 0, 'tunnel'], [40, 0, 0, 'tunnel'],
  [70, 0, 0, 'coast'], [150, 0.15, 0, 'coast'], [80, 0, 0, 'coast'], [150, -0.15, 0, 'coast'], [80, 0, 0, 'coast'],
];

function locate(segments, lap, distance) {
  let d = ((distance % lap) + lap) % lap;
  let base = 0;
  for (const [length, curve, rise = 0, scene = ''] of segments) {
    if (d < length) return { d, length, curve, rise, base, scene };
    d -= length;
    base += rise;
  }
  return { d: 0, length: 1, curve: 0, rise: 0, base: 0, scene: '' };
}

export function createTrack(segments) {
  const lap = segments.reduce((sum, [length]) => sum + length, 0);
  return {
    lap,
    curveAt(distance) {
      const at = locate(segments, lap, distance);
      return at.curve * ease(Math.min(at.d, at.length - at.d) / RAMP_M);
    },
    heightAt(distance) {
      const at = locate(segments, lap, distance);
      return at.base + at.rise * ease(at.d / at.length);
    },
    sceneAt: (distance) => locate(segments, lap, distance).scene,
  };
}

export const STRAIGHT_ROAD = createTrack([[1000, 0]]);
export const NIGHT_ROAD = createTrack(NIGHT);
export const TURBO_ROAD = createTrack(TURBO);
export const CIRCUIT = createTrack(SEGMENTS);
export const COAST_ROAD = createTrack(COAST);
export const APEX_ROAD = createTrack(APEX);
export const OVAL_ROAD = createTrack(OVAL);
export const ANTIGRAV_ROAD = createTrack(ANTIGRAV);
export const STREET_ROAD = createTrack(STREET);
export const TOUGE_ROAD = createTrack(TOUGE);
export const SUMMIT_ROAD = createTrack(SUMMIT);
export const MEADOW_ROAD = createTrack(MEADOW);
export const NEON_ROAD = createTrack(NEON);
export const GOLDEN_ROAD = createTrack(GOLDEN);
export const curvatureAt = CIRCUIT.curveAt;
