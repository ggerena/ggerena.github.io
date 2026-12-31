import { clamp, idx, speedProfile } from './track.mjs';
import { stepCar } from './car-physics.mjs';
import { collideCars } from './collisions.mjs';
import { aiInput, lineInput } from './driver.mjs';

export { lineInput };

export const CARS = {
  terraz: {
    id: 'terraz', name: 'TERRAZ-7', handling: 'drift', shape: 'terraz',
    top: 73, accel: 13.5, aGrip: 17.5, aDrift: 27, followGrip: 13, followDrift: 2.6,
    yaw: 2.0, driftYaw: 1.6, driftLoss: 0.05, scrub: 0.9, driftKick: 1.4, liftDrift: true,
    color: [1.0, 0.8, 0.2], trim: [0.94, 0.93, 0.88],
    stats: { speed: 4, accel: 5, grip: 3, drift: 5 },
  },
  akasaka: {
    id: 'akasaka', name: 'AKASAKA GT', handling: 'grip', shape: 'akasaka',
    top: 75.5, accel: 12.6, aGrip: 21, aDrift: 24, followGrip: 13, followDrift: 3.4,
    yaw: 1.65, driftYaw: 1.35, driftLoss: 0.1, scrub: 0.8, driftKick: 1.3, liftDrift: false,
    color: [0.8, 0.07, 0.09], trim: [0.72, 0.74, 0.78],
    stats: { speed: 5, accel: 4, grip: 5, drift: 3 },
  },
};

export const RIVALS = [
  { id: 'miyabi', name: 'MIYABI R', base: 'terraz', skill: 0.87, bias: -2.2, color: [0.12, 0.22, 0.62], trim: [0.75, 0.77, 0.82] },
  { id: 'shiden', name: 'SHIDEN GT', base: 'akasaka', skill: 0.9, bias: 2.0, color: [0.08, 0.08, 0.1], trim: [0.82, 0.64, 0.22] },
  { id: 'kanto', name: 'KANTO SPEC', base: 'terraz', skill: 0.93, bias: 0.6, color: [0.92, 0.93, 0.95], trim: [0.1, 0.58, 0.34] },
];

export const LAPS = 3;
const H = 1 / 120;
const WALL_DECAY = 0.2;
const MIN_INPUT = 3;
const MAX_WALL = 8;
const GEAR_TOP = [0.2, 0.34, 0.47, 0.6, 0.73, 1.02];
const SLOTS = [
  { s: -14, d: -3.6 }, { s: -21, d: 3.6 }, { s: -28, d: -3.6 }, { s: -35, d: 3.6 },
];

function makeCar(tr, spec, opts) {
  const s0 = opts.s0;
  const i = idx(tr, Math.round(s0 / tr.ds));
  const x = tr.x[i] + tr.rx[i] * opts.d0;
  const z = tr.z[i] + tr.rz[i] * opts.d0;
  const h = tr.head[i];
  return {
    id: opts.id, name: opts.name, spec, isPlayer: !!opts.isPlayer, ai: opts.ai || null,
    color: opts.color || spec.color, trim: opts.trim || spec.trim,
    x, z, y: tr.y[i], h, phi: h, v: 0, omega: 0, steer: 0,
    drift: false, driftDir: 0, driftT: 0, slip: 0, vslip: 0, prevThr: 0, prevBrk: 0, liftT: 0, brkBuf: 0, brkT: 0,
    wallT: 0, onWall: false, lapInput: 0, lapWall: 0, lapValid: [],
    si: i, s: (s0 % tr.length + tr.length) % tr.length, d: opts.d0, sPrev: (s0 % tr.length + tr.length) % tr.length,
    progress: s0 > tr.length / 2 ? s0 - tr.length : s0,
    lapsDone: 0, lapStart: 0, lapTimes: [], finished: false, finishTime: 0, finishOrder: 0,
    gear: 1, rpm: 900, wallHit: 0, wrongT: 0, stuckT: 0, throttle: 0, brake: 0, pos: 1,
  };
}

