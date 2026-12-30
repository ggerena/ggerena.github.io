export const NO_HAZARD = { slip: 0, slips: 0, slipSide: 0, closed: 0, bridgeIn: 0 };

export const OIL = { HIT: 0.3, SLIP_S: 0.6, SLIDE: 0.45, GRIP: 0.35, FROM: 2, SAFE_S: 1.6 };
export const BRIDGE = { WARN_S: 1.6, LENGTH: 7, EDGE: 0.4, HIT: 0.38, NOSE: 0.75 };
export const TUNNEL = { FADE_S: 0.25, DARK_S: 2 };

const fixed = (kind, z, extra) => ({ kind, z, prevZ: z, done: false, ...extra });

export function closedLane({ closed, cfg }) {
  if (!closed) return -1;
  return closed < 0 ? 0 : cfg.LANE_X.length - 1;
}

function dropOil(road, passed, rng) {
  if (passed < OIL.FROM) {
    road.hazardIn = 0.2;
    return;
  }
  const lanes = road.cfg.LANE_X;
  road.objects.push(fixed('oil', road.cfg.SPAWN_Z, { x: lanes[Math.floor(rng() * lanes.length)] }));
}

function announceBridge(road, passed, rng) {
  road.closed = rng() < 0.5 ? -1 : 1;
  road.bridgeIn = road.cfg.HAZARD_WARN_S || BRIDGE.WARN_S;
}

const HAZARDS = { oil: dropOil, bridge: announceBridge };

function buildBridge(road, h) {
  if (road.bridgeIn > 0) {
    road.bridgeIn = Math.max(0, road.bridgeIn - h);
    if (road.bridgeIn === 0) road.objects.push(fixed('bridge', road.cfg.HAZARD_Z || road.cfg.SPAWN_Z, { side: road.closed, length: BRIDGE.LENGTH }));
  } else if (!road.objects.some((item) => item.kind === 'bridge')) {
    road.closed = 0;
  }
}

export function driveHazard(road, h, passed, rng) {
  const { HAZARD, HAZARD_S } = road.cfg;
  if (!HAZARD) return;
  if (road.closed) {
    buildBridge(road, h);
    return;
  }
  road.hazardIn -= h;
  if (road.hazardIn > 0) return;
  road.hazardIn = HAZARD_S;
  HAZARDS[HAZARD](road, passed, rng);
}

export function slipping(road, lateral) {
  return road.slip > 0 ? lateral * OIL.GRIP + road.slipSide * OIL.SLIDE : lateral;
}

export function resolveOil(road, item, facts, touches) {
  if (item.done || road.calming || !touches(road, item, OIL.HIT)) return;
  item.done = true;
  road.slipSide = Math.sign(road.steer) || (road.playerX > 0 ? -1 : 1);
  road.slip = OIL.SLIP_S;
  if (road.slips === 0) road.invulnerable = Math.max(road.invulnerable, OIL.SAFE_S);
  road.slips++;
  facts.push({ type: 'slip' });
}

export function resolveBridge(road, item, facts, hitWall) {
  const over = item.z < BRIDGE.NOSE && item.z + item.length > -BRIDGE.NOSE;
  if (!over || road.calming || road.invulnerable > 0 || road.playerX * item.side <= BRIDGE.HIT) return;
  hitWall(road, 'bridge', -item.side, facts);
}
