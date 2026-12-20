import {
  BRIDGE_SEG_COUNT,
  BRIDGE_W,
  PULLEY_OFFSET_X,
  PULLEY_SEG_COUNT,
  PULLEY_WEIGHT_SIZE,
  PULLEY_WEIGHT_TOP_OFFSET,
  ROCK_H,
  ROCK_START_OFFSET,
  ROCK_W,
  ROPE_SEG_COUNT,
  ROWS,
  SEG_SIZE,
  SPIKE_OFFSETS,
  toSub,
} from './rules.mjs';

export function rowIndexFromY(y) {
  const row = ROWS.find((r) => r.y === y);
  return row ? row.index : -1;
}

function pushSegment(world, seg) {
  const full = { active: true, cost: SEG_SIZE, pencil: false, ...seg };
  world.segments.push(full);
  return full;
}

export function addWallSegments(world, obj, kind, count, pencil = false) {
  const row = rowIndexFromY(obj.y);
  const segs = [];
  for (let i = 0; i < count; i += 1) {
    segs.push(pushSegment(world, {
      id: `${obj.id}-${i}`,
      owner: obj.id,
      kind,
      row,
      localIndex: i,
      x: obj.x,
      y: obj.y - 6 - SEG_SIZE * i,
      orientation: 'vertical',
      pencil,
    }));
  }
  return segs;
}

export function addSpikeSegments(world, obj, pencil = true) {
  const row = rowIndexFromY(obj.y);
  const segs = [];
  for (let i = 0; i < SPIKE_OFFSETS.length; i += 1) {
    segs.push(pushSegment(world, {
      id: `${obj.id}-s-${i}`,
      owner: obj.id,
      kind: 'spike',
      row,
      localIndex: i,
      x: obj.x + SPIKE_OFFSETS[i],
      y: obj.y - 24,
      orientation: 'point',
      pencil,
    }));
  }
  return segs;
}

export function addDoodleSegments(world, obj) {
  const segs = [];
  const startX = obj.x - ((obj.count - 1) * SEG_SIZE) / 2;
  for (let i = 0; i < obj.count; i += 1) {
    segs.push(pushSegment(world, {
      id: `${obj.id}-d-${i}`,
      owner: obj.id,
      kind: 'doodle',
      shape: obj.shape,
      row: -1,
      localIndex: i,
      x: startX + SEG_SIZE * i,
      y: obj.y,
      orientation: 'horizontal',
      pencil: true,
    }));
  }
  return segs;
}

function addRopeSegments(world, ownerId, x, topY) {
  for (let i = 0; i < ROPE_SEG_COUNT; i += 1) {
    pushSegment(world, {
      id: `${ownerId}-rope-${i}`,
      owner: ownerId,
      kind: 'rope',
      row: -1,
      localIndex: i,
      x,
      y: topY + 6 + SEG_SIZE * i,
      orientation: 'vertical',
      detached: false,
      cutTick: -1,
    });
  }
}

function buildRock(world, obj, row) {
  addRopeSegments(world, obj.id, obj.x, obj.y - 144);
  world.bodies.push({
    id: obj.id,
    type: 'rock',
    row,
    x: obj.x,
    ySub: toSub(obj.y - ROCK_START_OFFSET),
    startY: obj.y - ROCK_START_OFFSET,
    targetY: obj.y,
    w: ROCK_W,
    h: ROCK_H,
    vy: 0,
    released: false,
    landed: false,
    squashTicks: 0,
  });
  world.mechanisms.push({ id: obj.id, type: 'rock', row, x: obj.x, y: obj.y, ropeX: obj.x, released: false });
}

function buildBridge(world, obj, row) {
  const segs = [];
  const startX = obj.x - BRIDGE_W / 2 + SEG_SIZE / 2;
  for (let i = 0; i < BRIDGE_SEG_COUNT; i += 1) {
    segs.push(pushSegment(world, {
      id: `${obj.id}-b-${i}`,
      owner: obj.id,
      kind: 'bridge',
      row,
      localIndex: i,
      x: startX + SEG_SIZE * i,
      y: obj.y + 6,
      orientation: 'horizontal',
    }));
  }
  world.bridges.push({ id: obj.id, row, x: obj.x, y: obj.y, segments: segs });
}

function buildPulley(world, obj, row) {
  const side = obj.side >= 0 ? 1 : -1;
  const ropeX = obj.x + PULLEY_OFFSET_X * side;
  const wallSegs = addWallSegments(world, obj, 'pulleyWall', PULLEY_SEG_COUNT, true);
  addRopeSegments(world, obj.id, ropeX, obj.y - 144);
  world.mechanisms.push({
    id: obj.id,
    type: 'pulley',
    row,
    x: obj.x,
    y: obj.y,
    side,
    ropeX,
    weightSize: PULLEY_WEIGHT_SIZE,
    weightTopY: obj.y - PULLEY_WEIGHT_TOP_OFFSET,
    liftSub: 0,
    vy: 0,
    released: false,
    open: false,
    segments: wallSegs,
  });
}

export function buildObject(world, obj) {
  const row = rowIndexFromY(obj.y);
  if (obj.type === 'wall') addWallSegments(world, obj, 'wall', obj.count, true);
  else if (obj.type === 'rock') buildRock(world, obj, row);
  else if (obj.type === 'bridge') buildBridge(world, obj, row);
  else if (obj.type === 'pulley') buildPulley(world, obj, row);
  else if (obj.type === 'lock') world.mechanisms.push({ id: obj.id, type: 'lock', row, x: obj.x, y: obj.y, unlocked: false });
}
