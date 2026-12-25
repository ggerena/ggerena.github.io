(() => {
'use strict';
const modules = {};
modules.game = (() => {
const GAME_ID = 'shogatsu-2027';
const VERSION = '0.1.1';
const DURATION = 45000;
const FEVER_FULL = 8;
const FEVER_CYCLES = 4;
const FEINT_MS = 200;

const STAGES = [
  { count: 10, period: 1500, danger: 700, perfect: 260 },
  { count: 12, period: 1250, danger: 600, perfect: 220 },
  { count: 15, period: 1000, danger: 500, perfect: 180 },
];
const ONI_CYCLES = new Set([8, 14, 20, 26, 31, 36]);
const FEINT_EVERY = 5;
const HITS = {
  good: { points: 100, charge: 1 },
  perfect: { points: 200, charge: 2 },
};
const RANKS = [
  { id: 'cho', min: 6500 },
  { id: 'dai', min: 4000 },
  { id: 'chu', min: 2000 },
  { id: 'sho', min: 0 },
];

function makeCycle(stage, level, number, start) {
  const center = stage.danger + (stage.period - stage.danger) / 2;
  return {
    number,
    level,
    start,
    end: start + stage.period,
    period: stage.period,
    danger: stage.danger,
    perfectFrom: center - stage.perfect / 2,
    perfectTo: center + stage.perfect / 2,
    oni: ONI_CYCLES.has(number),
    feint: false,
  };
}

function markFeints(cycles) {
  const normals = cycles.filter((cycle) => cycle.level > 1 && !cycle.oni);
  normals.forEach((cycle, i) => {
    cycle.feint = (i + 1) % FEINT_EVERY === 0;
  });
  return cycles;
}

function buildCycles() {
  const cycles = [];
  let start = 0;
  STAGES.forEach((stage, i) => {
    for (let n = 0; n < stage.count; n += 1) {
      cycles.push(makeCycle(stage, i + 1, cycles.length + 1, start));
      start += stage.period;
    }
  });
  return markFeints(cycles);
}

const CYCLES = buildCycles();

function phaseAt(cycle, local) {
  if (local < cycle.danger) return 'danger';
  if (cycle.oni) return 'oni';
  return local >= cycle.perfectFrom && local < cycle.perfectTo ? 'perfect' : 'good';
}

function pawsAt(cycle, local) {
  if (local >= cycle.danger) return Math.max(0, 1 - (local - cycle.danger) / 70);
  const feintStart = cycle.danger - FEINT_MS;
  if (cycle.feint && local >= feintStart) {
    return 1 - 0.6 * Math.sin(Math.PI * (local - feintStart) / FEINT_MS);
  }
  return Math.min(1, local / 90);
}

function createGame() {
  return {
    index: 0,
    attempted: false,
    over: false,
    score: 0,
    streak: 0,
    bestStreak: 0,
    bar: 0,
    feverFrom: 0,
    feverTo: 0,
    fevers: 0,
    mochi: 0,
    counts: { good: 0, perfect: 0, paws: 0, oni: 0, miss: 0, waited: 0 },
  };
}

const currentCycle = (g) => CYCLES[Math.min(g.index, CYCLES.length - 1)];

function inFever(g) {
  const { number } = currentCycle(g);
  return number >= g.feverFrom && number <= g.feverTo;
}

function feverLeft(g) {
  return inFever(g) ? g.feverTo - currentCycle(g).number + 1 : 0;
}

function clearFever(g) {
  g.bar = 0;
  g.feverFrom = 0;
  g.feverTo = 0;
}

function fail(g, type) {
  g.counts[type] += 1;
  g.streak = 0;
  clearFever(g);
  return { type };
}

function charge(g, amount) {
  g.bar = Math.min(FEVER_FULL, g.bar + amount);
  if (g.bar < FEVER_FULL) return false;
  g.feverFrom = currentCycle(g).number + 1;
  g.feverTo = g.feverFrom + FEVER_CYCLES - 1;
  g.fevers += 1;
  return true;
}

function land(g, type) {
  const fever = inFever(g);
  const points = HITS[type].points * (fever ? 2 : 1);
  g.score += points;
  g.mochi += 1;
  g.counts[type] += 1;
  g.streak += 1;
  g.bestStreak = Math.max(g.bestStreak, g.streak);
  const feverStart = !fever && charge(g, HITS[type].charge);
  return { type, points, feverStart };
}

function judge(g, t) {
  const cycle = currentCycle(g);
  const phase = phaseAt(cycle, t - cycle.start);
  if (HITS[phase]) return land(g, phase);
  if (phase === 'danger') return fail(g, 'paws');
  g.mochi = Math.max(0, g.mochi - 1);
  return fail(g, 'oni');
}

function settleOmission(g) {
  if (g.attempted) return [];
  if (!currentCycle(g).oni) return [fail(g, 'miss')];
  g.counts.waited += 1;
  return [{ type: 'waited' }];
}

function closeCycle(g) {
  const events = settleOmission(g);
  if (currentCycle(g).number === g.feverTo) clearFever(g);
  g.index += 1;
  g.attempted = false;
  if (g.index === CYCLES.length) {
    g.over = true;
    events.push({ type: 'over' });
  }
  return events;
}

function advance(g, t) {
  const events = [];
  while (!g.over && t >= currentCycle(g).end) events.push(...closeCycle(g));
  return events;
}

function hit(g, t) {
  const events = advance(g, t);
  if (g.over || g.attempted || t < 0) return events;
  g.attempted = true;
  events.push(judge(g, t));
  return events;
}

const rankFor = (score) => RANKS.find((rank) => score >= rank.min).id;
return { GAME_ID, VERSION, DURATION, FEVER_FULL, FEVER_CYCLES, FEINT_MS, CYCLES, phaseAt, pawsAt, createGame, currentCycle, inFever, feverLeft, advance, hit, rankFor };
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

function starPath(c, radius) {
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? radius * 0.48 : radius;
    c.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  c.closePath();
}

function wool(c) {
  const puffs = [];
  for (let i = 0; i < 10; i += 1) {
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

function sheep(c, { x, y, s = 1, mood = 'happy', ribbon = RED, bob = 0, r = 0 }) {
  at(c, { x, y: y + bob, s, r }, () => {
    wool(c);
    face(c, mood);
    [-14, 0, 14].forEach((puff) => ball(c, [puff, -20 - (puff ? 0 : 4), 11], WOOL, 0));
    at(c, { x: 20, y: -36, r: 0.2 }, () => bow(c, ribbon));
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

function coal(c, now) {
  ball(c, [0, 0, 19, 17], '#3B3331');
  ball(c, [-6, -5, 4, 3], '#7A6B66', 0);
  curve(c, '#C9A26B', 4, () => {
    c.moveTo(6, -14);
    c.quadraticCurveTo(10, -26, 20, -24);
  });
  at(c, { x: 21, y: -24, r: now / 90, s: 0.8 + 0.25 * Math.sin(now / 40) }, () => {
    shape(c, '#FFB21E', () => starPath(c, 12), 2);
  });
}

function oni(c, { rise, laughing, now, loot }) {
  const hop = laughing ? Math.abs(Math.sin(now / 55)) * 9 : 0;
  at(c, { y: 26 - rise * 66 - hop, sx: 0.8 + rise * 0.25, sy: 0.6 + rise * 0.45 }, () => {
    oniBody(c);
    oniHead(c);
    oniFace(c, laughing);
    at(c, { x: -40, y: 20 }, () => coal(c, now));
    ball(c, [40, 18, 11], '#6FA8C9');
    if (loot) ball(c, [44, 4, 17, 12], '#FFFFFF');
  });
}

function kagami(c) {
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
  ball(c, [0, -26, 72, 30], '#FFFFFF');
  ball(c, [0, -66, 50, 24], '#FFFFFF');
  ball(c, [0, -102, 21, 19], '#F08A24');
  [-1, 1].forEach((side) => at(c, { x: side * 13, y: -122, r: side * 0.5 }, () => {
    ball(c, [0, 0, 14, 6], '#4E8B4A', 3);
  }));
  [-12, 12].forEach((x) => ball(c, [x, -26, 3, 4], INK, 0));
  [-24, 24].forEach((x) => ball(c, [x, -18, 7, 4], PINK, 0));
  curve(c, INK, 3, () => c.arc(0, -21, 5, 0, Math.PI));
}
return { INK, RED, WASHI, GOLD, FONT, shape, ball, curve, at, label, starPath, sheep, arm, mortar, mochi, mallet, oni, kagami };
})();
modules.scenery = (() => {
const { INK, RED, WASHI, GOLD, shape, ball, curve, at, sheep, kagami } = modules.art;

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

function feverRays(c, now) {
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

function noodleMochi(c) {
  shape(c, '#FFFFFF', () => c.roundRect(-24, -50, 48, 100, 22));
  curve(c, '#F1DFC8', 5, () => {
    c.moveTo(12, -30);
    c.lineTo(12, 30);
  });
  ball(c, [-7, -14, 2.6, 3.6], INK, 0);
  ball(c, [7, -14, 2.6, 3.6], INK, 0);
  shape(c, RED, () => c.rect(-24, 6, 48, 14), 3);
  c.font = '900 24px sans-serif';
  c.textAlign = 'center';
  c.fillStyle = RED;
  c.fillText('108', 0, 42);
}

function torii(c) {
  [-30, 30].forEach((x) => shape(c, RED, () => c.rect(x - 6, -30, 12, 78)));
  shape(c, RED, () => c.rect(-42, -14, 84, 11));
  shape(c, '#7A1526', () => {
    c.moveTo(-58, -48);
    c.quadraticCurveTo(0, -34, 58, -48);
    c.lineTo(52, -29);
    c.quadraticCurveTo(0, -20, -52, -29);
    c.closePath();
  });
}

const ICONS = [
  (c) => sheep(c, { x: 0, y: 4, s: 0.86, mood: 'joy' }),
  (c) => at(c, { y: 22, s: 0.52 }, () => kagami(c)),
  noodleMochi,
  torii,
];

function drawIcon(canvas, day) {
  const c = canvas.getContext('2d');
  c.lineJoin = 'round';
  c.lineCap = 'round';
  at(c, { x: canvas.width / 2, y: canvas.height / 2, s: canvas.width / 128 }, () => ICONS[day - 1](c));
}
return { backdrop, feverRays, drawIcon };
})();
modules.fx = (() => {
const HITSTOP = { good: 35, perfect: 65 };
const SHAKE = { good: 3, perfect: 6 };
const SHAKE_MS = 90;
const SQUASH_MS = 180;
const POPUP_MS = 700;
const MAX_PARTICLES = 160;
const COLORS = ['#C8102E', '#D4A017', '#FFFFFF', '#F4A9B0'];

const rand = (min, max) => min + Math.random() * (max - min);
const mix = (a, b, k) => a + (b - a) * k;

function createFx() {
  return { particles: [], popup: null, strikeAt: -9999, strike: '', moodUntil: 0, mood: 'happy' };
}

function add(fx, particle) {
  if (fx.particles.length < MAX_PARTICLES) fx.particles.push({ age: 0, spin: rand(-6, 6), ...particle });
}

function burst(fx, count, kind, speed, extra) {
  for (let i = 0; i < count; i += 1) {
    const angle = kind === 'star' ? (i / count) * Math.PI * 2 : rand(-Math.PI, 0);
    const v = speed * rand(0.65, 1);
    add(fx, { kind, x: 0, y: -28, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, ...extra() });
  }
}

const flour = () => ({ life: rand(300, 520), size: rand(4, 10), gravity: 260, color: '#FFFFFF' });
const star = () => ({ life: rand(420, 620), size: rand(7, 12), gravity: 120, color: '#F2C230' });
const sweat = () => ({ life: 420, size: 6, gravity: 420, color: '#8CC4DE' });

function strike(fx, type, now) {
  fx.strikeAt = now;
  fx.strike = type;
  if (HITSTOP[type]) burst(fx, type === 'perfect' ? 18 : 12, 'dot', 230, flour);
  if (type === 'perfect') burst(fx, 16, 'star', 330, star);
  if (type === 'paws') burst(fx, 6, 'dot', 190, sweat);
}

function say(fx, key, color, now) {
  fx.popup = { key, color, at: now };
}

function setMood(fx, mood, until) {
  fx.mood = mood;
  fx.moodUntil = until;
}

const moodAt = (fx, now) => (now < fx.moodUntil ? fx.mood : 'happy');

function confetti(fx) {
  add(fx, {
    kind: 'paper',
    x: rand(-230, 230),
    y: -300,
    vx: rand(-20, 20),
    vy: rand(90, 160),
    life: 2200,
    size: rand(5, 9),
    gravity: 20,
    color: COLORS[Math.floor(rand(0, COLORS.length))],
  });
}

const frozen = (fx, now) => now - fx.strikeAt < (HITSTOP[fx.strike] || 0);

function move(particle, dt) {
  const s = dt / 1000;
  particle.age += dt;
  particle.vy += particle.gravity * s;
  particle.x += particle.vx * s;
  particle.y += particle.vy * s;
}

function stepFx(fx, dt, now) {
  if (frozen(fx, now)) return;
  fx.particles.forEach((particle) => move(particle, dt));
  fx.particles = fx.particles.filter((particle) => particle.age < particle.life);
}

function shakeAt(fx, now) {
  const age = now - fx.strikeAt;
  const amp = SHAKE[fx.strike] || 0;
  if (!amp || age >= SHAKE_MS) return [0, 0];
  const fade = amp * (1 - age / SHAKE_MS);
  return [Math.sin(age * 0.9) * fade, Math.cos(age * 0.7) * fade];
}

function squashAt(fx, now) {
  const stop = HITSTOP[fx.strike];
  if (!stop) return [1, 1];
  const k = Math.max(0, now - fx.strikeAt - stop) / SQUASH_MS;
  if (k >= 1) return [1, 1];
  if (k < 0.5) return [mix(1.35, 0.85, k * 2), mix(0.65, 1.25, k * 2)];
  return [mix(0.85, 1, k * 2 - 1), mix(1.25, 1, k * 2 - 1)];
}

function malletAt(fx, now) {
  const age = now - fx.strikeAt - (HITSTOP[fx.strike] || 0);
  const depth = HITSTOP[fx.strike] ? 1 : 0.2;
  return depth * Math.min(1, Math.max(0, 1 - (age - 60) / 160));
}

function popupAt(fx, now) {
  if (!fx.popup) return null;
  const k = (now - fx.popup.at) / POPUP_MS;
  return k < 1 ? { ...fx.popup, k } : null;
}
return { createFx, strike, say, setMood, moodAt, confetti, stepFx, shakeAt, squashAt, malletAt, popupAt };
})();
modules.i18n = (() => {
const LANGS = ['ja', 'es', 'en'];

const RANK_KANJI = { sho: '小吉', chu: '中吉', dai: '大吉', cho: '超大吉' };

const COPY = {
  ja: {
    pageTitle: 'おしょうがつ 2027 — ひつじの もちつき！',
    title: 'おしょうがつ 2027',
    year: 'ひつじどし',
    day: '{n}にちめ',
    day1: 'ひつじの もちつき！',
    day2: 'かがみもち',
    day3: 'ながーい おもち 108',
    day4: 'はつもうで',
    play: 'あそぶ',
    soon: 'じゅんびちゅう',
    sound: 'おと',
    score: 'てんすう',
    mochi: 'もち',
    streak: 'れんぞく {n}',
    fever: 'フィーバー',
    demo: '○が でたら ペッタン！',
    demoSkip: 'タッチで スタート',
    introHit: '○・★ が でたら タップ！',
    introWait: '✕ や おに の ときは まつ！',
    introGo: 'はじめる！',
    control: 'タッチ / クリック / スペース',
    good: 'いいね！',
    perfect: 'ぴったり！',
    paws: 'おてて あぶない！',
    oni: 'おにだった！',
    miss: 'おそい！',
    waited: 'がまん できた！',
    feverStart: 'フィーバー ×2！',
    paused: 'ひとやすみ',
    resume: 'つづける',
    menu: 'メニュー',
    retry: 'もういちど',
    best: 'さいこう {n}',
    newBest: 'しんきろく！',
    stats: 'ぴったり {p}・いいね {g}・れんぞく {s}',
    sho: 'しょうきち',
    chu: 'ちゅうきち',
    dai: 'だいきち',
    cho: 'ちょうだいきち',
  },
  es: {
    pageTitle: 'Shōgatsu 2027 — ひつじの もちつき！',
    title: 'Shōgatsu 2027',
    year: 'Año de la Oveja',
    day: 'Día {n}',
    day1: '¡El mochi de la ovejita!',
    day2: 'Kagami mochi',
    day3: 'Mochi largo 108',
    day4: 'Hatsumōde',
    play: 'Jugar',
    soon: 'Próximamente',
    sound: 'Sonido',
    score: 'Puntos',
    mochi: 'Mochi',
    streak: 'Racha {n}',
    fever: 'FEVER',
    demo: '¡Golpea cuando salga el ○!',
    demoSkip: 'Toca para empezar',
    introHit: '¡Toca cuando salga ○ o ★!',
    introWait: '¡Espera si sale ✕ o el Oni!',
    introGo: '¡Empezar!',
    control: 'Toque / clic / espacio',
    good: '¡Bien!',
    perfect: '¡Perfecto!',
    paws: '¡Cuidado, patitas!',
    oni: '¡Era el Oni!',
    miss: '¡Muy tarde!',
    waited: '¡Bien, esperaste!',
    feverStart: '¡FEVER ×2!',
    paused: 'Pausa',
    resume: 'Continuar',
    menu: 'Menú',
    retry: 'Otra vez',
    best: 'Récord {n}',
    newBest: '¡Nuevo récord!',
    stats: 'Perfectos {p} · Bien {g} · Racha {s}',
    sho: 'Pequeña fortuna',
    chu: 'Buena fortuna',
    dai: 'Gran fortuna',
    cho: '¡Fortuna inmensa!',
  },
  en: {
    pageTitle: 'Shōgatsu 2027 — ひつじの もちつき！',
    title: 'Shōgatsu 2027',
    year: 'Year of the Sheep',
    day: 'Day {n}',
    day1: "Little Sheep's Mochi!",
    day2: 'Kagami mochi',
    day3: 'Long mochi 108',
    day4: 'Hatsumōde',
    play: 'Play',
    soon: 'Coming soon',
    sound: 'Sound',
    score: 'Score',
    mochi: 'Mochi',
    streak: 'Streak {n}',
    fever: 'FEVER',
    demo: 'Pound when you see ○!',
    demoSkip: 'Tap to start',
    introHit: 'Tap when you see ○ or ★!',
    introWait: 'Wait on ✕ or the Oni!',
    introGo: 'Start!',
    control: 'Tap / click / space',
    good: 'Good!',
    perfect: 'Perfect!',
    paws: 'Watch the paws!',
    oni: 'It was the Oni!',
    miss: 'Too late!',
    waited: 'Nice waiting!',
    feverStart: 'FEVER ×2!',
    paused: 'Paused',
    resume: 'Continue',
    menu: 'Menu',
    retry: 'Try again',
    best: 'Best {n}',
    newBest: 'New record!',
    stats: 'Perfect {p} · Good {g} · Streak {s}',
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
modules.draw = (() => {
const { DURATION, FEVER_FULL, FEVER_CYCLES, currentCycle, feverLeft, inFever, pawsAt, phaseAt } = modules.game;
const { INK, RED, WASHI, GOLD, shape, ball, curve, at, label, starPath, sheep, arm, mortar, mochi, mallet, oni, kagami } = modules.art;
const { backdrop, feverRays } = modules.scenery;
const { malletAt, moodAt, popupAt, shakeAt, squashAt } = modules.fx;
const { t } = modules.i18n;

const LAYOUTS = {
  wide: {
    w: 910,
    h: 570,
    floor: 470,
    sun: [455, 250],
    sunR: 170,
    kadomatsu: [[75, 530, 1.15], [835, 530, 1.15]],
    scene: { x: 455, y: 385, s: 1.15 },
    finale: { x: 250, y: 400, s: 1.1 },
    menuSheep: { x: 455, y: 545, s: 1.15 },
    score: [24, 24],
    time: [250, 18, 380],
    fever: [250, 50, 380],
    streak: [886, 88, 'right'],
  },
  tall: {
    w: 390,
    h: 690,
    floor: 540,
    sun: [195, 330],
    sunR: 135,
    kadomatsu: [[36, 612, 0.72], [354, 612, 0.72]],
    scene: { x: 195, y: 465, s: 0.8 },
    finale: { x: 195, y: 605, s: 0.62 },
    menuSheep: { x: 195, y: 632, s: 0.95 },
    score: [16, 22],
    time: [16, 72, 358],
    fever: [16, 104, 358],
    streak: [218, 24, 'center'],
  },
};

const pickLayout = (width, height) => (width > height ? LAYOUTS.wide : LAYOUTS.tall);

const SIGNALS = {
  stop(c) {
    ball(c, [0, 0, 32], WASHI, 5);
    [[INK, 19], [RED, 12]].forEach(([color, width]) => curve(c, color, width, () => {
      c.moveTo(-13, -13);
      c.lineTo(13, 13);
      c.moveTo(13, -13);
      c.lineTo(-13, 13);
    }));
  },
  good(c) {
    [[INK, 21], ['#FFFFFF', 12]].forEach(([color, width]) => curve(c, color, width, () => {
      c.arc(0, 0, 26, 0, Math.PI * 2);
    }));
  },
  perfect(c, now) {
    at(c, { s: 1.08 + 0.06 * Math.sin(now / 45) }, () => shape(c, '#FFC928', () => starPath(c, 43), 5));
  },
};

function signalFor(phase, attempted) {
  if (phase === 'danger' || phase === 'oni') return 'stop';
  return attempted ? null : phase;
}

function drawSignal(c, pose, now) {
  const signal = signalFor(pose.phase, pose.attempted);
  if (signal) at(c, { y: -158 }, () => SIGNALS[signal](c, now));
}

function drawPaws(c, amount) {
  const reach = (from, to) => from + (to - from) * amount;
  arm(c, [-116, -16], [reach(-112, -50), reach(-12, -34)]);
  arm(c, [-92, -14], [reach(-82, -30), reach(-10, -12)]);
}

const PARTICLES = {
  dot(c, p) {
    ball(c, [0, 0, p.size * (1 - p.age / p.life / 2)], p.color, 1.5);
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

function drawOni(c, { pose, now }) {
  const rise = Math.min(1, (pose.local - pose.cycle.danger) / 90);
  oni(c, { rise, laughing: pose.attempted, loot: pose.attempted, now });
}

function drawTeam(c, view) {
  const { fx, now, pose } = view;
  const mood = moodAt(fx, now);
  const bob = Math.sin(now / 240) * 2.5;
  sheep(c, { x: 192, y: -30, s: 0.82, mood, ribbon: GOLD, bob: -bob });
  sheep(c, { x: -128, y: -58, s: 1.12, mood, bob, r: pose.paws * 0.08 });
}

function drawPopup(c, { fx, now, lang }) {
  const popup = popupAt(fx, now);
  if (!popup) return;
  c.globalAlpha = Math.min(1, (1 - popup.k) * 3);
  label(c, t(lang, popup.key), {
    x: 0, y: -234 - popup.k * 14, size: 30, color: popup.color, align: 'center', outline: 8, max: 440,
  });
  c.globalAlpha = 1;
}

function drawPounding(c, view) {
  const { fx, now, pose } = view;
  const papers = fx.particles.filter((p) => p.kind === 'paper');
  if (pose.fever) feverRays(c, now);
  drawParticles(c, papers);
  drawTeam(c, view);
  mortar(c);
  mochi(c, squashAt(fx, now), pose.fever);
  if (pose.phase === 'oni') drawOni(c, view);
  drawPaws(c, pose.paws);
  mallet(c, pose.strike ?? malletAt(fx, now));
  drawParticles(c, fx.particles.filter((p) => p.kind !== 'paper'));
  drawSignal(c, pose, now);
  drawPopup(c, view);
}

function gamePose(g, clock) {
  const cycle = currentCycle(g);
  const local = Math.max(0, clock - cycle.start);
  return {
    cycle,
    local,
    phase: phaseAt(cycle, local),
    paws: pawsAt(cycle, local),
    attempted: g.attempted,
    fever: inFever(g),
  };
}

function demoPose(local) {
  const cycle = { danger: 900, period: 2000, oni: false, feint: false, perfectFrom: 1200, perfectTo: 1800 };
  const swing = Math.max(0, 1 - Math.abs(local - 1480) / 130);
  return { cycle, local, phase: phaseAt(cycle, local), paws: pawsAt(cycle, local), attempted: false, fever: false, strike: swing };
}

function drawScore(c, { layout, game, lang }) {
  const [x, y] = layout.score;
  label(c, t(lang, 'score'), { x, y: y - 6, size: 13 });
  label(c, String(game.score), { x, y: y + 18, size: 32, color: RED });
}

function drawTime(c, { layout, clock }) {
  const [x, y, w] = layout.time;
  const left = Math.max(0, DURATION - clock);
  const urgent = left < 10000;
  const bar = w - 46;
  shape(c, WASHI, () => c.roundRect(x, y, bar, 22, 11), 4);
  if (left > 0) {
    shape(c, urgent ? RED : GOLD, () => c.roundRect(x + 3, y + 3, Math.max(16, (bar - 6) * (left / DURATION)), 16, 8), 0);
  }
  label(c, String(Math.ceil(left / 1000)), { x: x + w, y: y + 12, size: 24, align: 'right', color: urgent ? RED : INK });
}

function drawFever(c, { layout, game, lang, now }) {
  const [x, y, w] = layout.fever;
  const left = feverLeft(game);
  const filled = left ? (left / FEVER_CYCLES) * FEVER_FULL : game.bar;
  const cell = (w - 104) / FEVER_FULL;
  const glow = left && Math.sin(now / 80) > 0 ? '#FFD84A' : '#F0A020';
  label(c, left ? `${t(lang, 'fever')} ×2` : t(lang, 'fever'), { x, y: y + 9, size: 14, color: left ? RED : INK, max: 98 });
  for (let i = 0; i < FEVER_FULL; i += 1) {
    shape(c, i < filled ? glow : WASHI, () => c.roundRect(x + 104 + i * cell, y, cell - 5, 18, 6), 3);
  }
}

function drawStreak(c, { layout, game, lang }) {
  const [x, y, align] = layout.streak;
  if (game.streak > 1) label(c, t(lang, 'streak', { n: game.streak }), { x, y, size: 18, align, color: RED });
  label(c, `${t(lang, 'mochi')} ${game.mochi}`, { x, y: y + 24, size: 16, align });
}

function drawHud(c, view) {
  c.fillStyle = 'rgba(255, 248, 231, 0.86)';
  c.fillRect(0, 0, view.layout.w, view.layout === LAYOUTS.wide ? 78 : 130);
  drawScore(c, view);
  drawTime(c, view);
  drawFever(c, view);
  drawStreak(c, view);
}

function drawDemo(c, { layout, lang }) {
  const y = layout === LAYOUTS.wide ? 36 : 88;
  label(c, t(lang, 'demo'), { x: layout.w / 2, y, size: 25, color: RED, align: 'center', max: layout.w - 30 });
  label(c, t(lang, 'demoSkip'), { x: layout.w / 2, y: y + 32, size: 16, align: 'center' });
}

function inScene(c, place, [dx, dy], paint) {
  at(c, { x: place.x + dx, y: place.y + dy, s: place.s }, paint);
}

function drawFinale(c, view) {
  const { layout, now } = view;
  const bob = Math.abs(Math.sin(now / 260)) * -8;
  inScene(c, layout.finale, [0, 0], () => {
    sheep(c, { x: -142, y: 20, mood: 'joy', bob });
    sheep(c, { x: 142, y: 20, mood: 'joy', ribbon: GOLD, bob: -8 - bob });
    kagami(c);
    drawParticles(c, view.fx.particles);
  });
}

function drawPlay(c, view) {
  inScene(c, view.layout.scene, view.still ? [0, 0] : shakeAt(view.fx, view.now), () => drawPounding(c, view));
  if (view.mode === 'demo') drawDemo(c, view);
  else drawHud(c, view);
}

const SCREENS = {
  menu(c, { layout, now }) {
    sheep(c, { ...layout.menuSheep, mood: 'joy', bob: Math.sin(now / 300) * 5 });
  },
  demo: drawPlay,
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
return { LAYOUTS, pickLayout, signalFor, gamePose, demoPose, render };
})();
modules.audio = (() => {
const midi = (note) => 440 * 2 ** ((note - 69) / 12);
const STEP_S = 0.25;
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

const SOUNDS = {
  good(a, at) {
    noise(a, { at, length: 0.09, peak: 0.5, frequency: 1100 });
    tone(a, { from: 150, to: 55, at, length: 0.14, peak: 0.7 });
  },
  perfect(a, at) {
    SOUNDS.good(a, at);
    [81, 84, 88].forEach((note, i) => koto(a, note, at + i * 0.045, 0.14));
  },
  paws(a, at) {
    tone(a, { type: 'triangle', from: 520, to: 300, at, length: 0.2, peak: 0.25 });
  },
  miss(a, at) {
    tone(a, { from: 260, to: 190, at, length: 0.18, peak: 0.16 });
  },
  oniAlert(a, at) {
    tone(a, { type: 'square', from: midi(65), at, length: 0.12, peak: 0.12 });
    tone(a, { type: 'square', from: midi(59), at: at + 0.12, length: 0.2, peak: 0.12 });
    [0, 0.06, 0.13, 0.17, 0.26].forEach((delay) => {
      noise(a, { at: at + delay, length: 0.03, peak: 0.16, type: 'highpass', frequency: 4200 });
    });
  },
  oni(a, at) {
    [0, 0.1, 0.2, 0.3].forEach((delay, i) => {
      tone(a, { type: 'triangle', from: 400 - i * 35, to: 270 - i * 25, at: at + delay, length: 0.09, peak: 0.28 });
    });
  },
  waited(a, at) {
    koto(a, 76, at, 0.16);
  },
  cue(a, at) {
    tone(a, { from: 980, to: 820, at, length: 0.05, peak: 0.08 });
  },
  fever(a, at) {
    [69, 71, 72, 76, 77, 81].forEach((note, i) => koto(a, note, at + i * 0.05, 0.18));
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
    a.nextAt += STEP_S;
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
  const a = { ctx: null, muted, timer: 0, step: 0, nextAt: 0 };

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
    startMusic() {
      stopMusic();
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
  const meta = { v: version || '0.1.0' };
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

const dayHtml = (day) => `
  <span class="cap"></span>
  <span class="num" data-day="${day}"></span>
  <canvas width="192" height="192" aria-hidden="true"></canvas>
  <span class="name" data-i18n="day${day}"></span>
  <span class="tag" data-i18n="${day === 1 ? 'play' : 'soon'}"></span>`;

function buildLantern(day, onDay) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = day === 1 ? 'lantern lit' : 'lantern';
  button.innerHTML = dayHtml(day);
  if (day > 1) button.setAttribute('aria-disabled', 'true');
  button.addEventListener('click', () => onDay(day, button));
  drawIcon(button.querySelector('canvas'), day);
  return button;
}

function buildLang(lang, onLang) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.lang = lang;
  button.textContent = lang.toUpperCase();
  button.addEventListener('click', () => onLang(lang));
  return button;
}

function buildMenu({ onDay, onLang }) {
  qs('lanterns').append(...[1, 2, 3, 4].map((day) => buildLantern(day, onDay)));
  qs('langs').append(...LANGS.map((lang) => buildLang(lang, onLang)));
}

function wiggle(button) {
  button.classList.remove('wiggle');
  button.getBoundingClientRect();
  button.classList.add('wiggle');
}

function syncText(lang) {
  document.documentElement.lang = lang;
  document.title = t(lang, 'pageTitle');
  document.querySelectorAll('[data-i18n]').forEach((node) => {
    node.textContent = t(lang, node.dataset.i18n);
  });
  document.querySelectorAll('[data-day]').forEach((node) => {
    node.textContent = t(lang, 'day', { n: node.dataset.day });
  });
  document.querySelectorAll('[data-lang]').forEach((node) => {
    node.setAttribute('aria-pressed', String(node.dataset.lang === lang));
  });
  qs('btn-sound').setAttribute('aria-label', t(lang, 'sound'));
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
  qs('result-stats').textContent = t(lang, 'stats', {
    p: game.counts.perfect,
    g: game.counts.good,
    s: game.bestStreak,
  });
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
return { load, save, buildMenu, wiggle, syncText, syncSound, syncResult, setMode, focusOn, onClick };
})();
modules.main = (() => {
const { GAME_ID, VERSION, DURATION, advance, createGame, hit, rankFor } = modules.game;
const { demoPose, gamePose, pickLayout, render } = modules.draw;
const { confetti, createFx, say, setMood, stepFx, strike } = modules.fx;
const { createAudio } = modules.audio;
const { pickLang } = modules.i18n;
const { createTracker } = modules.telemetry;
const { mountFeedback } = modules.feedback;
const ui = modules.ui;

const DEMO_MS = 2000;
const CARD_DELAY_MS = 1300;
const GOOD_COLOR = '#FFFFFF';
const PERFECT_COLOR = '#FFD84A';
const BAD_COLOR = '#FF9A8F';

const stage = document.getElementById('stage');
const canvas = document.getElementById('game');
const context = canvas.getContext('2d');
const lang = pickLang(ui.load('lang'), navigator.language);
document.documentElement.lang = lang;

const app = {
  mode: 'menu',
  lang,
  muted: ui.load('muted') === '1',
  best: Number(ui.load('best')) || 0,
  game: createGame(),
  fx: createFx(),
  startAt: 0,
  pausedAt: 0,
  resumeMode: 'play',
  closedAt: 0,
  lastFrame: 0,
  confettiAt: 0,
  cue: '',
  demoSeen: false,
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

function beginPlay(now) {
  app.game = createGame();
  app.fx = createFx();
  app.startAt = now;
  app.cue = '';
  app.demoSeen = true;
  setMode('play');
  audio.startMusic();
  tracker.track('game_start', { level: 1 });
}

function start() {
  const now = performance.now();
  document.activeElement?.blur();
  audio.unlock();
  if (app.demoSeen) {
    beginPlay(now);
    return;
  }
  app.fx = createFx();
  app.startAt = now;
  setMode('demo');
}

function showMenu() {
  audio.stopMusic();
  setMode('menu');
}

function trackResult(rank) {
  const { score, counts, bestStreak, fevers, mochi } = app.game;
  tracker.track('game_over', {
    level: 1,
    score,
    duration_s: DURATION / 1000,
    meta: { rank, ...counts, streak: bestStreak, fevers, mochi },
  });
}

function finish(now) {
  const { score } = app.game;
  const rank = rankFor(score);
  const isRecord = score > app.best;
  app.best = Math.max(app.best, score);
  ui.save('best', app.best);
  app.result = { game: app.game, rank, best: app.best, isRecord };
  app.closedAt = now;
  app.fx = createFx();
  audio.stopMusic();
  audio.play('bell');
  ui.syncResult(app.lang, app.result);
  setMode('closing');
  trackResult(rank);
}

const colorFor = { good: GOOD_COLOR, perfect: PERFECT_COLOR, waited: GOOD_COLOR };

function react(event, now) {
  const good = Boolean(colorFor[event.type]);
  if (event.type !== 'waited' && event.type !== 'miss') strike(app.fx, event.type, now);
  say(app.fx, event.feverStart ? 'feverStart' : event.type, colorFor[event.type] || BAD_COLOR, now);
  setMood(app.fx, good ? 'joy' : 'oops', now + 420);
  audio.play(event.type);
  if (event.feverStart) audio.play('fever');
}

function handle(events, now) {
  events.forEach((event) => {
    if (event.type === 'over') finish(now);
    else react(event, now);
  });
}

function press() {
  const now = performance.now();
  if (app.mode === 'demo') {
    if (now - app.startAt >= 350) beginPlay(now);
  } else if (app.mode === 'play') {
    handle(hit(app.game, now - app.startAt), now);
  }
}

function pause() {
  if (app.mode !== 'play' && app.mode !== 'demo') return;
  app.pausedAt = performance.now();
  app.resumeMode = app.mode;
  audio.suspend();
  setMode('paused');
  ui.focusOn('btn-resume');
}

function resume() {
  const gap = performance.now() - app.pausedAt;
  app.startAt += gap;
  app.fx.strikeAt += gap;
  app.fx.moodUntil += gap;
  document.activeElement?.blur();
  audio.unlock();
  setMode(app.resumeMode);
}

function playCue(pose) {
  const cue = `${pose.cycle.number}:${pose.phase === 'perfect' ? 'good' : pose.phase}`;
  if (cue === app.cue) return;
  app.cue = cue;
  if (pose.phase === 'oni') audio.play('oniAlert');
  else if (pose.phase === 'good') audio.play('cue');
}

function sprinkle(now, active) {
  if (!active || app.still || now < app.confettiAt) return;
  app.confettiAt = now + 70;
  confetti(app.fx);
}

const UPDATES = {
  demo() {},
  play(now) {
    handle(advance(app.game, now - app.startAt), now);
    if (app.mode !== 'play') return;
    const pose = gamePose(app.game, now - app.startAt);
    playCue(pose);
    sprinkle(now, pose.fever);
  },
  closing(now) {
    sprinkle(now, true);
    if (now - app.closedAt < CARD_DELAY_MS) return;
    setMode('result');
    ui.focusOn('btn-retry');
  },
  result(now) {
    sprinkle(now, app.result.rank !== 'sho');
  },
};

function currentPose(clock) {
  const demo = app.mode === 'demo' || (app.mode === 'paused' && app.resumeMode === 'demo');
  return demo ? demoPose(clock % DEMO_MS) : gamePose(app.game, clock);
}

function frame() {
  const now = performance.now();
  const dt = Math.min(50, now - app.lastFrame);
  app.lastFrame = now;
  UPDATES[app.mode]?.(now);
  const paused = app.mode === 'paused';
  const viewNow = paused ? app.pausedAt : now;
  const clock = Math.max(0, viewNow - app.startAt);
  if (!paused) stepFx(app.fx, dt, now);
  render(context, { ...app, now: viewNow, clock, pose: currentPose(clock) });
  requestAnimationFrame(frame);
}

function setLang(value) {
  app.lang = value;
  ui.save('lang', value);
  ui.syncText(value);
  feedback.syncCopy();
}

function toggleSound(event) {
  app.muted = !app.muted;
  ui.save('muted', app.muted ? 1 : 0);
  audio.setMuted(app.muted);
  ui.syncSound(app.muted);
  event.currentTarget.blur();
}

function onDay(day, button) {
  if (day === 1) start();
  else ui.wiggle(button);
}

function onPointer(event) {
  if (event.button !== 0 || event.target.closest('button')) return;
  press();
}

function onKey(event) {
  const active = app.mode === 'play' || app.mode === 'demo';
  if (event.code !== 'Space' || !active) return;
  event.preventDefault();
  if (!event.repeat) press();
}

const feedback = mountFeedback({
  game: GAME_ID,
  version: VERSION,
  getContext: () => ({ dpr: devicePixelRatio, screen: app.mode, score: app.game.score }),
});

function registerWorker() {
  if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return;
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

ui.buildMenu({ onDay, onLang: setLang });
ui.syncText(app.lang);
ui.syncSound(app.muted);
ui.onClick('btn-sound', toggleSound);
ui.onClick('btn-go', () => beginPlay(performance.now()));
ui.onClick('btn-resume', resume);
ui.onClick('btn-pause-menu', showMenu);
ui.onClick('btn-retry', start);
ui.onClick('btn-menu', showMenu);
addEventListener('resize', resize);
addEventListener('pointerdown', onPointer);
addEventListener('keydown', onKey);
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
