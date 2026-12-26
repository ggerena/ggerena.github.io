const WARP = [[0, 78, 3], [3, 81, 3], [6, 85, 4], [12, 83, 2], [14, 81, 2]];
const GLIDE = [[0, 80, 6], [8, 76, 2], [10, 78, 6]];
const LIFT = [[2, 85, 2], [4, 88, 4], [8, 86, 2], [10, 85, 2], [12, 81, 4]];
const LAND = [[0, 83, 3], [3, 81, 3], [6, 78, 8]];

export const BREAK_TUNE = {
  step: 60 / 155 / 4,
  level: 0.44,
  chords: [
    [42, 57, 61, 64, 68], [42, 57, 61, 64, 68], [38, 57, 61, 64, 66], [40, 56, 59, 64, 66],
    [47, 57, 62, 66, 69], [42, 57, 61, 64, 68], [38, 57, 61, 64, 66], [37, 56, 59, 64, 65],
  ],
  lead: [WARP, GLIDE, LIFT, LAND, WARP, LIFT, GLIDE, LAND],
  bass: [[0, 0, 3, 'sub'], [0, 0, 1, 'slap'], [3, 12, 1, 'pop'], [6, 0, 1, 'slap'], [7, 10, 1, 'pop'], [8, 0, 3, 'sub'], [10, 0, 1, 'slap'], [11, 12, 1, 'pop'], [14, 7, 1, 'slap']],
  comp: ['x.........x.....', '......x.........'],
  arp: [0, 2, 1, 3],
  pads: true,
  duck: [0.7, 0.12],
  drums: {
    kick: 'x.x.......x.....',
    snare: '....x..o.o..x..o',
    hat: 'x.x.x.x.x.x.x.x.',
    open: '..............x.',
    fill: '........x.xxx.xx',
  },
  voices: {
    slap: { type: 'sawtooth', spread: 0, from: 3400, to: 260, q: 7, vol: 0.3 },
    pop: { type: 'square', spread: 0, from: 4600, to: 700, q: 6, vol: 0.17 },
    sub: { type: 'sine', spread: 0, from: 300, to: 180, q: 0.5, vol: 0.42 },
    comp: { type: 'triangle', spread: 6, from: 2600, to: 900, q: 1, vol: 0.13, length: 0.4 },
    pad: { type: 'sawtooth', spread: 12, from: 700, to: 1500, q: 0.7, vol: 0.05, attack: 0.3 },
    arp: { type: 'square', spread: 0, from: 2600, to: 1100, q: 3, vol: 0.03 },
    lead: { type: 'triangle', spread: 7, from: 5200, to: 2800, q: 1, vol: 0.26 },
  },
};

const CALL = [[0, 74, 2], [3, 77, 2], [6, 81, 4], [12, 79, 2], [14, 77, 2]];
const ANSWER = [[0, 76, 3], [3, 74, 3], [6, 72, 4], [12, 69, 4]];
const RISE = [[0, 77, 2], [3, 79, 2], [6, 81, 2], [8, 84, 4], [14, 81, 2]];

export const HOUSE_TUNE = {
  step: 60 / 128 / 4,
  level: 0.44,
  chords: [
    [38, 57, 60, 65, 69], [38, 57, 60, 65, 69], [43, 58, 62, 65, 69], [36, 55, 59, 64, 67],
    [34, 58, 62, 65, 69], [34, 58, 62, 65, 69], [36, 58, 60, 64, 67], [45, 55, 61, 64, 67],
  ],
  lead: [[], CALL, [], ANSWER, CALL, RISE, ANSWER, RISE],
  bass: [[2, 0, 2, 'slap'], [5, 0, 1, 'slap'], [6, 12, 2, 'slap'], [10, 0, 2, 'slap'], [13, 7, 1, 'slap'], [14, 12, 2, 'slap'], [0, 0, 2, 'sub'], [8, 0, 2, 'sub']],
  comp: ['x..x..x...x..x..', 'x..x..x..x..x.x.'],
  arp: [],
  pads: false,
  duck: [0.45, 0.2],
  drums: {
    kick: 'x...x...x...x...',
    clap: '....x.......x...',
    open: '..x...x...x...x.',
    hat: 'o.xoo.xoo.xoo.xo',
    fill: '........x..x..xx',
  },
  voices: {
    slap: { type: 'sawtooth', spread: 0, from: 1300, to: 240, q: 9, vol: 0.3 },
    sub: { type: 'sine', spread: 0, from: 300, to: 160, q: 0.5, vol: 0.3 },
    comp: { type: 'triangle', spread: 5, from: 4400, to: 900, q: 2, vol: 0.2, length: 0.26 },
    lead: { type: 'sawtooth', spread: 10, from: 3600, to: 1500, q: 4, vol: 0.13 },
  },
};

const DAWN = [[0, 83, 3], [3, 86, 3], [6, 90, 6], [12, 88, 4]];
const COASTAL = [[0, 85, 6], [6, 83, 2], [8, 81, 4], [12, 83, 4]];
const HORIZON = [[0, 90, 3], [3, 88, 3], [6, 86, 6], [12, 85, 2], [14, 86, 2]];

export const SUNRISE_TUNE = {
  step: 60 / 124 / 4,
  level: 0.42,
  chords: [
    [35, 59, 62, 66, 69], [31, 59, 62, 66, 67], [38, 57, 62, 66, 69], [33, 57, 61, 64, 71],
    [35, 59, 62, 66, 69], [31, 59, 62, 66, 67], [40, 59, 62, 67, 71], [33, 57, 61, 64, 71],
  ],
  lead: [[], [], DAWN, COASTAL, HORIZON, COASTAL, DAWN, HORIZON],
  bass: [[2, 0, 2, 'slap'], [6, 0, 2, 'slap'], [10, 0, 2, 'slap'], [14, 12, 2, 'slap'], [0, 0, 4, 'sub'], [8, 0, 4, 'sub']],
  comp: ['x.....x.....x...', '...x.....x......'],
  arp: [0, 1, 2, 3, 2, 1, 3, 2],
  pads: true,
  duck: [0.18, 0.34],
  drums: {
    kick: 'x...x...x...x...',
    clap: '....x.......x...',
    open: '..x...x...x...x.',
    hat: 'o.o.o.o.o.o.o.oo',
    fill: '............x.xx',
  },
  voices: {
    slap: { type: 'sawtooth', spread: 5, from: 900, to: 260, q: 3, vol: 0.26 },
    sub: { type: 'sine', spread: 0, from: 260, to: 160, q: 0.5, vol: 0.34 },
    comp: { type: 'triangle', spread: 4, from: 3800, to: 1200, q: 1, vol: 0.12, length: 0.36 },
    pad: { type: 'sawtooth', spread: 14, from: 900, to: 2600, q: 0.7, vol: 0.075, attack: 0.05 },
    arp: { type: 'triangle', spread: 0, from: 5200, to: 1600, q: 2, vol: 0.09 },
    lead: { type: 'sawtooth', spread: 9, from: 4200, to: 2100, q: 1, vol: 0.12, attack: 0.02 },
  },
};
