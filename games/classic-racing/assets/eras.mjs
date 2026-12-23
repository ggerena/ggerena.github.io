// Era catalogue and pacing for Classic Racing.
// Phase 1 ships LCD (1981) and 8-bit (1985).

export const ERA_ORDER = ['lcd', 'eight-bit'];
export const START_ERA = 'lcd';
export const FINAL_ERA = 'eight-bit';

export const ERAS = {
  lcd: {
    id: 'lcd',
    year: 1981,
    label: 'LCD',
    title: 'LCD · 1981',
    next: 'eight-bit',
    hasCoins: false,
    minGap: 2,
    twoCarChance: 0.1,
    speed: 85,
    baseTickMs: 660,
    minTickMs: 540,
    tickStepMs: 12,
    tickEvery: 2,
  },
  'eight-bit': {
    id: 'eight-bit',
    year: 1985,
    label: '8 BIT',
    title: '8 BIT · 1985',
    next: null,
    hasCoins: true,
    coinChance: 0.62,
    minGap: 1,
    twoCarChance: 0.3,
    speed: 190,
    baseTickMs: 560,
    minTickMs: 430,
    tickStepMs: 10,
    tickEvery: 2,
  },
};

export function eraInfo(id) {
  return ERAS[id] || ERAS.lcd;
}

export function nextEraOf(id) {
  return eraInfo(id).next;
}

export function isFinalEra(id) {
  return !eraInfo(id).next;
}

export function tickMsForEra(era, passed = 0) {
  const info = eraInfo(era);
  const steps = Math.floor(Math.max(0, passed) / info.tickEvery);
  return Math.max(info.minTickMs, info.baseTickMs - steps * info.tickStepMs);
}

export function twoCarChanceFor(era, passed = 0) {
  const info = eraInfo(era);
  if (era === 'eight-bit' && passed >= 18) return Math.max(info.twoCarChance, 0.4);
  return info.twoCarChance;
}

export function speedFor(era) {
  return eraInfo(era).speed;
}
