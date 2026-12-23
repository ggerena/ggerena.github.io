// Era 2 renderer: 1985 8-bit pixel art in full color.
import { LANES, ROWS } from '../engine.mjs';
import { EVOLVE_AT, META_PASSES, HORIZON_Y, SCREEN_W as W, SCREEN_H as H, roadHalfAtY } from '../transition.mjs';
import { rowMetrics, laneX } from './lcd.mjs';

const CX = W / 2;
const HUD_H = 44;

const RIVAL_PALETTES = [
  { body: '#ff5a3c', dark: '#a82a18', light: '#ffb199' },
  { body: '#ffd23f', dark: '#a87a00', light: '#fff3b0' },
  { body: '#a56bff', dark: '#5927ad', light: '#e0ccff' },
];

function px(ctx, x, y, w, h, color) {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
}

function bandLoop(phase, count, cb) {
  const base = Math.floor(phase);
  const frac = phase - base;
  for (let i = -1; i <= count; i++) {
    const k = base + i;
    let t0 = (i - frac) / count;
    let t1 = (i + 1 - frac) / count;
    if (t1 <= 0 || t0 >= 1) continue;
    t0 = Math.max(0, t0);
    t1 = Math.min(1, t1);
    cb(t0, t1, k);
  }
}

function depthY(t) {
  return HORIZON_Y + Math.pow(Math.max(0, t), 1.5) * (H - HORIZON_Y);
}

function drawSky(ctx, state) {
  const bands = ['#1f63d6', '#2b7bea', '#3b93ff', '#55aaff', '#79c4ff'];
  const top = HORIZON_Y - 26;
  for (let i = 0; i < bands.length; i++) {
    px(ctx, 0, top + i * 6, W, 6, bands[i]);
  }
  px(ctx, 0, HORIZON_Y - 2, W, 4, '#9ad8ff');

  // Pixel sun
  const sx = 386, sy = 52;
  px(ctx, sx - 8, sy - 8, 16, 16, '#ffe14d');
  px(ctx, sx - 12, sy - 4, 24, 8, '#ffe14d');
  px(ctx, sx - 4, sy - 12, 8, 24, '#ffe14d');
  px(ctx, sx - 6, sy - 6, 8, 8, '#fff6b0');

  // Drifting pixel clouds
  const drift = state.distance * 0.16;
  for (let k = 0; k < 3; k++) {
    const cw = 34 + k * 8;
    const x = (((k * 150 + 400 - drift) % (W + 90)) + (W + 90)) % (W + 90) - 50;
    const y = 46 + (k % 2) * 8;
    px(ctx, x + 6, y, cw - 12, 6, '#ffffff');
    px(ctx, x, y + 5, cw, 6, '#f2fbff');
    px(ctx, x + 10, y - 3, cw * 0.45, 4, '#ffffff');
    px(ctx, x + 4, y + 11, cw - 8, 3, '#cfeaff');
  }
}

