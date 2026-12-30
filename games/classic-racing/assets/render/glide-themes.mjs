import { GOLDEN_CFG } from '../road-sim.mjs';
import { hash } from './apex-textures.mjs';
import { glow } from './bakery.mjs';
import { GOLDEN_CARS } from './glide-cars.mjs';
import { backdrop, beside, cloud, mountains, pine, roundTree, sky, speckle, turbine } from './glide-art.mjs';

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
