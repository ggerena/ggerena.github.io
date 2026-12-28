import { HERO, RIVALS, INK, box, drawMesh, facing, loft, slab, solid, wheel } from './poly-car.mjs';
import { FOCAL, HORIZON, projectFrom } from './apex-view.mjs';
import { createRaster } from './raster.mjs';
import { bake, fade, newCanvas } from './bakery.mjs';

const FRAME = { w: 190, h: 124, top: 200 };
const OVERSAMPLE = 4;
const GROUND = HORIZON + (FOCAL * 2.2) / 7;
const POSES = { hero: { step: 0.08, reach: 8, k: 2.4 }, rival: { step: 0.16, reach: 4, k: 1.5 } };
let studio = null;

function toFrame(anchor, x, y, z) {
  const at = projectFrom(anchor, x, y, z);
  at.x = (at.x - 220 + FRAME.w / 2) * OVERSAMPLE;
  at.y = (at.y - FRAME.top) * OVERSAMPLE;
  return at;
}

function photograph(faces, yaw) {
  const [w, h] = [FRAME.w * OVERSAMPLE, FRAME.h * OVERSAMPLE];
  studio ||= { raster: createRaster(w, h), canvas: newCanvas(w, h) };
  const { raster, canvas } = studio;
  raster.clear();
  raster.pixels.fill(0);
  drawMesh(raster, faces, { x: 0, y: 0, z: 0, turn: 0 }, 0, { yaw, toScreen: toFrame });
  canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(raster.pixels.buffer), w, h), 0, 0);
  return canvas;
}

function carSprite(faces, { step, reach, k }, finish) {
  const poses = Array.from({ length: reach * 2 + 1 }, (_, i) => bake(FRAME.w * k, FRAME.h * k, (g, w, h) => {
    g.imageSmoothingQuality = 'high';
    g.drawImage(photograph(faces, (i - reach) * step), 0, 0, w, h);
    g.globalCompositeOperation = 'source-atop';
    finish(g, w, h);
  }));
  return { poses, step, reach };
}

function refine(stations, parts = 4) {
  const bend = (k, i, t) => {
    const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map((at) => stations[Math.max(0, Math.min(stations.length - 1, at))][k]);
    return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  };
  const curve = stations.slice(1).flatMap((_, i) => Array.from({ length: parts }, (__, p) => [0, 1, 2, 3].map((k) => bend(k, i, p / parts))));
  return [...curve, stations[stations.length - 1]];
}

const BODY = refine([
  [0, 0.94, 0.26, 0.86], [0.5, 1.02, 0.18, 0.9], [1.2, 1, 0.15, 0.86], [2, 0.96, 0.15, 0.8], [2.9, 1, 0.15, 0.76], [3.6, 0.97, 0.16, 0.64], [4.25, 0.78, 0.22, 0.44],
]);
const CABIN = refine([[0.35, 0.66, 0.8, 0.88], [1, 0.7, 0.8, 1.1], [1.7, 0.68, 0.8, 1.23], [2.3, 0.68, 0.76, 1.16], [3.1, 0.72, 0.7, 0.78]]);
const ROOF = refine([[1.05, 0.5, 1.08, 1.13], [1.7, 0.52, 1.16, 1.25], [2.2, 0.5, 1.12, 1.19]], 3);

const rear = (mat, [low, y0], [high, y1], z = 0) => facing(mat, [[-low, y0, z], [low, y0, z], [high, y1, z], [-high, y1, z]], [0, 0.2, -1]);

function modernCar(color) {
  const paint = solid(color);
  const [, half, sill, deck] = BODY[0];
  return [
    ...loft(paint, BODY), ...loft(INK.glass, CABIN), ...loft(paint, ROOF),
    rear(paint, [half * 0.88, sill], [half, 0.53]), rear(paint, [half, 0.53], [half * 0.95, deck - 0.09]), rear(paint, [half * 0.95, deck - 0.09], [half * 0.8, deck + 0.02]),
    rear(INK.black, [0.88, 0.6], [0.87, 0.75], -0.012), slab(INK.brake, -0.84, 0.84, 0.66, 0.7, -0.024),
    rear(INK.black, [0.66, 0.2], [0.8, 0.4], -0.012), slab(INK.plate, -0.2, 0.2, 0.47, 0.58, -0.02),
    ...[-1, 1].flatMap((side) => [
      ...wheel(side, 0.78), ...wheel(side, 3.3), slab(INK.brake, side * 0.74 - 0.12, side * 0.74 + 0.12, 0.64, 0.76, -0.03),
      ...box(INK.chrome, [side * 0.5 - 0.08, side * 0.5 + 0.08], [0.24, 0.33], [-0.05, 0]),
    ]),
    facing(paint, [[-0.8, deck + 0.05, 0.02], [0.8, deck + 0.05, 0.02], [0.74, deck + 0.02, 0.4], [-0.74, deck + 0.02, 0.4]], [0, 1, -0.2]),
  ];
}

