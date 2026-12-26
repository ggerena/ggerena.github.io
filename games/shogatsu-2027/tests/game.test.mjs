import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, phaseMs, rankFor, restartRound, send, steer, tick } from '../src/game.mjs';
import {
  BOSS_ID, MICRO_IDS, SNOW_TELL, ballAt, bellPower, bellZone, createMicro, flockAt, mikanAt, mikanTop, mochiAt, sendMicro, stepMicro, timeUp,
} from '../src/microgames.mjs';
import { ENVELOPE_HALF, PLAY_HEIGHT, kiteInside, kiteZone } from '../src/microgames-extra.mjs';
import {
  BRUSH, EYE, EYE_RADIUS, KOMA_RING, SLOTS, darumaCover, komaProgress, komaTurned,
} from '../src/microgames-final.mjs';
import { isDev, isUnlocked, opensOn, unlockedIds } from '../src/unlock.mjs';
import { flyingAt, isOpen, windowMs } from '../src/volley.mjs';
import { LANGS, LANG_NAMES, copyKeys, pickLang, t } from '../src/i18n.mjs';
import { SHARE_URL, shareResult, shareText } from '../src/share.mjs';
import { createTracker } from '../src/telemetry.mjs';

const ACT = [4000, 3500, 3000];
const LEVELS = [1, 2, 3];
const BOSS_MS = 8000;
const ALL_IDS = [...MICRO_IDS, BOSS_ID];
const REACTION = 300;
const BASE_IDS = MICRO_IDS.slice(0, 9);
const DEGREE = Math.PI / 180;
const onCircle = (degrees, radius = 90) => ({ x: Math.cos(degrees * DEGREE) * radius, y: Math.sin(degrees * DEGREE) * radius });

function rngFrom(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function runMicro(id, level, seed, bot = () => {}) {
  const s = createMicro(id, level, rngFrom(seed));
  const memory = {};
  for (let ms = 0; ms < (id === BOSS_ID ? BOSS_MS : ACT[level - 1]) && !s.outcome; ms += 10) {
    bot(s, memory);
    stepMicro(s, 10);
  }
  timeUp(s);
  return s;
}

function stepUntil(s, ready) {
  for (let i = 0; i < 400 && !ready(s); i += 1) stepMicro(s, 10);
  assert.ok(ready(s));
}

function nearestSafe(balls, x) {
  const spots = Array.from({ length: 29 }, (_, i) => -140 + i * 10);
  const open = spots.filter((spot) => balls.every((ball) => Math.abs(ball.to - spot) >= 60));
  return open.sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0] ?? x;
}

const BOTS = {
  mochi(s) {
    const { kind, local } = mochiAt(s);
    if (kind === 'open' && local >= REACTION) sendMicro(s, 'press');
  },
  snow(s, memory) {
    const seen = s.balls.filter((ball) => ball.age >= REACTION && ballAt(ball).k < 1.03);
    const key = seen.map((ball) => ball.to).join();
    if (!seen.length || key === memory.key) return;
    memory.key = key;
    sendMicro(s, 'press', { x: nearestSafe(seen, s.x), y: 0 });
  },
  bell(s) {
    if (s.t < REACTION) return;
    if (!s.holding) sendMicro(s, 'press');
    const zone = bellZone(s);
    if (Math.abs(bellPower(s) - (zone.from + zone.to) / 2) < 0.05) sendMicro(s, 'release');
  },
  mikan(s) {
    if (s.t < REACTION) return;
    if (!s.grab) sendMicro(s, 'press', s.home);
    const fruit = mikanAt(s);
    const top = mikanTop(s);
    sendMicro(s, 'move', { x: s.grab.x + (top.x - fruit.x) * 0.06, y: s.grab.y + (top.y - fruit.y) * 0.06 });
    if (Math.hypot(top.x - fruit.x, top.y - fruit.y) < 15) sendMicro(s, 'release');
  },
  sheep(s) {
    if (s.t >= 900) sendMicro(s, 'press', flockAt(s, 0));
  },
};

