import { NEON_CFG } from '../road-sim.mjs';
import { hash } from './apex-textures.mjs';
import { HORIZON } from './apex-view.mjs';
import { bake, fade } from './bakery.mjs';
import { NEON_CARS } from './glide-cars.mjs';
import { SKY_H, backdrop, both, cloud, lamp, pylon, sky, speckle, tower } from './glide-art.mjs';

const LAMP = lamp({ post: '#39406a', light: '255, 196, 112' });
const AMBER_LAMP = lamp({ post: '#4a4438', light: '255, 176, 84' });
const TOWERS = [
  tower({ seed: 3 }), tower({ seed: 8, sign: { text: 'TURBO', color: '#ff4fa0' } }), tower({ seed: 14 }),
  tower({ seed: 21, sign: { text: 'NOVA', color: '#3fe0ff' } }), tower({ seed: 30 }), tower({ seed: 37, sign: { text: 'RACING', color: '#ffb03a' } }),
];
const lampsOf = (art, light) => both((side) => ({ art, h: 8.5, x: side * 8.2, flip: side, light }));
const lamps = lampsOf(LAMP, [255, 180, 96]);
const amberLamps = lampsOf(AMBER_LAMP, [255, 170, 80]);

const roadSign = bake(480, 200, (g, w, h) => {
  g.fillStyle = '#56607a';
  for (const x of [0.01, 0.97]) g.fillRect(w * x, h * 0.12, w * 0.02, h * 0.88);
  g.fillRect(0, h * 0.12, w, h * 0.04);
  for (const [x, wide] of [[0.12, 0.34], [0.54, 0.34]]) {
    g.fillStyle = '#e8f0f0';
    g.fillRect(w * x, h * 0.04, w * wide, h * 0.34);
    g.fillStyle = '#12604e';
    g.fillRect(w * x + 3, h * 0.04 + 3, w * wide - 6, h * 0.34 - 6);
    g.fillStyle = '#e8f0f0';
    g.fillRect(w * (x + 0.04), h * 0.12, w * wide * 0.5, h * 0.05);
    g.fillRect(w * (x + 0.04), h * 0.23, w * wide * 0.34, h * 0.05);
    g.beginPath();
    [[0.29, 0.32], [0.29, 0.18], [0.265, 0.18], [0.3, 0.08], [0.335, 0.18], [0.31, 0.18], [0.31, 0.32]].forEach(([dx, y], i) => g[i ? 'lineTo' : 'moveTo'](w * (x + dx), h * y));
    g.fill();
  }
});
const overhead = { art: roadSign, h: 8, wide: 18, x: 0 };
const blocks = (share, near) => (k) => both((side) => (hash(k, side + 12) > share ? [] : [{
  art: TOWERS[Math.floor(hash(k, side) * TOWERS.length)], h: 16 + hash(k, side + 2) ** 2 * 30, x: side * (near + hash(k, side + 6) * 6), wide: 13, block: 9,
}]));

export const NEON_THEME = {
  era: 'one-twenty-eight-bit',
  cfg: NEON_CFG,
  cars: NEON_CARS,
  fog: [72, 84, 112],
  haze: 84,
  soft: [0.085, 0.06],
  shade: [0.45, 0],
  beam: 0.32,
  rain: 70,
  ground: [20, 26, 42],
  verge: [40, 48, 66],
  road: [54, 62, 80],
  line: [186, 202, 232],
  thin: 0.05,
  rail: [[58, 66, 98], [136, 158, 204]],
  texture: speckle(128, ['74, 84, 108', '34, 38, 54'], 120, 9),
  mirror: 0.34,
  wet: true,
  night: true,
  bloom: 0.3,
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
    downtown: { verge: 5, props: (k) => [...blocks(0.72, 18)(k), ...(k % 2 ? lamps : [])] },
    bridge: {
      verge: 1, left: [20, 30, 66], right: [20, 30, 66],
      props: (k) => [...(k % 2 ? lamps : []), ...(k % 6 ? [] : both((side) => ({ art: pylon, h: 40, x: side * 9.4 }))), ...(k % 6 === 3 ? [overhead] : [])],
    },
    tunnel: { verge: 1, road: [74, 62, 50], rail: [[96, 72, 44], [178, 134, 78]], tube: { wall: [132, 96, 54], roof: [46, 36, 30], lamp: [255, 206, 124] }, props: () => [] },
    avenue: { verge: 5, road: [44, 68, 78], side: [34, 58, 64], rail: [[46, 78, 88], [128, 184, 190]], props: (k, enters) => [...blocks(0.45, 21)(k), ...(k % 2 ? amberLamps : []), ...(enters ? [overhead] : [])] },
  },
};
