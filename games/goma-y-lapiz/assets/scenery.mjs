import { LOGICAL_H, LOGICAL_W, PALETTE } from './rules.mjs';

const cache = new Map();

export function sketchLine(ctx, x0, y0, x1, y1, seed = 1, wobble = 0.9) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(2, Math.round(len / 14));
  const nx = -(y1 - y0) / (len || 1);
  const ny = (x1 - x0) / (len || 1);
  for (let pass = 0; pass < 2; pass += 1) {
    ctx.beginPath();
    for (let i = 0; i <= steps; i += 1) {
      const k = i / steps;
      const off = Math.sin(i * 1.7 + seed * 3.1 + pass * 2.3) * wobble * (pass ? 0.8 : 1) + (pass ? 0.7 : 0);
      const px = x0 + (x1 - x0) * k + nx * off;
      const py = y0 + (y1 - y0) * k + ny * off;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    if (pass) {
      ctx.save();
      ctx.globalAlpha *= 0.45;
      ctx.lineWidth *= 0.5;
      ctx.stroke();
      ctx.restore();
    } else ctx.stroke();
  }
}

function sun(ctx, x, y, r, face) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    sketchLine(ctx, x + Math.cos(a) * (r + 4), y + Math.sin(a) * (r + 4), x + Math.cos(a) * (r + 10), y + Math.sin(a) * (r + 10), i, 0.4);
  }
  ctx.beginPath();
  ctx.arc(x - r * 0.35, y - r * 0.2, 1.4, 0, Math.PI * 2);
  ctx.arc(x + r * 0.35, y - r * 0.2, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  if (face === 'worried') ctx.arc(x, y + r * 0.55, r * 0.3, Math.PI * 1.15, Math.PI * 1.85);
  else ctx.arc(x, y + r * 0.1, r * 0.4, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
}

function cloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x - 22 * s, y);
  ctx.bezierCurveTo(x - 26 * s, y - 12 * s, x - 10 * s, y - 16 * s, x - 6 * s, y - 9 * s);
  ctx.bezierCurveTo(x - 2 * s, y - 22 * s, x + 18 * s, y - 18 * s, x + 16 * s, y - 7 * s);
  ctx.bezierCurveTo(x + 28 * s, y - 8 * s, x + 28 * s, y + 2 * s, x + 20 * s, y + 2 * s);
  ctx.lineTo(x - 22 * s, y);
  ctx.stroke();
}

function tuft(ctx, x, y) {
  ctx.beginPath();
  ctx.moveTo(x - 4, y);
  ctx.quadraticCurveTo(x - 4, y - 5, x - 6, y - 8);
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x, y - 7, x + 1, y - 10);
  ctx.moveTo(x + 4, y);
  ctx.quadraticCurveTo(x + 4, y - 5, x + 7, y - 7);
  ctx.stroke();
}

function tree(ctx, x, y) {
  sketchLine(ctx, x, y, x, y - 18, x, 0.5);
  ctx.beginPath();
  ctx.arc(x, y - 26, 10, 0, Math.PI * 2);
  ctx.arc(x - 7, y - 20, 6, 0, Math.PI * 2);
  ctx.stroke();
}

function water(ctx, x0, x1, y) {
  for (let row = 0; row < 3; row += 1) {
    ctx.beginPath();
    for (let x = x0; x <= x1; x += 4) {
      const yy = y + row * 7 + Math.sin(x * 0.25 + row) * 1.6;
      if (x === x0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

function building(ctx, x, y, w, h) {
  ctx.strokeRect(x, y - h, w, h);
  for (let yy = y - h + 6; yy < y - 8; yy += 12) {
    for (let xx = x + 5; xx < x + w - 6; xx += 10) ctx.strokeRect(xx, yy, 5, 6);
  }
}

function rain(ctx, x, y) {
  for (let i = 0; i < 7; i += 1) sketchLine(ctx, x - 18 + i * 6, y + 6, x - 22 + i * 6, y + 18, i, 0.2);
}

const PAINTERS = {
  meadow(ctx) {
    sun(ctx, 64, 66, 16, 'happy');
    cloud(ctx, 250, 60, 1);
    tree(ctx, 96, 156);
    tree(ctx, 300, 492);
    for (const [x, y] of [[60, 156], [130, 156], [300, 156], [90, 324], [180, 324], [320, 324], [90, 492], [250, 492]]) tuft(ctx, x, y);
  },
  hills(ctx) {
    sun(ctx, 330, 34, 12, 'happy');
    cloud(ctx, 200, 70, 0.8);
    for (const y of [156, 324, 492]) {
      ctx.beginPath();
      ctx.moveTo(40, y);
      ctx.bezierCurveTo(110, y - 46, 160, y - 46, 230, y);
      ctx.moveTo(190, y);
      ctx.bezierCurveTo(250, y - 30, 320, y - 34, 352, y);
      ctx.stroke();
    }
  },
  river(ctx) {
    cloud(ctx, 90, 64, 1);
    cloud(ctx, 310, 86, 0.7);
    water(ctx, 200, 292, 172);
    water(ctx, 164, 256, 508);
    for (const [x, y] of [[60, 156], [320, 156], [80, 324], [300, 324], [80, 492], [320, 492]]) tuft(ctx, x, y);
  },
  sun(ctx) {
    sun(ctx, 64, 60, 20, 'happy');
    cloud(ctx, 300, 50, 0.8);
    tree(ctx, 70, 324);
    tree(ctx, 330, 492);
  },
  city(ctx) {
    cloud(ctx, 120, 56, 0.8);
    building(ctx, 40, 156, 40, 70);
    building(ctx, 300, 324, 40, 60);
    building(ctx, 56, 492, 34, 50);
  },
  storm(ctx) {
    for (const [x, y, s] of [[80, 56, 1.1], [220, 40, 1.3], [330, 76, 0.9]]) {
      cloud(ctx, x, y, s);
      rain(ctx, x, y);
    }
    ctx.beginPath();
    ctx.moveTo(150, 70);
    ctx.lineTo(140, 92);
    ctx.lineTo(150, 92);
    ctx.lineTo(138, 116);
    ctx.stroke();
  },
};

export function getSceneryCanvas(key) {
  if (typeof document === 'undefined' || !PAINTERS[key]) return null;
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = LOGICAL_W * 2;
  c.height = LOGICAL_H * 2;
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  ctx.strokeStyle = PALETTE.inkLight;
  ctx.fillStyle = PALETTE.inkLight;
  ctx.globalAlpha = 0.38;
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  PAINTERS[key](ctx);
  cache.set(key, c);
  return c;
}
