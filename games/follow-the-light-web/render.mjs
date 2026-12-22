import { isWall, isPillar, isGate, hashTile } from './maze.mjs';
import { tileGlow, sourceFlash } from './pulse.mjs';
import { makeSprites, PALETTE } from './sprites.mjs';
import { TILT, ZS, WALL_H, px, py, clamp01 } from './view.mjs';
import { drawGhost, drawSoul, drawCorpse, drawHand, drawLightOrb, drawCrackStar, drawFloorShadow, drawSpecter } from './actors.mjs';
import { drawLamp, drawPedestal, drawCuco, drawGates, propHoles, propGlows } from './props.mjs';

const WALL_LAYERS = PALETTE.wall.length;
const PILLAR_H = 0.7;
const LIGHT_SCALE = 0.5;
const INSET = 0.4;
const BEAM_TILES = 3.2;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const light = document.createElement('canvas');
  const r = { canvas, ctx, light, lctx: light.getContext('2d'), sprites: makeSprites(), v: { w: 1, h: 1, dpr: 1, base: 48, tp: 48, camX: 0, camY: 0 } };
  return { resize: () => resize(r), draw: (g, drag) => draw(r, g, drag) };
}

function resize(r) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cw = r.canvas.clientWidth || window.innerWidth;
  const ch = r.canvas.clientHeight || window.innerHeight;
  r.canvas.width = Math.round(cw * dpr);
  r.canvas.height = Math.round(ch * dpr);
  r.light.width = Math.ceil(r.canvas.width * LIGHT_SCALE);
  r.light.height = Math.ceil(r.canvas.height * LIGHT_SCALE);
  Object.assign(r.v, { dpr, w: r.canvas.width, h: r.canvas.height, base: Math.min(104, Math.max(44, Math.min(cw, ch) / 7.2)) * dpr });
}

function draw(r, g, drag) {
  const { ctx, v } = r;
  setupView(v, g);
  const vis = visibleRange(v, g.maze);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#04050a';
  ctx.fillRect(0, 0, v.w, v.h);
  drawFloor(r, g, vis);
  drawFloorDetails(r, g);
  drawRows(r, g, vis);
  drawSilhouette(r, g);
  drawLighting(r, g, vis);
  drawGlows(r, g, vis);
  drawIntroRing(r, g);
  drawEscapeArrow(r, g);
  drawDrag(r, g, drag);
  drawOverlay(r, g);
}

function setupView(v, g) {
  const s = g.shake * 0.12 + g.ghost.shake * 0.02;
  v.tp = v.base * g.zoom;
  v.camX = g.cam.x + (Math.random() - 0.5) * s;
  v.camY = g.cam.y + (Math.random() - 0.5) * s;
}

function visibleRange(v, maze) {
  const halfW = v.w / 2 / v.tp;
  const halfH = v.h / 2 / (v.tp * TILT);
  const below = ((WALL_H + PILLAR_H) * ZS) / TILT;
  return {
    x0: Math.max(-6, Math.floor(v.camX - halfW) - 1),
    x1: Math.min(maze.w + 5, Math.ceil(v.camX + halfW) + 1),
    y0: Math.max(-6, Math.floor(v.camY - halfH) - 1),
    y1: Math.min(maze.h + 5, Math.ceil(v.camY + halfH + below) + 1),
  };
}

function forVisibleFloor(g, vis, fn) {
  for (let y = vis.y0; y <= vis.y1; y++) {
    for (let x = vis.x0; x <= vis.x1; x++) {
      if (!isWall(g.maze, x, y)) fn(x, y, y * g.maze.w + x);
    }
  }
}

function tileRect(v, x, y, z = 0, depth = 1) {
  const X = Math.floor(px(v, x));
  const Y = Math.floor(py(v, y, z));
  return { X, Y, W: Math.ceil(px(v, x + 1)) - X, H: Math.ceil(py(v, y + depth, z)) - Y };
}

function drawFloor(r, g, vis) {
  const { ctx, v } = r;
  forVisibleFloor(g, vis, (x, y, i) => {
    const h = hashTile(x, y);
    const set = g.maze.dark[i] ? PALETTE.darkFloor : PALETTE.floor;
    const { X, Y, W, H } = tileRect(v, x, y);
    ctx.fillStyle = set[Math.floor(h * set.length)];
    ctx.fillRect(X, Y, W, H);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(X, Y, W, isWall(g.maze, x, y - 1) ? H * 0.22 : Math.max(1, v.dpr));
    if (h < 0.7) return;
    ctx.fillStyle = PALETTE.stone;
    ctx.fillRect(X + W * hashTile(y, x), Y + H * hashTile(x + 7, y), W * 0.14, H * 0.13);
  });
}

