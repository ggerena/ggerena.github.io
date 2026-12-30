import { TOUGE_CFG } from '../road-sim.mjs';
import { GUTTER, mouthShut } from '../road-gutter.mjs';
import { hash } from './apex-textures.mjs';
import { HALF_M, HORIZON, lateralOf } from './apex-view.mjs';
import { bake, fade, glow } from './bakery.mjs';
import { TOUGE_CARS } from './glide-cars.mjs';
import { SKY_H, SKY_W, lamp, mountains, pine, sky, speckle } from './glide-art.mjs';
import { band, inkAt, quad, sliceAt } from './glide-road.mjs';

const both = (place) => [-1, 1].flatMap(place);
const FIR = pine({ size: 300, leaves: ['36, 74, 70', '17, 43, 44', '8, 22, 28'], wood: '#1c1a20', tiers: 9 });
const LAMP = lamp({ post: '#46546a', light: '255, 206, 138' });

const cliff = (seed) => bake(300, 260, (g, w, h) => {
  g.fillStyle = fade(g, [0, 0, 0, h], [[0, '#1c2c38'], [0.5, '#34434e'], [1, '#4e5a5e']]);
  g.beginPath();
  g.moveTo(0, h);
  for (let k = 0; k <= 10; k++) g.lineTo((k / 10) * w, h * (0.06 + hash(k, seed) * 0.16));
  g.lineTo(w, h);
  g.fill();
  for (let k = 0; k < 26; k++) {
    const [x, y, size] = [hash(k, seed + 1) * w, h * (0.25 + hash(k, seed + 2) * 0.7), 16 + hash(k, seed + 3) * 34];
    g.fillStyle = k % 2 ? 'rgba(9, 19, 39, 0.45)' : 'rgba(150, 160, 158, 0.2)';
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + size, y - size * 0.4);
    g.lineTo(x + size * 0.8, y + size * 0.5);
    g.fill();
  }
});
const CLIFFS = [3, 11, 19].map(cliff);

const REFLECTOR = bake(24, 80, (g, w, h) => {
  g.fillStyle = '#c4ccd4';
  g.fillRect(w * 0.36, h * 0.2, w * 0.28, h * 0.8);
  glow(g, w / 2, h * 0.2, w / 2, [[0, '#fff0c8'], [0.3, '#ffb346'], [1, 'rgba(255, 179, 70, 0)']]);
});

const reflectors = both((side) => ({ art: REFLECTOR, h: 1.5, x: side * 7.5 }));
const trees = (near, spread) => (k) => both((side) => ({ art: FIR, h: 11 + hash(k, side + 3) * 7, x: side * (near + hash(k, side + 7) * spread) }));
const rocks = (k, side) => ({ art: CLIFFS[Math.floor(hash(k, 5) * CLIFFS.length)], h: 11 + hash(k, 8) * 5, wide: 15, x: side * 16 });

function drawNight(g) {
  g.fillStyle = fade(g, [0, 0, 0, HORIZON], [[0, '#050a18'], [0.55, '#091327'], [1, '#1c3448']]);
  g.fillRect(0, 0, SKY_W, SKY_H);
  for (let k = 0; k < 130; k++) {
    g.fillStyle = `rgba(232, 238, 255, ${0.25 + hash(k, 4) * 0.6})`;
    g.fillRect(hash(k, 1) * SKY_W, hash(k, 2) * 118, 1, 1);
  }
  glow(g, 700, 44, 54, [[0, '#f6f0dc'], [0.23, '#f0e8cc'], [0.27, 'rgba(220, 224, 220, 0.28)'], [1, 'rgba(160, 190, 220, 0)']]);
  mountains(g, { seed: 7, height: 70, stops: [[0, '#16283a'], [1, '#1f3a4a']] });
  mountains(g, { seed: 12, height: 40, stops: [[0, '#0c1c28'], [1, '#112b2c']] });
  for (let k = 0; k < 90; k++) {
    g.fillStyle = k % 3 ? 'rgba(255, 200, 120, 0.85)' : 'rgba(190, 220, 255, 0.8)';
    g.fillRect(260 + hash(k, 21) * 330, HORIZON - 3 - hash(k, 22) ** 2 * 13, 1.5, 1.2);
  }
}

const BEAM_M = 65;
const BEAM_STEP = 5;

function drawBeams(ctx, view, sim) {
  if (sim.cfg !== TOUGE_CFG) return;
  const x = lateralOf(sim);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let z = BEAM_M - BEAM_STEP; z >= 0; z -= BEAM_STEP) {
    const [near, far] = [sliceAt(view, z), sliceAt(view, z + BEAM_STEP)];
    const strength = 0.3 * (1 - z / BEAM_M);
    for (const side of [-1, 1]) {
      const [from, to] = [z, z + BEAM_STEP].map((at) => [x + side * (0.62 + at * 0.022), 0.7 + at * 0.05]);
      for (const grow of [1.35, 1, 0.65]) {
        const [a, b] = [from[1] * grow, to[1] * grow];
        quad(ctx, [near.x + (from[0] - a) * near.m, near.y, near.x + (from[0] + a) * near.m, near.y, far.x + (to[0] + b) * far.m, far.y, far.x + (to[0] - b) * far.m, far.y], `rgba(246, 234, 208, ${strength / 3})`);
      }
    }
  }
  ctx.restore();
}

