// 2003 street race: port and avenue at night, wet asphalt, neon arches and cars with lights under the floor.
import { STREET_CFG } from '../road-sim.mjs';
import { hash } from './apex-textures.mjs';
import { HORIZON } from './apex-view.mjs';
import { bake, fade, glow, softLight } from './bakery.mjs';
import { TUNER_CARS } from './glide-cars.mjs';
import { SKY_H, SKY_W, cloud, lamp, sky, speckle, tower } from './glide-art.mjs';

const both = (place) => [-1, 1].flatMap(place);

const CRATES = ['#b8402c', '#2c6c8c', '#c88c24', '#3c7c4c', '#6c4888'];
const stack = (seed) => bake(260, 150, (g, w, h) => {
  for (let row = 0; row < 3; row++) {
    for (let k = 0; k < 2; k++) {
      if (row === 2 && hash(seed, k) > 0.6) continue;
      const [x, y, cw, ch] = [k * (w / 2) + 2, h - (row + 1) * (h / 3) + 2, w / 2 - 4, h / 3 - 3];
      g.fillStyle = CRATES[Math.floor(hash(seed, row * 2 + k) * CRATES.length)];
      g.fillRect(x, y, cw, ch);
      g.fillStyle = 'rgba(4, 8, 14, 0.34)';
      for (let rib = 4; rib < cw; rib += 9) g.fillRect(x + rib, y + 2, 4, ch - 4);
      g.fillStyle = fade(g, [0, y, 0, y + ch], [[0, 'rgba(190, 255, 190, 0.22)'], [1, 'rgba(0, 6, 12, 0.6)']]);
      g.fillRect(x, y, cw, ch);
    }
  }
});
const STACKS = [2, 5, 9, 14].map(stack);

const crane = bake(260, 340, (g, w, h) => {
  g.strokeStyle = '#d8842c';
  g.lineWidth = 7;
  g.beginPath();
  for (const [ax, ay, bx, by] of [[0.3, 1, 0.36, 0.2], [0.62, 1, 0.56, 0.2], [0.33, 0.62, 0.59, 0.62], [0.02, 0.24, 0.98, 0.24], [0.46, 0.04, 0.06, 0.23], [0.46, 0.04, 0.92, 0.23], [0.46, 0.04, 0.46, 0.24]]) {
    g.moveTo(ax * w, ay * h);
    g.lineTo(bx * w, by * h);
  }
  g.stroke();
  for (const [x, y] of [[0.46, 0.04], [0.03, 0.24], [0.97, 0.24]]) glow(g, w * x, h * y, 16, [[0, 'rgba(255, 70, 60, 1)'], [1, 'rgba(255, 40, 40, 0)']]);
});

// Neon hoop across the avenue: two posts and a double tube.
const arch = (outer, inner) => bake(560, 260, (g, w, h) => {
  const tube = (inset, color, width) => {
    g.strokeStyle = color;
    g.shadowColor = color;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(w * (0.04 + inset), h);
    g.lineTo(w * (0.04 + inset), h * (0.42 + inset));
    g.quadraticCurveTo(w * (0.05 + inset), h * (0.08 + inset * 2), w * 0.3, h * (0.08 + inset * 2));
    g.lineTo(w * 0.7, h * (0.08 + inset * 2));
    g.quadraticCurveTo(w * (0.95 - inset), h * (0.08 + inset * 2), w * (0.96 - inset), h * (0.42 + inset));
    g.lineTo(w * (0.96 - inset), h);
    g.stroke();
  };
  tube(0.01, '#141a22', 22);
  g.shadowBlur = 16;
  tube(0, outer, 6);
  tube(0.022, inner, 4);
});
const ARCHES = [arch('#5cff8c', '#e8ffe8'), arch('#b46cff', '#ff7ce0'), arch('#38c8ff', '#e8fbff')];

const billboard = (text, color) => bake(220, 200, (g, w, h) => {
  g.fillStyle = '#20282e';
  g.fillRect(w * 0.22, h * 0.5, 8, h * 0.5);
  g.fillRect(w * 0.74, h * 0.5, 8, h * 0.5);
  g.fillStyle = '#06090d';
  g.fillRect(0, 0, w, h * 0.55);
  g.strokeStyle = color;
  g.lineWidth = 5;
  g.shadowColor = color;
  g.shadowBlur = 12;
  g.strokeRect(6, 6, w - 12, h * 0.55 - 12);
  g.fillStyle = color;
  g.font = 'italic 900 48px "Arial Black", Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let k = 0; k < 2; k++) g.fillText(text, w / 2, h * 0.28, w * 0.82);
});
const SIGNS = [billboard('NITRO', '#5cff8c'), billboard('24 H', '#ffb038'), billboard('TUNING', '#c07cff'), billboard('DRIFT', '#38c8ff')];
const BLOCKS = [tower({ seed: 44, sign: { text: 'GARAGE', color: '#5cff8c' } }), tower({ seed: 51 }), tower({ seed: 58, sign: { text: 'CLUB', color: '#c07cff' } }), tower({ seed: 63 })];
const LAMP = lamp({ post: '#4a5a58', light: '206, 255, 190' });

