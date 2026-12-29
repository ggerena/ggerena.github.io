import { MEADOW_CFG, NEON_CFG, GOLDEN_CFG } from '../road-sim.mjs';
import { hash } from './apex-textures.mjs';
import { HORIZON } from './apex-view.mjs';
import { fade, glow } from './bakery.mjs';
import { GOLDEN_CARS, MEADOW_CARS, NEON_CARS } from './glide-cars.mjs';
import { SKY_H, SKY_W, cloud, lamp, mountains, pine, pylon, roundTree, sky, speckle, tower, turbine } from './glide-art.mjs';

const backdrop = (g, stops) => {
  g.fillStyle = fade(g, [0, 0, 0, HORIZON], stops);
  g.fillRect(0, 0, SKY_W, SKY_H);
};
const both = (place) => [-1, 1].flatMap(place);
const beside = (art, h, near, spread) => (k) => both((side) => ({ art, h: h * (0.8 + hash(k, side) * 0.5), x: side * (near + hash(k, side + 4) * spread) }));

const GRASS = speckle(256, ['120, 200, 84', '52, 128, 56', '150, 214, 96', '70, 150, 60'], 260, 16);
const OAK = roundTree({ size: 220, leaves: ['34, 92, 44', '56, 130, 52', '96, 172, 66', '146, 208, 92'], wood: '#6b4a30', seed: 5 });
const FIR = pine({ size: 260, leaves: ['70, 150, 92', '36, 104, 70', '20, 66, 52'], wood: '#5b4029' });

export const MEADOW_THEME = {
  era: 'sixty-four-bit',
  cfg: MEADOW_CFG,
  cars: MEADOW_CARS,
  fog: [206, 230, 238],
  haze: 78,
  soft: [0.11, 0.06],
  shade: [0.3, 0.12],
  ground: [92, 168, 72],
  verge: [116, 178, 84],
  road: [124, 128, 138],
  line: [250, 250, 240],
  kerb: [[226, 62, 54], [248, 248, 244]],
  texture: speckle(128, ['150, 154, 164', '96, 100, 112'], 130, 9),
  sky: sky(1, (g) => {
    backdrop(g, [[0, '#2f7fdc'], [0.55, '#86c0f0'], [1, '#d6e8f0']]);
    for (let k = 0; k < 9; k++) cloud(g, k * 118 + hash(k, 1) * 50, 34 + hash(k, 2) * 66, 26 + hash(k, 3) * 22, '255, 255, 255', k * 3);
    mountains(g, { seed: 4, height: 74, stops: [[0, '#a9c4de'], [1, '#cfe2ec']] });
    mountains(g, { seed: 9, height: 38, stops: [[0, '#8fbf9c'], [1, '#c8dfd8']] });
  }),
  scenes: {
    field: { verge: 3, texture: GRASS, props: beside(OAK, 9, 13, 16) },
    lake: {
      verge: 2.5, right: [92, 168, 206], props: (k) => [...beside(OAK, 9, 12, 12)(k).slice(0, 1), { art: FIR, h: 5, x: 9.6 }],
    },
    forest: { verge: 2, texture: GRASS, props: (k) => [...beside(FIR, 13, 11, 5)(k), ...beside(FIR, 15, 18, 8)(k + 50)] },
  },
};

const LAMP = lamp({ post: '#39406a', light: '255, 196, 112' });
const TOWERS = [
  tower({ seed: 3 }), tower({ seed: 8, sign: { text: 'TURBO', color: '#ff4fa0' } }), tower({ seed: 14 }),
  tower({ seed: 21, sign: { text: 'NOVA', color: '#3fe0ff' } }), tower({ seed: 30 }), tower({ seed: 37, sign: { text: 'RACING', color: '#ffb03a' } }),
];
const lamps = both((side) => ({ art: LAMP, h: 8.5, x: side * 8.2, flip: side, light: [255, 180, 96] }));

