import { SCREEN_W as W, SCREEN_H as H } from '../transition.mjs';
import { HORIZON } from './apex-view.mjs';
import { hash } from './apex-textures.mjs';
import { SKY_H, SKY_W } from './glide-art.mjs';
import { blit, fade, newCanvas, softLight } from './bakery.mjs';
import { quad, traceSurface } from './glide-road.mjs';

const RED = softLight('255, 40, 40');
const AMBER = softLight('255, 184, 104');
const WHITE = softLight('255, 246, 224');
const SMOKE = softLight('226, 230, 238');
const FIRE = softLight('255, 142, 40');
const LAMPS = 0.72;

function light(ctx, sprite, x, y, w, h = w) {
  blit(ctx, sprite, x - w / 2, y - h / 2, w, h);
}

function additive(ctx, alpha, draw) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  draw();
  ctx.restore();
}

export function skyLeft(view) {
  return -(((view.shift % SKY_W) + SKY_W) % SKY_W);
}

export function drawSky(ctx, view, theme) {
  const left = skyLeft(view);
  for (const x of [left, left + SKY_W]) if (x < W) blit(ctx, theme.sky, x, 0, SKY_W + 1, SKY_H);
}

export function mirrorSky(ctx, view, theme, slabs) {
  if (!theme.mirror) return;
  ctx.save();
  traceSurface(ctx, slabs);
  ctx.clip();
  ctx.globalAlpha = theme.mirror;
  ctx.translate(0, HORIZON * 2 + 4);
  ctx.scale(1, -1);
  drawSky(ctx, view, theme);
  ctx.restore();
}

export const sunX = (view, theme) => ((skyLeft(view) + theme.sun.x + SKY_W + 200) % SKY_W) - 200;

export function glitter(ctx, view, theme, slabs) {
  if (!theme.sun) return;
  additive(ctx, 0.6, () => {
    traceSurface(ctx, slabs);
    ctx.clip();
    light(ctx, WHITE, sunX(view, theme), HORIZON + 30, 90, 190);
    light(ctx, AMBER, sunX(view, theme), HORIZON + 40, 240, 230);
  });
}

const FLARES = [[0.35, 26, 0.2], [0.62, 12, 0.3], [1.25, 44, 0.12], [1.6, 20, 0.22]];

export function lensFlare(ctx, view, theme) {
  const x = theme.sun ? sunX(view, theme) : -999;
  if (x < -40 || x > W + 40) return;
  for (const [reach, size, alpha] of FLARES) {
    additive(ctx, alpha, () => light(ctx, AMBER, x + (W / 2 - x) * reach, theme.sun.y + (H / 2 + 20 - theme.sun.y) * reach, size * 2));
  }
  additive(ctx, 0.3, () => light(ctx, WHITE, x, theme.sun.y, 520, 9));
}

export function streak(ctx, spot, height) {
  additive(ctx, 0.5, () => light(ctx, AMBER, spot.x, spot.y + height * 0.32, height * 0.22, height * 0.9));
}

export function tailLights(ctx, spot, { trail = 0, lean = 0, alpha = 0.8 } = {}) {
  const lift = spot.y - 0.72 * spot.m;
  additive(ctx, alpha, () => {
    for (const side of [-LAMPS, LAMPS]) {
      const x = spot.x + side * spot.m;
      light(ctx, RED, x, lift, spot.m * 0.95);
      if (!trail) continue;
      const paint = fade(ctx, [0, lift, 0, lift + trail], [[0, 'rgba(255, 60, 60, 0.7)'], [1, 'rgba(255, 30, 60, 0)']]);
      const [half, wide] = [spot.m * 0.1, spot.m * 0.2];
      quad(ctx, [x - half, lift, x + half, lift, x + side * trail * 0.35 + lean + wide, lift + trail, x + side * trail * 0.35 + lean - wide, lift + trail], paint);
    }
  });
}

export function headLights(ctx, spot) {
  additive(ctx, 0.3, () => light(ctx, WHITE, spot.x, spot.y - spot.m * 1.7, spot.m * 6, spot.m * 2.2));
}

