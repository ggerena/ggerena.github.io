// Pure transition rules and timing for Classic Racing.
// No DOM access: shared by engine.mjs (Node tests) and the renderers.

export const SCREEN_W = 440;
export const SCREEN_H = 320;
export const HORIZON_Y = 74;

export const TRANSITION = {
  ANNOUNCE_MS: 1800,
  WIPE_MS: 700,
  BURST_MS: 250,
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
