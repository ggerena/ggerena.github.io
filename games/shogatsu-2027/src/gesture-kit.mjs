import { INK, RED, LIGHT, shape, curve, at } from './art.mjs';
import { mix } from './micro-core.mjs';

export const FULL = Math.PI * 2;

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

export function outlined(c, color, width, path) {
  curve(c, INK, width + 6, path);
  curve(c, color, width, path);
}

export function finger(c, { x, y, s = 0.9 }, down) {
  at(c, { x, y, s }, () => {
    if (down) outlined(c, LIGHT, 6, () => c.arc(0, 0, 24, 0, FULL));
    at(c, { y: down ? 2 : 26 }, () => hand(c));
  });
}

export function burst(c, { x, y }) {
  outlined(c, LIGHT, 5, () => [-2.4, -1.57, -0.74].forEach((angle) => {
    c.moveTo(x + Math.cos(angle) * 24, y + Math.sin(angle) * 24);
    c.lineTo(x + Math.cos(angle) * 38, y + Math.sin(angle) * 38);
  }));
}

export function route(c, from, to) {
  c.setLineDash([7, 15]);
  outlined(c, '#FFFFFF', 5, () => {
    c.moveTo(from.x, from.y);
    c.lineTo(to.x, to.y);
  });
  c.setLineDash([]);
}

export function ghost(c, place, paint) {
  at(c, place, () => {
    c.globalAlpha *= 0.65;
    paint();
  });
}

export function carry(c, { from, to, k, paint }) {
  const spot = mix(from, to, k);
  route(c, from, to);
  ghost(c, spot, () => paint(c));
  finger(c, { x: spot.x, y: spot.y + 8 }, true);
}

export function arrow(c, { x, y }, side) {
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

export function verdict(c, good) {
  outlined(c, good ? LIGHT : RED, 7, () => (good ? TICK : CROSS).forEach(([x, y]) => c.lineTo(x, y)));
}
