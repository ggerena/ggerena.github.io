import { bump, clamp, distance, finish, mark, mix, shuffle } from './micro-core.mjs';

export const FACE = { x: 0, y: -60 };
export const SLOTS = { nose: { x: 0, y: -52 }, mouth: { x: 0, y: -12 }, eyes: { x: 0, y: -92 } };
const KINDS = Object.keys(SLOTS);
const SNAP = [36, 32, 28];
export const TRAY = { xs: [-112, 0, 112], y: 124 };
const GRAB_REACH = 62;

function dropPiece(s) {
  s.held = null;
}

function place(s, piece) {
  Object.assign(piece, SLOTS[piece.kind], { placed: true });
  s.held = null;
  bump(s, SLOTS[piece.kind]);
  if (s.pieces.every((one) => one.placed)) finish(s, true, s.id);
}

const fukuwarai = {
  create(level, rng) {
    const xs = shuffle(TRAY.xs, rng);
    return { held: null, pieces: KINDS.slice(0, level).map((kind, i) => ({ kind, x: xs[i], y: TRAY.y, placed: false })) };
  },
  step() {},
  press(s, point) {
    const [near] = s.pieces.filter((one) => !one.placed).sort((a, b) => distance(a, point) - distance(b, point));
    if (distance(near, point) <= GRAB_REACH) s.held = { piece: near, dx: near.x - point.x, dy: near.y - point.y };
  },
  move(s, point) {
    if (!s.held) return;
    const { piece, dx, dy } = s.held;
    piece.x = clamp(point.x + dx, -165, 165);
    piece.y = clamp(point.y + dy, -150, 150);
    if (distance(piece, SLOTS[piece.kind]) <= SNAP[s.level - 1]) place(s, piece);
  },
  release: dropPiece,
  cancel: dropPiece,
};

const DEGREE = Math.PI / 180;
const KOMA_GOAL = [270, 450, 630].map((degrees) => degrees * DEGREE);
const KOMA_KEY = 60 * DEGREE;
const KOMA_JUMP = 120 * DEGREE;
export const KOMA_RING = { min: 35, max: 135 };

export const komaTurned = (s) => s.banked + s.peak;
export const komaProgress = (s) => Math.min(1, komaTurned(s) / KOMA_GOAL[s.level - 1]);

function angleAt({ x, y }) {
  const radius = Math.hypot(x, y);
  return radius >= KOMA_RING.min && radius <= KOMA_RING.max ? Math.atan2(y, x) : null;
}

function bankTurn(s, extra = 0) {
  s.banked += s.peak + extra;
  s.peak = 0;
  s.swing = 0;
}

const markKoma = (s) => mark(s, komaProgress(s), { x: 0, y: -60 });

function spinKey(s) {
  bankTurn(s, KOMA_KEY);
  markKoma(s);
}

function turnBetween(from, to) {
  if (from === null || to === null) return 0;
  const turn = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return Math.abs(turn) <= KOMA_JUMP ? turn : 0;
}

function liftFinger(s) {
  s.drawing = false;
}

const koma = {
  create: () => ({ banked: 0, peak: 0, swing: 0, angle: null, drawing: false, key: 0 }),
  step(s) {
    if (s.axis === s.key) return;
    s.key = s.axis;
    if (s.key) spinKey(s);
  },
  press(s, point) {
    if (!point) {
      spinKey(s);
      return;
    }
    bankTurn(s);
    s.drawing = true;
    s.angle = angleAt(point);
  },
  move(s, point) {
    if (!s.drawing) return;
    const angle = angleAt(point);
    s.swing += turnBetween(s.angle, angle);
    s.peak = Math.max(s.peak, Math.abs(s.swing));
    s.angle = angle;
    markKoma(s);
  },
  release: liftFinger,
  cancel: liftFinger,
};

export const EYE = { x: 66, y: -30 };
export const EYE_RADIUS = 55;
export const BRUSH = 22;
const DARUMA_GOAL = [0.45, 0.6, 0.75];
const CELL = 5;

const CELLS = Array.from({ length: 23 * 23 }, (_, i) => ({
  x: EYE.x + ((i % 23) - 11) * CELL,
  y: EYE.y + (Math.floor(i / 23) - 11) * CELL,
})).filter((cell) => distance(cell, EYE) <= EYE_RADIUS);

export const darumaCover = (s) => 1 - s.dry.length / CELLS.length;
export const darumaProgress = (s) => Math.min(1, darumaCover(s) / DARUMA_GOAL[s.level - 1]);

function gapToStroke(cell, from, to) {
  const length = distance(from, to);
  if (!length) return distance(cell, from);
  const along = ((cell.x - from.x) * (to.x - from.x) + (cell.y - from.y) * (to.y - from.y)) / length ** 2;
  return distance(cell, mix(from, to, clamp(along, 0, 1)));
}

function paint(s, from, to) {
  s.strokes.at(-1).push(to);
  s.dry = s.dry.filter((cell) => gapToStroke(cell, from, to) > BRUSH);
  mark(s, darumaProgress(s), EYE);
}

function liftBrush(s) {
  s.brush = null;
}

const daruma = {
  create: () => ({ strokes: [], brush: null, dry: CELLS }),
  step() {},
  press(s, point) {
    s.strokes.push([]);
    s.brush = point;
    paint(s, point, point);
  },
  move(s, point) {
    if (!s.brush) return;
    paint(s, s.brush, point);
    s.brush = point;
  },
  release: liftBrush,
  cancel: liftBrush,
};

export const FINAL_MICROS = { fukuwarai, koma, daruma };
