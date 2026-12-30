import { MEADOW_CFG } from '../road-sim.mjs';
import { hash } from './apex-textures.mjs';
import { bake, fade, softLight } from './bakery.mjs';
import { MEADOW_CARS } from './glide-cars.mjs';
import { backdrop, beside, cloud, mountains, pine, roundTree, sky, speckle } from './glide-art.mjs';

const GRASS = speckle(256, ['120, 200, 84', '52, 128, 56', '150, 214, 96', '70, 150, 60'], 260, 16);
const OAK = roundTree({ size: 220, leaves: ['34, 92, 44', '56, 130, 52', '96, 172, 66', '146, 208, 92'], wood: '#6b4a30', seed: 5 });
const FIR = pine({ size: 260, leaves: ['70, 150, 92', '36, 104, 70', '20, 66, 52'], wood: '#5b4029' });

const SHRUB = roundTree({ size: 120, leaves: ['46, 84, 48', '72, 116, 58', '108, 150, 74'], wood: '#5b4029', seed: 23, count: 60 });

const bank = bake(300, 90, (g, w, h) => {
  g.fillStyle = fade(g, [0, 0, 0, h], [[0, '#7c9a58'], [0.22, '#8a7a52'], [1, '#6a5640']]);
  g.beginPath();
  g.moveTo(0, h);
  g.quadraticCurveTo(w * 0.2, h * 0.02, w * 0.52, h * 0.12);
  g.quadraticCurveTo(w * 0.86, h * 0.1, w, h);
  g.fill();
  g.fillStyle = 'rgba(52, 40, 30, 0.35)';
  for (let k = 0; k < 24; k++) g.fillRect(w * (0.12 + hash(k, 3) * 0.74), h * (0.36 + hash(k, 4) * 0.58), 4 + hash(k, 5) * 9, 3);
});

const tape = bake(200, 60, (g, w, h) => {
  g.fillStyle = '#d8d0b8';
  for (const x of [0.02, 0.48, 0.94]) g.fillRect(w * x, h * 0.1, 6, h * 0.9);
  for (let k = 0; k < 14; k++) {
    g.fillStyle = k % 2 ? '#f6f2e6' : '#d8362c';
    g.fillRect(w * 0.03 + k * (w * 0.067), h * 0.28 + Math.sin((k / 13) * Math.PI * 2) ** 2 * 5, w * 0.068, 9);
  }
});

const bendSign = bake(90, 110, (g, w, h) => {
  g.fillStyle = '#6c5a44';
  g.fillRect(w * 0.46, h * 0.5, 7, h * 0.5);
  g.fillStyle = '#f4d23c';
  g.fillRect(0, 0, w, h * 0.6);
  g.fillStyle = '#20242a';
  g.beginPath();
  [[0.2, 0.24], [0.56, 0.24], [0.56, 0.1], [0.88, 0.3], [0.56, 0.5], [0.56, 0.36], [0.2, 0.36]].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * w, y * h));
  g.fill();
});

const some = (share, place) => (k, enters) => (hash(k, 71) < share ? place(k, enters) : []);
const banks = (k) => [{ art: bank, h: 1.5 + hash(k, 31) * 1.1, wide: 13, x: (k % 2 ? 1 : -1) * 14.5 }];
const country = (trees, share) => (k) => [
  ...banks(k), ...some(share, trees)(k), ...(k % 5 === 2 ? [{ art: tape, h: 1.1, wide: 4, x: 9.6 }] : []),
  ...(k % 3 ? [] : [{ art: SHRUB, h: 1.8, x: -9.8 - hash(k, 8) * 3 }]), ...(k % 11 === 5 ? [{ art: bendSign, h: 2.1, x: -9.2 }] : []),
];

export const MEADOW_THEME = {
  era: 'sixty-four-bit',
  cfg: MEADOW_CFG,
  cars: MEADOW_CARS,
  fog: [188, 214, 212],
  haze: 70,
  soft: [0.11, 0.06],
  shade: [0.34, 0.1],
  dust: softLight('196, 170, 128'),
  ground: [104, 148, 80],
  verge: [128, 140, 84],
  road: [164, 138, 102],
  texture: speckle(128, ['190, 166, 128', '128, 104, 76'], 150, 7),
  sky: sky(1, (g) => {
    backdrop(g, [[0, '#4a8cc8'], [0.55, '#9cc4d8'], [1, '#cfe0dc']]);
    for (let k = 0; k < 9; k++) cloud(g, k * 118 + hash(k, 1) * 50, 34 + hash(k, 2) * 66, 26 + hash(k, 3) * 22, '255, 255, 255', k * 3);
    mountains(g, { seed: 4, height: 74, stops: [[0, '#93b0bc'], [1, '#c2d8d6']] });
    mountains(g, { seed: 9, height: 38, stops: [[0, '#7ea48c'], [1, '#bcd4cc']] });
  }),
  scenes: {
    field: { verge: 3, texture: GRASS, gravel: [184, 164, 130], rut: [122, 98, 70], props: country(beside(OAK, 9, 13, 16), 0.6) },
    lake: {
      verge: 2.5, right: [112, 160, 178], road: [146, 140, 130], gravel: [176, 170, 156], rut: [108, 102, 96],
      props: (k) => [...some(0.55, (at) => beside(OAK, 9, 12, 12)(at).slice(0, 1))(k), ...(k % 2 ? [{ art: FIR, h: 5, x: 9.6 }] : []), ...(k % 4 ? [] : [{ art: tape, h: 1.1, wide: 4, x: 8.8 }])],
    },
    forest: {
      verge: 2, texture: GRASS, road: [138, 114, 86], gravel: [152, 134, 106], rut: [96, 76, 56], shade: 0.3,
      props: (k) => [...banks(k), ...beside(FIR, 13, 13, 6)(k), ...some(0.7, beside(FIR, 15, 20, 9))(k + 50)],
    },
  },
};