// Neon tubes under the floor: the light on the road is as wide as a near miss.
export function underglow(ctx, spot, sprite) {
  additive(ctx, 0.95, () => {
    light(ctx, sprite, spot.x, spot.y + spot.m * 0.12, spot.m * 5, spot.m * 1.9);
    light(ctx, sprite, spot.x, spot.y + spot.m * 0.05, spot.m * 3, spot.m * 0.9);
  });
}

export function flare(ctx, { x, y }, size, alpha) {
  additive(ctx, alpha, () => light(ctx, WHITE, x, y, size * 2.2, size));
}

export function boostFlames(ctx, spot, clock, sprite = FIRE) {
  const size = spot.m * (0.7 + (Math.floor(clock * 30) % 2) * 0.25);
  additive(ctx, 0.95, () => {
    for (const side of [-0.5, 0.5]) light(ctx, sprite, spot.x + side * spot.m, spot.y - 0.24 * spot.m, size, size * 0.8);
  });
}

export function tyreSmoke(ctx, spot, { clock, reducedMotion, sim }) {
  ctx.save();
  for (let k = 0; k < 14; k++) {
    const age = reducedMotion ? 0.3 : (clock * 1.8 + k / 7) % 1;
    const side = k % 2 ? 0.85 : -0.85;
    ctx.globalAlpha = (1 - age) * 0.55;
    light(ctx, SMOKE, spot.x + (side - sim.slide * age * 1.6) * spot.m, spot.y - age * 0.5 * spot.m, (0.8 + age * 2) * spot.m);
  }
  ctx.restore();
}

export function blast(ctx, spot, { crashT, reducedMotion }) {
  const age = reducedMotion ? 0.5 : Math.max(0, 1.25 - crashT);
  ctx.save();
  for (let k = 0; k < 26; k++) {
    const grow = Math.min(1, age * 2.6 + hash(k, 3) * 0.2);
    ctx.globalAlpha = Math.max(0, 0.85 - age * 0.55);
    light(ctx, k % 3 && age < 0.8 ? FIRE : SMOKE, spot.x + (hash(k, 1) - 0.5) * 3.6 * grow * spot.m, spot.y - (0.3 + hash(k, 2) * 1.8 * grow) * spot.m, (0.7 + hash(k, 5) * 1.6) * grow * spot.m);
  }
  ctx.restore();
}

export function drawRain(ctx, { clock, reducedMotion }) {
  if (reducedMotion) return;
  ctx.strokeStyle = 'rgba(190, 214, 255, 0.24)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  for (let k = 0; k < 46; k++) {
    const y = ((hash(k, 1) + clock * (1.5 + hash(k, 2))) % 1) * (H + 40) - 20;
    const x = hash(k, Math.floor(clock * 1.5 + hash(k, 2))) * W;
    ctx.moveTo(x, y);
    ctx.lineTo(x + (x - W / 2) * 0.05, y + 15);
  }
  ctx.stroke();
}

export function speedLines(ctx, clock) {
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let k = 0; k < 18; k++) {
    const angle = hash(k, 7) * 6.28;
    const from = 150 + ((clock * 900 + k * 47) % 130);
    ctx.moveTo(W / 2 + Math.cos(angle) * from, HORIZON + Math.sin(angle) * from * 0.8);
    ctx.lineTo(W / 2 + Math.cos(angle) * (from + 40), HORIZON + Math.sin(angle) * (from + 40) * 0.8);
  }
  ctx.stroke();
}

let small = null;

export function bloom(ctx, strength) {
  if (!strength || !ctx.canvas) return;
  small ||= [4, 8].map((part) => newCanvas(W / part, H / part));
  const [half, tiny] = small.map((canvas) => canvas.getContext('2d'));
  half.globalCompositeOperation = 'copy';
  half.drawImage(ctx.canvas, 0, 0, W / 4, H / 4);
  half.globalCompositeOperation = 'multiply';
  for (let k = 0; k < 2; k++) half.drawImage(small[0], 0, 0);
  tiny.globalCompositeOperation = 'copy';
  tiny.drawImage(small[0], 0, 0, W / 8, H / 8);
  additive(ctx, strength, () => small.forEach((canvas) => ctx.drawImage(canvas, 0, 0, W, H)));
}
