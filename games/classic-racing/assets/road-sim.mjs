// Continuous road simulation (no DOM). It only reports facts: the engine owns lives, score and record.
import { CIRCUIT, COAST_ROAD, APEX_ROAD } from './track.mjs';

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
  CRASH_BRAKE: 450,
  RESPAWN_KMH: 60,
  INVULN_S: 1.5,
  QUIET_S: 2.5,
  ROW_S: 2.5,
  FIRST_ROW_S: 2,
  SPAWN_Z: 38,
  CAR_LENGTH: 1.5,
  CAR_HIT: 0.32,
  COIN_HIT: 0.25,
  HALF_PX: 220,
  LANE_X: [-2 / 3, 0, 2 / 3],
  COLORS: 3,
  CLOSING: { base: 35, extra: 20, from: 8, span: 16 },
  COIN_CHANCE: 0.6,
  PAD_S: 0,
  track: CIRCUIT,
  twoCarChance: (passed) => (passed >= 18 ? 0.3 : 0),
  opening: () => [-0.5, -0.17, 0.17, 0.5].map((x, i) => coin(x, 7 + i * 4)),
};

export const COAST_CFG = {
  ...ROAD,
  HALF_PX: 272,
  LANE_X: [-0.75, -0.25, 0.25, 0.75],
  LATERAL: 1.375,
  PUSH: 0.62,
  GRASS_X: 0.97,
  SIGN_X: 1.12,
  CAR_HIT: 0.26,
  COIN_HIT: 0.2,
  START_KMH: 180,
  CRUISE_KMH: 240,
  CRUISE_S: 10,
  RESPAWN_KMH: 90,
  RECOVER: 80,
  CRASH_BRAKE: 600,
  ROW_S: 2.1,
  FIRST_ROW_S: 1.2,
  SPAWN_Z: 60,
  COLORS: 5,
  CLOSING: { base: 58, extra: 14, from: 24, span: 24 },
  COIN_CHANCE: 0.45,
  PAD_S: 5.5,
  PAD_Z: 170,
  PAD_HIT: 0.22,
  BOOST_S: 1.5,
  BOOST_KMH: 55,
  BOOST_ACCEL: 180,
  track: COAST_ROAD,
  twoCarChance: (passed) => (passed >= 36 ? 0.5 : 0.3),
  opening: () => [-0.25, 0.25].map((x) => pad(x, 75)),
};

export const APEX_CFG = {
  ...COAST_CFG,
  START_KMH: 240,
  CRUISE_KMH: 300,
  CRUISE_S: 12,
  RESPAWN_KMH: 120,
  RECOVER: 95,
  CRASH_BRAKE: 750,
  ROW_S: 1.7,
  FIRST_ROW_S: 6.5,
  SPAWN_Z: 72,
  COLORS: 6,
  CLOSING: { base: 72, extra: 12, from: 48, span: 32 },
  COIN_CHANCE: 0.35,
  PAD_S: 7,
  track: APEX_ROAD,
  twoCarChance: (passed) => (passed >= 64 ? 0.6 : 0.45),
  opening: () => [-0.25, 0.25].map((x) => pad(x, 90)),
  DRIFT: { curve: 0.5, hold: 0.12, keep: 0.28, ease: 0.22, kmh: 12, lateral: 0.9, push: 0.2, tick: 0.4, max: 6, show: 0.9 },
};

export const LANE_X = ROAD.LANE_X;

// drift: side being held (-1, 0, 1); slide: eased angle for the renderer; driftPaid: points of this drift; driftShow: seconds left on screen.
const NO_DRIFT = { drift: 0, slide: 0, driftHold: 0, driftTime: 0, driftPaid: 0, driftShow: 0 };

export function createRoad(cfg = ROAD) {
  return {
    cfg,
    calm: 0,
    calming: false,
    boost: 0,
    padIn: cfg.PAD_S,
    active: false,
    time: 0,
    distance: 0,
    scrollBase: 0,
    heading: 0,
    speed: cfg.START_KMH,
    playerX: 0,
    steer: 0,
    invulnerable: 0,
    drifts: 0,
    respawned: false,
    rowIn: cfg.FIRST_ROW_S,
    offroad: false,
    skid: false,
    ...NO_DRIFT,
    touched: true,
    objects: [],
  };
}

