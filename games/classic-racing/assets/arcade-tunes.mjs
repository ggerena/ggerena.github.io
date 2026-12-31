// Original tunes of 1994 (90s arcade speedway rock), 1995 (hypnotic trance), 2003 (night breaks) and 2004 (jazz fusion). Same format as club-tunes.
const HOOK = [[0, 74, 2], [2, 74, 1], [4, 81, 3], [8, 79, 2], [10, 78, 2], [12, 74, 4]];
const SHOUT = [[0, 78, 3], [3, 81, 3], [6, 83, 2], [8, 86, 4], [12, 85, 2], [14, 83, 2]];
const CLIMB = [[0, 79, 2], [2, 81, 2], [4, 83, 2], [6, 86, 4], [10, 88, 2], [12, 90, 4]];
const CHEQUER = [[0, 90, 2], [2, 88, 2], [4, 86, 3], [8, 88, 3], [12, 90, 4]];

export const OVAL_TUNE = {
  step: 60 / 152 / 4,
  level: 0.46,
  chords: [
    [38, 50, 57, 62, 66], [38, 50, 57, 62, 66], [43, 55, 62, 67, 71], [45, 57, 64, 69, 73],
    [47, 54, 59, 66, 71], [43, 55, 62, 67, 71], [45, 57, 64, 69, 73], [45, 57, 64, 69, 73],
  ],
  lead: [HOOK, SHOUT, CLIMB, SHOUT, HOOK, CLIMB, SHOUT, CHEQUER],
  bass: [
    [0, 0, 2, 'slap'], [2, 0, 2, 'slap'], [4, 0, 2, 'slap'], [6, 0, 2, 'slap'],
    [8, 0, 2, 'slap'], [10, 0, 2, 'slap'], [12, 7, 2, 'pop'], [14, 12, 2, 'pop'],
    [0, 0, 4, 'sub'], [8, 0, 4, 'sub'],
  ],
  comp: ['x.x.x.x.x.x.x.x.', 'x.x.x..xx.x.x.x.'],
  arp: [],
  pads: false,
  duck: [0.85, 0.08],
  drums: {
    kick: 'x.....x.x.x.....',
    snare: '....x.......x..o',
    hat: 'x.x.x.x.x.x.x.x.',
    open: '..x...x...x...x.',
    fill: '........xxxx.xxx',
  },
  voices: {
    slap: { type: 'sawtooth', spread: 4, from: 1800, to: 420, q: 4, vol: 0.28 },
    pop: { type: 'sawtooth', spread: 6, from: 2600, to: 700, q: 4, vol: 0.2 },
    sub: { type: 'sine', spread: 0, from: 260, to: 140, q: 0.5, vol: 0.34 },
    comp: { type: 'sawtooth', spread: 12, from: 4200, to: 1400, q: 3, vol: 0.13, length: 0.16 },
    lead: { type: 'sawtooth', spread: 14, from: 6800, to: 3200, q: 2, vol: 0.17 },
  },
};

const SIGNAL = [[0, 76, 2], [3, 79, 2], [6, 83, 4], [12, 81, 2], [14, 79, 2]];
const ORBIT = [[0, 78, 6], [8, 76, 3], [12, 74, 4]];
const VECTOR = [[2, 83, 2], [5, 86, 2], [8, 88, 5], [14, 86, 2]];

