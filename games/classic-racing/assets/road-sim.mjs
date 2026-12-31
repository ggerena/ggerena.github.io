// Continuous road simulation (no DOM). It only reports facts: the engine owns lives, score and record.
import { ROAD, pad } from './road-cfgs.mjs';
import { approach, car, startMerge, steerRival } from './road-rivals.mjs';
import { NO_HURT, dentedCruise, healRoad, hitCar, hitWall, kicked, shoveRival } from './road-hits.mjs';
import { NO_LINE, followLine } from './road-line.mjs';
import { GUTTER, NO_GUTTER, feelGutter, settleGutter } from './road-gutter.mjs';
import { NO_BODY, PUFF_S, brakeForce, cornerPace, gripped, settleBody } from './road-body.mjs';
import { createMaze, respawnMaze, stepMaze } from './rally-maze.mjs';
import { BRIDGE, NO_HAZARD, closedLane, driveHazard, resolveBridge, resolveOil, slipping } from './road-hazards.mjs';

export * from './road-cfgs.mjs';

// drift: side being held (-1, 0, 1); slide: eased angle for the renderer; driftPaid: points of this drift; driftShow: seconds left on screen.
const NO_DRIFT = { drift: 0, slide: 0, driftHold: 0, driftTime: 0, driftPaid: 0, driftShow: 0, driftFlick: 0, driftFlickSide: 0, driftCoast: 0 };

// draftHold: seconds behind the same rival; nitro: cells filled; nearShow: seconds left on screen.
const NO_TRICK = { draftHold: 0, nitro: 0, nearShow: 0, ...NO_LINE };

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
    entry: cfg.START_KMH,
    playerX: 0,
    eyeX: 0,
    ...NO_BODY,
    steer: 0,
    invulnerable: 0,
    drifts: 0,
    respawned: false,
    rowIn: cfg.FIRST_ROW_S,
    offroad: false,
    skid: false,
    ...NO_DRIFT,
    ...NO_TRICK,
    tricks: 0,
    lineTurn: -1,
    lineDone: -1,
    ...NO_GUTTER,
    gutterTurn: -1,
    gutterWins: 0,
    ...NO_HURT,
    ...NO_HAZARD,
    hazardIn: cfg.HAZARD_FIRST,
    rows: 0,
    prize: 0,
    softCamera: false,
    touched: true,
    steered: false,
    aim: null,
    maze: cfg.MAZE ? createMaze() : null,
    objects: [],
  };
}

export function changeRoad(road, cfg) {
  const { roll, rollV, dive, diveV } = road;
  const scale = road.cfg.HALF_PX / cfg.HALF_PX;
  Object.assign(road, createRoad(cfg), {
    active: true,
    scrollBase: road.scrollBase + road.distance / 0.2,
    heading: road.heading,
    speed: road.speed,
    entry: Math.max(cfg.START_KMH, Math.min(cfg.CRUISE_KMH, road.speed)),
    steer: road.steer,
    playerX: road.playerX * scale,
    eyeX: road.eyeX * scale,
    vx: road.vx * scale,
    roll,
    rollV,
    dive,
    diveV,
    touched: true,
    objects: cfg.opening(),
  });
}

export function calmRoad(road) {
  road.calming = true;
  road.boost = 0;
  Object.assign(road, NO_HURT, NO_GUTTER, { invulnerable: 0, closed: 0 });
  road.objects = road.objects.filter((item) => item.kind === 'car' || (item.kind === 'bridge' && item.z < BRIDGE.NOSE));
}

export function curveNow(road, distance = road.distance) {
  return road.cfg.track.curveAt(distance) * (1 - road.calm);
}

export function activateRoad(road, lanePosition, scroll, cfg = ROAD) {
  Object.assign(road, createRoad(cfg), {
    active: true,
    softCamera: true,
    scrollBase: scroll,
    playerX: ((lanePosition - 1) * 2) / 3,
    eyeX: ((lanePosition - 1) * 2) / 3,
    objects: cfg.opening(),
  });
}