function coin(x, z) {
  return { kind: 'coin', x, z, prevZ: z, done: false };
}

function pad(x, z) {
  return { kind: 'pad', x, z, prevZ: z, done: false };
}

export function changeRoad(road, cfg) {
  Object.assign(road, createRoad(cfg), {
    active: true,
    scrollBase: road.scrollBase + road.distance / 0.2,
    heading: road.heading,
    speed: road.speed,
    steer: road.steer,
    playerX: (road.playerX * road.cfg.HALF_PX) / cfg.HALF_PX,
    touched: true,
    objects: cfg.opening(),
  });
}

export function calmRoad(road) {
  road.calming = true;
  road.boost = 0;
  road.invulnerable = 0;
  road.objects = road.objects.filter((item) => item.kind === 'car');
}

export function curveNow(road, distance = road.distance) {
  return road.cfg.track.curveAt(distance) * (1 - road.calm);
}

export function activateRoad(road, lanePosition, scroll) {
  Object.assign(road, createRoad(), {
    active: true,
    scrollBase: scroll,
    playerX: ((lanePosition - 1) * 2) / 3,
    objects: ROAD.opening(),
  });
}

export function cruiseSpeed(road) {
  const { START_KMH, CRUISE_KMH, CRUISE_S } = road.cfg;
  return START_KMH + (CRUISE_KMH - START_KMH) * Math.min(1, road.time / CRUISE_S);
}

export function closingSpeed(passed, { base, extra, from, span } = ROAD.CLOSING) {
  return base + extra * Math.max(0, Math.min(1, (passed - from) / span));
}

function approach(value, target, step) {
  return value < target ? Math.min(target, value + step) : Math.max(target, value - step);
}

function updateSteer(road, h, input) {
  if (!input) {
    road.steer = approach(road.steer, 0, h / ROAD.STEER_OUT_S);
    return;
  }
  road.touched = true;
  const boost = road.steer * input < 0 ? 2 : 1;
  road.steer = approach(road.steer, input, (boost * h) / ROAD.STEER_IN_S);
}

function updateSpeed(road, h, passed) {
  const cruise = cruiseSpeed(road);
  if (road.offroad) {
    const floor = cruise - closingSpeed(passed, road.cfg.CLOSING) - 10;
    road.boost = 0;
    road.speed = approach(road.speed, floor, ROAD.GRASS_BRAKE * h);
  } else if (road.boost > 0) {
    road.boost = Math.max(0, road.boost - h);
    road.speed = approach(road.speed, cruise + road.cfg.BOOST_KMH, road.cfg.BOOST_ACCEL * h);
  } else {
    const extra = road.drift ? road.cfg.DRIFT.kmh : 0;
    road.speed = approach(road.speed, cruise + extra, road.cfg.RECOVER * h);
  }
}

function setFlag(road, facts, type, on) {
  if (road[type] === on) return;
  road[type] = on;
  facts.push({ type, on });
}

function startsDrift(road, curve, h) {
  const { DRIFT } = road.cfg;
  const pressing = Math.abs(curve) > DRIFT.curve && road.steer * Math.sign(curve) > 0.9;
  road.driftHold = pressing ? road.driftHold + h : 0;
  return road.driftHold >= DRIFT.hold;
}

function keepsDrift(road, curve) {
  return !road.offroad && !road.calming && curve * road.drift > road.cfg.DRIFT.keep && road.steer * road.drift > -0.5;
}