export const NEON_THEME = {
  era: 'one-twenty-eight-bit',
  cfg: NEON_CFG,
  cars: NEON_CARS,
  fog: [72, 84, 112],
  haze: 84,
  soft: [0.085, 0.06],
  shade: [0.3, 0],
  beam: 0.46,
  rain: 110,
  ground: [20, 26, 42],
  verge: [34, 42, 62],
  road: [30, 37, 54],
  line: [176, 196, 236],
  rail: [[58, 66, 108], [150, 176, 232]],
  texture: speckle(128, ['58, 66, 104', '14, 16, 32'], 120, 11),
  mirror: 0.72,
  wet: true,
  night: true,
  bloom: 0.62,
  sky: sky(1.5, (g) => {
    backdrop(g, [[0, '#0a1222'], [0.45, '#1e2c48'], [0.8, '#46587a'], [1, '#8a94a8']]);
    for (let k = 0; k < 8; k++) cloud(g, k * 130 + 40, 70 + hash(k, 6) * 56, 30, k % 2 ? '96, 112, 140' : '26, 34, 54', k * 5);
    for (let k = 0; k < 74; k++) {
      const [x, w, h] = [k * 14 + hash(k, 2) * 6, 9 + hash(k, 3) * 9, 14 + hash(k, 4) ** 2 * 62];
      g.fillStyle = fade(g, [0, HORIZON - h, 0, SKY_H], [[0, '#141c34'], [1, '#34425e']]);
      g.fillRect(x, HORIZON - h, w, h + 6);
      g.fillStyle = 'rgba(255, 208, 130, 0.85)';
      for (let n = 0; n < h / 5; n++) if (hash(k, n + 9) > 0.45) g.fillRect(x + 2 + hash(n, k) * (w - 5), HORIZON - h + 3 + n * 5, 1.6, 1.6);
    }
  }),
  scenes: {
    downtown: {
      verge: 5,
      props: (k) => [...both((side) => ({
        art: TOWERS[Math.floor(hash(k, side) * TOWERS.length)], h: 22 + hash(k, side + 2) * 22, x: side * (17 + hash(k, side + 6) * 5), wide: 13, block: 9,
      })), ...lamps],
    },
    bridge: { verge: 1, left: [20, 30, 66], right: [20, 30, 66], props: (k) => [...lamps, ...(k % 4 ? [] : both((side) => ({ art: pylon, h: 40, x: side * 9.4 })))] },
  },
};

const GOLD_OAK = roundTree({ size: 300, leaves: ['40, 54, 32', '66, 84, 40', '112, 120, 50', '176, 150, 66', '226, 184, 96'], wood: '#4a3226', seed: 12, count: 420, leaf: 0.55 });
const GOLD_FIR = pine({ size: 340, leaves: ['214, 168, 84', '86, 92, 56', '34, 48, 42'], wood: '#453026', tiers: 10 });
const DRY = speckle(256, ['206, 168, 84', '112, 116, 52', '232, 196, 110', '140, 134, 62'], 420, 9);
const SUN_X = 512;

export const GOLDEN_THEME = {
  era: 'modern-hd',
  cfg: GOLDEN_CFG,
  cars: GOLDEN_CARS,
  soft: [0.06, 0.05],
  fog: [250, 214, 168],
  haze: 150,
  ground: [152, 140, 66],
  verge: [176, 150, 84],
  road: [66, 62, 70],
  line: [255, 246, 226],
  rail: [[150, 138, 132], [255, 236, 204]],
  texture: speckle(256, ['104, 98, 104', '40, 38, 46'], 420, 5),
  mirror: 0.34,
  bloom: 0.13,
  sun: { x: SUN_X, y: 132 },
  sky: sky(2, (g) => {
    backdrop(g, [[0, '#3f86c8'], [0.4, '#9cc2da'], [0.72, '#ffdca4'], [1, '#ffd092']]);
    for (let k = 0; k < 11; k++) cloud(g, k * 95 + hash(k, 8) * 40, 26 + hash(k, 9) * 80, 12 + hash(k, 5) * 14, k % 3 ? '255, 238, 214' : '255, 206, 160', k * 7);
    glow(g, SUN_X, 132, 170, [[0, 'rgba(255, 250, 226, 1)'], [0.09, 'rgba(255, 246, 210, 1)'], [0.13, 'rgba(255, 226, 156, 0.62)'], [0.45, 'rgba(255, 200, 120, 0.2)'], [1, 'rgba(255, 190, 110, 0)']]);
    mountains(g, { seed: 2, height: 66, stops: [[0, '#b79aa0'], [1, '#f6cfa4']] });
    mountains(g, { seed: 6, height: 44, stops: [[0, '#94808a'], [1, '#eec498']] });
    mountains(g, { seed: 11, height: 22, stops: [[0, '#86794e'], [1, '#dcb880']] });
  }),
  scenes: {
    valley: { verge: 3, texture: DRY, props: (k) => [...beside(GOLD_OAK, 9, 13, 18)(k), ...(k % 5 ? [] : [{ art: turbine, h: 44, x: -46 - hash(k) * 20 }])] },
    coast: { verge: 2, right: [104, 150, 172], props: (k) => beside(GOLD_OAK, 8, 12, 14)(k).slice(0, 1) },
    pines: { verge: 2, texture: DRY, props: (k) => [...beside(GOLD_FIR, 14, 11, 5)(k), ...beside(GOLD_FIR, 17, 19, 9)(k + 70)] },
  },
};