function drawMountains(ctx) {
  // Far snow-capped peaks
  const peaks = [
    [40, 44, 120, '#3a4fb5', '#6f8cff'],
    [190, 40, 150, '#3448a8', '#627eea'],
    [330, 46, 140, '#3a4fb5', '#6f8cff'],
  ];
  for (const [cx, topY, w, dark, light] of peaks) {
    const half = w / 2;
    const baseY = HORIZON_Y + 2;
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(cx - half, baseY);
    ctx.lineTo(cx, topY);
    ctx.lineTo(cx + half, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(cx, topY);
    ctx.lineTo(cx + half, baseY);
    ctx.lineTo(cx + half * 0.25, baseY);
    ctx.closePath();
    ctx.fill();
    const snow = 14;
    ctx.fillStyle = '#eaf4ff';
    ctx.beginPath();
    ctx.moveTo(cx, topY);
    ctx.lineTo(cx - snow, topY + snow * 1.4);
    ctx.lineTo(cx - snow * 0.35, topY + snow);
    ctx.lineTo(cx + snow * 0.3, topY + snow * 1.2);
    ctx.lineTo(cx + snow, topY + snow * 1.4);
    ctx.closePath();
    ctx.fill();
  }
  // Near green hills
  for (let x = -20; x < W + 20; x += 46) {
    px(ctx, x, HORIZON_Y - 8, 54, 10, '#2f9e44');
    px(ctx, x + 8, HORIZON_Y - 12, 38, 6, '#37b24d');
  }
}

function drawGrass(ctx, state) {
  px(ctx, 0, HORIZON_Y, W, H - HORIZON_Y, '#3fb44b');
  const phase = state.distance * 0.028;
  bandLoop(phase, 9, (t0, t1, k) => {
    const y0 = depthY(t0);
    const y1 = depthY(t1);
    if (k % 2 === 0) px(ctx, 0, y0, W, y1 - y0 + 1, '#369f42');
    if (k % 3 === 0) {
      // Tiny grass tufts on the side fields
      for (let side = -1; side <= 1; side += 2) {
        const gx = CX + side * (roadHalfAtY(y0) + 34 + (Math.abs(k) % 5) * 26 + t0 * 60);
        const gh = 2 + t0 * 6;
        px(ctx, gx, y0 - gh, 2 + t0 * 2, gh, '#8ce99a');
      }
    }
  });
}

function drawRoad(ctx, state) {
  const halfH = roadHalfAtY(H);
  // Asphalt body
  ctx.fillStyle = '#3a3f4a';
  ctx.beginPath();
  ctx.moveTo(CX - 48, HORIZON_Y);
  ctx.lineTo(CX + 48, HORIZON_Y);
  ctx.lineTo(CX + halfH, H);
  ctx.lineTo(CX - halfH, H);
  ctx.closePath();
  ctx.fill();

  // Asphalt scrolling bands
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(CX - 48, HORIZON_Y);
  ctx.lineTo(CX + 48, HORIZON_Y);
  ctx.lineTo(CX + halfH, H);
  ctx.lineTo(CX - halfH, H);
  ctx.closePath();
  ctx.clip();

  const roadPhase = state.distance * 0.06;
  bandLoop(roadPhase, 8, (t0, t1, k) => {
    const y0 = depthY(t0);
    const y1 = depthY(t1);
    px(ctx, 0, y0, W, y1 - y0 + 1, k % 2 === 0 ? '#3e4450' : '#363b46');
  });

  // White perspective lane dashes
  const dashPhase = state.distance * 0.075;
  bandLoop(dashPhase, 12, (t0, t1, k) => {
    if (k % 2 !== 0) return;
    const y0 = depthY(t0);
    const y1 = depthY(t1);
    const w0 = 1 + t0 * 4;
    const w1 = 1 + t1 * 4;
    for (const lane of [-1, 1]) {
      const x0 = CX + lane * 0.32 * roadHalfAtY(y0);
      const x1 = CX + lane * 0.32 * roadHalfAtY(y1);
      ctx.fillStyle = '#eef3fb';
      ctx.beginPath();
      ctx.moveTo(x0 - w0 / 2, y0);
      ctx.lineTo(x0 + w0 / 2, y0);
      ctx.lineTo(x1 + w1 / 2, y1);
      ctx.lineTo(x1 - w1 / 2, y1);
      ctx.closePath();
      ctx.fill();
    }
  });
  ctx.restore();

  // Animated red/white rumble strips on both edges
  const curbPhase = state.distance * 0.065;
  bandLoop(curbPhase, 10, (t0, t1, k) => {
    const y0 = depthY(t0);
    const y1 = depthY(t1);
    const h0 = roadHalfAtY(y0);
    const h1 = roadHalfAtY(y1);
    const ew0 = 3 + t0 * 8;
    const ew1 = 3 + t1 * 8;
    const color = ((k % 2) + 2) % 2 === 0 ? '#ff4d4d' : '#f7f7f7';
    for (const side of [-1, 1]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(CX + side * h0, y0);
      ctx.lineTo(CX + side * (h0 + ew0), y0);
      ctx.lineTo(CX + side * (h1 + ew1), y1);
      ctx.lineTo(CX + side * h1, y1);
      ctx.closePath();
      ctx.fill();
    }
  });
}

function drawTree(ctx, x, baseY, sc, flip = 1) {
  const s = Math.max(0.28, sc);
  // Trunk
  px(ctx, x - 3 * s, baseY - 16 * s, 6 * s, 17 * s, '#7a4a21');
  px(ctx, x - 0.5 * s, baseY - 16 * s, 2.5 * s, 17 * s, '#9c6330');
  // Pixel canopy blocks
  px(ctx, x - 17 * s, baseY - 30 * s, 34 * s, 15 * s, '#1e8f3a');
  px(ctx, x - 11 * s, baseY - 40 * s, 22 * s, 11 * s, '#2eb350');
  px(ctx, x - 6 * s, baseY - 46 * s, 12 * s, 7 * s, '#57d96a');
  px(ctx, x - 14 * s * flip, baseY - 27 * s, 7 * s, 4 * s, '#57d96a');
  px(ctx, x + 3 * s * flip, baseY - 22 * s, 9 * s, 4 * s, '#176b2e');
  px(ctx, x - 15 * s, baseY - 15 * s, 30 * s, 3 * s, '#176b2e');
}

function drawTrees(ctx, state) {
  const scroll = state.distance * 0.022;
  for (let k = 0; k < 6; k++) {
    const t = (scroll + k / 6) % 1;
    const y = HORIZON_Y + Math.pow(t, 1.55) * (H - HORIZON_Y + 12);
    const side = k % 2 === 0 ? -1 : 1;
    const sc = 0.36 + t * 1.55;
    const x = CX + side * (roadHalfAtY(Math.min(H, y)) + 20 * sc + 16);
    drawTree(ctx, x, y, sc, -side);
  }
}

function drawPixelRival(ctx, x, y, sc, pal) {
  const w = 38 * sc, h = 24 * sc;
  px(ctx, x - w * 0.58, y + h * 0.24, w * 1.16, h * 0.26, 'rgba(8,14,24,0.28)');
  // Tires
  px(ctx, x - w * 0.56, y + h * 0.08, w * 0.2, h * 0.4, '#15171c');
  px(ctx, x + w * 0.36, y + h * 0.08, w * 0.2, h * 0.4, '#15171c');
  // Body
  px(ctx, x - w * 0.5, y - h * 0.02, w, h * 0.34, pal.body);
  px(ctx, x - w * 0.5, y + h * 0.22, w, h * 0.1, pal.dark);
  px(ctx, x - w * 0.44, y + h * 0.02, w * 0.88, h * 0.07, pal.light);
  // Cabin
  ctx.fillStyle = pal.dark;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.34, y - h * 0.02);
  ctx.lineTo(x - w * 0.22, y - h * 0.48);
  ctx.lineTo(x + w * 0.22, y - h * 0.48);
  ctx.lineTo(x + w * 0.34, y - h * 0.02);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pal.body;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.28, y - h * 0.04);
  ctx.lineTo(x - w * 0.18, y - h * 0.4);
  ctx.lineTo(x + w * 0.18, y - h * 0.4);
  ctx.lineTo(x + w * 0.28, y - h * 0.04);
  ctx.closePath();
  ctx.fill();
  // Windshield
  px(ctx, x - w * 0.2, y - h * 0.38, w * 0.4, h * 0.22, '#12233d');
  px(ctx, x - w * 0.16, y - h * 0.35, w * 0.32, h * 0.07, '#bfe9ff');
  // Headlights + grille
  px(ctx, x - w * 0.42, y + h * 0.12, w * 0.14, h * 0.09, '#fff59d');
  px(ctx, x + w * 0.28, y + h * 0.12, w * 0.14, h * 0.09, '#fff59d');
  px(ctx, x - w * 0.12, y + h * 0.13, w * 0.24, h * 0.08, '#20242e');
  px(ctx, x - w * 0.5, y + h * 0.3, w, h * 0.05, pal.light);
}

