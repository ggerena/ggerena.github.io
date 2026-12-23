// Pure transition rules and timing for Classic Racing.
// No DOM access: shared by engine.mjs (Node tests) and the renderers.

export const EVOLVE_AT = 8;
export const EVOLVE_16_AT = 24;
export const EVOLVE_32_AT = 48;
export const META_PASSES = 80;

export const SCREEN_W = 440;
export const SCREEN_H = 320;
export const HORIZON_Y = 74;
export const ARC_END_Y = 270;
export const WIPE_END_Y = SCREEN_H;

export const TRANSITION = {
  ANNOUNCE_MS: 1800,
  WIPE_MS: 900,
  REDUCED_ANNOUNCE_MS: 600,
  REDUCED_WIPE_MS: 400,
  GRACE_MS: 250,
  REDUCED_GRACE_MS: 150,
};

export function transitionTimings(reducedMotion = false) {
  return {
    announce: (reducedMotion ? TRANSITION.REDUCED_ANNOUNCE_MS : TRANSITION.ANNOUNCE_MS) / 1000,
    wipe: (reducedMotion ? TRANSITION.REDUCED_WIPE_MS : TRANSITION.WIPE_MS) / 1000,
    grace: (reducedMotion ? TRANSITION.REDUCED_GRACE_MS : TRANSITION.GRACE_MS) / 1000,
  };
}

export function isTransitioning(state) {
  return state.transitionPhase === 'announce' || state.transitionPhase === 'wipe';
}

export function isTransitionSafe(state) {
  return isTransitioning(state) || state.transitionPhase === 'done';
}

export function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

// The evolution arch travels from the horizon to the player's row.
export function arcY(progress) {
  return HORIZON_Y + clamp01(progress) * (ARC_END_Y - HORIZON_Y);
}

// The color sweep starts at the horizon and reaches the bottom of the screen.
export function wipeY(progress) {
  return HORIZON_Y + clamp01(progress) * (WIPE_END_Y - HORIZON_Y);
}

// Width of the visible road at any screen row (same geometry as rowMetrics).
export function roadHalfAtY(y) {
  const p = (y - HORIZON_Y) / (294 - HORIZON_Y);
  return 48 + p * 124;
}
