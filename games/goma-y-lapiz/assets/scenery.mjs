import { castShadow, clearShadow, halftone, tearTo } from './paper.mjs';
import { LOGICAL_H, LOGICAL_W, ROWS } from './rules.mjs';

const TAU = Math.PI * 2;

export function sketchLine(ctx, x0, y0, x1, y1, seed = 1, wobble = 0.9) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(2, Math.round(len / 14));
  const nx = -(y1 - y0) / (len || 1);
  const ny = (x1 - x0) / (len || 1);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  for (let i = 1; i <= steps; i += 1) {
    const k = i / steps;
    const off = Math.sin(i * 1.7 + seed * 3.1) * wobble;
    ctx.lineTo(x0 + (x1 - x0) * k + nx * off, y0 + (y1 - y0) * k + ny * off);
  }
  ctx.stroke();
}

function cutout(p, color, path, lift = 2) {
  const { ctx } = p;
  castShadow(ctx, lift * 0.7, lift, lift * 1.3);
  ctx.fillStyle = color;
  ctx.beginPath();
  path(ctx);
  ctx.fill();
  clearShadow(ctx);
  ctx.save();
  ctx.translate(1.4, -1.2);
  ctx.globalAlpha = 0.34;
  ctx.strokeStyle = p.theme.trace;
  ctx.lineWidth = 1;
  ctx.beginPath();
  path(ctx);
  ctx.stroke();
  ctx.restore();
}

const circle = (x, y, r) => (ctx) => ctx.arc(x, y, r, 0, TAU);

function disc(p, color, x, y, r) {
  cutout(p, color, circle(x, y, r), 2.5);
}

function hill(p, color, x0, x1, base, height) {
  const mid = (x0 + x1) / 2;
  cutout(p, color, (ctx) => {
    ctx.moveTo(x0, base);
    ctx.bezierCurveTo(mid - (mid - x0) * 0.5, base - height * 1.25, mid + (x1 - mid) * 0.4, base - height * 1.3, x1, base);
    ctx.closePath();
  });
}

function cloud(p, color, x, y, s) {
  cutout(p, color, (ctx) => {
    ctx.moveTo(x - 26 * s, y);
    ctx.bezierCurveTo(x - 30 * s, y - 14 * s, x - 12 * s, y - 18 * s, x - 7 * s, y - 11 * s);
    ctx.bezierCurveTo(x - 2 * s, y - 27 * s, x + 20 * s, y - 22 * s, x + 18 * s, y - 9 * s);
    ctx.bezierCurveTo(x + 34 * s, y - 10 * s, x + 32 * s, y, x + 26 * s, y);
    ctx.closePath();
  });
}

function tree(p, x, y, s = 1) {
  const { ctx } = p;
  ctx.strokeStyle = p.theme.trace;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 2.6;
  sketchLine(ctx, x, y, x, y - 24 * s, x, 0.6);
  ctx.globalAlpha = 1;
  disc(p, p.theme.tones[0], x - 7 * s, y - 25 * s, 9 * s);
  disc(p, p.theme.tones[0], x + 3 * s, y - 34 * s, 12 * s);
}

function watercolor(p, color, x, y, r) {
  const { ctx } = p;
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < 5; i += 1) {
    ctx.globalAlpha = 0.13;
    ctx.beginPath();
    for (let a = 0; a <= 24; a += 1) {
      const t = (a / 24) * TAU;
      const rr = r * (0.78 + 0.13 * Math.sin(t * 3 + i * 1.9) + 0.08 * Math.sin(t * 5 + i));
      ctx.lineTo(x + Math.cos(t) * rr * 1.35, y + Math.sin(t) * rr);
    }
    ctx.fill();
  }
  ctx.restore();
}

function leaf(p, color, x, y, len, angle) {
  const { ctx } = p;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  cutout(p, color, (c) => {
    c.moveTo(0, 0);
    c.quadraticCurveTo(len * 0.45, -len * 0.36, len, 0);
    c.quadraticCurveTo(len * 0.45, len * 0.36, 0, 0);
  }, 1.4);
  ctx.globalAlpha = 0.4;
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = p.theme.trace;
  sketchLine(ctx, 0, 0, len * 0.9, 0, len, 0.3);
  ctx.restore();
}

