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

export function isFloorSolidAt(world, xSub, rowIndex) {
  const row = ROWS[rowIndex];
  if (!row) return false;
  const minX = toSub(42);
  const maxX = toSub(348);
  if (xSub < minX || xSub > maxX) return false;

  for (let i = 0; i < world.bodies.length; i += 1) {
    const body = world.bodies[i];
    if (body.row !== rowIndex) continue;
    const left = toSub(body.x - ROCK_W / 2);
    const right = toSub(body.x + ROCK_W / 2);
    if (xSub > left && xSub < right) {
      return body.landed;
    }
  }

  for (let i = 0; i < world.bridges.length; i += 1) {
    const br = world.bridges[i];
    if (br.row !== rowIndex) continue;
    const left = toSub(br.x - BRIDGE_W / 2);
    const right = toSub(br.x + BRIDGE_W / 2);
    if (xSub > left && xSub < right) {
      const idx = Math.floor((xSub - left) / toSub(SEG_SIZE));
      const clamped = idx < 0 ? 0 : idx >= BRIDGE_SEG_COUNT ? BRIDGE_SEG_COUNT - 1 : idx;
      const seg = br.segments[clamped];
      return Boolean(seg && seg.active);
    }
  }

  return true;
}

function getPulleyOffsetSub(world, ownerId) {
  for (let i = 0; i < world.mechanisms.length; i += 1) {
    const mech = world.mechanisms[i];
    if (mech.id === ownerId && mech.type === 'pulley') return mech.liftSub;
  }
  return 0;
}

export function findBlockingRects(world, box, rowIndex) {
  const half = toSub(SEG_SIZE / 2);
  const rowY = ROWS[rowIndex].y;
  const blockers = [];

  for (let i = 0; i < world.segments.length; i += 1) {
    const seg = world.segments[i];
    if (!seg.active) continue;
    if (seg.kind !== 'wall' && seg.kind !== 'pulleyWall') continue;
    if (seg.row !== rowIndex) continue;
    const liftSub = seg.kind === 'pulleyWall' ? getPulleyOffsetSub(world, seg.owner) : 0;
    const cx = toSub(seg.x);
    const cy = toSub(seg.y) - liftSub;
    const rect = {
      l: cx - half,
      r: cx + half,
      t: cy - half,
      b: cy + half,
      owner: seg.owner,
      kind: seg.kind,
    };
    if (rectsOverlap(box, rect)) blockers.push(rect);
  }

  for (let i = 0; i < world.mechanisms.length; i += 1) {
    const mech = world.mechanisms[i];
    if (mech.type !== 'lock' || mech.unlocked || mech.row !== rowIndex) continue;
    const cx = toSub(mech.x);
    const by = toSub(rowY);
    const rect = {
      l: cx - toSub(LOCK_HALF_W),
      r: cx + toSub(LOCK_HALF_W),
      t: by - toSub(LOCK_HEIGHT),
      b: by,
      owner: mech.id,
      kind: 'lock',
    };
    if (rectsOverlap(box, rect)) blockers.push(rect);
  }

  return blockers;
}

function recordTunnelPassage(world, ink, events) {
  const inkCenterX = fromSub(ink.x);
  const inkTopY = fromSub(ink.y) - INK_HEIGHT;
  for (let i = 0; i < world.segments.length; i += 1) {
    const seg = world.segments[i];
    if (!seg.active || seg.row !== ink.row) continue;
    if (seg.kind !== 'wall' && seg.kind !== 'pulleyWall') continue;
    if (world.tunnelsUsed.has(seg.owner)) continue;
    const lift = seg.kind === 'pulleyWall' ? fromSub(getPulleyOffsetSub(world, seg.owner)) : 0;
    const segBottom = seg.y - lift + SEG_SIZE / 2;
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

function tryAdvanceInk(world, ink, events) {
  const nextX = ink.x + ink.direction * INK_SPEED_SUB;
  const testBox = getInkBox({ x: nextX, y: ink.y });
  const blockers = findBlockingRects(world, testBox, ink.row);

  if (blockers.length > 0) {
    let highestTop = ink.y;
    for (let i = 0; i < blockers.length; i += 1) {
      if (blockers[i].t < highestTop) highestTop = blockers[i].t;
    }
    const stepNeeded = ink.y - highestTop;
    if (stepNeeded > 0 && stepNeeded <= toSub(INK_MAX_STEP)) {
      const climbBox = getInkBox({ x: nextX, y: highestTop });
      if (findBlockingRects(world, climbBox, ink.row).length === 0) {
        ink.x = nextX;
        ink.y = highestTop;
        ink.waitTicks = 0;
        ink.state = 'walk';
        return null;
      }
    }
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

export function moveInk(world, events) {
  const { ink } = world;
  if (ink.state === 'transfer') {
    moveInkTransfer(world, ink, events);
    return null;
  }

  const row = ROWS[ink.row];
  const rowYSub = toSub(row.y);
  const supported = isFloorSolidAt(world, ink.x, ink.row);

  if (!supported || ink.y > rowYSub) {
    ink.state = 'fall';
    ink.waitTicks = 0;
    ink.vy = Math.min(ink.vy + GRAVITY_SUB, MAX_FALL_SUB);
    ink.y += ink.vy;
    if (ink.y > rowYSub + toSub(INK_PIT_FAIL)) {
      return { fail: 'pit' };
    }
    return null;
  }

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

  const endSub = toSub(row.endX);
  const reachedEnd = row.dir > 0 ? ink.x >= endSub : ink.x <= endSub;
  if (reachedEnd) {
    ink.x = endSub;
    if (ink.row < 2) {
      ink.state = 'transfer';
      ink.vy = 0;
    } else {
      return { win: true };
    }
  }

  return null;
}

export function checkHazards(world) {
  const box = getInkBox(world.ink);
  const halfW = toSub(SPIKE_HIT_HALF_W);
  const topOff = toSub(SPIKE_HIT_TOP);
  const botOff = toSub(SPIKE_HIT_BOTTOM);

  for (let i = 0; i < world.segments.length; i += 1) {
    const seg = world.segments[i];
    if (!seg.active || seg.kind !== 'spike' || seg.row !== world.ink.row) continue;
    const rowY = toSub(ROWS[seg.row].y);
    const cx = toSub(seg.x);
    const spikeRect = {
      l: cx - halfW,
      r: cx + halfW,
      t: rowY - topOff,
      b: rowY - botOff,
    };
    if (rectsOverlap(box, spikeRect)) {
      return 'spike';
    }
  }

  for (let i = 0; i < world.bodies.length; i += 1) {
    const body = world.bodies[i];
    if (!body.released || body.landed) continue;
    const halfRock = toSub(ROCK_W / 2);
    const rockRect = {
      l: toSub(body.x) - halfRock,
      r: toSub(body.x) + halfRock,
      t: body.ySub,
      b: body.ySub + toSub(body.h),
    };
    if (rectsOverlap(box, rockRect)) {
      return 'rock';
    }
  }

  return null;
}
