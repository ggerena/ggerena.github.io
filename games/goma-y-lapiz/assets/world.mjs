import { buildObject } from './build.mjs';
import { processCommands } from './erase.mjs';
import { updateMechanisms, updateTimers } from './mechanisms.mjs';
import { createDog, createPencil, isPencilBusy, summonDog, updateDog, updatePencil } from './pencil.mjs';
import { checkHazards, moveInk } from './physics.mjs';
import { LIMIT_TICKS, ROWS, createRng, getPercent, fromSub, getStars, toSub } from './rules.mjs';

export function createWorld(level, seed = 1) {
  const world = {
    levelId: level.id,
    titleKey: level.titleKey,
    scenery: level.scenery,
    plans: level.plans || [],
    status: 'playing',
    tick: 0,
    limitTicks: level.limitTicks || LIMIT_TICKS,
    budget: level.budget,
    remaining: level.budget,
    erasedCount: 0,
    bridgeErasedCount: 0,
    doodleErasedCount: 0,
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
    pointer: { active: false, hasPrev: false, x: 0, y: 0, prevX: 0, prevY: 0, subX: 0, subY: 0 },
    segments: [],
    bodies: [],
    bridges: [],
    mechanisms: [],
    cutRopeOwners: new Set(),
    tunnelsUsed: new Set(),
    pencil: createPencil(level),
    dog: createDog(level),
    metalCooldown: 0,
    result: null,
  };
  for (const obj of level.objects) buildObject(world, obj);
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
    ko: world.pencil.ko,
    tick: world.tick,
  };
  events.push({ type: 'win', remaining: world.remaining, stars, percent: pct, ko: world.pencil.ko });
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
    ko: world.pencil.ko,
    tick: world.tick,
  };
  events.push({ type: 'loss', reason, remaining: world.remaining, x: fromSub(world.ink.x), y: fromSub(world.ink.y) });
}

function hasActiveMotion(world) {
  for (let i = 0; i < world.bodies.length; i += 1) {
    if (world.bodies[i].released && !world.bodies[i].landed) return true;
  }
  for (let i = 0; i < world.mechanisms.length; i += 1) {
    const m = world.mechanisms[i];
    if (m.type === 'pulley' && m.released && !m.open) return true;
  }
  if (isPencilBusy(world) || world.pencil.state === 'stunned') return true;
  return Boolean(world.dog && world.dog.state !== 'home');
}

function shouldFailOutOfEraser(world) {
  if (world.remaining > 0) return false;
  if (world.ink.state !== 'wait' && world.ink.state !== 'worried') return false;
  if (world.ink.blockedBy === 'pencil') return false;
  if (hasActiveMotion(world)) return false;
  return true;
}

export function stepWorld(world, commands = []) {
  const events = [];
  if (world.status !== 'playing') return events;

  const eraseCommands = [];
  for (const cmd of commands) {
    if (cmd && cmd.type === 'dog') summonDog(world, events);
    else eraseCommands.push(cmd);
  }
  processCommands(world, eraseCommands, events);
  updateMechanisms(world, events);
  updatePencil(world, world.plans, events);
  events.push(...updateDog(world));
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