function drawPixelCoin(ctx, x, y, sc, clock) {
  const spin = Math.abs(Math.cos(clock * 7 + x * 0.02));
  const w = Math.max(2, 13 * sc * (0.25 + 0.75 * spin));
  const h = 16 * sc;
  px(ctx, x - w / 2 - 2, y - h / 2 - 2, w + 4, h + 4, '#8a5a00');
  px(ctx, x - w / 2, y - h / 2, w, h, '#ffd23f');
  if (w > 4) {
    px(ctx, x - w / 2 + 1, y - h / 2 + 2, Math.max(1, w * 0.28), h - 4, '#fff6b0');
    px(ctx, x + w / 2 - Math.max(1, w * 0.24), y - h / 2 + 2, Math.max(1, w * 0.2), h - 4, '#e0a500');
    px(ctx, x - 1, y - h * 0.26, 2, h * 0.52, '#8a5a00');
  }
  if (spin > 0.86) {
    px(ctx, x + w * 0.7, y - h * 0.7, 2, 6, '#fffbe0');
    px(ctx, x + w * 0.7 - 2, y - h * 0.7 + 2, 6, 2, '#fffbe0');
  }
}

function drawPixelPlayer(ctx, x, y, sc) {
  const w = 52 * sc, h = 32 * sc;
  px(ctx, x - w * 0.58, y + h * 0.22, w * 1.16, h * 0.3, 'rgba(8,14,24,0.3)');
  // Front tires peeking out
  px(ctx, x - w * 0.44, y - h * 0.38, w * 0.13, h * 0.22, '#15171c');
  px(ctx, x + w * 0.31, y - h * 0.38, w * 0.13, h * 0.22, '#15171c');
  // Rear wing
  px(ctx, x - w * 0.5, y + h * 0.2, w, h * 0.11, '#f4f7fb');
  px(ctx, x - w * 0.5, y + h * 0.2, w * 0.14, h * 0.14, '#e63946');
  px(ctx, x + w * 0.36, y + h * 0.2, w * 0.14, h * 0.14, '#e63946');
  px(ctx, x - w * 0.3, y + h * 0.12, w * 0.08, h * 0.12, '#1d3557');
  px(ctx, x + w * 0.22, y + h * 0.12, w * 0.08, h * 0.12, '#1d3557');
  // Wide rear tires
  px(ctx, x - w * 0.56, y + h * 0.02, w * 0.2, h * 0.44, '#111318');
  px(ctx, x + w * 0.36, y + h * 0.02, w * 0.2, h * 0.44, '#111318');
  px(ctx, x - w * 0.52, y + h * 0.12, w * 0.1, h * 0.12, '#c9ced6');
  px(ctx, x + w * 0.42, y + h * 0.12, w * 0.1, h * 0.12, '#c9ced6');
  // Chassis wedge
  ctx.fillStyle = '#e63946';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.38, y + h * 0.28);
  ctx.lineTo(x - w * 0.24, y - h * 0.44);
  ctx.lineTo(x + w * 0.24, y - h * 0.44);
  ctx.lineTo(x + w * 0.38, y + h * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b32330';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.12, y + h * 0.28);
  ctx.lineTo(x + w * 0.08, y - h * 0.44);
  ctx.lineTo(x + w * 0.24, y - h * 0.44);
  ctx.lineTo(x + w * 0.38, y + h * 0.28);
  ctx.closePath();
  ctx.fill();
  // White racing stripe
  px(ctx, x - w * 0.08, y - h * 0.44, w * 0.16, h * 0.7, '#f4f7fb');
  px(ctx, x - w * 0.05, y - h * 0.4, w * 0.05, h * 0.62, '#ffd8dc');
  // Cockpit
  px(ctx, x - w * 0.16, y - h * 0.34, w * 0.32, h * 0.22, '#1d3557');
  px(ctx, x - w * 0.11, y - h * 0.31, w * 0.22, h * 0.08, '#8ecae6');
  // Taillights + rear bumper
  px(ctx, x - w * 0.34, y + h * 0.16, w * 0.14, h * 0.07, '#fff59d');
  px(ctx, x + w * 0.2, y + h * 0.16, w * 0.14, h * 0.07, '#fff59d');
  px(ctx, x - w * 0.36, y + h * 0.27, w * 0.72, h * 0.08, '#2b2f3a');
  // Nose tip
  px(ctx, x - w * 0.12, y - h * 0.54, w * 0.24, h * 0.11, '#f4f7fb');
  px(ctx, x - w * 0.03, y - h * 0.52, w * 0.06, h * 0.09, '#e63946');
}