BOTS.kite = (s) => {
  if (s.t < REACTION) return;
  const { from, to } = kiteZone(s);
  const low = s.height + s.speed * 0.12 < (from + to) / 2;
  if (low !== s.holding) sendMicro(s, low ? 'press' : 'release');
};
BOTS.otoshidama = (s) => {
  if (s.t < REACTION * (s.combo + 1.5)) return;
  sendMicro(s, 'press', s.envelopes.find((one) => !one.oni && one.takenAt === null));
};
BOTS.soba = (s) => {
  if (s.t < REACTION) return;
  if (!s.grab) sendMicro(s, 'press', { x: 0, y: 100 });
  sendMicro(s, 'move', { x: 0, y: s.grab.y - 2 });
  if (s.grab?.y < 0) sendMicro(s, 'release');
};
BOTS.hanetsuki = (s) => {
  if (isOpen(s) && s.t >= s.impacts[s.next] + 60) sendMicro(s, 'press');
};
BOTS.boss = BOTS.hanetsuki;
BOTS.fukuwarai = (s) => {
  if (s.t < REACTION) return;
  const piece = s.pieces.find((one) => !one.placed);
  if (!s.held) sendMicro(s, 'press', { x: piece.x, y: piece.y });
  const slot = SLOTS[piece.kind];
  const gap = Math.hypot(slot.x - piece.x, slot.y - piece.y);
  sendMicro(s, 'move', { x: piece.x + ((slot.x - piece.x) / gap) * 4, y: piece.y + ((slot.y - piece.y) / gap) * 4 });
};
BOTS.koma = (s) => {
  if (s.t < REACTION) return;
  const point = onCircle((s.t - REACTION) * 0.36);
  sendMicro(s, s.drawing ? 'move' : 'press', point);
};
BOTS.daruma = (s) => {
  if (s.t < REACTION) return;
  const t = s.t - REACTION;
  const point = { x: EYE.x + Math.sin(t / 90) * 50, y: EYE.y - 40 + t * 0.045 };
  sendMicro(s, s.brush ? 'move' : 'press', point);
};

function playTo(g, round) {
  while (g.played < round - 1) playRound(g, true);
}

function forceResult(g, win) {
  if (g.phase === 'intro') tick(g, phaseMs(g));
  g.micro.outcome = win ? 'win' : 'lose';
  g.micro.why = 'late';
  return tick(g, 1);
}

function playRound(g, win) {
  forceResult(g, win);
  const events = tick(g, 550);
  if (g.phase === 'speed') events.push(...tick(g, 1100));
  return events.map((event) => event.type);
}

test('fases: intro 1,0 s, acción 4,0/3,5/3,0 s y resultado 0,55 s', () => {
  LEVELS.forEach((level) => {
    const g = createGame(rngFrom(1));
    g.level = level;
    restartRound(g);
    assert.equal(phaseMs(g), 1000);
    tick(g, 999);
    assert.equal(g.phase, 'intro');
    tick(g, 1);
    assert.deepEqual([g.phase, phaseMs(g)], ['act', ACT[level - 1]]);
    forceResult(g, true);
    assert.deepEqual([g.phase, phaseMs(g)], ['result', 550]);
  });
});

test('3 vidas: solo se pierden al fallar y la tercera termina la partida', () => {
  const g = createGame(rngFrom(2));
  playRound(g, false);
  playRound(g, true);
  assert.deepEqual([g.lives, g.won, g.score], [2, 1, 100]);
  playRound(g, false);
  assert.deepEqual(playRound(g, false), ['over']);
  assert.deepEqual([g.phase, g.lives, g.played], ['over', 0, 4]);
  assert.deepEqual([tick(g, 5000), send(g, 'press', { x: 0, y: 0 })], [[], []]);
});

test('baraja: salen los 9 disponibles sin repetir, el jefe cada 10 rondas y nunca dos cartas iguales seguidas', () => {
  for (let seed = 1; seed <= 40; seed += 1) {
    const g = createGame(rngFrom(seed), { pool: BASE_IDS });
    const ids = Array.from({ length: 40 }, () => {
      const { id } = g.micro;
      playRound(g, true);
      return id;
    });
    for (let i = 0; i < 40; i += 10) {
      assert.deepEqual(ids.slice(i, i + 9).sort(), [...BASE_IDS].sort());
      assert.equal(ids[i + 9], BOSS_ID);
    }
    const cards = ids.filter((id) => id !== BOSS_ID);
    cards.slice(1).forEach((id, i) => assert.notEqual(id, cards[i]));
  }
});

