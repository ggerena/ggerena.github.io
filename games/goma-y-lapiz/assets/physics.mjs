import {
  BRIDGE_SEG_COUNT,
  BRIDGE_W,
  GRAVITY_SUB,
  INK_HALF_W,
  INK_HEIGHT,
  INK_MAX_STEP,
  INK_PIT_FAIL,
  INK_SPEED_SUB,
  INK_WORRY_TICKS,
  LOCK_HALF_W,
  LOCK_HEIGHT,
  MAX_FALL_SUB,
  ROCK_W,
  ROWS,
  SEG_SIZE,
  SPIKE_HIT_BOTTOM,
  SPIKE_HIT_HALF_W,
  SPIKE_HIT_TOP,
  fromSub,
  toSub,
} from './rules.mjs';
import { isPencilThreatAhead } from './pencil.mjs';

export function rectsOverlap(a, b) {
  return a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
}

export function getInkBox(ink) {
  const halfW = toSub(INK_HALF_W);
  const h = toSub(INK_HEIGHT);
  return {
    l: ink.x - halfW,
    r: ink.x + halfW,
    t: ink.y - h,
    b: ink.y,
  };
}

function withinSpan(xSub, center, width) {
  return xSub > toSub(center - width / 2) && xSub < toSub(center + width / 2);
}

function isBridgeSolidAt(bridge, xSub) {
  const left = toSub(bridge.x - BRIDGE_W / 2);
  const idx = Math.floor((xSub - left) / toSub(SEG_SIZE));
  const seg = bridge.segments[Math.max(0, Math.min(BRIDGE_SEG_COUNT - 1, idx))];
  return Boolean(seg && seg.active);
}

export function isFloorSolidAt(world, xSub, rowIndex) {
  if (!ROWS[rowIndex]) return false;
  if (xSub < toSub(42) || xSub > toSub(348)) return false;

  const body = world.bodies.find((b) => b.row === rowIndex && withinSpan(xSub, b.x, ROCK_W));
  if (body) return body.landed;

  const bridge = world.bridges.find((b) => b.row === rowIndex && withinSpan(xSub, b.x, BRIDGE_W));
  return bridge ? isBridgeSolidAt(bridge, xSub) : true;
}

function getWallLiftSub(world, seg) {
  if (seg.kind !== 'pulleyWall') return 0;
  const mech = world.mechanisms.find((m) => m.id === seg.owner && m.type === 'pulley');
  return mech ? mech.liftSub : 0;
}

function isActiveWall(seg, rowIndex) {
  return seg.active && seg.row === rowIndex && (seg.kind === 'wall' || seg.kind === 'pulleyWall');
}

function getWallRect(world, seg) {
  const half = toSub(SEG_SIZE / 2);
  const cx = toSub(seg.x);
  const cy = toSub(seg.y) - getWallLiftSub(world, seg);
  return { l: cx - half, r: cx + half, t: cy - half, b: cy + half, owner: seg.owner, kind: seg.kind };
}

function getLockRect(mech, rowIndex) {
  const cx = toSub(mech.x);
  const by = toSub(ROWS[rowIndex].y);
  return {
    l: cx - toSub(LOCK_HALF_W),
    r: cx + toSub(LOCK_HALF_W),
    t: by - toSub(LOCK_HEIGHT),
    b: by,
    owner: mech.id,
    kind: 'lock',
  };
}

export function findBlockingRects(world, box, rowIndex) {
  const blockers = [];
  for (const seg of world.segments) {
    if (!isActiveWall(seg, rowIndex)) continue;
    const rect = getWallRect(world, seg);
    if (rectsOverlap(box, rect)) blockers.push(rect);
  }
  for (const mech of world.mechanisms) {
    if (mech.type !== 'lock' || mech.unlocked || mech.row !== rowIndex) continue;
    const rect = getLockRect(mech, rowIndex);
    if (rectsOverlap(box, rect)) blockers.push(rect);
  }
  return blockers;
}

function recordTunnelPassage(world, ink, events) {
  const inkCenterX = fromSub(ink.x);
  const inkTopY = fromSub(ink.y) - INK_HEIGHT;
  for (const seg of world.segments) {
    if (!isActiveWall(seg, ink.row) || world.tunnelsUsed.has(seg.owner)) continue;
    const segBottom = seg.y - fromSub(getWallLiftSub(world, seg)) + SEG_SIZE / 2;
    if (Math.abs(inkCenterX - seg.x) <= SEG_SIZE / 2 && segBottom <= inkTopY + 1) {
      world.tunnelsUsed.add(seg.owner);
      events.push({ type: 'tunnelUsed', owner: seg.owner, x: seg.x, y: fromSub(ink.y) });
    }
  }
}

