import { hash } from './apex-textures.mjs';
import { HORIZON } from './apex-view.mjs';
import { bake, fade, glow } from './bakery.mjs';

export const SKY_W = 1024;
export const SKY_H = HORIZON + 6;

export function ridge(x, seed, height) {
  const t = (x / SKY_W) * Math.PI * 2;
  const waves = [[3, 0.42], [7, 0.26], [13, 0.16], [29, 0.08], [61, 0.04]];
  return height * (0.5 + waves.reduce((sum, [turns, share], i) => sum + Math.sin(t * turns + hash(seed, i) * 6.28) * share, 0) * 0.5);
}

export function mountains(g, { seed, base = HORIZON, height, stops }) {
  g.fillStyle = fade(g, [0, base - height, 0, SKY_H], stops);
  g.beginPath();
  g.moveTo(0, SKY_H);
  for (let x = 0; x <= SKY_W; x += 3) g.lineTo(x, base - ridge(x, seed, height));
  g.lineTo(SKY_W, SKY_H);
  g.fill();
}

export function cloud(g, x, y, size, ink, seed) {
  for (let k = 0; k < 16; k++) {
    const [dx, dy, r] = [(hash(k, seed) - 0.5) * size * 2.6, (hash(k, seed + 1) - 0.6) * size * 0.5, size * (0.35 + hash(k, seed + 2) * 0.4)];
    for (const wrap of [-SKY_W, 0, SKY_W]) glow(g, x + dx + wrap, y + dy, r, [[0, `rgba(${ink}, 0.34)`], [0.6, `rgba(${ink}, 0.14)`], [1, `rgba(${ink}, 0)`]]);
  }
}

export const sky = (scale, paint) => bake(SKY_W * scale, SKY_H * scale, (g) => {
  g.scale(scale, scale);
  paint(g);
});

export const speckle = (size, inks, count, radius) => bake(size, size, (g) => {
  for (let k = 0; k < count; k++) {
    const [x, y] = [hash(k, 1) * size, hash(k, 2) * size];
    const r = radius * (0.5 + hash(k, 3));
    const ink = inks[k % inks.length];
    for (const wrap of [-size, 0, size]) glow(g, x, y + wrap, r, [[0, `rgba(${ink}, 0.5)`], [1, `rgba(${ink}, 0)`]]);
  }
});

function trunk(g, w, h, color) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(w * 0.46, h);
  g.lineTo(w * 0.485, h * 0.5);
  g.lineTo(w * 0.52, h * 0.5);
  g.lineTo(w * 0.55, h);
  g.fill();
}

export const roundTree = ({ size, leaves, wood, seed, count = 90, leaf = 1 }) => bake(size, size, (g, w, h) => {
  trunk(g, w, h, wood);
  for (let k = 0; k < count; k++) {
    const t = k / count;
    const angle = hash(k, seed) * 6.28;
    const reach = Math.sqrt(hash(k, seed + 1)) * 0.34;
    const [x, y] = [0.5 + Math.cos(angle) * reach - t * 0.05, 0.37 + Math.sin(angle) * reach * 0.85 - t * 0.05];
    g.fillStyle = `rgba(${leaves[Math.min(leaves.length - 1, Math.floor(t * leaves.length))]}, 0.8)`;
    g.beginPath();
    g.arc(x * w, y * h, (0.12 - t * 0.075) * leaf * w, 0, 6.3);
    g.fill();
  }
});

export const pine = ({ size, leaves, wood, tiers = 7 }) => bake(size * 0.56, size, (g, w, h) => {
  trunk(g, w, h, wood);
  for (let k = 0; k < tiers; k++) {
    const t = k / tiers;
    const [low, top, half] = [h * (0.92 - t * 0.74), h * (0.6 - t * 0.6), w * (0.48 - t * 0.36)];
    g.fillStyle = fade(g, [w / 2 - half, 0, w / 2 + half, 0], leaves.map((ink, i) => [i / (leaves.length - 1), `rgb(${ink})`]));
    g.beginPath();
    g.moveTo(w / 2, Math.max(0, top));
    g.quadraticCurveTo(w / 2 + half * 0.4, low - h * 0.06, w / 2 + half, low);
    g.quadraticCurveTo(w / 2, low + h * 0.05, w / 2 - half, low);
    g.quadraticCurveTo(w / 2 - half * 0.4, low - h * 0.06, w / 2, Math.max(0, top));
    g.fill();
  }
});

