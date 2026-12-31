import { ERASER_RADIUS_SQ, LOCK_HALF_W, LOCK_HEIGHT, fromSub, toSub } from './rules.mjs';

export function distToSegmentSq(px, py, x0, y0, x1, y1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    const ex = px - x0;
    const ey = py - y0;
    return { distSq: ex * ex + ey * ey, t: 0 };
  }
  let t = ((px - x0) * dx + (py - y0) * dy) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const cx = x0 + t * dx;
  const cy = y0 + t * dy;
  const ex = px - cx;
  const ey = py - cy;
  return { distSq: ex * ex + ey * ey, t };
}

function getMechanismOffsetY(world, seg) {
  if (seg.kind !== 'pulleyWall') return 0;
  const mech = world.mechanisms.find((m) => m.id === seg.owner);
  return mech ? -fromSub(mech.liftSub) : 0;
}

function segmentActiveForErase(world, seg) {
  if (!seg.active) return false;
  if (seg.kind === 'rope') {
    const mech = world.mechanisms.find((m) => m.id === seg.owner);
    return mech ? !mech.released : false;
  }
  return true;
}

function compareHits(a, b) {
  if (a.t !== b.t) return a.t - b.t;
  if (a.distSq !== b.distSq) return a.distSq - b.distSq;
  if (a.seg.id === b.seg.id) return 0;
  return a.seg.id < b.seg.id ? -1 : 1;
}

function collectHits(world, x0, y0, x1, y1) {
  const hits = [];
  for (const seg of world.segments) {
    if (!segmentActiveForErase(world, seg)) continue;
    const { distSq, t } = distToSegmentSq(seg.x, seg.y + getMechanismOffsetY(world, seg), x0, y0, x1, y1);
    if (distSq <= ERASER_RADIUS_SQ) hits.push({ seg, t, distSq });
  }
  return hits.sort(compareHits);
}

function checkLockTouch(world, x0, y0, x1, y1, events) {
  if (world.metalCooldown > 0) return;
  const maxR = Math.sqrt(ERASER_RADIUS_SQ) + LOCK_HALF_W;
  const lockY = (mech) => mech.y - LOCK_HEIGHT / 2;
  const touched = world.mechanisms.find((mech) => mech.type === 'lock' && !mech.unlocked
    && distToSegmentSq(mech.x, lockY(mech), x0, y0, x1, y1).distSq <= maxR * maxR);
  if (!touched) return;
  world.metalCooldown = 36;
  events.push({ type: 'metalHit', id: touched.id, x: touched.x, y: lockY(touched) });
  if (world.dog) events.push({ type: 'dogBark', x: world.dog.x, y: world.dog.y });
}

function applyKindEffects(world, seg, events) {
  const at = { owner: seg.owner, x: seg.x, y: seg.y };
  if (seg.kind === 'rope') {
    seg.detached = true;
    seg.cutTick = world.tick;
    world.cutRopeOwners.add(seg.owner);
  } else if (seg.kind === 'bridge') {
    world.bridgeErasedCount += 1;
    events.push({ type: 'bridgeErased', ...at });
  } else if (seg.kind === 'doodle') {
    world.doodleErasedCount += 1;
    events.push({ type: 'doodleErased', ...at });
  } else if (seg.kind === 'spike') {
    events.push({ type: 'spikeErased', ...at });
  }
}

function eraseSegment(world, seg, events) {
  seg.active = false;
  world.remaining -= seg.cost;
  world.erasedCount += 1;
  events.push({
    type: 'erased',
    id: seg.id,
    owner: seg.owner,
    kind: seg.kind,
    x: seg.x,
    y: seg.y + getMechanismOffsetY(world, seg),
    cost: seg.cost,
  });
  applyKindEffects(world, seg, events);
}

function releasePointer(pointer) {
  pointer.active = false;
  pointer.hasPrev = false;
}

export function applyEraseSweep(world, x0, y0, x1, y1, events) {
  if (![x0, y0, x1, y1].every(Number.isFinite)) return 0;
  checkLockTouch(world, x0, y0, x1, y1, events);
  if (world.remaining <= 0) return 0;

  let erased = 0;
  for (const { seg } of collectHits(world, x0, y0, x1, y1)) {
    if (world.remaining <= 0) break;
    if (!seg.active || world.remaining < seg.cost) continue;
    eraseSegment(world, seg, events);
    erased += 1;
  }
  if (world.remaining === 0 && erased > 0) releasePointer(world.pointer);
  return erased;
}

function sweepPointerTo(world, prevX, prevY, x, y, events) {
  Object.assign(world.pointer, { prevX, prevY, x, y, hasPrev: true, subX: toSub(x), subY: toSub(y) });
  applyEraseSweep(world, prevX, prevY, x, y, events);
}

function processCommand(world, cmd, events) {
  const { pointer } = world;
  if (cmd.type === 'up' || cmd.type === 'cancel') {
    releasePointer(pointer);
    return;
  }
  const { x, y } = cmd;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  if (cmd.type === 'down') {
    pointer.active = true;
    sweepPointerTo(world, x, y, x, y, events);
  } else if (cmd.type === 'move' && pointer.active) {
    const from = pointer.hasPrev ? pointer : cmd;
    sweepPointerTo(world, from.x, from.y, x, y, events);
  }
}

export function processCommands(world, commands, events) {
  if (!Array.isArray(commands)) return;
  for (const cmd of commands) {
    if (cmd) processCommand(world, cmd, events);
  }
}
