import { between, clamp, distance, finish, shuffle } from './micro-core.mjs';
import { EXTRA_MICROS } from './microgames-extra.mjs';
import { FINAL_MICROS } from './microgames-final.mjs';

export const MICRO_IDS = ['mochi', 'snow', 'bell', 'mikan', 'sheep', 'kite', 'otoshidama', 'soba', 'hanetsuki', 'fukuwarai', 'koma', 'daruma'];
export const BOSS_ID = 'boss';
export const EDGE = 145;
export const SNOW_TELL = 480;
export const SNOW_Y = 108;
export const MIKAN_TOP = -58;

const none = () => {};

const MOCHI_BEATS = [
  [['paws', 900, 1500], ['open', 800, 800]],
  [['paws', 600, 1000], ['feint', 360, 360], ['paws', 350, 600], ['open', 620, 620]],
  [['paws', 500, 800], ['feint', 320, 320], ['paws', 300, 500], ['feint', 320, 320], ['paws', 300, 300], ['open', 480, 480]],
];

export function mochiAt(s) {
  const total = s.beats.reduce((sum, beat) => sum + beat.ms, 0);
  let local = s.t % total;
  for (const beat of s.beats) {
    if (local < beat.ms) return { ...beat, local };
    local -= beat.ms;
  }
  return { ...s.beats[0], local: 0 };
}

const mochi = {
  create: (level, rng) => ({
    beats: MOCHI_BEATS[level - 1].map(([kind, min, max]) => ({ kind, ms: between(rng, min, max) })),
  }),
  step: none,
  press(s) {
    const { kind } = mochiAt(s);
    finish(s, kind === 'open', kind === 'open' ? 'mochi' : kind);
  },
};

const SNOW = [
  { every: 1250, flight: 740 },
  { every: 1050, flight: 550 },
  { every: 950, flight: 450, pair: true },
];
const SNOW_ALIGN = 0.7;
const SNOW_SPEED = 900;
const SNOW_KEY_SPEED = 420;
export const SNOW_ONIS = [-110, 0, 110];

export function ballAt(ball) {
  const k = Math.max(0, ball.age - SNOW_TELL) / ball.flight;
  return { x: ball.from + (ball.to - ball.from) * Math.min(1, k / SNOW_ALIGN), y: -100 + (SNOW_Y + 100) * k, k };
}

function throwSnow(s, to) {
  s.balls.push({ oni: s.thrown % 3, from: SNOW_ONIS[s.thrown % 3], to, age: 0, flight: SNOW[s.level - 1].flight });
  s.thrown += 1;
}

function moveSheep(s, dt) {
  s.target = clamp(s.target + (s.axis * SNOW_KEY_SPEED * dt) / 1000, -EDGE, EDGE);
  const reach = (SNOW_SPEED * dt) / 1000;
  s.x += clamp(s.target - s.x, -reach, reach);
}

function hitsSheep(s, ball) {
  const at = ballAt(ball);
  return Math.abs(at.y - SNOW_Y) < 24 && Math.abs(at.x - s.x) < 42;
}

function aim(s, { x }) {
  s.target = clamp(x, -EDGE, EDGE);
}

const snow = {
  survive: true,
  create: (level, rng) => ({ x: 0, target: 0, balls: [], thrown: Math.floor(rng() * 3), nextAt: 150 }),
  step(s, dt) {
    const rule = SNOW[s.level - 1];
    moveSheep(s, dt);
    if (s.t >= s.nextAt) {
      s.nextAt += rule.every;
      throwSnow(s, s.x);
      if (rule.pair) throwSnow(s, s.x > 0 ? s.x - 150 : s.x + 150);
    }
    s.balls.forEach((ball) => { ball.age += dt; });
    s.balls = s.balls.filter((ball) => ballAt(ball).k < 1.03);
    if (s.balls.some((ball) => hitsSheep(s, ball))) finish(s, false, 'hit');
  },
  press: aim,
  move: aim,
};

export const BELL = [
  { rise: 1200, width: 0.3, min: 0.72, max: 0.72, sway: 0 },
  { rise: 1000, width: 0.23, min: 0.5, max: 0.8, sway: 0 },
  { rise: 850, width: 0.2, min: 0.55, max: 0.75, sway: 0.1 },
];
const BELL_TAP = 0.12;

export function bellPower(s) {
  const k = (s.held / BELL[s.level - 1].rise) % 2;
  return k <= 1 ? k : 2 - k;
}

export function bellZone(s) {
  const { width, sway } = BELL[s.level - 1];
  const center = s.center + sway * Math.sin(s.t / 380);
  return { from: center - width / 2, to: center + width / 2 };
}

