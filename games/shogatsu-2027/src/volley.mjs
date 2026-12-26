import { bump, clamp, finish, mix } from './micro-core.mjs';

export const LOCK_MS = 450;
export const RING = 46;
export const PADDLE = { x: 14, y: 84 };
export const RETURN_MS = 200;

export const startVolley = (rule) => ({
  ...rule, next: 0, hits: 0, lockedUntil: 0, hitAt: -9999, slipAt: -9999, swingAt: -9999,
});

export const windowMs = (s) => s.windows[Math.min(s.hits, s.windows.length - 1)];

export const isOpen = (s) => Math.abs(s.t - s.impacts[s.next]) <= windowMs(s) / 2;

function connect(s) {
  s.hits += 1;
  s.next += 1;
  s.hitAt = s.t;
  bump(s, PADDLE);
  if (s.hits === s.need) finish(s, true, s.id);
}

export const canHit = (s, t = s.t) => !s.outcome && t >= s.lockedUntil && isOpen(s);

export function swing(s) {
  s.swingAt = s.t;
  if (canHit(s)) return connect(s);
  const impact = s.impacts[s.next];
  const until = s.t >= impact - s.lead ? impact + windowMs(s) / 2 + 1 : 0;
  s.lockedUntil = Math.max(s.lockedUntil, s.t + LOCK_MS, until);
}

export function watchDrop(s) {
  if (s.t <= s.impacts[s.next] + windowMs(s) / 2) return;
  s.slips += 1;
  s.slipAt = s.t;
  if (s.slips === s.maxSlips) finish(s, false, s.failWhy);
  else s.next += 1;
}

function incoming(s, t) {
  const half = windowMs(s) / 2;
  const impact = s.impacts[s.next];
  const launch = impact - s.lead;
  const length = Math.hypot(PADDLE.x - s.from.x, PADDLE.y - s.from.y);
  const edge = RING / length;
  if (t >= impact - half) return mix(s.from, PADDLE, 1 + (edge * (t - impact)) / half);
  const k = (t - launch) / (s.lead - half);
  const at = mix(s.from, PADDLE, (1 - edge) * k);
  return { x: at.x, y: at.y - Math.sin(k * Math.PI) * 24 };
}

export function flyingAt(s, age = 0) {
  const t = s.t + age;
  const back = clamp((t - s.hitAt) / RETURN_MS, 0, 1);
  if (back < 1) return mix(PADDLE, s.from, back);
  const waiting = s.outcome === 'win' || t < s.impacts[s.next] - s.lead;
  return waiting ? null : incoming(s, t);
}