function drawExplosion(ctx, x, y, sc, blink) {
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

function drawHud(ctx, state, T) {
  px(ctx, 0, 0, W, HUD_H, '#101a3a');
  px(ctx, 0, HUD_H, W, 3, '#ffd23f');
  px(ctx, 0, HUD_H + 3, W, 1, '#0a1230');

  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  // Score
  ctx.font = '700 11px ui-monospace, monospace';
  ctx.fillStyle = '#8fbcff';
  ctx.fillText(T.score || 'SCR', 10, 4);
  ctx.font = '900 20px ui-monospace, monospace';
  ctx.fillStyle = '#ffe14d';
  ctx.fillText(String(Math.min(9999, Math.max(0, state.score))).padStart(4, '0'), 10, 15);
  // Best
  ctx.font = '700 11px ui-monospace, monospace';
  ctx.fillStyle = '#8fbcff';
  ctx.fillText(T.hi || 'HI', 104, 4);
  ctx.font = '900 14px ui-monospace, monospace';
  ctx.fillStyle = '#9fe0ff';
  ctx.fillText(String(Math.min(9999, Math.max(0, state.best))).padStart(4, '0'), 104, 18);
  // Lives (pixel hearts)
  ctx.font = '700 11px ui-monospace, monospace';
  ctx.fillStyle = '#8fbcff';
  ctx.fillText(T.lives || 'LIVES', 162, 4);
  for (let i = 0; i < 3; i++) {
    const alive = state.phase === 'attract' ? true : i < state.lives;
    const hx = 162 + i * 17;
    const c = alive ? '#ff5a6e' : '#2a3a66';
    px(ctx, hx, 21, 4, 4, c);
    px(ctx, hx + 8, 21, 4, 4, c);
    px(ctx, hx, 25, 12, 4, c);
    px(ctx, hx + 2, 29, 8, 2, c);
    px(ctx, hx + 4, 31, 4, 2, c);
    if (alive) px(ctx, hx + 2, 21, 3, 3, '#ffb3bd');
  }
  // Coins
  ctx.font = '700 11px ui-monospace, monospace';
  ctx.fillStyle = '#8fbcff';
  ctx.fillText(T.coins || 'COINS', 222, 4);
  px(ctx, 222, 18, 12, 12, '#8a5a00');
  px(ctx, 223, 19, 10, 10, '#ffd23f');
  px(ctx, 225, 21, 3, 6, '#fff6b0');
  ctx.font = '900 13px ui-monospace, monospace';
  ctx.fillStyle = '#ffe14d';
  ctx.fillText('x' + String(state.pickups), 240, 18);
  // Era progress
  ctx.font = '700 11px ui-monospace, monospace';
  ctx.fillStyle = '#8fbcff';
  ctx.fillText(`${T.era8 || '8 BIT'} · ${Math.min(state.passed, META_PASSES)}/${META_PASSES}`, 286, 4, 146);
  const barX = 286, barY = 20, barW = 142, barH = 10;
  px(ctx, barX, barY, barW, barH, '#22315e');
  px(ctx, barX, barY, barW, 1, '#5b78c9');
  px(ctx, barX, barY + barH - 1, barW, 1, '#0a1230');
  const ratio = Math.max(0, Math.min(1, state.passed / META_PASSES));
  if (ratio > 0) px(ctx, barX + 2, barY + 2, Math.max(2, (barW - 4) * ratio), barH - 4, '#ffd23f');
  px(ctx, barX + 2, barY + 2, Math.max(2, (barW - 4) * ratio), 2, '#fff6b0');
}

export function drawEightBitIcon(ctx, x, y, size = 72) {
  ctx.save();
  const s = size;
  px(ctx, x, y, s, s * 0.42, '#3b93ff');
  px(ctx, x, y + s * 0.34, s, s * 0.14, '#9ad8ff');
  px(ctx, x + s * 0.42, y + s * 0.42, s * 0.2, s * 0.58, '#3a3f4a');
  px(ctx, x + s * 0.48, y + s * 0.5, s * 0.05, s * 0.16, '#f4f7fb');
  px(ctx, x, y + s * 0.5, s * 0.42, s * 0.5, '#3fb44b');
  px(ctx, x + s * 0.62, y + s * 0.5, s * 0.38, s * 0.5, '#3fb44b');
  ctx.save();
  ctx.translate(x + s * 0.52, y + s * 0.68);
  ctx.scale(s / 74, s / 74);
  drawPixelPlayer(ctx, 0, 0, 1);
  ctx.restore();
  ctx.strokeStyle = '#101a3a';
  ctx.lineWidth = Math.max(2, s * 0.04);
  ctx.strokeRect(x + 1, y + 1, s - 2, s - 2);
  ctx.restore();
}

export function drawEightBit(ctx, state, opts = {}) {
  const T = opts.T || {};
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Sky covers the upper viewport; HUD overlays the top strip.
  ctx.fillStyle = '#1f63d6';
  ctx.fillRect(0, 0, W, H);
  drawSky(ctx, state);
  drawMountains(ctx);
  drawGrass(ctx, state);
  drawRoad(ctx, state);
  drawTrees(ctx, state);

  // Coins and rivals
  for (let r = 0; r < ROWS; r++) {
    const { y, scale } = rowMetrics(r);
    for (let l = 0; l < LANES; l++) {
      const cell = state.grid[r][l];
      if (!cell) continue;
      const cx = laneX(r, l);
      if (cell.kind === 'coin') {
        drawPixelCoin(ctx, cx, y - 6 * scale, scale * 0.95, state.clock);
      } else if (cell.kind === 'car') {
        if (r === ROWS - 1 && l === state.playerLane && state.phase === 'crash') continue;
        drawPixelRival(ctx, cx, y, scale * 0.92, RIVAL_PALETTES[(cell.color || 0) % RIVAL_PALETTES.length]);
      }
    }
  }

  // Player car (smooth lane interpolation); skipped when a transition composite draws it whole
  const p = rowMetrics(ROWS - 1);
  const lane = Math.max(0, Math.min(LANES - 1, state.lanePosition));
  const playerX = CX + (lane - 1) * (p.roadHalf * 0.64);
  if (!opts.hidePlayer) {
    if (state.phase === 'crash') {
      const crashLane = state.crashLane ?? state.playerLane;
      const crashX = CX + (crashLane - 1) * (p.roadHalf * 0.64);
      drawExplosion(ctx, crashX, p.y - 6, p.scale, state.blinkPhase);
    } else if (state.phase !== 'over' || state.won) {
      drawPixelPlayer(ctx, playerX, p.y + 4, p.scale);
    }
  }

  // Idle cue arrows in 8-bit colors
  if (state.phase === 'play' && !state.paused && !state.movedOnce && state.cueT < 3.5 && state.blinkPhase === 0 && state.transitionPhase === 'done') {
    ctx.font = '900 18px ui-monospace, monospace';
    ctx.fillStyle = '#ffe14d';
    ctx.strokeStyle = '#101a3a';
    ctx.lineWidth = 3;
    ctx.strokeText('◄', playerX - 58, p.y - 4);
    ctx.fillText('◄', playerX - 58, p.y - 4);
    ctx.strokeText('►', playerX + 40, p.y - 4);
    ctx.fillText('►', playerX + 40, p.y - 4);
  }

  drawHud(ctx, state, T);
  ctx.restore();
}

export { EVOLVE_AT, HUD_H };