test('SPEED UP dura 1,1 s, sale cada 5 rondas completadas y el nivel llega a 3', () => {
  const g = createGame(rngFrom(3));
  const speeds = [];
  for (let round = 1; round <= 20; round += 1) {
    forceResult(g, round !== 2);
    tick(g, 550);
    if (g.phase === 'speed') {
      speeds.push([round, g.level, phaseMs(g)]);
      tick(g, 1100);
    }
  }
  assert.deepEqual(speeds, [[5, 2, 1100], [10, 3, 1100], [15, 3, 1100], [20, 3, 1100]]);
  assert.equal(g.score, 4 * 100 + 4 * 200 + 300 + 10 * 300);
});

test('omikuji en sus límites', () => {
  assert.deepEqual([0, 4, 5, 9, 10, 14, 15, 99].map(rankFor), ['sho', 'sho', 'chu', 'chu', 'dai', 'dai', 'cho', 'cho']);
});

test('tocar durante la orden adelanta la acción sin castigar', () => {
  ALL_IDS.forEach((id) => {
    const g = createGame(rngFrom(4));
    g.micro = createMicro(id, 2, rngFrom(4));
    const points = { sheep: () => flockAt(g.micro, 1), otoshidama: () => g.micro.envelopes.find((one) => one.oni) };
    const point = points[id]?.() || { x: 0, y: 0 };
    assert.deepEqual(send(g, 'press', point), []);
    assert.deepEqual([g.phase, g.lives, g.micro.outcome], ['act', 3, null]);
  });
});

test('pausa: la ronda en curso vuelve a su orden sin costar vida', () => {
  const g = createGame(rngFrom(5));
  const { id } = g.micro;
  tick(g, 1500);
  restartRound(g);
  assert.deepEqual([g.phase, g.t, g.micro.id, g.micro.t, g.lives, g.played], ['intro', 0, id, 0, 3, 0]);
});

test('sin intervenir, los 12 microjuegos y el jefe se pierden en los 3 niveles', () => {
  ALL_IDS.forEach((id) => LEVELS.forEach((level) => {
    for (let seed = 1; seed <= 50; seed += 1) assert.equal(runMicro(id, level, seed).outcome, 'lose', `${id} ${level}`);
  }));
});

test('con reacciones lentas, los 12 y el jefe se ganan al menos 90 % en los 3 niveles', () => {
  ALL_IDS.forEach((id) => LEVELS.forEach((level) => {
    let wins = 0;
    for (let seed = 1; seed <= 100; seed += 1) wins += runMicro(id, level, seed, BOTS[id]).outcome === 'win' ? 1 : 0;
    assert.ok(wins >= 90, `${id} nivel ${level}: ${wins}`);
  }));
});

test('mochi: ○ gana, patitas y amague pierden; el amague parte en el nivel 2', () => {
  const hitAt = (level, kind) => {
    const s = createMicro('mochi', level, rngFrom(6));
    stepUntil(s, () => mochiAt(s).kind === kind);
    sendMicro(s, 'press');
    return [s.outcome, s.why];
  };
  assert.deepEqual(hitAt(1, 'open'), ['win', 'mochi']);
  assert.deepEqual(hitAt(1, 'paws'), ['lose', 'paws']);
  assert.deepEqual(hitAt(2, 'feint'), ['lose', 'feint']);
  assert.equal(createMicro('mochi', 1, rngFrom(6)).beats.some((beat) => beat.kind === 'feint'), false);
});

test('snow: anuncia antes de lanzar, golpea al quieto y las flechas mueven', () => {
  const s = createMicro('snow', 1, rngFrom(7));
  stepUntil(s, () => s.balls.length === 1);
  assert.equal(s.balls[0].to, 0);
  assert.ok(SNOW_TELL >= 400);
  stepUntil(s, () => s.outcome);
  assert.deepEqual([s.outcome, s.why], ['lose', 'hit']);
  const g = createGame(rngFrom(7));
  g.micro = createMicro('snow', 1, rngFrom(7));
  steer(g, -1);
  tick(g, 300);
  assert.equal(g.phase, 'act');
  assert.ok(g.micro.x < -100);
});

test('bell: gana en la franja; antes, después o sin soltar pierde; el toque corto no cuenta', () => {
  const releaseAt = (ready) => {
    const s = createMicro('bell', 1, rngFrom(8));
    sendMicro(s, 'press');
    stepUntil(s, ready);
    sendMicro(s, 'release');
    return [s.outcome, s.why];
  };
  assert.deepEqual(releaseAt((s) => bellPower(s) > bellZone(s).from), ['win', 'bell']);
  assert.deepEqual(releaseAt((s) => bellPower(s) > 0.3), ['lose', 'weak']);
  assert.deepEqual(releaseAt((s) => bellPower(s) > bellZone(s).to), ['lose', 'strong']);
  assert.deepEqual(releaseAt((s) => s.held >= 50), [null, '']);
  const held = createMicro('bell', 1, rngFrom(8));
  sendMicro(held, 'press');
  timeUp(held);
  assert.equal(held.why, 'late');
});

