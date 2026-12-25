import { INK, RED, WASHI, GOLD, shape, ball, curve, at } from './art.mjs';

const HAIR = '#3A3140';
const PINK = '#F59CA6';
const WOOL = '#FFFDF6';

export const PIECE_SIZE = { nose: [19, 16], mouth: [25, 14], eyes: [58, 19] };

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

export function feature(c, kind, loose) {
  const [rx, ry] = PIECE_SIZE[kind];
  if (loose) ball(c, [0, 0, rx + 5, ry + 5], '#FFE9A8');
  FEATURES[kind](c);
}

export function okame(c) {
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

export function spinTop(c, turn) {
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

export function rotor(c, now) {
  const reach = 40 + 50 * Math.abs(Math.cos(now / 28));
  ball(c, [0, 0, 92, 11], 'rgba(140, 196, 222, 0.5)', 0);
  ball(c, [0, 0, reach, 7], GOLD);
}

export function darumaBody(c) {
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

export function openEye(c) {
  ball(c, [0, 0, 55], '#FFFFFF', 5);
  ball(c, [0, 2, 36], INK, 0);
  ball(c, [12, -12, 11], '#FFFFFF', 0);
}

export function woolBrow(c) {
  const puffs = [-48, -24, 0, 24, 48].map((x) => [x, -Math.cos(x / 32) * 9, 21]);
  puffs.forEach((puff) => ball(c, puff, WOOL, 7));
  puffs.forEach((puff) => ball(c, puff, WOOL, 0));
}

export function flatBrow(c) {
  curve(c, INK, 11, () => {
    c.moveTo(-40, 4);
    c.quadraticCurveTo(0, -14, 40, 4);
  });
}
