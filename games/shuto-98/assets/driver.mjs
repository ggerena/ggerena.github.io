import { HALF_W, clamp, idx, wrapAngle } from './track.mjs';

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

function dodge(tr, c, others) {
  const a = c.ai;
  for (const o of others) {
    const gap = o.progress - c.progress;
    if (gap > 0 && gap < 16 && Math.abs(o.d - (tr.line[c.si] + a.bias + a.shift)) < 3) {
      a.shift = clamp(a.shift + (o.d > c.d ? -1 : 1) * 0.08, -4.5, 4.5);
    }
  }
  a.shift *= 0.995;
}

function brakeBehind(c, others, inp) {
  for (const o of others) {
    const gap = o.progress - c.progress;
    if (gap > 0 && gap < 7 + Math.max(0, c.v) * 0.3 && Math.abs(o.d - c.d) < 2.4 && o.v < c.v - 3) {
      inp.throttle = 0;
      inp.brake = gap < 9 ? 1 : 0.4;
    }
  }
}

export function aiInput(tr, c, cars) {
  const a = c.ai;
  const others = cars.filter(o => o !== c);
  dodge(tr, c, others);
  const inp = lineInput(tr, c, a.profile, a.skill, a.bias + a.shift);
  brakeBehind(c, others, inp);
  return inp;
}