// Tuned coupe: big wing on two struts and side skirts.
const tunerCar = (color, trim) => {
  const [accent, deck] = [solid(trim), BODY[0][3]];
  return [
    ...modernCar(color),
    ...box(accent, [-0.96, 0.96], [deck + 0.3, deck + 0.36], [-0.12, 0.28]),
    ...[-1, 1].flatMap((side) => [
      ...box(INK.black, [side * 0.6 - 0.04, side * 0.6 + 0.04], [deck, deck + 0.3], [0, 0.16]),
      ...box(accent, [side * 0.98 - 0.03, side * 0.98 + 0.03], [0.14, 0.22], [1.2, 2.9]),
    ]),
    slab(accent, -0.16, 0.16, deck - 0.12, deck, -0.03),
  ];
};

const over = (...layers) => (g, w, h) => layers.forEach((stops) => {
  g.fillStyle = fade(g, [0, 0, w * 0.25, h], stops);
  g.fillRect(0, 0, w, h);
});
const SOFT = over([[0, 'rgba(255, 255, 255, 0.12)'], [1, 'rgba(120, 160, 200, 0.12)']]);
const NIGHT = over([[0, 'rgba(120, 190, 255, 0.24)'], [0.45, 'rgba(8, 14, 52, 0.34)'], [1, 'rgba(6, 8, 30, 0.5)']]);
const SUNSET = over([[0, 'rgba(255, 220, 150, 0.34)'], [0.5, 'rgba(255, 170, 90, 0.08)'], [1, 'rgba(60, 30, 50, 0.24)']]);

const garage = (hero, rivals, finish) => ({
  hero: carSprite(hero, POSES.hero, finish),
  rivals: rivals.map((faces) => carSprite(faces, POSES.rival, finish)),
});
const STREET = ['#e8ecf2', '#1c64d8', '#f0a818', '#30343c'].map(modernCar);

export const MEADOW_CARS = garage(HERO[0], RIVALS.slice(0, 4), SOFT);
export const NEON_CARS = garage(modernCar('#d01828'), STREET, NIGHT);
export const TUNER_CARS = garage(
  tunerCar('#e01028', '#f4f4fa'),
  [['#18a8d8', '#10141c'], ['#7c3cd8', '#f0f0f8'], ['#f0a010', '#10141c'], ['#48c848', '#10141c']].map((colors) => tunerCar(...colors)),
  NIGHT,
);
export const SUMMIT_CARS = garage(modernCar('#f6be24'), ['#f4f6f8', '#1c58c0', '#c82430', '#2c7850'].map(modernCar), SOFT);
export const GOLDEN_CARS = garage(modernCar('#d81420'), STREET, SUNSET);

export function drawCar(ctx, car, spot, yaw, { alpha = 1, flip = 1 } = {}) {
  const at = Math.max(0, Math.min(car.reach * 2, yaw / car.step + car.reach));
  const first = Math.min(car.reach * 2 - 1, Math.floor(at));
  const blend = Math.max(0, Math.min(1, (at - first - 0.35) / 0.3));
  const size = (spot.m * 7) / FOCAL;
  ctx.save();
  ctx.translate(spot.x, spot.y);
  ctx.scale(size, size * flip);
  for (const [pose, share] of [[first, 1], [first + 1, blend]]) {
    const image = share > 0.02 && car.poses[pose]();
    ctx.globalAlpha = alpha * share;
    if (image) ctx.drawImage(image, -FRAME.w / 2, FRAME.top - GROUND, FRAME.w, FRAME.h);
  }
  ctx.restore();
}

