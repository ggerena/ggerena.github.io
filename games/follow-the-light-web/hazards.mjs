import { setGates, distanceField } from './maze.mjs';
import { createLamps, updateLamps } from './lamps.mjs';
import { createPuzzle, updatePuzzle } from './puzzle.mjs';
import { createCuco, updateCuco, wakeCuco, dissipate, trackGhost } from './cuco.mjs';

export function resetHazards(g) {
  g.lamps = createLamps(g.maze);
  g.cuco = createCuco(g.maze, g.level.cuco, g.level.cucoDelay);
  if (!g.puzzle?.solved) g.puzzle = createPuzzle(g.maze);
}

export function updateHazards(g, dt) {
  if (updateLamps(g.lamps, g.ghost, dt)) g.fx.audio.chime(523 + 66 * g.lamps.idx);
  const ev = updatePuzzle(g.puzzle, g.ghost, dt);
  if (ev) PUZZLE_EVENTS[ev](g);
  if (g.puzzle.solved) g.bridge = Math.min(1, g.bridge + dt * 1.4);
  return updateHunter(g, dt);
}

const PUZZLE_EVENTS = {
  step: g => g.fx.audio.chime(392),
  solved: openBridge,
  red: wakeHunter,
};

function openBridge(g) {
  setGates(g.maze, 0);
  if (g.cuco) g.cuco.key = -1;
  g.fx.audio.open();
  timedHint(g, 'bridge', 3);
}

function wakeHunter(g) {
  g.fx.audio.chime(196);
  if (!wakeCuco(g.cuco)) return;
  g.shake = 0.45;
  g.fx.audio.scream();
  timedHint(g, 'cuco', 4);
}

function updateHunter(g, dt) {
  const c = g.cuco;
  if (!c) return false;
  const tile = tileOf(g);
  if (tile.i !== c.key) trackGhost(c, g.maze, tile, distanceField(g.maze, { x: tile.tx, y: tile.ty }));
  if (updateCuco(c, g, dt) !== 'catch') return false;
  dissipate(c);
  g.shake = 0.8;
  g.fx.audio.scream();
  return true;
}

export function tileOf(g) {
  const tx = Math.floor(g.ghost.x);
  const ty = Math.floor(g.ghost.y);
  return { tx, ty, i: ty * g.maze.w + tx };
}

export function updateHeart(g, dt) {
  const near = g.state === 'play' && g.cuco ? g.cuco.near : 0;
  g.heartT -= dt;
  if (near < 0.05 || g.heartT > 0) return;
  g.heartT = 1.15 - 0.7 * near;
  g.fx.audio.heartbeat(0.35 + 0.65 * near);
}

export function timedHint(g, key, secs) {
  g.hintT = 0;
  g.hintFor = secs;
  g.fx.hint(key);
}
