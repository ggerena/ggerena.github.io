// Painted panorama: deep blue sky, towering clouds, skyline, bridge and lighthouse. Built once.
import { SCREEN_W as W } from '../transition.mjs';
import { HORIZON } from './apex-view.mjs';
import { hash } from './apex-textures.mjs';
import { pack, rgb } from './raster.mjs';

export const WIDTH = 1024;
const ROWS = HORIZON + 8;
const SKY = ['#06247c', '#0c3c9c', '#2468c0', '#6ca8e0', '#b8d8f0'].map(rgb);
const CLOUD = ['#7890b8', '#a4b8d4', '#d4e0ee', '#ffffff', '#ffffff'].map(rgb);
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

export function along(stops, t) {
  const at = Math.max(0, Math.min(0.999, t)) * (stops.length - 1);
  return mix(stops[Math.floor(at)], stops[Math.floor(at) + 1], at % 1);
}

const smooth = (t) => t * t * (3 - 2 * t);

// Value noise that wraps horizontally every WIDTH pixels.
export function noise(x, y, size) {
  const columns = WIDTH / size;
  const [cx, cy] = [Math.floor(x / size), Math.floor(y / size)];
  const [fx, fy] = [smooth(x / size - cx), smooth(y / size - cy)];
  const at = (i, j) => hash(((cx + i) % columns + columns) % columns + size, cy + j);
  const top = at(0, 0) + (at(1, 0) - at(0, 0)) * fx;
  const low = at(0, 1) + (at(1, 1) - at(0, 1)) * fx;
  return top + (low - top) * fy;
}

const billow = (x, y) => noise(x, y, 32) * 0.5 + noise(x, y, 16) * 0.28 + noise(x, y, 8) * 0.15 + noise(x, y, 4) * 0.07;

// Cumulus towers: [centre, half width, height, base row].
const TOWERS = [
  [60, 90, 70, 168], [230, 130, 138, 172], [330, 80, 84, 170], [470, 100, 58, 170],
  [640, 120, 120, 172], [740, 90, 74, 168], [900, 130, 142, 172], [1010, 80, 66, 170],
];

function density(towers, x, y) {
  let most = -1;
  for (const [cx, half, height, base] of towers) {
    const off = Math.abs(((x - cx + WIDTH * 1.5) % WIDTH) - WIDTH / 2) / half;
    if (off < 1.2) most = Math.max(most, 1 - off * off - (base - y) / height);
  }
  return most;
}

export function cumulus(towers, inks, x, y) {
  const mass = density(towers, x, y);
  if (mass < -0.45) return null;
  const body = mass * 1.5 + (billow(x, y) - 0.5) * 1.9;
  if (body < 0) return null;
  const relief = billow(x, y) - billow(x + 7, y + 9);
  return { color: along(inks, 0.5 + relief * 2.6 + (112 - y) * 0.0034), cover: Math.min(1, body * 7) };
}

function skyColor(x, y) {
  const wisp = Math.max(0, noise(x, y * 5, 64) * 0.6 + noise(x, y * 5, 16) * 0.4 - 0.62) * 0.9;
  const base = mix(along(SKY, (y / HORIZON) ** 1.25), [255, 255, 255], wisp);
  const cloud = cumulus(TOWERS, CLOUD, x, y);
  return cloud ? mix(base, cloud.color, cloud.cover) : base;
}

function skyline(canvas) {
  for (let k = 0; k < 34; k++) {
    const x = 300 + k * 10 + Math.floor(hash(k, 3) * 6);
    const height = 8 + Math.floor(hash(k, 5) ** 2 * 34);
    const width = 7 + Math.floor(hash(k, 9) * 7);
    const tone = hash(k, 7) > 0.5 ? '#8ca8c8' : '#7894b8';
    canvas(x, HORIZON - height, width, height + 4, tone);
    canvas(x, HORIZON - height, 2, height + 4, '#a8c0d8');
    for (let y = 3; y < height; y += 4) canvas(x + 3, HORIZON - height + y, width - 4, 1, '#6480a8');
  }
}

export function headland(canvas, from, to, peak, tones) {
  for (let x = from; x < to; x++) {
    const t = (x - from) / (to - from);
    const height = Math.round(Math.sin(t * Math.PI) ** 0.7 * peak * (0.75 + noise(x, 40, 16) * 0.5));
    canvas(x, HORIZON - height, 1, height + 4, tones[0]);
    canvas(x, HORIZON - height, 1, Math.ceil(height * 0.35), tones[1]);
  }
}