test('mikan: gana al soltar en la cima; fuera vuelve al inicio y el viento empuja', () => {
  const s = createMicro('mikan', 3, rngFrom(9));
  sendMicro(s, 'press', { x: 0, y: -100 });
  assert.equal(s.grab, null);
  sendMicro(s, 'press', s.home);
  const before = mikanAt(s).x;
  stepMicro(s, 600);
  assert.ok((mikanAt(s).x - before) * s.side > 20);
  sendMicro(s, 'release');
  assert.deepEqual([s.outcome, mikanAt(s)], [null, s.home]);
  assert.equal(runMicro('mikan', 3, 9, BOTS.mikan).why, 'mikan');
});

test('sheep: una sola real, el Oni pierde, el vacío no cuenta y se intercambian', () => {
  LEVELS.forEach((level) => {
    const s = createMicro('sheep', level, rngFrom(10));
    assert.equal(s.flock.length, [3, 4, 6][level - 1]);
    assert.equal(s.flock.filter((one) => one.real).length, 1);
    sendMicro(s, 'press', { x: 0, y: 400 });
    assert.equal(s.outcome, null);
    const before = s.flock.map((one) => one.slot).join();
    stepMicro(s, 700);
    assert.notEqual(s.flock.map((one) => one.slot).join(), before);
    assert.equal(new Set(s.flock.map((one) => one.slot)).size, s.flock.length);
    sendMicro(s, 'press', flockAt(s, 1));
    assert.deepEqual([s.outcome, s.why], ['lose', 'oni']);
  });
});

test('kite: mantener sube, soltar baja y acumula 0,7 / 0,9 / 1,0 s en franjas de 35 / 30 / 25 %', () => {
  LEVELS.forEach((level) => {
    const s = createMicro('kite', level, rngFrom(12));
    const { from, to } = kiteZone(s);
    assert.ok(Math.abs(to - from - [0.35, 0.3, 0.25][level - 1]) < 1e-9);
    sendMicro(s, 'press');
    stepUntil(s, kiteInside);
    sendMicro(s, 'release');
    const top = s.height;
    stepMicro(s, 300);
    assert.ok(s.height < top);
    s.height = s.center;
    s.speed = 0;
    s.good = [700, 900, 1000][level - 1] - 20;
    stepMicro(s, 10);
    assert.equal(s.outcome, null);
    stepMicro(s, 10);
    assert.deepEqual([s.outcome, s.why], ['win', 'kite']);
  });
  assert.equal(runMicro('kite', 1, 12, (s) => { if (!s.holding) sendMicro(s, 'press'); }).why, 'late');
});

test('otoshidama: 2 / 3 / 4 rojos entre 0 / 1 / 2 Onis; tocar un Oni pierde y el vacío no cuenta', () => {
  assert.ok(ENVELOPE_HALF.x * 2 >= 68 && ENVELOPE_HALF.y * 2 >= 68);
  LEVELS.forEach((level) => {
    const s = createMicro('otoshidama', level, rngFrom(13));
    const reds = s.envelopes.filter((one) => !one.oni);
    const onis = s.envelopes.filter((one) => one.oni);
    assert.deepEqual([reds.length, onis.length], [[2, 0], [3, 1], [4, 2]][level - 1]);
    sendMicro(s, 'press', { x: 0, y: 300 });
    sendMicro(s, 'press', reds[0]);
    sendMicro(s, 'press', reds[0]);
    assert.deepEqual([s.outcome, s.combo], [null, 1]);
    if (onis.length) {
      sendMicro(s, 'press', onis[0]);
      assert.deepEqual([s.outcome, s.why], ['lose', 'oni']);
      return;
    }
    sendMicro(s, 'press', reds[1]);
    assert.deepEqual([s.outcome, s.why], ['win', 'otoshidama']);
  });
});

