import { HALF_W, project, speedProfile, wrapAngle, idx } from './track.mjs';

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
const DRIFT_BUF = 0.14;
const DRIFT_ENTRY = 0.1;
const WALL_GRACE = 0.2;
const WALL_RAMP = 0.4;
const WALL_DRAG = 4;
const WALL_DECAY = 0.2;
const WALL_ALIGN = 0.9;
const MIN_INPUT = 3;
const MAX_WALL = 8;
const GEAR_TOP = [0.2, 0.34, 0.47, 0.6, 0.73, 1.02];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

const ease = u => u * u * (3 - 2 * u);

function driftEntry(c, st, dt) {
  if (c.driftT >= DRIFT_ENTRY) return 0;
  const part = ease(Math.min(1, (c.driftT + dt) / DRIFT_ENTRY)) - ease(c.driftT / DRIFT_ENTRY);
  return c.driftDir * c.spec.driftKick * (0.5 + 0.5 * Math.max(0, st * c.driftDir)) * part;
}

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

export function createRace({ track, playerCar = 'terraz', laps = LAPS, rivals = RIVALS } = {}) {
  const tr = track;
  const L = tr.length;
  const slots = [
    { s: -14, d: -3.6 }, { s: -21, d: 3.6 }, { s: -28, d: -3.6 }, { s: -35, d: 3.6 },
  ];
  const cars = [];
  rivals.slice(0, 3).forEach((r, k) => {
    const spec = CARS[r.base];
    cars.push(makeCar(tr, spec, {
      id: r.id, name: r.name, color: r.color, trim: r.trim, s0: L + slots[k].s, d0: slots[k].d,
      ai: { skill: r.skill, bias: r.bias, profile: speedProfile(tr, spec.aGrip * 1.08, 12, spec.top), shift: 0 },
    }));
  });
  const pspec = CARS[playerCar] || CARS.terraz;
  const player = makeCar(tr, pspec, { id: 'player', name: pspec.name, isPlayer: true, s0: L + slots[3].s, d0: slots[3].d });
  cars.push(player);
  const state = {
    phase: 'countdown', time: 0, countdown: 3, raceTime: 0, laps, cars, player, finishCount: 0,
    lastRivalFinish: 0, result: null, events: [], lastCount: 4,
  };
  let acc = 0;
  rankCars();
  const coolProfile = speedProfile(tr, 15, 12, 30);

  function emit(e) { state.events.push(e); }

  function rankCars() {
    for (const c of cars) {
      let r = 1;
      for (const o of cars) {
        if (o === c) continue;
        if (o.finished && (!c.finished || o.finishOrder < c.finishOrder)) r++;
        else if (!o.finished && !c.finished && o.progress > c.progress) r++;
      }
      c.pos = r;
    }
  }

  function aiInput(c) {
    const a = c.ai;
    for (const o of cars) {
      if (o === c) continue;
      const gap = o.progress - c.progress;
      if (gap > 0 && gap < 16 && Math.abs(o.d - (tr.line[c.si] + a.bias + a.shift)) < 3) {
        a.shift = clamp(a.shift + (o.d > c.d ? -1 : 1) * 0.08, -4.5, 4.5);
      }
    }
    a.shift *= 0.995;
    const inp = lineInput(tr, c, a.profile, a.skill, a.bias + a.shift);
    for (const o of cars) {
      if (o === c) continue;
      const gap = o.progress - c.progress;
      if (gap > 0 && gap < 7 + Math.max(0, c.v) * 0.3 && Math.abs(o.d - c.d) < 2.4 && o.v < c.v - 3) {
        inp.throttle = 0;
        inp.brake = gap < 9 ? 1 : 0.4;
      }
    }
    return inp;
  }

  function stepCar(c, inp, dt) {
    const sp = c.spec;
    const thr = clamp(inp.throttle || 0, 0, 1), brk = clamp(inp.brake || 0, 0, 1);
    const st = clamp(inp.steer || 0, -1, 1);
    c.steer = st; c.throttle = thr; c.brake = brk;
    let { v, h, phi } = c;
    const av = Math.abs(v);
    const steering = Math.abs(st) > 0.45;
    if (thr < 0.2 && c.prevThr >= 0.2) c.liftT = 0.0001;
    if (c.liftT > 0) c.liftT += dt;
    if (thr >= 0.2) { if (c.liftT > 0.5) c.liftT = 0; }
    if (brk > 0.5 && c.prevBrk <= 0.5) c.brkBuf = DRIFT_BUF;
    else if (c.brkBuf > 0) c.brkBuf = Math.max(0, c.brkBuf - dt);
    if (!c.drift) {
      if (!c.ai && steering && v > 20) {
        let trig = brk > 0.5 || c.brkBuf > 0;
        if (sp.liftDrift && c.liftT > 0 && c.liftT <= DRIFT_BUF + dt) trig = true;
        if (sp.liftDrift && thr >= 0.2 && c.prevThr < 0.2 && c.liftT > 0 && c.liftT < 0.45) trig = true;
        if (trig) {
          c.drift = true; c.driftDir = Math.sign(st); c.driftT = 0;
          c.liftT = 0; c.brkBuf = 0;
        }
      }
    } else {
      c.omega -= driftEntry(c, st, dt);
      c.driftT += dt;
      const sa = Math.abs(c.slip);
      const counter = st * c.driftDir < -0.2;
      if (v < 14 || (c.driftT > 0.4 && sa < 0.05) || (counter && sa < 0.14) || (Math.abs(st) < 0.1 && sa < 0.09)) c.drift = false;
    }
    c.prevThr = thr; c.prevBrk = brk;

    const vr = Math.min(1, av / 9);
    let yawMax = sp.yaw * vr * (1 - 0.4 * Math.min(1, av / sp.top));
    if (c.drift) yawMax = Math.min(yawMax * sp.driftYaw, (sp.aDrift * 1.7) / Math.max(av, 1));
    else if (av > 4) yawMax = Math.min(yawMax, (sp.aGrip * (sp.liftDrift ? 1.4 : 1.2)) / av);
    const target = -st * yawMax * (v < 0 ? -1 : 1);
    c.omega += (target - c.omega) * Math.min(1, dt * (c.drift ? 6 : 10));
    h = wrapAngle(h + c.omega * dt);

    let slip = v >= 0 ? wrapAngle(h - phi) : 0;
    let a = 0;
    if (thr > 0 && v > -0.5) a += thr * sp.accel * Math.max(0, 1 - (v / sp.top) ** 2) * Math.cos(slip);
    else if (thr > 0) a += thr * 14;
    if (brk > 0.1) c.brkT = Math.min(0.6, c.brkT + dt);
    else c.brkT = 0;
    if (brk > 0) {
      if (v > 0.5) {
        const ramp = Math.min(1, Math.max(0, (c.brkT - 0.14) / 0.32));
        a -= brk * (c.drift ? 6 + 3 * ramp : 8 + 14 * ramp);
      } else if (!c.ai && thr < 0.1) a -= brk * 7;
    }
    if (thr < 0.05 && brk < 0.05) a -= Math.sign(v) * (1.4 + 0.0005 * v * v);
    else a -= 0.0012 * v * Math.abs(v);
    const vNew = v + a * dt;
    if (thr < 0.05 && brk < 0.05 && Math.sign(vNew) !== Math.sign(v) && v !== 0) v = 0;
    else v = vNew;
    v = clamp(v, -9, sp.top * 1.03);

    if (v >= 0) {
      let dl = wrapAngle(h - phi);
      const aCap = c.drift ? sp.aDrift : sp.aGrip;
      const follow = c.drift ? sp.followDrift : sp.followGrip;
      const maxRate = aCap / Math.max(Math.abs(v), 4);
      phi = wrapAngle(phi + clamp(dl * follow, -maxRate, maxRate) * dt);
      dl = wrapAngle(h - phi);
      const lim = c.drift ? 0.72 : 0.45;
      if (dl > lim) { h = wrapAngle(phi + lim); c.omega *= 0.6; dl = lim; }
      else if (dl < -lim) { h = wrapAngle(phi - lim); c.omega *= 0.6; dl = -lim; }
      v -= (c.drift ? sp.driftLoss : sp.scrub) * Math.abs(Math.sin(dl)) * v * dt;
      slip = dl;
    } else {
      phi = h; slip = 0;
    }
    c.slip = slip;
    if (c.ai) {
      const k = Math.abs(tr.ks[c.si]);
      const want = v > 20 && k > 1 / 90 ? Math.sign(c.omega) * Math.min(0.34, (k * 90 - 1) * 0.3 + 0.1) * Math.min(1, (v - 20) / 8) : 0;
      c.vslip += (want - c.vslip) * Math.min(1, dt * 5);
    }
    c.v = v; c.h = h; c.phi = phi;
    c.x += Math.sin(phi) * v * dt;
    c.z += Math.cos(phi) * v * dt;
    collideWall(c);
  }

  function setVel(c, vx, vz) {
    const m = Math.hypot(vx, vz);
    if (m < 1e-6) { c.v = 0; c.phi = c.h; return; }
    const dir = Math.atan2(vx, vz);
    if (Math.cos(dir - c.h) >= 0) { c.v = m; c.phi = dir; }
    else { c.v = -m; c.phi = c.h; }
  }

  function collideWall(c) {
    const pr = project(tr, c.x, c.z, c.si);
    c.si = pr.i;
    const lim = HALF_W - 1.0;
    if (Math.abs(pr.d) > lim) {
      c.onWall = true;
      const sg = Math.sign(pr.d);
      const pen = pr.d - sg * lim;
      c.x -= pr.rx * pen; c.z -= pr.rz * pen;
      const nx = -sg * pr.rx, nz = -sg * pr.rz;
      let vx = Math.sin(c.phi) * c.v, vz = Math.cos(c.phi) * c.v;
      const vn = vx * nx + vz * nz;
      if (vn < 0) {
        const impact = -vn;
        const e = impact > 4 ? 0.25 : 0;
        vx -= (1 + e) * vn * nx; vz -= (1 + e) * vn * nz;
        const sp = Math.hypot(vx, vz) || 0;
        let k = 1;
        if (impact > 3) k = 1 - Math.min(0.4, 0.03 + (impact / Math.max(Math.abs(c.v), 1)) * 0.6);
        else k = Math.max(0, 1 - (11 * H) / Math.max(sp, 1));
        const g = clamp((c.wallT - WALL_GRACE) / WALL_RAMP, 0, 1);
        k *= 1 - H * WALL_DRAG * g;
        setVel(c, vx * k, vz * k);
        const th = Math.atan2(pr.tx, pr.tz);
        const fwd = Math.cos(c.h - th) >= 0 ? th : wrapAngle(th + Math.PI);
        c.h = wrapAngle(c.h + wrapAngle(fwd - c.h) * 0.3 * (1 - WALL_ALIGN * g));
        if (c.v > 0) c.phi = wrapAngle(c.phi + wrapAngle(fwd - c.phi) * 0.2 * (1 - WALL_ALIGN * g));
        c.omega *= 0.5;
        if (impact > 3) c.drift = false;
        if (impact > 2) c.wallHit = Math.max(c.wallHit, impact);
      }
      c.d = sg * lim;
    } else {
      c.d = pr.d;
    }
    c.s = pr.s;
  }

  function collideCars() {
    for (let a = 0; a < cars.length; a++) {
      for (let b = a + 1; b < cars.length; b++) {
        const A = cars[a], B = cars[b];
        if (Math.abs(A.x - B.x) > 8 || Math.abs(A.z - B.z) > 8) continue;
        let best = null;
        for (const oa of [-1.15, 1.15]) {
          for (const ob of [-1.15, 1.15]) {
            const ax = A.x + Math.sin(A.h) * oa, az = A.z + Math.cos(A.h) * oa;
            const bx = B.x + Math.sin(B.h) * ob, bz = B.z + Math.cos(B.h) * ob;
            const dx = bx - ax, dz = bz - az;
            const dist = Math.hypot(dx, dz);
            const pen = 2.0 - dist;
            if (pen > 0 && (!best || pen > best.pen)) best = { pen, nx: dist > 1e-4 ? dx / dist : 1, nz: dist > 1e-4 ? dz / dist : 0 };
          }
        }
        if (!best) continue;
        const { pen, nx, nz } = best;
        A.x -= nx * pen * 0.5; A.z -= nz * pen * 0.5;
        B.x += nx * pen * 0.5; B.z += nz * pen * 0.5;
        const avx = Math.sin(A.phi) * A.v, avz = Math.cos(A.phi) * A.v;
        const bvx = Math.sin(B.phi) * B.v, bvz = Math.cos(B.phi) * B.v;
        const rel = (bvx - avx) * nx + (bvz - avz) * nz;
        if (rel < 0) {
          const j = -(1 + 0.3) * rel * 0.5;
          setVel(A, avx - j * nx, avz - j * nz);
          setVel(B, bvx + j * nx, bvz + j * nz);
          A.wallHit = Math.max(A.wallHit, Math.abs(rel) * 0.6);
          B.wallHit = Math.max(B.wallHit, Math.abs(rel) * 0.6);
        }
        collideWall(A); collideWall(B);
      }
    }
  }

  function trackProgress(c) {
    if (c.onWall) { c.wallT += H; c.lapWall += H; } else c.wallT = Math.max(0, c.wallT - H * WALL_DECAY);
    c.onWall = false;
    let ds = c.s - c.sPrev;
    if (ds < -L / 2) ds += L; else if (ds > L / 2) ds -= L;
    c.progress += ds;
    c.sPrev = c.s;
    c.y = tr.y[c.si];
    const done = Math.max(0, Math.floor(c.progress / L));
    if (!c.finished && done > c.lapsDone) {
      c.lapsDone = done;
      const lt = state.raceTime - c.lapStart;
      c.lapTimes.push(lt);
      c.lapValid.push(c.lapInput >= MIN_INPUT && c.lapWall <= MAX_WALL);
      c.lapInput = 0; c.lapWall = 0;
      c.lapStart = state.raceTime;
      if (done >= laps) {
        c.finished = true;
        c.finishTime = state.raceTime;
        c.finishOrder = ++state.finishCount;
        if (c.isPlayer) emit({ type: 'finish', time: c.finishTime, order: c.finishOrder });
        else state.lastRivalFinish = state.raceTime;
      } else if (c.isPlayer) {
        emit({ type: 'lap', lap: done + 1, time: lt, final: done + 1 === laps });
      }
    }
    const fwd = Math.cos(c.h - tr.head[c.si]);
    if (fwd < -0.3 && Math.abs(c.v) > 2) c.wrongT += H; else c.wrongT = Math.max(0, c.wrongT - H * 2);
    if (Math.abs(c.v) < 2.5 && !c.finished && state.phase === 'race') c.stuckT += H; else c.stuckT = 0;
    if (c.ai && c.stuckT > 2.5) respawn(c);
    const gv = Math.max(0, Math.abs(c.v)) / c.spec.top;
    let g = 0;
    while (g < 5 && gv > GEAR_TOP[g]) g++;
    c.gear = g + 1;
    c.rpm = clamp(8000 * gv / GEAR_TOP[g], 950, 8200);
  }

  function respawn(c) {
    const i = c.si;
    c.x = tr.x[i] + tr.rx[i] * tr.line[i];
    c.z = tr.z[i] + tr.rz[i] * tr.line[i];
    c.h = tr.head[i]; c.phi = c.h; c.v = 6; c.omega = 0; c.drift = false; c.stuckT = 0; c.wrongT = 0;
  }

  function step(inp) {
    if (state.phase === 'countdown') {
      state.countdown -= H;
      const n = Math.ceil(state.countdown);
      if (n < state.lastCount && n > 0) { state.lastCount = n; emit({ type: 'count', n }); }
      if (state.countdown <= 0) { state.phase = 'race'; emit({ type: 'go' }); }
      for (const c of cars) { c.rpm = c.isPlayer ? 950 + (inp.throttle || 0) * 5500 : 1800; }
      return;
    }
    if (state.phase !== 'race' && state.phase !== 'finish') return;
    state.raceTime += H;
    for (const c of cars) {
      let ci;
      if (c.finished) ci = finishedInput(c);
      else if (c.ai) ci = aiInput(c);
      else {
        ci = inp;
        if (Math.abs(inp.steer || 0) > 0.3 || (inp.brake || 0) > 0.5) c.lapInput += H;
      }
      stepCar(c, ci, H);
    }
    collideCars();
    for (const c of cars) trackProgress(c);
    rankCars();
    const p = player;
    if (state.phase === 'race') {
      const allRivals = cars.every(c => c.isPlayer || c.finished);
      if (p.finished) {
        state.phase = 'finish';
        state.result = makeResult(false);
      } else if ((allRivals && state.raceTime - state.lastRivalFinish > 45) || state.raceTime > 900) {
        state.phase = 'finish';
        state.result = makeResult(true);
        emit({ type: 'dnf' });
      }
    }
  }

  function finishedInput(c) {
    const r = lineInput(tr, c, c.ai ? c.ai.profile : coolProfile, 1, 0);
    return { throttle: c.v < 22 ? 0.5 : 0, brake: 0, steer: r.steer };
  }

  function makeResult(dnf) {
    const p = player;
    const pos = dnf ? cars.length : p.finishOrder;
    const best = p.lapTimes.length ? Math.min(...p.lapTimes) : 0;
    const valid = p.lapTimes.filter((_, k) => p.lapValid[k]);
    const record = !dnf && valid.length ? Math.min(...valid) : 0;
    const winner = cars.find(c => c.finishOrder === 1);
    const next = cars.find(c => c.finishOrder === 2);
    let gap = 0, gapM = 0;
    if (!dnf && pos === 1 && next) gap = next.finishTime - p.finishTime;
    else if (!dnf && pos === 1) {
      const second = cars.filter(c => !c.isPlayer).reduce((a, b) => (b.progress > a.progress ? b : a));
      gapM = Math.max(0, p.progress - second.progress);
      gap = gapM / Math.max(20, second.progress / Math.max(1, state.raceTime));
    } else if (!dnf && winner) gap = p.finishTime - winner.finishTime;
    return { dnf, pos, time: dnf ? 0 : p.finishTime, best, record, gap, gapM, laps: p.lapTimes.slice(), valid: p.lapValid.slice() };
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
    respawnPlayer() { respawn(player); },
  };
}

