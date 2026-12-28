const CORRECTION = '#C8352E';

const NOTEBOOK = Object.freeze({
  id: 1,
  key: 'notebook',
  titleKey: 'world1',
  back: '#F5E9CE',
  line: 'rgba(24,84,106,0.17)',
  speck: '#CDB58C',
  glow: '#FFF9EA',
  ground: '#18546A',
  groundEdge: '#0F3B4C',
  rim: '#FBF4E2',
  pit: 'rgba(24,84,106,0.22)',
  frame: '#E3CB9E',
  trace: '#18546A',
  smudge: '52,51,66',
  tones: Object.freeze(['#BFCBA4', '#EBCB8B', '#EDBFA6', '#BCD6D2']),
});

const BLUEPRINT = Object.freeze({
  id: 2,
  key: 'blueprint',
  titleKey: 'world2',
  back: '#2A7196',
  line: 'rgba(234,246,242,0.17)',
  speck: '#1D5876',
  glow: '#5C9DBB',
  ground: '#123F55',
  groundEdge: '#0B2C3D',
  rim: '#EAF6F2',
  pit: 'rgba(11,44,61,0.5)',
  frame: '#DCE9E4',
  trace: '#EAF6F2',
  smudge: '234,246,242',
  tones: Object.freeze(['#35809F', '#3F8DAC', '#24658A', '#4C9AB6']),
});

const NIGHT = Object.freeze({
  id: 3,
  key: 'night',
  titleKey: 'world3',
  back: '#343159',
  line: 'rgba(245,233,206,0.05)',
  speck: '#211F3D',
  glow: '#5A5088',
  ground: '#15182A',
  groundEdge: '#090B16',
  rim: '#F5E9CE',
  pit: 'rgba(9,11,22,0.55)',
  frame: '#14131F',
  trace: '#F5E9CE',
  smudge: '245,233,206',
  tones: Object.freeze(['#454173', '#574B86', '#292748', '#F2D58A']),
});

export const WORLDS = Object.freeze([NOTEBOOK, BLUEPRINT, NIGHT]);

export function worldOfLevel(levelId) {
  return WORLDS[Math.min(2, Math.max(0, Math.ceil(levelId / 2) - 1))];
}

export { CORRECTION };