function makeRival(tr, r, slot) {
  const spec = CARS[r.base];
  return makeCar(tr, spec, {
    id: r.id, name: r.name, color: r.color, trim: r.trim, s0: tr.length + slot.s, d0: slot.d,
    ai: { skill: r.skill, bias: r.bias, profile: speedProfile(tr, spec.aGrip * 1.08, 12, spec.top), shift: 0 },
  });
}

function isAhead(o, c) {
  if (o.finished) return !c.finished || o.finishOrder < c.finishOrder;
  return !c.finished && o.progress > c.progress;
}

function rankCars(cars) {
  for (const c of cars) c.pos = 1 + cars.filter(o => o !== c && isAhead(o, c)).length;
}

function finishCar(state, c) {
  c.finished = true;
  c.finishTime = state.raceTime;
  c.finishOrder = ++state.finishCount;
  if (c.isPlayer) state.events.push({ type: 'finish', time: c.finishTime, order: c.finishOrder });
  else state.lastRivalFinish = state.raceTime;
}

function completeLap(state, c, done) {
  const { laps } = state;
  c.lapsDone = done;
  const lt = state.raceTime - c.lapStart;
  c.lapTimes.push(lt);
  c.lapValid.push(c.lapInput >= MIN_INPUT && c.lapWall <= MAX_WALL);
  c.lapInput = 0; c.lapWall = 0;
  c.lapStart = state.raceTime;
  if (done >= laps) finishCar(state, c);
  else if (c.isPlayer) state.events.push({ type: 'lap', lap: done + 1, time: lt, final: done + 1 === laps });
}

function advance(tr, c) {
  const L = tr.length;
  if (c.onWall) { c.wallT += H; c.lapWall += H; } else c.wallT = Math.max(0, c.wallT - H * WALL_DECAY);
  c.onWall = false;
  let ds = c.s - c.sPrev;
  if (ds < -L / 2) ds += L; else if (ds > L / 2) ds -= L;
  c.progress += ds;
  c.sPrev = c.s;
  c.y = tr.y[c.si];
}

function respawn(tr, c) {
  const i = c.si;
  c.x = tr.x[i] + tr.rx[i] * tr.line[i];
  c.z = tr.z[i] + tr.rz[i] * tr.line[i];
  c.h = tr.head[i]; c.phi = c.h; c.v = 6; c.omega = 0; c.drift = false; c.stuckT = 0; c.wrongT = 0;
}

function checkStuck(tr, state, c) {
  const fwd = Math.cos(c.h - tr.head[c.si]);
  if (fwd < -0.3 && Math.abs(c.v) > 2) c.wrongT += H; else c.wrongT = Math.max(0, c.wrongT - H * 2);
  if (Math.abs(c.v) < 2.5 && !c.finished && state.phase === 'race') c.stuckT += H; else c.stuckT = 0;
  if (c.ai && c.stuckT > 2.5) respawn(tr, c);
}

function updateGear(c) {
  const gv = Math.max(0, Math.abs(c.v)) / c.spec.top;
  let g = 0;
  while (g < 5 && gv > GEAR_TOP[g]) g++;
  c.gear = g + 1;
  c.rpm = clamp(8000 * gv / GEAR_TOP[g], 950, 8200);
}

function trackProgress(tr, state, c) {
  advance(tr, c);
  const done = Math.max(0, Math.floor(c.progress / tr.length));
  if (!c.finished && done > c.lapsDone) completeLap(state, c, done);
  checkStuck(tr, state, c);
  updateGear(c);
}

function winGap(state) {
  const { cars, player: p } = state;
  const next = cars.find(c => c.finishOrder === 2);
  if (next) return { gap: next.finishTime - p.finishTime, gapM: 0 };
  const second = cars.filter(c => !c.isPlayer).reduce((a, b) => (b.progress > a.progress ? b : a));
  const gapM = Math.max(0, p.progress - second.progress);
  return { gap: gapM / Math.max(20, second.progress / Math.max(1, state.raceTime)), gapM };
}

function finishGap(state) {
  const { cars, player: p } = state;
  if (p.finishOrder === 1) return winGap(state);
  const winner = cars.find(c => c.finishOrder === 1);
  return { gap: winner ? p.finishTime - winner.finishTime : 0, gapM: 0 };
}

