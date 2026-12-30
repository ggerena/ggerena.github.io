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

function locate(segments, lap, distance) {
  let d = ((distance % lap) + lap) % lap;
  let base = 0;
  for (const [length, curve, rise = 0] of segments) {
    if (d < length) return { d, length, curve, rise, base };
    d -= length;
    base += rise;
  }
  return { d: 0, length: 1, curve: 0, rise: 0, base: 0 };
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
  };
}

export const CIRCUIT = createTrack(SEGMENTS);
export const COAST_ROAD = createTrack(COAST);
export const curvatureAt = CIRCUIT.curveAt;
