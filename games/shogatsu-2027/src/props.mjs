import { INK, RED, WASHI, GOLD, shape, ball, curve, at, oniBust } from './art.mjs';

const NIGHT = '#3A3140';
const PAPER = '#FFFFFF';

export function kite(c) {
  curve(c, INK, 3, () => {
    c.moveTo(-14, 26);
    c.quadraticCurveTo(-24, 44, -12, 58);
    c.moveTo(14, 26);
    c.quadraticCurveTo(24, 44, 12, 58);
  });
  shape(c, WASHI, () => c.rect(-32, -50, 64, 76));
  ball(c, [0, -14, 19], RED, 0);
}

export function envelope(c, oni = false) {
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

export function bowl(c) {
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

export function noodles(c, height, wave = 0) {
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

export function mask(c, hits) {
  if (hits > 2) return;
  maskHalf(c, -1);
  if (hits < 2) maskHalf(c, 1);
  curve(c, INK, 4, () => CRACKS[hits].forEach(([x, y]) => c.lineTo(x, y)));
}

export function oniKing(c, hits = 3) {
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

export function paddle(c) {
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

export function shuttle(c) {
  [[-0.55, '#C8102E'], [0, '#FFD84A'], [0.55, '#4E8B4A']].forEach(([r, color]) => at(c, { r }, () => {
    ball(c, [0, -22, 8, 17], color, 3);
  }));
  ball(c, [0, 2, 11], '#59413A');
}

export function paperBall(c) {
  ball(c, [0, 0, 21], PAPER);
  curve(c, '#B9AFA6', 3, () => {
    c.moveTo(-12, -6);
    c.lineTo(-2, 2);
    c.lineTo(10, -8);
    c.moveTo(-2, 2);
    c.lineTo(2, 13);
  });
}
