import { clamp } from './render25d.mjs';

export const angDiff = (a, b) => ((((b - a) % 360) + 540) % 360) - 180;
export const turn = (cur, target, k) => (cur + angDiff(cur, target) * clamp(k, 0, 1) + 360) % 360;
export const rad = (deg) => (deg * Math.PI) / 180;
export const bearing = (cx, cy, x, y) => (((Math.atan2(x - cx, cy - y) * 180) / Math.PI) + 360) % 360;
export const polar = (cx, cy, r, deg) => ({ x: cx + r * Math.sin(rad(deg)), y: cy - r * Math.cos(rad(deg)) });

export const area = (env) => ({ cx: env.size.w / 2, cy: env.size.h / 2 });

export function headingSource(env) {
  const own = { deg: 0 };
  const aim = (p) => {
    const { cx, cy } = area(env);
    own.deg = bearing(cx, cy, p.x, p.y);
  };
  const live = () => {
    const c = env.sensors.compass;
    return c.active && c.read().ready;
  };
  return { aim, live, get: () => (live() ? env.sensors.compass.read().heading : own.deg) };
}

export const touchPair = (env) => {
  const list = env.touches();
  return list.length >= 2 ? [list[0], list[1]] : null;
};

export const tapLike = (p, since) => performance.now() - since < 260 && Math.hypot(p.x - p.sx, p.y - p.sy) < 14;