test('soba: acumula 35 / 50 / 65 % hacia arriba, deja soltar y seguir, y acepta teclas', () => {
  LEVELS.forEach((level) => {
    const goal = PLAY_HEIGHT * [0.35, 0.5, 0.65][level - 1];
    const s = createMicro('soba', level, rngFrom(14));
    sendMicro(s, 'press', { x: 0, y: -100 });
    sendMicro(s, 'move', { x: 0, y: -400 });
    assert.equal(s.pulled, 0);
    sendMicro(s, 'press', { x: 0, y: 100 });
    sendMicro(s, 'move', { x: 0, y: 100 - goal / 2 });
    sendMicro(s, 'move', { x: 0, y: 100 });
    sendMicro(s, 'release');
    assert.deepEqual([s.outcome, s.pulled], [null, goal / 2]);
    sendMicro(s, 'press', { x: 0, y: 0 });
    sendMicro(s, 'move', { x: 0, y: -goal / 2 - 1 });
    assert.deepEqual([s.outcome, s.why], ['win', 'soba']);
    const keys = createMicro('soba', level, rngFrom(14));
    for (let i = 0; i < 7; i += 1) sendMicro(keys, 'press');
    assert.equal(keys.outcome, 'win');
  });
});

test('hanetsuki: 1 / 2 / 2 devoluciones con ventanas de 650 / 520 / 400 ms y bloqueo de 250 ms', () => {
  LEVELS.forEach((level) => {
    for (let seed = 1; seed <= 50; seed += 1) {
      const s = createMicro('hanetsuki', level, rngFrom(seed));
      assert.deepEqual([s.impacts.length, windowMs(s)], [[1, 2, 2][level - 1], [650, 520, 400][level - 1]]);
      assert.ok(s.impacts.at(-1) + windowMs(s) / 2 < ACT[level - 1]);
      assert.ok(s.impacts[0] >= s.lead);
    }
  });
  const spam = runMicro('hanetsuki', 1, 15, (s) => { if (s.t % 100 === 0) sendMicro(s, 'press'); });
  assert.deepEqual([spam.outcome, spam.why], ['lose', 'drop']);
  const s = createMicro('hanetsuki', 1, rngFrom(15));
  stepUntil(s, (one) => one.t >= one.impacts[0] - 340);
  sendMicro(s, 'press');
  stepMicro(s, 240);
  sendMicro(s, 'press');
  assert.equal(s.outcome, null);
  stepMicro(s, 250);
  sendMicro(s, 'press');
  assert.equal(s.outcome, 'win');
});

test('boss: 8 s, impactos fijos, 800 ms de aviso y ventanas de 650 / 550 / 450 ms', () => {
  const g = createGame(rngFrom(16));
  playTo(g, 10);
  assert.equal(g.micro.id, BOSS_ID);
  tick(g, 1000);
  assert.deepEqual([g.phase, phaseMs(g)], ['act', 8000]);
  const s = createMicro(BOSS_ID, 2, rngFrom(16));
  assert.deepEqual(s.impacts, [1600, 3400, 5200, 7200]);
  stepMicro(s, 790);
  assert.equal(flyingAt(s), null);
  stepMicro(s, 20);
  assert.notEqual(flyingAt(s), null);
  const windows = [0, 1, 2].map((hits) => {
    stepUntil(s, (one) => one.t >= one.impacts[hits]);
    const ms = windowMs(s);
    sendMicro(s, 'press');
    return ms;
  });
  assert.deepEqual([windows, s.outcome, s.why], [[650, 550, 450], 'win', 'boss']);
});

test('boss: ganar da 300 puntos y 1 mandarina con tope de 3; al 2.º fallo cuesta 1 y sigue', () => {
  [[3, 3], [1, 2]].forEach(([lives, after]) => {
    const g = createGame(rngFrom(17));
    playTo(g, 10);
    const { score } = g;
    g.lives = lives;
    assert.deepEqual(forceResult(g, true).map((event) => event.id), [BOSS_ID]);
    assert.deepEqual([g.lives, g.score - score], [after, 300]);
  });
  const g = createGame(rngFrom(17));
  playTo(g, 10);
  tick(g, 1000);
  assert.deepEqual(tick(g, 1600 + 326).map((event) => event.type), ['slip']);
  assert.deepEqual([g.micro.outcome, g.lives], [null, 3]);
  const [lost] = tick(g, 1810);
  assert.deepEqual([lost.type, lost.id, lost.win, lost.why, g.lives], ['result', BOSS_ID, false, 'smash', 2]);
  tick(g, 550);
  assert.equal(g.phase, 'speed');
});

