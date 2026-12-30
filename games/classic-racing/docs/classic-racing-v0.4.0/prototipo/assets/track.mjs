// Fixed circuit described by distance (metres). Positive curvature bends to the right.

export const RAMP_M = 40;

// [length, curvature]
export const SEGMENTS = [
  [150, 0], [160, 0.9], [120, 0], [170, -1], [140, 0], [140, 0.7], [180, -0.9],
  [150, 0], [190, 1], [120, 0], [150, -0.8], [170, 0.9], [150, 0], [160, -1],
];

export const TRACK_LENGTH = SEGMENTS.reduce((sum, [length]) => sum + length, 0);

function ease(v) {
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

export const CIRCUIT = createTrack(SEGMENTS);
export const COAST_ROAD = createTrack(COAST);
export const APEX_ROAD = createTrack(APEX);
export const curvatureAt = CIRCUIT.curveAt;