function sprig(p, color, x, y, count, lean) {
  const { ctx } = p;
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = p.theme.trace;
  ctx.lineWidth = 1.6;
  sketchLine(ctx, x, y, x + lean, y - count * 15, x, 1);
  ctx.restore();
  for (let i = 0; i < count; i += 1) {
    const k = (i + 0.6) / count;
    const px = x + lean * k;
    const py = y - count * 15 * k;
    const len = 23 - i * 2.4;
    leaf(p, color, px, py, len, -0.55);
    leaf(p, color, px, py, len, Math.PI + 0.55);
  }
}

function pressedFlower(p, x, y, r) {
  for (let i = 0; i < 6; i += 1) leaf(p, p.theme.tones[2], x, y, r, (i / 6) * TAU);
  disc(p, p.theme.tones[1], x, y, r * 0.28);
}

function tape(p, x, y, angle) {
  const { ctx } = p;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = 0.72;
  ctx.fillStyle = '#F0DDA8';
  castShadow(ctx, 0.6, 1, 1.5);
  ctx.fillRect(-19, -6, 38, 12);
  clearShadow(ctx);
  ctx.restore();
}

function measure(p, x0, y0, x1, y1) {
  const { ctx } = p;
  ctx.save();
  ctx.strokeStyle = p.theme.trace;
  ctx.globalAlpha = 0.42;
  ctx.lineWidth = 1;
  ctx.setLineDash([7, 3, 1.5, 3]);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.setLineDash([]);
  const a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 4;
  ctx.beginPath();
  for (const [x, y] of [[x0, y0], [x1, y1]]) {
    ctx.moveTo(x - Math.cos(a) * 5, y - Math.sin(a) * 5);
    ctx.lineTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5);
  }
  ctx.stroke();
  ctx.restore();
}