export const ANTIGRAV_TUNE = {
  step: 60 / 140 / 4,
  level: 0.44,
  chords: [
    [40, 59, 64, 67, 71], [40, 59, 64, 67, 71], [36, 60, 64, 67, 71], [38, 57, 62, 66, 69],
    [40, 59, 64, 67, 71], [43, 59, 62, 67, 71], [36, 60, 64, 67, 71], [47, 57, 63, 66, 69],
  ],
  lead: [[], SIGNAL, [], ORBIT, SIGNAL, VECTOR, ORBIT, VECTOR],
  bass: [[2, 0, 1, 'slap'], [3, 0, 1, 'slap'], [6, 12, 1, 'slap'], [7, 0, 1, 'slap'], [10, 0, 1, 'slap'], [11, 0, 1, 'slap'], [14, 12, 1, 'slap'], [15, 3, 1, 'slap'], [0, 0, 2, 'sub'], [8, 0, 2, 'sub']],
  comp: ['x.....x.........', '..x.....x.......'],
  arp: [0, 2, 3, 1, 2, 3, 0, 3],
  pads: true,
  duck: [0.35, 0.16],
  drums: {
    kick: 'x...x...x...x...',
    clap: '....x.......x...',
    open: '..x...x...x...x.',
    hat: 'oxo.oxo.oxo.oxoo',
    fill: '........x.x.xxxx',
  },
  voices: {
    slap: { type: 'sawtooth', spread: 0, from: 2200, to: 240, q: 13, vol: 0.2 },
    sub: { type: 'sine', spread: 0, from: 280, to: 160, q: 0.5, vol: 0.28 },
    comp: { type: 'sawtooth', spread: 12, from: 4600, to: 1000, q: 2, vol: 0.09, length: 0.3 },
    pad: { type: 'sawtooth', spread: 14, from: 600, to: 1700, q: 0.8, vol: 0.05, attack: 0.25 },
    arp: { type: 'square', spread: 0, from: 3800, to: 900, q: 7, vol: 0.05 },
    lead: { type: 'sawtooth', spread: 13, from: 6200, to: 2800, q: 2, vol: 0.13 },
  },
};

const CREEP = [[0, 72, 3], [3, 75, 1], [4, 72, 2], [10, 70, 2], [12, 67, 4]];
const FLASH = [[2, 79, 2], [4, 78, 2], [6, 75, 3], [10, 72, 2], [12, 75, 4]];
const SIREN = [[0, 84, 2], [4, 82, 2], [8, 79, 6]];

export const STREET_TUNE = {
  step: 60 / 116 / 4,
  level: 0.46,
  chords: [
    [36, 55, 60, 63, 67], [36, 55, 60, 63, 67], [32, 56, 60, 63, 67], [34, 53, 58, 62, 65],
    [36, 55, 60, 63, 67], [41, 56, 60, 63, 68], [32, 56, 60, 63, 67], [31, 55, 59, 62, 65],
  ],
  lead: [[], CREEP, [], FLASH, CREEP, SIREN, FLASH, SIREN],
  bass: [[0, 0, 3, 'sub'], [0, 0, 2, 'slap'], [3, 0, 1, 'slap'], [6, 3, 1, 'slap'], [7, 0, 2, 'sub'], [10, 0, 2, 'slap'], [10, 0, 3, 'sub'], [13, 10, 1, 'slap'], [14, 12, 2, 'slap']],
  comp: ['....x.......x...', '..x.....x..x....'],
  arp: [],
  pads: true,
  duck: [0.6, 0.18],
  drums: {
    kick: 'x..x..x...x..x..',
    snare: '....x..o.o..x...',
    clap: '............x...',
    hat: 'x.xxxoxxx.xxxoxo',
    open: '..........x.....',
    fill: '........x..xx.xx',
  },
  voices: {
    slap: { type: 'sawtooth', spread: 9, from: 1500, to: 200, q: 8, vol: 0.24 },
    sub: { type: 'sine', spread: 0, from: 240, to: 140, q: 0.5, vol: 0.44 },
    comp: { type: 'square', spread: 10, from: 2600, to: 500, q: 4, vol: 0.07, length: 0.2 },
    pad: { type: 'sawtooth', spread: 16, from: 500, to: 1100, q: 1, vol: 0.045, attack: 0.4 },
    lead: { type: 'sawtooth', spread: 14, from: 3000, to: 1200, q: 5, vol: 0.13 },
  },
};

const CLIMBING = [[0, 78, 2], [3, 81, 1], [4, 83, 3], [8, 81, 2], [11, 78, 1], [12, 76, 4]];
const VALLEY = [[2, 74, 2], [4, 76, 2], [7, 78, 3], [12, 81, 4]];
const RUN = [[0, 85, 1], [1, 83, 1], [2, 81, 2], [6, 78, 2], [8, 79, 2], [11, 81, 1], [12, 83, 4]];
const PEAK = [[0, 86, 3], [4, 85, 2], [7, 83, 1], [8, 81, 6]];