function makeResult(state, dnf) {
  const { cars, player: p } = state;
  const pos = dnf ? cars.length : p.finishOrder;
  const best = p.lapTimes.length ? Math.min(...p.lapTimes) : 0;
  const valid = p.lapTimes.filter((_, k) => p.lapValid[k]);
  const record = !dnf && valid.length ? Math.min(...valid) : 0;
  const { gap, gapM } = dnf ? { gap: 0, gapM: 0 } : finishGap(state);
  return { dnf, pos, time: dnf ? 0 : p.finishTime, best, record, gap, gapM, laps: p.lapTimes.slice(), valid: p.lapValid.slice() };
}

function stepCountdown(state, inp) {
  state.countdown -= H;
  const n = Math.ceil(state.countdown);
  if (n < state.lastCount && n > 0) { state.lastCount = n; state.events.push({ type: 'count', n }); }
  if (state.countdown <= 0) { state.phase = 'race'; state.events.push({ type: 'go' }); }
  for (const c of state.cars) c.rpm = c.isPlayer ? 950 + (inp.throttle || 0) * 5500 : 1800;
}

function checkFinish(state) {
  const allRivals = state.cars.every(c => c.isPlayer || c.finished);
  if (state.player.finished) {
    state.phase = 'finish';
    state.result = makeResult(state, false);
  } else if ((allRivals && state.raceTime - state.lastRivalFinish > 45) || state.raceTime > 900) {
    state.phase = 'finish';
    state.result = makeResult(state, true);
    state.events.push({ type: 'dnf' });
  }
}

export function createRace({ track, playerCar = 'terraz', laps = LAPS, rivals = RIVALS } = {}) {
  const tr = track;
  const cars = rivals.slice(0, 3).map((r, k) => makeRival(tr, r, SLOTS[k]));
  const pspec = CARS[playerCar] || CARS.terraz;
  const player = makeCar(tr, pspec, { id: 'player', name: pspec.name, isPlayer: true, s0: tr.length + SLOTS[3].s, d0: SLOTS[3].d });
  cars.push(player);
  const state = {
    phase: 'countdown', time: 0, countdown: 3, raceTime: 0, laps, cars, player, finishCount: 0,
    lastRivalFinish: 0, result: null, events: [], lastCount: 4,
  };
  let acc = 0;
  rankCars(cars);
  const coolProfile = speedProfile(tr, 15, 12, 30);

  function finishedInput(c) {
    const r = lineInput(tr, c, c.ai ? c.ai.profile : coolProfile, 1, 0);
    return { throttle: c.v < 22 ? 0.5 : 0, brake: 0, steer: r.steer };
  }

  function carInput(c, inp) {
    if (c.finished) return finishedInput(c);
    if (c.ai) return aiInput(tr, c, cars);
    if (Math.abs(inp.steer || 0) > 0.3 || (inp.brake || 0) > 0.5) c.lapInput += H;
    return inp;
  }

  function step(inp) {
    if (state.phase === 'countdown') { stepCountdown(state, inp); return; }
    if (state.phase !== 'race' && state.phase !== 'finish') return;
    state.raceTime += H;
    for (const c of cars) stepCar(tr, c, carInput(c, inp), H);
    collideCars(tr, cars, H);
    for (const c of cars) trackProgress(tr, state, c);
    rankCars(cars);
    if (state.phase === 'race') checkFinish(state);
  }

  return {
    state, track: tr,
    update(dt, inp = {}) {
      state.events = [];
      for (const c of state.cars) c.wallHit = 0;
      state.time += dt;
      acc += Math.min(dt, 0.1);
      while (acc >= H) { acc -= H; step(inp); }
      return state.events;
    },
    respawnPlayer() { respawn(tr, player); },
  };
}

export function isNewRecord(result, prev) {
  return !!result && !result.dnf && result.record > 0 && (!(prev > 0) || result.record < prev);
}

export function autopilot(race, opts = {}) {
  const c = race.state.player;
  if (!opts.profile) opts.profile = speedProfile(race.track, c.spec.aGrip * (opts.grip || 1.05), 12, c.spec.top);
  return lineInput(race.track, c, opts.profile, opts.skill || 1, opts.bias || 0);
}
