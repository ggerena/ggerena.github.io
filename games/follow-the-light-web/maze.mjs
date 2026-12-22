const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

const WALLS = '#I';
const MARKS = 'SLaOpCB123456789';

function parseMap(rows) {
  const h = rows.length;
  const w = rows[0].length;
  const n = w * h;
  const maze = { w, h, wall: new Uint8Array(n), dark: new Uint8Array(n), pillar: new Uint8Array(n), gate: new Uint8Array(n), marks: {} };
  rows.forEach((row, y) => [...row].forEach((ch, x) => markTile(maze, ch, x, y)));
  maze.start = maze.marks.S[0];
  maze.light = maze.marks.L[0];
  return maze;
}

function markTile(maze, ch, x, y) {
  const i = y * maze.w + x;
  maze.wall[i] = WALLS.includes(ch) ? 1 : 0;
  maze.dark[i] = ch === ',' || ch === 'C' ? 1 : 0;
  maze.pillar[i] = ch === 'I' ? 1 : 0;
  maze.gate[i] = ch === 'B' ? 1 : 0;
  if (MARKS.includes(ch)) (maze.marks[ch] ||= []).push({ x, y });
}

function bfs(maze, from, litOnly) {
  const dist = new Int16Array(maze.w * maze.h).fill(-1);
  const queue = [from.y * maze.w + from.x];
  dist[queue[0]] = 0;
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head];
    for (const n of floorNeighbors(maze, i % maze.w, (i / maze.w) | 0)) {
      if (dist[n] >= 0 || (litOnly && maze.dark[n])) continue;
      dist[n] = dist[i] + 1;
      queue.push(n);
    }
  }
  return dist;
}

function floorNeighbors(maze, x, y) {
  const out = [];
  for (const [dx, dy] of DIRS) {
    if (!isWall(maze, x + dx, y + dy)) out.push((y + dy) * maze.w + x + dx);
  }
  return out;
}

export function isWall(maze, x, y) {
  if (x < 0 || y < 0 || x >= maze.w || y >= maze.h) return true;
  return maze.wall[y * maze.w + x] === 1;
}

function flagAt(maze, layer, x, y) {
  if (x < 0 || y < 0 || x >= maze.w || y >= maze.h) return false;
  return layer[y * maze.w + x] === 1;
}

export function isPillar(maze, x, y) {
  return flagAt(maze, maze.pillar, x, y);
}

export function isGate(maze, x, y) {
  return flagAt(maze, maze.gate, x, y);
}

export function neighborTiles(maze, tx, ty) {
  return floorNeighbors(maze, tx, ty).map(i => ({ x: i % maze.w, y: (i / maze.w) | 0 }));
}

export function stepTowardLight(maze, tx, ty, field = maze.distAll) {
  let best = null;
  for (const n of neighborTiles(maze, tx, ty)) {
    const d = field[n.y * maze.w + n.x];
    if (d < 0) continue;
    if (!best || d < best.d) best = { x: n.x, y: n.y, d };
  }
  return best;
}

export function guideTiles(maze, tx, ty, maxLen = 9) {
  const out = new Set();
  let cur = { x: tx, y: ty };
  let passedJunction = false;
  const field = maze.dist[ty * maze.w + tx] >= 0 ? maze.dist : maze.distAll;
  for (let k = 0; k < maxLen; k++) {
    if (field[cur.y * maze.w + cur.x] === 0) break;
    const next = stepTowardLight(maze, cur.x, cur.y, field);
    if (!next) break;
    out.add(next.y * maze.w + next.x);
    if (passedJunction) break;
    passedJunction = neighborTiles(maze, next.x, next.y).length > 2;
    cur = next;
  }
  return out;
}

export function collideCircle(maze, pos, r) {
  const x0 = Math.floor(pos.x - r);
  const x1 = Math.floor(pos.x + r);
  const y0 = Math.floor(pos.y - r);
  const y1 = Math.floor(pos.y + r);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (isWall(maze, tx, ty)) pushOut(pos, tx, ty, r);
    }
  }
}

function pushOut(pos, tx, ty, r) {
  const cx = Math.max(tx, Math.min(pos.x, tx + 1));
  const cy = Math.max(ty, Math.min(pos.y, ty + 1));
  const dx = pos.x - cx;
  const dy = pos.y - cy;
  const d2 = dx * dx + dy * dy;
  if (d2 >= r * r) return;
  if (d2 < 1e-9) return;
  const d = Math.sqrt(d2);
  pos.x += (dx / d) * (r - d);
  pos.y += (dy / d) * (r - d);
}

export function hashTile(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

export function setGates(maze, closed) {
  maze.gate.forEach((on, i) => {
    if (on) maze.wall[i] = closed;
  });
}

export function distanceField(maze, from) {
  return bfs(maze, from, false);
}

export function createMaze(rows) {
  const maze = parseMap(rows);
  maze.dist = bfs(maze, maze.light, true);
  maze.distAll = bfs(maze, maze.light, false);
  maze.maxDist = Math.max(...maze.dist);
  setGates(maze, 1);
  return maze;
}
