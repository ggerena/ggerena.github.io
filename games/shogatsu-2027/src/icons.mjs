import { at, sheep, mochi, mortar, mikan, oniBust, shape, ball, GOLD, INK, curve } from './art.mjs';
import { bowl, envelope, kite, noodles, oniKing, paddle, shuttle } from './props.mjs';
import { darumaBody, feature, flatBrow, okame, openEye, spinTop } from './props-final.mjs';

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

export function drawIcon(canvas, id) {
  const c = canvas.getContext('2d');
  c.lineJoin = 'round';
  c.lineCap = 'round';
  at(c, { x: canvas.width / 2, y: canvas.height / 2, s: canvas.width / 150 }, () => ICONS[id](c));
}