// Holding into a fast curve starts the slide; it lasts until the curve ends or the player steers out.
function updateDrift(road, h, facts) {
  const { DRIFT } = road.cfg;
  if (!DRIFT) return;
  const curve = curveNow(road);
  if (road.drift && !keepsDrift(road, curve)) Object.assign(road, { drift: 0, driftHold: 0 });
  else if (!road.drift && !road.calming && !road.offroad && startsDrift(road, curve, h)) {
    Object.assign(road, { drift: Math.sign(curve), driftTime: 0, driftPaid: 0 });
  }
  road.driftShow = Math.max(0, road.driftShow - h);
  road.slide = approach(road.slide, road.drift, h / DRIFT.ease);
  if (!road.drift) return;
  road.driftTime += h;
  if (road.driftPaid >= DRIFT.max || road.driftTime < (road.driftPaid + 1) * DRIFT.tick) return;
  road.driftPaid++;
  if (road.driftPaid === 1) road.drifts++;
  road.driftShow = DRIFT.show;
  facts.push({ type: 'drift', chain: road.driftPaid });
}

function gripOf(road) {
  const { cfg } = road;
  return road.drift ? [cfg.DRIFT.lateral, cfg.DRIFT.push] : [cfg.LATERAL, cfg.PUSH];
}

function movePlayer(road, h, facts) {
  const { cfg } = road;
  const curve = curveNow(road);
  const pace = Math.min(1.08, road.speed / cfg.CRUISE_KMH);
  const [lateral, push] = gripOf(road);
  const x = road.playerX + (road.steer * lateral - curve * push * pace * pace) * h;
  const side = Math.sign(curve);
  const gentle = road.distance >= 220 && road.distance <= 420 && side
    && x * side > 0.88 && road.playerX * side <= 0.88;
  const limit = road.calming ? Math.max(0.9, Math.abs(road.playerX) - h) : cfg.X_LIMIT;
  road.playerX = Math.max(-limit, Math.min(limit, gentle ? side * 0.88 : x));
  road.heading += (curve * road.speed * h) / 3.6;
  setFlag(road, facts, 'offroad', Math.abs(road.playerX) > cfg.GRASS_X);
  setFlag(road, facts, 'skid', road.drift !== 0 || Math.abs(road.steer) > 0.8 && Math.abs(curve) > 0.6 && pace > 0.8);
}

function nearestLane(lanes, x) {
  const gaps = lanes.map((lane) => Math.abs(lane - x));
  return gaps.indexOf(Math.min(...gaps));
}

function car(cfg, lane, color) {
  return { kind: 'car', x: cfg.LANE_X[lane], z: cfg.SPAWN_Z, prevZ: cfg.SPAWN_Z, color, done: false };
}

function spawnRow(road, passed, rng) {
  const { cfg } = road;
  const pick = (n) => Math.floor(rng() * n);
  const first = road.touched ? pick(cfg.LANE_X.length) : nearestLane(cfg.LANE_X, road.playerX);
  const free = cfg.LANE_X.map((_, lane) => lane).filter((lane) => lane !== first);
  road.objects.push(car(cfg, first, pick(cfg.COLORS)));
  const chance = cfg.twoCarChance(passed);
  if (chance > 0 && rng() < chance) {
    road.objects.push(car(cfg, free.splice(pick(free.length), 1)[0], pick(cfg.COLORS)));
  }
  if (rng() < cfg.COIN_CHANCE) road.objects.push(coin(cfg.LANE_X[free[pick(free.length)]], cfg.SPAWN_Z));
  road.touched = false;
}

function spawnPad(road, passed, rng) {
  const { cfg } = road;
  const eta = cfg.PAD_Z / (road.speed / 3.6);
  const travel = (closingSpeed(passed, cfg.CLOSING) / 3.6) * eta;
  const clear = cfg.LANE_X.filter((x) => !road.objects.some((item) => item.kind === 'car' && item.x === x
    && item.z - travel > -4 && item.z - travel < 26));
  if (clear.length) road.objects.push(pad(clear[Math.floor(rng() * clear.length)], cfg.PAD_Z));
}

function touches(road, item, width) {
  return item.prevZ > -ROAD.CAR_LENGTH && item.z < ROAD.CAR_LENGTH && Math.abs(item.x - road.playerX) < width;
}

