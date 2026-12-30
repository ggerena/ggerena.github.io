import { drawMesh, turner, PIVOT } from './poly-car.mjs';
import { HEROES } from './coupes.mjs';
import { RIVALS } from './coupe-rivals.mjs';
import { FOCAL } from './apex-view.mjs';
import { createRaster } from './raster.mjs';
import { bake, fade, newCanvas } from './bakery.mjs';

const EYE_H = 2.2;
const NEAR_M = 7;
const METRE = FOCAL / NEAR_M;
const LIVE = { w: 332, h: 120, top: -88, zoom: 2, from: NEAR_M };
const OVERSAMPLE = 4;
const SHOTS = [
  { w: 190, h: 124, top: -83, zoom: 1.5, from: 9, step: 0.08, reach: 8 },
  { w: 130, h: 92, top: -72, zoom: 1.1, from: 21, step: 0.1, reach: 4 },
];
const FAR_FROM = 14;
const STICKY = 0.65;
const FLAT = { x: 0, y: 0, z: 0, turn: 0 };

function seen(from, x, y, z) {
  const w = 1 / Math.max(0.8, z + from);
  const size = (FOCAL * from) / NEAR_M;
  return { x: size * x * w, y: size * ((EYE_H - y) * w - EYE_H / from), w, u: 0, v: 0, l: 8 };
}

const studios = new Map();

function studioFor(shot, zoom) {
  if (!studios.has(shot)) {
    const [w, h] = [shot.w * zoom, shot.h * zoom];
    const raster = createRaster(w, h);
    studios.set(shot, { raster, canvas: newCanvas(w, h), picture: new ImageData(new Uint8ClampedArray(raster.pixels.buffer), w, h) });
  }
  return studios.get(shot);
}

function photograph(faces, shot, zoom, pose) {
  const { raster, canvas, picture } = studioFor(shot, zoom);
  raster.clear();
  raster.pixels.fill(0);
  const toScreen = (_, x, y, z) => {
    const at = seen(shot.from, x, y, z);
    at.x = (at.x + shot.w / 2) * zoom;
    at.y = (at.y - shot.top) * zoom;
    return at;
  };
  drawMesh(raster, faces, FLAT, 0, { ...pose, toScreen });
  canvas.getContext('2d').putImageData(picture, 0, 0);
  return canvas;
}

const over = (...layers) => (g, w, h) => {
  g.globalCompositeOperation = 'source-atop';
  layers.forEach((stops) => {
    g.fillStyle = fade(g, [0, 0, w * 0.25, h], stops);
    g.fillRect(0, 0, w, h);
  });
  g.globalCompositeOperation = 'source-over';
};
const SOFT = over([[0, 'rgba(255, 255, 255, 0.1)'], [1, 'rgba(120, 160, 200, 0.08)']]);
const NIGHT = over([[0, 'rgba(120, 190, 255, 0.14)'], [0.45, 'rgba(8, 14, 52, 0.2)'], [1, 'rgba(6, 8, 30, 0.34)']]);
const SUNSET = over([[0, 'rgba(255, 220, 150, 0.34)'], [0.5, 'rgba(255, 170, 90, 0.08)'], [1, 'rgba(60, 30, 50, 0.24)']]);

const album = (faces, finish, group) => SHOTS.map((shot) => Array.from({ length: shot.reach * 2 + 1 }, (_, i) => bake(shot.w * shot.zoom, shot.h * shot.zoom, (g, w, h) => {
  g.imageSmoothingQuality = 'high';
  g.drawImage(photograph(faces, shot, OVERSAMPLE, { yaw: (i - shot.reach) * shot.step }), 0, 0, w, h);
  finish(g, w, h);
}, group)));

const garage = (group, hero, rivals, finish) => ({
  hero: { ...hero, finish },
  rivals: rivals.map(({ faces, ...car }) => ({ ...car, shots: album(faces[0], finish, group) })),
});

export const MEADOW_CARS = garage('sixty-four-bit', HEROES.rally, RIVALS.meadow, SOFT);
export const NEON_CARS = garage('one-twenty-eight-bit', HEROES.rain, RIVALS.rain, NIGHT);
export const TOUGE_CARS = garage('touge', HEROES.touge, RIVALS.touge, NIGHT);
export const TUNER_CARS = garage('street', HEROES.street, RIVALS.street, NIGHT);
export const SUMMIT_CARS = garage('summit', HEROES.summit, RIVALS.summit, SOFT);
export const GOLDEN_CARS = garage('modern-hd', HEROES.summit, RIVALS.summit, SUNSET);

export function placerOf(spot, pose, from = NEAR_M) {
  const size = spot.m / METRE;
  const [body, floor] = [turner(pose), turner({ yaw: pose.yaw })];
  return ([x, y, z], planted = false) => {
    const at = seen(from, ...(planted ? floor : body)([x, y, z - PIVOT]));
    return { x: spot.x + at.x * size, y: spot.y + at.y * size, m: (spot.m * from) * at.w };
  };
}

function show(ctx, image, spot, shot, { alpha = 1, flip = 1 } = {}) {
  const size = spot.m / METRE;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(spot.x, spot.y);
  ctx.scale(size, size * flip);
  ctx.drawImage(image, -shot.w / 2, shot.top, shot.w, shot.h);
  ctx.restore();
}

export function drawHero(ctx, { faces, finish }, spot, pose, braking = false) {
  if (typeof document === 'undefined') return;
  const canvas = photograph(faces[+braking], LIVE, LIVE.zoom, pose);
  finish(canvas.getContext('2d'), canvas.width, canvas.height);
  show(ctx, canvas, spot, LIVE);
}

const held = new WeakMap();

export function rivalPose(item, yaw, distance) {
  const index = +(distance > FAR_FROM);
  const { step, reach, from } = SHOTS[index];
  const at = Math.max(-reach, Math.min(reach, yaw / step));
  const last = held.get(item);
  const pick = last?.index === index && Math.abs(at - last.pick) < STICKY ? last.pick : Math.round(at);
  held.set(item, { index, pick });
  return { index, pick, yaw: pick * step, from };
}

export function drawRival(ctx, { shots }, spot, { index, pick }, look) {
  const image = shots[index][pick + SHOTS[index].reach]();
  if (image) show(ctx, image, spot, SHOTS[index], look);
}
