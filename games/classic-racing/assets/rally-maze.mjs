// Flag hunt of 1980 (no DOM): the car never stops, a press books the next turn to its left (-1) or right (1) and red cars give chase.
import { eraInfo } from './eras.mjs';
import { approach } from './road-rivals.mjs';

export const COLS = 8;
export const ROWS = 7;
export const EDGE_TILES = 3;
export const FLAGS = eraInfo('rally').goal;
const ACROSS = ['-------', ' --  --', ' -- -- ', '- -  --', '-   - -', '- - - -', '-------'];
const DOWN = ['| |||| |', '||||||||', '|||||| |', '||||||| ', '||||||||', '||||||||'];
// Each rock lies halfway along the street that leaves [column, row] to the right (1) or downwards (2).
export const ROCKS = [[5, 2, 2], [0, 4, 1], [2, 1, 2], [4, 0, 1]];
export const HEADINGS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const START = { c: 4, r: 6, dir: 0, t: 0 };
const HOMES = [{ c: 0, r: 0, dir: 2 }, { c: 7, r: 0, dir: 2 }, { c: 7, r: 6, dir: 0 }];

export const PACE = {
  TILES_S: 4.4, CHASE: 0.45, WAIT_S: 1.5, FLAGS_PER_CHASER: 8, LATE: 0.25, SETTLE_S: 0.7, SWING_S: 0.22, REFILL_S: 0.5, FLAG_HIT: 0.7, ROCK_HIT: 0.75, CHASER_HIT: 0.72,
};

const turned = (dir, side) => (dir + side + 4) % 4;
const back = (dir) => turned(dir, 2);
export const nodeAfter = ({ c, r }, dir) => ({ c: c + HEADINGS[dir][0], r: r + HEADINGS[dir][1] });
const sameNode = (a, b) => a.c === b.c && a.r === b.r;
const steps = (a, b) => Math.abs(a.c - b.c) + Math.abs(a.r - b.r);

export function isOpen({ c, r }, dir) {
  if (dir === 1) return ACROSS[r][c] === '-';
  if (dir === 3) return ACROSS[r][c - 1] === '-';
  return (dir === 2 ? DOWN[r] : DOWN[r - 1])?.[c] === '|';
}

export function hasRock(node, dir) {
  const [from, way] = dir === 1 || dir === 2 ? [node, dir] : [nodeAfter(node, dir), back(dir)];
  return ROCKS.some(([c, r, d]) => c === from.c && r === from.r && d === way);
}

export const isClear = (node, dir) => isOpen(node, dir) && !hasRock(node, dir);

// Position in tiles; the streets are one tile wide.
export function tileOf({ c, r, dir, t }) {
  const [dx, dy] = HEADINGS[dir];
  return [(c + dx * t) * EDGE_TILES, (r + dy * t) * EDGE_TILES];
}

const gap = (a, b) => {
  const [[ax, ay], [bx, by]] = [tileOf(a), tileOf(b)];
  return Math.hypot(ax - bx, ay - by);
};

const freshSpots = () => ({ ...START, want: null, swing: 0, chasers: HOMES.map((home) => ({ ...home, t: 0, wait: PACE.WAIT_S })) });

export const createMaze = () => ({ ...freshSpots(), flags: null, refill: 0, taken: 0, settle: 0 });

export const respawnMaze = (maze) => Object.assign(maze, freshSpots(), { settle: 1 });

export const activeChasers = ({ chasers, taken }) => chasers.slice(0, 1 + Math.floor(taken / PACE.FLAGS_PER_CHASER));

export function placeFlags(maze, rng) {
  const spots = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) spots.push({ c, r });
  for (let i = spots.length - 1; i > 0; i--) {
    const k = Math.floor(rng() * (i + 1));
    [spots[i], spots[k]] = [spots[k], spots[i]];
  }
  const flags = [];
  for (const spot of spots) {
    if (flags.length < FLAGS && steps(spot, maze) >= 2 && flags.every((flag) => steps(flag, spot) >= 2)) flags.push(spot);
  }
  return flags;
}

// A booked turn is taken at the first corner with a street on that side, as seen from the car.
const takes = (maze) => maze.want !== null && isOpen(maze, turned(maze.dir, maze.want));

// The booked street if it is here, else straight on, else whichever side is free of rocks.
function exitOf(maze) {
  if (takes(maze)) return turned(maze.dir, maze.want);
  if (isOpen(maze, maze.dir)) return maze.dir;
  const sides = [1, -1].map((side) => turned(maze.dir, side)).filter((dir) => isOpen(maze, dir));
  return sides.find((dir) => !hasRock(maze, dir)) ?? sides[0];
}

function drive(maze) {
  const dir = exitOf(maze);
  if (takes(maze)) maze.want = null;
  return dir;
}

// A press just after driving straight through a corner still takes it.
function turnLate(maze) {
  if (!maze.straight || maze.t > PACE.LATE || !takes(maze)) return;
  Object.assign(maze, { dir: turned(maze.dir, maze.want), want: null, straight: false });
}

function advance(mover, distance, choose) {
  mover.t += distance;
  if (mover.t < 1) return;
  Object.assign(mover, nodeAfter(mover, mover.dir), { t: mover.t - 1 });
  const dir = choose(mover);
  mover.straight = dir === mover.dir;
  mover.dir = dir;
}

