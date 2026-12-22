const ON_R = 0.42;
const OFF_R = 0.72;
const START = [0, 2, 0, 1];
const WHITE = 1;
const ENDINGS = ['step', 'solved', 'red'];

export function createPuzzle(maze) {
  const spots = [...(maze.marks.p || [])].sort((a, b) => a.x - b.x || a.y - b.y);
  const lights = spots.map((p, k) => ({ x: p.x + 0.5, y: p.y + 0.5, state: START[k % START.length], flash: 1, armed: true }));
  return { lights, solved: false };
}

export function updatePuzzle(pz, ghost, dt) {
  pz.lights.forEach(l => { l.flash += dt; });
  if (pz.solved) return null;
  const k = pz.lights.findIndex(l => stepped(l, ghost));
  if (k < 0) return null;
  cascade(pz.lights, k);
  return outcome(pz);
}

function stepped(l, ghost) {
  const d = Math.hypot(l.x - ghost.x, l.y - ghost.y);
  if (d > OFF_R) l.armed = true;
  if (!l.armed || d > ON_R) return false;
  l.armed = false;
  return true;
}

function cascade(lights, k) {
  lights.slice(k).forEach((l, j) => {
    l.state = (l.state + 1) % 3;
    l.flash = -0.09 * j;
  });
}

function outcome(pz) {
  const s = pz.lights[0].state;
  if (!pz.lights.every(l => l.state === s)) return 'step';
  pz.solved = s === WHITE;
  return ENDINGS[s];
}