function resolveCoin(road, item, facts) {
  if (item.done || !touches(road, item, road.cfg.COIN_HIT)) return;
  item.done = true;
  item.z = -99;
  facts.push({ type: 'coin' });
}

function resolvePad(road, item, facts) {
  if (item.done || !touches(road, item, road.cfg.PAD_HIT)) return;
  item.done = true;
  road.boost = road.cfg.BOOST_S;
  facts.push({ type: 'boost' });
}

function resolveCar(road, item, facts) {
  if (item.done || road.calming) return;
  if (road.invulnerable <= 0 && touches(road, item, road.cfg.CAR_HIT)) {
    facts.push({ type: 'hit', cause: 'car' });
  } else if (item.z <= -ROAD.CAR_LENGTH) {
    item.done = true;
    if (!road.offroad) facts.push({ type: 'passed', count: 1 });
  }
}

const RESOLVE = { car: resolveCar, coin: resolveCoin, pad: resolvePad };

function pace(road, item, closing) {
  if (item.kind === 'pad') return road.speed / 3.6;
  return road.calming && item.z > 0 ? -30 : closing;
}

function moveTraffic(road, h, passed, facts) {
  const closing = (road.speed - cruiseSpeed(road) + closingSpeed(passed, road.cfg.CLOSING)) / 3.6;
  for (const item of road.objects) {
    item.prevZ = item.z;
    item.z -= pace(road, item, closing) * h;
    RESOLVE[item.kind](road, item, facts);
  }
  road.objects = road.objects.filter((item) => item.z > -6 && item.z < 180);
}

function spawnTraffic(road, h, passed, rng) {
  const { cfg } = road;
  road.rowIn -= h;
  if (road.rowIn <= 0) {
    spawnRow(road, passed, rng);
    road.rowIn += cfg.ROW_S;
  }
  if (!cfg.PAD_S) return;
  road.padIn -= h;
  if (road.padIn > 0) return;
  spawnPad(road, passed, rng);
  road.padIn += cfg.PAD_S;
}

function stepOnce(road, h, input, passed, rng, facts) {
  road.time += h;
  road.invulnerable = Math.max(0, road.invulnerable - h);
  updateSteer(road, h, input);
  updateSpeed(road, h, passed);
  road.distance += (road.speed / 3.6) * h;
  updateDrift(road, h, facts);
  movePlayer(road, h, facts);
  if (road.calming) {
    road.calm = Math.min(1, road.calm + h / 0.5);
  } else if (road.invulnerable <= 0 && Math.abs(road.playerX) >= road.cfg.SIGN_X) {
    facts.push({ type: 'hit', cause: 'sign' });
    return;
  } else {
    spawnTraffic(road, h, passed, rng);
  }
  moveTraffic(road, h, passed, facts);
}

export function stepRoad(road, dt, input, passed, rng) {
  const facts = [];
  const steps = Math.max(1, Math.ceil(dt / ROAD.MAX_STEP - 1e-6));
  let count = passed;
  for (let i = 0; i < steps; i++) {
    const seen = facts.length;
    stepOnce(road, dt / steps, input, count, rng, facts);
    const fresh = facts.slice(seen);
    count += fresh.filter((f) => f.type === 'passed').length;
    if (fresh.some((f) => f.type === 'hit')) break;
  }
  return facts;
}

export function brakeRoad(road, dt) {
  road.speed = Math.max(0, road.speed - road.cfg.CRASH_BRAKE * dt);
  road.distance += (road.speed / 3.6) * dt;
  Object.assign(road, NO_DRIFT, { skid: false });
}

export function respawnRoad(road) {
  Object.assign(road, {
    playerX: 0,
    steer: 0,
    speed: road.cfg.RESPAWN_KMH,
    invulnerable: ROAD.INVULN_S,
    respawned: true,
    rowIn: ROAD.QUIET_S,
    padIn: road.cfg.PAD_S,
    boost: 0,
    offroad: false,
    skid: false,
    ...NO_DRIFT,
    touched: true,
    objects: [],
  });
}