export function cruiseSpeed(road) {
  const { CRUISE_KMH, CRUISE_S } = road.cfg;
  return (road.entry + (CRUISE_KMH - road.entry) * Math.min(1, road.time / CRUISE_S)) * dentedCruise(road) * cornerPace(road.cfg, road.distance);
}

export function closingSpeed(passed, { base, extra, span } = ROAD.CLOSING) {
  return base + extra * Math.max(0, Math.min(1, passed / span));
}

function updateSteer(road, h, input) {
  if (!input) {
    road.steer = approach(road.steer, 0, h / road.cfg.STEER_OUT_S);
    return;
  }
  road.steered = true;
  if (Math.abs(road.playerX) < road.cfg.X_LIMIT) road.touched = true;
  const boost = road.steer * input < 0 ? 2 : 1;
  road.steer = approach(road.steer, input, (boost * h) / road.cfg.STEER_IN_S);
}

function playerCruise(road) {
  const { cfg, distance } = road;
  const cruise = cruiseSpeed(road);
  return road.gutter === 'rest' ? (cruise * cornerPace({ ...cfg, LIFT: GUTTER.LIFT }, distance)) / cornerPace(cfg, distance) : cruise;
}

function updateSpeed(road, h, passed) {
  const cruise = playerCruise(road);
  if (road.offroad) {
    const floor = cruise - closingSpeed(passed, road.cfg.CLOSING) - 10;
    road.boost = 0;
    road.speed = approach(road.speed, floor, brakeForce(road, road.cfg.GRASS_BRAKE, h) * h);
  } else if (road.boost > 0) {
    road.boost = Math.max(0, road.boost - h);
    road.speed = approach(road.speed, cruise + road.cfg.BOOST_KMH, road.cfg.BOOST_ACCEL * h);
  } else {
    const extra = road.drift ? road.cfg.DRIFT.kmh : 0;
    const slowing = road.speed > cruise + extra;
    if (!slowing) road.bite = 0;
    const force = slowing ? brakeForce(road, road.cfg.RECOVER, h) : road.cfg.RECOVER;
    road.speed = approach(road.speed, cruise + extra, force * h);
  }
}

function setFlag(road, facts, type, on) {
  if (road[type] === on) return;
  road[type] = on;
  if (type === 'skid' && on) road.puff = PUFF_S;
  facts.push({ type, on });
}

function startsDrift(road, curve, h, input) {
  const { DRIFT } = road.cfg;
  const side = Math.sign(curve);
  if (input && input === -side) {
    road.driftFlick = DRIFT.flick || 0.22;
    road.driftFlickSide = input;
  } else {
    road.driftFlick = Math.max(0, road.driftFlick - h);
    if (road.driftFlick === 0) road.driftFlickSide = 0;
  }
  const sharp = Math.abs(curve) > DRIFT.curve;
  if (sharp && input && input === side && road.driftFlick > 0 && road.driftFlickSide === -side) {
    road.driftFlick = 0;
    road.driftFlickSide = 0;
    return true;
  }
  const pressing = sharp && road.steer * side > 0.9;
  road.driftHold = pressing ? road.driftHold + h : 0;
  return road.driftHold >= DRIFT.hold;
}

function keepsDrift(road, curve, h, input) {
  const { DRIFT } = road.cfg;
  if (road.offroad || road.calming || curve * road.drift <= DRIFT.keep || road.steer * road.drift <= -0.5) return false;
  if (input === road.drift || road.steer * road.drift > 0.45) {
    road.driftCoast = 0;
    return true;
  }
  road.driftCoast += h;
  return road.driftCoast < (DRIFT.coast || 0.08);
}

