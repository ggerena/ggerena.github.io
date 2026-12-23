// Continuous road simulation (no DOM). It only reports facts: the engine owns lives, score and record.
import { curvatureAt } from './track.mjs';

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
};

export const LANE_X = [-2 / 3, 0, 2 / 3];

export function createRoad() {
  return {
    active: false,
    time: 0,
    distance: 0,
    scrollBase: 0,
    heading: 0,
    speed: ROAD.START_KMH,
    playerX: 0,
    steer: 0,
    invulnerable: 0,
    rowIn: ROAD.FIRST_ROW_S,
    offroad: false,
    skid: false,
    touched: true,
    objects: [],
  };
}

function coin(x, z) {
  return { kind: 'coin', x, z, prevZ: z, done: false };
}

export function activateRoad(road, lanePosition, scroll) {
  Object.assign(road, createRoad(), {
    active: true,
    scrollBase: scroll,
    playerX: ((lanePosition - 1) * 2) / 3,
    objects: [-0.5, -0.17, 0.17, 0.5].map((x, i) => coin(x, 7 + i * 4)),
  });
}

export function cruiseSpeed(road) {
  const t = Math.min(1, road.time / ROAD.CRUISE_S);
  return ROAD.START_KMH + (ROAD.CRUISE_KMH - ROAD.START_KMH) * t;
}

export function closingSpeed(passed) {
  return 35 + 20 * Math.max(0, Math.min(1, (passed - 8) / 16));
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
    const floor = cruise - closingSpeed(passed) - 10;
    road.speed = approach(road.speed, floor, ROAD.GRASS_BRAKE * h);
  } else {
    road.speed = approach(road.speed, cruise, ROAD.RECOVER * h);
  }
}

function setFlag(road, facts, type, on) {
  if (road[type] === on) return;
  road[type] = on;
  facts.push({ type, on });
}

function movePlayer(road, h, facts) {
  const curve = curvatureAt(road.distance);
  const pace = road.speed / ROAD.CRUISE_KMH;
  const x = road.playerX + (road.steer * ROAD.LATERAL - curve * ROAD.PUSH * pace * pace) * h;
  road.playerX = Math.max(-ROAD.X_LIMIT, Math.min(ROAD.X_LIMIT, x));
  road.heading += (curve * road.speed * h) / 3.6;
  setFlag(road, facts, 'offroad', Math.abs(road.playerX) > ROAD.GRASS_X);
  setFlag(road, facts, 'skid', Math.abs(road.steer) > 0.8 && Math.abs(curve) > 0.6 && pace > 0.8);
}

function nearestLane(x) {
  return Math.max(0, Math.min(2, Math.round(x * 1.5) + 1));
}

function car(lane, color) {
  return { kind: 'car', x: LANE_X[lane], z: ROAD.SPAWN_Z, prevZ: ROAD.SPAWN_Z, color, done: false };
}

function spawnRow(road, passed, rng) {
  const first = road.touched ? Math.floor(rng() * 3) : nearestLane(road.playerX);
  const free = [0, 1, 2].filter((lane) => lane !== first);
  road.objects.push(car(first, Math.floor(rng() * 3)));
  if (passed >= 18 && rng() < 0.3) {
    road.objects.push(car(free.splice(Math.floor(rng() * free.length), 1)[0], Math.floor(rng() * 3)));
  }
  if (rng() < 0.6) road.objects.push(coin(LANE_X[free[Math.floor(rng() * free.length)]], ROAD.SPAWN_Z));
  road.touched = false;
}

function touches(road, item, width) {
  return item.prevZ > -ROAD.CAR_LENGTH && item.z < ROAD.CAR_LENGTH && Math.abs(item.x - road.playerX) < width;
}

function resolveCoin(road, item, facts) {
  if (item.done || !touches(road, item, ROAD.COIN_HIT)) return;
  item.done = true;
  item.z = -99;
  facts.push({ type: 'coin' });
}

function resolveCar(road, item, facts) {
  if (item.done) return;
  if (road.invulnerable <= 0 && touches(road, item, ROAD.CAR_HIT)) {
    facts.push({ type: 'hit', cause: 'car' });
  } else if (item.z <= -ROAD.CAR_LENGTH) {
    item.done = true;
    if (!road.offroad) facts.push({ type: 'passed', count: 1 });
  }
}

function moveTraffic(road, h, passed, facts) {
  const closing = (road.speed - cruiseSpeed(road) + closingSpeed(passed)) / 3.6;
  for (const item of road.objects) {
    item.prevZ = item.z;
    item.z -= closing * h;
    if (item.kind === 'car') resolveCar(road, item, facts);
    else resolveCoin(road, item, facts);
  }
  road.objects = road.objects.filter((item) => item.z > -6 && item.z < 80);
}

function stepOnce(road, h, input, passed, rng, facts) {
  road.time += h;
  road.invulnerable = Math.max(0, road.invulnerable - h);
  updateSteer(road, h, input);
  updateSpeed(road, h, passed);
  road.distance += (road.speed / 3.6) * h;
  movePlayer(road, h, facts);
  if (road.invulnerable <= 0 && Math.abs(road.playerX) >= ROAD.SIGN_X) {
    facts.push({ type: 'hit', cause: 'sign' });
    return;
  }
  road.rowIn -= h;
  if (road.rowIn <= 0) {
    spawnRow(road, passed, rng);
    road.rowIn += ROAD.ROW_S;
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
  road.speed = Math.max(0, road.speed - ROAD.CRASH_BRAKE * dt);
  road.distance += (road.speed / 3.6) * dt;
  road.skid = false;
}

export function respawnRoad(road) {
  Object.assign(road, {
    playerX: 0,
    steer: 0,
    speed: ROAD.RESPAWN_KMH,
    invulnerable: ROAD.INVULN_S,
    rowIn: ROAD.QUIET_S,
    offroad: false,
    skid: false,
    touched: true,
    objects: [],
  });
}
