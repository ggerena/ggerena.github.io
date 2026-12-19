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

function redraw(id, x, y) {
  return Object.freeze({ id, type: 'redraw', x, y });
}

function kennel(id, x, y) {
  return Object.freeze({ id, type: 'kennel', x, y });
}

function lock(id, x, y) {
  return Object.freeze({ id, type: 'lock', x, y });
}

export const LEVELS = Object.freeze([
  Object.freeze({
    id: 1,
    titleKey: 'level1',
    budget: 240,
    limitTicks: 7200,
    objects: Object.freeze([
      wall('A1', 174, 156, 4),
      wall('B1', 246, 324, 6),
      wall('C1', 198, 492, 8),
    ]),
  }),
  Object.freeze({
    id: 2,
    titleKey: 'level2',
    budget: 144,
    limitTicks: 7200,
    objects: Object.freeze([
      wall('A1', 150, 156, 4),
      rock('B1', 222, 324),
      rock('C1', 174, 492),
    ]),
  }),
  Object.freeze({
    id: 3,
    titleKey: 'level3',
    budget: 216,
    limitTicks: 7200,
    objects: Object.freeze([
      bridge('A1', 174, 156),
      wall('B1', 222, 324, 6),
      bridge('C1', 210, 492),
    ]),
  }),
  Object.freeze({
    id: 4,
    titleKey: 'level4',
    budget: 216,
    limitTicks: 7200,
    objects: Object.freeze([
      pulley('A1', 174, 156, 1),
      rock('B1', 210, 324),
      pulley('C1', 222, 492, -1),
    ]),
  }),
  Object.freeze({
    id: 5,
    titleKey: 'level5',
    budget: 360,
    limitTicks: 7200,
    objects: Object.freeze([
      bridge('A1', 174, 156),
      redraw('B1', 210, 324),
      pulley('C1', 198, 492, 1),
    ]),
  }),
  Object.freeze({
    id: 6,
    titleKey: 'level6',
    budget: 192,
    limitTicks: 7200,
    objects: Object.freeze([
      bridge('A1', 174, 156),
      pulley('B1', 210, 324, -1),
      kennel('K1', 120, 396),
      lock('L1', 306, 492),
    ]),
  }),
]);

export function getLevel(id) {
  return LEVELS.find((lvl) => lvl.id === id) || LEVELS[0];
}