function gear(p, color, x, y, r, teeth) {
  cutout(p, color, (ctx) => {
    for (let i = 0; i <= teeth * 4; i += 1) {
      const a = (i / (teeth * 4)) * TAU;
      const rr = i % 4 < 2 ? r : r * 0.82;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
  });
  disc(p, p.theme.back, x, y, r * 0.3);
}

function riverBand(p, color, x, width, sway) {
  const edge = (y) => x + Math.sin(y / 74) * sway;
  cutout(p, color, (ctx) => {
    for (let y = -10; y <= LOGICAL_H + 10; y += 10) ctx.lineTo(edge(y), y);
    for (let y = LOGICAL_H + 10; y >= -10; y -= 10) ctx.lineTo(edge(y + 24) + width, y);
    ctx.closePath();
  });
}

function compassRose(p, x, y, r) {
  const { ctx } = p;
  disc(p, p.theme.tones[2], x, y, r);
  ctx.save();
  ctx.fillStyle = p.theme.trace;
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  for (let i = 0; i <= 8; i += 1) {
    const rr = i % 2 ? r * 0.2 : r * 0.82;
    ctx.lineTo(x + Math.sin((i / 8) * TAU) * rr, y - Math.cos((i / 8) * TAU) * rr);
  }
  ctx.fill();
  ctx.restore();
}

function solarPanel(p, x, y) {
  const { ctx } = p;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = p.theme.trace;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 2;
  sketchLine(ctx, 0, 0, 0, -26, 2, 0.4);
  ctx.globalAlpha = 1;
  ctx.translate(0, -34);
  ctx.rotate(-0.38);
  cutout(p, p.theme.tones[2], (c) => c.rect(-25, -13, 50, 26));
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  for (let gx = -15; gx <= 15; gx += 10) {
    ctx.moveTo(gx, -12);
    ctx.lineTo(gx, 12);
  }
  ctx.moveTo(-24, 0);
  ctx.lineTo(24, 0);
  ctx.stroke();
  ctx.restore();
}

function litWindow(index) {
  return (index * 7) % 5 < 2;
}

function building(p, color, x, y, w, h) {
  const { ctx } = p;
  cutout(p, color, (c) => c.rect(x, y - h, w, h));
  let index = Math.round(x + h);
  for (let yy = y - h + 8; yy < y - 10; yy += 13) {
    for (let xx = x + 6; xx < x + w - 8; xx += 11) {
      index += 1;
      ctx.fillStyle = litWindow(index) ? p.theme.tones[3] : p.theme.groundEdge;
      ctx.globalAlpha = litWindow(index) ? 0.75 : 0.4;
      ctx.fillRect(xx, yy, 5, 7);
    }
  }
  ctx.globalAlpha = 1;
}

function gutter(p, y, slope) {
  const { ctx } = p;
  ctx.save();
  castShadow(ctx, 1, 2, 2);
  ctx.fillStyle = p.theme.rim;
  ctx.beginPath();
  ctx.moveTo(-10, y);
  ctx.lineTo(LOGICAL_W + 10, y + slope);
  ctx.lineTo(LOGICAL_W + 10, y + slope + 5);
  ctx.lineTo(-10, y + 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function nightTone(p, cx, cy, reach) {
  halftone(p.ctx, { x: 0, y: 0, w: LOGICAL_W, h: LOGICAL_H }, p.theme.glow, (x, y) => 2.6 * (1 - Math.hypot(x - cx, y - cy) / reach), 7);
}

function inkRain(p, x0, x1, y0, y1) {
  const { ctx } = p;
  ctx.save();
  ctx.strokeStyle = p.theme.trace;
  ctx.globalAlpha = 0.16;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < 26; i += 1) {
    const x = x0 + ((i * 53) % (x1 - x0));
    const y = y0 + ((i * 31) % (y1 - y0));
    ctx.moveTo(x, y);
    ctx.lineTo(x - 7, y + 19);
  }
  ctx.stroke();
  ctx.restore();
}

function bolt(p, x, y, s) {
  cutout(p, p.theme.tones[3], (ctx) => {
    ctx.moveTo(x, y);
    ctx.lineTo(x - 14 * s, y + 30 * s);
    ctx.lineTo(x - 3 * s, y + 28 * s);
    ctx.lineTo(x - 13 * s, y + 58 * s);
    ctx.lineTo(x + 12 * s, y + 20 * s);
    ctx.lineTo(x + 2 * s, y + 21 * s);
    ctx.lineTo(x + 11 * s, y);
    ctx.closePath();
  }, 3);
}

function tornStrip(p, y0, y1, seed) {
  const { ctx } = p;
  ctx.save();
  castShadow(ctx, 0, 3, 4);
  ctx.fillStyle = p.theme.rim;
  ctx.beginPath();
  ctx.moveTo(-10, y0);
  tearTo(ctx, -10, y0, LOGICAL_W + 10, y0 - 12, seed, 3);
  tearTo(ctx, LOGICAL_W + 10, y1 - 14, -10, y1, seed + 9, 3);
  ctx.closePath();
  ctx.fill();
  clearShadow(ctx);
  ctx.fillStyle = p.theme.tones[0];
  ctx.beginPath();
  ctx.moveTo(-10, y0 + 5);
  tearTo(ctx, -10, y0 + 5, LOGICAL_W + 10, y0 - 7, seed + 3, 2.4);
  tearTo(ctx, LOGICAL_W + 10, y1 - 19, -10, y1 - 5, seed + 5, 2.4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

const PAINTERS = {
  meadow(p) {
    const [sage, ochre, blush, sky] = p.theme.tones;
    watercolor(p, sky, 220, 66, 62);
    watercolor(p, blush, 90, 250, 50);
    watercolor(p, ochre, 280, 420, 58);
    disc(p, ochre, 74, 62, 21);
    cloud(p, p.theme.rim, 232, 74, 1);
    cloud(p, p.theme.rim, 118, 244, 0.7);
    for (const [y, x] of [[156, 60], [324, 40], [492, 90]]) {
      hill(p, sky, x + 100, x + 280, y, 52);
      hill(p, sage, x - 60, x + 150, y, 38);
    }
    tree(p, 92, 156);
    tree(p, 312, 324, 0.9);
    tree(p, 300, 492);
  },
  hills(p) {
    const [sage, ochre, blush, sky] = p.theme.tones;
    watercolor(p, ochre, 80, 90, 55);
    watercolor(p, sky, 300, 250, 60);
    watercolor(p, blush, 110, 430, 60);
    sprig(p, sage, 238, 148, 5, 22);
    tape(p, 246, 118, -0.3);
    pressedFlower(p, 74, 258, 25);
    sprig(p, ochre, 306, 316, 5, -18);
    tape(p, 298, 284, 0.25);
    sprig(p, blush, 84, 484, 5, 16);
    tape(p, 92, 456, -0.2);
    pressedFlower(p, 330, 420, 21);
  },
  river(p) {
    const [a, b, c, d] = p.theme.tones;
    riverBand(p, a, 128, 178, 34);
    riverBand(p, b, 158, 120, 36);
    riverBand(p, d, 188, 60, 38);
    compassRose(p, 74, 74, 26);
    hill(p, c, 10, 130, 324, 44);
    hill(p, c, 270, 390, 492, 50);
    measure(p, 198, 212, 294, 212);
    measure(p, 162, 548, 258, 548);
    measure(p, 60, 226, 60, 318);
  },
  sun(p) {
    const [a, b, c, d] = p.theme.tones;
    gear(p, d, 82, 74, 36, 14);
    gear(p, b, 128, 108, 17, 9);
    gear(p, a, 318, 238, 32, 12);
    gear(p, c, 92, 420, 40, 14);
    solarPanel(p, 82, 324);
    solarPanel(p, 318, 492);
    measure(p, 108, 34, 280, 34);
    measure(p, 360, 210, 360, 318);
  },
  city(p) {
    const [a, b, c, moon] = p.theme.tones;
    nightTone(p, 90, 70, 190);
    disc(p, moon, 84, 66, 24);
    for (const [x, w, h, tone] of [[40, 38, 64, c], [116, 32, 48, a], [288, 42, 84, c]]) building(p, tone, x, 156, w, h);
    for (const [x, w, h, tone] of [[34, 44, 78, a], [92, 30, 52, c], [286, 34, 60, b], [324, 40, 92, c]]) building(p, tone, x, 324, w, h);
    for (const [x, w, h, tone] of [[40, 36, 92, c], [84, 42, 60, b], [238, 34, 70, a], [280, 40, 96, c]]) building(p, tone, x, 492, w, h);
    gutter(p, 210, -8);
    gutter(p, 370, 9);
  },
  storm(p) {
    const [a, b, c, bright] = p.theme.tones;
    nightTone(p, 240, 60, 240);
    tornStrip(p, 226, 262, 41);
    tornStrip(p, 396, 428, 77);
    cloud(p, c, 90, 62, 1.7);
    cloud(p, b, 206, 50, 1.9);
    cloud(p, c, 320, 74, 1.5);
    bolt(p, 214, 54, 1);
    bolt(p, 70, 432, 0.8);
    inkRain(p, 40, 360, 66, 130);
    inkRain(p, 40, 360, 262, 370);
    inkRain(p, 40, 360, 430, 560);
    disc(p, a, 320, 440, 12);
    disc(p, bright, 60, 288, 4);
  },
};

export function paintScenery(ctx, theme, key) {
  PAINTERS[key]({ ctx, theme });
}

function notebookLines(ctx, theme) {
  ctx.strokeStyle = 'rgba(200,53,46,0.4)';
  ctx.lineWidth = 1.2;
  sketchLine(ctx, 31, 0, 31, LOGICAL_H, 3, 0.3);
  for (let y = 78; y < LOGICAL_H; y += 96) {
    ctx.fillStyle = theme.speck;
    ctx.beginPath();
    ctx.arc(17, y, 5, 0, TAU);
    ctx.fill();
  }
}

export function paintGrid(ctx, theme) {
  const step = theme.id === 2 ? 12 : 24;
  ctx.strokeStyle = theme.line;
  for (let i = 1; i * step < LOGICAL_H; i += 1) {
    ctx.lineWidth = i % 5 === 0 && theme.id === 2 ? 1.3 : 0.7;
    ctx.beginPath();
    ctx.moveTo(i * step, 0);
    ctx.lineTo(i * step, LOGICAL_H);
    ctx.moveTo(0, i * step);
    ctx.lineTo(LOGICAL_W, i * step);
    ctx.stroke();
  }
  if (theme.id === 1) notebookLines(ctx, theme);
}

export const LADDERS = Object.freeze([
  Object.freeze({ x: 348, y0: ROWS[0].y, y1: ROWS[1].y }),
  Object.freeze({ x: 42, y0: ROWS[1].y, y1: ROWS[2].y }),
]);
