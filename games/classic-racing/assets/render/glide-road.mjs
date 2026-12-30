import { SCREEN_W as W, SCREEN_H as H } from '../transition.mjs';
import { FAR, FOCAL, HALF_M, HORIZON, project } from './apex-view.mjs';
import { ROAD_EDGE, hash } from './apex-textures.mjs';

export const EDGE = ROAD_EDGE * HALF_M;
const STEP = 4;
const TEXTURE_M = 16;
const TEXTURE_Z = 60;
const GROUND_M = 96;
const OVERLAP = 0.8;

export function fogAt(theme, z) {
  return 1 - Math.exp(-((Math.max(0, z) / theme.haze) ** 1.6));
}

export function inkAt(theme, color, z) {
  const f = fogAt(theme, z);
  return `rgb(${color.map((v, i) => Math.round(v + (theme.fog[i] - v) * f))})`;
}

export function sceneAt(view, theme, z) {
  return theme.scenes[(view.distance && theme.cfg.track.sceneAt(view.distance + z)) || theme.cfg.track.sceneAt(0)];
}

export function sliceAt(view, z) {
  const { x, y, w } = project(view, 0, 0, z);
  return { x, y, m: FOCAL * w, z };
}

export function quad(ctx, [ax, ay, bx, by, cx, cy, dx, dy], color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.lineTo(cx, cy);
  ctx.lineTo(dx, dy);
  ctx.closePath();
  ctx.fill();
}

export function band(ctx, near, far, [x0, x1], color) {
  quad(ctx, [
    near.x + x0 * near.m, near.y + OVERLAP, near.x + x1 * near.m, near.y + OVERLAP,
    far.x + x1 * far.m, far.y, far.x + x0 * far.m, far.y,
  ], color);
}

export function wall(ctx, near, far, [x, y0, y1], color) {
  quad(ctx, [
    near.x + x * near.m, near.y - y0 * near.m, near.x + x * near.m, near.y - y1 * near.m,
    far.x + x * far.m, far.y - y1 * far.m, far.x + x * far.m, far.y - y0 * far.m,
  ], color);
}

function row(ctx, image, { x, m, along }, span, y) {
  const { width, height } = image;
  const left = Math.max(0, x - (span / 2) * m);
  const right = Math.min(W, x + (span / 2) * m);
  if (right <= left) return;
  const from = ((left - x) / (span * m) + 0.5) * width;
  const lap = (((along / TEXTURE_M) % 1) + 1) % 1;
  ctx.drawImage(image, from, Math.min(height - 1, (1 - lap) * height), ((right - left) / (span * m)) * width, 1, left, y, right - left, 1.4);
}

function drawTexture(ctx, view, near, far, sprite, span) {
  const image = sprite?.();
  if (!image || near.z > TEXTURE_Z) return;
  const [top, low] = [1 / far.m, 1 / near.m];
  for (let y = Math.max(HORIZON, Math.ceil(far.y)); y < Math.min(H, near.y); y++) {
    const t = (y - far.y) / (near.y - far.y);
    const m = far.m + (near.m - far.m) * t;
    const share = (1 / m - top) / (low - top || 1);
    const z = far.z + (near.z - far.z) * share;
    ctx.globalAlpha = Math.max(0, 1 - z / TEXTURE_Z);
    row(ctx, image, { x: far.x + (near.x - far.x) * t, m, along: view.scroll + z }, span, y);
  }
  ctx.globalAlpha = 1;
}

function drawMarks(ctx, slab, theme) {
  const { near, far, middle, index } = slab;
  const { line, kerb } = theme;
  for (const side of [-1, 1]) {
    if (kerb) band(ctx, near, far, [side * EDGE, side * (HALF_M + 0.12)], inkAt(theme, kerb[Math.abs(index) % 2], near.z));
    band(ctx, near, far, [side * (HALF_M - 0.16), side * HALF_M], inkAt(theme, line, near.z));
  }
  if (index % 2) return;
  const { center = line, thin = 0.07 } = theme;
  for (const [lane, half, ink] of [[-0.5, thin, line], [0, 0.07, center], [0.5, thin, line]]) band(ctx, near, middle, [lane * HALF_M - half, lane * HALF_M + half], inkAt(theme, ink, near.z));
}

function drawRuts(ctx, { near, far }, theme, { gravel, rut }) {
  for (const side of [-1, 1]) {
    band(ctx, near, far, [side * EDGE, side * (HALF_M - 0.5)], inkAt(theme, gravel, near.z));
    for (const [at, half, share] of [[1.45, 0.62, 0.5], [1.45, 0.34, 1]]) {
      const ink = rut.map((v, i) => theme.road[i] + (v - theme.road[i]) * share);
      band(ctx, near, far, [side * (at - half), side * (at + half)], inkAt(theme, ink, near.z));
    }
  }
}

