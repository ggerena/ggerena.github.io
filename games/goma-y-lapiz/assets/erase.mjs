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

function collectHits(world, x0, y0, x1, y1) {
  const hits = [];
  for (let i = 0; i < world.segments.length; i += 1) {
    const seg = world.segments[i];
    if (!segmentActiveForErase(world, seg)) continue;
    const offsetY = getMechanismOffsetY(world, seg);
    const { distSq, t } = distToSegmentSq(seg.x, seg.y + offsetY, x0, y0, x1, y1);
    if (distSq <= ERASER_RADIUS_SQ) {
      hits.push({ seg, t, distSq });
    }
  }
  hits.sort((a, b) => {
    if (a.t !== b.t) return a.t - b.t;
    if (a.distSq !== b.distSq) return a.distSq - b.distSq;
    return a.seg.id < b.seg.id ? -1 : a.seg.id > b.seg.id ? 1 : 0;
  });
  return hits;
}

function checkLockTouch(world, x0, y0, x1, y1, events) {
  if (world.metalCooldown > 0) return;
  for (let i = 0; i < world.mechanisms.length; i += 1) {
    const mech = world.mechanisms[i];
    if (mech.type !== 'lock' || mech.unlocked) continue;
    const cy = mech.y - LOCK_HEIGHT / 2;
    const hit = distToSegmentSq(mech.x, cy, x0, y0, x1, y1);
    const maxR = Math.sqrt(ERASER_RADIUS_SQ) + LOCK_HALF_W;
    if (hit.distSq <= maxR * maxR) {
      world.metalCooldown = 36;
      events.push({ type: 'metalHit', id: mech.id, x: mech.x, y: cy });
      if (world.dog) events.push({ type: 'dogBark', x: world.dog.x, y: world.dog.y });
      return;
    }
  }
}

export function applyEraseSweep(world, x0, y0, x1, y1, events) {
  if (!Number.isFinite(x0) || !Number.isFinite(y0) || !Number.isFinite(x1) || !Number.isFinite(y1)) {
    return 0;
  }
  checkLockTouch(world, x0, y0, x1, y1, events);
  if (world.remaining <= 0) return 0;

  const hits = collectHits(world, x0, y0, x1, y1);
  let erased = 0;
  for (let i = 0; i < hits.length; i += 1) {
    if (world.remaining <= 0) break;
    const { seg } = hits[i];
    if (!seg.active || world.remaining < seg.cost) continue;
    seg.active = false;
    world.remaining -= seg.cost;
    world.erasedCount += 1;
    erased += 1;
    events.push({
      type: 'erased',
      id: seg.id,
      owner: seg.owner,
      kind: seg.kind,
      x: seg.x,
      y: seg.y + getMechanismOffsetY(world, seg),
      cost: seg.cost,
    });
    if (seg.kind === 'rope') {
      seg.detached = true;
      seg.cutTick = world.tick;
      world.cutRopeOwners.add(seg.owner);
    }
    if (seg.kind === 'bridge') {
      world.bridgeErasedCount += 1;
      events.push({ type: 'bridgeErased', owner: seg.owner, x: seg.x, y: seg.y });
    }
    if (seg.kind === 'doodle') {
      world.doodleErasedCount += 1;
      events.push({ type: 'doodleErased', owner: seg.owner, x: seg.x, y: seg.y });
    }
    if (seg.kind === 'spike') {
      events.push({ type: 'spikeErased', owner: seg.owner, x: seg.x, y: seg.y });
    }
  }
  if (world.remaining === 0 && erased > 0) {
    world.pointer.active = false;
    world.pointer.hasPrev = false;
  }
  return erased;
}

export function processCommands(world, commands, events) {
  if (!Array.isArray(commands)) return;
  for (let i = 0; i < commands.length; i += 1) {
    const cmd = commands[i];
    if (!cmd) continue;
    if (cmd.type === 'up' || cmd.type === 'cancel') {
      world.pointer.active = false;
      world.pointer.hasPrev = false;
      continue;
    }
    if (!Number.isFinite(cmd.x) || !Number.isFinite(cmd.y)) continue;
    if (cmd.type === 'down') {
      world.pointer.active = true;
      world.pointer.x = cmd.x;
      world.pointer.y = cmd.y;
      world.pointer.prevX = cmd.x;
      world.pointer.prevY = cmd.y;
      world.pointer.hasPrev = true;
      world.pointer.subX = toSub(cmd.x);
      world.pointer.subY = toSub(cmd.y);
      applyEraseSweep(world, cmd.x, cmd.y, cmd.x, cmd.y, events);
    } else if (cmd.type === 'move' && world.pointer.active) {
      const px = world.pointer.hasPrev ? world.pointer.x : cmd.x;
      const py = world.pointer.hasPrev ? world.pointer.y : cmd.y;
      world.pointer.prevX = px;
      world.pointer.prevY = py;
      world.pointer.x = cmd.x;
      world.pointer.y = cmd.y;
      world.pointer.hasPrev = true;
      world.pointer.subX = toSub(cmd.x);
      world.pointer.subY = toSub(cmd.y);
      applyEraseSweep(world, px, py, cmd.x, cmd.y, events);
    }
  }
}
