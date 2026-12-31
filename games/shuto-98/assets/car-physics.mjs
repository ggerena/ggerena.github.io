import { clamp, wrapAngle } from './track.mjs';
import { collideWall } from './collisions.mjs';

const DRIFT_BUF = 0.14;
const DRIFT_ENTRY = 0.1;

const ease = u => u * u * (3 - 2 * u);

function driftEntry(c, st, dt) {
  if (c.driftT >= DRIFT_ENTRY) return 0;
  const part = ease(Math.min(1, (c.driftT + dt) / DRIFT_ENTRY)) - ease(c.driftT / DRIFT_ENTRY);
  return c.driftDir * c.spec.driftKick * (0.5 + 0.5 * Math.max(0, st * c.driftDir)) * part;
}

function updateDriftBuffers(c, dt) {
  const { throttle: thr, brake: brk } = c;
  if (thr < 0.2 && c.prevThr >= 0.2) c.liftT = 0.0001;
  if (c.liftT > 0) c.liftT += dt;
  if (thr >= 0.2 && c.liftT > 0.5) c.liftT = 0;
  if (brk > 0.5 && c.prevBrk <= 0.5) c.brkBuf = DRIFT_BUF;
  else if (c.brkBuf > 0) c.brkBuf = Math.max(0, c.brkBuf - dt);
}

function driftTriggered(c, dt) {
  if (c.ai || Math.abs(c.steer) <= 0.45 || c.v <= 20) return false;
  if (c.brake > 0.5 || c.brkBuf > 0) return true;
  if (!c.spec.liftDrift || c.liftT <= 0) return false;
  return c.liftT <= DRIFT_BUF + dt || (c.throttle >= 0.2 && c.prevThr < 0.2 && c.liftT < 0.45);
}

function driftEnds(c) {
  const { steer: st, v } = c;
  const sa = Math.abs(c.slip);
  const counter = st * c.driftDir < -0.2;
  return v < 14 || (c.driftT > 0.4 && sa < 0.05) || (counter && sa < 0.14) || (Math.abs(st) < 0.1 && sa < 0.09);
}

function updateDrift(c, dt) {
  if (c.drift) {
    c.omega -= driftEntry(c, c.steer, dt);
    c.driftT += dt;
    if (driftEnds(c)) c.drift = false;
  } else if (driftTriggered(c, dt)) {
    c.drift = true; c.driftDir = Math.sign(c.steer); c.driftT = 0;
    c.liftT = 0; c.brkBuf = 0;
  }
}

function updateYaw(c, dt) {
  const { spec: sp, v } = c;
  const av = Math.abs(v);
  const vr = Math.min(1, av / 9);
  let yawMax = sp.yaw * vr * (1 - 0.4 * Math.min(1, av / sp.top));
  if (c.drift) yawMax = Math.min(yawMax * sp.driftYaw, (sp.aDrift * 1.7) / Math.max(av, 1));
  else if (av > 4) yawMax = Math.min(yawMax, (sp.aGrip * (sp.liftDrift ? 1.4 : 1.2)) / av);
  const target = -c.steer * yawMax * (v < 0 ? -1 : 1);
  c.omega += (target - c.omega) * Math.min(1, dt * (c.drift ? 6 : 10));
  c.h = wrapAngle(c.h + c.omega * dt);
}

function engineAccel(c) {
  const { spec: sp, throttle: thr, v } = c;
  if (thr <= 0) return 0;
  if (v <= -0.5) return thr * 14;
  const slip = v >= 0 ? wrapAngle(c.h - c.phi) : 0;
  return thr * sp.accel * Math.max(0, 1 - (v / sp.top) ** 2) * Math.cos(slip);
}

function brakeDecel(c) {
  const { throttle: thr, brake: brk, v } = c;
  if (brk <= 0) return 0;
  if (v > 0.5) {
    const ramp = Math.min(1, Math.max(0, (c.brkT - 0.14) / 0.32));
    return brk * (c.drift ? 6 + 3 * ramp : 8 + 14 * ramp);
  }
  return !c.ai && thr < 0.1 ? brk * 7 : 0;
}

function updateSpeed(c, dt) {
  const { v } = c;
  const coasting = c.throttle < 0.05 && c.brake < 0.05;
  c.brkT = c.brake > 0.1 ? Math.min(0.6, c.brkT + dt) : 0;
  let a = engineAccel(c) - brakeDecel(c);
  if (coasting) a -= Math.sign(v) * (1.4 + 0.0005 * v * v);
  else a -= 0.0012 * v * Math.abs(v);
  const vNew = v + a * dt;
  const stops = coasting && Math.sign(vNew) !== Math.sign(v) && v !== 0;
  c.v = clamp(stops ? 0 : vNew, -9, c.spec.top * 1.03);
}

function updateGrip(c, dt) {
  if (c.v < 0) { c.phi = c.h; c.slip = 0; return; }
  const sp = c.spec;
  const aCap = c.drift ? sp.aDrift : sp.aGrip;
  const follow = c.drift ? sp.followDrift : sp.followGrip;
  const maxRate = aCap / Math.max(Math.abs(c.v), 4);
  c.phi = wrapAngle(c.phi + clamp(wrapAngle(c.h - c.phi) * follow, -maxRate, maxRate) * dt);
  const lim = c.drift ? 0.72 : 0.45;
  const raw = wrapAngle(c.h - c.phi);
  c.slip = clamp(raw, -lim, lim);
  if (c.slip !== raw) { c.h = wrapAngle(c.phi + c.slip); c.omega *= 0.6; }
  c.v -= (c.drift ? sp.driftLoss : sp.scrub) * Math.abs(Math.sin(c.slip)) * c.v * dt;
}

function updateVisualSlip(c, k, dt) {
  const { v } = c;
  const want = v > 20 && k > 1 / 90 ? Math.sign(c.omega) * Math.min(0.34, (k * 90 - 1) * 0.3 + 0.1) * Math.min(1, (v - 20) / 8) : 0;
  c.vslip += (want - c.vslip) * Math.min(1, dt * 5);
}

export function stepCar(tr, c, inp, dt) {
  c.steer = clamp(inp.steer || 0, -1, 1);
  c.throttle = clamp(inp.throttle || 0, 0, 1);
  c.brake = clamp(inp.brake || 0, 0, 1);
  updateDriftBuffers(c, dt);
  updateDrift(c, dt);
  c.prevThr = c.throttle; c.prevBrk = c.brake;
  updateYaw(c, dt);
  updateSpeed(c, dt);
  updateGrip(c, dt);
  if (c.ai) updateVisualSlip(c, Math.abs(tr.ks[c.si]), dt);
  c.x += Math.sin(c.phi) * c.v * dt;
  c.z += Math.cos(c.phi) * c.v * dt;
  collideWall(tr, c, dt);
}