function bridge(canvas) {
  const [left, right, deck] = [700, 860, HORIZON - 10];
  for (let x = left - 50; x < right + 50; x++) {
    const inside = Math.min(1, Math.abs((x - (left + right) / 2) / ((right - left) / 2)));
    const outer = Math.max(0, (Math.max(left - x, x - right)) / 50);
    const cable = outer > 0 ? deck - 40 * (1 - outer) : deck - 4 - 36 * inside * inside;
    canvas(x, Math.round(cable), 1, 2, '#e8ecf4');
    if (x % 6 === 0) canvas(x, Math.round(cable), 1, Math.round(deck - cable), '#c4d0e0');
  }
  canvas(left - 50, deck, right - left + 100, 3, '#d04838');
  for (const x of [left, right]) {
    canvas(x - 2, deck - 42, 5, 54, '#d04838');
    canvas(x - 2, deck - 42, 2, 54, '#f07860');
  }
}

function lighthouse(canvas, x, ground) {
  canvas(x - 1, ground - 27, 11, 27, '#6080a0');
  canvas(x, ground - 26, 9, 26, '#f4f4f8');
  canvas(x + 6, ground - 26, 3, 26, '#b8c4d4');
  canvas(x, ground - 18, 9, 5, '#d83030');
  canvas(x - 2, ground - 29, 13, 3, '#3868b8');
  canvas(x + 1, ground - 35, 7, 6, '#fff0a0');
  canvas(x, ground - 38, 9, 3, '#3868b8');
}

const panoramas = [];

// A sky that wraps every WIDTH pixels: `color` gives each point as [r, g, b] and `land` draws blocks over it.
export function createPanorama(color, land) {
  const image = new Uint32Array(WIDTH * ROWS);
  let painted = 0;
  const canvas = (x, y, w, h, ink) => {
    const value = pack(rgb(ink));
    for (let row = Math.max(0, y); row < Math.min(ROWS, y + h); row++) {
      for (let column = x; column < x + w; column++) image[row * WIDTH + ((column + WIDTH) % WIDTH)] = value;
    }
  };
  const ready = () => painted === ROWS;
  const paintRow = () => {
    for (let x = 0; x < WIDTH; x++) image[painted * WIDTH + x] = pack(color(x, painted).map(Math.round));
    if (++painted === ROWS) land(canvas);
  };
  const panorama = { image, ready, paintRow };
  panoramas.push(panorama);
  return panorama;
}

const CITY_BAY = createPanorama(skyColor, (canvas) => {
  skyline(canvas);
  bridge(canvas);
  headland(canvas, 880, 1010, 22, ['#4c7c70', '#6ca080']);
  headland(canvas, 60, 200, 14, ['#5c88a0', '#78a4b4']);
  lighthouse(canvas, 940, HORIZON - 20);
});

// Called once per frame in the earlier eras so the sky is ready long before the last gate.
export function prepareSky(rows = Infinity, wanted = panoramas) {
  for (let left = rows; left > 0; left--) {
    const next = wanted.find((panorama) => !panorama.ready());
    if (!next) return true;
    next.paintRow();
  }
  return wanted.every((panorama) => panorama.ready());
}

const SEA = ['#5c9cc8', '#2c70b0', '#1c5498', '#143c80'].map(rgb);
const FOAM = pack(rgb('#a8d4ec'));

export function drawSea(raster, clock, { water, crest } = { water: SEA, crest: FOAM }) {
  const { width, height, pixels } = raster;
  for (let y = HORIZON; y < height; y++) {
    const near = (y - HORIZON) / (height - HORIZON);
    pixels.fill(pack(along(water, near * 2.2).map(Math.round)), y * width, (y + 1) * width);
  }
  for (let k = 0; k < 110; k++) {
    const y = HORIZON + 2 + Math.floor(hash(k, 1) ** 2 * 90);
    const x = Math.floor(hash(k, 2) * width);
    const size = 2 + Math.floor((y - HORIZON) / 9);
    if (hash(k, Math.floor(clock * 3 + hash(k, 4) * 3)) > 0.45) pixels.fill(crest, y * width + x, y * width + Math.min(width, x + size));
  }
}

const TURQUOISE = { water: ['#58c8d8', '#1ca8c0', '#1088ac', '#0c6c98'].map(rgb), crest: pack(rgb('#e0fcf8')) };
export const BAY = { panorama: CITY_BAY, floor: (raster, clock) => drawSea(raster, clock, TURQUOISE) };

export function drawBackdrop(raster, view, { panorama, floor } = BAY) {
  prepareSky(Infinity, [panorama]);
  const { image } = panorama;
  const from = ((Math.round(view.shift) % WIDTH) + WIDTH) % WIDTH;
  const first = Math.min(W, WIDTH - from);
  floor(raster, view.clock);
  for (let y = 0; y < HORIZON + 3; y++) {
    raster.pixels.set(image.subarray(y * WIDTH + from, y * WIDTH + from + first), y * W);
    if (first < W) raster.pixels.set(image.subarray(y * WIDTH, y * WIDTH + W - first), y * W + first);
  }
}