function updateDrift(road, h, input, facts) {
  const { DRIFT } = road.cfg;
  if (!DRIFT) return;
  const curve = curveNow(road);
  if (road.drift && !keepsDrift(road, curve, h, input)) Object.assign(road, { drift: 0, driftHold: 0, driftCoast: 0 });
  else if (!road.drift && !road.calming && !road.offroad && startsDrift(road, curve, h, input)) {
    Object.assign(road, { drift: Math.sign(curve), driftTime: 0, driftPaid: 0, driftCoast: 0 });
  }
  road.driftShow = Math.max(0, road.driftShow - h);
  road.slide = approach(road.slide, road.drift, h / (road.drift ? DRIFT.ease : (DRIFT.outEase || DRIFT.ease)));
  if (!road.drift) return;
  road.driftTime += h;
  if (road.driftPaid >= DRIFT.max || road.driftTime < (road.driftPaid + 1) * DRIFT.tick) return;
  road.driftPaid++;
  if (road.driftPaid === 1) road.drifts++;
  road.driftShow = DRIFT.show;
  facts.push({ type: 'drift', chain: road.driftPaid });
}

function gripOf(road, curve) {
  const { cfg } = road;
  if (road.drift) return [cfg.DRIFT.lateral, cfg.DRIFT.push];
  if (cfg.DRIFT && Math.abs(curve) > cfg.DRIFT.curve && cfg.DRIFT.underLateral) {
    return [cfg.DRIFT.underLateral, cfg.DRIFT.underPush];
  }
  return [cfg.LATERAL, cfg.PUSH];
}

function movePlayer(road, h, input, facts) {
  const { cfg } = road;
  const curve = curveNow(road);
  const pace = Math.min(1.08, road.speed / cfg.CRUISE_KMH);
  const [lateral, push] = gripOf(road, curve);
  const pull = curve * push * pace * pace;
  const wanted = gripped(road, kicked(road, slipping(road, road.steer * lateral)) - pull, h);
  const x = road.playerX + feelGutter(road, h, { input, wanted, push: pull }, facts) * h;
  const side = Math.sign(curve);
  const gentle = road.distance >= 220 && road.distance <= 420 && side
    && x * side > 0.88 && road.playerX * side <= 0.88;
  const limit = road.calming ? Math.max(Math.min(0.9, cfg.X_LIMIT), Math.abs(road.playerX) - h) : cfg.X_LIMIT;
  road.playerX = Math.max(-limit, Math.min(limit, gentle ? side * 0.88 : x));
  road.heading += (curve * road.speed * h) / 3.6;
  setFlag(road, facts, 'offroad', Math.abs(road.playerX) > cfg.GRASS_X);
  setFlag(road, facts, 'skid', road.drift !== 0 || Math.abs(road.steer) > 0.8 && Math.abs(curve) > cfg.SKID_CURVE && pace > 0.8);
}

export function nearestLane(lanes, x) {
  const gaps = lanes.map((lane) => Math.abs(lane - x));
  return gaps.indexOf(Math.min(...gaps));
}

const TRUCK_REACH = 2.75;
function spawnRow(road, passed, rng) {
  const { cfg } = road;
  const pick = (n) => Math.floor(rng() * n);
  const open = cfg.LANE_X.map((_, lane) => lane).filter((lane) => lane !== closedLane(road));
  const near = nearestLane(cfg.LANE_X, road.playerX);
  const lead = !road.rows && cfg.LEAD;
  const first = lead ? lead.lane : road.touched || !open.includes(near) ? open[pick(open.length)] : near;
  const free = open.filter((lane) => lane !== first);
  road.rows++;
  const rival = car(cfg, first, lead ? lead.color : pick(cfg.COLORS));
  road.objects.push(road.rows % cfg.TRUCK_EVERY === 0 ? { ...rival, truck: true, reach: TRUCK_REACH } : rival);
  const chance = lead ? 0 : cfg.twoCarChance(passed);
  if (chance > 0 && rng() < chance) {
    road.objects.push(car(cfg, free.splice(pick(free.length), 1)[0], pick(cfg.COLORS)));
  }
  startMerge(road, rival, first, free);
  road.touched = false;
}