function drawFloorDetails(r, g) {
  const { ctx, v } = r;
  drawGates(ctx, v, g);
  g.cracks.forEach(c => drawCrackStar(ctx, v, c.x, c.y, c.seed, c.life));
  g.souls.forEach(s => drawFloorShadow(ctx, v, s.x, s.y, 0.35, s.alpha * 0.5));
  if (g.ghost.alpha > 0) drawFloorShadow(ctx, v, g.ghost.x, g.ghost.y, g.ghost.z, g.ghost.alpha);
}

function drawRows(r, g, vis) {
  const buckets = bucketActors(r, g, vis);
  for (let y = vis.y0; y <= vis.y1; y++) {
    drawWallRow(r, g, y, vis);
    const list = buckets[y - vis.y0];
    if (!list) continue;
    list.sort((a, b) => a.y - b.y).forEach(a => a.fn());
  }
}

function bucketActors(r, g, vis) {
  const { ctx, v } = r;
  const rows = [];
  const add = (y, fn) => {
    const row = Math.floor(y) - vis.y0;
    if (row >= 0 && row <= vis.y1 - vis.y0) (rows[row] ||= []).push({ y, fn });
  };
  if (g.level.intro) add(g.corpse.y, () => drawCorpse(ctx, v, g));
  add(g.maze.light.y + 0.5, () => drawLightOrb(ctx, v, g));
  g.lamps.list.forEach(l => add(l.y, () => drawLamp(ctx, v, g, l)));
  g.puzzle.lights.forEach(l => add(l.y, () => drawPedestal(ctx, v, g, l)));
  if (g.cuco) add(g.cuco.y, () => drawCuco(ctx, v, g, g.cuco));
  g.souls.forEach(s => add(s.y, () => drawSoul(ctx, v, g, s)));
  g.hands.forEach(h => add(h.y + (g.ghost.grab === h ? 0.02 : 0), () => drawHand(ctx, v, g, h)));
  if (g.ghost.alpha > 0) add(g.ghost.y + 0.01, () => drawGhost(ctx, v, g));
  return rows;
}

function occlusion(g, x, y) {
  if (g.ghost.alpha <= 0) return 0;
  const dy = y + 0.5 - g.ghost.y;
  if (dy <= 0.2 || dy > 2.4) return 0;
  const dx = Math.abs(x + 0.5 - g.ghost.x);
  return clamp01(1.4 - dx) * clamp01((2.4 - dy) / 1.2);
}

function drawWallRow(r, g, y, vis) {
  for (let x = vis.x0; x <= vis.x1; x++) {
    if (!isWall(g.maze, x, y) || isGate(g.maze, x, y)) continue;
    const fade = occlusion(g, x, y);
    const southOpen = !isWall(g.maze, x, y + 1);
    const north = isWall(g.maze, x, y - 1) ? 0 : INSET;
    r.ctx.globalAlpha = 1 - 0.6 * fade;
    drawWallBlock(r, { x, y: y + north, depth: 1 - north }, southOpen || fade > 0, southOpen);
    if (isPillar(g.maze, x, y)) drawPillar(r, x, y + north / 2);
  }
  r.ctx.globalAlpha = 1;
}

function drawWallBlock(r, b, sides, rim) {
  const { ctx, v } = r;
  const h = hashTile(b.x, Math.floor(b.y));
  if (sides) drawWallLayers(r, b);
  const top = tileRect(v, b.x, b.y, WALL_H, b.depth);
  ctx.fillStyle = h > 0.82 ? PALETTE.wallTopAlt : PALETTE.wallTop;
  ctx.fillRect(top.X, top.Y, top.W, top.H + 1);
  if (h > 0.6) {
    ctx.fillStyle = 'rgba(10,12,20,0.35)';
    ctx.fillRect(top.X + top.W * 0.2, top.Y + top.H * h * 0.8, top.W * 0.5, Math.max(1, v.dpr));
  }
  if (!rim) return;
  ctx.fillStyle = PALETTE.wallRim;
  const rimH = Math.max(1, Math.round(v.dpr * 1.5));
  ctx.fillRect(top.X, top.Y + top.H - rimH, top.W, rimH);
}

function drawWallLayers(r, b) {
  const { ctx, v } = r;
  const ty = Math.floor(b.y);
  const layerPx = (WALL_H / WALL_LAYERS) * v.tp * ZS;
  for (let i = 0; i < WALL_LAYERS; i++) {
    const rect = tileRect(v, b.x, b.y, (WALL_H * i) / WALL_LAYERS, b.depth);
    ctx.fillStyle = PALETTE.wall[i];
    ctx.fillRect(rect.X, rect.Y, rect.W, rect.H + 1);
    if (hashTile(b.x * 7 + i, ty * 3 + 1) < 0.78) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(rect.X + rect.W * hashTile(i, b.x + ty) * 0.7, rect.Y + rect.H - layerPx, rect.W * 0.24, layerPx);
  }
}