test('boss: un fallo y 3 aciertos también gana', () => {
  const s = createMicro(BOSS_ID, 3, rngFrom(18));
  stepUntil(s, (one) => one.slips === 1);
  while (!s.outcome) {
    BOTS.boss(s);
    stepMicro(s, 10);
  }
  assert.deepEqual([s.outcome, s.hits, s.slips], ['win', 3, 1]);
});

test('fukuwarai: 1 / 2 / 3 piezas se imantan a 36 / 32 / 28; al fallar quedan donde se soltaron', () => {
  LEVELS.forEach((level) => {
    const s = createMicro('fukuwarai', level, rngFrom(20));
    const snap = [36, 32, 28][level - 1];
    assert.deepEqual(s.pieces.map((one) => one.kind), ['nose', 'mouth', 'eyes'].slice(0, level));
    s.pieces.forEach((piece, i) => {
      const slot = SLOTS[piece.kind];
      sendMicro(s, 'press', { x: piece.x + 5, y: piece.y });
      sendMicro(s, 'move', { x: slot.x + snap + 6, y: slot.y });
      assert.equal(piece.placed, false);
      sendMicro(s, 'release');
      assert.deepEqual([piece.x, piece.y], [slot.x + snap + 1, slot.y]);
      sendMicro(s, 'press', { x: piece.x, y: piece.y });
      sendMicro(s, 'move', { x: slot.x + snap, y: slot.y });
      assert.deepEqual([piece.x, piece.y, piece.placed, s.combo], [slot.x, slot.y, true, i + 1]);
    });
    assert.deepEqual([s.outcome, s.why], ['win', 'fukuwarai']);
  });
  const lost = createMicro('fukuwarai', 1, rngFrom(20));
  const [nose] = lost.pieces;
  sendMicro(lost, 'press', { x: nose.x, y: nose.y });
  sendMicro(lost, 'move', { x: 120, y: 40 });
  timeUp(lost);
  assert.deepEqual([lost.outcome, nose.x, nose.y], ['lose', 120, 40]);
});

test('koma: 270 / 450 / 630 grados en cualquier sentido; levantar conserva y el radio limita', () => {
  const draw = (s, from, to, radius) => {
    const side = Math.sign(to - from);
    sendMicro(s, 'press', onCircle(from, radius));
    for (let a = from; a !== to; a += side * 10) sendMicro(s, 'move', onCircle(a + side * 10, radius));
    sendMicro(s, 'release');
  };
  LEVELS.forEach((level) => [1, -1].forEach((side) => {
    const goal = [270, 450, 630][level - 1];
    const s = createMicro('koma', level, rngFrom(21));
    draw(s, 0, side * 100);
    assert.ok(Math.abs(komaTurned(s) - 100 * DEGREE) < 1e-6);
    sendMicro(s, 'move', onCircle(200));
    draw(s, 0, side * (goal - 110));
    assert.equal(s.outcome, null);
    draw(s, 0, side * 20);
    assert.deepEqual([s.outcome, s.why], ['win', 'koma']);
  }));
  [KOMA_RING.min - 1, KOMA_RING.max + 1].forEach((radius) => {
    const s = createMicro('koma', 1, rngFrom(21));
    draw(s, 0, 360, radius);
    assert.equal(komaProgress(s), 0);
  });
  const jitter = createMicro('koma', 1, rngFrom(21));
  sendMicro(jitter, 'press', onCircle(0));
  for (let i = 0; i < 100; i += 1) sendMicro(jitter, 'move', onCircle(i % 2 ? 30 : 0));
  assert.equal(jitter.outcome, null);
});

test('koma: Espacio o flechas repetidos lo giran; mantener una flecha no', () => {
  const taps = createMicro('koma', 3, rngFrom(22));
  for (let i = 0; i < 11; i += 1) sendMicro(taps, 'press');
  assert.equal(taps.outcome, 'win');
  const g = createGame(rngFrom(22), { only: 'koma' });
  steer(g, 1);
  tick(g, 1000);
  assert.deepEqual([g.phase, g.micro.outcome], ['act', null]);
  for (let i = 0; i < 4; i += 1) {
    steer(g, 0);
    tick(g, 20);
    steer(g, i % 2 ? 1 : -1);
    tick(g, 20);
  }
  assert.equal(g.micro.outcome, 'win');
});

