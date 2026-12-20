import {
  GRAVITY_SUB,
  MAX_FALL_SUB,
  PULLEY_MAX_LIFT,
  toSub,
} from './rules.mjs';

function updateRopesAndSupports(world, events) {
  for (let i = 0; i < world.mechanisms.length; i += 1) {
    const mech = world.mechanisms[i];
    if (mech.type !== 'rock' && mech.type !== 'pulley') continue;
    if (mech.released) continue;
    if (!world.cutRopeOwners.has(mech.id)) continue;

    mech.released = true;
    events.push({ type: 'ropeCut', id: mech.id, kind: mech.type, x: mech.ropeX, y: mech.y });

    for (let j = 0; j < world.segments.length; j += 1) {
      const seg = world.segments[j];
      if (seg.owner === mech.id && seg.kind === 'rope' && seg.active && !seg.detached) {
        seg.detached = true;
        seg.cutTick = world.tick;
      }
    }

    if (mech.type === 'rock') {
      const body = world.bodies.find((b) => b.id === mech.id);
      if (body) body.released = true;
    } else if (mech.type === 'pulley') {
      events.push({ type: 'pulleyStart', id: mech.id, x: mech.x, y: mech.y });
    }
  }
}

function updateRocks(world, events) {
  for (let i = 0; i < world.bodies.length; i += 1) {
    const body = world.bodies[i];
    if (!body.released || body.landed) continue;
    body.vy = Math.min(body.vy + GRAVITY_SUB, MAX_FALL_SUB);
    body.ySub += body.vy;
    const targetSub = toSub(body.targetY);
    if (body.ySub >= targetSub) {
      body.ySub = targetSub;
      body.vy = 0;
      body.landed = true;
      body.squashTicks = 4;
      events.push({ type: 'rockLanded', id: body.id, x: body.x, y: body.targetY });
    }
  }
}

function updatePulleys(world, events) {
  const maxLiftSub = toSub(PULLEY_MAX_LIFT);
  for (let i = 0; i < world.mechanisms.length; i += 1) {
    const mech = world.mechanisms[i];
    if (mech.type !== 'pulley' || !mech.released || mech.open) continue;
    mech.vy = Math.min(mech.vy + GRAVITY_SUB, MAX_FALL_SUB);
    mech.liftSub += mech.vy;
    if (mech.liftSub >= maxLiftSub) {
      mech.liftSub = maxLiftSub;
      mech.vy = 0;
      mech.open = true;
      events.push({ type: 'pulleyOpened', id: mech.id, x: mech.x, y: mech.y });
    }
  }
}

export function updateMechanisms(world, events) {
  updateRopesAndSupports(world, events);
  updateRocks(world, events);
  updatePulleys(world, events);
}

export function updateTimers(world) {
  if (world.metalCooldown > 0) world.metalCooldown -= 1;
  for (let i = 0; i < world.bodies.length; i += 1) {
    if (world.bodies[i].squashTicks > 0) world.bodies[i].squashTicks -= 1;
  }
}
