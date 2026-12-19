import { processCommands } from './erase.mjs';
import { updateMechanisms, updateTimers } from './mechanisms.mjs';
import { checkHazards, moveInk } from './physics.mjs';
import {
  BRIDGE_SEG_COUNT,
  BRIDGE_W,
  DOG_START_X,
  DOG_TRACK_Y,
  LIMIT_TICKS,
  PENCIL_BASE_LEN,
  PENCIL_ESCAPE_START_X,
  PULLEY_OFFSET_X,
  PULLEY_SEG_COUNT,
  PULLEY_WEIGHT_SIZE,
  PULLEY_WEIGHT_TOP_OFFSET,
  REDRAW_MAX_CHARGES,
  ROCK_H,
  ROCK_START_OFFSET,
  ROCK_W,
  ROPE_SEG_COUNT,
  ROWS,
  SEG_SIZE,
  SPIKE_OFFSETS,
  createRng,
  getPercent,
  getStars,
  toSub,
} from './rules.mjs';

function rowIndexFromY(y) {
  const row = ROWS.find((r) => r.y === y);
  return row ? row.index : -1;
}

function addWallSegments(world, obj, kind, count) {
  const segs = [];
  const row = rowIndexFromY(obj.y);
  for (let i = 0; i < count; i += 1) {
    const seg = {
      id: `${obj.id}-${i}`,
      owner: obj.id,
      kind,
      row,
      localIndex: i,
      x: obj.x,
      y: obj.y - 6 - SEG_SIZE * i,
      orientation: 'vertical',
      active: true,
      cost: SEG_SIZE,
    };
    world.segments.push(seg);
    segs.push(seg);
  }
  return segs;
}

function addRopeSegments(world, ownerId, x, topY) {
  const segs = [];
  for (let i = 0; i < ROPE_SEG_COUNT; i += 1) {
    const seg = {
      id: `${ownerId}-rope-${i}`,
      owner: ownerId,
      kind: 'rope',
      row: -1,
      localIndex: i,
      x,
      y: topY + 6 + SEG_SIZE * i,
      orientation: 'vertical',
      active: true,
      detached: false,
      cutTick: -1,
      cost: SEG_SIZE,
    };
    world.segments.push(seg);
    segs.push(seg);
  }
  return segs;
}

function buildObject(world, obj) {
  const row = rowIndexFromY(obj.y);
  if (obj.type === 'wall') {
    addWallSegments(world, obj, 'wall', obj.count);
    return;
  }
  if (obj.type === 'rock') {
    const ropeTop = obj.y - 144;
    addRopeSegments(world, obj.id, obj.x, ropeTop);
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
    world.mechanisms.push({
      id: obj.id,
      type: 'rock',
      row,
      x: obj.x,
      y: obj.y,
      ropeX: obj.x,
      released: false,
    });
    return;
  }
  if (obj.type === 'bridge') {
    const segs = [];
    const startX = obj.x - BRIDGE_W / 2 + SEG_SIZE / 2;
    for (let i = 0; i < BRIDGE_SEG_COUNT; i += 1) {
      const seg = {
        id: `${obj.id}-b-${i}`,
        owner: obj.id,
        kind: 'bridge',
        row,
        localIndex: i,
        x: startX + SEG_SIZE * i,
        y: obj.y + 6,
        orientation: 'horizontal',
        active: true,
        cost: SEG_SIZE,
      };
      world.segments.push(seg);
      segs.push(seg);
    }
    world.bridges.push({ id: obj.id, row, x: obj.x, y: obj.y, segments: segs });
    for (let i = 0; i < SPIKE_OFFSETS.length; i += 1) {
      world.segments.push({
        id: `${obj.id}-s-${i}`,
        owner: obj.id,
        kind: 'spike',
        row,
        localIndex: i,
        x: obj.x + SPIKE_OFFSETS[i],
        y: obj.y - 24,
        orientation: 'point',
        active: true,
        cost: SEG_SIZE,
      });
    }
    return;
  }
  if (obj.type === 'pulley') {
    const side = obj.side >= 0 ? 1 : -1;
    const ropeX = obj.x + PULLEY_OFFSET_X * side;
    const wallSegs = addWallSegments(world, obj, 'pulleyWall', PULLEY_SEG_COUNT);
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
    return;
  }
  if (obj.type === 'redraw') {
    const segs = addWallSegments(world, obj, 'redraw', PULLEY_SEG_COUNT);
    world.mechanisms.push({
      id: obj.id,
      type: 'redraw',
      row,
      x: obj.x,
      y: obj.y,
      charges: REDRAW_MAX_CHARGES,
      maxCharges: REDRAW_MAX_CHARGES,
      warningTicks: 0,
      disabled: false,
      segments: segs,
    });
    return;
  }
  if (obj.type === 'kennel') {
    const segs = addWallSegments(world, obj, 'kennel', 4);
    world.mechanisms.push({
      id: obj.id,
      type: 'kennel',
      row: -1,
      x: obj.x,
      y: obj.y,
      segments: segs,
    });
    world.dog = {
      x: toSub(DOG_START_X),
      y: DOG_TRACK_Y,
      released: false,
      captured: false,
      phase: 'locked',
      phaseTicks: 0,
    };
    return;
  }
  if (obj.type === 'lock') {
    world.mechanisms.push({
      id: obj.id,
      type: 'lock',
      row,
      x: obj.x,
      y: obj.y,
      unlocked: false,
    });
  }
}

