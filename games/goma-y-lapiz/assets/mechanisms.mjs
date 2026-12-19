import {
  DOG_CAPTURE_DIST,
  DOG_SHARPEN_TICKS,
  DOG_SPEED_SUB,
  DOG_WAG_TICKS,
  GRAVITY_SUB,
  INK_HALF_W,
  MAX_FALL_SUB,
  PENCIL_BASE_LEN,
  PENCIL_ESCAPE_END_X,
  PENCIL_ESCAPE_SPEED_SUB,
  PENCIL_SHRINK,
  PENCIL_STUB_LEN,
  PULLEY_MAX_LIFT,
  REDRAW_SAFE_DIST,
  REDRAW_WARN_TICKS,
  fromSub,
  toSub,
} from './rules.mjs';

function isBottomOpeningReady(segs) {
  const s0 = segs.find((s) => s.localIndex === 0);
  const s1 = segs.find((s) => s.localIndex === 1);
  return Boolean(s0 && s1 && !s0.active && !s1.active);
}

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

function updateRedrawWalls(world, events) {
  const inkX = fromSub(world.ink.x);
  for (let i = 0; i < world.mechanisms.length; i += 1) {
    const mech = world.mechanisms[i];
    if (mech.type !== 'redraw' || mech.disabled) continue;

    const inSafeZone = world.ink.row === mech.row && Math.abs(inkX - mech.x) <= REDRAW_SAFE_DIST;
    const crossedPast = world.ink.row > mech.row || (world.ink.row === mech.row && inkX < mech.x - INK_HALF_W);

    if (crossedPast) {
      if (mech.warningTicks > 0) {
        events.push({ type: 'pencilCancel', id: mech.id, x: mech.x, y: mech.y });
      }
      mech.warningTicks = 0;
      mech.disabled = true;
      continue;
    }

    if (mech.warningTicks > 0) {
      if (inSafeZone) {
        mech.warningTicks = 0;
        mech.disabled = true;
        events.push({ type: 'pencilCancel', id: mech.id, x: mech.x, y: mech.y });
        continue;
      }
      mech.warningTicks += 1;
      if (mech.warningTicks >= REDRAW_WARN_TICKS) {
        mech.warningTicks = 0;
        mech.charges -= 1;
        for (let j = 0; j < mech.segments.length; j += 1) {
          mech.segments[j].active = true;
        }
        world.pencil.shrinkCount += 1;
        world.pencil.length = Math.max(PENCIL_STUB_LEN, PENCIL_BASE_LEN - world.pencil.shrinkCount * PENCIL_SHRINK);
        world.pencil.mood = mech.charges === 0 ? 'nervous' : 'smug';
        world.pencil.actionTicks = 60;
        events.push({
          type: 'pencilRedraw',
          id: mech.id,
          x: mech.x,
          y: mech.y,
          chargesLeft: mech.charges,
        });
        if (mech.charges <= 0) mech.disabled = true;
      }
      continue;
    }

    if (isBottomOpeningReady(mech.segments) && mech.charges > 0 && !inSafeZone) {
      mech.warningTicks = 1;
      world.pencil.mood = 'ready';
      events.push({ type: 'pencilWarn', id: mech.id, x: mech.x, y: mech.y });
    }
  }
}

function unlockLocks(world, events) {
  for (let i = 0; i < world.mechanisms.length; i += 1) {
    const mech = world.mechanisms[i];
    if (mech.type === 'lock' && !mech.unlocked) {
      mech.unlocked = true;
      events.push({ type: 'lockOpened', id: mech.id, x: mech.x, y: mech.y });
    }
  }
}

function updateDogAndPencil(world, events) {
  const { dog, pencil } = world;
  if (!dog) return;

  if (!dog.released) {
    const kennel = world.mechanisms.find((m) => m.type === 'kennel');
    if (kennel && isBottomOpeningReady(kennel.segments)) {
      dog.released = true;
      dog.phase = 'wag';
      dog.phaseTicks = 0;
      events.push({ type: 'dogReleased', x: fromSub(dog.x), y: dog.y });
    }
    return;
  }

  dog.phaseTicks += 1;
  if (dog.phase === 'wag') {
    if (dog.phaseTicks >= DOG_WAG_TICKS) {
      dog.phase = 'chase';
      dog.phaseTicks = 0;
      pencil.escaping = true;
      pencil.mood = 'panic';
      events.push({ type: 'dogBark', x: fromSub(dog.x), y: dog.y });
    }
    return;
  }

  if (dog.phase === 'chase') {
    const endSub = toSub(PENCIL_ESCAPE_END_X);
    dog.x = Math.min(endSub, dog.x + DOG_SPEED_SUB);
    pencil.xSub = Math.min(endSub, pencil.xSub + PENCIL_ESCAPE_SPEED_SUB);
    if (pencil.xSub - dog.x <= toSub(DOG_CAPTURE_DIST)) {
      dog.phase = 'sharpen';
      dog.phaseTicks = 0;
      pencil.escaping = false;
      events.push({ type: 'pencilCaught', x: fromSub(pencil.xSub), y: dog.y });
    }
    return;
  }

  if (dog.phase === 'sharpen' && dog.phaseTicks >= DOG_SHARPEN_TICKS) {
    dog.phase = 'sit';
    dog.captured = true;
    pencil.sharpened = true;
    pencil.length = PENCIL_STUB_LEN;
    pencil.mood = 'grumpy';
    unlockLocks(world, events);
  }
}

export function updateMechanisms(world, events) {
  updateRopesAndSupports(world, events);
  updateRedrawWalls(world, events);
  updateRocks(world, events);
  updatePulleys(world, events);
  updateDogAndPencil(world, events);
}

export function updateTimers(world) {
  if (world.metalCooldown > 0) world.metalCooldown -= 1;
  if (world.pencil.actionTicks > 0) world.pencil.actionTicks -= 1;
  for (let i = 0; i < world.bodies.length; i += 1) {
    if (world.bodies[i].squashTicks > 0) world.bodies[i].squashTicks -= 1;
  }
}
