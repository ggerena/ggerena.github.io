import { px } from './eight-bit-world.mjs';

const RIVAL_PALETTES = [
  { body: '#2870F0', light: '#90c0ff' },
  { body: '#ffd23f', light: '#fff3b0' },
  { body: '#9850e8', light: '#d8b8ff' },
];
const TIRE = '#111318';

export function drawPixelRival(ctx, x, y, sc, color) {
  const pal = RIVAL_PALETTES[(color || 0) % RIVAL_PALETTES.length];
  const w = Math.max(12, 64 * sc);
  const h = Math.max(7, 36 * sc);
  const left = x - w / 2;
  const top = y - h / 2;
  px(ctx, left, top + h * 0.88, w, h * 0.18, 'rgba(8,14,24,0.3)');
  px(ctx, left + w * 0.14, top + h * 0.05, w * 0.12, h * 0.28, TIRE);
  px(ctx, left + w * 0.74, top + h * 0.05, w * 0.12, h * 0.28, TIRE);
  px(ctx, left + w * 0.32, top + h * 0.2, w * 0.36, h * 0.7, pal.body);
  px(ctx, left + w * 0.42, top, w * 0.16, h * 0.28, pal.light);
  px(ctx, left, top + h * 0.38, w * 0.25, h * 0.6, TIRE);
  px(ctx, left + w * 0.75, top + h * 0.38, w * 0.25, h * 0.6, TIRE);
  px(ctx, left + w * 0.14, top + h * 0.46, w * 0.72, h * 0.17, pal.body);
  px(ctx, left + w * 0.14, top + h * 0.46, w * 0.72, h * 0.05, pal.light);
}

function drawFrontWheel(ctx, x, y, turn) {
  px(ctx, x + turn, y, 9, 6, TIRE);
  px(ctx, x + turn / 3, y + 6, 9, 6, TIRE);
}

function drawRearWheel(ctx, x, y) {
  px(ctx, x, y, 17, 27, TIRE);
  px(ctx, x + 3, y + 5, 11, 2, '#3a3f4a');
  px(ctx, x + 3, y + 13, 11, 2, '#3a3f4a');
  px(ctx, x + 3, y + 21, 11, 2, '#3a3f4a');
}

export function drawPixelPlayer(ctx, x, y, steer = 0) {
  const turn = Math.round(steer * 3);
  const lean = Math.round(steer * 2);
  px(ctx, x - 37, y + 17, 74, 6, 'rgba(8,14,24,0.32)');
  drawFrontWheel(ctx, x - 27, y - 20, turn);
  drawFrontWheel(ctx, x + 18, y - 20, turn);
  px(ctx, x - 18 + lean, y - 11, 36, 3, '#30303c');
  px(ctx, x - 4 + turn, y - 21, 8, 10, '#e63946');
  px(ctx, x - 10 + turn, y - 11, 20, 10, '#e63946');
  px(ctx, x - 7 + turn, y - 17, 14, 8, '#ffd23f');
  px(ctx, x - 5 + turn, y - 15, 10, 2, TIRE);
  drawRearWheel(ctx, x - 36, y - 6);
  drawRearWheel(ctx, x + 19, y - 6);
  px(ctx, x - 17 + lean, y - 2, 34, 12, '#e63946');
  px(ctx, x - 12, y + 10, 24, 8, '#b32330');
  px(ctx, x - 27 + turn, y - 5 - lean / 2, 27, 8, '#b32330');
  px(ctx, x + turn, y - 5 + lean / 2, 27, 8, '#b32330');
  px(ctx, x - 27 + turn, y - 5 - lean / 2, 27, 2, '#f4f7fb');
  px(ctx, x + turn, y - 5 + lean / 2, 27, 2, '#f4f7fb');
  px(ctx, x - 5, y + 11, 10, 7, '#c9ced6');
  px(ctx, x - 3, y + 13, 6, 3, TIRE);
}

export function drawSmoke(ctx, x, y, clock) {
  const puff = Math.floor(clock * 14) % 3;
  for (const side of [-1, 1]) {
    px(ctx, x + side * (30 + puff * 4) - 5, y - puff * 3, 10 + puff * 2, 7 + puff, '#d8dce4');
  }
}

export function drawPixelCoin(ctx, x, y, sc, clock) {
  const spin = Math.abs(Math.cos(clock * 7 + x * 0.02));
  const h = Math.max(7, 18 * sc);
  const w = Math.max(7, h * (0.3 + 0.55 * spin));
  px(ctx, x - w / 2 - 1, y - h / 2 - 1, w + 2, h + 2, '#8a5a00');
  px(ctx, x - w / 2, y - h / 2, w, h, '#ffd23f');
  px(ctx, x - w * 0.3, y - h * 0.3, w * 0.25, h * 0.6, '#fff6b0');
  px(ctx, x + w * 0.2, y - h * 0.3, w * 0.2, h * 0.6, '#e0a500');
}

export function drawExplosion(ctx, x, y, sc, blink) {
  const r = 30 * sc;
  const colors = blink === 0 ? ['#ff4d4d', '#ffd23f'] : ['#ffb300', '#fff6b0'];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const len = i % 2 === 0 ? r : r * 0.62;
    px(ctx, x + Math.cos(a) * len * 0.55 - 4 * sc, y + Math.sin(a) * len * 0.45 - 4 * sc, 8 * sc, 8 * sc, colors[i % 2]);
  }
  px(ctx, x - 12 * sc, y - 10 * sc, 24 * sc, 20 * sc, colors[0]);
  px(ctx, x - 6 * sc, y - 5 * sc, 12 * sc, 10 * sc, colors[1]);
  px(ctx, x - 3 * sc, y - 3 * sc, 6 * sc, 6 * sc, '#ffffff');
}
