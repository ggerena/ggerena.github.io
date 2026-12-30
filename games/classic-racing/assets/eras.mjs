// Era catalogue and pacing for Classic Racing, from the first arcade cabinets (1974) to the mountain circuit (2004).

export const ERA_RUN_LAP_S = 15;

const CHAIN = [
  { id: 'crt', badge: 'eraCrt', year: 1974, label: 'CRT', goal: 8, speed: 70 },
  { id: 'night', badge: 'eraNight', year: 1976, label: 'NIGHT', goal: 0, seconds: 18, speed: 75 },
  { id: 'monaco', badge: 'eraMonaco', year: 1979, label: 'MONACO', goal: 8, speed: 80 },
  { id: 'rally', badge: 'eraRally', year: 1980, label: 'RALLY', goal: 10, speed: 80, hasCoins: true, flags: true },
  {
    id: 'lcd', badge: 'eraLcd', year: 1981, label: 'LCD', goal: 18, speed: 85,
    minGap: 1, twoCarChance: 0.35, baseTickMs: 420, minTickMs: 330, tickStepMs: 12, tickEvery: 2,
  },
  { id: 'turbo', badge: 'eraTurbo', year: 1981, label: 'TURBO', goal: 12, speed: 150 },
  { id: 'eight-bit', badge: 'era8', year: 1985, label: '8 BIT', goal: 16, speed: 190, hasCoins: true },
  { id: 'sixteen-bit', badge: 'era16', year: 1991, label: '16 BIT', goal: 26, speed: 240, hasCoins: true },
  { id: 'thirty-two-bit', badge: 'era32', year: 1993, label: '32 BIT', goal: 32, speed: 300, hasCoins: true },
  { id: 'oval', badge: 'eraOval', year: 1994, label: 'OVAL', goal: 26, speed: 320, hasCoins: true, bonusLives: 1 },
  { id: 'antigrav', badge: 'eraAntigrav', year: 1995, label: 'ANTIGRAV', goal: 24, speed: 360, hasCoins: true },
  { id: 'sixty-four-bit', badge: 'era64', year: 1997, label: '64 BIT', goal: 28, speed: 310, hasCoins: true, bonusLives: 1 },
  { id: 'one-twenty-eight-bit', badge: 'era128', year: 2001, label: '128 BIT', goal: 28, speed: 320, hasCoins: true },
  { id: 'street', badge: 'eraStreet', year: 2003, label: 'STREET', goal: 26, speed: 325, hasCoins: true, bonusLives: 1 },
  { id: 'summit', badge: 'eraSummit', year: 2004, label: 'SUMMIT', goal: 30, speed: 330 },
];

// Levels kept with their road, music and renderer, but outside the race.
const ARCHIVED = [
  { id: 'modern-hd', badge: 'eraHd', year: 2025, label: 'HD', goal: 24, speed: 330, hasCoins: true },
];

export const ERA_ORDER = CHAIN.map((info) => info.id);
export const START_ERA = ERA_ORDER[0];
export const FINAL_ERA = ERA_ORDER.at(-1);
export const COCKPIT_ERAS = new Set(['thirty-two-bit', 'oval', 'antigrav', 'sixty-four-bit', 'one-twenty-eight-bit', 'street', 'summit', 'modern-hd']);

const totalUpTo = (i) => CHAIN.slice(0, i).reduce((sum, { goal }) => sum + goal, 0);

export const META_PASSES = totalUpTo(CHAIN.length);

export const ERAS = Object.fromEntries([...CHAIN, ...ARCHIVED].map((info, i) => [info.id, {
  title: `${info.year} · ${info.label}`,
  next: ERA_ORDER[i + 1] || null,
  startAt: totalUpTo(i),
  evolveAt: totalUpTo(i + 1),
  hasCoins: false,
  ...info,
}]));

export function supportsCockpit(era) {
  return COCKPIT_ERAS.has(era);
}

export function eraInfo(id) {
  return ERAS[id] || ERAS[START_ERA];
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

export function speedFor(era) {
  return eraInfo(era).speed;
}

export function levelSeconds({ mode, era }) {
  return mode === 'era-run' ? ERA_RUN_LAP_S : eraInfo(era).seconds || 0;
}

export function awaitsDriver({ mode, era, sim }) {
  return mode === 'era-run' && era === FINAL_ERA && !sim.steered;
}

export function levelProgress(state) {
  const seconds = levelSeconds(state);
  const total = seconds || eraInfo(state.era).goal;
  const reached = Math.min(total, seconds ? state.lapT : state.levelPassed);
  const done = Math.floor(reached);
  return { done, total, passes: state.levelPassed, left: Math.max(1, Math.ceil(total - reached)), timed: seconds > 0, share: reached / total, text: `${done}/${total}${seconds ? ' s' : ''}` };
}
