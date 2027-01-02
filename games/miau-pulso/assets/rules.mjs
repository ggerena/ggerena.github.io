export const PERFECT = 0.055;
export const GOOD = 0.135;
export const CHORD = 0.08;
export const PASS = 0.7;
export const MAX_FAILS = 4;
export const BAND_STEP = 8;
export const BAND_MAX = 4;
export const STRAY_COST = 0.5;

const SYMBOL = { '^': 'peak', n: 'tunnel', o: 'diamond' };

export const TRACKS = [
  {
    id: 'tutorial',
    bpm: 72,
    tutorial: true,
    bars: [
      '....^...', '....^...', '^...^...', '....n...',
      '....n...', 'n...n...', '^...n...', 'n...^...',
      '^.n.^...', '....o...', '^...o...', 'n...o...',
    ],
  },
  {
    id: 'patitas',
    bpm: 96,
    bars: [
      '....^...', '^...n...', 'n...^...', '^.^.n...',
      'n.n.^...', '^...n.n.', '^.n.^.n.', '^.^.n.n.',
      'n...^...', '^.n.n.^.', '^.^.n.^.', 'n.n.^.n.',
      '^.n.^.^.', 'n.^.n.n.', '^.^.n.n.', '^.n.^...',
    ],
  },
  {
    id: 'bigotes',
    bpm: 120,
    bars: [
      '....^...', 'n...^...', 'o...n...', '^.n.o...',
      '^.n.^.n.', 'o...o...', 'n.^.n.^.', 'o...^.n.',
      '^.n.o...', 'n.^.o...', '^.n.^.o.', '..n.^.n.',
      'o...n.^.', 'n.^.n.o.', '..^.n.^.', 'o.n.^.n.',
      '^.o.n...', 'n.o.^...', '^.n.^.n.', 'o...o...',
    ],
  },
  {
    id: 'medianoche',
    bpm: 144,
    bars: [
      '....^...', 'n...^...', '^..n..^.', 'n...o...',
      'n..^..n.', '^...o...', '^..n..^.', 'n.^.n...',
      '...^..n.', '^..n..o.', '...n..^.', 'n..^..o.',
      '..^.n.^.', 'n..^..n.', 'o..^..n.', '^.n.^...',
      '...n..^.', 'n..o..^.', '...^..n.', 'o..n..^.',
      'n.^.n.^.', '^..n..o.', 'n..^..n.', '^..n..o.',
    ],
  },
];

export function buildChart(track) {
  const slot = 30 / track.bpm;
  const chart = [];
  track.bars.forEach((bar, b) => {
    [...bar].forEach((ch, i) => {
      if (SYMBOL[ch]) chart.push({ t: (b * 8 + i) * slot, type: SYMBOL[ch], bar: b, state: '', id: chart.length });
    });
  });
  return chart;
}

export const songLength = (track) => (track.bars.length * 240) / track.bpm;

export function buildDemo(track) {
  const beat = 60 / track.bpm;
  const hasDiamond = track.bars.some((bar) => bar.includes('o'));
  const steps = hasDiamond ? [[-7, 'peak'], [-5, 'tunnel'], [-3, 'diamond']] : [[-6, 'peak'], [-3, 'tunnel']];
  return steps.map(([b, type], i) => ({ t: b * beat, type, bar: 0, state: '', demo: true, id: -1 - i }));
}
