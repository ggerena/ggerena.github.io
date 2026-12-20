import { addDoodleSegments, addSpikeSegments, addWallSegments, rowIndexFromY } from './build.mjs';
import {
  DOG_CATCH_DIST,
  DOG_HOME_X,
  DOG_HOME_Y,
  DOG_SHARPEN_LEN,
  DOG_SHARPEN_TICKS,
  DOG_SPEED,
  INK_HALF_W,
  INK_HEIGHT,
  PENCIL_DRAW_TICKS,
  PENCIL_FEAR_DIST,
  PENCIL_FLY_TICKS,
  PENCIL_HOVER_DY,
  PENCIL_REST_X,
  PENCIL_REST_Y,
  PENCIL_SEG_COST,
  PENCIL_STUB_LEN,
  PENCIL_STUN_TICKS,
  REDRAW_SAFE_DIST,
  ROWS,
  SEG_SIZE,
  fromSub,
} from './rules.mjs';

export function createPencil(level) {
  return {
    x: PENCIL_REST_X,
    y: PENCIL_REST_Y,
    length: level.pencilLen,
    startLength: level.pencilLen,
    state: 'idle',
    ticks: 0,
    plan: null,
    fromX: PENCIL_REST_X,
    fromY: PENCIL_REST_Y,
    toX: PENCIL_REST_X,
    toY: PENCIL_REST_Y,
    uses: {},
    closed: {},
    ko: false,
    hop: 0,
  };
}

export function createDog(level) {
  if (!level.dogCharges) return null;
  return { charges: level.dogCharges, maxCharges: level.dogCharges, state: 'home', x: DOG_HOME_X, y: DOG_HOME_Y, ticks: 0 };
}

function ownerSegments(world, owner) {
  return world.segments.filter((s) => s.owner === owner && s.kind !== 'rope');
}

function segmentsBox(segs) {
  let l = Infinity;
  let r = -Infinity;
  let t = Infinity;
  let b = -Infinity;
  for (const s of segs) {
    l = Math.min(l, s.x - SEG_SIZE / 2);
    r = Math.max(r, s.x + SEG_SIZE / 2);
    t = Math.min(t, s.y - SEG_SIZE / 2);
    b = Math.max(b, s.y + SEG_SIZE / 2);
  }
  return { l, r, t, b };
}

export function planFootprint(world, plan) {
  const d = plan.draw;
  const row = d.type === 'restore' ? targetRow(world, d.target) : d.type === 'doodle' ? -1 : rowIndexFromY(d.y);
  if (d.type === 'wall') return { l: d.x - 6, r: d.x + 6, t: d.y - SEG_SIZE * d.count, b: d.y, row };
  if (d.type === 'spikes') return { l: d.x - 46, r: d.x + 46, t: d.y - 24, b: d.y, row };
  if (d.type === 'doodle') {
    const half = (d.count * SEG_SIZE) / 2;
    const x = planAnchorX(world, plan);
    return { l: x - half, r: x + half, t: d.y - 10, b: d.y + 10, row };
  }
  const box = segmentsBox(ownerSegments(world, d.target));
  return { ...box, row };
}

function targetRow(world, owner) {
  const seg = world.segments.find((s) => s.owner === owner && s.row >= 0);
  return seg ? seg.row : -1;
}

function inkPassedX(world, row, x) {
  const { ink } = world;
  if (ink.row !== row) return ink.row > row;
  if (ink.state === 'transfer') return true;
  const inkX = fromSub(ink.x);
  return ROWS[row].dir > 0 ? inkX >= x : inkX <= x;
}

function isOpened(world, owner) {
  const segs = ownerSegments(world, owner);
  if (segs.length === 0) return false;
  const s0 = segs.find((s) => s.localIndex === 0);
  const s1 = segs.find((s) => s.localIndex === 1);
  return Boolean(s0 && s1 && !s0.active && !s1.active);
}

function restoreAllowed(world, owner) {
  const row = targetRow(world, owner);
  if (row < 0) return false;
  const { ink } = world;
  if (ink.row > row) return false;
  if (ink.row < row) return true;
  const seg = ownerSegments(world, owner)[0];
  const inkX = fromSub(ink.x);
  const passed = ROWS[row].dir > 0 ? inkX > seg.x + INK_HALF_W : inkX < seg.x - INK_HALF_W;
  return !passed && Math.abs(inkX - seg.x) > REDRAW_SAFE_DIST;
}