export const SUMMIT_TUNE = {
  step: 60 / 126 / 4,
  level: 0.44,
  chords: [
    [38, 57, 61, 64, 66], [35, 57, 62, 66, 69], [40, 55, 59, 62, 66], [33, 55, 59, 61, 66],
    [43, 54, 59, 62, 66], [42, 57, 61, 64, 69], [40, 55, 59, 62, 67], [33, 55, 61, 64, 66],
  ],
  lead: [[], CLIMBING, VALLEY, RUN, CLIMBING, PEAK, VALLEY, RUN],
  bass: [[0, 0, 3, 'slap'], [3, 7, 1, 'slap'], [4, 12, 2, 'pop'], [7, 0, 1, 'slap'], [8, 0, 2, 'slap'], [10, 7, 1, 'slap'], [11, 12, 1, 'pop'], [14, -1, 2, 'slap']],
  comp: ['x..x......x..x..', '..x...x..x....x.'],
  arp: [],
  pads: false,
  duck: [0.85, 0.08],
  drums: {
    kick: 'x......x..x.....',
    snare: '....x..o.o..x..o',
    hat: 'x.xxx.xxx.xxx.xo',
    open: '..............x.',
    fill: '........x.xxo.xx',
  },
  voices: {
    slap: { type: 'triangle', spread: 0, from: 1900, to: 320, q: 3, vol: 0.4 },
    pop: { type: 'sawtooth', spread: 0, from: 2600, to: 600, q: 4, vol: 0.15 },
    comp: { type: 'sine', spread: 7, from: 3600, to: 1300, q: 1, vol: 0.17, length: 0.42 },
    lead: { type: 'triangle', spread: 5, from: 4800, to: 2200, q: 2, vol: 0.24 },
  },
};

const PASS = [[0, 76, 2], [2, 79, 1], [3, 81, 3], [6, 79, 2], [8, 84, 3], [11, 83, 1], [12, 81, 2], [14, 79, 2]];
const HEADLAMP = [[0, 81, 1], [2, 81, 1], [3, 84, 3], [8, 83, 2], [10, 79, 2], [12, 76, 4]];
const RIDGE_LINE = [[2, 77, 2], [4, 81, 2], [6, 84, 3], [10, 86, 2], [12, 84, 4]];
const LAST_BEND = [[0, 83, 2], [2, 86, 2], [4, 88, 4], [8, 86, 2], [10, 83, 2], [12, 80, 2], [14, 83, 2]];
const REPLY = [[0, 84, 3], [4, 86, 1], [5, 84, 1], [6, 81, 4], [12, 79, 2], [14, 76, 2]];
const REPLY_HIGH = [[0, 88, 3], [4, 86, 1], [5, 84, 1], [6, 86, 4], [12, 83, 4]];

export const TOUGE_TUNE = {
  step: 60 / 155 / 4,
  level: 0.42,
  chords: [
    ...Array.from({ length: 2 }, () => [
      [45, 57, 60, 64, 69], [41, 57, 60, 65, 69], [43, 55, 59, 62, 67], [40, 55, 59, 64, 67],
      [41, 57, 60, 65, 69], [43, 59, 62, 67, 71], [38, 57, 62, 65, 69], [40, 56, 59, 64, 68],
    ]).flat(),
  ],
  lead: [PASS, RIDGE_LINE, HEADLAMP, [], PASS, HEADLAMP, RIDGE_LINE, LAST_BEND, REPLY, RIDGE_LINE, REPLY_HIGH, [], PASS, REPLY, RIDGE_LINE, LAST_BEND],
  bass: [[2, 0, 1, 'slap'], [3, 12, 1, 'slap'], [6, 0, 1, 'slap'], [7, 12, 1, 'slap'], [10, 0, 1, 'slap'], [11, 12, 1, 'slap'], [14, 0, 1, 'slap'], [15, 7, 1, 'slap'], [0, 0, 2, 'sub'], [8, 0, 2, 'sub']],
  comp: ['..x...x...x...x.', '..x...x..x..x.x.'],
  arp: [],
  pads: false,
  duck: [0.45, 0.14],
  drums: {
    kick: 'x...x...x...x...',
    clap: '....x.......x...',
    open: '..x...x...x...x.',
    hat: 'x.oxx.oxx.oxx.ox',
    fill: '........x.xxx.xx',
  },
  voices: {
    slap: { type: 'sawtooth', spread: 0, from: 2600, to: 320, q: 7, vol: 0.2 },
    sub: { type: 'sine', spread: 0, from: 280, to: 160, q: 0.5, vol: 0.28 },
    comp: { type: 'sawtooth', spread: 10, from: 5200, to: 1300, q: 2, vol: 0.08, length: 0.13 },
    lead: { type: 'sawtooth', spread: 15, from: 7600, to: 3600, q: 2, vol: 0.13 },
  },
};
