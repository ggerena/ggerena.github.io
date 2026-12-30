// Era catalogue and pacing for Classic Racing.
// LCD (1981), 8-bit (1985), 16-bit (1991) and 32-bit (1993).

import { EVOLVE_AT, EVOLVE_16_AT, EVOLVE_32_AT } from './transition.mjs';

export const ERA_ORDER = ['lcd', 'eight-bit', 'sixteen-bit', 'thirty-two-bit'];
export const START_ERA = 'lcd';
export const FINAL_ERA = 'thirty-two-bit';

export const ERAS = {
  lcd: {
    id: 'lcd',
    year: 1981,
    label: 'LCD',
    title: 'LCD · 1981',
    next: 'eight-bit',
    evolveAt: EVOLVE_AT,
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
    next: 'sixteen-bit',
    evolveAt: EVOLVE_16_AT,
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
  'sixteen-bit': {
    id: 'sixteen-bit',
    year: 1991,
    label: '16 BIT',
    title: '16 BIT · 1991',
    next: 'thirty-two-bit',
    evolveAt: EVOLVE_32_AT,
    hasCoins: true,
    minGap: 1,
    twoCarChance: 0.3,
    speed: 240,
    baseTickMs: 560,
    minTickMs: 430,
    tickStepMs: 10,
    tickEvery: 2,
  },
  'thirty-two-bit': {
    id: 'thirty-two-bit',
    year: 1993,
    label: '32 BIT',
    title: '32 BIT · 1993',
    next: null,
    evolveAt: Infinity,
    hasCoins: true,
    minGap: 1,
    twoCarChance: 0.45,
    speed: 300,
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