function planCost(world, plan) {
  const d = plan.draw;
  if (d.type === 'wall' || d.type === 'doodle') return d.count * PENCIL_SEG_COST;
  if (d.type === 'spikes') return 4 * PENCIL_SEG_COST;
  return ownerSegments(world, d.target).filter((s) => !s.active).length * PENCIL_SEG_COST;
}

function planReady(world, plan) {
  const p = world.pencil;
  if (p.closed[plan.id] || (p.uses[plan.id] || 0) >= (plan.repeat || 1)) return false;
  if (plan.when.opened) return isOpened(world, plan.when.opened) && restoreAllowed(world, plan.when.opened);
  return inkPassedX(world, plan.when.row, plan.when.x);
}

function hoverPoint(fp) {
  return { x: Math.max(40, Math.min(350, (fp.l + fp.r) / 2 + 14)), y: Math.max(36, fp.t - PENCIL_HOVER_DY) };
}

function startPlan(world, plan, events) {
  const p = world.pencil;
  const fp = planFootprint(world, plan);
  const to = hoverPoint(fp);
  p.plan = plan;
  p.state = 'fly';
  p.ticks = 0;
  p.fromX = p.x;
  p.fromY = p.y;
  p.toX = to.x;
  p.toY = to.y;
  events.push({ type: 'pencilFly', id: plan.id, x: to.x, y: to.y });
}

function inkBox(world) {
  const x = fromSub(world.ink.x);
  const y = fromSub(world.ink.y);
  return { l: x - INK_HALF_W, r: x + INK_HALF_W, t: y - INK_HEIGHT, b: y };
}

function overlapsInk(world, fp) {
  if (fp.row !== world.ink.row) return false;
  const box = inkBox(world);
  return box.l < fp.r + 2 && box.r > fp.l - 2 && box.t < fp.b && box.b > fp.t;
}

function planAnchorX(world, plan) {
  const uses = world.pencil.uses[plan.id] || 0;
  return plan.draw.x + (plan.draw.stepX || 0) * uses;
}

function materialize(world, plan) {
  const d = plan.draw;
  const uses = world.pencil.uses[plan.id] || 0;
  const id = uses ? `${plan.id}-${uses}` : plan.id;
  const x = planAnchorX(world, plan);
  if (d.type === 'wall') addWallSegments(world, { id, x, y: d.y }, 'wall', d.count, true);
  else if (d.type === 'spikes') addSpikeSegments(world, { id, x, y: d.y });
  else if (d.type === 'doodle') addDoodleSegments(world, { id, x, y: d.y, shape: d.shape, count: d.count });
  else for (const s of ownerSegments(world, d.target)) s.active = true;
}

function spendLength(world, amount, events) {
  const p = world.pencil;
  p.length = Math.max(PENCIL_STUB_LEN, p.length - amount);
  if (p.length > PENCIL_STUB_LEN || p.ko) return;
  p.ko = true;
  p.state = 'ko';
  p.plan = null;
  events.push({ type: 'pencilKO', x: p.x, y: p.y });
  for (const m of world.mechanisms) {
    if (m.type !== 'lock' || m.unlocked) continue;
    m.unlocked = true;
    events.push({ type: 'lockOpened', id: m.id, x: m.x, y: m.y });
  }
}

function endPlan(world, used) {
  const p = world.pencil;
  if (p.plan && used) p.uses[p.plan.id] = (p.uses[p.plan.id] || 0) + 1;
  p.plan = null;
  if (p.state !== 'ko') p.state = 'idle';
  p.ticks = 0;
}

function finishDrawing(world, events) {
  const p = world.pencil;
  const plan = p.plan;
  const fp = planFootprint(world, plan);
  if (overlapsInk(world, fp)) {
    events.push({ type: 'pencilCancel', id: plan.id, x: p.x, y: p.y });
    endPlan(world, true);
    return;
  }
  const cost = planCost(world, plan);
  materialize(world, plan);
  events.push({ type: 'pencilDrew', id: plan.id, kind: plan.draw.type, x: (fp.l + fp.r) / 2, y: fp.t, cost });
  endPlan(world, true);
  spendLength(world, cost, events);
}

function updateDrawing(world, events) {
  const p = world.pencil;
  const plan = p.plan;
  if (plan.draw.type === 'restore' && !restoreAllowed(world, plan.draw.target)) {
    p.closed[plan.id] = true;
    events.push({ type: 'pencilCancel', id: plan.id, x: p.x, y: p.y });
    endPlan(world, false);
    return;
  }
  p.ticks += 1;
  if (p.ticks >= PENCIL_DRAW_TICKS) finishDrawing(world, events);
}

