(() => {
'use strict';
const modules = {};
modules['core'] = (() => {
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const lerp = (from, to, k) => from + (to - from) * k;

function hashSeed(text) {
  let hash = 2166136261;
  for (const char of String(text)) hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
  return hash >>> 0;
}

function createRng(seed) {
  let state = hashSeed(seed);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

const between = (rng, min, max) => min + rng() * (max - min);

const sideOf = (rng) => (rng() < 0.5 ? -1 : 1);

function shuffle(list, rng) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const starsUnder = (value, limits) => limits.filter((limit) => value <= limit).length;

const starsOver = (value, limits) => limits.filter((limit) => value >= limit).length;

function settle(s, stars, why) {
  if (s.outcome) return;
  s.outcome = stars > 0 ? 'win' : 'lose';
  s.stars = stars;
  s.why = why;
}

const cue = (s, name) => s.cues.push(name);
return { clamp, lerp, hashSeed, createRng, between, sideOf, shuffle, starsUnder, starsOver, settle, cue };
})();
modules['micro-cuerda'] = (() => {
const { between, cue, settle, starsUnder } = modules['core'];

const WAIT = [[1000, 2000], [1700, 3000], [1900, 3000]];
const FEINT_BEFORE = [850, 1100];
const FEINT_MS = 450;
const LIMITS = [650, 450, 300];
const MIN_REACTION = 120;
const EARLY_TRAVEL = 0.05;
const START_TRAVEL = 0.03;
const FULL_TRAVEL = 0.15;
const PULL_MS = 400;

const PULL_AT = 180;
const PULL_FOR = 200;
const PULL_TRAVEL = 0.19;

function create(level, rng) {
  const [min, max] = WAIT[level - 1];
  const signalAt = between(rng, min, max);
  const feintAt = level === 3 ? signalAt - between(rng, ...FEINT_BEFORE) : null;
  return { signalAt, feintAt, signaled: false, drag: null, startedAt: null };
}

const isFeint = (s) => s.feintAt !== null && s.t >= s.feintAt && s.t < s.feintAt + FEINT_MS;

const isSignal = (s) => s.t >= s.signalAt;

function grade(s, at) {
  const reaction = at - s.signalAt;
  if (reaction < MIN_REACTION) {
    settle(s, 0, 'cuerda_antes');
    return;
  }
  const stars = starsUnder(reaction, LIMITS);
  settle(s, stars, stars ? 'cuerda_ok' : 'cuerda_tarde');
  if (stars) cue(s, 'rope');
}

function press(s, point) {
  if (point) s.drag = { from: point.y, last: point.y };
}

function pull(s, travel) {
  if (travel >= START_TRAVEL && s.startedAt === null) s.startedAt = s.t;
  if (s.startedAt !== null && s.startedAt - s.signalAt < MIN_REACTION) settle(s, 0, 'cuerda_antes');
  else if (travel >= FULL_TRAVEL) grade(s, s.startedAt);
}

function move(s, point) {
  if (!s.drag || !point) return;
  s.drag.last = point.y;
  const travel = point.y - s.drag.from;
  if (isSignal(s)) pull(s, travel);
  else if (travel >= EARLY_TRAVEL) settle(s, 0, 'cuerda_antes');
}

function drop(s) {
  s.drag = null;
  s.startedAt = null;
}

function step(s) {
  if (!isSignal(s)) return;
  if (!s.signaled) {
    s.signaled = true;
    if (s.drag) s.drag.from = s.drag.last;
    cue(s, 'ya');
  }
  const deadline = s.startedAt === null ? s.signalAt + LIMITS[0] : s.startedAt + PULL_MS;
  if (s.t > deadline) settle(s, 0, 'cuerda_tarde');
}

const cuerda = {
  id: 'cuerda',
  limit: 6000,
  create,
  step,
  press,
  move,
  release(s, point) {
    move(s, point);
    drop(s);
  },
  cancel: drop,
  down: (s) => grade(s, s.t),
};
return { PULL_AT, PULL_FOR, PULL_TRAVEL, isFeint, isSignal, cuerda };
})();
modules['micro-emboque'] = (() => {
const { cue, settle, sideOf, starsUnder } = modules['core'];

const EMBOQUE_LIMITS = [25, 15, 7];
const FLIGHT_MS = 450;

const AMPLITUDE = [45, 60, 60];
const SPEED = [1.9, 2.2, 2.2];
const PACES = [1, 1.45, 0.8, 1.3];
const MIN_TRAVEL = 0.12;
const MIN_MS = 80;
const MAX_MS = 400;

const create = (level, rng) => ({ side: sideOf(rng), swing: 0, drag: null, launch: null });

const segment = (s) => Math.floor(s.swing / Math.PI);
const paceAt = (s, index) => (s.level < 3 ? 1 : PACES[index % PACES.length]);

const cupAngle = (s) => s.side * AMPLITUDE[s.level - 1] * Math.cos(s.swing);

function nextPace(s) {
  const late = s.swing / Math.PI - segment(s) > 0.45;
  return late ? paceAt(s, segment(s) + 1) : 1;
}

const msToCenter = (s) => (((segment(s) + 0.5) * Math.PI - s.swing) * 1000) / (SPEED[s.level - 1] * paceAt(s, segment(s)));

function launch(s) {
  if (s.launch) return;
  const angle = cupAngle(s);
  s.launch = { at: s.t, angle, stars: starsUnder(Math.abs(angle), EMBOQUE_LIMITS) };
  s.drag = null;
  s.busy = true;
  cue(s, 'whoosh');
}

function tryFlick(s, point) {
  if (!s.drag || !point) return;
  const held = s.t - s.drag.at;
  if (s.drag.y - point.y >= MIN_TRAVEL && held >= MIN_MS && held <= MAX_MS) launch(s);
}

function step(s, dt) {
  if (!s.launch) {
    s.swing += (SPEED[s.level - 1] * paceAt(s, segment(s)) * dt) / 1000;
    return;
  }
  if (s.t - s.launch.at < FLIGHT_MS) return;
  const { stars } = s.launch;
  cue(s, stars ? 'wood' : 'thud');
  settle(s, stars, stars ? 'emboque_ok' : 'emboque_lado');
}

const emboque = {
  id: 'emboque',
  limit: 7000,
  create,
  step,
  press(s, point) {
    if (point) s.drag = { y: point.y, at: s.t };
  },
  move: tryFlick,
  release(s, point) {
    tryFlick(s, point);
    s.drag = null;
  },
  cancel(s) {
    s.drag = null;
  },
  up: launch,
};
return { EMBOQUE_LIMITS, FLIGHT_MS, cupAngle, nextPace, msToCenter, emboque };
})();
modules['micro-palo'] = (() => {
const { cue, settle, starsOver } = modules['core'];

const PULSE_TOLERANCE = 150;

const FIRST_MS = 1300;
const LEAD_MS = 700;
const TAP_MS = 110;

const BEATS = [425, 375, 500];
const GAPS = [
  [2, 2, 2, 2],
  [2, 2, 4, 2],
  [1, 2, 1, 2],
];
const GOALS = [3, 4, 5];
const SLIP_TOUCHES = 3;
const SLIP_MS = 300;

const beatOf = (level) => BEATS[level - 1];

function create(level) {
  const pulses = [{ at: FIRST_MS, state: '' }];
  for (const gap of GAPS[level - 1]) pulses.push({ at: pulses.at(-1).at + gap * beatOf(level), state: '' });
  return { pulses, score: 0, touches: [], missAt: -9999 };
}

function slipped(s) {
  s.touches = [...s.touches, s.t].slice(-SLIP_TOUCHES);
  return s.touches.length === SLIP_TOUCHES && s.t - s.touches[0] <= SLIP_MS;
}

function press(s) {
  if (slipped(s)) {
    settle(s, 0, 'palo_mal');
    return;
  }
  const pulse = s.pulses.find((one) => !one.state && Math.abs(one.at - s.t) <= PULSE_TOLERANCE);
  if (pulse) pulse.state = 'hit';
  else s.missAt = s.t;
  s.score += pulse ? 1 : -1;
  cue(s, pulse ? 'wood' : 'slip');
}

function step(s) {
  const late = s.pulses.find((one) => !one.state && s.t > one.at + PULSE_TOLERANCE);
  if (late) late.state = 'late';
  if (s.t < s.pulses.at(-1).at + PULSE_TOLERANCE + 60) return;
  const stars = starsOver(s.score, GOALS);
  settle(s, stars, stars ? 'palo_ok' : 'palo_mal');
}

const palo = { id: 'palo', limit: 6500, create, step, press };
return { PULSE_TOLERANCE, FIRST_MS, LEAD_MS, TAP_MS, beatOf, palo };
})();
modules['micro-rayuela'] = (() => {
const { clamp, cue, settle, sideOf, starsUnder } = modules['core'];

const THROW_MS = 600;
const BOX = { side: 0.3, depth: 0.17 };

const LINE_LIMITS = [BOX.depth, 0.09, 0.035];
const PULL_FULL = 0.3;
const SIDE_FULL = 0.25;
const SWAY_MS = 420;
const MIN_POWER = 0.1 / PULL_FULL;
const MAX_POWER = 1.1;
const MIN_AIM_MS = 250;
const RUSHED = 0.35;
const KEY_CHARGE_MS = 1500;
const KEY_SIDE = 0.8;
const SWAY = [0.045, 0.06, 0.08];
const TARGETS = [
  { side: 0, depth: 0.62, slope: 0 },
  { side: 0.35, depth: 0.62, slope: 0 },
  { side: 0.42, depth: 0.78, slope: 0.25 },
];

function create(level, rng) {
  const base = TARGETS[level - 1];
  const sign = sideOf(rng);
  return {
    target: { side: base.side * sign, depth: base.depth, slope: base.slope * sign },
    phase: rng() * Math.PI * 2,
    drag: null,
    charging: false,
    aimAt: 0,
    side: 0,
    power: 0,
    toss: null,
  };
}

const isAiming = (s) => Boolean(s.drag || s.charging) && s.power >= MIN_POWER;

function landing(s) {
  const sway = SWAY[s.level - 1] * Math.sin(s.t / SWAY_MS + s.phase);
  const rushed = s.t - s.aimAt < MIN_AIM_MS;
  return { side: s.side + sway * 0.8, depth: rushed ? s.power * RUSHED : s.power + sway };
}

function msToSteady(s) {
  const period = Math.PI * SWAY_MS;
  const spent = (s.t + s.phase * SWAY_MS) % period;
  return spent > 0 ? period - spent : -spent;
}

const depthError = (target, spot) => spot.depth - target.depth - target.slope * (spot.side - target.side);

function judge(target, spot) {
  if (Math.abs(spot.side - target.side) > BOX.side) return { stars: 0, why: 'rayuela_lado' };
  const error = depthError(target, spot);
  const stars = starsUnder(Math.abs(error), LINE_LIMITS);
  if (stars) return { stars, why: stars === 3 ? 'rayuela_quemada' : 'rayuela_ok' };
  return { stars, why: error > 0 ? 'rayuela_largo' : 'rayuela_corto' };
}

function throwDisc(s) {
  if (s.toss || s.power < MIN_POWER) return;
  const spot = landing(s);
  s.toss = { at: s.t, spot };
  s.busy = true;
  cue(s, 'whoosh');
}

function stopAim(s) {
  s.drag = null;
  s.charging = false;
  s.power = 0;
}

function move(s, point) {
  if (!s.drag || !point || s.toss) return;
  s.power = clamp((point.y - s.drag.y) / PULL_FULL, 0, MAX_POWER);
  s.side = clamp((s.drag.x - point.x) / SIDE_FULL, -1, 1);
}

function chargeByKey(s) {
  const k = ((s.t - s.aimAt) / KEY_CHARGE_MS) % 2;
  s.power = MAX_POWER * (k < 1 ? k : 2 - k);
}

function step(s, dt) {
  if (s.toss) {
    if (s.t - s.toss.at < THROW_MS) return;
    const { stars, why } = judge(s.target, s.toss.spot);
    cue(s, stars ? 'clay' : 'thud');
    settle(s, stars, why);
    return;
  }
  s.side = clamp(s.side + (s.axis * KEY_SIDE * dt) / 1000, -1, 1);
  if (s.charging) chargeByKey(s);
}

const rayuela = {
  id: 'rayuela',
  limit: 8000,
  create,
  step,
  press(s, point) {
    s.aimAt = s.t;
    if (point) s.drag = { x: point.x, y: point.y };
    else s.charging = true;
  },
  move,
  release(s, point) {
    move(s, point);
    throwDisc(s);
    stopAim(s);
  },
  cancel: stopAim,
};
return { THROW_MS, BOX, PULL_FULL, SIDE_FULL, SWAY_MS, isAiming, landing, msToSteady, judge, rayuela };
})();
modules['micro-sacos'] = (() => {
const { clamp, cue, settle, starsOver } = modules['core'];

const JUMPS = 3;
const JUMP_MS = 420;
const SWEET = [600, 850];
const CHARGE_MAX = 1200;
const GOAL = 3.4;

const VALID_MS = 250;
const HOP = 0.15;
const MUD_LOSS = 0.3;
const BOUNCE = 0.92;
const GOALS = [2.25, 2.7, GOAL];
const MUDS = [
  [{ from: 0.5, to: 0.86, patch: [0.58, 0.8] }],
  [{ from: 1.42, to: 1.72, patch: [1.5, 1.64] }],
  [{ from: 0.54, to: 0.86, patch: [0.64, 0.76] }, { from: 2.6, to: 2.8, patch: null }],
];

const create = (level) => ({ muds: MUDS[level - 1], distance: 0, jumps: 0, held: false, charge: 0, jump: null, splashAt: -9999, bounceAt: -9999 });

function jumpPower(ms) {
  if (ms < VALID_MS) return HOP;
  if (ms < SWEET[0]) return 0.4 + (0.6 * (ms - VALID_MS)) / (SWEET[0] - VALID_MS);
  if (ms <= SWEET[1]) return 1;
  return clamp(1 - (ms - SWEET[1]) / 500, 0.3, 1);
}

const chargeMs = (s) => (s.held && !s.jump ? s.charge : 0);

const nextPatch = (s) => s.muds.find(({ patch }) => patch && patch[0] > s.distance && patch[1] < s.distance + 1)?.patch;

function groundAt(s, distance) {
  const mud = s.muds.find(({ from, to }) => distance > from && distance < to);
  if (!mud) return 'dry';
  return mud.patch && distance >= mud.patch[0] && distance <= mud.patch[1] ? 'bounce' : 'mud';
}

function grade(s) {
  const stars = starsOver(s.distance + 1e-9, GOALS);
  settle(s, stars, ['sacos_corto', 'sacos_ok', 'sacos_ok', 'sacos_meta'][stars]);
}

function leap(s, length, bounced) {
  s.jump = { at: s.t, from: s.distance, to: s.distance + length, bounced };
  s.busy = true;
}

function touchDown(s, bounced) {
  const ground = groundAt(s, s.distance);
  if (ground === 'dry') {
    cue(s, 'thud');
    return;
  }
  if (ground === 'bounce' && !bounced) {
    s.bounceAt = s.t;
    leap(s, BOUNCE, true);
    cue(s, 'boing');
    return;
  }
  s.distance -= MUD_LOSS;
  s.splashAt = s.t;
  cue(s, 'splash');
}

function land(s) {
  const { to, bounced } = s.jump;
  s.distance = to;
  s.jump = null;
  s.busy = false;
  if (!bounced) s.jumps += 1;
  touchDown(s, bounced);
  if (s.jumps === JUMPS && !s.jump) grade(s);
}

function step(s, dt) {
  if (s.jump) {
    if (s.t - s.jump.at >= JUMP_MS) land(s);
  } else if (s.held) s.charge += dt;
}

function release(s) {
  if (s.held && !s.jump) {
    leap(s, jumpPower(s.charge), false);
    cue(s, 'whoosh');
  }
  s.held = false;
}

const sacos = {
  id: 'sacos',
  limit: 7000,
  create,
  step,
  press(s) {
    s.held = true;
    s.charge = 0;
  },
  release,
  cancel(s) {
    s.held = false;
  },
  end: grade,
};
return { JUMPS, JUMP_MS, SWEET, CHARGE_MAX, GOAL, jumpPower, chargeMs, nextPatch, groundAt, sacos };
})();
modules['guide'] = (() => {
const { clamp } = modules['core'];
const { PULL_AT, PULL_FOR, PULL_TRAVEL } = modules['micro-cuerda'];
const { msToCenter } = modules['micro-emboque'];
const { TAP_MS } = modules['micro-palo'];
const { PULL_FULL, SIDE_FULL, msToSteady } = modules['micro-rayuela'];
const { jumpPower, nextPatch } = modules['micro-sacos'];

const REST = { x: 0, y: 0, down: false };
const FLICK = { press: 200, start: 180, length: 225, travel: 0.15 };
const AIM = { press: 650, start: 600, length: 350 };
const EDGE = 0.03;

const GUIDES = {
  emboque(s) {
    const wait = msToCenter(s);
    const end = FLICK.start - FLICK.length;
    if (s.launch || wait > FLICK.press || wait < end) return REST;
    return { x: 0, y: -FLICK.travel * clamp((FLICK.start - wait) / FLICK.length, 0, 1), down: true };
  },
  rayuela(s) {
    const wait = msToSteady(s);
    if (s.toss || wait > AIM.press || s.t + wait < AIM.press) return REST;
    const k = clamp((AIM.start - wait) / AIM.length, 0, 1);
    return { x: -s.target.side * SIDE_FULL * k, y: s.target.depth * PULL_FULL * k, down: true };
  },
  cuerda(s) {
    const k = clamp((s.t - s.signalAt - PULL_AT) / PULL_FOR, 0, 1);
    return { x: 0, y: PULL_TRAVEL * k, down: k < 1 };
  },
  palo: (s) => ({ ...REST, down: s.pulses.some(({ at }) => s.t >= at && s.t < at + TAP_MS) }),
  sacos(s) {
    const [from, to] = nextPatch(s) || [];
    return { ...REST, down: Boolean(from) && !s.jump && s.distance + jumpPower(s.charge) < (from + to) / 2 };
  },
  volantin(s) {
    const gate = s.gates.find((one) => !one.state);
    return { ...REST, down: Boolean(gate) && s.y > gate.y + (s.held ? -EDGE : EDGE) };
  },
};

const handAt = (s) => GUIDES[s.id](s);

const ENDS = {
  emboque: () => ({ x: 0, y: -FLICK.travel }),
  rayuela: (s) => ({ x: -s.target.side * SIDE_FULL, y: s.target.depth * PULL_FULL }),
  cuerda: () => ({ x: 0, y: PULL_TRAVEL }),
};

const handEnd = (s) => ENDS[s.id]?.(s);

function createCopycat() {
  let last = REST;
  return (s, emit) => {
    const hand = handAt(s);
    if (hand.down) emit(last.down ? 'move' : 'press', hand);
    else if (last.down) emit('release', last);
    last = hand;
  };
}
return { handAt, handEnd, createCopycat };
})();
modules['micro-volantin'] = (() => {
const { between, clamp, cue, lerp, settle, sideOf, starsOver } = modules['core'];

const GATE_TIMES = [1700, 3050, 4400, 5750];
const GATE_HALF = [0.15, 0.135, 0.12];
const GOALS = [2, 3, 4];
const RISE = -0.62;
const FALL = 0.52;
const REACT = 7;
const CONTROL_MS = 250;
const WARN_MS = 600;
const GUSTS = [
  [],
  [{ from: 3300, to: 3900, push: -0.24 }],
  [{ from: 1900, to: 2500, push: -0.24 }, { from: 3250, to: 3850, push: 0.24 }, { from: 4600, to: 5200, push: -0.24 }],
];

function create(level, rng) {
  const start = sideOf(rng);
  const gates = GATE_TIMES.map((at, i) => {
    const high = start * (i % 2 ? -1 : 1) > 0;
    return { at, y: (high ? 0.27 : 0.73) + between(rng, -0.04, 0.04), half: GATE_HALF[level - 1], state: '' };
  });
  return { gates, gusts: GUSTS[level - 1], y: 0.5, speed: 0, held: false, since: 0, climbed: false, dived: false };
}

const gustNow = (s) => s.gusts.find((gust) => s.t >= gust.from && s.t < gust.to);

const gustSoon = (s) => s.gusts.find((gust) => s.t >= gust.from - WARN_MS && s.t < gust.from);

const holding = (s) => Math.min(1, (s.t - s.since) / CONTROL_MS);

const climbDone = (s) => (s.climbed ? 1 : Number(s.held) * holding(s));

const diveDone = (s) => (s.dived ? 1 : Number(s.climbed && !s.held) * holding(s));

function verdict(s, crossed) {
  if (!s.climbed) return [0, 'volantin_subida'];
  if (!s.dived) return [0, 'volantin_bajada'];
  const stars = starsOver(crossed, GOALS);
  return [stars, stars ? 'volantin_ok' : 'volantin_aros'];
}

function trackControl(s) {
  if (s.t - s.since < CONTROL_MS) return;
  if (s.held) s.climbed = true;
  else if (s.climbed) s.dived = true;
}

function fly(s, dt) {
  const seconds = dt / 1000;
  const push = gustNow(s)?.push || 0;
  s.speed = lerp(s.speed, (s.held ? RISE : FALL) + push, Math.min(1, REACT * seconds));
  s.y = clamp(s.y + s.speed * seconds, 0.03, 0.97);
}

function crossGates(s) {
  const gate = s.gates.find((one) => !one.state && s.t >= one.at);
  if (!gate) return;
  gate.state = Math.abs(s.y - gate.y) <= gate.half ? 'hit' : 'late';
  cue(s, gate.state === 'hit' ? 'chime' : 'slip');
}

function step(s, dt) {
  trackControl(s);
  fly(s, dt);
  crossGates(s);
  if (!s.gates.at(-1).state) return;
  const crossed = s.gates.filter((gate) => gate.state === 'hit').length;
  settle(s, ...verdict(s, crossed));
}

function hold(s, held) {
  if (s.held === held) return;
  s.held = held;
  s.since = s.t;
  if (held) cue(s, 'wind');
}

const volantin = {
  id: 'volantin',
  limit: 6500,
  freeTaps: true,
  create,
  step,
  press: (s) => hold(s, true),
  release: (s) => hold(s, false),
  cancel: (s) => hold(s, false),
};
return { gustNow, gustSoon, climbDone, diveDone, volantin };
})();
modules['micros'] = (() => {
const { settle } = modules['core'];
const { emboque } = modules['micro-emboque'];
const { sacos } = modules['micro-sacos'];
const { rayuela } = modules['micro-rayuela'];
const { palo } = modules['micro-palo'];
const { volantin } = modules['micro-volantin'];
const { cuerda } = modules['micro-cuerda'];

const MICROS = { emboque, sacos, rayuela, palo, volantin, cuerda };

const MICRO_IDS = Object.keys(MICROS);

const limitOf = (s) => MICROS[s.id].limit;

const allowsTaps = (s) => Boolean(MICROS[s.id].freeTaps);

function createMicro(id, level, rng) {
  return { id, level, t: 0, axis: 0, busy: false, cues: [], outcome: null, stars: 0, why: '', ...MICROS[id].create(level, rng) };
}

function stepMicro(s, dt) {
  s.t += dt;
  MICROS[s.id].step(s, dt);
}

function sendMicro(s, type, point) {
  if (!s.outcome) MICROS[s.id][type]?.(s, point);
}

function endMicro(s) {
  MICROS[s.id].end?.(s);
  settle(s, 0, 'tiempo');
}
return { MICRO_IDS, limitOf, allowsTaps, createMicro, stepMicro, sendMicro, endMicro };
})();
modules['demo'] = (() => {
const { createCopycat } = modules['guide'];
const { FIRST_MS, beatOf } = modules['micro-palo'];
const { SWAY_MS } = modules['micro-rayuela'];
const { sendMicro, stepMicro } = modules['micros'];

const FAR_MS = 9999;
const THROW_AT = 700;
const SIGNAL_AT = 400;
const PALO_BEATS = [[4], [6, 4], [4, 3]];

const SETUPS = {
  emboque: () => ({}),
  sacos: ({ level }) => (level === 2 ? { distance: 1, jumps: 1 } : {}),
  rayuela: () => ({ phase: -THROW_AT / SWAY_MS }),
  palo({ level }, length) {
    const times = PALO_BEATS[level - 1].map((beats) => length + FIRST_MS - beats * beatOf(level));
    return { pulses: [...times, FAR_MS].map((at) => ({ at, state: '' })) };
  },
  volantin({ gates }) {
    const [{ y, half }] = gates;
    const spots = [[750, y > 0.5 ? 0.7 : 0.3], [1350, 0.5], [FAR_MS, 0.5]];
    return { gusts: [], gates: spots.map(([at, spot]) => ({ at, y: spot, half, state: '' })) };
  },
  cuerda: () => ({ signalAt: SIGNAL_AT, feintAt: null }),
};

function createDemo(micro, length) {
  const s = structuredClone(micro);
  return { micro: Object.assign(s, SETUPS[s.id](s, length)), copy: createCopycat(), after: 0 };
}

function stepDemo(demo, dt) {
  const { micro, copy } = demo;
  if (micro.outcome) {
    demo.after += dt;
    return;
  }
  stepMicro(micro, dt);
  copy(micro, (type, point) => sendMicro(micro, type, point));
  micro.cues = [];
}
return { createDemo, stepDemo };
})();
modules['game'] = (() => {
const { createRng, settle, shuffle } = modules['core'];
const { createDemo, stepDemo } = modules['demo'];
const { FIRST_MS, beatOf } = modules['micro-palo'];
const { MICRO_IDS, allowsTaps, createMicro, endMicro, limitOf, sendMicro, stepMicro } = modules['micros'];

const GAME_ID = 'fonda-18';
const VERSION = '0.1.4';
const MAX_STARS = 18;
const DEMO_MS = 1400;
const FREEZE_MS = 950;

const STEP_MS = 16;
const MASH_TOUCHES = 4;
const MASH_MS = 900;
const TOUCHES = new Set(['press', 'up', 'down']);

const chileDate = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);

function dailyPlan(date) {
  const rng = createRng(`fonda-18:${date}`);
  const levels = shuffle([1, 1, 2, 2, 3, 3], rng);
  return shuffle(MICRO_IDS, rng).map((id, i) => ({ id, level: levels[i] }));
}

const PLANS = {
  circuito: ({ level }) => MICRO_IDS.map((id) => ({ id, level })),
  diario: ({ date }) => dailyPlan(date),
  libre: ({ id, level }) => [{ id, level }],
};

const planFor = (spec) => PLANS[spec.mode](spec);

const seedOf = (spec) => (spec.mode === 'diario' ? spec.date : spec.seed);

function recordKey({ mode, level, id, date }) {
  if (mode === 'diario') return `diario-${date}`;
  return mode === 'libre' ? `libre-${id}-n${level}` : `circuito-n${level}`;
}

function startRound(g, salt = '') {
  const { id, level } = g.plan[g.index];
  g.micro = createMicro(id, level, createRng(`${seedOf(g.spec)}:${g.index}${salt}`));
  g.demo = createDemo(g.micro, DEMO_MS);
  g.phase = 'demo';
  g.t = 0;
  g.gesture = false;
  g.acted = false;
  g.touches = [];
  return [{ type: 'round', id }];
}

function createGame(spec) {
  const g = { spec, plan: planFor(spec), index: 0, spent: 0, results: [], elapsed: 0 };
  startRound(g);
  return g;
}

const totalStars = (g) => g.results.reduce((sum, result) => sum + result.stars, 0);

const maxStars = (g) => g.plan.length * 3;

function restartRound(g) {
  if (g.phase !== 'demo' && g.phase !== 'act') return;
  startRound(g, `:${Math.random()}`);
}

const CLOCKS = { demo: (g) => g.t - DEMO_MS, act: (g) => g.t, freeze: (g) => g.spent + g.t };

function rhythmOf(g) {
  if (g.micro.id !== 'palo' || !CLOCKS[g.phase]) return null;
  return { beat: beatOf(g.micro.level), wait: FIRST_MS - CLOCKS[g.phase](g) };
}

function closeRound(g) {
  const { id, level, stars, why } = g.micro;
  g.results.push({ id, level, stars, why });
  g.phase = 'freeze';
  g.spent = g.t;
  g.t = 0;
  return [{ type: 'result', id, level, stars, why }];
}

function drain(g) {
  const events = g.micro.cues.map((name) => ({ type: 'cue', name }));
  g.micro.cues = [];
  return g.micro.outcome ? [...events, ...closeRound(g)] : events;
}

function nextRound(g) {
  if (g.index + 1 < g.plan.length) {
    g.index += 1;
    return startRound(g);
  }
  g.phase = 'over';
  return [{ type: 'over' }];
}

const ADVANCE = {
  demo(g, dt) {
    stepDemo(g.demo, dt);
    if (g.t < DEMO_MS) return [];
    g.phase = 'act';
    g.t = 0;
    return [{ type: 'go' }];
  },
  act(g, dt) {
    stepMicro(g.micro, dt);
    if (g.t >= limitOf(g.micro) && !g.micro.busy) endMicro(g.micro);
    return drain(g);
  },
  freeze: (g) => (g.t < FREEZE_MS ? [] : nextRound(g)),
  over: () => [],
};

function tick(g, dt) {
  const events = [];
  for (let left = dt; left > 0; left -= STEP_MS) {
    const step = Math.min(left, STEP_MS);
    g.t += step;
    g.elapsed += step;
    events.push(...ADVANCE[g.phase](g, step));
  }
  return events;
}

function isMashing(g) {
  g.touches = [...g.touches, g.t].slice(-MASH_TOUCHES);
  return !allowsTaps(g.micro) && g.touches.length === MASH_TOUCHES && g.t - g.touches[0] < MASH_MS;
}

function touch(g) {
  g.gesture = true;
  g.acted = true;
  if (isMashing(g)) settle(g.micro, 0, 'machaque');
}

function send(g, type, point) {
  if (g.phase !== 'act') return [];
  if (TOUCHES.has(type)) touch(g);
  else if (!g.gesture) return [];
  sendMicro(g.micro, type, point);
  if (type === 'release' || type === 'cancel') g.gesture = false;
  return drain(g);
}

function steer(g, axis) {
  if (g.phase !== 'act') return;
  g.micro.axis = axis;
  if (axis) g.acted = true;
}
return { GAME_ID, VERSION, MAX_STARS, DEMO_MS, FREEZE_MS, chileDate, planFor, recordKey, createGame, totalStars, maxStars, restartRound, rhythmOf, tick, send, steer };
})();
modules['audio'] = (() => {
const midi = (note) => 440 * 2 ** ((note - 69) / 12);
const STEP_S = 0.155;
const DRIFT_S = 0.04;
const LOOKAHEAD_S = 0.3;
const VOLUME = 0.75;
const BARS = [
  { bass: 48, chord: [60, 64, 67] },
  { bass: 48, chord: [60, 64, 67] },
  { bass: 43, chord: [59, 62, 65] },
  { bass: 43, chord: [59, 62, 67] },
  { bass: 43, chord: [59, 65, 67] },
  { bass: 43, chord: [59, 62, 65] },
  { bass: 48, chord: [60, 64, 67] },
  { bass: 48, chord: [60, 64, 72] },
];
const TUNE = [
  76, 0, 79, 76, 0, 72, 72, 74, 76, 79, 0, 0,
  77, 0, 74, 71, 0, 74, 77, 76, 74, 71, 0, 0,
  74, 0, 77, 79, 0, 77, 74, 71, 74, 77, 0, 0,
  76, 74, 72, 76, 0, 79, 72, 0, 0, 0, 0, 0,
];
const STRUM = new Set([0, 2, 3, 5]);
const CLAP = new Set([2, 4]);

function makeNoise(ctx) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function envelope(a, { at, peak, length, attack = 0.005 }) {
  const gain = a.ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  gain.connect(a.master);
  return gain;
}

function tone(a, { type = 'triangle', from, to = from, ...env }) {
  const osc = a.ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, env.at);
  osc.frequency.exponentialRampToValueAtTime(to, env.at + env.length);
  osc.connect(envelope(a, env));
  osc.start(env.at);
  osc.stop(env.at + env.length + 0.02);
}

function noise(a, { type = 'lowpass', frequency, sweep = frequency, ...env }) {
  const source = a.ctx.createBufferSource();
  const filter = a.ctx.createBiquadFilter();
  source.buffer = a.noise;
  filter.type = type;
  filter.frequency.setValueAtTime(frequency, env.at);
  filter.frequency.exponentialRampToValueAtTime(sweep, env.at + env.length);
  source.connect(filter);
  filter.connect(envelope(a, env));
  source.start(env.at);
  source.stop(env.at + env.length + 0.02);
}

function wood(a, at, pitch, peak = 0.5) {
  tone(a, { from: pitch, to: pitch * 0.7, at, length: 0.09, peak });
  noise(a, { type: 'bandpass', frequency: pitch * 2, at, length: 0.04, peak: peak * 0.5 });
}

const clap = (a, at, peak) => noise(a, { type: 'bandpass', frequency: 1500, at, length: 0.07, peak });

const bell = (a, at, note) => tone(a, { type: 'sine', from: midi(note), at, length: 0.6, peak: 0.25 });

const SOUNDS = {
  round(a, at) {
    wood(a, at, 520);
    wood(a, at + 0.14, 520);
    wood(a, at + 0.28, 900, 0.6);
  },
  ya(a, at) {
    wood(a, at, 1100, 0.8);
    bell(a, at, 84);
  },
  wood: (a, at) => wood(a, at, 640, 0.6),
  thud: (a, at) => tone(a, { from: 140, to: 55, at, length: 0.16, peak: 0.6 }),
  clay(a, at) {
    tone(a, { from: 180, to: 60, at, length: 0.18, peak: 0.7 });
    noise(a, { frequency: 500, at, length: 0.16, peak: 0.5 });
  },
  boing: (a, at) => tone(a, { from: 170, to: 620, at, length: 0.28, peak: 0.5 }),
  splash: (a, at) => noise(a, { type: 'bandpass', frequency: 1800, sweep: 500, at, length: 0.25, peak: 0.45 }),
  whoosh: (a, at) => noise(a, { type: 'bandpass', frequency: 500, sweep: 1900, at, length: 0.22, peak: 0.35, attack: 0.05 }),
  wind: (a, at) => noise(a, { type: 'bandpass', frequency: 350, sweep: 800, at, length: 0.4, peak: 0.18, attack: 0.12 }),
  rope: (a, at) => tone(a, { type: 'sawtooth', from: 90, to: 210, at, length: 0.25, peak: 0.22, attack: 0.04 }),
  slip: (a, at) => tone(a, { from: 420, to: 170, at, length: 0.2, peak: 0.28 }),
  chime: (a, at) => bell(a, at, 88),
  stars(a, at, count) {
    [76, 79, 84].slice(0, count).forEach((note, i) => bell(a, at + i * 0.11, note));
  },
  fail(a, at) {
    tone(a, { from: 300, to: 220, at, length: 0.16, peak: 0.3 });
    tone(a, { from: 220, to: 130, at: at + 0.16, length: 0.26, peak: 0.3 });
  },
  party(a, at) {
    [72, 76, 79, 84].forEach((note, i) => bell(a, at + i * 0.12, note));
    for (let i = 0; i < 12; i += 1) clap(a, at + 0.4 + i * 0.12, 0.3);
  },
};

function playStep(a, step, at) {
  const beat = step % 6;
  const bar = BARS[Math.floor(step / 6) % BARS.length];
  const note = TUNE[step % TUNE.length];
  if (beat % 3 === 0) tone(a, { from: midi(bar.bass + (beat ? 7 : 0)), at, length: 0.3, peak: 0.2 });
  if (STRUM.has(beat)) bar.chord.forEach((one, i) => tone(a, { from: midi(one), at: at + i * 0.012, length: 0.2, peak: 0.05 }));
  if (CLAP.has(beat)) clap(a, at, 0.07);
  noise(a, { type: 'highpass', frequency: 6000, at, length: 0.04, peak: beat % 3 ? 0.025 : 0.06 });
  if (note) tone(a, { from: midi(note), at, length: 0.26, peak: 0.09 });
}

const wrap = (step) => ((step % TUNE.length) + TUNE.length) % TUNE.length;

function skipTo(a, time) {
  const missed = Math.max(0, Math.ceil((time - a.nextAt) / a.stepS));
  a.nextAt += missed * a.stepS;
  a.step = wrap(a.step + missed);
}

function alignMusic(a, anchor, stepS) {
  if (a.stepS === stepS && Math.abs(anchor - a.anchor) < DRIFT_S) return;
  const ahead = Math.ceil((a.nextAt - anchor) / stepS);
  Object.assign(a, { anchor, stepS, nextAt: anchor + ahead * stepS, step: wrap(ahead) });
}

const freeMusic = (a) => Object.assign(a, { anchor: Infinity, stepS: STEP_S });

function schedule(a) {
  if (a.ctx.state !== 'running') return;
  skipTo(a, a.ctx.currentTime);
  while (a.nextAt < a.ctx.currentTime + LOOKAHEAD_S) {
    playStep(a, a.step, a.nextAt);
    a.step += 1;
    a.nextAt += a.stepS;
  }
}

function openContext(a) {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  a.ctx = new Context();
  a.master = a.ctx.createGain();
  a.master.gain.value = a.muted ? 0 : VOLUME;
  a.master.connect(a.ctx.destination);
  a.noise = makeNoise(a.ctx);
}

const RESUMABLE = new Set(['suspended', 'interrupted']);

function resumeContext(ctx) {
  if (!ctx || !RESUMABLE.has(ctx.state)) return false;
  ctx.resume().catch(() => {});
  return true;
}

function createAudio(muted) {
  const a = { ctx: null, muted, timer: 0, step: 0, nextAt: 0, anchor: Infinity, stepS: STEP_S };

  function stopMusic() {
    clearInterval(a.timer);
    a.timer = 0;
  }

  return {
    unlock() {
      if (!a.ctx) openContext(a);
      resumeContext(a.ctx);
    },
    setMuted(value) {
      a.muted = value;
      if (a.ctx) a.master.gain.value = value ? 0 : VOLUME;
    },
    play(name, value) {
      if (a.ctx?.state === 'running') SOUNDS[name](a, a.ctx.currentTime, value);
    },
    follow(rhythm) {
      if (!a.ctx) return;
      if (rhythm) alignMusic(a, a.ctx.currentTime + rhythm.wait / 1000, rhythm.beat / 3000);
      else freeMusic(a);
    },
    startMusic() {
      stopMusic();
      if (!a.ctx) return;
      freeMusic(a);
      a.step = 0;
      a.nextAt = a.ctx.currentTime;
      a.timer = setInterval(() => schedule(a), 100);
    },
    stopMusic,
  };
}
return { alignMusic, resumeContext, createAudio };
})();
modules['art'] = (() => {
const SKY = '#FFBE91';
const GOLDEN = '#FFD477';
const RANGE = '#79669D';
const EARTH = '#BC7048';
const RED = '#D93645';
const BLUE = '#2455A6';
const CREAM = '#FFF6DE';
const INK = '#30233F';
const TARGET = '#FFDF44';
const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function shape(c, fill, path, line = 4) {
  c.beginPath();
  path();
  c.fillStyle = fill;
  c.fill();
  if (!line) return;
  c.strokeStyle = INK;
  c.lineWidth = line;
  c.stroke();
}

function curve(c, color, width, path) {
  c.beginPath();
  path();
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

function at(c, { x = 0, y = 0, r = 0, s = 1 }, paint) {
  c.save();
  c.translate(x, y);
  c.rotate(r);
  c.scale(s, s);
  paint();
  c.restore();
}

function poly(c, points) {
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}

function route(c, points) {
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
}

const oval = (c, fill, [x, y, rx, ry = rx], line = 4) => shape(c, fill, () => c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2), line);

const ring = (c, color, width, [x, y, r]) => curve(c, color, width, () => c.arc(x, y, r, 0, Math.PI * 2));

function label(c, text, { x, y, size, color = INK, align = 'center', width, outline = 0 }) {
  c.font = `900 ${size}px ${FONT}`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  if (outline) {
    c.strokeStyle = INK;
    c.lineWidth = outline;
    c.strokeText(text, x, y, width);
  }
  c.fillStyle = color;
  c.fillText(text, x, y, width);
}

function starPath(c, radius) {
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const r = i % 2 ? radius * 0.45 : radius;
    return [Math.cos(angle) * r, Math.sin(angle) * r];
  });
  poly(c, points);
}

const star = (c, { x, y, size, color = TARGET, line = 4 }) => at(c, { x, y }, () => shape(c, color, () => starPath(c, size), line));

function flag(c, { x, y, w = 48 }) {
  const h = w * 0.66;
  at(c, { x, y }, () => {
    shape(c, CREAM, () => c.rect(0, 0, w, h / 2), 0);
    shape(c, RED, () => c.rect(0, h / 2, w, h / 2), 0);
    shape(c, BLUE, () => c.rect(0, 0, w / 3, h / 2), 0);
    star(c, { x: w / 6, y: h / 4, size: w / 9, color: CREAM, line: 0 });
    curve(c, INK, 3, () => c.rect(0, 0, w, h));
  });
}
return { SKY, GOLDEN, RANGE, EARTH, RED, BLUE, CREAM, INK, TARGET, FONT, shape, curve, at, poly, route, oval, ring, label, starPath, star, flag };
})();
modules['fx'] = (() => {
const { BLUE, CREAM, RED, TARGET, at, shape } = modules['art'];

const COLORS = [RED, CREAM, BLUE, TARGET];
const MAX = 140;
const rand = (min, max) => min + Math.random() * (max - min);

const createFx = () => ({ bits: [], rainAt: 0 });

function add(fx, bit) {
  if (fx.bits.length >= MAX) return;
  fx.bits.push({ age: 0, life: 1200, spin: rand(-6, 6), size: rand(6, 11), color: COLORS[Math.floor(rand(0, COLORS.length))], ...bit });
}

function burst(fx, { x, y }, count) {
  for (let i = 0; i < count; i += 1) add(fx, { x, y, vx: rand(-260, 260), vy: rand(-420, -120) });
}

function rain(fx, width, now) {
  if (now < fx.rainAt) return;
  fx.rainAt = now + 80;
  add(fx, { x: rand(0, width), y: -10, vx: rand(-20, 20), vy: rand(60, 120), life: 3200 });
}

function move(bit, dt) {
  const seconds = dt / 1000;
  bit.age += dt;
  bit.vy += 380 * seconds * (bit.life > 2000 ? 0.1 : 1);
  bit.x += bit.vx * seconds;
  bit.y += bit.vy * seconds;
}

function stepFx(fx, dt) {
  fx.bits.forEach((bit) => move(bit, dt));
  fx.bits = fx.bits.filter((bit) => bit.age < bit.life);
}

function drawFx(c, fx) {
  fx.bits.forEach((bit) => {
    at(c, { x: bit.x, y: bit.y, r: (bit.spin * bit.age) / 1000 }, () => {
      shape(c, bit.color, () => c.rect(-bit.size / 2, -bit.size / 3, bit.size, bit.size * 0.66), 1);
    });
  });
}
return { createFx, burst, rain, stepFx, drawFx };
})();
modules['input'] = (() => {
const KEYS = { Space: ['press', 'release'], ArrowUp: ['up'], ArrowDown: ['down'] };
const AXES = { ArrowLeft: -1, ArrowRight: 1 };

function capture(canvas, id) {
  try {
    canvas.setPointerCapture(id);
  } catch {
    return false;
  }
  return true;
}

function mountPointer({ canvas, win, pointOf, isPlaying, act }) {
  let active = null;

  const finish = (type) => (event) => {
    if (event.pointerId !== active) return;
    active = null;
    act(type, type === 'release' ? pointOf(event) : null);
  };

  canvas.addEventListener('pointerdown', (event) => {
    if (active !== null || event.button > 0 || !isPlaying()) return;
    event.preventDefault();
    active = event.pointerId;
    capture(canvas, active);
    act('press', pointOf(event));
  });
  win.addEventListener('pointermove', (event) => {
    if (event.pointerId === active) act('move', pointOf(event));
  }, { capture: true });
  win.addEventListener('pointerup', finish('release'), { capture: true });
  win.addEventListener('pointercancel', finish('cancel'), { capture: true });
  canvas.addEventListener('lostpointercapture', finish('cancel'));

  return () => { active = null; };
}

function mountKeys({ win, isPlaying, act, steer, pause }) {
  const held = new Set();

  function onAxis(code, down) {
    if (down) held.add(code);
    else held.delete(code);
    steer([...held].reduce((sum, key) => sum + AXES[key], 0));
  }

  function onAction(code, down) {
    const type = KEYS[code][down ? 0 : 1];
    if (type) act(type, null);
  }

  function onKey(event) {
    if (!isPlaying()) return;
    const { code, repeat, type } = event;
    const down = type === 'keydown';
    if (code === 'Escape' && down) pause();
    if (!KEYS[code] && !AXES[code]) return;
    event.preventDefault();
    if (repeat) return;
    if (AXES[code]) onAxis(code, down);
    else onAction(code, down);
  }

  win.addEventListener('keydown', onKey);
  win.addEventListener('keyup', onKey);
  return () => held.clear();
}

function mountInput(options) {
  const { win, doc, act, steer, pause } = options;
  const resetPointer = mountPointer(options);
  const resetKeys = mountKeys(options);

  function clear() {
    resetPointer();
    resetKeys();
    act('cancel', null);
    steer(0);
  }

  function leave() {
    clear();
    pause();
  }

  win.addEventListener('blur', leave);
  win.addEventListener('pagehide', leave);
  doc.addEventListener('visibilitychange', () => {
    if (doc.hidden) leave();
  });
  doc.addEventListener('contextmenu', (event) => event.preventDefault());
  return { clear };
}
return { mountInput };
})();
modules['install'] = (() => {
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
  const bar = document.createElement('div');
  bar.id = 'pwa-update-banner';
  bar.className = 'pwa-update';
  bar.setAttribute('role', 'status');
  const label = document.createElement('span');
  label.textContent = '✨ Nueva versión';
  bar.append(label, makeBtn('pwa-update-btn', 'Actualizar', onReload), makeBtn('pwa-update-close', '✕', () => bar.remove(), 'Cerrar'));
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
modules['copy'] = (() => {
const MICRO_COPY = {
  emboque: { name: 'El Emboque', icon: '🪀', order: '¡Dale pa’ arriba!', hint: 'Desliza ↑ cuando quede sobre el palito', pad: 'DESLIZA ↑', alpha: 0.22, key: 'Tecla ↑' },
  sacos: { name: 'Carrera de Sacos', icon: '🏁', order: '¡Carga y salta!', hint: 'Suelta en amarillo o arriésgate al rebote', pad: 'MANTÉN Y SUELTA', alpha: 0.55, key: 'Mantén Espacio' },
  rayuela: { name: 'La Rayuela', icon: '🥏', order: '¡Apunta y suelta!', hint: 'Arrastra ↓ hasta apuntar a la línea y suelta', pad: 'ARRASTRA ↓ Y SUELTA', alpha: 0, key: '← → y mantén Espacio' },
  palo: { name: 'El Palo Ensebado', icon: '🪵', order: '¡Sigue el ritmo!', hint: 'Toca justo cuando los anillos se junten', pad: 'TOCA AL RITMO', alpha: 0.55, key: 'Espacio' },
  volantin: { name: 'El Volantín', icon: '🪁', order: '¡Cruza los aros!', hint: 'Sube y baja para cruzar 2 aros o más', pad: 'MANTÉN: SUBE · SUELTA: BAJA', alpha: 0.55, key: 'Mantén Espacio' },
  cuerda: { name: 'Tirar la Cuerda', icon: '🪢', order: '¡Tira al YA!', hint: 'Espera el ¡YA! y desliza ↓ rápido', pad: 'ESPERA', padGo: '¡DESLIZA ↓!', alpha: 0.22, key: 'Tecla ↓' },
};

const WHY = {
  emboque_ok: '¡Entró justo!',
  emboque_lado: 'Se fue al lado',
  sacos_meta: '¡Llegaste a la meta!',
  sacos_ok: '¡Casi! Usa el rebote',
  sacos_corto: 'Te faltó impulso',
  rayuela_quemada: '¡Quemada!',
  rayuela_ok: '¡Dentro del cajón!',
  rayuela_largo: 'Te pasaste',
  rayuela_corto: 'Quedaste corto',
  rayuela_lado: 'Se fue al lado',
  palo_ok: '¡Arriba!',
  palo_mal: 'Te resbalaste',
  volantin_ok: '¡Buen vuelo!',
  volantin_subida: 'Faltó mantener para subir',
  volantin_bajada: 'Faltó soltar para bajar',
  volantin_aros: 'Cruza al menos 2 aros',
  cuerda_ok: '¡Ganamos!',
  cuerda_antes: 'Te adelantaste',
  cuerda_tarde: 'Muy tarde',
  machaque: '¡Con calma, sin machacar!',
  tiempo: 'Se acabó el tiempo',
};

const PRAISE = [
  [18, '¡Campeón de la fonda!'],
  [14, '¡Tremendo dieciochero!'],
  [9, '¡Buena, vas prendiendo!'],
  [0, '¡La fonda recién empieza!'],
];

const praiseFor = (stars, max) => PRAISE.find(([min]) => (stars / max) * 18 >= min)[1];

const starText = (stars) => '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
return { MICRO_COPY, WHY, praiseFor, starText };
})();
modules['gesture'] = (() => {
const { CREAM, INK, TARGET, at, curve, poly, ring, route, shape } = modules['art'];
const { handAt, handEnd } = modules['guide'];
const { LEAD_MS } = modules['micro-palo'];

const UNIT = 640;
const ANCHORS = { emboque: [195, 296], rayuela: [195, 296], cuerda: [195, 242] };

function hand(c, x, y) {
  at(c, { x, y, s: 0.95 }, () => shape(c, CREAM, () => {
    c.moveTo(-9, 0);
    c.quadraticCurveTo(0, -12, 9, 0);
    c.lineTo(9, 26);
    c.lineTo(30, 32);
    c.quadraticCurveTo(38, 40, 32, 62);
    c.lineTo(-10, 62);
    c.quadraticCurveTo(-28, 48, -24, 34);
    c.lineTo(-9, 40);
    c.closePath();
  }));
}

function arrow(c, x, y) {
  const line = [[0, 0], [0, Math.hypot(x, y) - 20]];
  at(c, { r: Math.atan2(-x, y) }, () => {
    curve(c, INK, 15, () => route(c, line));
    curve(c, TARGET, 8, () => route(c, line));
    shape(c, TARGET, () => poly(c, [[-15, line[1][1]], [15, line[1][1]], [0, line[1][1] + 20]]));
  });
}

function holdRing(c, k, down) {
  ring(c, INK, 15, [0, 0, 30]);
  curve(c, TARGET, 9, () => c.arc(0, 0, 30, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2));
  hand(c, 0, down ? 4 : 20);
}

function loopRing(c, now) {
  const k = Math.min(1, (now % 1000) / 700);
  holdRing(c, k, k < 1);
}

function tapRing(c, s) {
  const next = s.pulses.find(({ at: time }) => time >= s.t);
  const wait = next ? (next.at - s.t) / LEAD_MS : 1;
  const { down } = handAt(s);
  ring(c, INK, 12, [0, 0, 26]);
  ring(c, down ? TARGET : CREAM, 6, [0, 0, 26]);
  if (wait < 1) ring(c, TARGET, 7, [0, 0, 26 + wait * 34]);
  hand(c, 0, down ? 2 : 18);
}

function drawPadGesture(c, s, { now, demo }) {
  if (ANCHORS[s.id]) return;
  if (s.id === 'palo') tapRing(c, s);
  else if (demo) holdRing(c, Number(handAt(s).down), handAt(s).down);
  else loopRing(c, now);
}

function drawObjectGesture(c, s, { w, sceneS, sceneY }) {
  const anchor = ANCHORS[s.id];
  if (!anchor || s.outcome) return;
  const { x, y, down } = handAt(s);
  const end = handEnd(s);
  at(c, { x: w / 2 + (anchor[0] - 195) * sceneS, y: sceneY + anchor[1] * sceneS }, () => {
    if (s.id !== 'cuerda' || s.signaled) arrow(c, end.x * UNIT, end.y * UNIT);
    if (down) ring(c, TARGET, 5, [x * UNIT, y * UNIT, 17]);
    hand(c, x * UNIT, y * UNIT + (down ? 0 : 14));
  });
}
return { drawPadGesture, drawObjectGesture };
})();
modules['hud'] = (() => {
const { CREAM, INK, RED, TARGET, at, label, shape, star } = modules['art'];
const { MICRO_COPY, WHY } = modules['copy'];
const { maxStars, totalStars } = modules['game'];
const { drawObjectGesture, drawPadGesture } = modules['gesture'];
const { limitOf } = modules['micros'];

const ORANGE = '#F07A1E';
const PILL = '#FFF9DB';

function drawScore(c, { game }) {
  const { level } = game.plan[game.index];
  shape(c, CREAM, () => c.roundRect(10, 32, 200, 36, 14));
  label(c, `${game.index + 1}/${game.plan.length}`, { x: 22, y: 51, size: 18, align: 'left' });
  shape(c, [TARGET, ORANGE, RED][level - 1], () => c.roundRect(66, 38, 42, 24, 9), 3);
  label(c, `N${level}`, { x: 87, y: 51, size: 16, color: level === 3 ? CREAM : INK });
  star(c, { x: 128, y: 50, size: 12, line: 3 });
  label(c, `${totalStars(game)}/${maxStars(game)}`, { x: 146, y: 51, size: 18, align: 'left' });
}

function drawOrder(c, { w, game, still }) {
  const { order, hint } = MICRO_COPY[game.micro.id];
  const pop = still || game.phase !== 'demo' ? 1 : 1 + 0.4 * Math.max(0, 1 - game.t / 180);
  const pw = Math.min(366, w - 24);
  at(c, { x: w / 2, y: 90, s: pop }, () => label(c, order, { x: 0, y: 0, size: 30, width: 360, color: CREAM, outline: 9 }));
  shape(c, PILL, () => c.roundRect((w - pw) / 2, 107, pw, 28, 14), 3);
  label(c, hint, { x: w / 2, y: 121, size: 17, width: pw - 20, color: INK, outline: 0 });
}

function timeLook(left, t) {
  if (left > 0.5) return TARGET;
  if (left > 0.25) return ORANGE;
  return Math.floor(t / 150) % 2 ? RED : '#FF8A8F';
}

function clockState(game) {
  const m = game.micro;
  if (m.id === 'cuerda' && m.signaled) {
    const total = 650;
    const spent = Math.max(0, (game.phase === 'act' ? game.t : game.spent) - m.signalAt);
    return { total, left: Math.max(0, total - spent) / total };
  }
  const total = limitOf(m);
  const spent = { demo: 0, act: game.t }[game.phase] ?? game.spent;
  return { total, left: Math.max(0, total - spent) / total };
}

function drawTime(c, { w, padY, game }) {
  const { total, left } = clockState(game);
  const width = Math.min(366, w - 24);
  const x = (w - width) / 2;
  shape(c, INK, () => c.roundRect(x, padY + 4, width - 50, 30, 12), 5);
  if (left > 0) shape(c, timeLook(left, game.t), () => c.roundRect(x + 4, padY + 8, Math.max(12, (width - 58) * left), 22, 8), 0);
  label(c, `${Math.ceil((left * total) / 1000)}s`, { x: x + width, y: padY + 20, size: 26, align: 'right', color: timeLook(left, 150), outline: 7 });
}

function padCue({ phase, micro }, copy) {
  if (phase === 'demo') return { text: 'MIRA LA DEMOSTRACIÓN', color: TARGET };
  if (micro.signaled) return { text: copy.padGo, color: TARGET };
  return { text: copy.pad, color: CREAM };
}

function drawPad(c, view) {
  const { w, h, padY, game } = view;
  const width = Math.min(366, w - 24);
  const y = padY + 44;
  const copy = MICRO_COPY[game.micro.id];
  const cue = padCue(game, copy);
  shape(c, 'rgba(48, 35, 63, 0.32)', () => c.roundRect((w - width) / 2, y, width, h - y - 10, 24), 0);
  c.globalAlpha = game.acted ? copy.alpha : 1;
  at(c, { x: w / 2, y: (y + h) / 2 - 34, s: 0.78 }, () => drawPadGesture(c, view.micro, view));
  drawObjectGesture(c, view.micro, view);
  label(c, cue.text, { x: w / 2, y: h - 42, size: 18, width: width - 24, color: cue.color, outline: 5 });
  c.globalAlpha = 1;
  if (view.keys) label(c, copy.key, { x: w / 2, y: h - 20, size: 14, color: CREAM });
}

function drawVerdict(c, { w, h, padY, game, still }) {
  const { stars, why } = game.micro;
  const pop = still ? 1 : Math.min(1, 0.6 + game.t / 250);
  at(c, { x: w / 2, y: (padY + 34 + h) / 2, s: pop }, () => {
    shape(c, stars ? '#1F7A52' : RED, () => c.roundRect(-172, -62, 344, 124, 22), 6);
    for (let i = 0; i < 3; i += 1) star(c, { x: (i - 1) * 58, y: -24, size: i < stars ? 26 : 20, color: i < stars ? TARGET : 'rgba(48, 35, 63, 0.45)' });
    label(c, WHY[why], { x: 0, y: 32, size: 30, width: 320, color: CREAM, outline: 7 });
  });
}

function drawHud(c, view) {
  drawScore(c, view);
  drawOrder(c, view);
  drawTime(c, view);
  if (view.game.phase === 'freeze') drawVerdict(c, view);
  else drawPad(c, view);
}

return { drawHud };
})();
modules['quiltro'] = (() => {
const { BLUE, CREAM, INK, RED, TARGET, at, curve, oval, poly, shape, star } = modules['art'];

const BROWN = { fur: '#A8683C', dark: '#6E3F26', muzzle: '#F0CFA0' };
const GREY = { fur: '#8C8798', dark: '#575168', muzzle: '#DAD4E0' };

function ears(c, { dark }, wag) {
  shape(c, dark, () => poly(c, [[-31, -58], [-27, -95], [-6, -70]]));
  at(c, { x: 25, y: -65, r: wag * 0.06 }, () => shape(c, dark, () => {
    c.moveTo(-6, -8);
    c.quadraticCurveTo(24, -12, 22, 28);
    c.quadraticCurveTo(10, 34, 2, 12);
    c.closePath();
  }));
}

const EYES = {
  joy(c, x) {
    curve(c, INK, 4, () => c.arc(x, -50, 6, Math.PI, 0));
  },
  oops(c, x) {
    oval(c, CREAM, [x, -52, 8], 3);
    oval(c, INK, [x, -51, 2.5], 0);
  },
  idle(c, x, look) {
    oval(c, CREAM, [x, -52, 7.5, 8.5], 3);
    oval(c, INK, [x + look * 3, -51, 4], 0);
  },
};

const MOUTHS = {
  joy(c) {
    shape(c, RED, () => {
      c.arc(0, -29, 9, 0, Math.PI);
      c.closePath();
    }, 3);
  },
  oops: (c) => curve(c, INK, 3, () => c.arc(0, -20, 6, Math.PI, 0)),
  idle: (c) => curve(c, INK, 3, () => {
    c.arc(-5, -30, 5, 0, Math.PI);
    c.moveTo(10, -30);
    c.arc(5, -30, 5, 0, Math.PI);
  }),
};

function scarf(c) {
  shape(c, BLUE, () => poly(c, [[-27, -20], [27, -20], [18, -8], [-18, -8]]), 3);
  shape(c, CREAM, () => poly(c, [[-18, -8], [18, -8], [10, 2], [-10, 2]]), 3);
  shape(c, RED, () => poly(c, [[-10, 2], [10, 2], [0, 15]]), 3);
}

function body(c, coat, { sack, wag }) {
  if (sack) {
    shape(c, '#D9B27C', () => poly(c, [[-31, -8], [31, -8], [36, 40], [-36, 40]]));
    curve(c, '#A67C48', 3, () => {
      c.moveTo(-28, 6);
      c.lineTo(28, 6);
    });
    return;
  }
  at(c, { x: 25, y: 20, r: wag * 0.35 }, () => curve(c, coat.dark, 11, () => {
    c.moveTo(0, 0);
    c.quadraticCurveTo(24, -4, 25, -28);
  }));
  oval(c, coat.fur, [0, 12, 28, 30]);
  oval(c, coat.muzzle, [0, 18, 15, 20], 0);
  oval(c, coat.fur, [-15, 39, 12, 7]);
  oval(c, coat.fur, [15, 39, 12, 7]);
}

function crown(c) {
  const colors = [BLUE, CREAM, RED, CREAM, BLUE];
  colors.forEach((color, i) => {
    const x = -30 + i * 12;
    shape(c, color, () => poly(c, [[x, -78], [x + 12, -78], [x + 6, -98]]), 3);
  });
  star(c, { x: 0, y: -102, size: 9, line: 3 });
}

function empanada(c) {
  at(c, { x: -38, y: 4, r: -0.3 }, () => {
    shape(c, '#E8A84C', () => {
      c.arc(0, 0, 21, Math.PI, 0);
      c.closePath();
    });
    curve(c, '#A8662A', 3, () => {
      for (let x = -14; x <= 14; x += 7) {
        c.moveTo(x, -2);
        c.lineTo(x, -7);
      }
    });
  });
}

function head(c, coat, { mood, look, wag }) {
  ears(c, coat, wag);
  oval(c, coat.fur, [0, -48, 33, 30]);
  oval(c, coat.dark, [13, -53, 13, 14], 0);
  oval(c, coat.muzzle, [0, -34, 18, 13], 0);
  EYES[mood](c, -13, look);
  EYES[mood](c, 13, look);
  MOUTHS[mood](c);
  oval(c, INK, [0, -40, 6, 4.5], 0);
}

function quiltro(c, { x, y, s = 1, r = 0, mood = 'idle', look = 0, now = 0, coat = BROWN, sack = false, champion = false }) {
  const wag = Math.sin(now / 130);
  at(c, { x, y, s, r }, () => {
    body(c, coat, { sack, wag });
    scarf(c);
    head(c, coat, { mood, look, wag });
    if (!champion) return;
    crown(c);
    empanada(c);
  });
}

function moodOf(s) {
  if (!s.outcome) return 'idle';
  return s.outcome === 'win' ? 'joy' : 'oops';
}
return { GREY, quiltro, moodOf };
})();
modules['scenery'] = (() => {
const { BLUE, CREAM, EARTH, GOLDEN, INK, RANGE, RED, SKY, curve, poly, shape } = modules['art'];

const PEAKS = [0, 0.55, 0.12, 0.95, 0.25, 0.7, 0.4, 1, 0.3, 0.6, 0.05];

function sky(c, { w, ground }) {
  const gradient = c.createLinearGradient(0, 0, 0, ground);
  gradient.addColorStop(0, SKY);
  gradient.addColorStop(1, GOLDEN);
  c.fillStyle = gradient;
  c.fillRect(0, 0, w, ground + 2);
  shape(c, '#FFE9AE', () => c.arc(w * 0.72, ground - 95, 46, 0, Math.PI * 2), 0);
}

function range(c, { w, ground }, { height, color, shift }) {
  const points = PEAKS.map((peak, i) => [((i + shift) / (PEAKS.length - 2)) * w, ground - 24 - peak * height]);
  shape(c, color, () => poly(c, [[-w, ground + 4], ...points, [w * 2, ground + 4]]), 0);
}

function tent(c, x, ground) {
  shape(c, '#D9A58C', () => c.rect(x - 34, ground - 38, 68, 38), 0);
  for (let i = 0; i < 4; i += 1) {
    shape(c, i % 2 ? '#F3DFC2' : '#C9707A', () => poly(c, [[x - 42 + i * 21, ground - 36], [x - 21 + i * 21, ground - 36], [x - 10 + i * 10, ground - 66], [x - 20 + i * 10, ground - 66]]), 0);
  }
}

function soil(c, { w, h, ground }) {
  c.fillStyle = EARTH;
  c.fillRect(0, ground, w, h - ground);
  c.fillStyle = '#A65F3C';
  for (let i = 0; i < 26; i += 1) c.fillRect((i * 97) % w, ground + 14 + ((i * 53) % Math.max(20, h - ground - 14)), 16, 3);
}

function bunting(c, w) {
  const colors = [RED, CREAM, BLUE];
  const y = (x) => 4 + Math.sin((x / w) * Math.PI * 3) ** 2 * 10;
  curve(c, INK, 2, () => {
    c.moveTo(0, y(0));
    for (let x = 0; x <= w; x += 13) c.lineTo(x, y(x));
  });
  for (let i = 0; i * 26 < w; i += 1) {
    const x = i * 26;
    shape(c, colors[i % 3], () => poly(c, [[x + 2, y(x)], [x + 24, y(x + 24)], [x + 13, y(x + 13) + 22]]), 1.5);
  }
}

function backdrop(c, frame) {
  sky(c, frame);
  range(c, frame, { height: 120, color: '#B59BB5', shift: -1 });
  range(c, frame, { height: 72, color: RANGE, shift: 0 });
  tent(c, frame.w * 0.12, frame.ground);
  tent(c, frame.w * 0.9, frame.ground);
  soil(c, frame);
  bunting(c, frame.w);
}
return { backdrop };
})();
modules['scene-cuerda'] = (() => {
const { CREAM, RED, TARGET, at, curve, label, oval, shape, starPath } = modules['art'];
const { isFeint, isSignal } = modules['micro-cuerda'];
const { GREY, moodOf, quiltro } = modules['quiltro'];

function rope(c, shift, tremble) {
  const draw = () => {
    c.moveTo(78 + shift, 236 + tremble);
    c.quadraticCurveTo(195 + shift, 240 - tremble, 312 + shift, 236 + tremble);
  };
  curve(c, '#30233F', 15, draw);
  curve(c, '#E2B877', 9, draw);
  shape(c, RED, () => c.rect(188 + shift, 226, 14, 32), 3);
}

function signal(c, s, now) {
  if (isSignal(s)) {
    const pulse = 1 + Math.sin(now / 60) * 0.05;
    at(c, { x: 195, y: 98, s: pulse }, () => {
      shape(c, TARGET, () => starPath(c, 98), 6);
      label(c, '¡YA!', { x: 0, y: 4, size: 54, color: RED, outline: 8 });
    });
    return;
  }
  const feint = isFeint(s);
  oval(c, feint ? '#5FA8D3' : CREAM, [195, 98, feint ? 108 : 78, 44], 5);
  label(c, feint ? '¡Todavía no!' : 'Espera…', { x: 195, y: 100, size: feint ? 28 : 30 });
}

const PULLED = { win: -46, lose: 46 };

function sceneCuerda(c, s, { now, freeze }) {
  const tremble = Math.sin(now / 45) * 2;
  const shift = s.outcome ? PULLED[s.outcome] * Math.min(1, freeze / 220) : tremble;
  curve(c, CREAM, 6, () => {
    c.moveTo(195, 264);
    c.lineTo(195, 292);
  });
  signal(c, s, now);
  quiltro(c, { x: 62 + shift, y: 246, s: 0.88, r: -0.14, now, mood: moodOf(s), look: 1 });
  quiltro(c, { x: 328 + shift, y: 246, s: 0.88, r: 0.14, now, coat: GREY, mood: s.outcome === 'win' ? 'oops' : 'idle', look: -1 });
  rope(c, shift, tremble);
}
return { sceneCuerda };
})();
modules['scene-emboque'] = (() => {
const { CREAM, INK, RED, TARGET, at, curve, label, oval, poly, shape } = modules['art'];
const { clamp, lerp } = modules['core'];
const { EMBOQUE_LIMITS, FLIGHT_MS, cupAngle, nextPace } = modules['micro-emboque'];
const { moodOf, quiltro } = modules['quiltro'];

const TIP = { x: 195, y: 205 };
const RADIUS = 118;
const rad = (degrees) => (degrees * Math.PI) / 180;

function guide(c, limit, color) {
  curve(c, color, 14, () => c.arc(TIP.x, TIP.y, RADIUS, rad(-90 - limit), rad(-90 + limit)));
}

function cupPlace(s) {
  const angle = s.launch ? s.launch.angle : cupAngle(s);
  const k = s.launch ? clamp((s.t - s.launch.at) / FLIGHT_MS, 0, 1) : 0;
  const hit = s.launch?.stars > 0;
  const turn = rad(hit ? angle * (1 - k) : angle * (1 + k * 1.6));
  const radius = hit ? lerp(RADIUS, 14, k) : RADIUS;
  return { x: TIP.x + Math.sin(turn) * radius, y: TIP.y - Math.cos(turn) * radius + (hit ? 0 : k * k * 60), r: turn };
}

function cup(c, place) {
  at(c, place, () => {
    shape(c, RED, () => poly(c, [[-17, -32], [17, -32], [27, 24], [-27, 24]]));
    shape(c, CREAM, () => poly(c, [[-22, -4], [22, -4], [24, 9], [-24, 9]]), 0);
    oval(c, INK, [0, 23, 21, 6], 0);
  });
}

function sceneEmboque(c, s, { now }) {
  guide(c, EMBOQUE_LIMITS[0], 'rgba(255, 246, 222, 0.75)');
  guide(c, EMBOQUE_LIMITS[1], '#FFC34D');
  guide(c, EMBOQUE_LIMITS[2], TARGET);
  const place = cupPlace(s);
  curve(c, CREAM, 3, () => {
    c.moveTo(TIP.x, 262);
    c.quadraticCurveTo(TIP.x + (place.x - TIP.x) * 1.4, 250, place.x, place.y);
  });
  const ready = !s.launch && Math.abs(cupAngle(s)) <= EMBOQUE_LIMITS[1];
  shape(c, '#C98A4B', () => c.roundRect(TIP.x - 7, TIP.y, 14, 100, 7));
  oval(c, ready ? TARGET : CREAM, [TIP.x, TIP.y + 4, ready ? 13 : 9]);
  cup(c, place);
  quiltro(c, { x: 62, y: 262, s: 0.85, now, mood: moodOf(s), look: clamp((place.x - 62) / 120, -1, 1) });
  const pace = nextPace(s);
  if (pace !== 1) label(c, pace > 1 ? '»» ¡Ahora rápido!' : '› Ahora lento', { x: 300, y: 262, size: 18, color: CREAM, outline: 5 });
}
return { sceneEmboque };
})();
modules['scene-palo'] = (() => {
const { CREAM, RED, TARGET, curve, flag, label, oval, ring, shape } = modules['art'];
const { clamp } = modules['core'];
const { LEAD_MS, PULSE_TOLERANCE } = modules['micro-palo'];
const { moodOf, quiltro } = modules['quiltro'];

const HIT_RADIUS = 52;
const DOTS = { hit: '#2E9E6B', late: RED, '': CREAM };

function rings(c, s, y) {
  const wait = s.pulses.filter((pulse) => !pulse.state && pulse.at - s.t < LEAD_MS);
  const now = wait.some((pulse) => Math.abs(pulse.at - s.t) <= PULSE_TOLERANCE);
  ring(c, '#30233F', 13, [195, y, HIT_RADIUS]);
  ring(c, now ? TARGET : CREAM, 7, [195, y, HIT_RADIUS]);
  wait.forEach((pulse) => {
    const radius = HIT_RADIUS + (Math.max(0, pulse.at - s.t) / LEAD_MS) * 90;
    ring(c, '#30233F', 11, [195, y, radius]);
    ring(c, TARGET, 6, [195, y, radius]);
  });
}

function pauseNotice(c, s) {
  const next = s.pulses.find((pulse) => !pulse.state);
  const previous = s.pulses[s.pulses.indexOf(next) - 1];
  if (!previous || next.at - previous.at < 1200 || next.at - s.t < LEAD_MS) return;
  label(c, '¡Pausa… espera!', { x: 195, y: 40, size: 22, color: '#BDE6FF', outline: 6 });
}

function scenePalo(c, s, { now }) {
  shape(c, '#C98A4B', () => c.roundRect(185, 18, 20, 272, 8));
  curve(c, '#F3D9A6', 4, () => {
    c.moveTo(191, 30);
    c.lineTo(191, 280);
  });
  flag(c, { x: 206, y: 14, w: 54 });
  const slide = s.t - s.missAt < 250 ? 8 : 0;
  const y = 232 - (clamp(s.score, 0, 5) / 5) * 120 + slide;
  rings(c, s, y - 14);
  quiltro(c, { x: 195, y, s: 0.68, now, mood: moodOf(s) });
  s.pulses.forEach((pulse, i) => oval(c, DOTS[pulse.state], [40, 100 + i * 34, 12]));
  pauseNotice(c, s);
}
return { scenePalo };
})();
modules['scene-rayuela'] = (() => {
const { CREAM, INK, TARGET, curve, oval, poly, ring, route, shape } = modules['art'];
const { clamp, lerp } = modules['core'];
const { BOX, THROW_MS, isAiming, landing } = modules['micro-rayuela'];
const { moodOf, quiltro } = modules['quiltro'];

const START = [195, 296];

function project({ side, depth }) {
  return [195 + side * 165 * (1 - 0.35 * depth), 300 - depth * 165];
}

function corner({ side, depth, slope }, dx, dy) {
  return project({ side: side + dx, depth: depth + slope * dx + dy });
}

function clayBox(c, target) {
  const { side, depth } = BOX;
  const corners = [[-side, -depth], [side, -depth], [side, depth], [-side, depth]];
  shape(c, '#8A5A3C', () => poly(c, corners.map(([dx, dy]) => corner(target, dx, dy))), 9);
  shape(c, '#C9A27A', () => poly(c, corners.map(([dx, dy]) => corner(target, dx * 0.93, dy * 0.88))), 0);
  const string = [corner(target, -side, 0), corner(target, side, 0)];
  curve(c, INK, 9, () => route(c, string));
  curve(c, TARGET, 5, () => route(c, string));
}

function arc(to, k) {
  return [lerp(START[0], to[0], k), lerp(START[1], to[1], k) - Math.sin(k * Math.PI) * 90];
}

function disc(c, [x, y], size) {
  oval(c, '#8D93A5', [x, y + 3, size, size * 0.55]);
  oval(c, '#C5CAD8', [x, y, size, size * 0.5], 2);
}

function preview(c, s) {
  const to = project(landing(s));
  c.setLineDash([4, 10]);
  curve(c, CREAM, 5, () => route(c, Array.from({ length: 13 }, (_, i) => arc(to, i / 12))));
  c.setLineDash([]);
  ring(c, INK, 7, [...to, 9]);
  ring(c, CREAM, 3, [...to, 9]);
}

function sceneRayuela(c, s, { now }) {
  clayBox(c, s.target);
  quiltro(c, { x: 48, y: 262, s: 0.72, now, mood: moodOf(s), look: 1 });
  if (s.toss) {
    const k = clamp((s.t - s.toss.at) / THROW_MS, 0, 1);
    disc(c, arc(project(s.toss.spot), k), 17 - k * 5);
    return;
  }
  if (isAiming(s)) preview(c, s);
  disc(c, START, 17);
}
return { sceneRayuela };
})();
modules['scene-sacos'] = (() => {
const { CREAM, INK, RED, TARGET, curve, flag, label, oval, poly, shape } = modules['art'];
const { clamp, lerp } = modules['core'];
const { CHARGE_MAX, GOAL, JUMPS, JUMP_MS, SWEET, chargeMs, groundAt, jumpPower } = modules['micro-sacos'];
const { moodOf, quiltro } = modules['quiltro'];

const GROUND = 270;
const placeX = (distance) => 48 + distance * 81;
const MUD = '#6B3F2A';
const SPRING = '#5FE0C0';
const GROUNDS = { dry: CREAM, mud: MUD, bounce: SPRING };
const CELL_MS = 20;

function runner(s) {
  if (!s.jump) return { x: placeX(s.distance), lift: 0 };
  const k = clamp((s.t - s.jump.at) / JUMP_MS, 0, 1);
  return { x: placeX(lerp(s.jump.from, s.jump.to, k)), lift: Math.sin(k * Math.PI) * 62 };
}

function zoneColor(s, ms) {
  const ground = groundAt(s, s.distance + jumpPower(ms));
  return ground === 'dry' && ms >= SWEET[0] && ms < SWEET[1] ? TARGET : GROUNDS[ground];
}

function meterZones(c, s, { x, y, scale }) {
  for (let ms = CELL_MS; ms < CHARGE_MAX - CELL_MS; ms += CELL_MS / 2) {
    c.fillStyle = zoneColor(s, ms);
    c.fillRect(x + scale(ms), y, scale(CELL_MS / 2) + 0.5, 22);
  }
}

function mudPit(c, { from, to, patch }) {
  shape(c, MUD, () => c.roundRect(placeX(from), GROUND + 3, placeX(to) - placeX(from), 26, 9), 3);
  if (!patch) return;
  const [left, right] = patch.map(placeX);
  shape(c, SPRING, () => c.roundRect(left, GROUND, right - left, 18, 6), 3);
}

function landingMark(c, s) {
  const ms = chargeMs(s);
  if (!ms) return;
  const spot = s.distance + jumpPower(ms);
  const x = placeX(spot);
  const color = { dry: TARGET, mud: RED, bounce: SPRING }[groundAt(s, spot)];
  shape(c, color, () => poly(c, [[x - 10, GROUND - 22], [x + 10, GROUND - 22], [x, GROUND - 4]]), 3);
}

const TIPS = { dry: '¡Suelta en amarillo!', mud: '¡Cuidado, barro!', bounce: '¡Suelta y rebota!' };

function meterTip(s, ms) {
  const ground = ms ? groundAt(s, s.distance + jumpPower(ms)) : 'dry';
  return ground === 'dry' && ms > SWEET[1] ? '¡Te pasaste, suelta!' : TIPS[ground];
}

function meter(c, s) {
  const [x, y, w] = [65, 56, 260];
  const scale = (ms) => (Math.min(ms, CHARGE_MAX) / CHARGE_MAX) * w;
  const ms = chargeMs(s);
  shape(c, CREAM, () => c.roundRect(x, y, w, 28, 8), 5);
  meterZones(c, s, { x, y: y + 3, scale });
  c.fillStyle = ms > SWEET[1] ? RED : '#2E9E6B';
  c.fillRect(x + 3, y + 8, Math.max(0, scale(ms) - 3), 12);
  curve(c, INK, 6, () => {
    c.moveTo(x + scale(ms), y - 6);
    c.lineTo(x + scale(ms), y + 34);
  });
  label(c, meterTip(s, ms), { x: 195, y: 36, size: 17, color: CREAM, outline: 5 });
}

function goal(c) {
  const x = placeX(GOAL);
  curve(c, INK, 6, () => {
    c.moveTo(x + 24, GROUND + 8);
    c.lineTo(x + 24, GROUND - 120);
  });
  flag(c, { x: x - 22, y: GROUND - 120, w: 46 });
  curve(c, CREAM, 7, () => {
    c.moveTo(x, GROUND + 4);
    c.lineTo(x - 12, GROUND + 30);
  });
}

function sceneSacos(c, s, { now }) {
  goal(c);
  s.muds.forEach((mud) => mudPit(c, mud));
  const { x, lift } = runner(s);
  oval(c, 'rgba(48, 35, 63, 0.3)', [x, GROUND + 14, 28 - lift / 6, 6], 0);
  const squash = Math.min(1, chargeMs(s) / SWEET[0]) * 8;
  quiltro(c, { x, y: GROUND - 20 - lift + squash, s: 0.8, now, sack: true, mood: moodOf(s), look: 1 });
  if (s.t - s.splashAt < 500) label(c, '¡Barro!', { x, y: GROUND - 118, size: 20, color: '#FFC9A3', outline: 5 });
  if (s.t - s.bounceAt < 600) label(c, '¡Rebote!', { x, y: GROUND - 118 - lift, size: 22, color: SPRING, outline: 6 });
  landingMark(c, s);
  meter(c, s);
  label(c, `Salto ${Math.min(JUMPS, s.jumps + 1)} de ${JUMPS}`, { x: 195, y: 104, size: 17, color: CREAM, outline: 5 });
}
return { sceneSacos };
})();
modules['scene-volantin'] = (() => {
const { BLUE, CREAM, RED, TARGET, at, curve, label, poly, shape, star } = modules['art'];
const { climbDone, diveDone, gustNow, gustSoon } = modules['micro-volantin'];
const { moodOf, quiltro } = modules['quiltro'];

const KITE_X = 130;
const SPAN = 245;
const skyY = (y) => 14 + y * SPAN;

function kite(c, y, tilt, now) {
  at(c, { x: KITE_X, y, r: tilt }, () => {
    curve(c, RED, 4, () => {
      c.moveTo(-14, 14);
      for (let i = 1; i < 7; i += 1) c.lineTo(-14 - i * 8, 14 + i * 5 + Math.sin(now / 90 + i) * 4);
    });
    shape(c, CREAM, () => poly(c, [[0, -24], [24, 0], [0, 24], [-24, 0]]));
    shape(c, BLUE, () => poly(c, [[0, -22], [0, 0], [-22, 0]]), 0);
    shape(c, RED, () => poly(c, [[-22, 0], [22, 0], [0, 22]]), 0);
    star(c, { x: -8, y: -8, size: 6, color: CREAM, line: 0 });
  });
}

const GATE_COLORS = { hit: '#2E9E6B', late: '#A89CB0', '': TARGET };

function gateHalf(c, gate, x, back) {
  const from = back ? Math.PI / 2 : -Math.PI / 2;
  const draw = () => c.ellipse(x, skyY(gate.y), 15, gate.half * SPAN + 8, 0, from, from + Math.PI);
  curve(c, '#30233F', 13, draw);
  curve(c, GATE_COLORS[gate.state], 7, draw);
}

function gates(c, s, back) {
  s.gates.forEach((gate) => {
    const x = KITE_X + (gate.at - s.t) * 0.13;
    if (x > -30 && x < 420) gateHalf(c, gate, x, back);
  });
}

function wind(c, s, now) {
  const gust = gustNow(s) || gustSoon(s);
  if (!gust) return;
  const arrow = gust.push < 0 ? '↑' : '↓';
  label(c, gustNow(s) ? `¡Ráfaga ${arrow}!` : `Viene ráfaga ${arrow}`, { x: 262, y: 288, size: 20, color: '#BDE6FF', outline: 6 });
  if (!gustNow(s)) return;
  for (let i = 0; i < 6; i += 1) {
    const k = (now / 500 + i / 6) % 1;
    const y = gust.push < 0 ? 250 - k * 220 : 30 + k * 220;
    label(c, arrow, { x: 30 + i * 65, y, size: 24, color: 'rgba(255, 255, 255, 0.7)' });
  }
}

function task(c, x, text, done) {
  shape(c, CREAM, () => c.roundRect(x, 2, 92, 24, 9), 0);
  if (done > 0) shape(c, done < 1 ? TARGET : '#7ED6A5', () => c.roundRect(x, 2, 92 * done, 24, Math.min(9, 46 * done)), 0);
  curve(c, '#30233F', 3, () => c.roundRect(x, 2, 92, 24, 9));
  label(c, done < 1 ? text : `${text} ✓`, { x: x + 46, y: 15, size: 15, width: 84 });
}

function sceneVolantin(c, s, { now }) {
  const y = skyY(s.y);
  wind(c, s, now);
  gates(c, s, true);
  curve(c, CREAM, 2.5, () => {
    c.moveTo(56, 262);
    c.quadraticCurveTo(90, 235, KITE_X, y);
  });
  quiltro(c, { x: 38, y: 276, s: 0.6, now, mood: moodOf(s), look: 1 });
  kite(c, y, s.speed * 0.6, now);
  gates(c, s, false);
  task(c, 186, '↑ Subida', climbDone(s));
  task(c, 286, '↓ Bajada', diveDone(s));
}
return { sceneVolantin };
})();
modules['render'] = (() => {
const { at } = modules['art'];
const { drawFx } = modules['fx'];
const { drawHud } = modules['hud'];
const { quiltro } = modules['quiltro'];
const { backdrop } = modules['scenery'];
const { sceneCuerda } = modules['scene-cuerda'];
const { sceneEmboque } = modules['scene-emboque'];
const { scenePalo } = modules['scene-palo'];
const { sceneRayuela } = modules['scene-rayuela'];
const { sceneSacos } = modules['scene-sacos'];
const { sceneVolantin } = modules['scene-volantin'];

const BASE_W = 390;
const BASE_H = 640;
const SCENE_TOP = 128;
const SCENE_H = 305;
const SCENE_GROUND = 262;

const SCENES = {
  emboque: sceneEmboque,
  sacos: sceneSacos,
  rayuela: sceneRayuela,
  palo: scenePalo,
  volantin: sceneVolantin,
  cuerda: sceneCuerda,
};

function frameFor(width, height) {
  const scale = Math.min(width / BASE_W, height / BASE_H);
  const w = width / scale;
  const h = height / scale;
  const padY = h * 0.65;
  const sceneS = Math.min(1, (padY - SCENE_TOP) / SCENE_H);
  const sceneY = SCENE_TOP + (padY - SCENE_TOP - SCENE_H * sceneS) * 0.7;
  return { scale, w, h, padY, sceneS, sceneY, ground: sceneY + SCENE_GROUND * sceneS };
}

function drawScene(c, view) {
  const { game, w, sceneS, sceneY } = view;
  const demo = game.phase === 'demo';
  const micro = demo ? game.demo.micro : game.micro;
  const freeze = { demo: game.demo.after, freeze: game.t }[game.phase] || 0;
  at(c, { x: w / 2 - (BASE_W / 2) * sceneS, y: sceneY, s: sceneS }, () => SCENES[micro.id](c, micro, { now: view.now, freeze }));
  drawHud(c, { ...view, demo, micro });
}

const bounce = (now) => Math.abs(Math.sin(now / 240)) * -10;

function drawMenu(c, { w, h, now }) {
  quiltro(c, { x: w / 2, y: h - 58, s: 1, now, mood: 'joy' });
}

function drawResult(c, { w, h, now, summary, still }) {
  const jump = still || !summary.happy ? 0 : bounce(now);
  const place = w > 700 ? { x: w * 0.24, y: h * 0.55, s: 1.5 } : { x: w / 2, y: 106, s: 0.8 };
  quiltro(c, { ...place, y: place.y + jump, now, mood: summary.happy ? 'joy' : 'idle', champion: summary.champion });
}

const SCREENS = {
  menu: drawMenu,
  libre() {},
  play: drawScene,
  paused: drawScene,
  pass: (c, { w, h, now }) => quiltro(c, { x: w / 2, y: h - 90, s: 1.2, now, mood: 'joy' }),
  result: drawResult,
};

function cachedBackdrop({ cache, ratio, frame }) {
  const key = `${frame.w}x${frame.h}@${ratio}`;
  if (cache.key === key) return cache.canvas;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(frame.w * ratio);
  canvas.height = Math.round(frame.h * ratio);
  const c = canvas.getContext('2d');
  c.scale(ratio, ratio);
  backdrop(c, frame);
  Object.assign(cache, { key, canvas });
  return canvas;
}

function render(c, app, now) {
  const { frame, ratio, mode, game, summary, still, keys, fx } = app;
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.drawImage(cachedBackdrop(app), 0, 0, frame.w, frame.h);
  SCREENS[mode](c, { ...frame, now, game, summary, still, keys });
  drawFx(c, fx);
}
return { BASE_W, BASE_H, frameFor, render };
})();
modules['share'] = (() => {
const { MICRO_COPY, starText } = modules['copy'];

const SHARE_URL = 'https://ggerena.cl/games/fonda-18/?r=wa&c=fonda18';

const cell = ({ id, stars }) => `${MICRO_COPY[id].icon}${starText(stars)}`;

function shareText(results) {
  const total = results.reduce((sum, { stars }) => sum + stars, 0);
  const cells = results.map(cell);
  return [
    `🇨🇱 ¡Saqué ${total} de ${results.length * 3} en Fonda 18!`,
    cells.slice(0, 3).join(' '),
    cells.slice(3).join(' '),
    `¿Me ganas? ${SHARE_URL}`,
  ].filter(Boolean).join('\n');
}

const whatsappUrl = (results) => `https://wa.me/?text=${encodeURIComponent(shareText(results))}`;
return { SHARE_URL, shareText, whatsappUrl };
})();
modules['store'] = (() => {
const PREFIX = 'fonda-18:';

function load(key) {
  try {
    return localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, String(value));
  } catch {
    return false;
  }
  return true;
}

const bestOf = (key) => Number(load(`best:${key}`)) || 0;

function saveBest(key, stars) {
  if (stars <= bestOf(key)) return false;
  save(`best:${key}`, stars);
  return true;
}
return { load, save, bestOf, saveBest };
})();
modules['telemetry'] = (() => {
const ENDPOINT = 'https://ggerena-game-telemetry.gery-gerena-ae6.workers.dev/e';

const SID = (typeof crypto !== 'undefined' && crypto.randomUUID)
  ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
  : `${Date.now().toString(36)}x`;

const isMobile = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const isPwa = () => (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) || (typeof navigator !== 'undefined' && navigator.standalone === true);
const curLang = () => (typeof document !== 'undefined' ? (document.documentElement.lang || 'es').slice(0, 2).toLowerCase() : 'es');

function addLocationMeta(meta) {
  if (typeof location === 'undefined') return;
  if (location.hostname) meta.host = location.hostname;
  const params = new URLSearchParams(location.search);
  const r = params.get('r');
  const c = params.get('c');
  if (r) meta.r = r.slice(0, 32);
  if (c) meta.c = c.slice(0, 48);
}

function pageMeta({ version, dev }) {
  const meta = { v: version };
  if (dev) meta.dev = true;
  try {
    addLocationMeta(meta);
    if (typeof document !== 'undefined') {
      meta.ref = document.referrer ? new URL(document.referrer).hostname : 'direct';
    }
  } catch {}
  return meta;
}

function createTracker(game, opts = {}) {
  const baseMeta = pageMeta(opts);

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
      const sent = navigator.sendBeacon
        ? navigator.sendBeacon(ENDPOINT, new Blob([payload], { type: 'text/plain' }))
        : false;
      if (!sent) {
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
modules['icons'] = (() => {
const { BLUE, CREAM, EARTH, INK, RED, TARGET, at, curve, oval, poly, shape, star } = modules['art'];

const WOOD = '#C98A4B';
const ROPE = '#E2B877';

const ICONS = {
  emboque(c) {
    curve(c, INK, 2.5, () => {
      c.moveTo(-14, 24);
      c.quadraticCurveTo(-26, -20, 8, -12);
    });
    shape(c, WOOD, () => c.roundRect(-17, 0, 7, 27, 3), 3);
    at(c, { x: 9, y: -6, r: 0.4 }, () => {
      shape(c, RED, () => poly(c, [[-9, -18], [9, -18], [14, 14], [-14, 14]]), 3);
      shape(c, CREAM, () => poly(c, [[-11, -4], [11, -4], [12, 4], [-12, 4]]), 0);
    });
  },
  sacos(c) {
    shape(c, ROPE, () => poly(c, [[-15, -12], [15, -12], [21, 26], [-21, 26]]), 3);
    curve(c, RED, 5, () => {
      c.moveTo(-17, -5);
      c.lineTo(17, -5);
    });
    oval(c, CREAM, [0, -17, 15, 6], 3);
  },
  rayuela(c) {
    shape(c, EARTH, () => poly(c, [[-18, -20], [18, -20], [26, 24], [-26, 24]]), 3);
    curve(c, TARGET, 4, () => {
      c.moveTo(-21, 2);
      c.lineTo(21, 2);
    });
    oval(c, '#C5CAD8', [5, 3, 10, 7], 3);
  },
  palo(c) {
    shape(c, WOOD, () => c.roundRect(-13, -26, 9, 53, 4), 3);
    shape(c, CREAM, () => c.rect(-4, -24, 28, 10), 0);
    shape(c, RED, () => c.rect(-4, -14, 28, 9), 0);
    shape(c, BLUE, () => c.rect(-4, -24, 10, 10), 0);
    curve(c, INK, 3, () => c.rect(-4, -24, 28, 19));
  },
  volantin(c) {
    shape(c, CREAM, () => poly(c, [[2, -26], [24, -4], [2, 18], [-20, -4]]), 3);
    shape(c, BLUE, () => poly(c, [[2, -24], [2, -4], [-18, -4]]), 0);
    shape(c, RED, () => poly(c, [[-18, -4], [22, -4], [2, 16]]), 0);
    star(c, { x: -5, y: -11, size: 5, color: CREAM, line: 0 });
    curve(c, RED, 3, () => {
      c.moveTo(-9, 9);
      c.quadraticCurveTo(-24, 10, -20, 26);
    });
  },
  cuerda(c) {
    const draw = () => {
      c.moveTo(-26, 8);
      c.quadraticCurveTo(0, -6, 26, 8);
    };
    curve(c, INK, 14, draw);
    curve(c, ROPE, 8, draw);
    shape(c, RED, () => poly(c, [[-6, -8], [6, -8], [6, 20], [0, 13], [-6, 20]]), 3);
  },
};

function makeIcon(id) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  canvas.className = 'icon';
  canvas.setAttribute('aria-hidden', 'true');
  const c = canvas.getContext('2d');
  c.lineJoin = 'round';
  c.lineCap = 'round';
  at(c, { x: 64, y: 64, s: 2 }, () => ICONS[id](c));
  return canvas;
}
return { makeIcon };
})();
modules['ui'] = (() => {
const { MICRO_COPY, praiseFor, starText } = modules['copy'];
const { makeIcon } = modules['icons'];
const { MICRO_IDS } = modules['micros'];

const byId = (id) => document.getElementById(id);

const onClick = (id, action) => byId(id).addEventListener('click', action);

function setMode(mode) {
  document.body.dataset.mode = mode;
}

const focusOn = (id) => byId(id).focus({ preventScroll: true });

function setText(id, text) {
  byId(id).textContent = text;
}

function buildCatalog(onPick) {
  byId('catalog').append(...MICRO_IDS.map((id) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.id = id;
    button.innerHTML = `<b>${MICRO_COPY[id].name}</b><small></small>`;
    button.prepend(makeIcon(id));
    button.addEventListener('click', () => onPick(id));
    return button;
  }));
}

function syncCatalog(starsFor) {
  document.querySelectorAll('#catalog button').forEach((button) => {
    button.querySelector('small').textContent = starText(starsFor(button.dataset.id));
  });
}

function bindLevels(onLevel) {
  document.querySelectorAll('[data-level]').forEach((button) => {
    button.addEventListener('click', () => onLevel(Number(button.dataset.level)));
  });
}

function syncLevels(level) {
  document.querySelectorAll('[data-level]').forEach((button) => {
    button.setAttribute('aria-pressed', String(Number(button.dataset.level) === level));
  });
}

function syncSound(muted) {
  setText('btn-sound', muted ? '🔇' : '🔊');
  byId('btn-sound').setAttribute('aria-pressed', String(!muted));
}

function breakdownItem({ id, stars, level }) {
  const item = document.createElement('li');
  item.innerHTML = `<b>${MICRO_COPY[id].name}</b><i aria-label="${stars} de 3 estrellas">${starText(stars)}</i><small>N${level}</small>`;
  item.prepend(makeIcon(id));
  return item;
}

function turnsText(turns) {
  if (turns.length < 2) return '';
  const top = Math.max(...turns);
  const leaders = turns.flatMap((stars, i) => (stars === top ? [i + 1] : []));
  const who = leaders.length > 1 ? `Empate entre jugadores ${leaders.join(' y ')}` : `Va ganando el jugador ${leaders[0]}`;
  return `Turno ${turns.length} · ${who} con ${top}⭐`;
}

function syncResult({ results, total, max, best, isRecord, turns, single }) {
  document.body.dataset.single = single;
  setText('result-title', praiseFor(total, max));
  setText('result-score', `${total}/${max} ⭐`);
  setText('result-best', isRecord ? '¡Nuevo récord!' : `Tu récord: ${best}/${max}`);
  setText('result-turns', turnsText(turns));
  setText('btn-retry', single ? 'Otra vez' : 'Otra vuelta');
  setText('btn-menu', single ? 'Elegir prueba' : 'Menú');
  byId('breakdown').replaceChildren(...results.map(breakdownItem));
}
return { onClick, setMode, focusOn, setText, buildCatalog, syncCatalog, bindLevels, syncLevels, syncSound, turnsText, syncResult };
})();
modules['main'] = (() => {
const { MAX_STARS, GAME_ID, VERSION, chileDate, createGame, maxStars, recordKey, restartRound, rhythmOf, send, steer, tick, totalStars } = modules['game'];
const { createAudio } = modules['audio'];
const { burst, createFx, rain, stepFx } = modules['fx'];
const { mountInput } = modules['input'];
const { mountInstall, registerWorker } = modules['install'];
const { BASE_H, frameFor, render } = modules['render'];
const { whatsappUrl } = modules['share'];
const { bestOf, load, save, saveBest } = modules['store'];
const { createTracker } = modules['telemetry'];
const ui = modules['ui'];

const MAX_FRAME_MS = 100;
const stage = document.getElementById('stage');
const canvas = document.getElementById('game');
const context = canvas.getContext('2d');

const app = {
  mode: 'menu',
  level: Number(load('level')) || 1,
  muted: load('muted') === '1',
  game: null,
  summary: null,
  turns: [],
  fx: createFx(),
  cache: {},
  frame: null,
  ratio: 1,
  lastFrame: 0,
  still: matchMedia('(prefers-reduced-motion: reduce)').matches,
  keys: matchMedia('(pointer: fine)').matches,
};
const audio = createAudio(app.muted);
const tracker = createTracker(GAME_ID, { version: VERSION });

function setMode(mode) {
  app.mode = mode;
  ui.setMode(mode);
}

function resize() {
  const width = Math.max(1, stage.clientWidth);
  const height = Math.max(1, stage.clientHeight);
  app.frame = frameFor(width, height);
  app.ratio = app.frame.scale * Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(app.frame.w * app.ratio);
  canvas.height = Math.round(app.frame.h * app.ratio);
}

function pointOf(event) {
  const box = canvas.getBoundingClientRect();
  const unit = app.frame.scale * BASE_H;
  return { x: (event.clientX - box.left) / unit, y: (event.clientY - box.top) / unit };
}

function play(spec) {
  document.activeElement?.blur();
  audio.unlock();
  app.game = createGame(spec);
  app.fx = createFx();
  input.clear();
  setMode('play');
  audio.startMusic();
  audio.play('round');
  tracker.track('game_start', { level: spec.level || 0, meta: { mode: spec.mode } });
}

const newSeed = () => `${Date.now()}-${Math.random()}`;

function begin(spec) {
  app.turns = [];
  play({ level: app.level, seed: newSeed(), ...spec });
}

const beginDaily = () => begin({ mode: 'diario', date: chileDate(), level: 0 });

function again() {
  const { mode, id, level } = app.game.spec;
  if (mode === 'diario') beginDaily();
  else begin({ mode, id, level });
}

function syncMenu() {
  const date = chileDate();
  ui.syncLevels(app.level);
  ui.syncCatalog((id) => bestOf(recordKey({ mode: 'libre', id, level: app.level })));
  ui.setText('menu-best', `Récord N${app.level}: ${bestOf(recordKey({ mode: 'circuito', level: app.level }))}/${MAX_STARS} ⭐`);
  ui.setText('daily-best', `${date.split('-').reverse().join('-')} · ${bestOf(recordKey({ mode: 'diario', date }))}/${MAX_STARS} ⭐`);
}

function show(mode) {
  audio.stopMusic();
  app.fx = createFx();
  syncMenu();
  setMode(mode);
}

function leaveResult() {
  show(app.game.spec.mode === 'libre' ? 'libre' : 'menu');
}

function finish() {
  const { game } = app;
  const total = totalStars(game);
  const max = maxStars(game);
  const key = recordKey(game.spec);
  const isRecord = saveBest(key, total);
  app.turns.push(total);
  app.summary = { champion: total === MAX_STARS, happy: total * 3 >= max };
  ui.syncResult({ results: game.results, total, max, best: bestOf(key), isRecord, turns: app.turns, single: game.spec.mode === 'libre' });
  audio.stopMusic();
  audio.play(app.summary.champion ? 'party' : 'stars', 3);
  setMode('result');
  ui.focusOn('btn-retry');
  tracker.track('game_over', { score: total, duration_s: Math.round(game.elapsed / 1000), meta: { mode: game.spec.mode, level: game.spec.level } });
}

const REACTIONS = {
  round: () => audio.play('round'),
  go() {},
  cue: ({ name }) => audio.play(name),
  result({ id, level, stars }) {
    audio.play(stars ? 'stars' : 'fail', stars);
    if (stars && !app.still) burst(app.fx, { x: app.frame.w / 2, y: app.frame.sceneY + 120 }, stars * 12);
    tracker.track(stars ? 'micro_win' : 'micro_fail', { level: id, score: stars, meta: { n: level } });
  },
  over: finish,
};

const handle = (events) => events.forEach((event) => REACTIONS[event.type](event));

const isPlaying = () => app.mode === 'play';

function act(type, point) {
  if (isPlaying()) handle(send(app.game, type, point));
}

function pause() {
  if (!isPlaying()) return;
  audio.stopMusic();
  setMode('paused');
  input.clear();
  ui.focusOn('btn-resume');
}

function resume() {
  document.activeElement?.blur();
  audio.unlock();
  input.clear();
  restartRound(app.game);
  setMode('play');
  audio.startMusic();
}

function askPass() {
  ui.setText('pass-title', `Turno del jugador ${app.turns.length + 1}`);
  ui.setText('pass-goal', `Hay que superar ${Math.max(...app.turns)} de ${maxStars(app.game)} ⭐`);
  setMode('pass');
  ui.focusOn('btn-ready');
}

function challenge() {
  window.open(whatsappUrl(app.game.results), '_blank', 'noopener');
  tracker.track('share', { meta: { method: 'whatsapp', stars: totalStars(app.game) } });
}

function setLevel(level) {
  app.level = level;
  save('level', level);
  syncMenu();
}

function toggleSound(event) {
  app.muted = !app.muted;
  save('muted', app.muted ? 1 : 0);
  audio.setMuted(app.muted);
  ui.syncSound(app.muted);
  event.currentTarget.blur();
}

function update(now, dt) {
  if (isPlaying()) {
    handle(tick(app.game, dt));
    audio.follow(rhythmOf(app.game));
  }
  if (app.mode === 'result' && app.summary.happy && !app.still) rain(app.fx, app.frame.w, now);
  if (app.mode !== 'paused') stepFx(app.fx, dt);
}

function loop() {
  const now = performance.now();
  const dt = Math.min(MAX_FRAME_MS, now - app.lastFrame);
  app.lastFrame = now;
  update(now, dt);
  render(context, app, now);
  requestAnimationFrame(loop);
}

const feedback = window.mountFeedback({
  game: GAME_ID,
  version: VERSION,
  captureCanvas: () => canvas,
  getContext: () => ({ screen: app.mode, micro: app.game?.micro.id, score: app.game ? totalStars(app.game) : 0 }),
});
const input = mountInput({ canvas, win: window, doc: document, pointOf, isPlaying, act, pause, steer: (axis) => isPlaying() && steer(app.game, axis) });

const CLICKS = {
  'btn-circuit': () => begin({ mode: 'circuito' }),
  'btn-daily': beginDaily,
  'btn-free': () => show('libre'),
  'btn-free-back': () => show('menu'),
  'btn-pause': pause,
  'btn-resume': resume,
  'btn-pause-fb': () => feedback.open(),
  'btn-pause-menu': leaveResult,
  'btn-retry': again,
  'btn-pass': askPass,
  'btn-ready': () => play(app.game.spec),
  'btn-pass-back': () => setMode('result'),
  'btn-whatsapp': challenge,
  'btn-result-fb': () => feedback.open(),
  'btn-menu': leaveResult,
  'btn-sound': toggleSound,
};

Object.entries(CLICKS).forEach(([id, action]) => ui.onClick(id, action));
ui.buildCatalog((id) => begin({ mode: 'libre', id }));
ui.bindLevels(setLevel);
ui.syncSound(app.muted);
addEventListener('pointerdown', () => audio.unlock(), { capture: true });
addEventListener('resize', resize);
resize();
show('menu');
mountInstall();
registerWorker();
requestAnimationFrame(loop);
return {  };
})();
})();