function drawPillar(r, x, y) {
  const { ctx, v } = r;
  const n = PALETTE.pillar.length;
  for (let i = 0; i < n; i++) {
    const half = i === 0 || i >= n - 2 ? 0.36 : 0.26;
    const z = WALL_H + (PILLAR_H * i) / n;
    const X = px(v, x + 0.5 - half);
    ctx.fillStyle = PALETTE.pillar[i];
    ctx.fillRect(Math.floor(X), Math.floor(py(v, y + 0.5 - half, z)), Math.ceil(half * 2 * v.tp), Math.ceil(half * 2 * v.tp * TILT));
  }
}

function drawSilhouette(r, g) {
  const gh = g.ghost;
  if (gh.alpha <= 0) return;
  drawSpecter(r.ctx, r.v, { x: gh.x, y: gh.y, z: gh.z, alpha: gh.alpha * 0.22, t: g.t, scale: 1, ramp: PALETTE.ghost, face: gh.face, lean: 0 });
}

function glowAt(g, i) {
  return tileGlow(g.pulseT, g.maze.dist[i], g.guide.has(i));
}

function darkness(g) {
  const sink = g.ghost.sink || 0;
  const base = g.state === 'title' ? 0.95 : 0.92;
  return Math.min(0.985, base + sink * 0.05 + Math.min(1, g.shadow) * 0.03);
}

function hole(r, x, y, radius, alpha) {
  if (alpha <= 0.01) return;
  const { lctx, v, sprites } = r;
  const rx = radius * v.tp * LIGHT_SCALE;
  const ry = rx * TILT * 1.15;
  lctx.globalAlpha = Math.min(1, alpha);
  lctx.drawImage(sprites.soft, px(v, x) * LIGHT_SCALE - rx, py(v, y, 0.25) * LIGHT_SCALE - ry, rx * 2, ry * 2);
}

function drawLighting(r, g, vis) {
  const { lctx, light, v } = r;
  const L = g.maze.light;
  lctx.globalCompositeOperation = 'source-over';
  lctx.globalAlpha = 1;
  lctx.clearRect(0, 0, light.width, light.height);
  lctx.fillStyle = `rgba(3,4,10,${darkness(g)})`;
  lctx.fillRect(0, 0, light.width, light.height);
  lctx.globalCompositeOperation = 'destination-out';
  hole(r, g.ghost.x, g.ghost.y, 2.9 - g.ghost.sink * 1.4, 0.94 * g.ghost.alpha);
  if (g.level.intro) hole(r, g.corpse.x, g.corpse.y, 1.6, g.state === 'intro' || g.state === 'title' ? 0.8 : 0.45);
  propHoles(g, (x, y, radius, alpha) => hole(r, x, y, radius, alpha));
  g.souls.forEach(s => hole(r, s.x, s.y, 0.9, 0.35 * s.alpha));
  hole(r, L.x + 0.5, L.y + 0.5, 4.2 + sourceFlash(g.pulseT) * 0.7, 1);
  forVisibleFloor(g, vis, (x, y, i) => hole(r, x + 0.5, y + 0.5, 1.2, glowAt(g, i) * 0.75));
  lctx.globalCompositeOperation = 'source-over';
  lctx.globalAlpha = 1;
  r.ctx.drawImage(light, 0, 0, v.w, v.h);
}

function addSprite(r, sprite, x, y, z, radius, alpha) {
  if (alpha <= 0.01) return;
  const { ctx, v } = r;
  const rx = radius * v.tp;
  const ry = rx * TILT * 1.1;
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.drawImage(sprite, px(v, x) - rx, py(v, y, z) - ry, rx * 2, ry * 2);
}

