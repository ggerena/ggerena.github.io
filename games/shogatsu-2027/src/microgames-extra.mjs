import { between, bump, clamp, finish, mark, shuffle } from './micro-core.mjs';
import { startVolley, swing, watchDrop } from './volley.mjs';

export const KITE = [
  { goal: 700, width: 0.35 },
  { goal: 900, width: 0.3 },
  { goal: 1000, width: 0.25 },
];
const KITE_RISE = 0.8;
const KITE_FALL = -0.6;
const KITE_LAG_MS = 90;

export const kiteAt = (s) => ({ x: 48, y: 120 - s.height * 270 });

export const kiteZone = (s) => ({ from: s.center - KITE[s.level - 1].width / 2, to: s.center + KITE[s.level - 1].width / 2 });

export const kiteProgress = (s) => Math.min(1, s.good / KITE[s.level - 1].goal);

export function kiteInside(s) {
  const zone = kiteZone(s);
  return s.height >= zone.from && s.height <= zone.to;
}

function letGo(s) {
  s.holding = false;
}

const kite = {
  create: (level, rng) => ({ holding: false, height: 0, speed: 0, good: 0, center: between(rng, 0.5, 0.75) }),
  step(s, dt) {
    const target = s.holding ? KITE_RISE : KITE_FALL;
    s.speed += (target - s.speed) * (1 - Math.exp(-dt / KITE_LAG_MS));
    s.height = clamp(s.height + (s.speed * dt) / 1000, 0, 1);
    if (!kiteInside(s)) return;
    s.good += dt;
    if (!s.combo && kiteProgress(s) >= 0.5) bump(s, kiteAt(s));
    if (kiteProgress(s) === 1) finish(s, true, 'kite');
  },
  press(s) {
    s.holding = true;
  },
  release: letGo,
  cancel: letGo,
};

const ENVELOPES = [
  { red: 2, oni: 0 },
  { red: 3, oni: 1 },
  { red: 4, oni: 2 },
];
const ENVELOPE_SLOTS = [-48, 72].flatMap((y) => [-112, 0, 112].map((x) => ({ x, y })));
export const ENVELOPE_HALF = { x: 46, y: 54 };

const covers = (one, point) => Math.abs(point.x - one.x) <= ENVELOPE_HALF.x && Math.abs(point.y - one.y) <= ENVELOPE_HALF.y;

const otoshidama = {
  create(level, rng) {
    const { red, oni } = ENVELOPES[level - 1];
    const slots = shuffle(ENVELOPE_SLOTS, rng).slice(0, red + oni);
    return { envelopes: slots.map((slot, i) => ({ ...slot, oni: i >= red, takenAt: null })) };
  },
  step() {},
  press(s, point) {
    const one = s.envelopes.find((item) => item.takenAt === null && covers(item, point));
    if (!one) return;
    if (one.oni) {
      finish(s, false, 'oni');
      return;
    }
    one.takenAt = s.t;
    bump(s, { x: one.x, y: one.y });
    if (s.envelopes.every((item) => item.oni || item.takenAt !== null)) finish(s, true, 'otoshidama');
  },
};

export const PLAY_HEIGHT = 340;
export const SOBA_GOAL = [0.35, 0.5, 0.65].map((share) => share * PLAY_HEIGHT);
const SOBA_KEY_PULL = 0.1 * PLAY_HEIGHT;
const SOBA_BOWL_TOP = 10;

export const sobaProgress = (s) => Math.min(1, s.pulled / SOBA_GOAL[s.level - 1]);

function pull(s, amount) {
  s.pulled += Math.max(0, amount);
  mark(s, sobaProgress(s), { x: 0, y: -30 });
}

function dropNoodles(s) {
  s.grab = null;
}

const soba = {
  create: () => ({ pulled: 0, grab: null }),
  step() {},
  press(s, point) {
    if (!point) pull(s, SOBA_KEY_PULL);
    else if (s.pulled > 0 || point.y > SOBA_BOWL_TOP) s.grab = point;
  },
  move(s, point) {
    if (!s.grab) return;
    pull(s, s.grab.y - point.y);
    s.grab = point;
  },
  release: dropNoodles,
  cancel: dropNoodles,
};

const RALLY = [
  { need: 1, window: 650, first: [1500, 2500], gap: [0, 0] },
  { need: 2, window: 520, first: [1100, 1500], gap: [1200, 1500] },
  { need: 2, window: 400, first: [900, 1200], gap: [1050, 1300] },
];

const hanetsuki = {
  create(level, rng) {
    const { need, window, first, gap } = RALLY[level - 1];
    const start = between(rng, ...first);
    const impacts = [start, start + between(rng, ...gap)].slice(0, need);
    return startVolley({ need, impacts, windows: [window], maxSlips: 1, failWhy: 'drop', lead: 650, from: { x: 92, y: -112 } });
  },
  step: watchDrop,
  press: swing,
};

const boss = {
  create: () => startVolley({
    need: 3,
    impacts: [1600, 3400, 5200, 7200],
    windows: [650, 550, 450],
    maxSlips: 2,
    failWhy: 'smash',
    lead: 800,
    from: { x: 0, y: -88 },
  }),
  step: watchDrop,
  press: swing,
};

export const EXTRA_MICROS = { kite, otoshidama, soba, hanetsuki, boss };