function spawnPad(road, passed, rng) {
  const { cfg } = road;
  const eta = cfg.PAD_Z / (road.speed / 3.6);
  const travel = (closingSpeed(passed, cfg.CLOSING) / 3.6) * eta;
  const clear = cfg.LANE_X.filter((x, lane) => lane !== closedLane(road) && !road.objects.some((item) => item.kind === 'car' && (item.home ?? item.x) === x
    && item.z - travel > -4 && item.z - travel < 26));
  if (clear.length) road.objects.push(pad(clear[Math.floor(rng() * clear.length)], cfg.PAD_Z));
}

const reachOf = (item) => item.reach || ROAD.CAR_LENGTH;

function touches(road, item, width) {
  const reach = reachOf(item);
  return item.prevZ > -reach && item.z < reach && Math.abs(item.x - road.playerX) < width;
}

const chargesLeft = ({ cfg, tricks }) => !cfg.CHARGES || tricks < cfg.CHARGES;

function resolvePad(road, item, facts) {
  if (!chargesLeft(road)) {
    item.z = -99;
    return;
  }
  if (item.done || !touches(road, item, road.cfg.PAD_HIT)) return;
  item.done = true;
  payTrick(road, road.cfg.BOOST_S, facts);
}

function payTrick(road, seconds, facts) {
  road.boost = seconds;
  road.tricks++;
  facts.push({ type: 'boost' });
}

function updateDraft(road, h, facts) {
  const { DRAFT } = road.cfg;
  if (!DRAFT) return;
  const lead = !road.calming && !road.offroad && road.objects.find((item) => item.kind === 'car' && !item.drafted
    && item.z > DRAFT.near && item.z < DRAFT.far && Math.abs(item.x - road.playerX) < DRAFT.width);
  road.draftHold = lead ? road.draftHold + h : 0;
  if (road.draftHold < DRAFT.hold) return;
  road.draftHold = 0;
  lead.drafted = true;
  payTrick(road, DRAFT.boost, facts);
}

function rewardNearMiss(road, item, facts) {
  const { NITRO } = road.cfg;
  if (!NITRO || road.invulnerable > 0 || !(item.gap < NITRO.near)) return;
  road.nitro++;
  road.nearShow = NITRO.show;
  facts.push({ type: 'near', chain: road.nitro });
  if (road.nitro < NITRO.full) return;
  road.nitro = 0;
  payTrick(road, NITRO.boost, facts);
}

function resolveCar(road, item, facts) {
  if (item.done || road.calming) return;
  if (item.z < reachOf(item)) item.gap = Math.min(item.gap ?? 9, Math.abs(item.x - road.playerX));
  if (road.invulnerable <= 0 && touches(road, item, road.cfg.CAR_HIT)) {
    hitCar(road, item, facts);
  } else if (item.z <= -reachOf(item)) {
    item.done = true;
    if (road.offroad || item.bumped) return;
    facts.push({ type: 'passed', count: 1 });
    rewardNearMiss(road, item, facts);
  }
}

const RESOLVE = {
  car: resolveCar,
  pad: resolvePad,
  oil: (road, item, facts) => resolveOil(road, item, facts, touches),
  bridge: (road, item, facts) => resolveBridge(road, item, facts, hitWall),
};

function pace(road, item, closing) {
  if (item.kind !== 'car') return (road.speed / 3.6) * road.cfg.GROUND;
  return road.calming && item.z > 0 ? -30 : closing;
}

function moveTraffic(road, h, passed, facts) {
  const closing = (road.speed - cruiseSpeed(road) + closingSpeed(passed, road.cfg.CLOSING)) / 3.6;
  for (const item of road.objects) {
    item.prevZ = item.z;
    item.z -= pace(road, item, closing) * h;
    shoveRival(item, h);
    if (item.kind === 'car') steerRival(road, item, closing, h);
    RESOLVE[item.kind](road, item, facts);
  }
  road.objects = road.objects.filter((item) => item.z + (item.length || 0) > -6 && item.z < 180);
}