function drawGlows(r, g, vis) {
  const { ctx, sprites } = r;
  ctx.globalCompositeOperation = 'lighter';
  forVisibleFloor(g, vis, (x, y, i) => addSprite(r, sprites.gold, x + 0.5, y + 0.5, 0.05, 0.95, glowAt(g, i) * 0.95));
  drawLightGlow(r, g);
  drawMotes(r, g);
  propGlows(g, (sprite, x, y, z, radius, alpha) => addSprite(r, sprite, x, y, z, radius, alpha), sprites);
  if (g.ghost.alpha > 0) addSprite(r, sprites.cold, g.ghost.x, g.ghost.y, g.ghost.z + 0.4, 1.1, 0.14 * g.ghost.alpha);
  g.souls.forEach(s => addSprite(r, sprites.cold, s.x, s.y, 0.6, 0.6, (s.own ? 0.12 : 0.06) * s.alpha));
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

function drawLightGlow(r, g) {
  const { ctx, v, sprites } = r;
  const L = g.maze.light;
  const x = L.x + 0.5;
  const y = L.y + 0.5;
  const flash = sourceFlash(g.pulseT);
  addSprite(r, sprites.gold, x, y, 0.2, 3 + flash * 0.6, 0.6 + flash * 0.35);
  addSprite(r, sprites.core, x, y, 0.8, 0.95 + flash * 0.2, 0.95);
  const base = py(v, y, 0.1);
  const half = 0.42 * v.tp;
  const tall = BEAM_TILES * v.tp;
  ctx.globalAlpha = 0.2 + flash * 0.16;
  ctx.drawImage(sprites.beam, px(v, x) - half, base - tall, half * 2, tall);
}

function drawMotes(r, g) {
  const { ctx, v } = r;
  const size = Math.max(2, Math.round(v.dpr * 2));
  ctx.fillStyle = '#ffd77a';
  for (const m of g.motes) {
    ctx.globalAlpha = clamp01(m.life) * 0.85;
    ctx.fillRect(Math.round(px(v, m.x)), Math.round(py(v, m.y, m.z)), size, size);
  }
}

function drawIntroRing(r, g) {
  if (g.state !== 'intro' || g.introT < 0.6 || g.detach >= 1) return;
  const { ctx, v } = r;
  const c = g.corpse;
  const pulse = (Math.sin(g.t * 3.2) + 1) / 2;
  const R = (0.5 + pulse * 0.08) * v.tp;
  const cx = px(v, c.x);
  const cy = py(v, c.y, 0.05);
  ctx.globalAlpha = clamp01((g.introT - 0.6) * 2) * (0.35 + pulse * 0.4);
  ctx.strokeStyle = '#c8dcff';
  ctx.lineWidth = 2 * v.dpr;
  ctx.beginPath();
  ctx.ellipse(cx, cy, R, R * TILT, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (g.detach > 0) progressArc(ctx, v, cx, cy, R, g.detach);
  ctx.globalAlpha = 1;
}

function progressArc(ctx, v, cx, cy, R, k) {
  ctx.globalAlpha = 0.95;
  ctx.strokeStyle = '#ffe2a0';
  ctx.lineWidth = 3.5 * v.dpr;
  ctx.beginPath();
  ctx.ellipse(cx, cy, R, R * TILT, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k);
  ctx.stroke();
}

function drawEscapeArrow(r, g) {
  const dir = g.escapeDir;
  if (!dir || !g.ghost.grab) return;
  const { ctx, v } = r;
  const gh = g.ghost;
  const sx = dir.x;
  const sy = dir.y * TILT;
  const len = Math.hypot(sx, sy) || 1;
  const ux = sx / len;
  const uy = sy / len;
  const bounce = (Math.sin(g.t * 9) + 1) * 0.08;
  const cx = px(v, gh.x + dir.x * (0.7 + bounce));
  const cy = py(v, gh.y + dir.y * (0.7 + bounce), 0.5);
  const s = 0.2 * v.tp;
  ctx.globalAlpha = 0.6 + Math.sin(g.t * 9) * 0.3;
  ctx.strokeStyle = '#ffd36b';
  ctx.lineWidth = 4 * v.dpr;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - ux * s - uy * s, cy - uy * s + ux * s);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx - ux * s + uy * s, cy - uy * s - ux * s);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawDrag(r, g, drag) {
  if (!drag.active || (g.state !== 'play' && g.state !== 'respawn')) return;
  const { ctx, v } = r;
  const ax = drag.ax * v.dpr;
  const ay = drag.ay * v.dpr;
  const dx = (drag.px - drag.ax) * v.dpr;
  const dy = (drag.py - drag.ay) * v.dpr;
  const d = Math.hypot(dx, dy);
  const lim = 42 * v.dpr;
  const k = d > lim ? lim / d : 1;
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = '#dbe6ff';
  ctx.lineWidth = 2 * v.dpr;
  ctx.beginPath();
  ctx.arc(ax, ay, lim, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = '#dbe6ff';
  ctx.beginPath();
  ctx.arc(ax + dx * k, ay + dy * k, 11 * v.dpr, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawOverlay(r, g) {
  if (g.overlay.a <= 0.002) return;
  const { ctx, v } = r;
  ctx.globalAlpha = 1;
  ctx.fillStyle = `rgba(${g.overlay.rgb},${Math.min(1, g.overlay.a)})`;
  ctx.fillRect(0, 0, v.w, v.h);
}