test('daruma: cubrir 45 / 60 / 75 % del ojo; la tinta queda y afuera no penaliza', () => {
  assert.deepEqual([EYE_RADIUS, BRUSH], [55, 22]);
  LEVELS.forEach((level) => {
    const s = createMicro('daruma', level, rngFrom(23));
    sendMicro(s, 'press', { x: EYE.x - 150, y: EYE.y });
    sendMicro(s, 'release');
    assert.deepEqual([s.outcome, darumaCover(s)], [null, 0]);
    let before = 0;
    for (let y = EYE.y - 50; !s.outcome; y += 4) {
      sendMicro(s, 'press', { x: EYE.x - 60, y });
      sendMicro(s, 'move', { x: EYE.x + 60, y });
      sendMicro(s, 'release');
      if (!s.outcome) before = darumaCover(s);
    }
    const goal = [0.45, 0.6, 0.75][level - 1];
    assert.ok(before < goal && darumaCover(s) >= goal);
    assert.deepEqual([s.outcome, s.why], ['win', 'daruma']);
  });
});

test('desbloqueo: 29, 30 y 31 de diciembre a las 00:00 locales, y todo desde 2027', () => {
  const count = (...date) => unlockedIds(new Date(...date)).length;
  assert.deepEqual(unlockedIds(new Date(2026, 11, 28, 23, 59, 59)), BASE_IDS);
  assert.deepEqual([count(2026, 11, 29), count(2026, 11, 29, 23, 59, 59)], [10, 10]);
  assert.deepEqual([count(2026, 11, 30), count(2026, 11, 30, 23, 59, 59)], [11, 11]);
  assert.deepEqual([count(2026, 11, 31), count(2027, 0, 1), count(2027, 5, 15), count(2030, 11, 1)], [12, 12, 12, 12]);
  assert.deepEqual(unlockedIds(new Date(2026, 11, 29)).at(-1), 'fukuwarai');
  assert.deepEqual(unlockedIds(new Date(2026, 11, 30)).at(-1), 'koma');
  assert.deepEqual(['fukuwarai', 'koma', 'daruma', 'mochi', BOSS_ID].map(opensOn), ['12/29', '12/30', '12/31', '', '']);
  assert.equal(isUnlocked(BOSS_ID, new Date(2026, 0, 1)), true);
});

test('?dev=1: abre los 12 y el jefe antes de fecha y repite el microjuego elegido', () => {
  assert.deepEqual(['?dev=1', '?r=wa&dev=1', '', '?dev=0', '?dev'].map(isDev), [true, true, false, false, false]);
  assert.deepEqual(unlockedIds(new Date(2026, 11, 1), true), MICRO_IDS);
  ALL_IDS.forEach((id) => {
    const g = createGame(rngFrom(24), { only: id });
    for (let i = 0; i < 12; i += 1) {
      assert.equal(g.micro.id, id);
      playRound(g, true);
    }
  });
});

test('baraja completa: con los 12 abiertos salen todos antes de repetir', () => {
  const g = createGame(rngFrom(25));
  const cards = [];
  while (cards.length < 12) {
    if (g.micro.id !== BOSS_ID) cards.push(g.micro.id);
    playRound(g, true);
  }
  assert.deepEqual(cards.sort(), [...MICRO_IDS].sort());
});

test('aciertos parciales: cada uno avisa con su número y su lugar', () => {
  const g = createGame(rngFrom(19));
  g.micro = createMicro('otoshidama', 1, rngFrom(19));
  tick(g, 1000);
  const [first, second] = g.micro.envelopes;
  assert.deepEqual(send(g, 'press', first), [{ type: 'combo', count: 1, at: { x: first.x, y: first.y } }]);
  assert.deepEqual(send(g, 'press', second).map((event) => event.type), ['result']);
});

