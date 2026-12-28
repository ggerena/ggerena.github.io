// Rival cars: how they appear, weave inside their lane and change lanes far ahead.
const RIVAL = { sway: 0.25, swayRate: 1.3, merge: 0.5, hold: 0.55, between: [0.3, 0.7] };

export function approach(value, target, step) {
  return value < target ? Math.min(target, value + step) : Math.max(target, value - step);
}

export function car(cfg, lane, color) {
  return { kind: 'car', x: cfg.LANE_X[lane], home: cfg.LANE_X[lane], z: cfg.SPAWN_Z, prevZ: cfg.SPAWN_Z, color, done: false };
}

// A merging rival appears one lane away and finishes the change well before the player reaches it.
export function startMerge(road, rival, lane, free) {
  const { MERGE_EVERY, LANE_X } = road.cfg;
  if (!MERGE_EVERY || road.rows % MERGE_EVERY) return;
  const from = [lane - 1, lane + 1].filter((side) => free.includes(side));
  if (from.length) rival.x = LANE_X[from[road.rows % from.length]];
}

function rivalTarget(road, item) {
  const { SWAY, LANE_X } = road.cfg;
  const side = road.playerX - item.home;
  const share = Math.abs(side) / (LANE_X[1] - LANE_X[0]);
  if (share > RIVAL.between[0] && share < RIVAL.between[1]) return item.home + Math.sign(side) * SWAY;
  return item.home + Math.sin(road.time * RIVAL.swayRate + item.home * 5) * SWAY;
}

// Rivals weave inside their lane and close half-open gaps, but keep their line once they are near.
export function steerRival(road, item, closing, h) {
  if (item.home === undefined || road.calming || item.z < closing * RIVAL.hold) return;
  const merging = Math.abs(item.x - item.home) > road.cfg.SWAY + 0.01;
  item.x = approach(item.x, rivalTarget(road, item), (merging ? RIVAL.merge : RIVAL.sway) * h);
}