export function createWorld(level, seed = 1) {
  const hasDog = level.objects.some((o) => o.type === 'kennel');
  const world = {
    levelId: level.id,
    titleKey: level.titleKey,
    status: 'playing',
    tick: 0,
    limitTicks: level.limitTicks || LIMIT_TICKS,
    budget: level.budget,
    remaining: level.budget,
    erasedCount: 0,
    bridgeErasedCount: 0,
    seed,
    rng: createRng(seed),
    ink: {
      x: toSub(ROWS[0].startX),
      y: toSub(ROWS[0].y),
      row: 0,
      direction: 1,
      vy: 0,
      state: 'walk',
      waitTicks: 0,
      stepTicks: 0,
      blockedBy: null,
      blockedOwner: null,
    },
    pointer: {
      active: false,
      hasPrev: false,
      x: 0,
      y: 0,
      prevX: 0,
      prevY: 0,
      subX: 0,
      subY: 0,
    },
    segments: [],
    bodies: [],
    bridges: [],
    mechanisms: [],
    cutRopeOwners: new Set(),
    tunnelsUsed: new Set(),
    pencil: {
      xSub: toSub(hasDog ? PENCIL_ESCAPE_START_X : 332),
      y: hasDog ? DOG_TRACK_Y : 100,
      length: PENCIL_BASE_LEN,
      shrinkCount: 0,
      mood: 'smug',
      escaping: false,
      sharpened: false,
      actionTicks: 0,
    },
    dog: null,
    metalCooldown: 0,
    result: null,
  };

  for (let i = 0; i < level.objects.length; i += 1) {
    buildObject(world, level.objects[i]);
  }
  return world;
}

function finalizeWin(world, events) {
  const stars = getStars(world.remaining, world.budget);
  const pct = getPercent(world.remaining, world.budget);
  world.status = 'won';
  world.ink.state = 'home';
  world.result = {
    outcome: 'win',
    reason: world.remaining === 0 ? 'zeroWin' : 'home',
    remaining: world.remaining,
    budget: world.budget,
    percent: pct,
    stars,
    tick: world.tick,
  };
  events.push({ type: 'win', remaining: world.remaining, stars, percent: pct });
}

function finalizeLoss(world, reason, events) {
  world.status = 'lost';
  if (reason === 'spike') world.ink.state = 'spiked';
  else if (reason === 'rock') world.ink.state = 'squashed';
  world.result = {
    outcome: 'loss',
    reason,
    remaining: world.remaining,
    budget: world.budget,
    percent: getPercent(world.remaining, world.budget),
    stars: 0,
    tick: world.tick,
  };
  events.push({ type: 'loss', reason, remaining: world.remaining });
}

function hasActiveMotion(world) {
  for (let i = 0; i < world.bodies.length; i += 1) {
    if (world.bodies[i].released && !world.bodies[i].landed) return true;
  }
  for (let i = 0; i < world.mechanisms.length; i += 1) {
    const m = world.mechanisms[i];
    if (m.type === 'pulley' && m.released && !m.open) return true;
  }
  return Boolean(world.dog && world.dog.released && !world.dog.captured);
}

function shouldFailOutOfEraser(world) {
  if (world.remaining > 0) return false;
  if (world.ink.state !== 'wait' && world.ink.state !== 'worried') return false;
  if (hasActiveMotion(world)) return false;
  return true;
}

export function stepWorld(world, commands = []) {
  const events = [];
  if (world.status !== 'playing') return events;

  processCommands(world, commands, events);
  updateMechanisms(world, events);
  updateTimers(world);

  const hazard = checkHazards(world);
  if (hazard) {
    finalizeLoss(world, hazard, events);
    return events;
  }

  const moveOutcome = moveInk(world, events);
  if (moveOutcome && moveOutcome.fail) {
    finalizeLoss(world, moveOutcome.fail, events);
    return events;
  }
  if (moveOutcome && moveOutcome.win) {
    finalizeWin(world, events);
    return events;
  }

  const postHazard = checkHazards(world);
  if (postHazard) {
    finalizeLoss(world, postHazard, events);
    return events;
  }

  if (shouldFailOutOfEraser(world)) {
    finalizeLoss(world, 'outOfEraser', events);
    return events;
  }

  world.tick += 1;
  if (world.tick >= world.limitTicks) {
    finalizeLoss(world, 'timeout', events);
  }

  return events;
}

export function getResult(world) {
  return world.result;
}