test('6 idiomas completos, detección y órdenes pedidas', () => {
  assert.deepEqual(LANGS, ['ja', 'es', 'en', 'pt', 'ko', 'zh']);
  LANGS.forEach((lang) => {
    assert.deepEqual(copyKeys(lang), copyKeys('es'));
    assert.ok(LANG_NAMES[lang]);
    ALL_IDS.forEach((id) => assert.ok(t(lang, `order_${id}`) && t(lang, `why_${id}`) && t(lang, `hint_${id}`)));
    assert.match(t(lang, 'catalog'), /12/);
  });
  const browsers = ['ja-JP', 'es-CL', 'pt-BR', 'ko-KR', 'zh-CN', 'fr'];
  assert.deepEqual(browsers.map((code) => pickLang(null, code)), ['ja', 'es', 'pt', 'ko', 'zh', 'en']);
  assert.equal(pickLang('en', 'ja'), 'en');
  const orders = (lang) => ALL_IDS.map((id) => t(lang, `order_${id}`));
  assert.deepEqual(orders('ja'), ['つけ！', 'よけろ！', 'はなせ！', 'のせて！', 'さがせ！', 'あげろ！', 'あつめろ！', 'すすれ！', 'うちかえせ！', 'かおを つくれ！', 'まわせ！', 'めを ぬれ！', 'はねかえせ！']);
  assert.deepEqual(orders('es'), ['¡Golpea!', '¡Esquiva!', '¡Suelta!', '¡Colócala!', '¡Encuentra!', '¡Hazla volar!', '¡Junta los sobres!', '¡Sorbe!', '¡Devuélvelo!', '¡Arma la cara!', '¡Hazlo girar!', '¡Pinta el ojo!', '¡Rebótalos!']);
  assert.deepEqual(orders('en'), ['Pound!', 'Dodge!', 'Release!', 'Place!', 'Find!', 'Fly it!', 'Collect them!', 'Slurp!', 'Hit it back!', 'Make a face!', 'Spin it!', 'Paint the eye!', 'Deflect!']);
  copyKeys('ja').forEach((key) => assert.doesNotMatch(t('ja', key), /\p{Script=Han}/u));
});

test('compartir: rango, puntaje y enlace en los 6 idiomas', () => {
  assert.equal(SHARE_URL, 'https://ggerena.cl/games/shogatsu-2027/?r=share');
  assert.equal(shareText('es', { rank: 'dai', score: 2300 }), 'El Año Nuevo de la Oveja: 大吉 (Gran fortuna), ¡2300 puntos!');
  LANGS.forEach((lang) => {
    const text = shareText(lang, { rank: 'dai', score: 2300 });
    assert.match(text, /大吉/);
    assert.match(text, /2300/);
    assert.doesNotMatch(text, /[{}]|undefined/);
  });
});

test('compartir: hoja nativa, luego portapapeles y al final texto a mano', async () => {
  const result = { rank: 'chu', score: 900 };
  const fail = (name) => async () => { throw Object.assign(new Error(name), { name }); };
  const copied = [];
  const clipboard = { writeText: async (text) => { copied.push(text); } };
  const shared = [];
  assert.equal(await shareResult({ share: async (data) => { shared.push(data); }, canShare: () => true, clipboard }, 'ja', result), 'shared');
  assert.equal(shared[0].url, SHARE_URL);
  assert.equal(await shareResult({ share: async () => { throw new Error('unexpected'); }, canShare: () => false, clipboard }, 'ja', result), 'copied');
  assert.equal(await shareResult({ share: fail('AbortError'), clipboard }, 'ja', result), 'cancelled');
  assert.equal(copied.length, 1);
  assert.equal(await shareResult({ share: fail('NotAllowedError'), clipboard }, 'ja', result), 'copied');
  assert.equal(await shareResult({ clipboard }, 'ja', result), 'copied');
  assert.ok(copied.every((text) => text.endsWith(SHARE_URL)));
  assert.equal(await shareResult({ clipboard: { writeText: fail('NotAllowedError') } }, 'ja', result), 'manual');
  assert.equal(await shareResult({}, 'ja', result), 'manual');
});

test('telemetría: los eventos llevan el ID interno fijo', (context) => {
  assert.deepEqual(MICRO_IDS, ['mochi', 'snow', 'bell', 'mikan', 'sheep', 'kite', 'otoshidama', 'soba', 'hanetsuki', 'fukuwarai', 'koma', 'daruma']);
  assert.equal(BOSS_ID, 'boss');
  const g = createGame(rngFrom(11));
  const { id } = g.micro;
  assert.deepEqual(forceResult(g, true).map((event) => [event.type, event.id, event.win]), [['result', id, true]]);
  const sent = [];
  context.mock.method(globalThis, 'fetch', async (_, options) => sent.push(JSON.parse(options.body)));
  createTracker('shogatsu-2027', { version: '0.4.0' }).track('micro_win', { level: id });
  assert.deepEqual([sent[0].event, sent[0].level, sent[0].meta.v], ['micro_win', id, '0.4.0']);
  assert.equal('dev' in sent[0].meta, false);
  createTracker('shogatsu-2027', { version: '0.4.0', dev: true }).track('micro_fail', { level: 'koma', meta: { rank: 'sho' } });
  assert.deepEqual([sent[1].level, sent[1].meta.dev, sent[1].meta.rank], ['koma', true, 'sho']);
});