const bell = {
  create: (level, rng) => ({
    holding: false,
    held: 0,
    center: between(rng, BELL[level - 1].min, BELL[level - 1].max),
  }),
  step(s, dt) {
    if (s.holding) s.held += dt;
  },
  press(s) {
    s.holding = true;
    s.held = 0;
  },
  release(s) {
    if (!s.holding) return;
    s.holding = false;
    const power = bellPower(s);
    const zone = bellZone(s);
    if (s.held < BELL[s.level - 1].rise * BELL_TAP) s.held = 0;
    else if (power < zone.from) finish(s, false, 'weak');
    else finish(s, power <= zone.to, power <= zone.to ? 'bell' : 'strong');
  },
  cancel(s) {
    s.holding = false;
    s.held = 0;
  },
};

const MIKAN = [
  { sway: 10, wind: 12, reach: 36 },
  { sway: 24, wind: 28, reach: 31 },
  { sway: 36, wind: 44, reach: 27 },
];
const MIKAN_LIFT = 26;

export const mikanTop = (s) => ({ x: MIKAN[s.level - 1].sway * Math.sin(s.t / 420), y: MIKAN_TOP });

export function mikanAt(s) {
  if (!s.grab) return s.home;
  const push = s.side * MIKAN[s.level - 1].wind * (0.5 - 0.5 * Math.cos(s.t / 300));
  return { x: s.grab.x + push, y: s.grab.y - MIKAN_LIFT };
}

const mikan = {
  create: (level, rng) => {
    const side = rng() < 0.5 ? -1 : 1;
    return { side, home: { x: side * 128, y: 122 }, touch: null, grab: null };
  },
  step: none,
  press(s, point) {
    if (distance(point, s.home) >= 68) return;
    s.touch = point;
    s.grab = point;
  },
  move(s, point) {
    if (s.grab) s.grab = point;
  },
  release(s) {
    if (!s.grab) return;
    const fruit = mikanAt(s);
    const top = mikanTop(s);
    if (Math.abs(fruit.x - top.x) < MIKAN[s.level - 1].reach && Math.abs(fruit.y - top.y) < 44) finish(s, true, 'mikan');
    else s.grab = null;
  },
  cancel(s) {
    s.grab = null;
  },
};

const spot = (x, y) => ({ x, y });
const FLOCK = [
  { every: 1200, slots: [spot(-112, 20), spot(0, 20), spot(112, 20)] },
  { every: 900, slots: [spot(-78, -50), spot(78, -50), spot(-78, 75), spot(78, 75)] },
  { every: 700, slots: [spot(-112, -50), spot(0, -50), spot(112, -50), spot(-112, 75), spot(0, 75), spot(112, 75)] },
];
const SWAP_MS = 380;

export function flockAt(s, index) {
  const { slots } = FLOCK[s.level - 1];
  const one = s.flock[index];
  const k = clamp((s.t - one.movedAt) / SWAP_MS, 0, 1);
  const from = slots[one.from];
  const to = slots[one.slot];
  const hop = one.from === one.slot ? 0 : Math.sin(k * Math.PI) * -26;
  return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k + hop };
}

function swapPair(s) {
  const [a, b] = shuffle(s.flock, s.rng);
  [a.from, b.from] = [a.slot, b.slot];
  [a.slot, b.slot] = [b.slot, a.slot];
  a.movedAt = s.t;
  b.movedAt = s.t;
}

const sheep = {
  create: (level, rng) => ({
    rng,
    nextAt: 600,
    flock: shuffle(FLOCK[level - 1].slots.keys(), rng).map((slot, i) => ({ real: i === 0, slot, from: slot, movedAt: -SWAP_MS })),
  }),
  step(s) {
    if (s.t < s.nextAt) return;
    s.nextAt += FLOCK[s.level - 1].every;
    swapPair(s);
  },
  press(s, point) {
    const near = s.flock
      .map((one, i) => ({ real: one.real, gap: distance(point, flockAt(s, i)) }))
      .sort((a, b) => a.gap - b.gap)[0];
    if (near.gap < 58) finish(s, near.real, near.real ? 'sheep' : 'oni');
  },
};

const MICROS = { mochi, snow, bell, mikan, sheep, ...EXTRA_MICROS, ...FINAL_MICROS };
const NEEDS_POINT = new Set(['snow', 'mikan', 'sheep', 'otoshidama', 'fukuwarai', 'daruma']);

export function createMicro(id, level, rng = Math.random) {
  const base = { id, level, t: 0, axis: 0, outcome: null, why: '', combo: 0, comboAt: -9999, spark: null, slips: 0 };
  return { ...base, ...MICROS[id].create(level, rng) };
}

export function stepMicro(s, dt) {
  if (s.outcome) return;
  s.t += dt;
  MICROS[s.id].step(s, dt);
}

export function sendMicro(s, type, point) {
  const needsPoint = type === 'press' || type === 'move';
  if (s.outcome || (needsPoint && !point && NEEDS_POINT.has(s.id))) return;
  MICROS[s.id][type]?.(s, point);
}

export function timeUp(s) {
  if (s.outcome) return;
  const { survive } = MICROS[s.id];
  finish(s, Boolean(survive), survive ? s.id : 'late');
}
