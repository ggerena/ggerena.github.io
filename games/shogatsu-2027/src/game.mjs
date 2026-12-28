import { shuffle } from './micro-core.mjs';
import { hasLearned } from './learned.mjs';
import { BOSS_ID, MICRO_IDS, createMicro, sendMicro, stepMicro, timeUp } from './microgames.mjs';

export const GAME_ID = 'shogatsu-2027';
export const VERSION = '0.4.14';
export const LIVES = 3;
export const ROUNDS_PER_LEVEL = 5;
export const MAX_LEVEL = 3;
export const BOSS_EVERY = 10;
export const BOSS_SCORE = 300;
export const HITSTOP_MS = 60;

const PHASE_MS = { intro: 1450, result: 550, speed: 1100 };
const ACT_MS = [4000, 3500, 3000];
const BOSS_MS = 8000;
const ARROW_STARTS = new Set(['snow', 'koma']);
const STEP_MS = 16;
const EPSILON = 1e-6;
const RANKS = [
  { id: 'cho', min: 15 },
  { id: 'dai', min: 10 },
  { id: 'chu', min: 5 },
  { id: 'sho', min: 0 },
];

export const rankFor = (won) => RANKS.find((rank) => won >= rank.min).id;

const actMs = (g) => (g.micro.id === BOSS_ID ? BOSS_MS : ACT_MS[g.level - 1]);

export const phaseMs = (g) => (g.phase === 'act' ? actMs(g) : PHASE_MS[g.phase]);

function enter(g, phase) {
  g.phase = phase;
  g.t = 0;
}

function startRound(g, id) {
  g.micro = createMicro(id, g.level, g.rng);
  g.micro.axis = g.axis;
  g.learned = false;
  enter(g, 'intro');
  return [{ type: 'round', id }];
}

function drawCard(g) {
  if (!g.deck.length) {
    g.deck = shuffle(g.pool, g.rng);
    if (g.deck[0] === g.lastCard) g.deck.push(g.deck.shift());
  }
  g.lastCard = g.deck.shift();
  return g.lastCard;
}

const isBossRound = (g) => (g.played + 1) % BOSS_EVERY === 0;

function pickRound(g) {
  if (g.only) return g.only;
  return isBossRound(g) ? BOSS_ID : drawCard(g);
}

const nextRound = (g) => startRound(g, pickRound(g));

export function createGame(rng = Math.random, { pool = MICRO_IDS, only = '' } = {}) {
  const g = { rng, pool, only, deck: [], lastCard: '', micro: null, phase: '', t: 0, acc: 0, axis: 0, learned: false, elapsed: 0, level: 1, lives: LIVES, played: 0, won: 0, score: 0 };
  nextRound(g);
  return g;
}

export function restartRound(g) {
  g.axis = g.acc = 0;
  if (g.phase !== 'intro' && g.phase !== 'act') return;
  const { id, hits, slips, combo } = g.micro;
  startRound(g, id);
  if (id === BOSS_ID) Object.assign(g.micro, { hits, slips, combo });
}

function reward(g, id) {
  g.won += 1;
  if (id !== BOSS_ID) {
    g.score += 100 * g.level;
    return;
  }
  g.score += BOSS_SCORE;
  g.lives = Math.min(LIVES, g.lives + 1);
}

function settle(g) {
  const { id, outcome, why } = g.micro;
  const win = outcome === 'win';
  g.played += 1;
  if (win) reward(g, id);
  else g.lives -= 1;
  enter(g, 'result');
  return [{ type: 'result', id, win, why }];
}

function afterResult(g) {
  if (g.lives === 0) {
    enter(g, 'over');
    return [{ type: 'over' }];
  }
  if (g.level === MAX_LEVEL || g.played % ROUNDS_PER_LEVEL) return nextRound(g);
  g.level += 1;
  enter(g, 'speed');
  return [{ type: 'speed', level: g.level }];
}

const PHASE_END = {
  intro(g) {
    enter(g, 'act');
    return [];
  },
  act(g) {
    timeUp(g.micro);
    return settle(g);
  },
  result: afterResult,
  speed: nextRound,
};

function react(g, action) {
  const { combo, slips } = g.micro;
  action();
  const { micro } = g;
  g.learned ||= hasLearned(micro);
  if (micro.outcome) return settle(g);
  if (micro.combo > combo) return [{ type: 'combo', count: micro.combo, at: micro.spark }];
  return micro.slips > slips ? [{ type: 'slip' }] : [];
}

function advance(g, ms) {
  g.t += ms;
  g.elapsed += ms;
  if (g.phase === 'act') {
    const events = react(g, () => stepMicro(g.micro, ms));
    if (events.length) return events;
  }
  return g.t >= phaseMs(g) - EPSILON ? PHASE_END[g.phase](g) : [];
}

export function tick(g, dt) {
  const out = [];
  let step;
  g.acc += dt;
  while (g.phase !== 'over' && g.acc >= (step = Math.min(STEP_MS, phaseMs(g) - g.t)) - EPSILON) {
    g.acc -= step;
    out.push(...advance(g, step));
  }
  return out;
}

function openEarly(g, type, point) {
  if (type !== 'press') return;
  enter(g, 'act');
  sendMicro(g.micro, type, point);
  if (g.micro.outcome !== 'lose') return;
  g.micro.outcome = null;
  g.micro.why = '';
}

const ACTIONS = {
  intro: openEarly,
  act: (g, type, point) => sendMicro(g.micro, type, point),
};

export function send(g, type, point) {
  const action = ACTIONS[g.phase];
  return action ? react(g, () => action(g, type, point)) : [];
}

export function steer(g, axis) {
  g.axis = axis;
  g.micro.axis = axis;
  if (axis && g.phase === 'intro' && ARROW_STARTS.has(g.micro.id)) enter(g, 'act');
}