function drawLand(ctx, view, theme, slab) {
  const { near, far } = slab;
  const scene = sceneAt(view, theme, near.z + 0.01);
  const height = near.y - far.y + OVERLAP;
  if (height <= 0) return;
  const middle = Math.max(0, Math.min(W, near.x));
  ctx.fillStyle = inkAt(theme, scene.left || theme.ground, near.z);
  ctx.fillRect(0, far.y, middle, height);
  ctx.fillStyle = inkAt(theme, scene.right || theme.ground, near.z);
  ctx.fillRect(middle, far.y, W - middle, height);
  drawTexture(ctx, view, near, far, scene.texture, GROUND_M);
}

function drawTarmac(ctx, view, theme, slab) {
  const { near, far } = slab;
  if (near.y < far.y - OVERLAP) return;
  const scene = sceneAt(view, theme, near.z + 0.01);
  band(ctx, near, far, [-EDGE - scene.verge, EDGE + scene.verge], inkAt(theme, scene.side || theme.verge, near.z));
  band(ctx, near, far, [-EDGE, EDGE], inkAt(theme, scene.road || theme.road, near.z));
  if (scene.rut) drawRuts(ctx, slab, { ...theme, road: scene.road || theme.road }, scene);
  drawTexture(ctx, view, near, far, theme.texture, EDGE * 2);
  if (theme.line) drawMarks(ctx, slab, theme);
  if (scene.shade && hash(Math.floor(slab.index / 2), 17) < scene.shade) band(ctx, near, far, [-EDGE, EDGE], 'rgba(16, 34, 44, 0.24)');
}

export function slabsOf(view) {
  const slabs = [];
  for (let index = Math.floor((view.scroll - STEP) / STEP); ; index++) {
    const z = index * STEP - view.scroll;
    if (z > FAR) return slabs.reverse();
    slabs.push({ index, near: sliceAt(view, z), middle: sliceAt(view, z + STEP / 2), far: sliceAt(view, z + STEP) });
  }
}

export function drawRoad(ctx, view, theme, slabs) {
  ctx.fillStyle = `rgb(${theme.fog})`;
  ctx.fillRect(0, HORIZON - 1, W, H - HORIZON + 1);
  for (const paint of [drawLand, drawTarmac]) for (const slab of slabs) paint(ctx, view, theme, slab);
}

export function tracePuddles(ctx, slabs) {
  ctx.beginPath();
  for (const { near, far, index } of slabs) {
    const patch = Math.floor(index / 3);
    for (const lane of [-0.75, -0.25, 0.25, 0.75]) {
      if (hash(patch, lane * 8 + 40) < 0.42) continue;
      const [x, half] = [(lane + (hash(patch, lane * 8 + 60) - 0.5) * 0.2) * EDGE, 0.55 + hash(patch, lane * 8 + 80) * 0.75];
      ctx.moveTo(near.x + (x - half) * near.m, near.y);
      ctx.lineTo(near.x + (x + half) * near.m, near.y);
      ctx.lineTo(far.x + (x + half) * far.m, far.y);
      ctx.lineTo(far.x + (x - half) * far.m, far.y);
    }
  }
}

export function traceSurface(ctx, slabs) {
  ctx.beginPath();
  slabs.forEach(({ near }, i) => ctx[i ? 'lineTo' : 'moveTo'](near.x - EDGE * near.m, near.y));
  for (const { near } of [...slabs].reverse()) ctx.lineTo(near.x + EDGE * near.m, near.y);
  ctx.closePath();
}

const CHEVRONS = 5;

export function drawPad(ctx, view, x, item) {
  for (let k = 0; k < CHEVRONS; k++) {
    const [near, far] = [sliceAt(view, item.z - 6 + k * 2.6), sliceAt(view, item.z - 4.6 + k * 2.6)];
    const tip = sliceAt(view, item.z - 3.4 + k * 2.6);
    ctx.fillStyle = item.done ? '#ffffff' : k % 2 ? '#8ef6ff' : '#22d3f5';
    ctx.beginPath();
    const at = (slice, dx) => [slice.x + (x + dx) * slice.m, slice.y];
    [at(near, -1), at(far, 0), at(near, 1), at(far, 1), at(tip, 0), at(far, -1)].forEach((point, i) => ctx[i ? 'lineTo' : 'moveTo'](...point));
    ctx.closePath();
    ctx.fill();
  }
}

export function drawLine(ctx, view) {
  const [near, far] = [sliceAt(view, 4), sliceAt(view, 6.5)];
  for (let k = 0; k < 16; k++) {
    const x = -HALF_M + (k * HALF_M) / 8;
    band(ctx, near, far, [x, x + HALF_M / 8], k % 2 ? '#14161c' : '#ffd23f');
  }
}