export const tower = ({ seed, sign }) => bake(150, 300, (g, w, h) => {
  g.fillStyle = fade(g, [0, 0, w, 0], [[0, '#1c2348'], [0.68, '#141a38'], [0.7, '#0b0f24'], [1, '#080b1c']]);
  g.fillRect(0, 0, w, h);
  for (let k = 0; k < 9 * 26; k++) {
    const lit = hash(k, seed);
    if (lit < 0.56) continue;
    g.fillStyle = lit > 0.86 ? 'rgba(255, 206, 130, 0.95)' : lit > 0.7 ? 'rgba(255, 170, 84, 0.6)' : 'rgba(120, 180, 255, 0.45)';
    g.fillRect(8 + (k % 9) * 16, 16 + Math.floor(k / 9) * 11, 9, 5);
  }
  g.fillStyle = '#ff3a5a';
  g.fillRect(w / 2 - 2, 0, 4, 4);
  if (!sign) return;
  g.fillStyle = '#0a0d20';
  g.fillRect(w * 0.12, h * 0.6, w * 0.76, h * 0.12);
  g.shadowColor = sign.color;
  g.shadowBlur = 14;
  g.fillStyle = sign.color;
  g.font = '900 27px "Arial Black", Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let k = 0; k < 2; k++) g.fillText(sign.text, w / 2, h * 0.66, w * 0.7);
});

export const lamp = ({ post, light }) => bake(96, 288, (g, w, h) => {
  g.strokeStyle = post;
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(w * 0.82, h);
  g.lineTo(w * 0.82, h * 0.2);
  g.quadraticCurveTo(w * 0.8, h * 0.1, w * 0.3, h * 0.11);
  g.stroke();
  glow(g, w * 0.3, h * 0.13, 28, [[0, `rgba(${light}, 1)`], [0.25, `rgba(${light}, 0.8)`], [1, `rgba(${light}, 0)`]]);
});

export const turbine = bake(200, 300, (g, w, h) => {
  g.fillStyle = fade(g, [0, 0, w, 0], [[0.47, '#fff3dc'], [0.53, '#c9b8ac']]);
  g.beginPath();
  g.moveTo(w * 0.475, h);
  g.lineTo(w * 0.49, h * 0.32);
  g.lineTo(w * 0.51, h * 0.32);
  g.lineTo(w * 0.525, h);
  g.fill();
  for (const angle of [0.4, 2.5, 4.6]) {
    g.save();
    g.translate(w / 2, h * 0.32);
    g.rotate(angle);
    g.fillStyle = '#fff6e6';
    g.beginPath();
    g.moveTo(-3, 0);
    g.quadraticCurveTo(-7, -h * 0.1, 0, -h * 0.31);
    g.lineTo(3, 0);
    g.fill();
    g.restore();
  }
});

export const pylon = bake(120, 360, (g, w, h) => {
  g.fillStyle = fade(g, [0, 0, w, 0], [[0.3, '#38406e'], [0.7, '#141a3a']]);
  g.fillRect(w * 0.36, h * 0.03, w * 0.28, h);
  for (let k = 0; k < 4; k++) glow(g, w / 2, h * (0.06 + k * 0.24), 20, [[0, 'rgba(255, 90, 90, 1)'], [1, 'rgba(255, 60, 80, 0)']]);
});

export const backdrop = (g, stops) => {
  g.fillStyle = fade(g, [0, 0, 0, HORIZON], stops);
  g.fillRect(0, 0, SKY_W, SKY_H);
};
export const both = (place) => [-1, 1].flatMap((side) => place(side));
export const beside = (art, h, near, spread) => (k) => both((side) => ({ art, h: h * (0.8 + hash(k, side) * 0.5), x: side * (near + hash(k, side + 4) * spread) }));
