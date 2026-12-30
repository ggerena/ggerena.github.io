import { SCREEN_W as W, SCREEN_H as H } from '../transition.mjs';
import { HORIZON } from './apex-view.mjs';
import { hash } from './apex-textures.mjs';
import { SKY_H, SKY_W } from './glide-art.mjs';
import { blit, fade, newCanvas, softLight } from './bakery.mjs';
import { quad, tracePuddles, traceSurface } from './glide-road.mjs';

const RED = softLight('255, 40, 40');
const AMBER = softLight('255, 184, 104');
const WHITE = softLight('255, 246, 224');
const SMOKE = softLight('226, 230, 238');
const FIRE = softLight('255, 142, 40');
const MIST = softLight('176, 200, 232');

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
  (theme.wet ? tracePuddles : traceSurface)(ctx, slabs);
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

export function tailLights(ctx, lamps, { alpha = 0.8, size = 0.46 } = {}) {
  additive(ctx, alpha, () => {
    for (const { x, y, m } of lamps) light(ctx, RED, x, y, m * size);
  });
}

export function wetGlow(ctx, lamps, ground) {
  additive(ctx, 0.22, () => {
    for (const { x, y, m } of lamps) light(ctx, RED, x, ground + (ground - y) * 0.55, m * 0.3, m * 0.8);
  });
}

const TRAIL_PARTS = 6;

// Long exposure ribbon of one lamp. at(t) gives the place where the lamp was; t goes from 0 (now) to 1.
export function lampTrail(ctx, at, alpha) {
  const spots = Array.from({ length: TRAIL_PARTS + 1 }, (_, k) => at(k / TRAIL_PARTS));
  additive(ctx, alpha, () => {
    for (let k = 0; k < TRAIL_PARTS; k++) {
      const [a, b] = [spots[k], spots[k + 1]];
      const left = 1 - k / TRAIL_PARTS;
      const strip = (width, ink) => quad(ctx, [a.x - width * a.m, a.y, a.x + width * a.m, a.y, b.x + width * b.m, b.y, b.x - width * b.m, b.y], ink);
      strip(0.085, `rgba(255, 30, 50, ${0.62 * left})`);
      strip(0.03, `rgba(255, 150, 130, ${0.7 * left})`);
    }
  });
}

export function headLights(ctx, spot, power = 0.3) {
  additive(ctx, power, () => light(ctx, WHITE, spot.x, spot.y - spot.m * 1.7, spot.m * 6, spot.m * 2.2));
}

// Neon tubes under the floor.
export function underglow(ctx, spot, sprite) {
  additive(ctx, 0.8, () => light(ctx, sprite, spot.x, spot.y + spot.m * 0.3, spot.m * 2.7, spot.m * 0.8));
}

export function flare(ctx, { x, y }, size, alpha) {
  additive(ctx, alpha, () => light(ctx, WHITE, x, y, size * 2.2, size));
}

export function boostFlames(ctx, pipes, clock, sprite = FIRE) {
  const size = 0.5 + (Math.floor(clock * 30) % 2) * 0.16;
  additive(ctx, 0.95, () => {
    for (const { x, y, m } of pipes) {
      light(ctx, sprite, x, y, m * size);
      light(ctx, WHITE, x, y, m * size * 0.4);
    }
  });
}

export function dust(ctx, spot, { clock, reducedMotion, sim }, sprite) {
  if (reducedMotion) return;
  const force = Math.min(1, sim.speed / 320);
  ctx.save();
  for (let k = 0; k < 12; k++) {
    const age = (clock * 1.9 + k / 6) % 1;
    const side = k % 2 ? 0.86 : -0.86;
    ctx.globalAlpha = (1 - age) * 0.34 * force;
    light(ctx, sprite, spot.x + (side * (1 + age * 0.6) - (sim.vx || 0) * age) * spot.m, spot.y + (0.12 - age * 0.12) * spot.m, (0.4 + age * 1.2) * spot.m, (0.3 + age * 0.8) * spot.m);
  }
  ctx.restore();
}

// Water thrown up by the tyres on a soaked road.
export function spray(ctx, spot, { clock, reducedMotion, sim }) {
  if (reducedMotion) return;
  const force = Math.min(1, sim.speed / 320);
  ctx.save();
  for (let k = 0; k < 12; k++) {
    const age = (clock * 2.6 + k / 6) % 1;
    const side = k % 2 ? 0.95 : -0.95;
    ctx.globalAlpha = (1 - age) * 0.16 * force;
    light(ctx, MIST, spot.x + (side * (1 + age * 0.7) - (sim.vx || 0) * age) * spot.m, spot.y + (0.05 + age * 0.1) * spot.m, (0.6 + age * 1.5) * spot.m, (0.4 + age * 0.9) * spot.m);
  }
  ctx.restore();
}

// Metal against the barrier: short hot lines from the side that touches.
export function wallSparks(ctx, spot, { clock, reducedMotion, sim }) {
  if (reducedMotion) return;
  const beat = Math.floor(clock * 30);
  const side = -sim.hurtSide;
  additive(ctx, 0.95, () => {
    light(ctx, FIRE, spot.x + side * spot.m, spot.y - 0.35 * spot.m, spot.m * 1.1, spot.m * 0.8);
    ctx.lineWidth = Math.max(1.2, spot.m * 0.03);
    for (let k = 0; k < 18; k++) {
      const [a, b, c] = [hash(k, beat), hash(k + 40, beat), hash(k + 80, beat)];
      const [x, y] = [spot.x + side * (0.95 + a * 0.35) * spot.m, spot.y - (0.1 + b * 0.75) * spot.m];
      ctx.strokeStyle = k % 3 ? '#ffb040' : '#fff4c8';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + side * (a - 0.3) * spot.m * 0.5, y + (0.12 + c * 0.45) * spot.m);
      ctx.stroke();
    }
  });
}

export function tyreSmoke(ctx, spot, { clock, reducedMotion, sim }, left = 1) {
  ctx.save();
  for (let k = 0; k < 14; k++) {
    const age = reducedMotion ? 0.3 : (clock * 1.8 + k / 7) % 1;
    const side = k % 2 ? 0.85 : -0.85;
    ctx.globalAlpha = (1 - age) * 0.55 * left;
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

export function drawRain(ctx, { clock, reducedMotion }, drops = 46) {
  if (reducedMotion) return;
  ctx.strokeStyle = 'rgba(190, 214, 255, 0.24)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  for (let k = 0; k < drops; k++) {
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