function moveInkTransfer(world, ink, events) {
  const nextRow = ROWS[ink.row + 1];
  ink.vy = Math.min(ink.vy + GRAVITY_SUB, MAX_FALL_SUB);
  ink.y += ink.vy;
  const targetY = toSub(nextRow.y);
  if (ink.y >= targetY) {
    ink.y = targetY;
    ink.vy = 0;
    ink.row = nextRow.index;
    ink.direction = nextRow.dir;
    ink.state = 'walk';
    ink.waitTicks = 0;
    events.push({ type: 'rowTransfer', row: ink.row, x: fromSub(ink.x), y: nextRow.y });
  }
}

function tryClimb(world, ink, nextX, blockers) {
  const highestTop = Math.min(ink.y, ...blockers.map((b) => b.t));
  const stepNeeded = ink.y - highestTop;
  if (stepNeeded <= 0 || stepNeeded > toSub(INK_MAX_STEP)) return false;
  const climbBox = getInkBox({ x: nextX, y: highestTop });
  if (findBlockingRects(world, climbBox, ink.row).length > 0) return false;
  ink.x = nextX;
  ink.y = highestTop;
  ink.waitTicks = 0;
  ink.state = 'walk';
  return true;
}

function tryAdvanceInk(world, ink, events) {
  const nextX = ink.x + ink.direction * INK_SPEED_SUB;
  const blockers = findBlockingRects(world, getInkBox({ x: nextX, y: ink.y }), ink.row);

  if (blockers.length > 0) {
    if (tryClimb(world, ink, nextX, blockers)) return null;
    ink.waitTicks += 1;
    ink.state = ink.waitTicks >= INK_WORRY_TICKS ? 'worried' : 'wait';
    return blockers[0];
  }

  ink.x = nextX;
  ink.waitTicks = 0;
  ink.state = 'walk';
  ink.stepTicks += 1;
  if (ink.stepTicks >= 30) {
    ink.stepTicks = 0;
    events.push({ type: 'step', x: fromSub(ink.x), y: fromSub(ink.y) });
  }
  recordTunnelPassage(world, ink, events);
  return null;
}

function dropInk(ink, rowYSub) {
  ink.state = 'fall';
  ink.waitTicks = 0;
  ink.vy = Math.min(ink.vy + GRAVITY_SUB, MAX_FALL_SUB);
  ink.y += ink.vy;
  return ink.y > rowYSub + toSub(INK_PIT_FAIL) ? { fail: 'pit' } : null;
}

function finishRow(ink, row) {
  const endSub = toSub(row.endX);
  const reachedEnd = row.dir > 0 ? ink.x >= endSub : ink.x <= endSub;
  if (!reachedEnd) return null;
  ink.x = endSub;
  if (ink.row >= 2) return { win: true };
  ink.state = 'transfer';
  ink.vy = 0;
  return null;
}

export function moveInk(world, events) {
  const { ink } = world;
  if (ink.state === 'transfer') {
    moveInkTransfer(world, ink, events);
    return null;
  }

  const row = ROWS[ink.row];
  const rowYSub = toSub(row.y);
  if (!isFloorSolidAt(world, ink.x, ink.row) || ink.y > rowYSub) return dropInk(ink, rowYSub);

  if (ink.y < rowYSub) {
    ink.y = Math.min(rowYSub, ink.y + Math.max(INK_SPEED_SUB, ink.vy));
  }

  if (isPencilThreatAhead(world)) {
    ink.waitTicks += 1;
    ink.state = 'scared';
    ink.blockedBy = 'pencil';
    ink.blockedOwner = null;
    return null;
  }

  const blocker = tryAdvanceInk(world, ink, events);
  ink.blockedBy = blocker ? blocker.kind : null;
  ink.blockedOwner = blocker ? blocker.owner : null;
  return finishRow(ink, row);
}

function getSpikeRect(seg) {
  const rowY = toSub(ROWS[seg.row].y);
  const cx = toSub(seg.x);
  const halfW = toSub(SPIKE_HIT_HALF_W);
  return { l: cx - halfW, r: cx + halfW, t: rowY - toSub(SPIKE_HIT_TOP), b: rowY - toSub(SPIKE_HIT_BOTTOM) };
}

function getRockRect(body) {
  const cx = toSub(body.x);
  const halfRock = toSub(ROCK_W / 2);
  return { l: cx - halfRock, r: cx + halfRock, t: body.ySub, b: body.ySub + toSub(body.h) };
}

export function checkHazards(world) {
  const box = getInkBox(world.ink);
  const isSpike = (seg) => seg.active && seg.kind === 'spike' && seg.row === world.ink.row;
  if (world.segments.some((seg) => isSpike(seg) && rectsOverlap(box, getSpikeRect(seg)))) return 'spike';
  const isFalling = (body) => body.released && !body.landed;
  if (world.bodies.some((body) => isFalling(body) && rectsOverlap(box, getRockRect(body)))) return 'rock';
  return null;
}