function driftToRest(p) {
  const dx = PENCIL_REST_X - p.x;
  const dy = PENCIL_REST_Y - p.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return;
  const k = Math.min(1, 1.2 / dist);
  p.x += dx * k;
  p.y += dy * k;
}

function pickPlan(world, plans, events) {
  for (const plan of plans) {
    if (!planReady(world, plan)) continue;
    if (planCost(world, plan) <= 0) continue;
    startPlan(world, plan, events);
    return;
  }
  driftToRest(world.pencil);
}

export function updatePencil(world, plans, events) {
  const p = world.pencil;
  if (p.hop > 0) p.hop -= 1;
  if (p.state === 'ko') return;
  if (p.state === 'stunned') {
    p.ticks -= 1;
    if (p.ticks <= 0) p.state = 'idle';
    return;
  }
  if (p.state === 'idle') {
    pickPlan(world, plans, events);
    return;
  }
  if (p.state === 'fly') {
    p.ticks += 1;
    const k = Math.min(1, p.ticks / PENCIL_FLY_TICKS);
    const ease = k * k * (3 - 2 * k);
    p.x = p.fromX + (p.toX - p.fromX) * ease;
    p.y = p.fromY + (p.toY - p.fromY) * ease;
    if (k >= 1) {
      p.state = 'draw';
      p.ticks = 0;
      events.push({ type: 'pencilWarn', id: p.plan.id, x: p.x, y: p.y });
    }
    return;
  }
  updateDrawing(world, events);
}

export function isPencilThreatAhead(world) {
  const p = world.pencil;
  if (p.state !== 'draw' || !p.plan || p.plan.draw.type === 'restore') return false;
  const fp = planFootprint(world, p.plan);
  if (fp.row !== world.ink.row) return false;
  const inkX = fromSub(world.ink.x);
  const dir = world.ink.direction;
  const near = dir > 0 ? inkX + INK_HALF_W : inkX - INK_HALF_W - PENCIL_FEAR_DIST;
  const far = dir > 0 ? inkX + INK_HALF_W + PENCIL_FEAR_DIST : inkX - INK_HALF_W;
  return fp.r > near && fp.l < far;
}

export function isPencilBusy(world) {
  const s = world.pencil.state;
  return s === 'fly' || s === 'draw';
}

export function summonDog(world, events) {
  const dog = world.dog;
  if (!dog || dog.state !== 'home' || dog.charges <= 0 || world.pencil.ko) return false;
  dog.charges -= 1;
  dog.state = 'run';
  dog.ticks = 0;
  events.push({ type: 'dogSummon', x: dog.x, y: dog.y, chargesLeft: dog.charges });
  return true;
}

function moveToward(dog, tx, ty) {
  const dx = tx - dog.x;
  const dy = ty - dog.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= DOG_SPEED) {
    dog.x = tx;
    dog.y = ty;
    return 0;
  }
  dog.x += (dx / dist) * DOG_SPEED;
  dog.y += (dy / dist) * DOG_SPEED;
  return dist - DOG_SPEED;
}

function catchPencil(world, events) {
  const p = world.pencil;
  const dog = world.dog;
  const caught = p.state === 'fly' || p.state === 'draw';
  if (!caught) {
    p.hop = 30;
    events.push({ type: 'pencilDodge', x: p.x, y: p.y });
    dog.state = 'back';
    return;
  }
  events.push({ type: 'pencilCaught', id: p.plan ? p.plan.id : null, x: p.x, y: p.y });
  endPlan(world, true);
  p.state = 'stunned';
  p.ticks = PENCIL_STUN_TICKS;
  dog.state = 'sharpen';
  dog.ticks = 0;
  spendLength(world, DOG_SHARPEN_LEN, events);
}

export function updateDog(world) {
  const dog = world.dog;
  const events = [];
  if (!dog || dog.state === 'home') return events;
  dog.ticks += 1;
  if (dog.state === 'run') {
    const left = moveToward(dog, world.pencil.x - 10, world.pencil.y + 10);
    if (left <= DOG_CATCH_DIST) catchPencil(world, events);
    else if (dog.ticks > 240) dog.state = 'back';
  } else if (dog.state === 'sharpen') {
    if (dog.ticks >= DOG_SHARPEN_TICKS) dog.state = 'back';
  } else if (dog.state === 'back' && moveToward(dog, DOG_HOME_X, DOG_HOME_Y) <= 0) {
    dog.state = 'home';
    dog.ticks = 0;
  }
  return events;
}
