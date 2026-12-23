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

export function curvatureAt(distance) {
  let d = ((distance % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH;
  for (const [length, curve] of SEGMENTS) {
    if (d < length) return curve * ease(Math.min(d, length - d) / RAMP_M);
    d -= length;
  }
  return 0;
}