// Each red car aims at a different place, so they close in from several sides.
function preyOf(maze, i) {
  const next = nodeAfter(maze, maze.dir);
  const [dx, dy] = HEADINGS[maze.dir];
  const lead = [0, 2, -2][i];
  return { c: next.c + dx * lead, r: next.r + dy * lead };
}

const waysOut = (node, dir) => [0, 1, 2, 3].filter((way) => way !== back(dir) && isClear(node, way));

// Streets the player is bound to drive: the current one and those that follow without a choice.
export function boundStreets(maze) {
  const streets = [{ c: maze.c, r: maze.r, dir: maze.dir }];
  for (let k = 0; k < COLS; k++) {
    const { dir, ...from } = streets.at(-1);
    const node = nodeAfter(from, dir);
    const ways = waysOut(node, dir);
    if (ways.length !== 1) break;
    streets.push({ ...node, dir: ways[0] });
  }
  return streets;
}

// Red cars never enter those streets head-on: there would be no way out.
function chase(maze, i) {
  const prey = preyOf(maze, i);
  const bound = boundStreets(maze);
  const traps = (node, dir) => bound.some((street) => dir === back(street.dir) && sameNode(nodeAfter(node, dir), street));
  return (mover) => {
    const ways = [0, 1, 2, 3].filter((dir) => isClear(mover, dir) && !traps(mover, dir));
    const forward = ways.filter((dir) => dir !== back(mover.dir));
    const far = (dir) => steps(nodeAfter(mover, dir), prey);
    return (forward.length ? forward : ways).sort((a, b) => far(a) - far(b))[0] ?? back(mover.dir);
  };
}

function moveChasers(maze, h, distance) {
  activeChasers(maze).forEach((chaser, i) => {
    chaser.wait = Math.max(0, chaser.wait - h);
    if (!chaser.wait) advance(chaser, distance * PACE.CHASE, chase(maze, i));
  });
}

function crashCause(maze) {
  if (hasRock(maze, maze.dir) && Math.abs(maze.t - 0.5) * EDGE_TILES < PACE.ROCK_HIT) return 'rock';
  return activeChasers(maze).some((chaser) => gap(chaser, maze) < PACE.CHASER_HIT) ? 'chaser' : '';
}

// A new red car starts from the corner of the map farthest from the player.
function joinChaser(maze) {
  const joined = activeChasers(maze).length;
  maze.taken++;
  if (activeChasers(maze).length === joined) return;
  const home = [...HOMES].sort((a, b) => gap({ ...b, t: 0 }, maze) - gap({ ...a, t: 0 }, maze))[0];
  Object.assign(maze.chasers[joined], home, { t: 0, wait: PACE.WAIT_S });
}

// An empty map refills after a moment, so that the last flag can end the level first.
function supplyFlags(maze, h, rng) {
  maze.refill = maze.flags?.length ? PACE.REFILL_S : maze.refill - h;
  if (maze.refill <= 0) maze.flags = placeFlags(maze, rng);
}

function takeFlags(road, facts) {
  const { maze } = road;
  const left = maze.flags.filter((flag) => gap({ ...flag, dir: 0, t: 0 }, maze) >= PACE.FLAG_HIT);
  if (left.length === maze.flags.length) return;
  maze.flags = left;
  joinChaser(maze);
  road.prize = 0.7;
  facts.push({ type: 'flag' }, { type: 'passed', count: 1 });
}

export function stepMaze(road, h, rng, facts) {
  const { maze, cfg } = road;
  road.time += h;
  road.invulnerable = Math.max(0, road.invulnerable - h);
  road.prize = Math.max(0, road.prize - h);
  road.speed = approach(road.speed, cfg.CRUISE_KMH, cfg.RECOVER * h);
  road.distance += (road.speed / 3.6) * h;
  road.playerX = approach(road.playerX, 0, h / PACE.SETTLE_S);
  maze.settle = Math.min(1, maze.settle + h / PACE.SETTLE_S);
  if (road.aim !== null) maze.want = road.aim;
  road.aim = null;
  const distance = ((road.speed / cfg.CRUISE_KMH) * PACE.TILES_S * h) / EDGE_TILES;
  const heading = maze.dir;
  turnLate(maze);
  advance(maze, distance, drive);
  maze.swing = approach(maze.swing + ((maze.dir - heading + 6) % 4) - 2, 0, h / PACE.SWING_S);
  if (road.calming) {
    maze.chasers = [];
    return;
  }
  supplyFlags(maze, h, rng);
  moveChasers(maze, h, distance);
  takeFlags(road, facts);
  const cause = road.invulnerable > 0 || !maze.flags.length ? '' : crashCause(maze);
  if (cause) facts.push({ type: 'hit', cause });
}

// Turns on offer at the next corner, for the hints on the road; a bend with one way out turns by itself.
export function nextTurns(maze) {
  const node = nodeAfter(maze, maze.dir);
  const ways = [-1, 0, 1].filter((side) => isOpen(node, turned(maze.dir, side)));
  return { ...node, sides: ways.length < 2 ? [] : ways.filter((side) => side && isClear(node, turned(maze.dir, side))) };
}

// Corner and street where the booked turn will be taken, past any bend on the way.
export function bookedTurn(maze) {
  if (maze.want === null) return null;
  let at = maze;
  for (let k = 0; k < COLS + ROWS; k++) {
    at = { ...nodeAfter(at, at.dir), dir: at.dir, want: maze.want };
    const dir = exitOf(at);
    if (takes(at)) return { c: at.c, r: at.r, dir };
    at.dir = dir;
  }
  return null;
}
