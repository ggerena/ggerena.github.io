export const TILT = 0.7;
export const ZS = 0.5;
export const WALL_H = 1;

export function px(v, x) {
  return (x - v.camX) * v.tp + v.w / 2;
}

export function py(v, y, z = 0) {
  return (y - v.camY) * v.tp * TILT + v.h / 2 - z * v.tp * ZS;
}

export function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
  ctx.fill();
}

export function floorEllipse(ctx, v, x, y, z, r) {
  ellipse(ctx, px(v, x), py(v, y, z), r * v.tp, r * v.tp * TILT);
}

export function clamp01(k) {
  return Math.max(0, Math.min(1, k));
}

export function ease(k) {
  const c = clamp01(k);
  return c * c * (3 - 2 * c);
}

export function seeded(seed) {
  let s = Math.floor(seed * 1000) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