const INK = { edge: [190, 235, 231], shut: [92, 102, 114], hollow: [9, 19, 39], gold: [255, 219, 98], amber: [255, 179, 70], post: [184, 40, 30], stripe: [246, 240, 228] };
const PIECE = 5;
const CUT = 0.9;
const SEEN_M = 190;

const span = (side, from, to) => [side * from * HALF_M, side * to * HALF_M].sort((a, b) => a - b);

function drawPost(ctx, view, side, z) {
  const { x, y, m } = sliceAt(view, z);
  const [w, h] = [0.3 * m, 1.05 * m];
  const left = x + side * 6.4 * m - w / 2;
  ctx.fillStyle = inkAt(TOUGE_THEME, INK.post, z);
  ctx.fillRect(left, y - h, w, h);
  if (m < 4) return;
  for (const at of [0.2, 0.62]) quad(ctx, [left, y - h * at, left + w, y - h * (at + 0.14), left + w, y - h * (at + 0.3), left, y - h * (at + 0.16)], inkAt(TOUGE_THEME, INK.stripe, z));
}

function drawPiece(ctx, view, side, [z, end], shut) {
  const [near, far] = [sliceAt(view, z), sliceAt(view, end)];
  const paint = (from, to, color) => band(ctx, near, far, span(side, from, to), inkAt(TOUGE_THEME, color, z));
  const rim = shut ? INK.shut : INK.edge;
  paint(GUTTER.INNER, GUTTER.OUTER, rim);
  paint(GUTTER.INNER + 0.035, GUTTER.OUTER - 0.035, INK.hollow);
  band(ctx, near, sliceAt(view, Math.min(end, z + CUT)), span(side, GUTTER.INNER, GUTTER.OUTER), inkAt(TOUGE_THEME, rim, z));
}

function drawArrow(ctx, view, side, z) {
  if (z < -4) return;
  const at = (x, dz) => {
    const slice = sliceAt(view, z + dz);
    return [slice.x + side * x * slice.m, slice.y];
  };
  for (const flip of [0, 1]) {
    const [tail, tip] = [flip ? 9 : 0, 4.5];
    quad(ctx, [...at(1.2, tail), ...at(2.4, tail), ...at(4.4, tip), ...at(3.2, tip)], inkAt(TOUGE_THEME, INK.amber, z));
  }
}

function drawHairpin(ctx, view, sim, { side, start }) {
  const { FROM, TO, END, WARN_M } = GUTTER;
  const mouth = start + FROM;
  if (mouth - WARN_M > SEEN_M || start + END < -PIECE) return;
  const shut = mouth < GUTTER.AHEAD && start + TO > 0 && !sim.gutter && mouthShut(sim, side);
  const count = Math.floor((END - FROM) / PIECE);
  for (let idx = count - 1; idx >= 0; idx--) {
    const z = mouth + idx * PIECE;
    if (z > SEEN_M || z < -PIECE - 3) continue;
    drawPiece(ctx, view, side, [z, z + PIECE], shut);
    if (idx % 2 === 0) drawPost(ctx, view, side, z);
  }
  for (const back of [WARN_M - 20, WARN_M]) if (mouth - back < SEEN_M) drawArrow(ctx, view, side, mouth - back);
}

const SLOT_AT = [[-1.6, 2.4], [3.2, 7.2], [8, 12]];

function drawGrip(ctx, view, { gutterSide, gutterSlots }) {
  SLOT_AT.slice(0, gutterSlots).forEach(([from, to]) => band(ctx, sliceAt(view, from), sliceAt(view, to), span(gutterSide, GUTTER.INNER + 0.02, GUTTER.OUTER - 0.02), `rgb(${INK.gold})`));
}

function paintGutters(ctx, view, { sim }) {
  drawBeams(ctx, view, sim);
  const { corners, lap } = TOUGE_CFG.GUTTER;
  const at = view.distance % lap;
  const ahead = [0, 1].flatMap((turn) => corners.map(({ side, start }) => ({ side, start: start + turn * lap - at })));
  for (const corner of ahead.reverse()) drawHairpin(ctx, view, sim, corner);
  if (sim.gutter) drawGrip(ctx, view, sim);
}

export const TOUGE_THEME = {
  era: 'touge',
  cfg: TOUGE_CFG,
  cars: TOUGE_CARS,
  fog: [15, 32, 46],
  haze: 96,
  ground: [17, 43, 44],
  verge: [28, 40, 48],
  road: [40, 51, 71],
  line: [168, 180, 192],
  center: [238, 176, 74],
  thin: 0.035,
  rail: [[135, 150, 165], [196, 206, 214], 7.12],
  texture: speckle(128, ['70, 84, 104', '24, 32, 48'], 130, 9),
  night: true,
  beam: 0,
  calm: true,
  bloom: 0.3,
  soft: [0.08, 0.06],
  shade: [0.5, 0],
  sky: sky(1.5, drawNight),
  paint: paintGutters,
  scenes: {
    lookout: { verge: 2, left: [8, 22, 32], props: (k) => [...reflectors, rocks(k, 1), ...(k % 9 ? [] : [{ art: LAMP, h: 8.5, x: -8.4, flip: -1 }])] },
    cliff: { verge: 2, props: (k) => [...reflectors, rocks(k, 1), ...trees(13, 8)(k).slice(0, 1)] },
    forest: { verge: 2, props: (k) => [...reflectors, ...trees(12, 5)(k), ...trees(18, 8)(k + 60)] },
  },
};
