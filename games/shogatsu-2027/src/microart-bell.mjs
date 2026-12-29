import { INK, WASHI, GOLD, LIGHT, shape, ball, curve, at, sheep } from './art.mjs';
import { outlined } from './gesture-kit.mjs';
import { moodOf } from './microart-extra.mjs';
import { bellPower, bellZone } from './microgames.mjs';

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

export const gaugeX = (k) => -140 + 280 * k;

function gauge(c, power, zone, marker = WASHI) {
  shape(c, WASHI, () => c.roundRect(-144, 134, 288, 30, 12), 5);
  shape(c, LIGHT, () => c.rect(gaugeX(zone.from), 137, 280 * (zone.to - zone.from), 24), 3);
  shape(c, marker, () => c.roundRect(gaugeX(power) - 6, 124, 12, 50, 5), 4);
}

const MISS_COLORS = { weak: '#5BB4E5', strong: '#FF5A4A' };

export const isBellMiss = (s) => s.id === 'bell' && s.why in MISS_COLORS;

export function drawBellMiss(c, s) {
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

export function drawBell(c, s, { now, age }) {
  const power = bellPower(s);
  const won = s.outcome === 'win';
  const strike = won ? Math.min(1, age / 60) : 0;
  const head = 26 - power * 70 * (1 - strike) + strike * 16;
  bigBell(c, won ? Math.sin(age / 50) * 0.07 : 0);
  log(c, head);
  sheep(c, { x: head - 118, y: 82, s: 0.72, mood: moodOf(s), bob: Math.sin(now / 200) * 2, r: -power * 0.2 });
  gauge(c, power, bellZone(s));
}
