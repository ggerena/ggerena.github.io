import { RIVALS_64, INK, box, drawMesh, slab, solid } from './poly-car.mjs';
import { HERO_64, modernHero, modernRival, mountainRivals } from './hero-car.mjs';
import { FOCAL, HORIZON, projectFrom } from './apex-view.mjs';
import { createRaster } from './raster.mjs';
import { bake, fade, newCanvas } from './bakery.mjs';

const FRAME = { w: 190, h: 124, top: 200 };
const OVERSAMPLE = 4;
const GROUND = HORIZON + (FOCAL * 2.2) / 7;
const POSES = { hero: { step: 0.08, reach: 8, k: 2.4 }, wheels: { step: 0.08, reach: 8, k: 1.4 }, rival: { step: 0.16, reach: 4, k: 1.5 } };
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

// Tuned coupe: big wing on two struts and side skirts.
const tunerCar = (color, trim) => {
  const [accent, deck] = [solid(trim), 0.86];
  return [
    ...modernRival(color),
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
  // The body leans over its own wheels, so each half has its picture.
  hero: { ...carSprite(hero.filter((face) => !face.floor), POSES.hero, finish), wheels: carSprite(hero.filter((face) => face.floor), POSES.wheels, finish).poses },
  rivals: rivals.map((faces) => carSprite(faces, POSES.rival, finish)),
});
const STREET = ['#e8ecf2', '#1c64d8', '#f0a818', '#30343c'].map(modernRival);

export const MEADOW_CARS = garage(HERO_64, RIVALS_64, SOFT);
export const NEON_CARS = garage(modernHero({ wing: 0.17 }), STREET, NIGHT);
export const TOUGE_CARS = garage(modernHero({ wing: 0.2, plates: 0.1 }), mountainRivals(), NIGHT);
export const TUNER_CARS = garage(
  modernHero({ wing: 0.32, plates: 0.08, skirts: true }),
  [['#18a8d8', '#10141c'], ['#7c3cd8', '#f0f0f8'], ['#f0a010', '#10141c'], ['#48c848', '#10141c']].map((colors) => tunerCar(...colors)),
  NIGHT,
);
export const SUMMIT_CARS = garage(modernHero({ wing: 0.24, plates: 0.16, ring: true }), ['#f4f6f8', '#1c58c0', '#f6be24', '#2c7850'].map(modernRival), SOFT);
export const GOLDEN_CARS = garage(modernHero({ wing: 0.2, ring: true }), STREET, SUNSET);

const METRE = FOCAL / 7;
const AXIS = 0.3;

// sway: roll in radians and lift of the tail in metres; only the body follows it.
export function drawCar(ctx, car, spot, yaw, { alpha = 1, flip = 1, roll = 0, tail = 0 } = {}) {
  const at = Math.max(0, Math.min(car.reach * 2, yaw / car.step + car.reach));
  const first = Math.min(car.reach * 2 - 1, Math.floor(at));
  const blend = Math.max(0, Math.min(1, (at - first - 0.35) / 0.3));
  const size = (spot.m * 7) / FOCAL;
  const show = (poses) => {
    for (const [pose, share] of [[first, 1], [first + 1, blend]]) {
      const image = share > 0.02 && poses[pose]();
      ctx.globalAlpha = alpha * share;
      if (image) ctx.drawImage(image, -FRAME.w / 2, FRAME.top - GROUND, FRAME.w, FRAME.h);
    }
  };
  ctx.save();
  ctx.translate(spot.x, spot.y);
  ctx.scale(size, size * flip);
  if (car.wheels) show(car.wheels);
  ctx.translate(0, -(AXIS + tail) * METRE);
  ctx.rotate(-roll);
  ctx.translate(0, AXIS * METRE);
  show(car.poses);
  ctx.restore();
}
