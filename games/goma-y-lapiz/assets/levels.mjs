const ROW_Y = Object.freeze([156, 324, 492]);

function wall(id, x, y, count) {
  return Object.freeze({ id, type: 'wall', x, y, count });
}

function rock(id, x, y) {
  return Object.freeze({ id, type: 'rock', x, y });
}

function bridge(id, x, y) {
  return Object.freeze({ id, type: 'bridge', x, y });
}

function pulley(id, x, y, side) {
  return Object.freeze({ id, type: 'pulley', x, y, side });
}

function lock(id, x, y) {
  return Object.freeze({ id, type: 'lock', x, y });
}

function when(row, x = null) {
  return Object.freeze({ row, x: x === null ? (row === 1 ? 348 : 42) : x });
}

function drawWall(id, trigger, x, row, count) {
  return Object.freeze({ id, when: trigger, draw: Object.freeze({ type: 'wall', x, y: ROW_Y[row], count }) });
}

function drawSpikes(id, trigger, x, row) {
  return Object.freeze({ id, when: trigger, draw: Object.freeze({ type: 'spikes', x, y: ROW_Y[row] }) });
}

function drawDoodle(id, trigger, x, y, shape) {
  return Object.freeze({ id, when: trigger, draw: Object.freeze({ type: 'doodle', x, y, shape, count: 3 }) });
}

function fury(id, trigger, x, y, stepX, repeat) {
  return Object.freeze({ id, when: trigger, repeat, draw: Object.freeze({ type: 'doodle', x, y, shape: 'scribble', count: 3, stepX }) });
}

function restore(id, target, repeat) {
  return Object.freeze({ id, when: Object.freeze({ opened: target }), repeat, draw: Object.freeze({ type: 'restore', target }) });
}

export const LEVELS = Object.freeze([
  Object.freeze({
    id: 1,
    titleKey: 'level1',
    hintKey: 'hint1',
    budget: 240,
    limitTicks: 7200,
    pencilLen: 92,
    dogCharges: 0,
    scenery: 'meadow',
    objects: Object.freeze([
      wall('A1', 174, 156, 4),
      wall('B1', 246, 324, 6),
    ]),
    plans: Object.freeze([
      drawWall('C1', when(1), 198, 2, 8),
    ]),
  }),
  Object.freeze({
    id: 2,
    titleKey: 'level2',
    hintKey: 'hint2',
    budget: 192,
    limitTicks: 7200,
    pencilLen: 92,
    dogCharges: 0,
    scenery: 'hills',
    objects: Object.freeze([
      wall('A1', 150, 156, 4),
      rock('B1', 222, 324),
      rock('C1', 174, 492),
    ]),
    plans: Object.freeze([
      drawDoodle('D1', when(0, 60), 100, 72, 'flower'),
      drawWall('C2', when(1, 300), 282, 2, 4),
    ]),
  }),
  Object.freeze({
    id: 3,
    titleKey: 'level3',
    hintKey: 'hint3',
    budget: 216,
    limitTicks: 7200,
    pencilLen: 92,
    dogCharges: 0,
    scenery: 'river',
    objects: Object.freeze([
      bridge('A1', 246, 156),
      wall('B1', 150, 324, 6),
      bridge('C1', 210, 492),
    ]),
    plans: Object.freeze([
      drawSpikes('A1S', when(0), 246, 0),
      drawSpikes('C1S', when(1, 300), 210, 2),
    ]),
  }),
  Object.freeze({
    id: 4,
    titleKey: 'level4',
    hintKey: 'hint4',
    budget: 216,
    limitTicks: 7200,
    pencilLen: 92,
    dogCharges: 1,
    scenery: 'sun',
    objects: Object.freeze([
      pulley('A1', 174, 156, 1),
      rock('B1', 210, 324),
      pulley('C1', 222, 492, -1),
    ]),
    plans: Object.freeze([
      drawWall('B2', when(0, 200), 300, 1, 6),
      drawWall('C2', when(1, 150), 110, 2, 6),
    ]),
  }),
  Object.freeze({
    id: 5,
    titleKey: 'level5',
    hintKey: 'hint5',
    budget: 312,
    limitTicks: 8400,
    pencilLen: 116,
    dogCharges: 2,
    scenery: 'city',
    objects: Object.freeze([
      bridge('A1', 246, 156),
      wall('B1', 210, 324, 6),
      pulley('C1', 198, 492, 1),
    ]),
    plans: Object.freeze([
      drawSpikes('A1S', when(0), 246, 0),
      restore('B1R', 'B1', 2),
      drawDoodle('D1', when(1, 120), 110, 420, 'mustache'),
      drawWall('C2', when(2, 60), 300, 2, 4),
    ]),
  }),
  Object.freeze({
    id: 6,
    titleKey: 'level6',
    hintKey: 'hint6',
    budget: 240,
    limitTicks: 9000,
    pencilLen: 120,
    dogCharges: 3,
    scenery: 'storm',
    objects: Object.freeze([
      bridge('A1', 174, 156),
      pulley('B1', 210, 324, -1),
      bridge('C1', 150, 492),
      lock('L1', 306, 492),
    ]),
    plans: Object.freeze([
      drawSpikes('A1S', when(0), 174, 0),
      drawWall('B2', when(0, 200), 90, 1, 6),
      drawSpikes('C1S', when(1, 300), 150, 2),
      drawWall('C2', when(1, 120), 240, 2, 6),
      restore('C2R', 'C2', 3),
      fury('F1', when(2, 200), 70, 420, 56, 6),
    ]),
  }),
]);

export function getLevel(id) {
  return LEVELS.find((lvl) => lvl.id === id) || LEVELS[0];
}
