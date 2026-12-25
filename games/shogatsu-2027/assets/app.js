(() => {
'use strict';
const modules = {};
modules.microgames = (() => {
const MICRO_IDS = ['mochi', 'snow', 'bell', 'mikan', 'sheep'];
const EDGE = 145;
const SNOW_TELL = 480;
const SNOW_Y = 108;
const MIKAN_TOP = -58;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const between = (rng, min, max) => min + rng() * (max - min);
const none = () => {};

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
    return { side, home: { x: side * 128, y: 122 }, grab: null };
  },
  step: none,
  press(s, point) {
    if (distance(point, s.home) < 68) s.grab = point;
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

const MICROS = { mochi, snow, bell, mikan, sheep };
const POINTLESS = new Set(['mochi', 'bell']);

function createMicro(id, level, rng = Math.random) {
  return { id, level, t: 0, axis: 0, outcome: null, why: '', ...MICROS[id].create(level, rng) };
}

function stepMicro(s, dt) {
  if (s.outcome) return;
  s.t += dt;
  MICROS[s.id].step(s, dt);
}

function sendMicro(s, type, point) {
  const needsPoint = type === 'press' || type === 'move';
  if (s.outcome || (needsPoint && !point && !POINTLESS.has(s.id))) return;
  MICROS[s.id][type]?.(s, point);
}

function timeUp(s) {
  if (s.outcome) return;
  const { survive } = MICROS[s.id];
  finish(s, Boolean(survive), survive ? s.id : 'late');
}
return { MICRO_IDS, EDGE, SNOW_TELL, SNOW_Y, MIKAN_TOP, shuffle, mochiAt, SNOW_ONIS, ballAt, bellPower, bellZone, mikanTop, mikanAt, flockAt, createMicro, stepMicro, sendMicro, timeUp };
})();
modules.game = (() => {
const { MICRO_IDS, createMicro, sendMicro, shuffle, stepMicro, timeUp } = modules.microgames;

const GAME_ID = 'shogatsu-2027';
const VERSION = '0.2.0';
const LIVES = 3;
const ROUNDS_PER_LEVEL = 5;
const MAX_LEVEL = 3;
const HITSTOP_MS = 60;

const PHASE_MS = { intro: 1000, result: 550, speed: 1100 };
const ACT_MS = [4000, 3500, 3000];
const STEP_MS = 16;
const EPSILON = 1e-6;
const RANKS = [
  { id: 'cho', min: 15 },
  { id: 'dai', min: 10 },
  { id: 'chu', min: 5 },
  { id: 'sho', min: 0 },
];

const rankFor = (won) => RANKS.find((rank) => won >= rank.min).id;

const phaseMs = (g) => (g.phase === 'act' ? ACT_MS[g.level - 1] : PHASE_MS[g.phase]);

function enter(g, phase) {
  g.phase = phase;
  g.t = 0;
}

function startRound(g, id) {
  g.micro = createMicro(id, g.level, g.rng);
  g.micro.axis = g.axis;
  enter(g, 'intro');
  return [{ type: 'round', id }];
}

function drawCard(g) {
  if (!g.deck.length) {
    g.deck = shuffle(MICRO_IDS, g.rng);
    if (g.deck[0] === g.micro?.id) g.deck.push(g.deck.shift());
  }
  return g.deck.shift();
}

const nextRound = (g) => startRound(g, drawCard(g));

function createGame(rng = Math.random) {
  const g = { rng, deck: [], micro: null, phase: '', t: 0, axis: 0, elapsed: 0, level: 1, lives: LIVES, played: 0, won: 0, score: 0 };
  nextRound(g);
  return g;
}

function restartRound(g) {
  g.axis = 0;
  if (g.phase === 'intro' || g.phase === 'act') startRound(g, g.micro.id);
}

function settle(g) {
  const { id, outcome, why } = g.micro;
  const win = outcome === 'win';
  g.played += 1;
  if (win) {
    g.won += 1;
    g.score += 100 * g.level;
  } else {
    g.lives -= 1;
  }
  enter(g, 'result');
  return [{ type: 'result', id, win, why }];
}

function afterResult(g) {
  if (g.lives === 0) {
    enter(g, 'over');
    return [{ type: 'over' }];
  }
  if (g.played % ROUNDS_PER_LEVEL) return nextRound(g);
  g.level = Math.min(MAX_LEVEL, g.level + 1);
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

function advance(g, dt) {
  g.t += dt;
  g.elapsed += dt;
  if (g.phase === 'act') {
    stepMicro(g.micro, dt);
    if (g.micro.outcome) return settle(g);
  }
  return g.t >= phaseMs(g) - EPSILON ? PHASE_END[g.phase](g) : [];
}

function tick(g, dt) {
  const events = [];
  let left = dt;
  while (left > 0 && g.phase !== 'over') {
    const step = Math.min(left, STEP_MS, phaseMs(g) - g.t);
    left -= step;
    events.push(...advance(g, step));
  }
  return events;
}

function openEarly(g, type, point) {
  if (type !== 'press') return;
  enter(g, 'act');
  sendMicro(g.micro, type, point);
  if (g.micro.outcome !== 'lose') return;
  g.micro.outcome = null;
  g.micro.why = '';
}

function send(g, type, point) {
  if (g.phase === 'intro') openEarly(g, type, point);
  else if (g.phase === 'act') sendMicro(g.micro, type, point);
  return g.phase === 'act' && g.micro.outcome ? settle(g) : [];
}

function steer(g, axis) {
  g.axis = axis;
  g.micro.axis = axis;
  if (axis && g.phase === 'intro' && g.micro.id === 'snow') enter(g, 'act');
}
return { GAME_ID, VERSION, LIVES, ROUNDS_PER_LEVEL, MAX_LEVEL, HITSTOP_MS, rankFor, phaseMs, createGame, restartRound, tick, send, steer };
})();
modules.art = (() => {
const INK = '#2B2320';
const RED = '#C8102E';
const WASHI = '#FFF8E7';
const GOLD = '#D4A017';
const FONT = '"Hiragino Maru Gothic ProN", "BIZ UDPGothic", "Yu Gothic UI", Meiryo, "Noto Sans JP", system-ui, sans-serif';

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
return { INK, RED, WASHI, GOLD, FONT, shape, ball, curve, at, label, bigLabel, starPath, sheep, arm, mortar, mochi, mallet, oniBust, mikan, kagami };
})();
modules.microart = (() => {
const { INK, RED, WASHI, GOLD, shape, ball, curve, at, starPath, sheep, arm, mortar, mochi, mallet, oniBust, mikan, kagami } = modules.art;
const { SNOW_ONIS, SNOW_TELL, SNOW_Y, MIKAN_TOP, ballAt, bellPower, bellZone, flockAt, mikanAt, mikanTop, mochiAt } = modules.microgames;

const GLOVE = '#FFFFFF';
const KAGAMI_S = 0.9;
const moodOf = (s) => ({ win: 'joy', lose: 'oops' })[s.outcome] || 'happy';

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

function gauge(c, power, zone) {
  const x = (k) => -140 + 280 * k;
  shape(c, WASHI, () => c.roundRect(-144, 134, 288, 30, 12), 5);
  shape(c, '#FFC928', () => c.rect(x(zone.from), 137, 280 * (zone.to - zone.from), 24), 3);
  shape(c, RED, () => c.roundRect(x(power) - 6, 124, 12, 50, 5), 4);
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
    c.setLineDash([9, 7]);
    curve(c, RED, 4, () => c.arc(top.x, top.y, 27 + 3 * Math.sin(now / 90), 0, Math.PI * 2));
    c.setLineDash([]);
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

const SCENES = { mochi: drawMochi, snow: drawSnow, bell: drawBell, mikan: drawMikan, sheep: drawFlock };

const drawMicro = (c, s, view) => SCENES[s.id](c, s, view);

function hand(c) {
  shape(c, GLOVE, () => {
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

const GESTURES = {
  tap(c, now) {
    const k = (now % 500) / 500;
    curve(c, '#FFD84A', 6, () => c.arc(0, 0, 10 + k * 26, 0, Math.PI * 2));
    at(c, { y: 4 + Math.abs(Math.sin(k * Math.PI)) * 14 }, () => hand(c));
  },
  hold(c, now) {
    const k = Math.min(1, (now % 1000) / 700);
    curve(c, INK, 13, () => c.arc(0, 0, 30, 0, Math.PI * 2));
    curve(c, '#FFD84A', 8, () => c.arc(0, 0, 30, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2));
    at(c, { y: k < 1 ? 2 : 20 }, () => hand(c));
  },
  drag(c, now) {
    [[INK, 14], ['#FFD84A', 7]].forEach(([color, width]) => curve(c, color, width, () => {
      c.moveTo(-62, 0);
      c.lineTo(62, 0);
      [-1, 1].forEach((side) => {
        c.moveTo(side * 48, -13);
        c.lineTo(side * 62, 0);
        c.lineTo(side * 48, 13);
      });
    }));
    at(c, { x: Math.sin(now / 190) * 46, y: 2 }, () => hand(c));
  },
};
const GESTURE_OF = { mochi: 'tap', snow: 'drag', bell: 'hold', sheep: 'tap' };

function carryGesture(c, s, now) {
  const k = Math.min(1, (now % 900) / 650);
  const x = s.home.x * (1 - k);
  const y = s.home.y + (MIKAN_TOP - s.home.y) * k;
  c.setLineDash([12, 10]);
  curve(c, '#F07A1E', 7, () => {
    c.moveTo(s.home.x, s.home.y);
    c.lineTo(0, MIKAN_TOP);
  });
  c.setLineDash([]);
  at(c, { x, y }, () => mikan(c));
  at(c, { x, y: y + 8 }, () => hand(c));
}

function drawGesture(c, s, now) {
  if (s.id === 'mikan') carryGesture(c, s, now);
  else at(c, { y: 84, s: 1.15 }, () => GESTURES[GESTURE_OF[s.id]](c, now));
}
return { drawMicro, drawGesture };
})();
modules.scenery = (() => {
const { INK, RED, WASHI, GOLD, shape, ball, curve, at, oniBust } = modules.art;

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

function envelope(c) {
  at(c, { r: 0.12 }, () => {
    shape(c, WASHI, () => c.roundRect(-30, -46, 60, 92, 6));
    shape(c, RED, () => c.rect(-30, -46, 60, 24));
    ball(c, [0, 10, 15], GOLD);
  });
}

function noodles(c) {
  [-20, -7, 6, 19].forEach((x) => curve(c, '#8A6A50', 7, () => {
    c.moveTo(x, -6);
    c.quadraticCurveTo(x + 9, -28, x, -48);
  }));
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

function oniKing(c) {
  at(c, { y: 10, s: 0.92 }, () => {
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
  });
}

const ICONS = [kite, envelope, noodles, oniKing];

function drawIcon(canvas, index) {
  const c = canvas.getContext('2d');
  c.lineJoin = 'round';
  c.lineCap = 'round';
  at(c, { x: canvas.width / 2, y: canvas.height / 2, s: canvas.width / 150 }, () => ICONS[index](c));
}
return { backdrop, rays, drawIcon };
})();
modules.i18n = (() => {
const LANGS = ['ja', 'es', 'en'];

const RANK_KANJI = { sho: '小吉', chu: '中吉', dai: '大吉', cho: '超大吉' };

const COPY = {
  ja: {
    title: 'ひつじの おしょうがつ！',
    year: 'ひつじどし 2027',
    play: 'あそぶ',
    soon: 'じゅんびちゅう',
    soon1: 'たこ',
    soon2: 'おとしだま',
    soon3: 'そば',
    soon4: 'おにのおうさま',
    sound: 'おと',
    score: 'てんすう',
    speed: 'スピードアップ！',
    order_mochi: 'つけ！',
    order_snow: 'よけろ！',
    order_bell: 'はなせ！',
    order_mikan: 'のせて！',
    order_sheep: 'さがせ！',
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
  },
  es: {
    title: 'El Año Nuevo de la Oveja',
    year: 'Año de la Oveja 2027',
    play: 'Jugar',
    soon: 'Próximamente',
    soon1: 'Cometa',
    soon2: 'Sobres',
    soon3: 'Fideos',
    soon4: 'Jefe',
    sound: 'Sonido',
    score: 'Puntos',
    speed: '¡MÁS RÁPIDO!',
    order_mochi: '¡Golpea!',
    order_snow: '¡Esquiva!',
    order_bell: '¡Suelta!',
    order_mikan: '¡Colócala!',
    order_sheep: '¡Encuentra!',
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
  },
  en: {
    title: "Sheep's New Year",
    year: 'Year of the Sheep 2027',
    play: 'Play',
    soon: 'Coming soon',
    soon1: 'Kite',
    soon2: 'Envelopes',
    soon3: 'Noodles',
    soon4: 'Boss',
    sound: 'Sound',
    score: 'Score',
    speed: 'SPEED UP!',
    order_mochi: 'Pound!',
    order_snow: 'Dodge!',
    order_bell: 'Release!',
    order_mikan: 'Place!',
    order_sheep: 'Find!',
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
  },
};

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
return { LANGS, RANK_KANJI, t, pickLang, copyKeys };
})();
modules.hud = (() => {
const { LIVES, phaseMs } = modules.game;
const { INK, RED, WASHI, GOLD, shape, curve, at, label, bigLabel, sheep, oniBust, mikan } = modules.art;
const { drawGesture } = modules.microart;
const { rays } = modules.scenery;
const { t } = modules.i18n;

function drawHud(c, { layout, game, lang }) {
  c.fillStyle = 'rgba(255, 248, 231, 0.9)';
  c.fillRect(0, 0, layout.w, 70);
  for (let i = 0; i < LIVES; i += 1) {
    c.globalAlpha = i < game.lives ? 1 : 0.2;
    at(c, { x: 32 + i * 46, y: 40, s: 0.9 }, () => mikan(c));
  }
  c.globalAlpha = 1;
  label(c, `○ ${game.won}`, { x: 188, y: 38, size: 32, color: RED, align: 'center' });
  const right = layout.w - 76;
  label(c, t(lang, 'score'), { x: right, y: 22, size: 13, align: 'right' });
  label(c, String(game.score), { x: right, y: 46, size: 26, align: 'right' });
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

function drawOrder(c, view) {
  const { layout } = view;
  bigLabel(c, orderOf(view), { x: layout.w / 2, y: layout.orderY, size: 34, width: 330 });
}

function drawMascots(c, { game, now }) {
  sheep(c, { x: -112, y: 118, s: 0.8, mood: 'oops', lost: LIVES - game.lives, bob: Math.sin(now / 40) * 2 });
  at(c, { x: 112, y: 122 - Math.abs(Math.sin(now / 55)) * 14, s: 1.05 }, () => oniBust(c, { laughing: true }));
}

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
    const { game, now, still, layout } = view;
    const y = layout.introY;
    const pop = still ? 1 : 1 + 0.5 * Math.max(0, 1 - game.t / 160);
    at(c, { y }, () => band(c, 122, RED));
    bigLabel(c, orderOf(view), { x: 0, y, size: 84, width: 330, pop });
    drawGesture(c, game.micro, now);
  },
  act() {},
  result(c, view) {
    const { game, lang, age } = view;
    const win = game.micro.outcome === 'win';
    if (!win) drawMascots(c, view);
    at(c, { y: -62, s: Math.min(1, 0.6 + age / 200) }, () => resultMark(c, win));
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
modules.fx = (() => {
const { HITSTOP_MS } = modules.game;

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
  wool: () => ({ kind: 'dot', x: -100, y: 110, vx: rand(-90, 150), vy: rand(-230, -60), life: rand(500, 900), size: rand(6, 12), gravity: 240, color: '#FFFDF6' }),
};

function burst(fx, name, count) {
  for (let i = 0; i < count; i += 1) add(fx, { x: rand(-30, 30), ...MAKERS[name]() });
}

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
return { createFx, celebrate, hurt, drizzle, stepFx, shakeAt };
})();
modules.draw = (() => {
const { LIVES } = modules.game;
const { GOLD, shape, ball, at, starPath, sheep, kagami } = modules.art;
const { drawMicro } = modules.microart;
const { OVERLAYS, drawHud, drawOrder, drawTime } = modules.hud;
const { backdrop } = modules.scenery;
const { shakeAt } = modules.fx;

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
    menuSheep: { x: 200, y: 360, s: 1.7 },
    orderY: 84,
    introY: -144,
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
    menuSheep: { x: 195, y: 620, s: 0.95 },
    orderY: 116,
    introY: -204,
    time: [16, 632, 358],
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

function drawPlay(c, view) {
  const { layout, game, fx, now, still } = view;
  inScene(c, layout.scene, still ? [0, 0] : shakeAt(fx, now), () => {
    if (game.phase !== 'speed') drawMicro(c, game.micro, view);
    OVERLAYS[game.phase](c, view);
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
  menu(c, { layout, now }) {
    sheep(c, { ...layout.menuSheep, mood: 'joy', bob: Math.sin(now / 300) * 5 });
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
modules.audio = (() => {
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

function openContext(a) {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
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
      a.ctx?.resume().catch(() => {});
    },
    suspend() {
      a.ctx?.suspend().catch(() => {});
    },
    setMuted(value) {
      a.muted = value;
      if (a.ctx) a.master.gain.value = value ? 0 : 0.8;
    },
    play(name) {
      if (a.ctx?.state === 'running') SOUNDS[name](a, a.ctx.currentTime);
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
modules.telemetry = (() => {
const ENDPOINT = 'https://ggerena-game-telemetry.gery-gerena-ae6.workers.dev/e';

const SID = (typeof crypto !== 'undefined' && crypto.randomUUID)
  ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
  : `${Date.now().toString(36)}x`;

const isMobile = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const isPwa = () => (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) || (typeof navigator !== 'undefined' && navigator.standalone === true);
const curLang = () => (typeof document !== 'undefined' ? (document.documentElement.lang || 'es').slice(0, 2).toLowerCase() : 'es');

function pageMeta(version) {
  const meta = { v: version || '0.2.0' };
  try {
    if (typeof location !== 'undefined' && location.hostname) meta.host = location.hostname;
    if (typeof document !== 'undefined') {
      meta.ref = document.referrer ? new URL(document.referrer).hostname : 'direct';
    }
  } catch {}
  return meta;
}

function createTracker(game, opts = {}) {
  const baseMeta = pageMeta(opts.version);

  function send(event, data = {}) {
    if (!ENDPOINT || typeof navigator === 'undefined') return;
    try {
      const mergedMeta = data.meta && typeof data.meta === 'object'
        ? { ...baseMeta, ...data.meta }
        : baseMeta;
      const payload = JSON.stringify({
        game,
        event,
        sid: SID,
        device: isMobile() ? 'mobile' : 'desktop',
        lang: curLang(),
        pwa: isPwa(),
        ...data,
        meta: mergedMeta,
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon(ENDPOINT, new Blob([payload], { type: 'text/plain' }));
      } else {
        fetch(ENDPOINT, { method: 'POST', body: payload, keepalive: true }).catch(() => {});
      }
    } catch {
      return;
    }
  }

  if (typeof window !== 'undefined') {
    send('page_view', { level: typeof location !== 'undefined' ? location.pathname : '/' });
  }

  return {
    track: send,
  };
}
return { createTracker };
})();
modules.feedback = (() => {
const FEEDBACK_ENDPOINT = 'https://ggerena-game-telemetry.gery-gerena-ae6.workers.dev/feedback';
const COOLDOWN_MS = 15000;

const COPY = {
  es: {
    btn: 'Feedback',
    title: 'Enviar feedback',
    placeholder: '¿Encontraste un bug o tienes una idea para mejorar el juego?',
    privacy: 'Envío anónimo. No incluyas datos personales. Solo se adjuntan sistema, idioma, tamaño de pantalla y datos de la partida.',
    send: 'Enviar',
    sending: 'Enviando…',
    cancel: 'Cerrar',
    ok: '¡Gracias! Tu comentario se envió.',
    tooShort: 'Escribe al menos 3 caracteres.',
    wait: 'Espera unos segundos antes de enviar otro.',
    err: 'No se pudo enviar. Intenta de nuevo.',
  },
  en: {
    btn: 'Feedback',
    title: 'Send feedback',
    placeholder: 'Found a bug or have an idea to improve the game?',
    privacy: 'Anonymous feedback. Do not include personal data. Only OS, language, screen size and game stats are attached.',
    send: 'Send',
    sending: 'Sending…',
    cancel: 'Close',
    ok: 'Thanks! Your feedback was sent.',
    tooShort: 'Please write at least 3 characters.',
    wait: 'Please wait a few seconds before sending again.',
    err: 'Could not send. Please try again.',
  },
  ja: {
    btn: 'ごいけん',
    title: 'ごいけん',
    placeholder: 'バグや アイデアを おしえてください',
    privacy: 'なまえは おくりません。こじんの じょうほうは かかないでください。OS・ことば・がめんの サイズ・ゲームの きろくだけ おくります。',
    send: 'おくる',
    sending: 'おくっています…',
    cancel: 'とじる',
    ok: 'ありがとう！ おくりました。',
    tooShort: '3もじ いじょう かいてください。',
    wait: 'すこし まってから おくってください。',
    err: 'おくれませんでした。もういちど おねがいします。',
  },
};

const SYSTEMS = [
  [/iPhone|iPad|iPod/i, 'iOS'],
  [/Android/i, 'Android'],
  [/Windows/i, 'Windows'],
  [/Mac OS X|Macintosh/i, 'macOS'],
  [/Linux/i, 'Linux'],
];
const POINTER_EVENTS = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend'];

function getLang() {
  const lang = (document.documentElement.lang || 'es').slice(0, 2).toLowerCase();
  return COPY[lang] ? lang : 'es';
}

function detectOS() {
  const found = SYSTEMS.find(([pattern]) => pattern.test(navigator.userAgent || ''));
  return found ? found[1] : 'Other';
}

const roundTen = (value) => Math.max(10, Math.round(value / 10) * 10);
const viewport = () => `${roundTen(window.innerWidth)}x${roundTen(window.innerHeight)}`;

const boxHtml = (version) => `
  <div class="fb-box">
    <div class="fb-head"><h2 id="gg-fb-title"></h2><span id="gg-fb-ver" class="fb-ver">v${version}</span></div>
    <textarea id="gg-fb-text" maxlength="500" rows="4" aria-labelledby="gg-fb-title"></textarea>
    <div class="fb-meta"><a href="https://ggerena.cl/" target="_blank" rel="noopener">ggerena.cl</a><span id="gg-fb-count">0/500</span></div>
    <p id="gg-fb-priv" class="fb-priv"></p>
    <p id="gg-fb-status" class="fb-status" role="status" aria-live="polite"></p>
    <div class="fb-actions">
      <button id="gg-fb-cancel" type="button"></button>
      <button id="gg-fb-send" type="button"></button>
    </div>
  </div>`;

function createPill(version) {
  const pill = document.createElement('button');
  pill.id = 'gg-fb-pill';
  pill.type = 'button';
  pill.className = 'fb-pill';
  pill.innerHTML = `<span aria-hidden="true">💬</span><span>v${version}</span>`;
  return pill;
}

function createBackdrop(version) {
  const backdrop = document.createElement('div');
  backdrop.id = 'gg-fb-backdrop';
  backdrop.className = 'fb-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-labelledby', 'gg-fb-title');
  backdrop.innerHTML = boxHtml(version);
  return backdrop;
}

function setStatus(f, text, kind = '') {
  f.status.textContent = text;
  f.status.className = `fb-status ${kind}`;
}

function syncCopy(f) {
  const copy = COPY[getLang()];
  f.pill.setAttribute('aria-label', `${copy.btn} (v${f.options.version})`);
  f.title.textContent = copy.title;
  f.text.placeholder = copy.placeholder;
  f.priv.textContent = copy.privacy;
  f.cancel.textContent = copy.cancel;
  f.send.textContent = f.sending ? copy.sending : copy.send;
}

const syncCount = (f) => {
  f.count.textContent = `${f.text.value.length}/500`;
};

function openModal(f) {
  f.options.onOpen?.();
  syncCopy(f);
  setStatus(f, '');
  f.backdrop.classList.add('open');
  f.text.focus();
}

function closeModal(f) {
  f.backdrop.classList.remove('open');
  f.pill.focus();
  f.options.onClose?.();
}

function buildPayload(f, message) {
  return JSON.stringify({
    game: f.options.game,
    message,
    os: detectOS(),
    viewport: viewport(),
    lang: getLang(),
    app_version: f.options.version,
    context: f.options.getContext?.() || {},
  });
}

async function post(f, message) {
  const response = await fetch(FEEDBACK_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: buildPayload(f, message),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
}

function setSending(f, value) {
  f.sending = value;
  f.send.disabled = value;
  syncCopy(f);
}

async function submit(f) {
  const copy = COPY[getLang()];
  const message = f.text.value.trim();
  if (message.length < 3) return setStatus(f, copy.tooShort, 'err');
  if (Date.now() - f.lastSentAt < COOLDOWN_MS) return setStatus(f, copy.wait, 'err');
  setSending(f, true);
  try {
    await post(f, message);
    f.lastSentAt = Date.now();
    f.text.value = '';
    syncCount(f);
    setStatus(f, copy.ok, 'ok');
  } catch {
    setStatus(f, copy.err, 'err');
  }
  return setSending(f, false);
}

function onKeydown(f, event) {
  event.stopPropagation();
  if (event.key === 'Escape') closeModal(f);
}

function bind(f) {
  const stop = (event) => event.stopPropagation();
  POINTER_EVENTS.forEach((name) => {
    f.pill.addEventListener(name, stop);
    f.backdrop.addEventListener(name, stop);
  });
  f.backdrop.addEventListener('keyup', stop);
  f.backdrop.addEventListener('keydown', (event) => onKeydown(f, event));
  f.backdrop.addEventListener('click', (event) => {
    if (event.target === f.backdrop) closeModal(f);
  });
  f.pill.addEventListener('click', () => openModal(f));
  f.cancel.addEventListener('click', () => closeModal(f));
  f.send.addEventListener('click', () => submit(f));
  f.text.addEventListener('input', () => syncCount(f));
}

function mountFeedback(options) {
  const pill = createPill(options.version);
  const backdrop = createBackdrop(options.version);
  document.body.append(pill, backdrop);
  const find = (name) => backdrop.querySelector(`#gg-fb-${name}`);
  const f = {
    options,
    pill,
    backdrop,
    title: find('title'),
    text: find('text'),
    count: find('count'),
    priv: find('priv'),
    status: find('status'),
    cancel: find('cancel'),
    send: find('send'),
    lastSentAt: 0,
    sending: false,
  };
  bind(f);
  syncCopy(f);
  return { syncCopy: () => syncCopy(f), isOpen: () => backdrop.classList.contains('open') };
}
return { mountFeedback };
})();
modules.ui = (() => {
const { LANGS, RANK_KANJI, t } = modules.i18n;
const { drawIcon } = modules.scenery;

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

const SOON_DATES = ['29', '30', '31', '1/1'];

function buildSoon(date, index) {
  const item = document.createElement('li');
  item.innerHTML = `
    <b>${date}</b>
    <canvas width="112" height="112" aria-hidden="true"></canvas>
    <span data-i18n="soon${index + 1}"></span>`;
  drawIcon(item.querySelector('canvas'), index);
  return item;
}

function buildLang(lang, onLang) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.lang = lang;
  button.textContent = lang.toUpperCase();
  button.addEventListener('click', () => onLang(lang));
  return button;
}

function buildMenu(onLang) {
  qs('soon').append(...SOON_DATES.map(buildSoon));
  qs('langs').append(...LANGS.map((lang) => buildLang(lang, onLang)));
}

function syncText(lang) {
  document.documentElement.lang = lang;
  document.title = `${t(lang, 'title')} — 2027`;
  document.querySelectorAll('[data-i18n]').forEach((node) => {
    node.textContent = t(lang, node.dataset.i18n);
  });
  document.querySelectorAll('[data-lang]').forEach((node) => {
    node.setAttribute('aria-pressed', String(node.dataset.lang === lang));
  });
  qs('btn-sound').setAttribute('aria-label', t(lang, 'sound'));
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
return { load, save, buildMenu, syncText, syncBest, syncSound, syncResult, setMode, focusOn, onClick };
})();
modules.main = (() => {
const { GAME_ID, VERSION, createGame, rankFor, restartRound, send, steer, tick } = modules.game;
const { pickLayout, render, toScene } = modules.draw;
const { celebrate, createFx, drizzle, hurt, stepFx } = modules.fx;
const { createAudio } = modules.audio;
const { pickLang } = modules.i18n;
const { createTracker } = modules.telemetry;
const { mountFeedback } = modules.feedback;
const ui = modules.ui;

const CARD_DELAY_MS = 1300;
const MAX_FRAME_MS = 100;
const BEST_KEY = 'best-micro';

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
  keys: new Set(),
  result: null,
  layout: null,
  ratio: 1,
  cache: {},
  still: matchMedia('(prefers-reduced-motion: reduce)').matches,
};
const audio = createAudio(app.muted);
const tracker = createTracker(GAME_ID, { version: VERSION });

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
  document.body.dataset.layout = w > h ? 'wide' : 'tall';
}

function start() {
  document.activeElement?.blur();
  audio.unlock();
  app.game = createGame();
  app.fx = createFx();
  app.keys.clear();
  setMode('play');
  audio.startMusic();
  audio.play('round');
  tracker.track('game_start', { level: 1 });
}

function showMenu() {
  audio.stopMusic();
  ui.syncBest(app.lang, app.best);
  setMode('menu');
}

function finish(now) {
  const { score, won, level, elapsed } = app.game;
  const rank = rankFor(won);
  const isRecord = score > app.best;
  app.best = Math.max(app.best, score);
  ui.save(BEST_KEY, app.best);
  app.result = { game: app.game, rank, best: app.best, isRecord };
  app.closedAt = now;
  app.fx = createFx();
  audio.stopMusic();
  audio.play('bell');
  ui.syncResult(app.lang, app.result);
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
    tracker.track(win ? 'micro_win' : 'micro_fail', { level: id });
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
  app.keys.clear();
  restartRound(app.game);
  setMode('play');
}

function sprinkle(now) {
  if (app.still || now < app.confettiAt) return;
  app.confettiAt = now + 70;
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
  const dt = Math.min(MAX_FRAME_MS, now - app.lastFrame);
  app.lastFrame = now;
  UPDATES[app.mode]?.(now, dt);
  if (app.mode !== 'paused') stepFx(app.fx, dt, now);
  const age = app.game.phase === 'result' ? app.game.t : 0;
  render(context, { ...app, now, age });
  requestAnimationFrame(frame);
}

function setLang(value) {
  app.lang = value;
  ui.save('lang', value);
  ui.syncText(value);
  ui.syncBest(value, app.best);
  feedback.syncCopy();
}

function toggleSound(event) {
  app.muted = !app.muted;
  ui.save('muted', app.muted ? 1 : 0);
  audio.setMuted(app.muted);
  ui.syncSound(app.muted);
  event.currentTarget.blur();
}

function pointOf(event) {
  const box = canvas.getBoundingClientRect();
  const scale = app.layout.w / box.width;
  return toScene(app.layout, { x: (event.clientX - box.left) * scale, y: (event.clientY - box.top) * scale });
}

function onPointer(type) {
  return (event) => {
    if (event.isPrimary) act(type, pointOf(event));
  };
}

function onPointerDown(event) {
  if (event.isPrimary && event.button === 0 && !event.target.closest('button')) act('press', pointOf(event));
}

const ARROWS = { ArrowLeft: -1, ArrowRight: 1 };

function onArrow(event, down) {
  if (down) app.keys.add(event.code);
  else app.keys.delete(event.code);
  const axis = [...app.keys].reduce((sum, code) => sum + ARROWS[code], 0);
  if (app.mode === 'play') steer(app.game, axis);
}

function onKey(event) {
  if (app.mode !== 'play') return;
  const down = event.type === 'keydown';
  if (event.code !== 'Space' && !ARROWS[event.code]) return;
  event.preventDefault();
  if (event.repeat) return;
  if (ARROWS[event.code]) onArrow(event, down);
  else act(down ? 'press' : 'release');
}

const feedback = mountFeedback({
  game: GAME_ID,
  version: VERSION,
  getContext: () => ({ dpr: devicePixelRatio, screen: app.mode, score: app.game.score, micro: app.game.micro.id }),
});

function registerWorker() {
  if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return;
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

ui.buildMenu(setLang);
ui.syncText(app.lang);
ui.syncBest(app.lang, app.best);
ui.syncSound(app.muted);
ui.onClick('btn-sound', toggleSound);
ui.onClick('btn-play', start);
ui.onClick('btn-resume', resume);
ui.onClick('btn-pause-menu', showMenu);
ui.onClick('btn-retry', start);
ui.onClick('btn-menu', showMenu);
addEventListener('resize', resize);
addEventListener('pointerdown', onPointerDown);
addEventListener('pointermove', onPointer('move'));
addEventListener('pointerup', onPointer('release'));
addEventListener('pointercancel', onPointer('cancel'));
addEventListener('keydown', onKey);
addEventListener('keyup', onKey);
addEventListener('contextmenu', (event) => event.preventDefault());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
resize();
setMode('menu');
registerWorker();
requestAnimationFrame(frame);
return {  };
})();
})();