const lamps = both((side) => ({ art: LAMP, h: 8.5, x: side * 8.4, flip: side, light: [190, 255, 180] }));
const gate = (k) => ({ art: ARCHES[k % ARCHES.length], h: 8.4, wide: 17, x: 0, flash: true });
const sign = (k, side) => ({ art: SIGNS[Math.floor(hash(k, 8) * SIGNS.length)], h: 6, x: side * 10, flash: true });

function drawNight(g) {
  g.fillStyle = fade(g, [0, 0, 0, HORIZON], [[0, '#03060e'], [0.45, '#0a1c2a'], [0.8, '#1f4a44'], [1, '#6c9c54']]);
  g.fillRect(0, 0, SKY_W, SKY_H);
  for (let k = 0; k < 60; k++) {
    g.fillStyle = `rgba(220, 240, 255, ${0.2 + hash(k, 4) * 0.5})`;
    g.fillRect(hash(k, 1) * SKY_W, hash(k, 2) * 80, 1, 1);
  }
  for (let k = 0; k < 7; k++) cloud(g, k * 150 + 30, 78 + hash(k, 6) * 50, 30, k % 2 ? '70, 110, 84' : '30, 58, 66', k * 5);
  glow(g, 210, 46, 60, [[0, 'rgba(244, 252, 236, 1)'], [0.24, 'rgba(236, 248, 226, 1)'], [0.27, 'rgba(200, 236, 210, 0.3)'], [1, 'rgba(160, 220, 190, 0)']]);
  for (let k = 0; k < 66; k++) {
    const [x, w, h] = [k * 16 + hash(k, 12) * 7, 9 + hash(k, 13) * 11, 12 + hash(k, 14) ** 2 * 54];
    g.fillStyle = fade(g, [0, HORIZON - h, 0, SKY_H], [[0, '#08121c'], [1, '#1c3a38']]);
    g.fillRect(x, HORIZON - h, w, h + 6);
    g.fillStyle = k % 4 ? 'rgba(214, 255, 176, 0.8)' : 'rgba(192, 124, 255, 0.9)';
    for (let n = 0; n < h / 5; n++) if (hash(k, n + 19) > 0.5) g.fillRect(x + 2 + hash(n, k + 3) * (w - 5), HORIZON - h + 3 + n * 5, 1.6, 1.6);
  }
}

const HALO = Object.fromEntries(['255, 60, 190', '60, 214, 255', '184, 110, 255', '255, 180, 50', '110, 255, 130'].map((ink) => [ink, softLight(ink)]));
const [MAGENTA, ...REST] = Object.values(HALO);

export const STREET_THEME = {
  era: 'street',
  cfg: STREET_CFG,
  cars: TUNER_CARS,
  fog: [58, 92, 74],
  haze: 128,
  ground: [10, 18, 22],
  verge: [30, 40, 44],
  road: [26, 31, 38],
  line: [236, 240, 206],
  rail: [[34, 52, 54], [120, 255, 160]],
  texture: speckle(128, ['52, 62, 70', '10, 14, 20'], 130, 10),
  mirror: 0.5,
  wet: true,
  night: true,
  bloom: 0.7,
  flame: softLight('90, 170, 255'),
  soft: [0.06, 0.05],
  shade: [0.55, 0],
  beam: 0.34,
  halo: { hero: MAGENTA, rivals: REST },
  sky: sky(1.5, drawNight),
  scenes: {
    strip: {
      verge: 5,
      props: (k) => [
        ...both((side) => ({ art: BLOCKS[Math.floor(hash(k, side + 30) * BLOCKS.length)], h: 14 + hash(k, side + 32) * 14, x: side * (22 + hash(k, side + 36) * 4), wide: 13, block: 9 })),
        ...(k % 3 === 0 ? [gate(k / 3)] : k % 3 === 1 ? lamps : [sign(k, k % 2 ? 1 : -1)]),
      ],
    },
    harbor: {
      verge: 4,
      props: (k) => [
        ...both((side) => ({ art: STACKS[Math.floor(hash(k, side + 40) * STACKS.length)], h: 7.5, x: side * (15 + hash(k, side + 44) * 6) })),
        ...(k % 5 === 0 ? [{ art: crane, h: 32, x: (k % 2 ? 1 : -1) * 30 }] : []), ...(k % 2 ? lamps : []),
      ],
    },
    flyover: { verge: 1, left: [8, 24, 32], right: [8, 24, 32], props: (k) => (k % 2 ? lamps : [gate(k / 2)]) },
  },
};
