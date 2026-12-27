// Smoke, sparks, coins and boost carpets of the 32-bit circuit.
import { HALF_M, FOCAL, anchorAt, projectFrom } from './apex-view.mjs';
import { hash } from './apex-textures.mjs';
import { material, pack, rgb, texture } from './raster.mjs';
import { box, drawMesh } from './poly-car.mjs';

const SMOKE = pack(rgb('#e8ecf4'));
const FIRE = ['#ffffff', '#ffe060', '#ff9020', '#e03818'].map((color) => pack(rgb(color)));
const PUFFS = 6;

export function cloud(raster, anchor, [x, y, z], size, color, solid) {
  const at = projectFrom(anchor, x, y, z);
  raster.puff(at.x, at.y, at.w, size * FOCAL * at.w, color, solid);
}

export function drawTyreSmoke(raster, anchor, x, state, color = SMOKE) {
  const { slide } = state.sim;
  for (const wheel of [-0.9, 0.9]) {
    for (let k = 0; k < PUFFS; k++) {
      const age = state.reducedMotion ? 0.3 : (state.clock * 2.2 + k / PUFFS) % 1;
      cloud(raster, anchor, [x + wheel - slide * (0.9 + age * 1.7), 0.12 + age * 0.45, -1.3 - age * 1.2], 0.1 + age * 0.3, color);
    }
  }
}

export function drawSparks(raster, anchor, x, state) {
  if (state.reducedMotion) return;
  const beat = Math.floor(state.clock * 30);
  for (let k = 0; k < 16; k++) {
    const [a, b, c] = [hash(k, beat), hash(k + 40, beat), hash(k + 80, beat)];
    cloud(raster, anchor, [x - state.sim.slide * (1 + a * 1.6), 0.08 + b * 0.8, -1.4 - c], 0.03 + a * 0.03, FIRE[k % 3]);
  }
}

export function drawBlast(raster, anchor, x, state) {
  const age = Math.max(0, 1.25 - state.crashT);
  for (let k = 0; k < 26; k++) {
    const grow = state.reducedMotion ? 0.6 : Math.min(1, age * 2.4 + hash(k, 3) * 0.3);
    const spot = [x + (hash(k, 1) - 0.5) * 3 * grow, 0.4 + hash(k, 2) * 1.6 * grow, -1 - hash(k, 4) * 0.5];
    const size = (0.12 + hash(k, 5) * 0.3) * grow;
    const burning = age < 0.7;
    cloud(raster, anchor, spot, size, burning ? FIRE[3 - (k % 2)] : SMOKE, burning);
    if (burning) cloud(raster, anchor, spot, size * 0.6, FIRE[k % 3], true);
  }
}

const GOLD = material(['#ffd020']);
const COIN = [...box(GOLD, [-0.4, 0.4], [0.35, 1.05], [1.54, 1.66]), ...box(GOLD, [-0.25, 0.25], [0.2, 1.2], [1.53, 1.67])];

export function drawCoin(raster, view, item, x, warm) {
  drawMesh(raster, COIN, anchorAt(view, item.z), x, { yaw: view.clock * 4 + item.x, warm });
}

const ARROWS = material(['#1030a0', '#30f0ff!', '#ffffff!'], texture(32, 32, (u, v) => {
  const wave = (v * 3 + Math.abs(u - 0.5) * 1.6) % 1;
  if (Math.abs(u - 0.5) > 0.46) return 1;
  return wave < 0.45 ? 1 : 0;
}));
const PAD_M = 14;
const PAD_PARTS = 4;

// Flat strip painted on the road, following its bend.
export function carpet(raster, view, { x, half, z, light, mat, length = PAD_M }) {
  const { width, height } = mat.texture;
  const corner = (part, side) => {
    const at = projectFrom(anchorAt(view, z - length / 2 + (length * part) / PAD_PARTS), x + side * half, 0.04, 0);
    return Object.assign(at, { u: (side + 1) / 2 * width * 0.999 * at.w, v: (1 - part / PAD_PARTS) * height * 0.999 * at.w, l: light });
  };
  for (let part = 0; part < PAD_PARTS; part++) {
    raster.quad(corner(part, -1), corner(part, 1), corner(part + 1, 1), corner(part + 1, -1), mat);
  }
}

export function drawPad(raster, view, item, x) {
  carpet(raster, view, { x, half: 0.2 * HALF_M, z: item.z, light: item.done ? 14 : 9, mat: ARROWS });
}

// Chequered line under the car the instant the new generation arrives.
const LINE = material(['#ffd23f!', '#101018'], texture(64, 32, (u, v) => (Math.floor(u * 16) + Math.floor(v * 8)) % 2));

export function drawArrivalLine(raster, view) {
  carpet(raster, view, { x: 0, half: HALF_M, z: 5, light: 9, mat: LINE });
}
