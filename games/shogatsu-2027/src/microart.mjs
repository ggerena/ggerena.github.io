import { INK, RED, WASHI, GOLD, shape, ball, curve, at, starPath, sheep, arm, mortar, mochi, mallet, oniBust, mikan, kagami } from './art.mjs';
import { EXTRA_SCENES, moodOf } from './microart-extra.mjs';
import { FINAL_SCENES } from './microart-final.mjs';
import { SNOW_ONIS, SNOW_TELL, SNOW_Y, MIKAN_TOP, ballAt, bellPower, bellZone, flockAt, mikanAt, mikanTop, mochiAt } from './microgames.mjs';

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

const SCENES = { mochi: drawMochi, snow: drawSnow, bell: drawBell, mikan: drawMikan, sheep: drawFlock, ...EXTRA_SCENES, ...FINAL_SCENES };

export const drawMicro = (c, s, view) => SCENES[s.id](c, s, view);
