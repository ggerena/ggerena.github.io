(() => {
'use strict';
const modules = {};
modules['micro-core'] = (() => {
const PULSE_MS = 100;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const between = (rng, min, max) => min + rng() * (max - min);
const mix = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });

function shuffle(list, rng) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function finish(s, win, why) {
  s.outcome = win ? 'win' : 'lose';
  s.why = why;
}

function bump(s, spark) {
  s.combo += 1;
  s.comboAt = s.t;
  s.spark = spark;
}

const PARTS = 3;

function mark(s, progress, spark) {
  if (progress === 1) finish(s, true, s.id);
  else if (Math.floor(progress * PARTS) > s.combo) bump(s, spark);
}

const pulse = (s, age = 0) => 1 + 0.15 * Math.max(0, 1 - (s.t + age - s.comboAt) / PULSE_MS);
return { clamp, distance, between, mix, shuffle, finish, bump, mark, pulse };
})();
modules['microgames-final'] = (() => {
const { bump, clamp, distance, finish, mark, mix, shuffle } = modules['micro-core'];

const FACE = { x: 0, y: -60 };
const SLOTS = { nose: { x: 0, y: -52 }, mouth: { x: 0, y: -12 }, eyes: { x: 0, y: -92 } };
const KINDS = Object.keys(SLOTS);
const SNAP = [36, 32, 28];
const TRAY = { xs: [-112, 0, 112], y: 124 };
const GRAB_REACH = 62;

function dropPiece(s) {
  s.held = null;
}

function place(s, piece) {
  Object.assign(piece, SLOTS[piece.kind], { placed: true });
  s.held = null;
  bump(s, SLOTS[piece.kind]);
  if (s.pieces.every((one) => one.placed)) finish(s, true, s.id);
}

const fukuwarai = {
  create(level, rng) {
    const xs = shuffle(TRAY.xs, rng);
    return { held: null, pieces: KINDS.slice(0, level).map((kind, i) => ({ kind, x: xs[i], y: TRAY.y, placed: false })) };
  },
  step() {},
  press(s, point) {
    const [near] = s.pieces.filter((one) => !one.placed).sort((a, b) => distance(a, point) - distance(b, point));
    if (distance(near, point) <= GRAB_REACH) s.held = { piece: near, dx: near.x - point.x, dy: near.y - point.y };
  },
  move(s, point) {
    if (!s.held) return;
    const { piece, dx, dy } = s.held;
    piece.x = clamp(point.x + dx, -165, 165);
    piece.y = clamp(point.y + dy, -150, 150);
    if (distance(piece, SLOTS[piece.kind]) <= SNAP[s.level - 1]) place(s, piece);
  },
  release: dropPiece,
  cancel: dropPiece,
};

const DEGREE = Math.PI / 180;
const KOMA_GOAL = [270, 450, 630].map((degrees) => degrees * DEGREE);
const KOMA_KEY = 60 * DEGREE;
const KOMA_JUMP = 120 * DEGREE;
const KOMA_RING = { min: 35, max: 155 };

const komaTurned = (s) => s.banked + s.peak;
const komaProgress = (s) => Math.min(1, komaTurned(s) / KOMA_GOAL[s.level - 1]);

function angleAt({ x, y }) {
  const radius = Math.hypot(x, y);
  return radius >= KOMA_RING.min && radius <= KOMA_RING.max ? Math.atan2(y, x) : null;
}

function bankTurn(s, extra = 0) {
  s.banked += s.peak + extra;
  s.peak = 0;
  s.swing = 0;
}

const markKoma = (s) => mark(s, komaProgress(s), { x: 0, y: -60 });

function spinKey(s) {
  bankTurn(s, KOMA_KEY);
  markKoma(s);
}

function turnBetween(from, to) {
  if (from === null || to === null) return 0;
  const turn = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return Math.abs(turn) <= KOMA_JUMP ? turn : 0;
}

function liftFinger(s) {
  s.drawing = false;
}

const koma = {
  create: () => ({ banked: 0, peak: 0, swing: 0, angle: null, drawing: false, key: 0 }),
  step(s) {
    if (s.axis === s.key) return;
    s.key = s.axis;
    if (s.key) spinKey(s);
  },
  press(s, point) {
    if (!point) {
      spinKey(s);
      return;
    }
    bankTurn(s);
    s.drawing = true;
    s.angle = angleAt(point);
  },
  move(s, point) {
    if (!s.drawing) return;
    const angle = angleAt(point);
    s.swing += turnBetween(s.angle, angle);
    s.peak = Math.max(s.peak, Math.abs(s.swing));
    s.angle = angle;
    markKoma(s);
  },
  release: liftFinger,
  cancel: liftFinger,
};

const EYE = { x: 66, y: -30 };
const EYE_RADIUS = 55;
const BRUSH = 22;
const DARUMA_GOAL = [0.45, 0.6, 0.75];
const CELL = 5;

const CELLS = Array.from({ length: 23 * 23 }, (_, i) => ({
  x: EYE.x + ((i % 23) - 11) * CELL,
  y: EYE.y + (Math.floor(i / 23) - 11) * CELL,
})).filter((cell) => distance(cell, EYE) <= EYE_RADIUS);

const darumaCover = (s) => 1 - s.dry.length / CELLS.length;
const darumaProgress = (s) => Math.min(1, darumaCover(s) / DARUMA_GOAL[s.level - 1]);

function gapToStroke(cell, from, to) {
  const length = distance(from, to);
  if (!length) return distance(cell, from);
  const along = ((cell.x - from.x) * (to.x - from.x) + (cell.y - from.y) * (to.y - from.y)) / length ** 2;
  return distance(cell, mix(from, to, clamp(along, 0, 1)));
}

function paint(s, from, to) {
  s.strokes.at(-1).push(to);
  s.dry = s.dry.filter((cell) => gapToStroke(cell, from, to) > BRUSH);
  mark(s, darumaProgress(s), EYE);
}

function liftBrush(s) {
  s.brush = null;
}

const daruma = {
  create: () => ({ strokes: [], brush: null, dry: CELLS }),
  step() {},
  press(s, point) {
    s.strokes.push([]);
    s.brush = point;
    paint(s, point, point);
  },
  move(s, point) {
    if (!s.brush) return;
    paint(s, s.brush, point);
    s.brush = point;
  },
  release: liftBrush,
  cancel: liftBrush,
};

const FINAL_MICROS = { fukuwarai, koma, daruma };
return { FACE, SLOTS, TRAY, KOMA_RING, komaTurned, komaProgress, EYE, EYE_RADIUS, BRUSH, darumaCover, darumaProgress, FINAL_MICROS };
})();
modules['learned'] = (() => {
const { distance } = modules['micro-core'];
const { TRAY, darumaCover, komaTurned } = modules['microgames-final'];

const hitOnce = (s) => s.hits > 0;

const LEARNED = {
  snow: (s) => Math.abs(s.x) > 40,
  mikan: (s) => Boolean(s.grab) && distance(s.grab, s.touch) > 30,
  kite: (s) => s.good > 200,
  otoshidama: (s) => s.combo > 0,
  soba: (s) => s.pulled > 30,
  hanetsuki: hitOnce,
  boss: hitOnce,
  fukuwarai: (s) => s.pieces.some((one) => one.placed || one.y < TRAY.y - 30),
  koma: (s) => komaTurned(s) > Math.PI / 4,
  daruma: (s) => darumaCover(s) > 0.08,
};

const hasLearned = (s) => Boolean(LEARNED[s.id]?.(s));
return { hasLearned };
})();
modules['volley'] = (() => {
const { bump, clamp, finish, mix } = modules['micro-core'];

const LOCK_MS = 450;
const RING = 46;
const PADDLE = { x: 14, y: 84 };
const RETURN_MS = 200;

const startVolley = (rule) => ({
  ...rule, next: 0, hits: 0, lockedUntil: 0, hitAt: -9999, slipAt: -9999, swingAt: -9999,
});

const windowMs = (s) => s.windows[Math.min(s.hits, s.windows.length - 1)];

const isOpen = (s) => Math.abs(s.t - s.impacts[s.next]) <= windowMs(s) / 2;

function connect(s) {
  s.hits += 1;
  s.next += 1;
  s.hitAt = s.t;
  bump(s, PADDLE);
  if (s.hits === s.need) finish(s, true, s.id);
}

const canHit = (s, t = s.t) => !s.outcome && t >= s.lockedUntil && isOpen(s);

function swing(s) {
  s.swingAt = s.t;
  if (canHit(s)) return connect(s);
  const impact = s.impacts[s.next];
  const until = s.t >= impact - s.lead ? impact + windowMs(s) / 2 + 1 : 0;
  s.lockedUntil = Math.max(s.lockedUntil, s.t + LOCK_MS, until);
}

function watchDrop(s) {
  if (s.t <= s.impacts[s.next] + windowMs(s) / 2) return;
  s.slips += 1;
  s.slipAt = s.t;
  if (s.slips === s.maxSlips) finish(s, false, s.failWhy);
  else s.next += 1;
}

function incoming(s, t) {
  const half = windowMs(s) / 2;
  const impact = s.impacts[s.next];
  const launch = impact - s.lead;
  const length = Math.hypot(PADDLE.x - s.from.x, PADDLE.y - s.from.y);
  const edge = RING / length;
  if (t >= impact - half) return mix(s.from, PADDLE, 1 + (edge * (t - impact)) / half);
  const k = (t - launch) / (s.lead - half);
  const at = mix(s.from, PADDLE, (1 - edge) * k);
  return { x: at.x, y: at.y - Math.sin(k * Math.PI) * 24 };
}

function flyingAt(s, age = 0) {
  const t = s.t + age;
  const back = clamp((t - s.hitAt) / RETURN_MS, 0, 1);
  if (back < 1) return mix(PADDLE, s.from, back);
  const waiting = s.outcome === 'win' || t < s.impacts[s.next] - s.lead;
  return waiting ? null : incoming(s, t);
}
return { LOCK_MS, RING, PADDLE, RETURN_MS, startVolley, windowMs, isOpen, canHit, swing, watchDrop, flyingAt };
})();
modules['microgames-extra'] = (() => {
const { between, bump, clamp, finish, mark, shuffle } = modules['micro-core'];
const { startVolley, swing, watchDrop } = modules['volley'];

const KITE = [
  { goal: 700, width: 0.35 },
  { goal: 900, width: 0.3 },
  { goal: 1000, width: 0.25 },
];
const KITE_RISE = 0.8;
const KITE_FALL = -0.6;
const KITE_LAG_MS = 90;

const kiteAt = (s) => ({ x: 48, y: 120 - s.height * 270 });

const kiteZone = (s) => ({ from: s.center - KITE[s.level - 1].width / 2, to: s.center + KITE[s.level - 1].width / 2 });

const kiteProgress = (s) => Math.min(1, s.good / KITE[s.level - 1].goal);

function kiteInside(s) {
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
const ENVELOPE_HALF = { x: 46, y: 54 };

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

const PLAY_HEIGHT = 340;
const SOBA_GOAL = [0.35, 0.5, 0.65].map((share) => share * PLAY_HEIGHT);
const SOBA_KEY_PULL = 0.1 * PLAY_HEIGHT;
const SOBA_BOWL_TOP = 10;

const sobaProgress = (s) => Math.min(1, s.pulled / SOBA_GOAL[s.level - 1]);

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

const EXTRA_MICROS = { kite, otoshidama, soba, hanetsuki, boss };
return { KITE, kiteAt, kiteZone, kiteProgress, kiteInside, ENVELOPE_HALF, PLAY_HEIGHT, SOBA_GOAL, sobaProgress, EXTRA_MICROS };
})();
modules['microgames'] = (() => {
const { between, clamp, distance, finish, shuffle } = modules['micro-core'];
const { EXTRA_MICROS } = modules['microgames-extra'];
const { FINAL_MICROS } = modules['microgames-final'];

const MICRO_IDS = ['mochi', 'snow', 'bell', 'mikan', 'sheep', 'kite', 'otoshidama', 'soba', 'hanetsuki', 'fukuwarai', 'koma', 'daruma'];
const BOSS_ID = 'boss';
const EDGE = 145;
const SNOW_TELL = 480;
const SNOW_Y = 108;
const MIKAN_TOP = -58;

const none = () => {};

const MOCHI_BEATS = [
  [['paws', 900, 1500], ['open', 800, 800]],
  [['paws', 600, 1000], ['feint', 360, 360], ['paws', 350, 600], ['open', 620, 620]],
  [['paws', 500, 800], ['feint', 320, 320], ['paws', 300, 500], ['feint', 320, 320], ['paws', 300, 300], ['open', 480, 480]],
];

function mochiAt(s) {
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
const SNOW_ONIS = [-110, 0, 110];

function ballAt(ball) {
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

const BELL = [
  { rise: 1200, width: 0.3, min: 0.72, max: 0.72, sway: 0 },
  { rise: 1000, width: 0.23, min: 0.5, max: 0.8, sway: 0 },
  { rise: 850, width: 0.2, min: 0.55, max: 0.75, sway: 0.1 },
];
const BELL_TAP = 0.12;

function bellPower(s) {
  const k = (s.held / BELL[s.level - 1].rise) % 2;
  return k <= 1 ? k : 2 - k;
}

function bellZone(s) {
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

const mikanTop = (s) => ({ x: MIKAN[s.level - 1].sway * Math.sin(s.t / 420), y: MIKAN_TOP });

function mikanAt(s) {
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

function flockAt(s, index) {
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

function createMicro(id, level, rng = Math.random) {
  const base = { id, level, t: 0, axis: 0, outcome: null, why: '', combo: 0, comboAt: -9999, spark: null, slips: 0 };
  return { ...base, ...MICROS[id].create(level, rng) };
}

function stepMicro(s, dt) {
  if (s.outcome) return;
  s.t += dt;
  MICROS[s.id].step(s, dt);
}

function sendMicro(s, type, point) {
  const needsPoint = type === 'press' || type === 'move';
  if (s.outcome || (needsPoint && !point && NEEDS_POINT.has(s.id))) return;
  MICROS[s.id][type]?.(s, point);
}

function timeUp(s) {
  if (s.outcome) return;
  const { survive } = MICROS[s.id];
  finish(s, Boolean(survive), survive ? s.id : 'late');
}
return { MICRO_IDS, BOSS_ID, EDGE, SNOW_TELL, SNOW_Y, MIKAN_TOP, mochiAt, SNOW_ONIS, ballAt, BELL, bellPower, bellZone, mikanTop, mikanAt, flockAt, createMicro, stepMicro, sendMicro, timeUp };
})();
modules['game'] = (() => {
const { shuffle } = modules['micro-core'];
const { hasLearned } = modules['learned'];
const { BOSS_ID, MICRO_IDS, createMicro, sendMicro, stepMicro, timeUp } = modules['microgames'];

const GAME_ID = 'shogatsu-2027';
const LIVES = 3;
const ROUNDS_PER_LEVEL = 5;
const MAX_LEVEL = 3;
const BOSS_EVERY = 10;
const BOSS_SCORE = 300;
const HITSTOP_MS = 60;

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

const rankFor = (won) => RANKS.find((rank) => won >= rank.min).id;

const actMs = (g) => (g.micro.id === BOSS_ID ? BOSS_MS : ACT_MS[g.level - 1]);

const phaseMs = (g) => (g.phase === 'act' ? actMs(g) : PHASE_MS[g.phase]);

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

function createGame(rng = Math.random, { pool = MICRO_IDS, only = '' } = {}) {
  const g = { rng, pool, only, deck: [], lastCard: '', micro: null, phase: '', t: 0, acc: 0, axis: 0, learned: false, elapsed: 0, level: 1, lives: LIVES, played: 0, won: 0, score: 0 };
  nextRound(g);
  return g;
}

function restartRound(g) {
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

function tick(g, dt) {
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

function send(g, type, point) {
  const action = ACTIONS[g.phase];
  return action ? react(g, () => action(g, type, point)) : [];
}

function steer(g, axis) {
  g.axis = axis;
  g.micro.axis = axis;
  if (axis && g.phase === 'intro' && ARROW_STARTS.has(g.micro.id)) enter(g, 'act');
}
return { GAME_ID, LIVES, ROUNDS_PER_LEVEL, MAX_LEVEL, BOSS_EVERY, BOSS_SCORE, HITSTOP_MS, rankFor, phaseMs, createGame, restartRound, tick, send, steer };
})();
modules['art'] = (() => {
const INK = '#2B2320';
const RED = '#C8102E';
const WASHI = '#FFF8E7';
const GOLD = '#D4A017';
const LIGHT = '#FFD84A';
const FONT = '"Hiragino Maru Gothic ProN", "BIZ UDPGothic", "Yu Gothic UI", Meiryo, "Noto Sans JP", "Malgun Gothic", "Noto Sans KR", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif';

const WOOL = '#FFFDF6';
const SKIN = '#FFE0CC';
const PINK = '#F59CA6';

function shape(c, fill, path, width = 4) {
  c.beginPath();
  path(c);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (width) {
    c.lineWidth = width;
    c.strokeStyle = INK;
    c.stroke();
  }
}

function ball(c, [x, y, rx, ry = rx], fill, width = 4) {
  shape(c, fill, () => c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2), width);
}

function curve(c, color, width, path) {
  c.beginPath();
  path(c);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

function at(c, { x = 0, y = 0, s = 1, sx = s, sy = s, r = 0 }, paint) {
  c.save();
  c.translate(x, y);
  c.rotate(r);
  c.scale(sx, sy);
  paint();
  c.restore();
}

function label(c, text, { x, y, size, color = INK, align = 'left', outline = 0, max }) {
  c.font = `800 ${size}px ${FONT}`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  if (outline) {
    c.lineWidth = outline;
    c.strokeStyle = INK;
    c.strokeText(text, x, y, max);
  }
  c.fillStyle = color;
  c.fillText(text, x, y, max);
}

function bigLabel(c, text, { x, y, size, width, color = '#FFFFFF', pop = 1 }) {
  c.font = `800 ${size}px ${FONT}`;
  const fit = Math.min(1, width / c.measureText(text).width);
  at(c, { x, y, s: fit * pop }, () => {
    label(c, text, { x: 0, y: 0, size, color, align: 'center', outline: size * 0.24 });
  });
}

function pillLabel(c, text, { x, y, size, width }) {
  c.font = `800 ${size}px ${FONT}`;
  const wide = c.measureText(text).width;
  at(c, { x, y, s: Math.min(1, (width - 28) / wide) }, () => {
    shape(c, INK, () => c.roundRect(-wide / 2 - 14, -size * 0.75, wide + 28, size * 1.5, size * 0.75), 0);
    label(c, text, { x: 0, y: 1, size, color: '#FFE89E', align: 'center' });
  });
}

function starPath(c, radius) {
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? radius * 0.48 : radius;
    c.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  c.closePath();
}

const SHORN = [1, 6, 4, 9, 2, 7];

function wool(c, lost) {
  const puffs = [];
  const bald = SHORN.slice(0, lost * 2);
  if (lost) ball(c, [0, 0, 49, 45], SKIN);
  for (let i = 0; i < 10; i += 1) {
    if (bald.includes(i)) continue;
    const angle = (i / 10) * Math.PI * 2;
    puffs.push([Math.cos(angle) * 42, Math.sin(angle) * 38, 19]);
  }
  puffs.forEach((puff) => ball(c, puff, WOOL, 7));
  puffs.forEach((puff) => ball(c, puff, WOOL, 0));
  ball(c, [0, 0, 46, 42], WOOL, 0);
}

function eyeArc(c, x, up) {
  curve(c, INK, 4, () => {
    c.moveTo(x - 6, 2 + up);
    c.quadraticCurveTo(x, 2 - up * 2, x + 6, 2 + up);
  });
}

const EYES = {
  happy(c, x) {
    ball(c, [x, 1, 4.5, 6], INK, 0);
    ball(c, [x + 1.5, -1.5, 1.8], '#FFFFFF', 0);
  },
  joy(c, x) {
    eyeArc(c, x, 3);
  },
  oops(c, x) {
    const side = Math.sign(x);
    curve(c, INK, 4, () => {
      c.moveTo(x + side * 5, -4);
      c.lineTo(x - side * 4, 1);
      c.lineTo(x + side * 5, 6);
    });
  },
};

const MOUTHS = {
  happy(c) {
    curve(c, INK, 3, () => {
      c.arc(-4, 11, 4, 0, Math.PI);
      c.moveTo(8, 11);
      c.arc(4, 11, 4, 0, Math.PI);
    });
  },
  joy(c) {
    shape(c, '#B3263B', () => {
      c.arc(0, 10, 7, 0, Math.PI);
      c.closePath();
    }, 3);
  },
  oops(c) {
    ball(c, [0, 14, 4, 5], '#B3263B', 3);
  },
};

function face(c, mood) {
  [-1, 1].forEach((side) => {
    at(c, { x: side * 34, y: 2, r: side * 0.5 }, () => ball(c, [0, 0, 13, 7], SKIN));
  });
  ball(c, [0, 6, 31, 27], SKIN);
  [-14, 14].forEach((x) => EYES[mood](c, x));
  [-21, 21].forEach((x) => ball(c, [x, 12, 6, 4], PINK, 0));
  MOUTHS[mood](c);
}

function bow(c, color) {
  [-1, 1].forEach((side) => {
    shape(c, color, () => {
      c.moveTo(0, 0);
      c.quadraticCurveTo(side * 12, -18, side * 25, -11);
      c.quadraticCurveTo(side * 28, 4, side * 22, 11);
      c.quadraticCurveTo(side * 12, 12, 0, 0);
    }, 3.5);
  });
  ball(c, [0, 0, 6], color, 3.5);
}

function redHorns(c) {
  [-1, 1].forEach((side) => shape(c, '#E5263C', () => {
    c.moveTo(side * 9, -34);
    c.quadraticCurveTo(side * 14, -58, side * 32, -66);
    c.quadraticCurveTo(side * 38, -46, side * 30, -28);
    c.closePath();
  }));
}

function sheep(c, { x, y, s = 1, mood = 'happy', ribbon = RED, bob = 0, r = 0, lost = 0, horns = false }) {
  at(c, { x, y: y + bob, s, r }, () => {
    wool(c, lost);
    if (horns) redHorns(c);
    face(c, mood);
    [-14, 0, 14].forEach((puff) => ball(c, [puff, -20 - (puff ? 0 : 4), 11], WOOL, 0));
    if (!horns) at(c, { x: 20, y: -36, r: 0.2 }, () => bow(c, ribbon));
  });
}

function arm(c, from, to) {
  [[INK, 24], [WOOL, 17]].forEach(([color, width]) => {
    curve(c, color, width, () => {
      c.moveTo(...from);
      c.quadraticCurveTo((from[0] + to[0]) / 2, Math.min(from[1], to[1]) - 8, ...to);
    });
  });
  ball(c, [to[0], to[1], 14, 12], SKIN);
  ball(c, [to[0], to[1] + 2, 5, 4], PINK, 0);
}

function mortar(c) {
  shape(c, '#B9793F', () => {
    c.moveTo(-98, 0);
    c.bezierCurveTo(-96, 70, -52, 62, -60, 92);
    c.quadraticCurveTo(-78, 104, -80, 130);
    c.lineTo(80, 130);
    c.quadraticCurveTo(78, 104, 60, 92);
    c.bezierCurveTo(52, 62, 96, 70, 98, 0);
    c.closePath();
  }, 5);
  curve(c, '#99602E', 4, () => {
    c.moveTo(-70, 34);
    c.quadraticCurveTo(-62, 52, -46, 64);
    c.moveTo(66, 30);
    c.quadraticCurveTo(60, 50, 44, 62);
    c.moveTo(-50, 116);
    c.lineTo(-14, 116);
  });
  shape(c, RED, () => {
    c.moveTo(-57, 80);
    c.quadraticCurveTo(0, 92, 57, 80);
    c.lineTo(60, 95);
    c.quadraticCurveTo(0, 107, -60, 95);
    c.closePath();
  });
  at(c, { y: 92 }, () => bow(c, GOLD));
  ball(c, [0, 0, 98, 25], '#D79A5B', 5);
  ball(c, [0, 2, 80, 17], '#8A5528', 3);
}

function mochi(c, [sx, sy], golden) {
  at(c, { y: 12, sx, sy }, () => {
    shape(c, golden ? '#FFF0B8' : '#FFFFFF', () => {
      c.moveTo(-64, -8);
      c.bezierCurveTo(-66, -44, -30, -48, 0, -48);
      c.bezierCurveTo(30, -48, 66, -44, 64, -8);
      c.quadraticCurveTo(0, 14, -64, -8);
    });
    curve(c, '#F1DFC8', 5, () => {
      c.moveTo(-48, -10);
      c.quadraticCurveTo(0, 5, 48, -10);
    });
    [-14, 14].forEach((x) => ball(c, [x, -22, 2.6, 3.4], INK, 0));
    [-24, 24].forEach((x) => ball(c, [x, -15, 5, 3], PINK, 0));
  });
}

function mallet(c, depth) {
  const angle = 0.95 * (1 - depth) - 0.02;
  at(c, { x: 186, y: -52, r: angle }, () => {
    shape(c, '#D79A5B', () => c.roundRect(-190, -7, 200, 14, 7));
    shape(c, '#E8B679', () => c.roundRect(-214, -40, 48, 72, 10), 5);
    shape(c, RED, () => c.rect(-214, 8, 48, 9), 3);
  });
}

function oniBody(c) {
  ball(c, [0, 0, 47, 44], '#6FA8C9');
  shape(c, '#F2C230', () => {
    c.moveTo(-44, 16);
    c.quadraticCurveTo(0, 30, 44, 16);
    c.quadraticCurveTo(30, 46, 0, 44);
    c.quadraticCurveTo(-30, 46, -44, 16);
  });
  [-22, 0, 22].forEach((x) => curve(c, INK, 4, () => {
    c.moveTo(x - 4, 28);
    c.lineTo(x + 4, 38);
  }));
}

function oniHead(c) {
  [-1, 1].forEach((side) => {
    shape(c, GOLD, () => {
      c.moveTo(side * 12, -38);
      c.quadraticCurveTo(side * 18, -58, side * 27, -62);
      c.quadraticCurveTo(side * 34, -44, side * 30, -30);
      c.closePath();
    });
  });
  [[-18, -36], [0, -42], [18, -36]].forEach(([x, y]) => ball(c, [x, y, 13], '#59413A'));
}

function oniFace(c, laughing) {
  [-15, 15].forEach((x) => EYES[laughing ? 'joy' : 'happy'](c, x));
  [-26, 26].forEach((x) => ball(c, [x, 9, 6, 4], PINK, 0));
  shape(c, '#8E2036', () => {
    c.arc(0, 7, laughing ? 12 : 8, 0, Math.PI);
    c.closePath();
  }, 3);
  shape(c, '#FFFFFF', () => {
    c.moveTo(-7, 7);
    c.lineTo(-4, 13);
    c.lineTo(-1, 7);
  }, 0);
}

function oniBust(c, { laughing = false, puff = 0 }) {
  oniBody(c);
  oniHead(c);
  oniFace(c, laughing);
  if (!puff) return;
  [-1, 1].forEach((side) => ball(c, [side * 22, 8, 8 + puff * 10], '#F59CA6', 3));
  ball(c, [0, 12, 7], '#8E2036', 3);
}

function mikan(c) {
  ball(c, [0, 0, 21, 19], '#F08A24');
  ball(c, [-7, -6, 5, 3], '#FFC078', 0);
  [-1, 1].forEach((side) => at(c, { x: side * 11, y: -20, r: side * 0.5 }, () => {
    ball(c, [0, 0, 12, 5], '#4E8B4A', 3);
  }));
}

function kagami(c, { fruit = true, sway = 0 } = {}) {
  shape(c, '#E8B679', () => c.roundRect(-92, 0, 184, 18, 4));
  shape(c, '#D79A5B', () => {
    c.moveTo(-62, 18);
    c.lineTo(62, 18);
    c.lineTo(72, 74);
    c.lineTo(-72, 74);
    c.closePath();
  });
  ball(c, [0, 46, 14], WASHI);
  [-1, 1].forEach((side) => shape(c, RED, () => {
    c.moveTo(side * 30, 0);
    c.lineTo(side * 74, 0);
    c.lineTo(side * 70, 34);
    c.lineTo(side * 52, 22);
    c.closePath();
  }, 3));
  at(c, { x: sway * 0.3 }, () => {
    ball(c, [0, -26, 72, 30], '#FFFFFF');
    [-12, 12].forEach((x) => ball(c, [x, -26, 3, 4], INK, 0));
    [-24, 24].forEach((x) => ball(c, [x, -18, 7, 4], PINK, 0));
    curve(c, INK, 3, () => c.arc(0, -21, 5, 0, Math.PI));
  });
  ball(c, [sway, -66, 50, 24], '#FFFFFF');
  if (fruit) at(c, { x: sway, y: -102 }, () => mikan(c));
}
return { INK, RED, WASHI, GOLD, LIGHT, FONT, shape, ball, curve, at, label, bigLabel, pillLabel, starPath, bow, sheep, arm, mortar, mochi, mallet, oniBust, mikan, kagami };
})();
modules['gesture-kit'] = (() => {
const { INK, RED, LIGHT, shape, curve, at } = modules['art'];
const { mix } = modules['micro-core'];

const FULL = Math.PI * 2;

function hand(c) {
  shape(c, '#FFFDF6', () => {
    c.moveTo(-9, 0);
    c.quadraticCurveTo(0, -12, 9, 0);
    c.lineTo(9, 26);
    c.lineTo(30, 32);
    c.quadraticCurveTo(38, 40, 32, 66);
    c.lineTo(-10, 66);
    c.quadraticCurveTo(-28, 48, -24, 34);
    c.lineTo(-9, 40);
    c.closePath();
  }, 5);
}

function outlined(c, color, width, path) {
  curve(c, INK, width + 6, path);
  curve(c, color, width, path);
}

function finger(c, { x, y, s = 0.9 }, down) {
  at(c, { x, y, s }, () => {
    if (down) outlined(c, LIGHT, 6, () => c.arc(0, 0, 24, 0, FULL));
    at(c, { y: down ? 2 : 26 }, () => hand(c));
  });
}

function burst(c, { x, y }) {
  outlined(c, LIGHT, 5, () => [-2.4, -1.57, -0.74].forEach((angle) => {
    c.moveTo(x + Math.cos(angle) * 24, y + Math.sin(angle) * 24);
    c.lineTo(x + Math.cos(angle) * 38, y + Math.sin(angle) * 38);
  }));
}

function route(c, from, to) {
  c.setLineDash([7, 15]);
  outlined(c, '#FFFFFF', 5, () => {
    c.moveTo(from.x, from.y);
    c.lineTo(to.x, to.y);
  });
  c.setLineDash([]);
}

function ghost(c, place, paint) {
  at(c, place, () => {
    c.globalAlpha *= 0.65;
    paint();
  });
}

function carry(c, { from, to, k, paint }) {
  const spot = mix(from, to, k);
  route(c, from, to);
  ghost(c, spot, () => paint(c));
  finger(c, { x: spot.x, y: spot.y + 8 }, true);
}

function arrow(c, { x, y }, side) {
  outlined(c, '#FFFFFF', 6, () => {
    c.moveTo(x, y + side * 18);
    c.lineTo(x, y - side * 18);
    c.moveTo(x - 11, y - side * 6);
    c.lineTo(x, y - side * 18);
    c.lineTo(x + 11, y - side * 6);
  });
}

const TICK = [[-13, 0], [-3, 12], [16, -14]];
const CROSS = [[-13, -12], [13, 12], [0, 0], [13, -12], [-13, 12]];

function verdict(c, good) {
  outlined(c, good ? LIGHT : RED, 7, () => (good ? TICK : CROSS).forEach(([x, y]) => c.lineTo(x, y)));
}
return { FULL, outlined, finger, burst, route, ghost, carry, arrow, verdict };
})();
modules['cover'] = (() => {
const { at, kagami, mikan } = modules['art'];
const { burst, carry } = modules['gesture-kit'];

const LOOP_MS = 3200;
const CARRY_MS = 1000;
const LAND_MS = 260;
const TOP = { x: 0, y: -102 };
const HOME = { x: 128, y: -8 };

const ease = (k) => k * k * (3 - 2 * k);

function landed(c, age) {
  const squash = 0.28 * Math.max(0, 1 - age / LAND_MS);
  at(c, { x: TOP.x, y: TOP.y + 19 * squash, sx: 1 + squash, sy: 1 - squash }, () => mikan(c));
  if (age < LAND_MS) burst(c, { x: TOP.x, y: TOP.y - 4 });
}

function drawCover(c, { layout, now, still }) {
  const t = still ? LOOP_MS : now % LOOP_MS;
  at(c, layout.menuPile, () => {
    kagami(c, { fruit: false });
    if (t < CARRY_MS) carry(c, { from: HOME, to: TOP, k: ease(t / CARRY_MS), paint: mikan });
    else landed(c, t - CARRY_MS);
  });
}
return { drawCover };
})();
modules['props'] = (() => {
const { INK, RED, WASHI, GOLD, shape, ball, curve, at, oniBust } = modules['art'];

const NIGHT = '#3A3140';
const PAPER = '#FFFFFF';

function kite(c) {
  curve(c, INK, 3, () => {
    c.moveTo(-14, 26);
    c.quadraticCurveTo(-24, 44, -12, 58);
    c.moveTo(14, 26);
    c.quadraticCurveTo(24, 44, 12, 58);
  });
  shape(c, WASHI, () => c.rect(-32, -50, 64, 76));
  ball(c, [0, -14, 19], RED, 0);
}

function envelope(c, oni = false) {
  shape(c, oni ? NIGHT : RED, () => c.roundRect(-36, -50, 72, 100, 7), 5);
  if (oni) {
    at(c, { y: 6, s: 0.56 }, () => oniBust(c, {}));
    return;
  }
  curve(c, '#8F0B20', 4, () => {
    c.moveTo(-34, -30);
    c.lineTo(0, -8);
    c.lineTo(34, -30);
  });
  ball(c, [0, 10, 17], GOLD);
  shape(c, WASHI, () => c.rect(-6, 4, 12, 12), 2);
}

function bowl(c) {
  shape(c, RED, () => {
    c.moveTo(-48, -6);
    c.lineTo(48, -6);
    c.quadraticCurveTo(42, 40, 18, 42);
    c.lineTo(-18, 42);
    c.quadraticCurveTo(-42, 40, -48, -6);
  });
  curve(c, WASHI, 4, () => {
    c.moveTo(-36, 10);
    c.lineTo(36, 10);
  });
}

function noodles(c, height, wave = 0) {
  [[INK, 11], ['#B48A62', 6]].forEach(([color, width]) => [-24, -8, 8, 24].forEach((x) => curve(c, color, width, () => {
    c.moveTo(x, 0);
    c.quadraticCurveTo(x + 9 + wave, -height / 2, x * 0.6, -height);
  })));
}

const CRACKS = [
  [],
  [[-10, -34], [-2, -20], [-12, -8], [-4, 6]],
  [[-10, -34], [-2, -20], [-12, -8], [2, 4], [-6, 20], [4, 36]],
];

function maskHalf(c, side) {
  shape(c, '#D8283C', () => {
    c.moveTo(0, -36);
    c.quadraticCurveTo(side * 46, -40, side * 44, 0);
    c.quadraticCurveTo(side * 34, 36, 0, 40);
    c.closePath();
  }, 3);
  shape(c, '#FFD84A', () => {
    c.moveTo(side * 6, -4);
    c.lineTo(side * 32, -18);
    c.quadraticCurveTo(side * 32, 6, side * 14, 4);
    c.closePath();
  }, 3);
  ball(c, [side * 20, -5, 4], INK, 0);
  shape(c, PAPER, () => {
    c.moveTo(side * 6, 16);
    c.lineTo(side * 26, 14);
    c.lineTo(side * 18, 28);
    c.closePath();
  }, 3);
}

function mask(c, hits) {
  if (hits > 2) return;
  maskHalf(c, -1);
  if (hits < 2) maskHalf(c, 1);
  curve(c, INK, 4, () => CRACKS[hits].forEach(([x, y]) => c.lineTo(x, y)));
}

function oniKing(c, hits = 3) {
  oniBust(c, { laughing: true });
  shape(c, GOLD, () => {
    c.moveTo(-26, -40);
    c.lineTo(-30, -70);
    c.lineTo(-12, -56);
    c.lineTo(0, -76);
    c.lineTo(12, -56);
    c.lineTo(30, -70);
    c.lineTo(26, -40);
    c.closePath();
  });
  mask(c, hits);
}

function paddle(c) {
  shape(c, '#D79A5B', () => c.roundRect(-8, 44, 16, 54, 6));
  shape(c, '#F3D9AE', () => {
    c.moveTo(-40, -46);
    c.lineTo(40, -46);
    c.lineTo(26, 48);
    c.lineTo(-26, 48);
    c.closePath();
  }, 5);
  shape(c, RED, () => c.rect(-26, 36, 52, 9), 0);
}

function shuttle(c) {
  [[-0.55, '#C8102E'], [0, '#FFD84A'], [0.55, '#4E8B4A']].forEach(([r, color]) => at(c, { r }, () => {
    ball(c, [0, -22, 8, 17], color, 3);
  }));
  ball(c, [0, 2, 11], '#59413A');
}

function paperBall(c) {
  ball(c, [0, 0, 21], PAPER);
  curve(c, '#B9AFA6', 3, () => {
    c.moveTo(-12, -6);
    c.lineTo(-2, 2);
    c.lineTo(10, -8);
    c.moveTo(-2, 2);
    c.lineTo(2, 13);
  });
}
return { kite, envelope, bowl, noodles, mask, oniKing, paddle, shuttle, paperBall };
})();
modules['microart-extra'] = (() => {
const { INK, RED, WASHI, GOLD, LIGHT, shape, ball, curve, at, sheep, oniBust } = modules['art'];
const { pulse } = modules['micro-core'];
const { kiteAt, kiteInside, kiteProgress, kiteZone, sobaProgress } = modules['microgames-extra'];
const { PADDLE, RETURN_MS, RING, canHit, flyingAt } = modules['volley'];
const { bowl, envelope, kite, noodles, oniKing, paddle, paperBall, shuttle } = modules['props'];

const FADE_MS = 140;

const moodOf = (s) => ({ win: 'joy', lose: 'oops' })[s.outcome] || 'happy';

function progressRing(c, radius, k) {
  curve(c, INK, 13, () => c.arc(0, 0, radius, 0, Math.PI * 2));
  curve(c, WASHI, 7, () => c.arc(0, 0, radius, 0, Math.PI * 2));
  if (k > 0) curve(c, '#F07A1E', 7, () => c.arc(0, 0, radius, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2));
}

function goldenBand(c, s) {
  const y = (height) => kiteAt({ height }).y;
  const { from, to } = kiteZone(s);
  c.globalAlpha = kiteInside(s) ? 0.9 : 0.5;
  shape(c, LIGHT, () => c.roundRect(-160, y(to), 320, y(from) - y(to), 14), 0);
  c.globalAlpha = 1;
  curve(c, '#A87400', 4, () => c.roundRect(-160, y(to), 320, y(from) - y(to), 14));
  shape(c, WASHI, () => c.roundRect(-148, y(from) - 24, 296, 16, 8), 3);
  shape(c, '#F07A1E', () => c.roundRect(-146, y(from) - 22, 292 * kiteProgress(s), 12, 6), 0);
}

function drawKite(c, s, { now, age }) {
  const place = kiteAt(s);
  goldenBand(c, s);
  curve(c, INK, 3, () => {
    c.moveTo(-84, 116);
    c.quadraticCurveTo(-20, 130, place.x, place.y + 10);
  });
  sheep(c, { x: -112, y: 108, s: 0.66, mood: moodOf(s), bob: Math.sin(now / 200) * 2 });
  at(c, { ...place, s: 0.62 * pulse(s, age), r: s.speed * -0.25 + Math.sin(now / 170) * 0.06 }, () => kite(c));
}

function drawEnvelope(c, one, { t, now }) {
  const gone = one.takenAt === null ? 0 : (t - one.takenAt) / FADE_MS;
  if (gone >= 1) return;
  c.globalAlpha = 1 - gone * 0.7;
  const wiggle = Math.sin(now / 220 + one.x + one.y) * 0.05;
  at(c, { x: one.x, y: one.y, s: gone ? 1.15 : 1, r: wiggle }, () => envelope(c, one.oni));
  c.globalAlpha = 1;
}

function drawOtoshidama(c, s, { now, age }) {
  sheep(c, { x: 0, y: 154, s: 0.42 * pulse(s, age), mood: moodOf(s), bob: Math.sin(now / 200) * 2 });
  s.envelopes.forEach((one) => drawEnvelope(c, one, { t: s.t + age, now }));
}

function drawSoba(c, s, { now, age }) {
  const k = sobaProgress(s);
  sheep(c, { x: 0, y: -72, s: 1.15, mood: s.pulled && !s.outcome ? 'joy' : moodOf(s), bob: Math.sin(now / 200) * 2 });
  at(c, { y: 96 }, () => noodles(c, 26 + k * 122, Math.sin(now / 80) * (s.grab ? 6 : 1)));
  at(c, { y: 104, s: 1.6 * pulse(s, age) }, () => bowl(c));
}

function hitRing(c, open, now) {
  const radius = RING + (open ? 3 * Math.sin(now / 40) : 0);
  if (open) ball(c, [0, 0, radius], LIGHT, 0);
  [[INK, 13], [open ? '#FFFFFF' : RED, 6]].forEach(([color, width]) => curve(c, color, width, () => c.arc(0, 0, radius, 0, Math.PI * 2)));
}

function drawPaddle(c, s, { now, age }) {
  const t = s.t + age;
  const swing = Math.max(0, 1 - (t - s.swingAt) / 150);
  const locked = t < s.lockedUntil;
  at(c, { ...PADDLE, s: pulse(s, age), r: 0.06 - swing * 0.3 }, () => {
    c.globalAlpha = locked ? 0.5 : 1;
    paddle(c);
    hitRing(c, canHit(s, t), now);
    c.globalAlpha = 1;
  });
}

function drawFlying(c, s, { now, age }, paint) {
  const place = flyingAt(s, age);
  if (place) at(c, { ...place, r: Math.sin(now / 70) * 0.3 }, () => paint(c));
  return Boolean(place);
}

function drawHanetsuki(c, s, view) {
  const { now } = view;
  at(c, { x: 104, y: -86, s: 0.8 }, () => oniBust(c, { laughing: s.outcome === 'lose' }));
  sheep(c, { x: -98, y: 98, s: 0.8, mood: moodOf(s), bob: Math.sin(now / 180) * 3 });
  drawPaddle(c, s, view);
  if (!drawFlying(c, s, view, shuttle)) at(c, s.from, () => shuttle(c));
}

function hitSlot(c, x, done) {
  ball(c, [x, 36, 15], done ? LIGHT : WASHI);
  if (done) curve(c, INK, 4, () => [[-7, 0], [-2, 6], [7, -6]].forEach(([dx, dy]) => c.lineTo(x + dx, 36 + dy)));
}

function drawBoss(c, s, view) {
  const { now, age } = view;
  const landed = s.t + age - s.hitAt - RETURN_MS;
  const swell = landed < 0 ? 1 : 1 + 0.15 * Math.max(0, 1 - landed / 100);
  at(c, { x: Math.sin(now / 420) * 5, y: -88, s: 1.3 * swell }, () => oniKing(c, s.hits));
  sheep(c, { x: -104, y: 104, s: 0.76, mood: moodOf(s), lost: s.slips, bob: Math.sin(now / 180) * 3 });
  drawPaddle(c, s, view);
  [82, 118, 154].forEach((x, i) => hitSlot(c, x, i < s.hits));
  drawFlying(c, s, view, paperBall);
}

const EXTRA_SCENES = { kite: drawKite, otoshidama: drawOtoshidama, soba: drawSoba, hanetsuki: drawHanetsuki, boss: drawBoss };
return { moodOf, progressRing, EXTRA_SCENES };
})();
modules['microart-bell'] = (() => {
const { INK, WASHI, GOLD, LIGHT, shape, ball, curve, at, sheep } = modules['art'];
const { outlined } = modules['gesture-kit'];
const { moodOf } = modules['microart-extra'];
const { bellPower, bellZone } = modules['microgames'];

function bigBell(c, swing) {
  at(c, { x: 88, y: -128, r: swing }, () => {
    curve(c, INK, 9, () => {
      c.moveTo(0, -34);
      c.lineTo(0, 8);
    });
    shape(c, '#5E8C6A', () => {
      c.moveTo(-40, 40);
      c.quadraticCurveTo(-36, 0, 0, 0);
      c.quadraticCurveTo(36, 0, 40, 40);
      c.lineTo(50, 178);
      c.lineTo(-50, 178);
      c.closePath();
    }, 5);
    shape(c, GOLD, () => c.rect(-46, 104, 92, 12), 3);
    ball(c, [0, 142, 16], GOLD, 3);
    [-20, 0, 20].forEach((x) => ball(c, [x, 52, 5], GOLD, 2));
  });
}

function log(c, head) {
  curve(c, '#99602E', 4, () => {
    [-100, -30].forEach((x) => {
      c.moveTo(head + x, 12);
      c.lineTo(-20 + x, -170);
    });
  });
  shape(c, '#D79A5B', () => c.roundRect(head - 130, -4, 130, 34, 10), 5);
  ball(c, [head - 6, 13, 8, 15], '#F3D9AE', 3);
}

const gaugeX = (k) => -140 + 280 * k;

function gauge(c, power, zone, marker = WASHI) {
  shape(c, WASHI, () => c.roundRect(-144, 134, 288, 30, 12), 5);
  shape(c, LIGHT, () => c.rect(gaugeX(zone.from), 137, 280 * (zone.to - zone.from), 24), 3);
  shape(c, marker, () => c.roundRect(gaugeX(power) - 6, 124, 12, 50, 5), 4);
}

const MISS_COLORS = { weak: '#5BB4E5', strong: '#FF5A4A' };

const isBellMiss = (s) => s.id === 'bell' && s.why in MISS_COLORS;

function drawBellMiss(c, s) {
  const color = MISS_COLORS[s.why];
  const power = bellPower(s);
  const zone = bellZone(s);
  const from = gaugeX(power);
  const to = gaugeX((zone.from + zone.to) / 2);
  const back = Math.sign(from - to) * 14;
  gauge(c, power, zone, color);
  outlined(c, color, 8, () => {
    c.moveTo(from, 118);
    c.lineTo(from, 98);
    c.lineTo(to, 98);
    c.moveTo(to + back, 84);
    c.lineTo(to, 98);
    c.lineTo(to + back, 112);
  });
}

function drawBell(c, s, { now, age }) {
  const power = bellPower(s);
  const won = s.outcome === 'win';
  const strike = won ? Math.min(1, age / 60) : 0;
  const head = 26 - power * 70 * (1 - strike) + strike * 16;
  bigBell(c, won ? Math.sin(age / 50) * 0.07 : 0);
  log(c, head);
  sheep(c, { x: head - 118, y: 82, s: 0.72, mood: moodOf(s), bob: Math.sin(now / 200) * 2, r: -power * 0.2 });
  gauge(c, power, bellZone(s));
}
return { gaugeX, isBellMiss, drawBellMiss, drawBell };
})();
modules['props-final'] = (() => {
const { INK, RED, WASHI, GOLD, shape, ball, curve, at } = modules['art'];

const HAIR = '#3A3140';
const PINK = '#F59CA6';
const WOOL = '#FFFDF6';

const PIECE_SIZE = { nose: [19, 16], mouth: [25, 14], eyes: [58, 19] };

const FEATURES = {
  nose(c) {
    ball(c, [0, 0, 14, 11], '#FFE0CC', 3);
    [-5, 5].forEach((x) => ball(c, [x, 4, 2, 2], INK, 0));
  },
  mouth(c) {
    shape(c, RED, () => {
      c.moveTo(-19, -3);
      c.quadraticCurveTo(-8, -11, 0, -5);
      c.quadraticCurveTo(8, -11, 19, -3);
      c.quadraticCurveTo(0, 17, -19, -3);
    }, 3);
  },
  eyes(c) {
    [-34, 34].forEach((x) => {
      curve(c, INK, 5, () => c.arc(x, 10, 14, Math.PI * 1.15, Math.PI * 1.85));
      ball(c, [x, -11, 9, 4], HAIR, 0);
    });
  },
};

function feature(c, kind, loose) {
  const [rx, ry] = PIECE_SIZE[kind];
  if (loose) ball(c, [0, 0, rx + 5, ry + 5], '#FFE9A8');
  FEATURES[kind](c);
}

function okame(c) {
  ball(c, [0, -10, 104, 100], HAIR, 5);
  ball(c, [0, 6, 88, 92], '#FFFFFF');
  shape(c, HAIR, () => {
    c.moveTo(-74, -42);
    c.quadraticCurveTo(-30, -66, 0, -92);
    c.quadraticCurveTo(30, -66, 74, -42);
    c.quadraticCurveTo(48, -106, 0, -108);
    c.quadraticCurveTo(-48, -106, -74, -42);
  }, 0);
  [-56, 56].forEach((x) => ball(c, [x, 32, 20, 16], PINK, 0));
}

function spinTop(c, turn) {
  shape(c, '#D79A5B', () => c.roundRect(-7, -58, 14, 50, 6));
  shape(c, RED, () => {
    c.moveTo(-70, -8);
    c.quadraticCurveTo(-52, 42, 0, 76);
    c.quadraticCurveTo(52, 42, 70, -8);
    c.closePath();
  }, 5);
  ball(c, [0, -8, 70, 23], '#FFD84A', 5);
  ball(c, [0, -8, 44, 14], '#4E8B4A', 3);
  ball(c, [0, -8, 20, 7], WASHI, 3);
  [0, 2.1, 4.2].forEach((step) => ball(c, [Math.cos(turn + step) * 57, -8 + Math.sin(turn + step) * 18, 7, 4], RED, 0));
}

function rotor(c, now) {
  const reach = 40 + 50 * Math.abs(Math.cos(now / 28));
  ball(c, [0, 0, 92, 11], 'rgba(140, 196, 222, 0.5)', 0);
  ball(c, [0, 0, reach, 7], GOLD);
}

function darumaBody(c) {
  ball(c, [0, 14, 164, 142], RED, 6);
  ball(c, [0, -16, 138, 92], '#FFE0CC', 5);
  curve(c, GOLD, 7, () => [-1, 1].forEach((side) => {
    c.moveTo(side * 44, 134);
    c.quadraticCurveTo(side * 118, 130, side * 132, 74);
  }));
  curve(c, INK, 6, () => {
    c.moveTo(-24, 52);
    c.quadraticCurveTo(0, 64, 24, 52);
  });
}

function openEye(c) {
  ball(c, [0, 0, 55], '#FFFFFF', 5);
  ball(c, [0, 2, 36], INK, 0);
  ball(c, [12, -12, 11], '#FFFFFF', 0);
}

function woolBrow(c) {
  const puffs = [-48, -24, 0, 24, 48].map((x) => [x, -Math.cos(x / 32) * 9, 21]);
  puffs.forEach((puff) => ball(c, puff, WOOL, 7));
  puffs.forEach((puff) => ball(c, puff, WOOL, 0));
}

function flatBrow(c) {
  curve(c, INK, 11, () => {
    c.moveTo(-40, 4);
    c.quadraticCurveTo(0, -14, 40, 4);
  });
}
return { PIECE_SIZE, feature, okame, spinTop, rotor, darumaBody, openEye, woolBrow, flatBrow };
})();
modules['microart-final'] = (() => {
const { INK, WASHI, LIGHT, ball, curve, at, sheep } = modules['art'];
const { pulse } = modules['micro-core'];
const { moodOf, progressRing } = modules['microart-extra'];
const { BRUSH, EYE, FACE, SLOTS, darumaProgress, komaProgress } = modules['microgames-final'];
const { PIECE_SIZE, darumaBody, feature, flatBrow, okame, openEye, rotor, spinTop, woolBrow } = modules['props-final'];

function goldSlot(c, kind) {
  const [rx, ry] = PIECE_SIZE[kind];
  const { x, y } = SLOTS[kind];
  ball(c, [x, y, rx, ry], LIGHT, 4);
}

function sneeze(c, age) {
  const k = Math.min(1, age / 320);
  c.globalAlpha = 1 - k * 0.6;
  [-0.7, 0, 0.7].forEach((spread) => ball(c, [k * 130, SLOTS.nose.y + 6 + spread * k * 70, 10 + k * 14], '#CFE4F2', 3));
  c.globalAlpha = 1;
}

function drawFukuwarai(c, s, { age }) {
  const lost = s.outcome === 'lose';
  const tilt = (kind) => (lost && kind === 'nose' ? 0.7 : 0);
  at(c, { x: lost ? Math.sin(age / 22) * 7 : 0 }, () => {
    at(c, { ...FACE, s: pulse(s, age) }, () => okame(c));
    Object.keys(SLOTS).filter((kind) => !s.pieces.some((one) => one.kind === kind)).forEach((kind) => at(c, SLOTS[kind], () => feature(c, kind, false)));
    s.pieces.filter((one) => !one.placed).forEach((one) => goldSlot(c, one.kind));
    s.pieces.forEach(({ kind, x, y, placed }) => at(c, { x, y, r: tilt(kind) }, () => feature(c, kind, !placed)));
  });
  if (lost) sneeze(c, age);
}

function turnArrow(c, k, side) {
  const end = -Math.PI / 2 + side * k * Math.PI * 2;
  curve(c, INK, 20, () => c.arc(0, 0, 112, 0, Math.PI * 2));
  curve(c, WASHI, 13, () => c.arc(0, 0, 112, 0, Math.PI * 2));
  curve(c, '#F07A1E', 13, () => c.arc(0, 0, 112, -Math.PI / 2, end, side < 0));
  at(c, { x: Math.cos(end) * 112, y: Math.sin(end) * 112, r: end + (side * Math.PI) / 2 }, () => {
    [[INK, 15], ['#FFD84A', 8]].forEach(([color, width]) => curve(c, color, width, () => {
      c.moveTo(-8, -18);
      c.lineTo(12, 0);
      c.lineTo(-8, 18);
    }));
  });
}

function drawKoma(c, s, { now, age }) {
  const won = s.outcome === 'win';
  const k = komaProgress(s);
  const wobble = Math.sin(now / 90) * 0.09 * (1 - k);
  if (!s.outcome) turnArrow(c, k, s.swing < 0 ? -1 : 1);
  at(c, { y: won ? -Math.min(75, age * 0.25) : 0, r: s.outcome === 'lose' ? Math.min(1.1, age / 160) : wobble, s: pulse(s, age) }, () => {
    spinTop(c, s.swing + (now / 90) * k);
    if (won) at(c, { y: -116 }, () => rotor(c, now));
    sheep(c, { x: 0, y: -74, s: 0.5, mood: moodOf(s) });
    [-1, 1].forEach((side) => ball(c, [side * 10, -48, 8, 7], '#FFE0CC', 3));
  });
}

function inkStroke(c, points) {
  const [first] = points;
  curve(c, INK, BRUSH * 2, () => {
    c.moveTo(first.x, first.y);
    c.lineTo(first.x + 0.1, first.y);
    points.forEach(({ x, y }) => c.lineTo(x, y));
  });
}

function awakeFace(c, age) {
  const k = Math.min(1, age / 180);
  [-1, 1].forEach((side) => {
    at(c, { x: side * EYE.x, y: EYE.y, s: 1 + 0.18 * k }, () => openEye(c));
    at(c, { x: side * 74, y: -104 - k * 14, s: 0.5 + 0.8 * k, r: side * -0.2 }, () => woolBrow(c));
  });
}

function drawDaruma(c, s, { now, age }) {
  at(c, { r: s.outcome === 'lose' ? Math.sin(age / 60) * 0.08 : 0 }, () => {
    darumaBody(c);
    if (s.outcome === 'win') {
      awakeFace(c, age);
      return;
    }
    [-1, 1].forEach((side) => at(c, { x: side * EYE.x, y: -106 }, () => flatBrow(c)));
    at(c, { x: -EYE.x, y: EYE.y }, () => openEye(c));
    at(c, EYE, () => progressRing(c, 60, darumaProgress(s)));
    ball(c, [EYE.x, EYE.y, 54], '#FFFFFF', 0);
    curve(c, LIGHT, 6, () => c.arc(EYE.x, EYE.y, 40 + 3 * Math.sin(now / 90), 0, Math.PI * 2));
    s.strokes.forEach((points) => inkStroke(c, points));
  });
}

const FINAL_SCENES = { fukuwarai: drawFukuwarai, koma: drawKoma, daruma: drawDaruma };
return { inkStroke, FINAL_SCENES };
})();
modules['microart'] = (() => {
const { INK, RED, WASHI, GOLD, LIGHT, shape, ball, curve, at, starPath, sheep, arm, mortar, mochi, mallet, oniBust, mikan, kagami } = modules['art'];
const { drawBell } = modules['microart-bell'];
const { EXTRA_SCENES, moodOf } = modules['microart-extra'];
const { FINAL_SCENES } = modules['microart-final'];
const { SNOW_ONIS, SNOW_TELL, SNOW_Y, MIKAN_TOP, ballAt, flockAt, mikanAt, mikanTop, mochiAt } = modules['microgames'];

const KAGAMI_S = 0.9;

function stopSign(c) {
  ball(c, [0, 0, 32], WASHI, 5);
  [[INK, 19], [RED, 12]].forEach(([color, width]) => curve(c, color, width, () => {
    c.moveTo(-13, -13);
    c.lineTo(13, 13);
    c.moveTo(13, -13);
    c.lineTo(-13, 13);
  }));
}

function goSign(c, now) {
  at(c, { s: 1.1 + 0.08 * Math.sin(now / 45) }, () => {
    [[INK, 23], ['#FFD84A', 13]].forEach(([color, width]) => curve(c, color, width, () => {
      c.arc(0, 0, 28, 0, Math.PI * 2);
    }));
  });
}

const PAWS = {
  paws: () => 1,
  feint: ({ local, ms }) => 1 - 0.5 * Math.sin((Math.PI * local) / ms),
  open: ({ local }) => Math.max(0, 1 - local / 70),
};

function paws(c, amount) {
  const reach = (from, to) => from + (to - from) * amount;
  arm(c, [-116, -16], [reach(-112, -50), reach(-12, -34)]);
  arm(c, [-92, -14], [reach(-82, -30), reach(-10, -12)]);
}

function strikeDepth(s, age) {
  if (s.strike !== undefined) return s.strike;
  if (!s.outcome || s.why === 'late') return 0;
  return (s.outcome === 'win' ? 1 : 0.35) * Math.max(0, 1 - Math.max(0, age - 60) / 200);
}

function squash(s, age) {
  const k = s.outcome === 'win' ? Math.max(0, 1 - age / 300) : 0;
  return [1 + 0.35 * k, 1 - 0.35 * k];
}

function drawMochi(c, s, { now, age }) {
  const beat = mochiAt(s);
  at(c, { y: 62, s: 0.82 }, () => {
    const amount = PAWS[beat.kind](beat);
    sheep(c, { x: -128, y: -58, s: 1.12, mood: moodOf(s), bob: Math.sin(now / 240) * 2, r: amount * 0.08 });
    if (beat.kind === 'feint') {
      const rise = Math.sin((Math.PI * beat.local) / beat.ms);
      at(c, { x: 96, y: -30 - rise * 46, s: 0.9 }, () => oniBust(c, { laughing: true }));
    }
    mortar(c);
    mochi(c, squash(s, age), s.outcome === 'win');
    paws(c, amount);
    mallet(c, strikeDepth(s, age));
    at(c, { y: -164 }, () => (beat.kind === 'open' ? goSign(c, now) : stopSign(c)));
  });
}

function drawBall(c, flake) {
  if (flake.age < SNOW_TELL) return;
  const { x, y } = ballAt(flake);
  ball(c, [x, y, 21], '#FFFFFF');
  ball(c, [x - 6, y - 6, 6], '#CFE4F2', 0);
}

function drawTarget(c, flake) {
  const k = Math.min(1, flake.age / SNOW_TELL);
  c.globalAlpha = 0.25 + 0.35 * k;
  ball(c, [flake.to, SNOW_Y + 40, 12 + 26 * k, 5 + 6 * k], RED, 0);
  c.globalAlpha = 1;
}

function puffOf(s, index) {
  const own = s.balls.filter((one) => one.oni === index && one.age < SNOW_TELL);
  return Math.max(0, ...own.map((one) => one.age / SNOW_TELL));
}

function drawSnow(c, s, { now }) {
  s.balls.forEach((one) => drawTarget(c, one));
  SNOW_ONIS.forEach((x, i) => {
    at(c, { x, y: -118, s: 0.78 }, () => oniBust(c, { puff: puffOf(s, i), laughing: s.outcome === 'lose' }));
  });
  sheep(c, { x: s.x, y: SNOW_Y, s: 0.72, mood: moodOf(s), bob: Math.sin(now / 120) * 2 });
  s.balls.forEach((one) => drawBall(c, one));
}

function gusts(c, side, now) {
  [0, 1, 2].forEach((i) => {
    const k = (now / 600 + i / 3) % 1;
    const x = -side * (96 - k * 170);
    curve(c, '#8CC4DE', 5, () => {
      c.moveTo(x, -84 + i * 26);
      c.quadraticCurveTo(x + side * 18, -94 + i * 26, x + side * 38, -84 + i * 26);
    });
  });
}

function drawMikan(c, s, { now }) {
  const top = mikanTop(s);
  const won = s.outcome === 'win';
  at(c, { y: MIKAN_TOP + 102 * KAGAMI_S, s: KAGAMI_S }, () => kagami(c, { fruit: false, sway: top.x / KAGAMI_S }));
  if (!won) {
    ball(c, [top.x, top.y, 25 + 4 * Math.sin(now / 90)], LIGHT);
    gusts(c, s.side, now);
  }
  at(c, { x: -s.side * 138, y: -92, s: 0.66 }, () => oniBust(c, { puff: won ? 0 : 1 }));
  sheep(c, { x: -s.side * 128, y: 108, s: 0.62, mood: moodOf(s), bob: Math.sin(now / 200) * 2 });
  at(c, { ...(won ? top : mikanAt(s)), s: 1.12 }, () => mikan(c));
}

function drawFlock(c, s, { now }) {
  const lost = s.outcome === 'lose';
  s.flock
    .map((one, i) => ({ ...flockAt(s, i), real: one.real, i }))
    .sort((a, b) => a.y - b.y)
    .forEach(({ x, y, real, i }) => {
      if (s.outcome && real) at(c, { x, y, s: 1.4 }, () => shape(c, '#FFD84A', () => starPath(c, 54), 4));
      sheep(c, { x, y, s: 0.8, horns: !real, mood: lost && !real ? 'joy' : moodOf(s), bob: Math.sin(now / 160 + i) * 3 });
    });
}

const SCENES = { mochi: drawMochi, snow: drawSnow, bell: drawBell, mikan: drawMikan, sheep: drawFlock, ...EXTRA_SCENES, ...FINAL_SCENES };

const drawMicro = (c, s, view) => SCENES[s.id](c, s, view);
return { drawMicro };
})();
modules['demo'] = (() => {
const { SNOW_TELL, BELL, bellZone } = modules['microgames'];
const { KITE, SOBA_GOAL } = modules['microgames-extra'];

const HIT_AT = 400;
const SHOW_AT = 200;
const RISE_MS = 450;
const ramp = (t, from, ms) => Math.min(1, Math.max(0, (t - from) / ms));

function volley(s, t) {
  const [hitAt] = s.impacts;
  const now = hitAt - HIT_AT + t;
  if (t < HIT_AT) return { t: now };
  return { t: now, hits: s.hits + 1, next: 1, impacts: [hitAt, Infinity], hitAt, swingAt: hitAt, comboAt: hitAt };
}

function bellHold(s) {
  const { rise } = BELL[s.level - 1];
  let t = s.center * rise;
  for (let i = 0; i < 6; i += 1) {
    const { from, to } = bellZone({ ...s, t });
    t = ((from + to) / 2) * rise;
  }
  return t;
}

const DEMOS = {
  mochi(s, t) {
    const { start, open } = s.beats.reduce((last, open) => ({ start: last.start + last.open.ms, open }), { start: 0, open: { ms: 0 } });
    if (t < SHOW_AT) return { t: start - 1 };
    const down = ramp(t, SHOW_AT, HIT_AT - SHOW_AT);
    return {
      t: start + Math.min(open.ms - 1, t - SHOW_AT),
      strike: down < 1 ? down : 1 - ramp(t, HIT_AT + 120, 200),
      outcome: down < 1 ? null : 'win',
      age: Math.max(0, t - HIT_AT),
    };
  },
  snow: (s, t) => ({ balls: [{ oni: 1, from: 0, to: 0, age: Math.min(SNOW_TELL - 1, t), flight: 1 }] }),
  bell(s, t) {
    const full = bellHold(s);
    const held = Math.min(full, Math.max(0, t - SHOW_AT));
    return { holding: t >= SHOW_AT && held < full, held, t: held };
  },
  kite(s, t) {
    const k = ramp(t, 0, RISE_MS);
    const wave = (Math.max(0, t - RISE_MS) / 1000) * Math.PI * 2;
    const rising = Math.cos(wave) > 0;
    return {
      height: s.center * k + 0.1 * Math.sin(wave),
      holding: rising,
      speed: rising ? 0.6 : -0.6,
      good: KITE[s.level - 1].goal * ramp(t, RISE_MS - 60, 1000),
    };
  },
  soba: (s, t) => ({ pulled: SOBA_GOAL[s.level - 1] * ramp(t % 900, 60, 600), grab: { x: 0, y: 0 } }),
  hanetsuki: volley,
  boss: volley,
};

const demoOf = (s, t) => ({ ...s, age: 0, ...DEMOS[s.id]?.(s, t) });
return { demoOf };
})();
modules['gesture'] = (() => {
const { RED, WASHI, LIGHT, shape, at, bow, mikan, sheep } = modules['art'];
const { FULL, arrow, burst, carry, finger, ghost, outlined, route, verdict } = modules['gesture-kit'];
const { mix } = modules['micro-core'];
const { SNOW_Y, bellPower, bellZone, mikanTop, mochiAt } = modules['microgames'];
const { SOBA_GOAL, sobaProgress } = modules['microgames-extra'];
const { EYE, SLOTS } = modules['microgames-final'];
const { inkStroke } = modules['microart-final'];
const { gaugeX } = modules['microart-bell'];
const { envelope } = modules['props'];
const { PIECE_SIZE, feature } = modules['props-final'];
const { PADDLE, canHit } = modules['volley'];

const loop = (now, period, travel) => Math.min(1, (now % period) / travel);
const tapping = (now) => now % 360 < 200;

function freeSpot(s) {
  const room = (x) => Math.min(...s.balls.map((one) => Math.abs(one.to - x)), 999);
  return [115, -115, 0].sort((a, b) => room(b) - room(a))[0];
}

function example(c, x, oni) {
  at(c, { x, y: 158, s: 0.5 }, () => envelope(c, oni));
  at(c, { x: x + 36, y: 158 }, () => verdict(c, !oni));
}

function glow(c, { x, y }, kind, now) {
  const [rx, ry] = PIECE_SIZE[kind];
  const grow = 12 + 4 * Math.sin(now / 70);
  outlined(c, LIGHT, 6, () => c.ellipse(x, y, rx + grow, ry + grow, 0, 0, FULL));
}

function timedTap(c, place, { now, active, ready, struck }) {
  if (!active) finger(c, place, struck);
  else if (ready) finger(c, place, tapping(now));
}

function volley(c, s, now, active) {
  route(c, mix(s.from, PADDLE, 0.35), PADDLE);
  timedTap(c, { x: PADDLE.x + 8, y: PADDLE.y + 22 }, { now, active, ready: canHit(s), struck: s.t - s.swingAt < 260 });
}

const RUB = Array.from({ length: 40 }, (_, i) => ({ x: EYE.x + Math.sin(i / 2.6) * 26, y: EYE.y - 26 + i * 1.35 }));

const SOBA_START = { x: 0, y: 88 };

const sobaPath = (s) => ({ from: SOBA_START, to: { x: 0, y: SOBA_START.y - SOBA_GOAL[s.level - 1] } });

const GUIDES = {
  mochi(c, s, now, active) {
    timedTap(c, { x: 0, y: 92, s: 1.1 }, { now, active, ready: mochiAt(s).kind === 'open', struck: Math.abs(now - 540) < 160 });
  },
  snow(c, s, now) {
    const from = { x: s.x, y: SNOW_Y };
    const to = { x: freeSpot(s), y: SNOW_Y };
    const { x } = mix(from, to, loop(now, 800, 450));
    route(c, from, to);
    ghost(c, { x, y: SNOW_Y }, () => sheep(c, { x: 0, y: 0, s: 0.72, mood: 'joy' }));
    finger(c, { x, y: SNOW_Y + 22 }, true);
  },
  bell(c, s, now, active) {
    const power = bellPower(s);
    const { from, to } = bellZone(s);
    const inGold = power >= from && power <= to;
    const place = { x: gaugeX(power), y: 148, s: 0.75 };
    const down = active ? !inGold && (s.holding || now > 200) : s.holding;
    finger(c, place, down);
    if (inGold && !down) burst(c, place);
  },
  mikan: (c, s, now) => carry(c, { from: s.home, to: mikanTop(s), k: loop(now, 900, 500), paint: mikan }),
  sheep(c, _, now) {
    at(c, { y: 154, s: 1 + 0.06 * Math.sin(now / 110) }, () => {
      shape(c, WASHI, () => c.roundRect(-52, -30, 104, 60, 22), 5);
      at(c, { s: 1.5 }, () => bow(c, RED));
    });
  },
  kite(c, s, now, active) {
    const rise = active ? s.height + s.speed * 0.12 < s.center : s.holding;
    finger(c, { x: 122, y: 92 }, rise);
    arrow(c, { x: 88, y: 120 - s.height * 270 }, rise ? 1 : -1);
  },
  otoshidama(c, s, now) {
    const red = s.envelopes.find((one) => !one.oni && one.takenAt === null);
    if (red) finger(c, { x: red.x, y: red.y + 12 }, tapping(now));
    example(c, -118, false);
    example(c, 78, true);
  },
  soba(c, s, now, active) {
    const { from, to } = sobaPath(s);
    route(c, from, to);
    finger(c, mix(from, to, active ? loop(now, 900, 600) : sobaProgress(s)), true);
  },
  hanetsuki: volley,
  boss: volley,
  fukuwarai(c, s, now) {
    const loose = s.pieces.filter((one) => !one.placed);
    const { kind, x, y } = loose[Math.floor(now / 480) % loose.length];
    glow(c, { x, y }, kind, now);
    glow(c, SLOTS[kind], kind, now);
    carry(c, { from: { x, y }, to: SLOTS[kind], k: loop(now, 480, 360), paint: () => feature(c, kind, true) });
  },
  koma(c, _, now) {
    const end = -Math.PI / 2 + loop(now, 1200, 900) * FULL;
    outlined(c, LIGHT, 11, () => c.arc(0, 0, 112, -Math.PI / 2, end));
    finger(c, { x: Math.cos(end) * 112, y: Math.sin(end) * 112 }, true);
  },
  daruma(c, _, now) {
    const points = RUB.slice(0, 1 + Math.floor(loop(now, 1000, 750) * (RUB.length - 1)));
    inkStroke(c, points);
    finger(c, points.at(-1), true);
  },
};

const drawGesture = (c, s, now, active = false) => GUIDES[s.id](c, s, now, active);
return { sobaPath, drawGesture };
})();
modules['scenery'] = (() => {
const { INK, RED, WASHI, GOLD, shape, ball, curve, at } = modules['art'];

function seigaiha(c, { w, h }, top) {
  c.lineWidth = 2;
  c.strokeStyle = '#EBCFA9';
  for (let row = 0; top + row * 20 < h + 40; row += 1) {
    for (let x = (row % 2) * 32; x < w + 64; x += 64) {
      [30, 20, 10].forEach((r) => {
        c.beginPath();
        c.arc(x, top + 34 + row * 20, r, Math.PI, 0);
        c.stroke();
      });
    }
  }
}

function hills(c, { w }, floor) {
  shape(c, '#F6D9CF', () => {
    c.moveTo(-10, floor);
    c.quadraticCurveTo(w * 0.2, floor - 150, w * 0.42, floor);
    c.moveTo(w * 0.5, floor);
    c.quadraticCurveTo(w * 0.82, floor - 200, w + 40, floor);
  }, 0);
}

function garland(c, { w }) {
  curve(c, '#E3CFA4', 9, () => {
    c.moveTo(-10, 2);
    c.quadraticCurveTo(w / 2, 14, w + 10, 2);
  });
}

function bamboo(c, x, height) {
  shape(c, '#79A65A', () => c.rect(x - 11, -height, 22, height), 3.5);
  ball(c, [x, -height, 11, 6], '#DCE8B4', 3.5);
  curve(c, '#4F7A3C', 3, () => {
    c.moveTo(x - 10, -height * 0.55);
    c.lineTo(x + 10, -height * 0.55);
  });
}

function kadomatsu(c, x, y, s) {
  at(c, { x, y, s }, () => {
    [-1, 1].forEach((side) => at(c, { x: side * 26, y: -50, r: side * 0.7 }, () => {
      shape(c, '#3F7048', () => c.ellipse(0, -14, 12, 32, 0, 0, Math.PI * 2), 3);
    }));
    bamboo(c, -23, 100);
    bamboo(c, 23, 112);
    bamboo(c, 0, 142);
    shape(c, '#D9B36C', () => c.roundRect(-42, -52, 84, 52, 6));
    shape(c, RED, () => c.rect(-42, -34, 84, 12), 3);
    ball(c, [0, -28, 9], GOLD, 3);
  });
}

function backdrop(c, layout) {
  const { w, h, floor } = layout;
  c.fillStyle = WASHI;
  c.fillRect(0, 0, w, h);
  ball(c, [...layout.sun, layout.sunR], '#F6B9AE', 0);
  hills(c, layout, floor);
  c.fillStyle = '#F8E3C2';
  c.fillRect(0, floor, w, h - floor);
  c.save();
  c.beginPath();
  c.rect(0, floor, w, h - floor);
  c.clip();
  seigaiha(c, layout, floor);
  c.restore();
  curve(c, '#D9B98C', 4, () => {
    c.moveTo(0, floor);
    c.lineTo(w, floor);
  });
  garland(c, layout);
  layout.kadomatsu.forEach((spot) => kadomatsu(c, ...spot));
}

function fan(c, x, y, r) {
  at(c, { x, y, r }, () => {
    shape(c, RED, () => {
      c.moveTo(0, 0);
      c.arc(0, 0, 66, -Math.PI * 0.85, -Math.PI * 0.15);
      c.closePath();
    });
    ball(c, [0, -42, 14], GOLD, 0);
    curve(c, '#8F0B20', 2, () => {
      for (let i = 1; i < 6; i += 1) {
        const angle = -Math.PI * (0.85 - i * 0.117);
        c.moveTo(0, 0);
        c.lineTo(Math.cos(angle) * 64, Math.sin(angle) * 64);
      }
    });
  });
}

function rays(c, now) {
  const turn = now / 2600;
  c.save();
  c.globalAlpha = 0.42;
  for (let i = 0; i < 16; i += 1) {
    const angle = turn + (i * Math.PI) / 8;
    c.beginPath();
    c.moveTo(0, -60);
    c.arc(0, -60, 900, angle, angle + Math.PI / 16);
    c.fillStyle = i % 2 ? '#F2C230' : '#E4495C';
    c.fill();
  }
  c.restore();
  const wave = Math.sin(now / 140) * 0.12;
  fan(c, -176, -150, -0.35 + wave);
  fan(c, 176, -150, 0.35 - wave);
}
return { backdrop, rays };
})();
modules['copy-more'] = (() => {
const MORE_COPY = {
  pt: {
    title: 'O Ano-Novo da Ovelha',
    year: 'Ano da Ovelha 2027',
    play: 'Jogar',
    sound: 'Som',
    score: 'Pontos',
    speed: 'MAIS RÁPIDO!',
    order_mochi: 'Bata no ○!',
    order_snow: 'Desvie!',
    order_bell: 'Solte no dourado!',
    order_mikan: 'Coloque no topo!',
    order_sheep: 'Ache o laço!',
    why_mochi: 'Bela batida!',
    why_snow: 'Desviou de tudo!',
    why_bell: 'Goong!',
    why_mikan: 'Ficou no topo!',
    why_sheep: 'Era ela!',
    why_paws: 'Cuidado, patinhas!',
    why_feint: 'Finta do Oni!',
    why_hit: 'A neve te acertou!',
    why_weak: 'Fraco demais!',
    why_strong: 'Forte demais!',
    why_oni: 'Era um Oni!',
    why_late: 'Acabou o tempo!',
    paused: 'Pausa',
    resume: 'Continuar',
    menu: 'Menu',
    retry: 'De novo',
    best: 'Recorde {n}',
    newBest: 'Novo recorde!',
    stats: 'Rodadas ganhas {n} · Nível {l}',
    sho: 'Pequena sorte',
    chu: 'Boa sorte',
    dai: 'Grande sorte',
    cho: 'Sorte imensa!',
    catalog: '12 microjogos + Rei Oni',
    language: 'Idioma',
    pause: 'Pausar',
    install: 'Instalar',
    share: 'Compartilhar',
    shareX: 'Postar no X',
    copied: 'Copiado!',
    shareText: '{title}: {rank}, {n} pontos!',
    order_kite: 'Fique no dourado!',
    order_otoshidama: 'Toque os vermelhos!',
    order_soba: 'Deslize para cima!',
    order_hanetsuki: 'Bata ao brilhar!',
    order_boss: 'Devolva três!',
    why_kite: 'Voou alto!',
    why_otoshidama: 'Pegou todos!',
    why_soba: 'Sluuurp!',
    why_hanetsuki: 'Boa!',
    why_boss: 'O Oni sorriu!',
    why_drop: 'A peteca caiu!',
    why_smash: 'O Rei Oni venceu!',
    order_fukuwarai: 'Monte o rosto!',
    order_koma: 'Desenhe círculos!',
    order_daruma: 'Esfregue o olho!',
    why_fukuwarai: 'Que carinha linda!',
    why_koma: 'Decolou!',
    why_daruma: 'Olhos bem abertos!',
    hint_mochi: 'Toque ao ver o círculo',
    hint_snow: 'Arraste para os lados',
    hint_bell: 'Segure e solte no dourado',
    hint_mikan: 'Arraste e solte no topo',
    hint_sheep: 'Toque na que tem laço',
    hint_kite: 'Segure: sobe · Solte: desce',
    hint_otoshidama: 'Toque em todos os vermelhos',
    hint_soba: 'Deslize da tigela para cima',
    hint_hanetsuki: 'Toque quando o aro brilhar',
    hint_fukuwarai: 'Arraste cada peça ao lugar',
    hint_koma: 'Faça círculos no aro',
    hint_daruma: 'Pinte o olho com o dedo',
    hint_boss: 'Toque quando brilhar ×3',
  },
  ko: {
    title: '양의 설날',
    year: '양띠 해 2027',
    play: '시작',
    sound: '소리',
    score: '점수',
    speed: '스피드 업!',
    order_mochi: '○에 쳐라!',
    order_snow: '피해라!',
    order_bell: '금색에서 놓아라!',
    order_mikan: '위에 올려라!',
    order_sheep: '리본을 찾아라!',
    why_mochi: '철썩!',
    why_snow: '모두 피했다!',
    why_bell: '댕~!',
    why_mikan: '올렸다!',
    why_sheep: '찾았다!',
    why_paws: '손 조심!',
    why_feint: '오니의 속임수!',
    why_hit: '눈덩이에 맞았다!',
    why_weak: '너무 약해!',
    why_strong: '너무 세!',
    why_oni: '오니였다!',
    why_late: '시간 끝!',
    paused: '잠깐 쉬기',
    resume: '계속하기',
    menu: '메뉴',
    retry: '다시 하기',
    best: '최고 {n}',
    newBest: '신기록!',
    stats: '클리어 {n} · 레벨 {l}',
    sho: '소길',
    chu: '중길',
    dai: '대길',
    cho: '초대길',
    catalog: '미니게임 12개 + 오니 대왕',
    language: '언어',
    pause: '일시정지',
    install: '설치',
    share: '공유하기',
    shareX: 'X에 공유',
    copied: '복사했어요!',
    shareText: '{title}: {rank}, {n}점!',
    order_kite: '금색을 지켜라!',
    order_otoshidama: '빨간 봉투 탭!',
    order_soba: '위로 밀어라!',
    order_hanetsuki: '빛날 때 쳐라!',
    order_boss: '세 번 받아쳐라!',
    why_kite: '높이 날았다!',
    why_otoshidama: '모두 모았다!',
    why_soba: '후루루룩!',
    why_hanetsuki: '나이스!',
    why_boss: '오니가 웃었다!',
    why_drop: '깃털공이 떨어졌다!',
    why_smash: '오니 대왕의 승리!',
    order_fukuwarai: '얼굴을 만들어라!',
    order_koma: '원을 그려라!',
    order_daruma: '눈을 문질러라!',
    why_fukuwarai: '예쁜 얼굴!',
    why_koma: '날아올랐다!',
    why_daruma: '눈이 번쩍!',
    hint_mochi: '동그라미가 뜨면 탭',
    hint_snow: '좌우로 드래그',
    hint_bell: '누르다가 금색에서 떼기',
    hint_mikan: '위로 끌어서 놓기',
    hint_sheep: '리본 달린 양을 탭',
    hint_kite: '누르면 위로, 떼면 아래로',
    hint_otoshidama: '빨간 봉투 모두 탭',
    hint_soba: '그릇에서 위로 밀기',
    hint_hanetsuki: '고리가 빛날 때 탭',
    hint_fukuwarai: '알맞은 곳으로 드래그',
    hint_koma: '고리를 따라 돌리기',
    hint_daruma: '손가락으로 눈 칠하기',
    hint_boss: '빛날 때 세 번 탭',
  },
  zh: {
    title: '小羊的新年',
    year: '羊年 2027',
    play: '开始',
    sound: '声音',
    score: '分数',
    speed: '加速！',
    order_mochi: '出现○就捶！',
    order_snow: '躲开！',
    order_bell: '金色时松手！',
    order_mikan: '放到顶上！',
    order_sheep: '找蝴蝶结！',
    why_mochi: '捶得好！',
    why_snow: '全躲开了！',
    why_bell: '咚——！',
    why_mikan: '放好了！',
    why_sheep: '找到了！',
    why_paws: '小心手！',
    why_feint: '鬼的假动作！',
    why_hit: '被雪球打中！',
    why_weak: '太轻了！',
    why_strong: '太重了！',
    why_oni: '是鬼！',
    why_late: '时间到！',
    paused: '休息一下',
    resume: '继续',
    menu: '菜单',
    retry: '再来一次',
    best: '最高 {n}',
    newBest: '新纪录！',
    stats: '过关 {n} · 等级 {l}',
    sho: '小吉',
    chu: '中吉',
    dai: '大吉',
    cho: '超大吉',
    catalog: '12个小游戏 + 鬼王',
    language: '语言',
    pause: '暂停',
    install: '安装',
    share: '分享',
    shareX: '分享到 X',
    copied: '已复制！',
    shareText: '{title}：{rank}，{n}分！',
    order_kite: '留在金色区！',
    order_otoshidama: '点红包！',
    order_soba: '向上滑！',
    order_hanetsuki: '发光就打！',
    order_boss: '打回三次！',
    why_kite: '飞得真高！',
    why_otoshidama: '全收到了！',
    why_soba: '吸溜——！',
    why_hanetsuki: '漂亮！',
    why_boss: '鬼王笑了！',
    why_drop: '毽子掉了！',
    why_smash: '鬼王赢了！',
    order_fukuwarai: '拼出笑脸！',
    order_koma: '画圆圈！',
    order_daruma: '涂眼睛！',
    why_fukuwarai: '真好看！',
    why_koma: '起飞啦！',
    why_daruma: '眼睛睁开了！',
    hint_mochi: '出现圆圈时点击',
    hint_snow: '左右拖动',
    hint_bell: '按住，到金色区松手',
    hint_mikan: '拖到顶端松手',
    hint_sheep: '点击戴蝴蝶结的羊',
    hint_kite: '按住上升，松手下降',
    hint_otoshidama: '点击所有红包',
    hint_soba: '从碗里向上滑',
    hint_hanetsuki: '光圈亮起时点击',
    hint_fukuwarai: '把五官拖到对应位置',
    hint_koma: '沿着圆环画圈',
    hint_daruma: '用手指涂满眼睛',
    hint_boss: '光圈亮起时击中三次',
  },
};
return { MORE_COPY };
})();
modules['copy'] = (() => {
const { MORE_COPY } = modules['copy-more'];

const COPY = {
  ja: {
    title: 'ひつじの おしょうがつ！',
    year: 'ひつじどし 2027',
    play: 'あそぶ',
    sound: 'おと',
    score: 'てんすう',
    speed: 'スピードアップ！',
    order_mochi: 'まるで つけ！',
    order_snow: 'よけろ！',
    order_bell: 'きんで はなせ！',
    order_mikan: 'うえに のせて！',
    order_sheep: 'リボンを さがせ！',
    why_mochi: 'ペッタン！',
    why_snow: 'ぜんぶ よけた！',
    why_bell: 'ゴーン！',
    why_mikan: 'のった！',
    why_sheep: 'みつけた！',
    why_paws: 'おてて あぶない！',
    why_feint: 'おにの フェイント！',
    why_hit: 'ゆきだまに あたった！',
    why_weak: 'よわすぎ！',
    why_strong: 'つよすぎ！',
    why_oni: 'おにだった！',
    why_late: 'じかんぎれ！',
    paused: 'ひとやすみ',
    resume: 'つづける',
    menu: 'メニュー',
    retry: 'もういちど',
    best: 'さいこう {n}',
    newBest: 'しんきろく！',
    stats: 'クリア {n}・レベル {l}',
    sho: 'しょうきち',
    chu: 'ちゅうきち',
    dai: 'だいきち',
    cho: 'ちょうだいきち',
    catalog: 'ミニゲーム 12こ ＋ おにのおうさま',
    language: 'ことば',
    pause: 'ひとやすみ',
    install: 'アプリを いれる',
    share: 'シェアする',
    shareX: 'Xで シェア',
    copied: 'コピーしたよ！',
    shareText: '{title} {rank} {n}てん！',
    order_kite: 'きんを キープ！',
    order_otoshidama: 'あかを タップ！',
    order_soba: 'うえに すすれ！',
    order_hanetsuki: 'ひかったら うて！',
    order_boss: 'みっつ かえせ！',
    why_kite: 'たかく あがった！',
    why_otoshidama: 'ぜんぶ あつめた！',
    why_soba: 'ズズズッ！',
    why_hanetsuki: 'ナイス！',
    why_boss: 'おにが わらった！',
    why_drop: 'はねが おちた！',
    why_smash: 'おにのおうさまの かち！',
    order_fukuwarai: 'かおを つくれ！',
    order_koma: 'ぐるぐる まわせ！',
    order_daruma: 'めを こすれ！',
    why_fukuwarai: 'かわいい かお！',
    why_koma: 'とんでった！',
    why_daruma: 'おめめ パッチリ！',
    hint_mochi: 'まるがでたらタップ',
    hint_snow: 'よこにスライド',
    hint_bell: 'おしてきんいろではなす',
    hint_mikan: 'うえにはこんではなす',
    hint_sheep: 'リボンのこをタップ',
    hint_kite: 'おすとうえ、はなすとした',
    hint_otoshidama: 'あかいふくろをぜんぶタップ',
    hint_soba: 'どんぶりからうえへ',
    hint_hanetsuki: 'わがひかったらタップ',
    hint_fukuwarai: 'かおのパーツをあわせる',
    hint_koma: 'わにそってぐるぐる',
    hint_daruma: 'ゆびでめをぬりつぶす',
    hint_boss: 'わがひかったらさんかいタップ',
  },
  es: {
    title: 'El Año Nuevo de la Oveja',
    year: 'Año de la Oveja 2027',
    play: 'Jugar',
    sound: 'Sonido',
    score: 'Puntos',
    speed: '¡MÁS RÁPIDO!',
    order_mochi: '¡Golpea en ○!',
    order_snow: '¡Esquiva!',
    order_bell: '¡Suelta en oro!',
    order_mikan: '¡Ponla arriba!',
    order_sheep: '¡Busca el lazo!',
    why_mochi: '¡Buen golpe!',
    why_snow: '¡Esquivaste todo!',
    why_bell: '¡Goong!',
    why_mikan: '¡Quedó arriba!',
    why_sheep: '¡Era ella!',
    why_paws: '¡Cuidado, patitas!',
    why_feint: '¡Amague del Oni!',
    why_hit: '¡Te dio la nieve!',
    why_weak: '¡Muy suave!',
    why_strong: '¡Muy fuerte!',
    why_oni: '¡Era un Oni!',
    why_late: '¡Se acabó el tiempo!',
    paused: 'Pausa',
    resume: 'Continuar',
    menu: 'Menú',
    retry: 'Otra vez',
    best: 'Récord {n}',
    newBest: '¡Nuevo récord!',
    stats: 'Rondas ganadas {n} · Nivel {l}',
    sho: 'Pequeña fortuna',
    chu: 'Buena fortuna',
    dai: 'Gran fortuna',
    cho: '¡Fortuna inmensa!',
    catalog: '12 microjuegos + Rey Oni',
    language: 'Idioma',
    pause: 'Pausar',
    install: 'Instalar',
    share: 'Compartir',
    shareX: 'Compartir en X',
    copied: '¡Copiado!',
    shareText: '{title}: {rank}, ¡{n} puntos!',
    order_kite: '¡Mantén en oro!',
    order_otoshidama: '¡Toca los rojos!',
    order_soba: '¡Desliza arriba!',
    order_hanetsuki: '¡Golpea al brillar!',
    order_boss: '¡Devuelve tres!',
    why_kite: '¡Voló alto!',
    why_otoshidama: '¡Juntaste todos!',
    why_soba: '¡Sluuurp!',
    why_hanetsuki: '¡Buen golpe!',
    why_boss: '¡El Oni sonrió!',
    why_drop: '¡Cayó el volante!',
    why_smash: '¡Ganó el Rey Oni!',
    order_fukuwarai: '¡Arma la cara!',
    order_koma: '¡Dibuja círculos!',
    order_daruma: '¡Frota el ojo!',
    why_fukuwarai: '¡Qué linda cara!',
    why_koma: '¡Despegó!',
    why_daruma: '¡Ojos bien abiertos!',
    hint_mochi: 'Toca al ver el círculo',
    hint_snow: 'Arrastra de lado a lado',
    hint_bell: 'Mantén y suelta en oro',
    hint_mikan: 'Arrastra y suelta arriba',
    hint_sheep: 'Toca la del lazo',
    hint_kite: 'Mantén: sube · Suelta: baja',
    hint_otoshidama: 'Toca todos los rojos',
    hint_soba: 'Desliza desde el tazón ↑',
    hint_hanetsuki: 'Toca al brillar el aro',
    hint_fukuwarai: 'Arrastra cada pieza a su lugar',
    hint_koma: 'Dibuja círculos en el aro',
    hint_daruma: 'Pinta el ojo con el dedo',
    hint_boss: 'Toca al brillar el aro ×3',
  },
  en: {
    title: "Sheep's New Year",
    year: 'Year of the Sheep 2027',
    play: 'Play',
    sound: 'Sound',
    score: 'Score',
    speed: 'SPEED UP!',
    order_mochi: 'Pound on ○!',
    order_snow: 'Dodge!',
    order_bell: 'Release in gold!',
    order_mikan: 'Place on top!',
    order_sheep: 'Find the bow!',
    why_mochi: 'Nice pound!',
    why_snow: 'Dodged them all!',
    why_bell: 'Goong!',
    why_mikan: 'On top!',
    why_sheep: 'Found her!',
    why_paws: 'Watch the paws!',
    why_feint: 'Oni fake-out!',
    why_hit: 'Snowball hit!',
    why_weak: 'Too soft!',
    why_strong: 'Too strong!',
    why_oni: 'It was an Oni!',
    why_late: "Time's up!",
    paused: 'Paused',
    resume: 'Continue',
    menu: 'Menu',
    retry: 'Try again',
    best: 'Best {n}',
    newBest: 'New record!',
    stats: 'Rounds won {n} · Level {l}',
    sho: 'Small luck',
    chu: 'Good luck',
    dai: 'Great luck',
    cho: 'Super great luck!',
    catalog: '12 microgames + Oni King',
    language: 'Language',
    pause: 'Pause',
    install: 'Install',
    share: 'Share',
    shareX: 'Post on X',
    copied: 'Copied!',
    shareText: '{title}: {rank}, {n} points!',
    order_kite: 'Stay in gold!',
    order_otoshidama: 'Tap the reds!',
    order_soba: 'Swipe up!',
    order_hanetsuki: 'Hit when glowing!',
    order_boss: 'Return three!',
    why_kite: 'Flying high!',
    why_otoshidama: 'Got them all!',
    why_soba: 'Sluuurp!',
    why_hanetsuki: 'Nice hit!',
    why_boss: 'The Oni smiled!',
    why_drop: 'It hit the ground!',
    why_smash: 'The Oni King wins!',
    order_fukuwarai: 'Build the face!',
    order_koma: 'Draw circles!',
    order_daruma: 'Rub the eye!',
    why_fukuwarai: 'What a face!',
    why_koma: 'Lift-off!',
    why_daruma: 'Eyes wide open!',
    hint_mochi: 'Tap on the circle',
    hint_snow: 'Drag left and right',
    hint_bell: 'Hold, release on gold',
    hint_mikan: 'Drag and drop on top',
    hint_sheep: 'Tap the one with a bow',
    hint_kite: 'Hold: up · Let go: down',
    hint_otoshidama: 'Tap all red envelopes',
    hint_soba: 'Swipe up from the bowl',
    hint_hanetsuki: 'Tap when the ring glows',
    hint_fukuwarai: 'Drag each piece into place',
    hint_koma: 'Trace circles on the ring',
    hint_daruma: 'Rub to fill the eye',
    hint_boss: 'Tap on each glow ×3',
  },
  ...MORE_COPY,
};
return { COPY };
})();
modules['i18n'] = (() => {
const { COPY } = modules['copy'];

const LANGS = ['ja', 'es', 'en', 'pt', 'ko', 'zh'];

const LANG_NAMES = { ja: '日本語', es: 'Español', en: 'English', pt: 'Português', ko: '한국어', zh: '中文' };

const RANK_KANJI = { sho: '小吉', chu: '中吉', dai: '大吉', cho: '超大吉' };

function t(lang, key, values = {}) {
  return COPY[lang][key].replace(/\{(\w+)\}/g, (_, name) => values[name]);
}

function pickLang(saved, browserLang = '') {
  if (LANGS.includes(saved)) return saved;
  const code = browserLang.slice(0, 2).toLowerCase();
  if (LANGS.includes(code)) return code;
  return 'en';
}

const copyKeys = (lang) => Object.keys(COPY[lang]).sort();
return { LANGS, LANG_NAMES, RANK_KANJI, t, pickLang, copyKeys };
})();
modules['hud'] = (() => {
const { LIVES, phaseMs } = modules['game'];
const { INK, RED, WASHI, GOLD, shape, curve, at, label, bigLabel, pillLabel, sheep, oniBust, mikan } = modules['art'];
const { BOSS_ID } = modules['microgames'];
const { drawBellMiss, isBellMiss } = modules['microart-bell'];
const { drawGesture } = modules['gesture'];
const { rays } = modules['scenery'];
const { t } = modules['i18n'];

function drawHud(c, { layout, game, lang }) {
  c.fillStyle = 'rgba(255, 248, 231, 0.9)';
  c.fillRect(0, 0, layout.w, 70);
  for (let i = 0; i < LIVES; i += 1) {
    c.globalAlpha = i < game.lives ? 1 : 0.2;
    at(c, { x: 26 + i * 37, y: 39, s: 0.76 }, () => mikan(c));
  }
  c.globalAlpha = 1;
  label(c, `○ ${game.won}`, { x: 151, y: 38, size: 24, color: RED, align: 'center' });
  const right = layout.w - 126;
  label(c, t(lang, 'score'), { x: right, y: 22, size: 13, align: 'right' });
  label(c, String(game.score), { x: right, y: 46, size: 24, align: 'right' });
}

function timeColor(left) {
  if (left > 0.5) return GOLD;
  return left > 0.25 ? '#F07A1E' : RED;
}

function drawTime(c, { layout, game }) {
  const [x, y, w] = layout.time;
  const ms = game.phase === 'act' ? phaseMs(game) - game.t : phaseMs(game);
  const left = game.phase === 'act' ? ms / phaseMs(game) : 1;
  const bar = w - 48;
  shape(c, WASHI, () => c.roundRect(x, y, bar, 34, 14), 5);
  shape(c, timeColor(left), () => c.roundRect(x + 4, y + 4, Math.max(14, (bar - 8) * left), 26, 10), 0);
  if (game.phase === 'act') label(c, String(Math.ceil(ms / 1000)), { x: x + w, y: y + 18, size: 32, align: 'right', color: timeColor(left) });
}

function band(c, height, color) {
  c.fillStyle = color;
  c.fillRect(-500, -height / 2, 1000, height);
}

const orderOf = ({ lang, game }) => t(lang, `order_${game.micro.id}`);
const hintOf = ({ lang, game }) => t(lang, `hint_${game.micro.id}`);

function drawOrder(c, view) {
  const { layout } = view;
  bigLabel(c, orderOf(view), { x: layout.w / 2, y: layout.orderY, size: 34, width: 330 });
  pillLabel(c, hintOf(view), { x: layout.w / 2, y: layout.orderY + 34, size: 19, width: 330 });
}

function drawMascots(c, { game, now }) {
  sheep(c, { x: -112, y: 118, s: 0.8, mood: 'oops', lost: LIVES - game.lives, bob: Math.sin(now / 40) * 2 });
  at(c, { x: 112, y: 122 - Math.abs(Math.sin(now / 55)) * 14, s: 1.05 }, () => oniBust(c, { laughing: true }));
}

function drawLoss(c, view) {
  const { micro } = view.game;
  if (isBellMiss(micro)) drawBellMiss(c, micro);
  else drawMascots(c, view);
}

const MARK_SPOTS = {
  fukuwarai: { x: -132, y: -128, size: 0.6 },
  koma: { x: -120, y: -60, size: 0.6 },
  daruma: { x: 0, y: 112, size: 0.6 },
};
const MARK_SPOT = { x: 0, y: -62, size: 1 };

function resultMark(c, win) {
  const color = win ? '#FFD84A' : '#FF5A4A';
  [[INK, 34], [color, 21]].forEach(([stroke, width]) => curve(c, stroke, width, () => {
    if (win) {
      c.arc(0, 0, 52, 0, Math.PI * 2);
      return;
    }
    c.moveTo(-42, -42);
    c.lineTo(42, 42);
    c.moveTo(42, -42);
    c.lineTo(-42, 42);
  }));
}

const OVERLAYS = {
  intro(c, view) {
    const { game, still, layout, micro } = view;
    const { y, band: height, order, hint } = layout.intro;
    const pop = still ? 1 : 1 + 0.5 * Math.max(0, 1 - game.t / 160);
    at(c, { y }, () => band(c, height, RED));
    bigLabel(c, orderOf(view), { x: order[0], y: y + order[1], size: order[2], width: 330, pop });
    pillLabel(c, hintOf(view), { x: hint[0], y: y + hint[1], size: 21, width: 330 });
    drawGesture(c, micro, game.t);
  },
  act() {},
  result(c, view) {
    const { game, lang, age } = view;
    const win = game.micro.outcome === 'win';
    if (!win) drawLoss(c, view);
    const { size, ...spot } = MARK_SPOTS[game.micro.id] || MARK_SPOT;
    if (!win || game.micro.id !== BOSS_ID) at(c, { ...spot, s: size * Math.min(1, 0.6 + age / 200) }, () => resultMark(c, win));
    at(c, { y: 36 }, () => band(c, 58, 'rgba(43, 35, 32, 0.82)'));
    bigLabel(c, t(lang, `why_${game.micro.why}`), { x: 0, y: 36, size: 40, width: 330 });
  },
  speed(c, { game, lang, now, still }) {
    if (!still) rays(c, now);
    const pop = still ? 1 : 1 + 0.07 * Math.sin(now / 60);
    band(c, 170, 'rgba(43, 35, 32, 0.82)');
    bigLabel(c, t(lang, 'speed'), { x: 0, y: -18, size: 72, width: 330, color: '#FFD84A', pop });
    bigLabel(c, '▶'.repeat(game.level), { x: 0, y: 48, size: 34, width: 330 });
  },
};
return { drawHud, drawTime, drawOrder, OVERLAYS };
})();
modules['fx'] = (() => {
const { HITSTOP_MS } = modules['game'];

const SHAKE_MS = 160;
const MAX_PARTICLES = 160;
const COLORS = ['#C8102E', '#D4A017', '#FFFFFF', '#F4A9B0'];

const rand = (min, max) => min + Math.random() * (max - min);

function createFx() {
  return { particles: [], hitAt: -9999, amp: 0 };
}

function add(fx, particle) {
  if (fx.particles.length < MAX_PARTICLES) fx.particles.push({ age: 0, spin: rand(-6, 6), ...particle });
}

const paper = () => ({
  kind: 'paper',
  life: 2200,
  size: rand(6, 11),
  color: COLORS[Math.floor(rand(0, COLORS.length))],
});

const MAKERS = {
  paper: () => ({ ...paper(), y: 20, vx: rand(-260, 260), vy: rand(-420, -160), life: rand(700, 1100), gravity: 620 }),
  star: () => ({ kind: 'star', y: -10, vx: rand(-300, 300), vy: rand(-300, 160), life: rand(400, 620), size: rand(7, 13), gravity: 120, color: '#F2C230' }),
  spark: () => ({ kind: 'star', life: rand(320, 460), size: rand(8, 13), vx: rand(-240, 240), vy: rand(-260, 60), gravity: 260, color: '#FFD84A' }),
  gold: () => ({ kind: 'paper', x: rand(-240, 240), y: rand(-460, -180), vx: rand(-20, 20), vy: rand(160, 320), life: rand(1500, 2200), size: rand(8, 14), gravity: 90, color: '#FFD84A' }),
  wool: () => ({ kind: 'dot', x: -100, y: 110, vx: rand(-90, 150), vy: rand(-230, -60), life: rand(500, 900), size: rand(6, 12), gravity: 240, color: '#FFFDF6' }),
};

function burst(fx, name, count, place = {}) {
  for (let i = 0; i < count; i += 1) add(fx, { x: rand(-30, 30), ...MAKERS[name](), ...place });
}

const sparkle = (fx, place) => burst(fx, 'spark', 6, place);

const goldRain = (fx) => burst(fx, 'gold', 70);

function celebrate(fx, now) {
  fx.hitAt = now;
  fx.amp = 4;
  burst(fx, 'paper', 40);
  burst(fx, 'star', 12);
}

function hurt(fx, now) {
  fx.hitAt = now;
  fx.amp = 8;
  burst(fx, 'wool', 12);
}

function drizzle(fx) {
  add(fx, { ...paper(), x: rand(-230, 230), y: -300, vx: rand(-20, 20), vy: rand(90, 160), gravity: 20 });
}

function move(particle, dt) {
  const s = dt / 1000;
  particle.age += dt;
  particle.vy += particle.gravity * s;
  particle.x += particle.vx * s;
  particle.y += particle.vy * s;
}

function stepFx(fx, dt, now) {
  if (now - fx.hitAt < HITSTOP_MS) return;
  fx.particles.forEach((particle) => move(particle, dt));
  fx.particles = fx.particles.filter((particle) => particle.age < particle.life);
}

function shakeAt(fx, now) {
  const age = now - fx.hitAt;
  if (age >= SHAKE_MS) return [0, 0];
  const fade = fx.amp * (1 - age / SHAKE_MS);
  return [Math.sin(age * 0.9) * fade, Math.cos(age * 0.7) * fade];
}
return { createFx, sparkle, goldRain, celebrate, hurt, drizzle, stepFx, shakeAt };
})();
modules['draw'] = (() => {
const { LIVES } = modules['game'];
const { GOLD, shape, ball, at, starPath, sheep, kagami } = modules['art'];
const { drawCover } = modules['cover'];
const { drawMicro } = modules['microart'];
const { demoOf } = modules['demo'];
const { OVERLAYS, drawHud, drawOrder, drawTime } = modules['hud'];
const { backdrop } = modules['scenery'];
const { shakeAt } = modules['fx'];

const LAYOUTS = {
  wide: {
    w: 910,
    h: 570,
    floor: 470,
    sun: [455, 250],
    sunR: 170,
    kadomatsu: [[75, 530, 1.15], [835, 530, 1.15]],
    scene: { x: 455, y: 302, s: 1.12 },
    finale: { x: 250, y: 400, s: 1.1 },
    menuSheep: { x: 122, y: 380, s: 1.2 },
    menuPile: { x: 278, y: 396, s: 1 },
    orderY: 84,
    intro: { y: -176, band: 66, order: [-185, 0, 44], hint: [185, 0] },
    time: [165, 518, 580],
  },
  tall: {
    w: 390,
    h: 690,
    floor: 540,
    sun: [195, 330],
    sunR: 135,
    kadomatsu: [[36, 612, 0.72], [354, 612, 0.72]],
    scene: { x: 195, y: 362, s: 1 },
    finale: { x: 195, y: 605, s: 0.62 },
    menuSheep: { x: 88, y: 240, s: 0.62 },
    menuPile: { x: 195, y: 243, s: 0.55 },
    orderY: 116,
    intro: { y: -204, band: 116, order: [0, -20, 54], hint: [0, 33] },
    time: [124, 632, 250],
  },
};

const pickLayout = (width, height) => (width > height ? LAYOUTS.wide : LAYOUTS.tall);

const toScene = ({ scene }, { x, y }) => ({ x: (x - scene.x) / scene.s, y: (y - scene.y) / scene.s });

const PARTICLES = {
  dot(c, p) {
    ball(c, [0, 0, p.size * (1 - p.age / p.life / 2)], p.color, 2);
  },
  star(c, p) {
    shape(c, p.color, () => starPath(c, p.size), 2);
  },
  paper(c, p) {
    shape(c, p.color, () => c.rect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66), 1);
  },
};

function drawParticles(c, particles) {
  particles.forEach((p) => {
    c.globalAlpha = Math.min(1, (1 - p.age / p.life) * 2);
    at(c, { x: p.x, y: p.y, r: (p.spin * p.age) / 1000 }, () => PARTICLES[p.kind](c, p));
  });
  c.globalAlpha = 1;
}

function inScene(c, place, [dx, dy], paint) {
  at(c, { x: place.x + dx, y: place.y + dy, s: place.s }, paint);
}

function onStage(view) {
  const { game } = view;
  if (game.phase !== 'intro') return { ...view, micro: game.micro };
  const micro = demoOf(game.micro, game.t);
  return { ...view, micro, age: micro.age };
}

function drawPlay(c, view) {
  const { layout, game, fx, now, still } = view;
  const shown = onStage(view);
  inScene(c, layout.scene, still ? [0, 0] : shakeAt(fx, now), () => {
    if (game.phase !== 'speed') drawMicro(c, shown.micro, shown);
    OVERLAYS[game.phase](c, shown);
    drawParticles(c, fx.particles);
  });
  drawHud(c, view);
  if (game.phase === 'speed') return;
  if (game.phase === 'act') drawOrder(c, view);
  drawTime(c, view);
}

function drawFinale(c, view) {
  const { layout, now, fx } = view;
  const bob = Math.abs(Math.sin(now / 260)) * -8;
  inScene(c, layout.finale, [0, 0], () => {
    sheep(c, { x: -142, y: 20, mood: 'joy', bob, lost: LIVES });
    sheep(c, { x: 142, y: 20, mood: 'joy', ribbon: GOLD, bob: -8 - bob });
    kagami(c);
    drawParticles(c, fx.particles);
  });
}

const SCREENS = {
  menu(c, view) {
    const { layout, now } = view;
    sheep(c, { ...layout.menuSheep, mood: 'joy', bob: Math.sin(now / 300) * 5 });
    drawCover(c, view);
  },
  play: drawPlay,
  paused: drawPlay,
  closing: drawFinale,
  result: drawFinale,
};

function cachedBackdrop(view) {
  const { layout, ratio, cache } = view;
  const key = `${layout.w}@${ratio}`;
  if (cache.key === key) return cache.canvas;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(layout.w * ratio);
  canvas.height = Math.round(layout.h * ratio);
  const c = canvas.getContext('2d');
  c.scale(ratio, ratio);
  c.lineJoin = 'round';
  backdrop(c, layout);
  cache.key = key;
  cache.canvas = canvas;
  return canvas;
}

function render(c, view) {
  const { layout, ratio } = view;
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.drawImage(cachedBackdrop(view), 0, 0, layout.w, layout.h);
  SCREENS[view.mode](c, view);
}
return { LAYOUTS, pickLayout, toScene, render };
})();
modules['audio'] = (() => {
const midi = (note) => 440 * 2 ** ((note - 69) / 12);
const STEP_S = [0.23, 0.2, 0.17];
const MELODY = [
  69, 0, 71, 72, 76, 0, 72, 71, 69, 0, 64, 0, 65, 64, 0, 0,
  72, 0, 76, 77, 76, 0, 72, 0, 71, 72, 71, 69, 64, 0, 0, 0,
  76, 0, 77, 76, 72, 0, 71, 0, 72, 71, 69, 0, 65, 0, 64, 0,
  69, 71, 72, 0, 77, 76, 72, 71, 69, 0, 76, 0, 69, 0, 0, 0,
];
const BASS = [45, 52, 45, 53, 48, 52, 47, 45];
const BELL = [
  [98, 0.5, 3], [196.5, 0.22, 2.4], [262, 0.13, 1.8], [397, 0.09, 1.2], [531, 0.05, 0.8],
];

const COMBO = [76, 79, 81, 84];

function makeNoise(ctx) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function envelope(a, at, peak, length) {
  const gain = a.ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  gain.connect(a.master);
  return gain;
}

function tone(a, { type = 'sine', from, to = from, at, length, peak, bend = length }) {
  const osc = a.ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, at + bend);
  osc.connect(envelope(a, at, peak, length));
  osc.start(at);
  osc.stop(at + length + 0.02);
}

function noise(a, { at, length, peak, type = 'lowpass', frequency }) {
  const source = a.ctx.createBufferSource();
  const filter = a.ctx.createBiquadFilter();
  source.buffer = a.noise;
  filter.type = type;
  filter.frequency.value = frequency;
  source.connect(filter);
  filter.connect(envelope(a, at, peak, length));
  source.start(at);
  source.stop(at + length + 0.02);
}

function koto(a, note, at, peak) {
  const from = midi(note);
  tone(a, { type: 'triangle', from: from * 1.012, to: from, bend: 0.04, at, length: 0.7, peak });
  tone(a, { from: from * 2, at, length: 0.28, peak: peak * 0.35 });
}

function taiko(a, at, peak) {
  tone(a, { from: 130, to: 52, at, length: 0.16, peak });
  noise(a, { at, length: 0.05, peak: peak * 0.6, frequency: 700 });
}

const SOUNDS = {
  win(a, at) {
    noise(a, { at, length: 0.09, peak: 0.5, frequency: 1100 });
    tone(a, { from: 150, to: 55, at, length: 0.14, peak: 0.7 });
    [81, 84, 88].forEach((note, i) => koto(a, note, at + i * 0.045, 0.14));
  },
  lose(a, at) {
    tone(a, { type: 'triangle', from: 520, to: 300, at, length: 0.2, peak: 0.25 });
    [0.1, 0.2, 0.3, 0.4].forEach((delay, i) => {
      tone(a, { type: 'triangle', from: 400 - i * 35, to: 270 - i * 25, at: at + delay, length: 0.09, peak: 0.28 });
    });
  },
  combo(a, at, count) {
    noise(a, { at, length: 0.04, peak: 0.25, frequency: 1600 });
    koto(a, COMBO[Math.min(count, COMBO.length) - 1], at, 0.22);
  },
  slip(a, at) {
    tone(a, { type: 'triangle', from: 360, to: 180, at, length: 0.18, peak: 0.28 });
  },
  round(a, at) {
    tone(a, { from: 980, to: 820, at, length: 0.06, peak: 0.12 });
    tone(a, { from: 1300, to: 1100, at: at + 0.1, length: 0.08, peak: 0.12 });
  },
  speed(a, at) {
    let when = 0;
    for (let i = 0; i < 12; i += 1) {
      taiko(a, at + when, 0.3 + i * 0.03);
      when += 0.13 - i * 0.007;
    }
  },
  bell(a, at) {
    BELL.forEach(([from, peak, length]) => tone(a, { from, at, length, peak }));
    noise(a, { at, length: 0.07, peak: 0.25, frequency: 500 });
  },
};

function playStep(a, step, at) {
  const note = MELODY[step % MELODY.length];
  if (note) koto(a, note, at, 0.13);
  if (step % 8 === 0) koto(a, BASS[(step / 8) % BASS.length], at, 0.16);
}

function schedule(a) {
  while (a.nextAt < a.ctx.currentTime + 0.3) {
    playStep(a, a.step, a.nextAt);
    a.step += 1;
    a.nextAt += STEP_S[a.level - 1];
  }
}

function playSilence(ctx) {
  try {
    const source = ctx.createBufferSource();
    source.buffer = ctx.createBuffer(1, 1, 22050);
    source.connect(ctx.destination);
    source.start(0);
  } catch {}
}

function openContext(a) {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  try {
    if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback';
  } catch {}
  a.ctx = new Context();
  a.master = a.ctx.createGain();
  a.master.gain.value = a.muted ? 0 : 0.8;
  a.master.connect(a.ctx.destination);
  a.noise = makeNoise(a.ctx);
}

function createAudio(muted) {
  const a = { ctx: null, muted, timer: 0, step: 0, nextAt: 0, level: 1 };

  function stopMusic() {
    clearInterval(a.timer);
    a.timer = 0;
  }

  return {
    unlock() {
      if (!a.ctx) openContext(a);
      if (!a.ctx || a.ctx.state === 'running') return;
      a.ctx.resume().catch(() => {});
      if (/iPad|iPhone|iPod/.test(navigator.userAgent)) playSilence(a.ctx);
    },
    suspend() {
      a.ctx?.suspend().catch(() => {});
    },
    setMuted(value) {
      a.muted = value;
      if (a.ctx) a.master.gain.value = value ? 0 : 0.8;
    },
    play(name, value) {
      if (a.ctx?.state === 'running') SOUNDS[name](a, a.ctx.currentTime, value);
    },
    setLevel(level) {
      a.level = level;
    },
    startMusic() {
      stopMusic();
      a.level = 1;
      if (!a.ctx) return;
      a.step = 0;
      a.nextAt = a.ctx.currentTime + 0.05;
      a.timer = setInterval(() => schedule(a), 100);
    },
    stopMusic,
  };
}
return { createAudio };
})();
modules['env'] = (() => {
// © Gery Gerena — https://ggerena.cl
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

const isDev = () => {
  try { return location.protocol === 'file:' || LOCAL_HOSTS.has(location.hostname); } catch (_) { return false; }
};
return { isDev };
})();
modules['telemetry'] = (() => {
// © Gery Gerena — https://ggerena.cl
// Lightweight cookieless beacon telemetry for ggerena.cl games.
// No envía nada en dev (localhost o file:).
const { isDev } = modules['env'];

const ENDPOINT = 'https://ggerena-game-telemetry.gery-gerena-ae6.workers.dev/e';

const SID = (typeof crypto !== 'undefined' && crypto.randomUUID)
  ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
  : Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-4);

const isMobile = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const isPwa = () => (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const curLang = () => (document.documentElement.lang || 'es').slice(0, 2).toLowerCase();

const siteOf = (host) => {
  const parts = host.split('.');
  const keep = /^[a-z]{2}$/.test(parts[parts.length - 1]) && /^(co|com|org|net|gob|gov|edu|ac)$/.test(parts[parts.length - 2]) ? 3 : 2;
  return parts.slice(-keep).join('.');
};
const getRef = () => {
  try { return document.referrer ? (siteOf(new URL(document.referrer).hostname).slice(0, 48) || 'direct') : 'direct'; }
  catch (_) { return 'direct'; }
};
const getHost = () => {
  try { return (location.hostname || '').slice(0, 48) || 'local'; }
  catch (_) { return 'local'; }
};
const SOURCES = new Set(['wa', 'ig', 'x', 'li', 'fb', 'tt', 'yt', 'th', 'bsky', 'mail', 'qr', 'gh', 'dc', 'tg']);
const getParam = (a, b) => {
  try { const p = new URLSearchParams(location.search); const v = (p.get(a) || p.get(b) || '').trim(); return /^(?=.*[a-z])(?!.*\d{6})[\w-]{1,24}$/i.test(v) ? v : ''; }
  catch (_) { return ''; }
};
const getReturning = (game) => {
  try {
    const k = 'ggSeen_' + game;
    const seen = localStorage.getItem(k) ? 1 : 0;
    localStorage.setItem(k, '1');
    return seen;
  } catch (_) { return 0; }
};

const ERROR_LIMIT = 3;

const beacon = (body) => {
  try { return navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'text/plain' })); } catch (_) { return false; }
};

function scrub(text) {
  return String(text)
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/https?:\/\/\S+/gi, '[url]')
    .replace(/[^\s@]+@[^\s@]+/g, '[email]')
    .replace(/\d{6,}/g, '[n]')
    .slice(0, 120);
}

const OWN = location.origin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function stackPlace(err) {
  const m = String(err.stack || '').replace(/#\S*/g, '').match(new RegExp(OWN + '/[^\\s?#:]*?([\\w.-]+\\.(?:m?js|html))(?:\\?[^\\s#:]*)?:(\\d+):\\d+'));
  return m ? { f: m[1], l: Number(m[2]) } : { f: '', l: 0 };
}

function errorMeta(e) {
  const err = e.reason || e.error || {};
  const place = String(e.filename).startsWith(location.origin + '/') ? { f: e.filename.split(/[?#]/)[0].split('/').pop(), l: e.lineno || 0 } : stackPlace(err);
  if (!/^[\w.-]+\.(m?js|html)$/.test(place.f)) place.f = '';
  return { m: scrub(e.message || err.message || err), f: place.f.slice(0, 40), l: place.l };
}

function safeContext(fn) {
  try { return (fn && fn()) || {}; } catch (_) { return {}; }
}

function watchErrors(send) {
  let count = 0;
  const onError = (e) => {
    if (count >= ERROR_LIMIT) return;
    count += 1;
    try { send('js_error', { meta: errorMeta(e) }); } catch (_) {}
  };
  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onError);
}

function watchLeaves(send, context) {
  let active = 0;
  let since = performance.now();
  let visible = document.visibilityState !== 'hidden';
  let leaves = 0;
  const leave = () => {
    if (!visible) return;
    visible = false;
    active += performance.now() - since;
    leaves += 1;
    send('session_end', { duration_s: Math.round(active / 1000), meta: { n: leaves, ...safeContext(context) } });
  };
  const back = () => { visible = true; since = performance.now(); };
  document.addEventListener('visibilitychange', () => (document.visibilityState === 'hidden' ? leave() : back()));
  window.addEventListener('pagehide', leave);
}

function createTracker(game, opts = {}) {
  let startedAt = 0;
  function send(event, data = {}) {
    if (isDev()) return;
    try {
      const payload = JSON.stringify({
        game,
        event,
        sid: SID,
        device: isMobile() ? 'mobile' : 'desktop',
        lang: curLang(),
        pwa: isPwa(),
        ...data,
      });
      if (!beacon(payload)) fetch(ENDPOINT, { method: 'POST', body: payload, keepalive: true }).catch(() => {});
    } catch (_) {}
  }
  const pageMeta = { ref: getRef(), host: getHost(), ret: getReturning(game) };
  if (opts.version) pageMeta.v = opts.version;
  const utm = getParam('utm_source', 'r').toLowerCase();
  if (utm) pageMeta.utm = SOURCES.has(utm) ? utm : 'other';
  const camp = getParam('utm_campaign', 'c');
  if (camp) pageMeta.camp = camp;
  send('page_view', { meta: pageMeta });
  watchErrors(send);
  watchLeaves(send, opts.context);
  return {
    start(data = {}) {
      startedAt = performance.now();
      send('game_start', data);
    },
    elapsed() {
      return startedAt ? Math.max(0, Math.round((performance.now() - startedAt) / 1000)) : 0;
    },
    track: send,
  };
}
return { createTracker };
})();
modules['feedback-i18n'] = (() => {
// © Gery Gerena — https://ggerena.cl
const COPY = {
  es: {
    btn: 'Opina',
    title: 'Enviar feedback',
    placeholder: '¿Encontraste un bug o tienes una idea para mejorar el juego?',
    privacy: 'Envío anónimo para mejorar el juego. No incluyas datos personales (nombre, correo o teléfono). Se adjuntan datos técnicos genéricos (navegador, sistema y tamaño de pantalla).',
    send: 'Enviar',
    sending: 'Enviando…',
    cancel: 'Cerrar',
    ok: '¡Gracias! Tu comentario se envió.',
    tooShort: 'Escribe al menos 3 caracteres.',
    wait: 'Espera unos segundos antes de enviar otro.',
    err: 'No se pudo enviar. Intenta de nuevo.',
    shot: 'Adjuntar pantallazo',
  },
  en: {
    btn: 'Feedback',
    title: 'Send feedback',
    placeholder: 'Found a bug or have an idea to improve the game?',
    privacy: 'Anonymous feedback to improve the game. Please do not include personal data (name, email, phone). Generic technical info (browser, OS, screen size) is attached.',
    send: 'Send',
    sending: 'Sending…',
    cancel: 'Close',
    ok: 'Thanks! Your feedback was sent.',
    tooShort: 'Please write at least 3 characters.',
    wait: 'Please wait a few seconds before sending again.',
    err: 'Could not send. Please try again.',
    shot: 'Attach screenshot',
  },
  pt: {
    btn: 'Opinião',
    title: 'Enviar opinião',
    placeholder: 'Encontrou um bug ou tem uma ideia para melhorar o jogo?',
    privacy: 'Envio anônimo para melhorar o jogo. Não inclua dados pessoais (nome, e-mail ou telefone). São anexados dados técnicos genéricos (navegador, sistema e tamanho da tela).',
    send: 'Enviar',
    sending: 'Enviando…',
    cancel: 'Fechar',
    ok: 'Obrigado! Seu comentário foi enviado.',
    tooShort: 'Escreva pelo menos 3 caracteres.',
    wait: 'Aguarde alguns segundos antes de enviar outro.',
    err: 'Não foi possível enviar. Tente novamente.',
    shot: 'Anexar captura',
  },
  ja: {
    btn: 'かんそう',
    title: 'かんそうを おくる',
    placeholder: 'へんな ところや、いい アイデアを おしえて ください',
    privacy: 'なまえは わかりません。ゲームを よく するために つかいます。なまえ、メール、でんわばんごうは 書かないで ください。ブラウザ、OS、画面の 大きさも いっしょに おくります。',
    send: 'おくる',
    sending: 'おくっています…',
    cancel: 'とじる',
    ok: 'ありがとうございます！おくりました。',
    tooShort: '3文字 いじょう 書いて ください。',
    wait: '少し まって から、もう一度 おくって ください。',
    err: 'おくれませんでした。もう一度 おねがいします。',
    shot: '画面の しゃしんも おくる',
  },
  zh: {
    btn: '反馈',
    title: '发送反馈',
    placeholder: '发现了问题或有改进建议？欢迎告诉我们',
    privacy: '匿名提交，仅用于改进游戏。请勿包含个人信息（姓名、邮箱或电话）。系统会自动附带浏览器、系统和屏幕尺寸信息。',
    send: '发送',
    sending: '发送中…',
    cancel: '关闭',
    ok: '感谢！你的反馈已发送。',
    tooShort: '请至少输入3个字符。',
    wait: '请稍等几秒再发送。',
    err: '发送失败，请重试。',
    shot: '附加截图',
  },
  ko: {
    btn: '의견',
    title: '의견 보내기',
    placeholder: '버그를 발견했거나 게임을 개선할 아이디어가 있나요?',
    privacy: '게임 개선을 위한 익명 전송입니다. 개인정보(이름, 이메일, 전화번호)는 입력하지 마세요. 일반적인 기술 정보(브라우저, 운영체제, 화면 크기)가 함께 전송됩니다.',
    send: '보내기',
    sending: '보내는 중…',
    cancel: '닫기',
    ok: '감사합니다! 의견이 전송되었어요.',
    tooShort: '3자 이상 입력해 주세요.',
    wait: '잠시 후 다시 보내 주세요.',
    err: '전송하지 못했어요. 다시 시도해 주세요.',
    shot: '스크린샷 첨부',
  },
  nl: {
    btn: 'Feedback',
    title: 'Feedback sturen',
    placeholder: 'Een bug gevonden of een idee om het spel te verbeteren?',
    privacy: 'Anonieme feedback om het spel te verbeteren. Vul geen persoonsgegevens in (naam, e-mail, telefoon). Algemene technische info (browser, besturingssysteem, schermgrootte) wordt meegestuurd.',
    send: 'Versturen',
    sending: 'Versturen…',
    cancel: 'Sluiten',
    ok: 'Bedankt! Je feedback is verstuurd.',
    tooShort: 'Schrijf minstens 3 tekens.',
    wait: 'Wacht een paar seconden voordat je opnieuw verstuurt.',
    err: 'Versturen mislukt. Probeer het opnieuw.',
    shot: 'Screenshot bijvoegen',
  },
  it: {
    btn: 'Opinione',
    title: 'Invia un’opinione',
    placeholder: 'Hai trovato un bug o hai un’idea per migliorare il gioco?',
    privacy: 'Invio anonimo per migliorare il gioco. Non inserire dati personali (nome, e-mail o telefono). Vengono allegati dati tecnici generici (browser, sistema e dimensioni dello schermo).',
    send: 'Invia',
    sending: 'Invio in corso…',
    cancel: 'Chiudi',
    ok: 'Grazie! Il tuo commento è stato inviato.',
    tooShort: 'Scrivi almeno 3 caratteri.',
    wait: 'Attendi qualche secondo prima di inviarne un altro.',
    err: 'Invio non riuscito. Riprova.',
    shot: 'Allega screenshot',
  },
  fr: {
    btn: 'Avis',
    title: 'Envoyer un avis',
    placeholder: 'Vous avez trouvé un bug ou avez une idée pour améliorer le jeu ?',
    privacy: 'Envoi anonyme pour améliorer le jeu. N’indiquez aucune donnée personnelle (nom, e-mail ou téléphone). Des informations techniques génériques (navigateur, système et taille d’écran) sont jointes.',
    send: 'Envoyer',
    sending: 'Envoi…',
    cancel: 'Fermer',
    ok: 'Merci ! Votre avis a été envoyé.',
    tooShort: 'Écrivez au moins 3 caractères.',
    wait: 'Patientez quelques secondes avant d’en envoyer un autre.',
    err: 'Échec de l’envoi. Réessayez.',
    shot: 'Joindre une capture d’écran',
  },
  de: {
    btn: 'Feedback',
    title: 'Feedback senden',
    placeholder: 'Hast du einen Fehler gefunden oder eine Idee, um das Spiel zu verbessern?',
    privacy: 'Anonymes Feedback zur Verbesserung des Spiels. Bitte keine persönlichen Daten angeben (Name, E-Mail, Telefon). Allgemeine technische Angaben (Browser, Betriebssystem, Bildschirmgröße) werden mitgesendet.',
    send: 'Senden',
    sending: 'Wird gesendet…',
    cancel: 'Schließen',
    ok: 'Danke! Dein Feedback wurde gesendet.',
    tooShort: 'Bitte schreibe mindestens 3 Zeichen.',
    wait: 'Bitte warte ein paar Sekunden, bevor du erneut sendest.',
    err: 'Senden fehlgeschlagen. Bitte versuche es erneut.',
    shot: 'Screenshot anhängen',
  },
};

const getLang = () => {
  const l = (document.documentElement.lang || 'es').slice(0, 2).toLowerCase();
  return COPY[l] ? l : 'es';
};
return { COPY, getLang };
})();
modules['feedback-style'] = (() => {
// © Gery Gerena — https://ggerena.cl
const FB_CSS = `
    #gg-fb-dock{position:fixed;z-index:9990;display:flex;align-items:center;gap:8px;pointer-events:none}
    #gg-fb-dock.bl{left:var(--fb-left,calc(env(safe-area-inset-left,0px) + 8px));bottom:var(--fb-bottom,calc(env(safe-area-inset-bottom,0px) + 8px))}
    #gg-fb-dock.br{flex-direction:row-reverse;right:var(--fb-right,calc(env(safe-area-inset-right,0px) + 8px));bottom:var(--fb-bottom,calc(env(safe-area-inset-bottom,0px) + 8px))}
    #gg-fb-dock.tl{left:var(--fb-left,calc(env(safe-area-inset-left,0px) + 8px));top:var(--fb-top,calc(env(safe-area-inset-top,0px) + 8px))}
    #gg-fb-version{color:var(--fb-ver-color,#f4f4f6);font:600 12px/1.1 var(--fb-font,system-ui,-apple-system,sans-serif);text-shadow:0 1px 3px rgba(0,0,0,.8);user-select:none;-webkit-user-select:none}
    #gg-fb-version.dev{pointer-events:auto;padding:12px 4px;touch-action:manipulation}
    #gg-fb-btn{pointer-events:auto;box-sizing:border-box;flex:none;width:48px;height:48px;min-width:48px;margin:0;padding:0;display:grid;place-items:center;border:var(--fb-border,1px solid rgba(255,255,255,.28));border-radius:var(--fb-radius,999px);background:var(--fb-bg,rgba(20,22,28,.76));color:var(--fb-fg,#f4f4f6);font:600 22px/1 var(--fb-font,system-ui,-apple-system,sans-serif);box-shadow:var(--fb-shadow,0 2px 8px rgba(0,0,0,.28));cursor:pointer;touch-action:manipulation}
    #gg-fb-btn:focus-visible{outline:2px solid #f7c948;outline-offset:2px}
    #gg-fb-backdrop{position:fixed;inset:0;height:100dvh;box-sizing:border-box;z-index:9999;display:none;align-items:flex-start;justify-content:center;padding:calc(env(safe-area-inset-top,0px) + 16px) 16px calc(env(safe-area-inset-bottom,0px) + 16px);overflow-y:auto;background:rgba(10,12,18,.68);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}
    @media (min-height:700px) and (pointer:fine){#gg-fb-backdrop{align-items:center}}
    #gg-fb-backdrop.open{display:flex}
    #gg-fb-box{box-sizing:border-box;width:min(100%,400px);background:#1b1f2a;color:#f3f5f8;border:1px solid rgba(255,255,255,.16);border-radius:14px;padding:14px 16px;font:400 14px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:0 16px 40px rgba(0,0,0,.45);text-align:left;text-shadow:none}
    #gg-fb-box *{box-sizing:border-box}
    #gg-fb-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
    #gg-fb-title{margin:0;font:700 17px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif;color:#fff;text-shadow:none}
    #gg-fb-ver{font:600 12px/1.2 system-ui,-apple-system,sans-serif;color:#b8c0d4;background:rgba(255,255,255,.08);padding:3px 8px;border-radius:999px;white-space:nowrap}
    #gg-fb-text{display:block;width:100%;min-height:96px;max-height:200px;margin:0;padding:10px 12px;background:#11141c;color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:10px;font:400 16px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;resize:vertical}
    #gg-fb-text::placeholder{color:rgba(255,255,255,.45);opacity:1}
    #gg-fb-text:focus{outline:2px solid #f7c948;outline-offset:1px;border-color:transparent}
    #gg-fb-meta{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:6px 0;font:500 12.5px/1.2 system-ui,-apple-system,sans-serif;color:#a8b2c8}
    #gg-fb-home{color:#a8b2c8;text-decoration:none;padding:4px 0}#gg-fb-home:hover,#gg-fb-home:focus-visible{color:#f7c948;text-decoration:underline}
    #gg-fb-priv{margin:0 0 8px;font:400 12.5px/1.4 system-ui,-apple-system,sans-serif;color:#aeb7cc}
    #gg-fb-status{min-height:18px;margin:0 0 8px;font:600 14px/1.35 system-ui,-apple-system,sans-serif}
    #gg-fb-status.ok{color:#6ee7b7}
    #gg-fb-status.err{color:#fca5a5}
    #gg-fb-actions{display:flex;justify-content:flex-end;gap:8px}
    #gg-fb-actions button{min-height:48px;padding:10px 18px;border-radius:10px;border:1px solid rgba(255,255,255,.18);font:600 16px/1.1 system-ui,-apple-system,"Segoe UI",sans-serif;cursor:pointer;box-shadow:none;text-shadow:none;touch-action:manipulation}
    #gg-fb-cancel{background:transparent;color:#d6dce8}
    #gg-fb-send{background:#f7c948;color:#141720;border-color:transparent}
    #gg-fb-send:disabled{opacity:.55;cursor:not-allowed}
    #gg-fb-cancel:focus-visible,#gg-fb-send:focus-visible{outline:2px solid #f7c948;outline-offset:2px}
    #gg-fb-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none}
    #gg-fb-dev{position:fixed;z-index:9991;top:calc(env(safe-area-inset-top,0px) + 8px);right:calc(env(safe-area-inset-right,0px) + 8px);width:34px;height:34px;padding:0;border:1px solid rgba(255,255,255,.3);border-radius:999px;background:rgba(20,22,28,.8);color:#fff;font:600 15px/1 system-ui,sans-serif;cursor:pointer;opacity:.8;box-shadow:0 2px 8px rgba(0,0,0,.3);touch-action:manipulation}
    #gg-fb-dev:hover{opacity:1}
    #gg-fb-shot-wrap{margin:6px 0 8px}
    #gg-fb-shot-img{display:block;max-width:100%;max-height:130px;border-radius:8px;border:1px solid rgba(255,255,255,.18);margin-bottom:4px;background:#000}
    #gg-fb-shot-lbl{display:inline-flex;align-items:center;gap:8px;min-height:40px;font:500 13px/1.2 system-ui,-apple-system,sans-serif;color:#d6dce8;cursor:pointer}
    #gg-fb-shot-chk{width:18px;height:18px;margin:0;accent-color:#f7c948}
`;

return { FB_CSS };
})();
modules['feedback-dom'] = (() => {
// © Gery Gerena — https://ggerena.cl
const { FB_CSS } = modules['feedback-style'];

const POS_CLASS = { 'bottom-left': 'bl', 'bottom-right': 'br', 'top-left': 'tl' };

function createFeedbackDom({ pos, version, dev, home }) {
  const style = document.createElement('style');
  style.textContent = FB_CSS;
  document.head.appendChild(style);

  const dock = document.createElement('div');
  dock.id = 'gg-fb-dock';
  dock.className = POS_CLASS[pos] || 'bl';
  dock.innerHTML = '<span id="gg-fb-version"></span><button id="gg-fb-btn" type="button"><span aria-hidden="true">💬</span></button>';
  const verTag = dock.querySelector('#gg-fb-version');
  verTag.textContent = `v${version}`;
  verTag.classList.toggle('dev', dev);
  const btn = dock.querySelector('#gg-fb-btn');

  const devBtn = document.createElement('button');
  devBtn.id = 'gg-fb-dev';
  devBtn.type = 'button';
  devBtn.title = 'Dev screenshot feedback';
  devBtn.setAttribute('aria-label', 'Dev screenshot feedback');
  devBtn.textContent = '🐛';
  devBtn.hidden = true;

  const backdrop = document.createElement('div');
  backdrop.id = 'gg-fb-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-labelledby', 'gg-fb-title');
  backdrop.innerHTML = `
    <div id="gg-fb-box">
      <div id="gg-fb-head">
        <h2 id="gg-fb-title"></h2>
        <span id="gg-fb-ver"></span>
      </div>
      <textarea id="gg-fb-text" maxlength="500" rows="4"></textarea>
      <div id="gg-fb-meta">${home ? '<a id="gg-fb-home" href="https://ggerena.cl" target="_blank" rel="noopener noreferrer">ggerena.cl</a>' : '<span></span>'}<span id="gg-fb-count">0/500</span></div>
      <div id="gg-fb-shot-wrap" hidden>
        <img id="gg-fb-shot-img" alt="">
        <label id="gg-fb-shot-lbl"><input id="gg-fb-shot-chk" type="checkbox" checked><span id="gg-fb-shot-txt"></span></label>
      </div>
      <input id="gg-fb-hp" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">
      <p id="gg-fb-priv"></p>
      <p id="gg-fb-status" role="status" aria-live="polite"></p>
      <div id="gg-fb-actions">
        <button id="gg-fb-cancel" type="button"></button>
        <button id="gg-fb-send" type="button"></button>
      </div>
    </div>
  `;

  backdrop.querySelector('#gg-fb-ver').textContent = `v${version}`;

  document.body.appendChild(dock);
  document.body.appendChild(devBtn);
  document.body.appendChild(backdrop);
  return { dock, verTag, btn, devBtn, backdrop };
}

return { createFeedbackDom };
})();
modules['feedback-data'] = (() => {
// © Gery Gerena — https://ggerena.cl
const { getLang } = modules['feedback-i18n'];

function detectOS() {
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'iOS';
  if (/Android/i.test(ua)) return 'Android';
  if (/CrOS/i.test(ua)) return 'ChromeOS';
  if (/Windows/i.test(ua)) return 'Windows';
  if (/Mac OS X|Macintosh/i.test(ua)) return 'macOS';
  if (/Linux/i.test(ua)) return 'Linux';
  return 'Other';
}

const BROWSERS = [
  [/Edg\//i, 'Edge'],
  [/OPR\/|Opera/i, 'Opera'],
  [/SamsungBrowser/i, 'Samsung'],
  [/Firefox\/|FxiOS/i, 'Firefox'],
  [/Chrome\/|CriOS/i, 'Chrome'],
  [/Safari\//i, 'Safari'],
];

function detectBrowser() {
  if (navigator.brave) return 'Brave';
  const ua = navigator.userAgent || '';
  const match = BROWSERS.find(([pattern]) => pattern.test(ua));
  return match ? match[1] : 'Other';
}

function mediaMatches(query) {
  return typeof matchMedia === 'function' && matchMedia(query).matches;
}

function deviceInfo() {
  return {
    device: mediaMatches('(pointer: coarse)') ? 'mobile' : 'desktop',
    os: detectOS(),
    browser: detectBrowser(),
    viewport: roundedViewport(),
    lang: getLang(),
    pwa: mediaMatches('(display-mode: standalone)') || navigator.standalone === true,
  };
}

function roundedDpr() {
  return Math.round((window.devicePixelRatio || 1) * 10) / 10;
}

function readContext(getContext) {
  if (typeof getContext !== 'function') return {};
  try { return getContext() || {}; } catch (_) { return {}; }
}

function roundedViewport() {
  const w = Math.max(10, Math.round(window.innerWidth / 10) * 10);
  const h = Math.max(10, Math.round(window.innerHeight / 10) * 10);
  return `${w}x${h}`;
}

function findMainCanvas() {
  let best = null;
  let bestArea = 0;
  for (const c of document.querySelectorAll('canvas')) {
    const area = (c.width || 0) * (c.height || 0);
    if (area > bestArea) { best = c; bestArea = area; }
  }
  return best;
}

function encodeCanvas(src) {
  const maxW = 480;
  const scale = src.width > maxW ? maxW / src.width : 1;
  const tmp = document.createElement('canvas');
  tmp.width = Math.max(1, Math.round(src.width * scale));
  tmp.height = Math.max(1, Math.round(src.height * scale));
  const ctx = tmp.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(src, 0, 0, tmp.width, tmp.height);
  for (const q of [0.72, 0.55]) {
    let data = tmp.toDataURL('image/webp', q);
    if (!data.startsWith('data:image/webp')) data = tmp.toDataURL('image/jpeg', q);
    if (data.length <= 92160) return data;
  }
  return '';
}

function captureCanvasShot(captureCanvas) {
  try {
    if (typeof captureCanvas === 'function') {
      const custom = captureCanvas();
      if (typeof custom === 'string' && custom.startsWith('data:image/')) return custom;
      if (custom && custom.width && custom.height) return encodeCanvas(custom);
    }
    const c = findMainCanvas();
    return c ? encodeCanvas(c) : '';
  } catch (_) {
    return '';
  }
}

function buildFeedbackPayload({ game, version, message, hp, getContext, dev, shot }) {
  const context = { dpr: roundedDpr(), ...readContext(getContext) };
  if (dev) {
    context.dev = true;
    context.screen = `${screen.width}x${screen.height}`;
    context.url = location.pathname;
  }
  const payload = { game, message, hp, ...deviceInfo(), app_version: version, context };
  if (shot) payload.screenshot = shot;
  return payload;
}
return { captureCanvasShot, buildFeedbackPayload };
})();
modules['feedback'] = (() => {
// © Gery Gerena — https://ggerena.cl
// Cáscara canónica: botón 💬, versión y modal de feedback anónimo.
const { isDev } = modules['env'];
const { COPY, getLang } = modules['feedback-i18n'];
const { createFeedbackDom } = modules['feedback-dom'];
const { buildFeedbackPayload, captureCanvasShot } = modules['feedback-data'];


const FEEDBACK_ENDPOINT = 'https://ggerena-game-telemetry.gery-gerena-ae6.workers.dev/feedback';
const COOLDOWN_MS = 15000;
const CLOSE_AFTER_MS = 2000;
const STOP_EVENTS = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click'];

function safeCall(fn, arg) {
  try { fn?.(arg); } catch (_) {}
}

function draftProblem(message, lastSentAt) {
  if (message.length < 3) return 'tooShort';
  return Date.now() - lastSentAt < COOLDOWN_MS ? 'wait' : '';
}

async function postFeedback(payload) {
  const res = await fetch(FEEDBACK_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

function pageLock(backdrop) {
  let inerted = [];
  return {
    lock() {
      inerted = [...document.body.children].filter((el) => el !== backdrop && !el.inert);
      inerted.forEach((el) => { el.inert = true; });
    },
    unlock() {
      inerted.forEach((el) => { el.inert = false; });
      inerted = [];
    },
  };
}

function onSevenTaps(el, unlock) {
  let taps = 0;
  let timer = 0;
  el.addEventListener('click', () => {
    taps += 1;
    clearTimeout(timer);
    timer = setTimeout(() => { taps = 0; }, 4000);
    if (taps >= 7) {
      taps = 0;
      unlock();
    }
  });
}

function modalParts(backdrop) {
  const q = (id) => backdrop.querySelector(`#gg-fb-${id}`);
  return {
    title: q('title'), text: q('text'), count: q('count'), priv: q('priv'), status: q('status'),
    hp: q('hp'), cancel: q('cancel'), send: q('send'),
    shotWrap: q('shot-wrap'), shotImg: q('shot-img'), shotChk: q('shot-chk'), shotTxt: q('shot-txt'),
  };
}

function setStatus(ui, text, kind = '') {
  ui.status.textContent = text;
  ui.status.className = kind;
}

function paintCopy(ui, btn, version, sending) {
  const t = COPY[getLang()];
  btn.setAttribute('aria-label', `${t.btn} (v${version})`);
  btn.title = t.btn;
  ui.title.textContent = t.title;
  ui.text.placeholder = t.placeholder;
  ui.text.setAttribute('aria-label', t.title);
  ui.priv.textContent = t.privacy;
  ui.shotTxt.textContent = t.shot;
  ui.cancel.textContent = t.cancel;
  ui.send.textContent = sending ? t.sending : t.send;
}

function createModal(dom, opts) {
  const { btn, backdrop } = dom;
  const ui = modalParts(backdrop);
  const page = pageLock(backdrop);
  let lastSentAt = 0;
  let sending = false;
  let opener = null;
  let shot = '';
  let closeTimer = 0;

  const isOpen = () => backdrop.classList.contains('open');
  const sync = () => paintCopy(ui, btn, opts.version, sending);

  function open(via = 'button') {
    if (isOpen()) return;
    clearTimeout(closeTimer);
    opener = document.activeElement;
    shot = captureCanvasShot(opts.captureCanvas);
    ui.shotWrap.hidden = !shot;
    ui.shotChk.checked = via === 'dev';
    if (shot) ui.shotImg.src = shot;
    ui.send.disabled = sending;
    safeCall(opts.onOpen, via);
    sync();
    setStatus(ui, '');
    backdrop.classList.add('open');
    page.lock();
    ui.text.focus();
  }

  function close() {
    if (!isOpen()) return;
    clearTimeout(closeTimer);
    backdrop.classList.remove('open');
    page.unlock();
    safeCall(opts.onClose);
    (opener?.isConnected ? opener : btn).focus();
  }

  async function send() {
    if (sending) return;
    const message = ui.text.value.trim();
    const problem = draftProblem(message, lastSentAt);
    if (problem) {
      setStatus(ui, COPY[getLang()][problem], 'err');
      return;
    }
    sending = true;
    let sent = false;
    ui.send.disabled = true;
    setStatus(ui, '');
    sync();
    try {
      await postFeedback(buildFeedbackPayload({
        ...opts, message, hp: ui.hp.value, dev: isDev(), shot: ui.shotChk.checked ? shot : '',
      }));
      sent = true;
      lastSentAt = Date.now();
      ui.text.value = '';
      ui.count.textContent = '0/500';
      setStatus(ui, COPY[getLang()].ok, 'ok');
      if (isOpen()) closeTimer = setTimeout(close, CLOSE_AFTER_MS);
    } catch {
      setStatus(ui, COPY[getLang()].err, 'err');
    } finally {
      sending = false;
      ui.send.disabled = sent;
      sync();
    }
  }

  ui.cancel.addEventListener('click', close);
  ui.send.addEventListener('click', send);
  ui.text.addEventListener('input', () => { ui.count.textContent = `${ui.text.value.length}/500`; });
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
  window.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    e.stopImmediatePropagation();
    if (e.key === 'Escape') close();
  }, true);

  return { open, close, sync, isOpen };
}

function mountFeedback({ game, version, pos = 'bottom-left', home = true, getContext, onOpen, onClose, onVersionSecret, captureCanvas } = {}) {
  if (document.getElementById('gg-fb-dock')) return undefined;
  const dev = isDev();
  const dom = createFeedbackDom({ pos, version, dev, home });
  const modal = createModal(dom, { game, version, getContext, onOpen, onClose, captureCanvas });

  dom.btn.addEventListener('click', () => modal.open('button'));
  dom.devBtn.addEventListener('click', () => modal.open('dev'));
  if (dev) {
    onSevenTaps(dom.verTag, () => {
      dom.devBtn.hidden = false;
      safeCall(onVersionSecret);
    });
  }
  for (const el of [dom.dock, dom.devBtn, dom.backdrop]) {
    for (const type of STOP_EVENTS) el.addEventListener(type, (e) => e.stopPropagation());
  }

  modal.sync();
  return modal;
}
return { mountFeedback, isDev };
})();
modules['input'] = (() => {
const { toScene } = modules['draw'];

const ARROWS = { ArrowLeft: -1, ArrowRight: 1 };
const TAPS = new Set(['Space', 'ArrowUp']);

function mountInput({ canvas, getLayout, isPlaying, act, steer, pause }) {
  const held = new Set();

  function pointOf(event) {
    const box = canvas.getBoundingClientRect();
    const layout = getLayout();
    const scale = layout.w / box.width;
    return toScene(layout, { x: (event.clientX - box.left) * scale, y: (event.clientY - box.top) * scale });
  }

  function onArrow(code, down) {
    if (down) held.add(code);
    else held.delete(code);
    steer([...held].reduce((sum, key) => sum + ARROWS[key], 0));
  }

  function onKey(event) {
    if (!isPlaying()) return;
    const { code, type, repeat } = event;
    const down = type === 'keydown';
    if (code === 'Escape' && down) pause();
    if (code === 'ArrowDown') event.preventDefault();
    if (!TAPS.has(code) && !ARROWS[code]) return;
    event.preventDefault();
    if (repeat) return;
    if (ARROWS[code]) onArrow(code, down);
    else act(down ? 'press' : 'release');
  }

  const onPointer = (type) => (event) => {
    if (event.isPrimary) act(type, pointOf(event));
  };

  addEventListener('pointerdown', (event) => {
    if (event.button === 0 && !event.target.closest('button')) onPointer('press')(event);
  });
  addEventListener('pointermove', onPointer('move'));
  addEventListener('pointerup', onPointer('release'));
  addEventListener('pointercancel', onPointer('cancel'));
  addEventListener('keydown', onKey);
  addEventListener('keyup', onKey);
  addEventListener('contextmenu', (event) => event.preventDefault());

  return { clear: () => held.clear() };
}
return { mountInput };
})();
modules['langmenu'] = (() => {
const { LANGS, LANG_NAMES } = modules['i18n'];

const MOVES = {
  ArrowDown: (i, n) => (i + 1) % n,
  ArrowUp: (i, n) => (i + n - 1) % n,
  Home: () => 0,
  End: (_, n) => n - 1,
};

function buildOption(lang) {
  const option = document.createElement('button');
  option.type = 'button';
  option.lang = lang;
  option.textContent = LANG_NAMES[lang];
  option.setAttribute('role', 'option');
  return option;
}

function mountLangMenu(initial, onPick) {
  const root = document.getElementById('lang');
  const button = document.getElementById('btn-lang');
  const list = document.getElementById('lang-list');
  const options = LANGS.map(buildOption);
  let value = initial;

  function sync() {
    button.textContent = LANG_NAMES[value];
    button.lang = value;
    options.forEach((option) => option.setAttribute('aria-selected', String(option.lang === value)));
  }

  function toggle(open) {
    list.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    if (open) options[LANGS.indexOf(value)].focus({ preventScroll: true });
  }

  function close() {
    toggle(false);
    button.focus({ preventScroll: true });
  }

  function onKey(event) {
    if (event.key === 'Escape') close();
    const move = MOVES[event.key];
    if (!move) return;
    event.preventDefault();
    options[move(options.indexOf(document.activeElement), options.length)].focus();
  }

  options.forEach((option) => option.addEventListener('click', () => {
    value = option.lang;
    sync();
    close();
    onPick(value);
  }));
  button.addEventListener('click', () => toggle(list.hidden));
  list.addEventListener('keydown', onKey);
  addEventListener('pointerdown', (event) => {
    if (!root.contains(event.target)) toggle(false);
  });
  root.addEventListener('focusout', ({ relatedTarget }) => {
    if (relatedTarget && !root.contains(relatedTarget)) toggle(false);
  });
  list.append(...options);
  sync();
}
return { mountLangMenu };
})();
modules['install'] = (() => {
const UPDATE_COPY = {
  ja: ['しんバージョン', 'こうしん', 'とじる'],
  es: ['Nueva versión', 'Actualizar', 'Cerrar'],
  en: ['New version', 'Update', 'Close'],
  pt: ['Nova versão', 'Atualizar', 'Fechar'],
  ko: ['새 버전', '업데이트', '닫기'],
  zh: ['新版本', '更新', '关闭'],
};

const hasManifest = () => Boolean(document.querySelector('link[rel="manifest"]'));

function makeBtn(cls, text, onClick, aria) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = cls;
  btn.textContent = text;
  if (aria) btn.setAttribute('aria-label', aria);
  btn.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
  return btn;
}

function showUpdateBanner(onReload) {
  if (document.getElementById('pwa-update-banner')) return;
  const [msg, act, close] = UPDATE_COPY[(document.documentElement.lang || 'ja').slice(0, 2).toLowerCase()] || UPDATE_COPY.ja;
  const bar = document.createElement('div');
  bar.id = 'pwa-update-banner';
  bar.className = 'pwa-update';
  const label = document.createElement('span');
  label.className = 'pwa-update-label';
  label.setAttribute('role', 'status');
  label.textContent = msg;
  bar.append(label, makeBtn('pwa-update-btn', act, onReload), makeBtn('pwa-update-close', '✕', () => bar.remove(), close));
  document.body.appendChild(bar);
}

function watchInstalling(nw, notify) {
  if (!nw) return;
  nw.addEventListener('statechange', () => {
    if (nw.state === 'installed' && navigator.serviceWorker.controller) notify(nw);
  });
}

function registerWorker() {
  if (!('serviceWorker' in navigator) || !hasManifest() || !location.protocol.startsWith('http')) return;
  const hadController = Boolean(navigator.serviceWorker.controller);
  let waiting = null;
  let reloading = false;
  const reload = () => {
    if (reloading) return;
    reloading = true;
    waiting?.postMessage({ type: 'SKIP_WAITING' });
    location.reload();
  };
  const notify = (w) => { if (w) waiting = w; showUpdateBanner(reload); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloading) notify(null); });
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    if (reg.waiting && hadController) notify(reg.waiting);
    reg.addEventListener('updatefound', () => watchInstalling(reg.installing, notify));
  }).catch(() => {});
}

function mountInstall() {
  const button = document.getElementById('btn-install');
  let offer = null;

  function show(event) {
    offer = event;
    button.hidden = !event;
  }

  addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    show(event);
  });
  addEventListener('appinstalled', () => show(null));
  button.addEventListener('click', () => {
    offer?.prompt();
    show(null);
  });
}
return { registerWorker, mountInstall };
})();
modules['share'] = (() => {
const { RANK_KANJI, t } = modules['i18n'];

const SHARE_URL = 'https://ggerena.cl/games/shogatsu-2027/?r=share';
const GAME_URL = 'https://ggerena.cl/games/shogatsu-2027/';
const X_URL = 'https://ggerena.cl/games/shogatsu-2027/?r=x&c=share';
const COPIED_MS = 2200;

function shareText(lang, { rank, score }) {
  const kanji = RANK_KANJI[rank];
  const name = t(lang, rank);
  return t(lang, 'shareText', { title: t(lang, 'title'), rank: kanji === name ? kanji : `${kanji} (${name})`, n: score });
}

function xShareUrl(lang, result) {
  return `https://x.com/intent/tweet?${new URLSearchParams({ text: shareText(lang, result), url: X_URL })}`;
}

async function tryNativeShare(nav, payload) {
  if (!nav.share) return null;
  if (nav.canShare && !nav.canShare(payload)) return null;
  try {
    await nav.share(payload);
    return 'shared';
  } catch (error) {
    return error.name === 'AbortError' ? 'cancelled' : null;
  }
}

function wrapText(ctx, text, maxW) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (line && ctx.measureText(next).width > maxW) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

async function shareImage(lang, result, source = typeof document !== 'undefined' ? document.getElementById('game') : null) {
  if (typeof document === 'undefined' || typeof File === 'undefined') return null;
  const c = document.createElement('canvas');
  if (!c || typeof c.getContext !== 'function' || typeof c.toBlob !== 'function') return null;
  c.width = 540;
  c.height = 960;
  const g = c.getContext('2d');
  if (!g) return null;

  g.fillStyle = '#f7efe2';
  g.fillRect(0, 0, 540, 960);
  g.fillStyle = '#c8372d';
  g.fillRect(0, 0, 540, 14);
  g.fillRect(0, 946, 540, 14);
  g.strokeStyle = '#d4a23b';
  g.lineWidth = 4;
  g.strokeRect(18, 24, 504, 912);

  g.textAlign = 'center';
  g.fillStyle = '#c8372d';
  g.font = 'bold 34px system-ui, -apple-system, sans-serif';
  g.fillText(t(lang, 'title'), 270, 92, 460);

  if (result) {
    const kanji = RANK_KANJI[result.rank] || '';
    g.fillStyle = '#2b1d2e';
    g.font = '900 66px system-ui, -apple-system, sans-serif';
    g.fillText(`${kanji}  ${result.score}`, 270, 174, 460);
  }

  const frameX = 42;
  const frameY = result ? 208 : 156;
  const frameW = 456;
  const frameH = 380;
  g.fillStyle = '#fffaf0';
  g.fillRect(frameX - 6, frameY - 6, frameW + 12, frameH + 12);
  g.strokeStyle = '#c8372d';
  g.lineWidth = 4;
  g.strokeRect(frameX - 6, frameY - 6, frameW + 12, frameH + 12);
  if (source && source.width > 0 && source.height > 0) {
    try {
      const scale = Math.min(frameW / source.width, frameH / source.height);
      const dw = Math.round(source.width * scale);
      const dh = Math.round(source.height * scale);
      g.drawImage(source, frameX + Math.round((frameW - dw) / 2), frameY + Math.round((frameH - dh) / 2), dw, dh);
    } catch {}
  }

  const boxY = frameY + frameH + 40;
  g.fillStyle = '#fffaf0';
  g.fillRect(42, boxY, 456, 170);
  g.strokeStyle = '#d4a23b';
  g.lineWidth = 2;
  g.strokeRect(42, boxY, 456, 170);

  const cardText = result ? shareText(lang, result) : t(lang, 'title');
  g.fillStyle = '#2b1d2e';
  g.font = 'bold 23px system-ui, -apple-system, sans-serif';
  const lines = wrapText(g, cardText, 410);
  let ly = boxY + 52 + (3 - lines.length) * 14;
  for (const line of lines) {
    g.fillText(line, 270, ly, 420);
    ly += 34;
  }

  g.fillStyle = '#c8372d';
  g.font = 'bold 22px system-ui, -apple-system, sans-serif';
  g.fillText('ggerena.cl/games/shogatsu-2027/', 270, 892, 460);

  return new Promise((resolve) => {
    try {
      c.toBlob((blob) => {
        if (!blob) return resolve(null);
        try { resolve(new File([blob], 'shogatsu-2027-story.png', { type: 'image/png' })); }
        catch { resolve(null); }
      }, 'image/png');
    } catch {
      resolve(null);
    }
  });
}

function downloadFile(file) {
  if (!file || typeof document === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return;
  try {
    const a = document.createElement('a');
    const href = URL.createObjectURL(file);
    a.href = href;
    a.download = file.name || 'shogatsu-2027-story.png';
    document.body?.appendChild?.(a);
    a.click?.();
    a.remove?.();
    setTimeout(() => URL.revokeObjectURL(href), 1500);
  } catch {}
}

async function shareResult(nav, lang, result, file = null) {
  const text = result ? `${shareText(lang, result)}\n${SHARE_URL}` : GAME_URL;
  if (file && nav.share && nav.canShare?.({ files: [file] })) {
    const filePayload = nav.canShare({ files: [file], text }) ? { files: [file], text } : { files: [file] };
    const nativeImg = await tryNativeShare(nav, filePayload);
    if (nativeImg) return nativeImg;
  }
  const payload = result
    ? { title: t(lang, 'title'), text, url: SHARE_URL }
    : { title: t(lang, 'title'), url: GAME_URL };
  const native = await tryNativeShare(nav, payload);
  if (native) return native;
  try {
    await nav.clipboard.writeText(text);
    if (file) downloadFile(file);
    return 'copied';
  } catch {
    return 'manual';
  }
}

function mountShare(getResult, onShare) {
  const button = document.getElementById('btn-share');
  const area = document.getElementById('share-text');
  const menuButton = document.getElementById('btn-share-menu');
  const menuArea = document.getElementById('menu-share-text');
  let timer = 0;

  function reset() {
    clearTimeout(timer);
    button.textContent = t(document.documentElement.lang, 'share');
    menuButton.textContent = t(document.documentElement.lang, 'share');
    area.hidden = true;
    menuArea.hidden = true;
  }

  function notify(method, result) {
    if (typeof onShare === 'function') onShare(method, result);
  }

  function reveal(targetArea, value) {
    targetArea.value = value;
    targetArea.hidden = false;
    targetArea.focus({ preventScroll: true });
    targetArea.select();
  }

  function after(targetButton, targetArea, lang, outcome, result, text) {
    if (outcome === 'cancelled') return;
    notify(outcome, result);
    if (outcome === 'copied') {
      targetButton.textContent = t(lang, 'copied');
      timer = setTimeout(reset, COPIED_MS);
    }
    if (outcome === 'manual') reveal(targetArea, text);
  }

  button.addEventListener('click', async () => {
    const { lang, ...result } = getResult();
    reset();
    const file = await shareImage(lang, result);
    const outcome = await shareResult(navigator, lang, result, file);
    after(button, area, lang, outcome, result, `${shareText(lang, result)}\n${SHARE_URL}`);
  });
  document.getElementById('btn-share-x').addEventListener('click', (event) => {
    const { lang, ...result } = getResult();
    event.currentTarget.href = xShareUrl(lang, result);
    notify('x', result);
  });
  menuButton.addEventListener('click', async () => {
    const lang = document.documentElement.lang;
    reset();
    const file = await shareImage(lang, null);
    const outcome = await shareResult(navigator, lang, undefined, file);
    after(menuButton, menuArea, lang, outcome, { menu: true }, GAME_URL);
  });
  return { reset };
}
return { SHARE_URL, GAME_URL, X_URL, shareText, xShareUrl, shareImage, shareResult, mountShare };
})();
modules['unlock'] = (() => {
const { MICRO_IDS } = modules['microgames'];

const OPENS = { fukuwarai: 29, koma: 30, daruma: 31 };

const opensOn = (id) => (OPENS[id] ? `12/${OPENS[id]}` : '');

const isUnlocked = (id, now, dev = false) => dev || !OPENS[id] || now >= new Date(2026, 11, OPENS[id]);

const unlockedIds = (now, dev) => MICRO_IDS.filter((id) => isUnlocked(id, now, dev));
return { opensOn, isUnlocked, unlockedIds };
})();
modules['version'] = (() => {
// © Gery Gerena — https://ggerena.cl
const APP_VERSION = '0.4.20';
return { APP_VERSION };
})();
modules['icons'] = (() => {
const { at, sheep, mochi, mortar, mikan, oniBust, shape, ball, GOLD, INK, curve } = modules['art'];
const { bowl, envelope, kite, noodles, oniKing, paddle, shuttle } = modules['props'];
const { darumaBody, feature, flatBrow, okame, openEye, spinTop } = modules['props-final'];

function bell(c) {
  curve(c, INK, 8, () => {
    c.moveTo(0, -62);
    c.lineTo(0, -44);
  });
  shape(c, '#5E8C6A', () => {
    c.moveTo(-32, -16);
    c.quadraticCurveTo(-28, -46, 0, -46);
    c.quadraticCurveTo(28, -46, 32, -16);
    c.lineTo(40, 52);
    c.lineTo(-40, 52);
    c.closePath();
  }, 5);
  ball(c, [0, 26, 12], GOLD, 3);
}

const ICONS = {
  mochi(c) {
    at(c, { y: -4, s: 0.6 }, () => {
      mortar(c);
      mochi(c, [1, 1], false);
    });
  },
  snow(c) {
    at(c, { x: -14, y: 14 }, () => oniBust(c, { puff: 1 }));
    ball(c, [44, -34, 20], '#FFFFFF');
  },
  bell,
  mikan: (c) => at(c, { y: 8, s: 2.2 }, () => mikan(c)),
  sheep: (c) => sheep(c, { x: 0, y: 6, s: 1.05 }),
  kite: (c) => at(c, { s: 1.1 }, () => kite(c)),
  otoshidama: (c) => at(c, { r: 0.12, s: 1.1 }, () => envelope(c)),
  soba(c) {
    at(c, { y: 14 }, () => noodles(c, 62));
    at(c, { y: 14, s: 1.25 }, () => bowl(c));
  },
  hanetsuki(c) {
    at(c, { x: -12, y: -4, r: 0.25, s: 0.75 }, () => paddle(c));
    at(c, { x: 36, y: -26 }, () => shuttle(c));
  },
  fukuwarai: (c) => at(c, { y: 4, s: 0.62 }, () => {
    okame(c);
    [['eyes', -30], ['nose', 8], ['mouth', 46]].forEach(([kind, y]) => at(c, { y }, () => feature(c, kind, false)));
  }),
  koma: (c) => at(c, { y: -8, s: 0.92, r: 0.15 }, () => spinTop(c, 0)),
  daruma: (c) => at(c, { y: -4, s: 0.41 }, () => {
    darumaBody(c);
    [-66, 66].forEach((x) => at(c, { x, y: -106 }, () => flatBrow(c)));
    at(c, { x: -66, y: -30 }, () => openEye(c));
    ball(c, [66, -30, 55], '#FFFFFF', 5);
  }),
  boss: (c) => at(c, { y: 14, s: 1.05 }, () => oniKing(c, 0)),
};

function drawIcon(canvas, id) {
  const c = canvas.getContext('2d');
  c.lineJoin = 'round';
  c.lineCap = 'round';
  at(c, { x: canvas.width / 2, y: canvas.height / 2, s: canvas.width / 150 }, () => ICONS[id](c));
}
return { drawIcon };
})();
modules['ui'] = (() => {
const { RANK_KANJI, t } = modules['i18n'];
const { drawIcon } = modules['icons'];
const { BOSS_ID, MICRO_IDS } = modules['microgames'];
const { isUnlocked, opensOn } = modules['unlock'];

const STORE = 'shogatsu-2027:';
const qs = (id) => document.getElementById(id);

function load(key) {
  try {
    return localStorage.getItem(STORE + key);
  } catch {
    return null;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(STORE + key, String(value));
  } catch {
    return false;
  }
  return true;
}

function buildIcon(id) {
  const item = document.createElement('li');
  item.dataset.id = id;
  item.innerHTML = '<canvas width="112" height="112"></canvas>';
  drawIcon(item.firstChild, id);
  return item;
}

function makePlayable(item, onPick) {
  if (item.querySelector('button')) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.i18nLabel = `order_${item.dataset.id}`;
  button.append(...item.childNodes);
  button.addEventListener('click', () => onPick(item.dataset.id));
  item.append(button);
}

function buildCatalog() {
  qs('catalog').append(...[...MICRO_IDS, BOSS_ID].map(buildIcon));
}

function enableDev(onPick) {
  qs('dev-badge').hidden = false;
  qs('catalog').removeAttribute('aria-hidden');
  [...qs('catalog').children].forEach((item) => makePlayable(item, onPick));
}

function syncLocks(now, dev) {
  [...qs('catalog').children].forEach(({ dataset }) => {
    if (isUnlocked(dataset.id, now, dev)) delete dataset.opens;
    else dataset.opens = opensOn(dataset.id);
  });
}

function syncText(lang) {
  document.documentElement.lang = lang;
  document.title = `${t(lang, 'title')} — 2027`;
  document.querySelectorAll('[data-i18n]').forEach((node) => {
    node.textContent = t(lang, node.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-label]').forEach((node) => {
    node.setAttribute('aria-label', t(lang, node.dataset.i18nLabel));
  });
}

function syncBest(lang, best) {
  qs('menu-best').textContent = best ? t(lang, 'best', { n: best }) : '';
}

function syncSound(muted) {
  const button = qs('btn-sound');
  button.textContent = muted ? '🔇' : '🔊';
  button.setAttribute('aria-pressed', String(!muted));
}

function syncResult(lang, { game, rank, best, isRecord }) {
  qs('rank-kanji').textContent = RANK_KANJI[rank];
  qs('rank-name').textContent = t(lang, rank);
  qs('result-score').textContent = String(game.score);
  qs('result-best').textContent = isRecord ? t(lang, 'newBest') : t(lang, 'best', { n: best });
  qs('result-stats').textContent = t(lang, 'stats', { n: game.won, l: game.level });
}

function setMode(mode) {
  document.body.dataset.mode = mode;
}

function focusOn(id) {
  qs(id).focus({ preventScroll: true });
}

function onClick(id, action) {
  qs(id).addEventListener('click', action);
}
return { load, save, buildCatalog, enableDev, syncLocks, syncText, syncBest, syncSound, syncResult, setMode, focusOn, onClick };
})();
modules['main'] = (() => {
const { GAME_ID, createGame, rankFor, restartRound, send, steer, tick } = modules['game'];
const { BOSS_ID } = modules['microgames'];
const { pickLayout, render } = modules['draw'];
const { celebrate, createFx, drizzle, goldRain, hurt, sparkle, stepFx } = modules['fx'];
const { createAudio } = modules['audio'];
const { pickLang } = modules['i18n'];
const { createTracker } = modules['telemetry'];
const { mountFeedback } = modules['feedback'];
const { mountInput } = modules['input'];
const { mountLangMenu } = modules['langmenu'];
const { mountInstall, registerWorker } = modules['install'];
const { mountShare } = modules['share'];
const { unlockedIds } = modules['unlock'];
const { APP_VERSION } = modules['version'];
const ui = modules['ui'];

const CARD_DELAY_MS = 1300;
const MAX_FRAME_MS = 100;
const ROUND_MIN_PX = 48;
const BEST_KEY = 'best-micro';
let dev = false;
let resumeOnClose = false;

const stage = document.getElementById('stage');
const canvas = document.getElementById('game');
const context = canvas.getContext('2d');
const lang = pickLang(ui.load('lang'), navigator.language);
document.documentElement.lang = lang;

const app = {
  mode: 'menu',
  lang,
  muted: ui.load('muted') === '1',
  best: Number(ui.load(BEST_KEY)) || 0,
  game: createGame(),
  fx: createFx(),
  closedAt: 0,
  lastFrame: 0,
  confettiAt: 0,
  result: null,
  layout: null,
  ratio: 1,
  cache: {},
  still: matchMedia('(prefers-reduced-motion: reduce)').matches,
};
const audio = createAudio(app.muted);
const tracker = createTracker(GAME_ID, { version: APP_VERSION });

function setMode(mode) {
  app.mode = mode;
  ui.setMode(mode);
}

function resize() {
  app.layout = pickLayout(innerWidth, innerHeight);
  const { w, h } = app.layout;
  const scale = Math.min(innerWidth / w, innerHeight / h);
  app.ratio = scale * Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(w * app.ratio);
  canvas.height = Math.round(h * app.ratio);
  stage.style.width = `${w}px`;
  stage.style.height = `${h}px`;
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
  stage.style.setProperty('--round-size', `${ROUND_MIN_PX / scale}px`);
  document.body.dataset.layout = w > h ? 'wide' : 'tall';
}

function start(only = '') {
  document.activeElement?.blur();
  audio.unlock();
  app.game = createGame(Math.random, { pool: unlockedIds(new Date(), dev), only });
  app.fx = createFx();
  input.clear();
  setMode('play');
  audio.startMusic();
  audio.play('round');
  tracker.start({ level: 1 });
}

function showMenu() {
  audio.stopMusic();
  ui.syncBest(app.lang, app.best);
  ui.syncLocks(new Date(), dev);
  setMode('menu');
}

function finish(endedAt) {
  const { score, won, level, elapsed } = app.game;
  const rank = rankFor(won);
  const isRecord = !dev && score > app.best;
  if (isRecord) {
    app.best = score;
    ui.save(BEST_KEY, score);
  }
  app.result = { game: app.game, rank, best: app.best, isRecord };
  app.closedAt = endedAt;
  app.fx = createFx();
  audio.stopMusic();
  audio.play('bell');
  ui.syncResult(app.lang, app.result);
  share.reset();
  setMode('closing');
  tracker.track('game_over', { score, duration_s: Math.round(elapsed / 1000), meta: { rank, rounds: won, level } });
}

const REACTIONS = {
  round() {
    audio.play('round');
  },
  speed({ level }) {
    audio.setLevel(level);
    audio.play('speed');
  },
  result({ id, win }, now) {
    (win ? celebrate : hurt)(app.fx, now);
    audio.play(win ? 'win' : 'lose');
    if (win && id === 'bell') audio.play('bell');
    if (win && id === BOSS_ID) goldRain(app.fx);
    tracker.track(win ? 'micro_win' : 'micro_fail', { level: id });
  },
  combo({ count, at }) {
    sparkle(app.fx, at);
    audio.play('combo', count);
  },
  slip(_, now) {
    hurt(app.fx, now);
    audio.play('slip');
  },
  over(_, now) {
    finish(now);
  },
};

function handle(events) {
  const now = performance.now();
  events.forEach((event) => REACTIONS[event.type](event, now));
}

function act(type, point) {
  if (app.mode === 'play') handle(send(app.game, type, point));
}

function pause() {
  if (app.mode !== 'play') return;
  audio.suspend();
  setMode('paused');
  ui.focusOn('btn-resume');
}

function resume() {
  document.activeElement?.blur();
  audio.unlock();
  input.clear();
  restartRound(app.game);
  setMode('play');
}

function sprinkle(stamp) {
  if (app.still || stamp < app.confettiAt) return;
  app.confettiAt = stamp + 70;
  drizzle(app.fx);
}

const UPDATES = {
  play(now, dt) {
    handle(tick(app.game, dt));
  },
  closing(now) {
    sprinkle(now);
    if (now - app.closedAt < CARD_DELAY_MS) return;
    setMode('result');
    ui.focusOn('btn-retry');
  },
  result(now) {
    if (app.result.rank !== 'sho') sprinkle(now);
  },
};

function frame() {
  const now = performance.now();
  const stepMs = Math.min(MAX_FRAME_MS, now - app.lastFrame);
  app.lastFrame = now;
  UPDATES[app.mode]?.(now, stepMs);
  if (app.mode !== 'paused') stepFx(app.fx, stepMs, now);
  if (app.still) app.fx.particles.length = 0;
  const age = app.game.phase === 'result' ? app.game.t : 0;
  render(context, { ...app, now, age });
  requestAnimationFrame(frame);
}

function enableDev() {
  dev = true;
  ui.syncLocks(new Date(), dev);
  ui.enableDev(start);
  showMenu();
}

function setLang(value) {
  app.lang = value;
  document.documentElement.lang = value;
  ui.save('lang', value);
  ui.syncText(value);
  ui.syncBest(value, app.best);
  feedback.sync();
  share.reset();
}

function toggleSound(event) {
  app.muted = !app.muted;
  ui.save('muted', app.muted ? 1 : 0);
  audio.setMuted(app.muted);
  ui.syncSound(app.muted);
  event.currentTarget.blur();
}

function onFeedbackOpen(via) {
  resumeOnClose = app.mode === 'play';
  pause();
  tracker.track('feedback_open', { meta: { via } });
}

function onFeedbackClose() {
  if (resumeOnClose && !document.hidden) resume();
}

const feedback = mountFeedback({
  game: GAME_ID,
  version: APP_VERSION,
  onOpen: onFeedbackOpen,
  onClose: onFeedbackClose,
  onVersionSecret: enableDev,
  getContext: () => ({ mode: app.mode, score: app.game.score, micro: app.game.micro.id }),
});

const share = mountShare(
  () => ({ lang: app.lang, rank: app.result.rank, score: app.result.game.score }),
  (method, result) => tracker.track('share_click', { meta: { method, rank: result.rank } }),
);
const input = mountInput({
  canvas,
  getLayout: () => app.layout,
  isPlaying: () => app.mode === 'play',
  act,
  steer: (axis) => steer(app.game, axis),
  pause,
});

ui.buildCatalog();
ui.syncLocks(new Date(), dev);
mountLangMenu(app.lang, setLang);
mountInstall();
ui.syncText(app.lang);
ui.syncBest(app.lang, app.best);
ui.syncSound(app.muted);
ui.onClick('btn-sound', toggleSound);
ui.onClick('btn-pause', pause);
ui.onClick('btn-play', () => start());
ui.onClick('btn-resume', resume);
ui.onClick('btn-pause-menu', showMenu);
ui.onClick('btn-retry', () => start(app.game.only));
ui.onClick('btn-menu', showMenu);
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
  else ui.syncLocks(new Date(), dev);
});
resize();
setMode('menu');
registerWorker();
requestAnimationFrame(frame);
return {  };
})();
})();
