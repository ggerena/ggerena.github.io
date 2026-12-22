const SAFE_R = 1.6;
const REACH = 1.1;
const FINAL_R = 2;

function lamp(p, on) {
  return { x: p.x + 0.5, y: p.y + 0.5, on, glow: on ? 1 : 0 };
}

export function createLamps(maze) {
  const chain = '123456789'.split('').flatMap(c => maze.marks[c] || []).map(p => lamp(p, false));
  const fixed = (maze.marks.O || []).map(p => lamp(p, true));
  if (chain.length) Object.assign(chain[0], { on: true, glow: 1 });
  return { chain, list: [...chain, ...fixed], idx: 0, flare: null };
}

function fadeLamp(l, dt) {
  const target = l.on ? 1 : 0;
  const step = dt * (l.on ? 3 : 0.3);
  l.glow = l.glow < target ? Math.min(target, l.glow + step) : Math.max(target, l.glow - step);
}

export function updateLamps(lamps, ghost, dt) {
  lamps.list.forEach(l => fadeLamp(l, dt));
  if (lamps.flare) lamps.flare.t += dt * 0.9;
  if (lamps.flare?.t >= 1) lamps.flare = null;
  const cur = lamps.chain[lamps.idx];
  if (!cur || lamps.idx >= lamps.chain.length - 1) return false;
  if (Math.hypot(cur.x - ghost.x, cur.y - ghost.y) > REACH) return false;
  const next = lamps.chain[lamps.idx + 1];
  cur.on = false;
  next.on = true;
  lamps.idx += 1;
  lamps.flare = { from: cur, to: next, t: 0 };
  return true;
}

export function inStrongLight(g, x, y) {
  const L = g.maze.light;
  if (Math.hypot(L.x + 0.5 - x, L.y + 0.5 - y) < FINAL_R) return true;
  return g.lamps.list.some(l => l.glow > 0.5 && Math.hypot(l.x - x, l.y - y) < SAFE_R);
}
