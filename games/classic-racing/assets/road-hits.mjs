// Contact rules of the levels where a touch does not stop the race: each generation loses speed, wobbles and recovers its own way.
import { SPARK_S, jolt } from './road-body.mjs';

const DEG = Math.PI / 180;
const SAFE = { free: 0.6, life: 1.5 };
const SHOVE = { time: 0.5, speed: 16 };
const GRAZE_FROM = 0.7;
const KICK = { graze: 0.8, wall: 2.2, fade: 4, grip: 0.3 };
const DENT_CRUISE = 0.9;

// hurt: seconds of wobble left; kick: sideways push away from the contact; dent: seconds with a damaged body.
export const NO_HURT = { hurt: 0, hurtTime: 1, hurtAngle: 0, hurtSide: 1, kick: 0, dent: 0 };

const contact = (lives, keep, time, angle, dent = 0) => ({ lives, keep, time, angle, dent });
const always = (rule) => ({ graze: rule, car: rule, wall: rule });

export const CIRCUIT_HIT = { graze: contact(0, 0.94, 0.15, 0), car: contact(0, 0.8, 0.3, 0), wall: contact(1, 0.65, 0.4, 0) };
export const STOCK_HIT = { ...always(contact(1, 0.6, 0.8, 28, 3)), graze: contact(0, 0.9, 0.3, 4) };
export const SHIP_HIT = { graze: contact(0, 0.82, 0.25, 5), car: contact(1, 0.48, 0.6, 12), wall: contact(0, 0.7, 0.4, 6) };
export const TOURING_HIT = always(contact(1, 0.68, 0.55, 9));
export const TUNER_HIT = always(contact(1, 0.5, 0.7, 20));
export const GRIP_HIT = { graze: contact(0, 0.96, 0.12, 2), car: contact(1, 0.76, 0.32, 5), wall: contact(1, 0.62, 0.42, 7) };

function takeHit(road, facts, { kind, cause, side }) {
  const rule = road.cfg.HIT[kind];
  Object.assign(road, {
    hurt: rule.time, hurtTime: rule.time, hurtAngle: rule.angle, hurtSide: side,
    kick: side * (KICK[kind] || 0), dent: Math.max(road.dent, rule.dent), boost: 0, drift: 0, driftHold: 0,
    speed: road.speed * rule.keep,
    diveV: jolt(road, rule.keep),
    invulnerable: rule.lives ? SAFE.life : SAFE.free,
    respawned: rule.lives > 0,
  });
  facts.push(rule.lives ? { type: 'hit', cause, soft: true } : { type: 'scrape', cause });
}

export function hitCar(road, item, facts) {
  if (!road.cfg.HIT) {
    facts.push({ type: 'hit', cause: 'car' });
    return;
  }
  const gap = road.playerX - item.x;
  Object.assign(item, { bumped: true, shove: SHOVE.time });
  takeHit(road, facts, { kind: Math.abs(gap) >= road.cfg.CAR_HIT * GRAZE_FROM ? 'graze' : 'car', cause: 'car', side: Math.sign(gap) || 1 });
}

// side: where the open road is.
export function hitWall(road, cause, side, facts) {
  Object.assign(road, { sparks: SPARK_S, hurtSide: side });
  if (road.cfg.HIT) takeHit(road, facts, { kind: 'wall', cause, side });
  else facts.push({ type: 'hit', cause });
}

export function healRoad(road, h) {
  road.hurt = Math.max(0, road.hurt - h);
  road.dent = Math.max(0, road.dent - h);
  road.kick = Math.sign(road.kick) * Math.max(0, Math.abs(road.kick) - KICK.fade * h);
}

export const kicked = (road, lateral) => (road.kick ? lateral * KICK.grip + road.kick : lateral);

export const dentedCruise = (road) => (road.dent > 0 ? DENT_CRUISE : 1);

export function shoveRival(item, h) {
  if (!item.shove) return;
  item.shove = Math.max(0, item.shove - h);
  item.z += SHOVE.speed * h;
}

// Swing of the tail after a contact, in radians.
export function hurtYaw({ hurt, hurtTime, hurtAngle, hurtSide }) {
  if (!(hurt > 0)) return 0;
  const left = hurt / hurtTime;
  return hurtSide * hurtAngle * DEG * Math.sin((1 - left) * Math.PI * 2) * Math.min(1, left * 1.35);
}