export function isNewRecord(result, prev) {
  return !!result && !result.dnf && result.record > 0 && (!(prev > 0) || result.record < prev);
}

export function lineInput(tr, c, prof, skill = 1, offset = 0) {
  const v = Math.max(0, c.v);
  const ia = idx(tr, Math.round((c.s + 9 + v * 0.42) / tr.ds));
  const off = clamp(tr.line[ia] + offset, -HALF_W + 2.2, HALF_W - 2.2);
  const ang = wrapAngle(Math.atan2(tr.x[ia] + tr.rx[ia] * off - c.x, tr.z[ia] + tr.rz[ia] * off - c.z) - c.h);
  let vt = Infinity;
  for (let k = 0; k < 6; k++) vt = Math.min(vt, prof[idx(tr, c.si + k * 3)]);
  vt *= skill;
  return { throttle: v < vt ? 1 : v < vt + 2 ? 0.35 : 0, brake: v > vt + 3 ? 1 : 0, steer: clamp(-ang * 3.2, -1, 1) };
}

export function autopilot(race, opts = {}) {
  const c = race.state.player;
  if (!opts.profile) opts.profile = speedProfile(race.track, c.spec.aGrip * (opts.grip || 1.05), 12, c.spec.top);
  return lineInput(race.track, c, opts.profile, opts.skill || 1, opts.bias || 0);
}
