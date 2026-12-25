const PULSE_MS = 100;

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const between = (rng, min, max) => min + rng() * (max - min);
export const mix = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });

export function shuffle(list, rng) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function finish(s, win, why) {
  s.outcome = win ? 'win' : 'lose';
  s.why = why;
}

export function bump(s, spark) {
  s.combo += 1;
  s.comboAt = s.t;
  s.spark = spark;
}

const PARTS = 3;

export function mark(s, progress, spark) {
  if (progress === 1) finish(s, true, s.id);
  else if (Math.floor(progress * PARTS) > s.combo) bump(s, spark);
}

export const pulse = (s, age = 0) => 1 + 0.15 * Math.max(0, 1 - (s.t + age - s.comboAt) / PULSE_MS);
