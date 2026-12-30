// 2004 mountain circuit: clear midday, pine forest, white pits and a dry track with its racing line painted on.
import { SUMMIT_CFG } from '../road-sim.mjs';
import { hash } from './apex-textures.mjs';
import { FAR, HORIZON } from './apex-view.mjs';
import { fade } from './bakery.mjs';
import { SUMMIT_CARS } from './glide-cars.mjs';
import { SKY_H, SKY_W, cloud, mountains, sky } from './glide-art.mjs';
import { BOARDS, BROADLEAF, FIR, GRASS, asphalt, pits, stand } from './summit-art.mjs';
import { drawRacingLine } from './summit-line.mjs';

const both = (place) => [-1, 1].flatMap(place);
const firs = (near, spread, height) => (k) => both((side) => ({ art: FIR, h: height * (0.8 + hash(k, side + 2) * 0.5), x: side * (near + hash(k, side + 5) * spread) }));
const nearFirs = firs(12, 6, 13);
const farFirs = firs(21, 12, 16);
const grove = (k) => both((side) => (hash(k, side + 61) < 0.45 ? [{ art: BROADLEAF, h: 7 + hash(k, side + 62) * 5, x: side * (12 + hash(k, side + 63) * 9) }] : []));
const inClearing = (k) => hash(Math.floor(k / 3), 67) < 0.3;
const woods = (k) => (inClearing(k) ? grove(k) : [...(hash(k, 65) < 0.7 ? nearFirs(k) : []), ...grove(k + 9), ...farFirs(k + 50)]);

// Braking boards, on the outside of the road before each corner.
function boardsAhead({ distance }) {
  const { corners, lap } = SUMMIT_CFG.LINE.path;
  return corners.flatMap(({ start, side }) => BOARDS.map(({ metres, art }) => {
    const z = (((start - metres - distance) % lap) + lap) % lap;
    return { z, prop: { art, h: 2.6, x: -side * 8.4 } };
  })).filter(({ z }) => z < FAR);
}

export const SUMMIT_THEME = {
  era: 'summit',
  cfg: SUMMIT_CFG,
  cars: SUMMIT_CARS,
  fog: [206, 230, 244],
  haze: 260,
  soft: [0.075, 0.07],
  shade: [0.42, 0.2],
  ground: [130, 172, 73],
  verge: [164, 148, 102],
  road: [84, 89, 96],
  line: [248, 246, 234],
  center: [176, 180, 182],
  thin: 0.03,
  kerb: [[216, 50, 54], [248, 246, 234]],
  rail: [[150, 160, 170], [226, 232, 238]],
  texture: asphalt,
  calm: true,
  marks: boardsAhead,
  paint: drawRacingLine,
  sky: sky(1.5, (g) => {
    g.fillStyle = fade(g, [0, 0, 0, HORIZON], [[0, '#328bd5'], [0.6, '#86c4ee'], [1, '#d8f2ff']]);
    g.fillRect(0, 0, SKY_W, SKY_H);
    for (let k = 0; k < 5; k++) cloud(g, k * 205 + hash(k, 1) * 70, 44 + hash(k, 2) * 44, 13 + hash(k, 3) * 9, '255, 255, 255', k * 3);
    mountains(g, { seed: 5, height: 92, stops: [[0, '#eef6fb'], [0.3, '#93aabd'], [1, '#b4cad8']] });
    mountains(g, { seed: 8, height: 60, stops: [[0, '#718ca4'], [1, '#a4bccb']] });
    mountains(g, { seed: 13, height: 28, stops: [[0, '#2c6448'], [1, '#6c9c78']] });
  }),
  scenes: {
    pits: {
      verge: 4,
      texture: GRASS,
      props: (k) => [
        ...(k % 2 ? [] : [{ art: pits, h: 7, x: 19 }]),
        ...(k % 2 ? [{ art: stand, h: 8, x: -21 }] : []),
        ...farFirs(k).map((fir) => ({ ...fir, x: fir.x * 1.6 })),
      ],
    },
    forest: { verge: 1.4, texture: GRASS, shade: 0.34, props: woods },
    ridge: { verge: 1.4, shade: 0.12, left: [130, 172, 73], right: [150, 184, 150], texture: GRASS, props: (k) => woods(k + 30).filter(({ x }) => x < 0) },
  },
};