// After a contact rivals pull away, so new rows wait to keep their distance on the road.
function rowPace(road, passed) {
  if (!road.cfg.HIT) return 1;
  const nominal = closingSpeed(passed, road.cfg.CLOSING);
  return Math.max(0, Math.min(1, (road.speed - cruiseSpeed(road) + nominal) / nominal));
}

function spawnTraffic(road, h, passed, rng) {
  const { cfg } = road;
  road.rowIn -= h * rowPace(road, passed);
  if (road.rowIn <= 0) {
    spawnRow(road, passed, rng);
    road.rowIn += cfg.ROW_S;
  }
  driveHazard(road, h, passed, rng);
  if (!cfg.PAD_S || !chargesLeft(road)) return;
  road.padIn -= h;
  if (road.padIn > 0) return;
  spawnPad(road, passed, rng);
  road.padIn += cfg.PAD_S;
}

function hitsSign(road, facts) {
  if (road.invulnerable > 0 || Math.abs(road.playerX) < road.cfg.SIGN_X) return false;
  hitWall(road, 'sign', -Math.sign(road.playerX), facts);
  return true;
}

function stepOnce(road, h, input, passed, rng, facts) {
  if (road.maze) {
    stepMaze(road, h, rng, facts);
    return;
  }
  road.time += h;
  road.invulnerable = Math.max(0, road.invulnerable - h);
  road.slip = Math.max(0, road.slip - h);
  road.nearShow = Math.max(0, road.nearShow - h);
  healRoad(road, h);
  updateSteer(road, h, input);
  const before = road.speed;
  updateSpeed(road, h, passed);
  const gained = road.speed - before;
  road.distance += (road.speed / 3.6) * h;
  updateDrift(road, h, input, facts);
  movePlayer(road, h, input, facts);
  settleBody(road, h, curveNow(road), gained);
  if (road.calming) {
    road.calm = Math.min(1, road.calm + h / 0.5);
  } else if (hitsSign(road, facts) && !road.cfg.HIT) {
    return;
  } else {
    spawnTraffic(road, h, passed, rng);
  }
  moveTraffic(road, h, passed, facts);
  updateDraft(road, h, facts);
  settleGutter(road, h, facts);
  if (followLine(road, h)) payTrick(road, road.cfg.LINE.boost, facts);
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
    if (fresh.some((f) => f.type === 'hit' && !f.soft)) break;
  }
  return facts;
}

export function brakeRoad(road, dt) {
  road.speed = Math.max(0, road.speed - road.cfg.CRASH_BRAKE * dt);
  road.distance += (road.speed / 3.6) * dt;
  road.sparks = Math.max(0, road.sparks - dt);
  Object.assign(road, NO_DRIFT, NO_TRICK, NO_GUTTER, { skid: false });
}

export function respawnRoad(road) {
  if (road.maze) respawnMaze(road.maze);
  Object.assign(road, {
    playerX: 0,
    eyeX: 0,
    ...NO_BODY,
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
    ...NO_TRICK,
    ...NO_GUTTER,
    ...NO_HURT,
    ...NO_HAZARD,
    slips: road.slips,
    hazardIn: ROAD.QUIET_S,
    touched: true,
    objects: [],
  });
}

export function dodge(road) {
  const room = (x) => {
    const ahead = road.objects.filter((item) => item.kind === 'car' && !item.done && Math.abs(item.x - x) < 0.4);
    return Math.min(9, ...ahead.map((item) => item.z)) - Math.abs(x - road.playerX);
  };
  const gap = road.cfg.LANE_X.reduce((best, x) => (room(x) > room(best) ? x : best)) - road.playerX;
  return Math.abs(gap) > 0.05 ? Math.sign(gap) : 0;
}
