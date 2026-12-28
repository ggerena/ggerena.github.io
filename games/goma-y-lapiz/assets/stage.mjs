import { castShadow, clearShadow, foldMarks, halftone, makeCanvas, paperFibers, risoGrain, tearTo } from './paper.mjs';
import { BRIDGE_W, LOGICAL_H, LOGICAL_W, ROCK_W, ROWS } from './rules.mjs';
import { LADDERS, paintGrid, paintScenery, sketchLine } from './scenery.mjs';

const LEDGE_H = 34;
const LEDGE_SPAN = [[-8, 362], [28, 398], [-8, 398]];
const OVERSCAN = 10;
const cache = new Map();

function layer(paint) {
  const { canvas, ctx } = makeCanvas(LOGICAL_W, LOGICAL_H);
  paint(ctx);
  return canvas;
}

function paintBack(ctx, theme) {
  ctx.fillStyle = theme.back;
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
  paintGrid(ctx, theme);
  foldMarks(ctx, theme);
  paperFibers(ctx, theme, 20261228);
  risoGrain(ctx, theme, 811, 6400);
}

function decorateLedge(ctx, theme, box) {
  if (theme.id === 3) {
    halftone(ctx, box, theme.glow, (x, y) => 1.7 * ((y - box.y) / box.h), 6);
    return;
  }
  ctx.strokeStyle = theme.rim;
  ctx.globalAlpha = theme.id === 2 ? 0.3 : 0.13;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  for (let x = box.x - box.h; x < box.x + box.w; x += 9) {
    ctx.moveTo(x, box.y + box.h);
    ctx.lineTo(x + box.h, box.y);
  }
  ctx.stroke();
}

function ledgePath(ctx, x0, x1, y, seed) {
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1, y);
  ctx.lineTo(x1, y + LEDGE_H);
  tearTo(ctx, x1, y + LEDGE_H, x0, y + LEDGE_H, seed, 2.6);
  ctx.closePath();
}

function paintLedge(ctx, theme, x0, x1, y) {
  const seed = Math.round(y * 3 + x0 + 400);
  ctx.save();
  castShadow(ctx, 2, 5, 5);
  ctx.fillStyle = theme.rim;
  ledgePath(ctx, x0, x1, y, seed);
  ctx.fill();
  clearShadow(ctx);
  ledgePath(ctx, x0, x1, y, seed);
  ctx.clip();
  ctx.fillStyle = theme.ground;
  ctx.fillRect(x0, y, x1 - x0, LEDGE_H - 5);
  decorateLedge(ctx, theme, { x: x0, y: y + 5, w: x1 - x0, h: LEDGE_H - 10 });
  ctx.restore();
  ctx.save();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = theme.id === 1 ? theme.groundEdge : theme.rim;
  sketchLine(ctx, x0, y + 1, x1, y + 1, seed, 0.35);
  ctx.restore();
}

function paintPit(ctx, theme, pit) {
  const left = pit.x - pit.w / 2;
  ctx.save();
  ctx.fillStyle = theme.pit;
  ctx.fillRect(left, pit.y, pit.w, LEDGE_H);
  if (pit.water) {
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = i % 2 ? theme.groundEdge : theme.ground;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.moveTo(left, pit.y + LEDGE_H + 4);
      for (let x = 0; x <= pit.w; x += 4) ctx.lineTo(left + x, pit.y + 17 + i * 6 + Math.sin(x * 0.26 + i * 2) * 2.2);
      ctx.lineTo(left + pit.w, pit.y + LEDGE_H + 4);
      ctx.fill();
    }
  }
  ctx.restore();
}

function paintLadder(ctx, theme, { x, y0, y1 }) {
  const draw = (color, width) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    sketchLine(ctx, x - 5, y0 + 2, x - 5, y1, x, 0.5);
    sketchLine(ctx, x + 5, y0 + 2, x + 5, y1, x + 1, 0.5);
    ctx.beginPath();
    for (let y = y0 + 14; y < y1; y += 14) {
      ctx.moveTo(x - 5, y);
      ctx.lineTo(x + 5, y + 1);
    }
    ctx.stroke();
  };
  ctx.save();
  castShadow(ctx, 1.5, 2, 2);
  draw('#FBF4E2', 5.4);
  clearShadow(ctx);
  draw('#18546A', 2);
  ctx.restore();
}

function collectPits(world) {
  return [
    ...world.bodies.map((b) => ({ row: b.row, x: b.x, w: ROCK_W, y: ROWS[b.row].y, water: false })),
    ...world.bridges.map((b) => ({ row: b.row, x: b.x, w: BRIDGE_W, y: b.y, water: true })),
  ].sort((a, b) => a.x - b.x);
}

function paintRow(ctx, theme, row, pits) {
  const [start, end] = LEDGE_SPAN[row];
  let cursor = start;
  for (const pit of pits) {
    paintPit(ctx, theme, pit);
    paintLedge(ctx, theme, cursor, pit.x - pit.w / 2, pit.y);
    cursor = pit.x + pit.w / 2;
  }
  paintLedge(ctx, theme, cursor, end, ROWS[row].y);
}

function paintGround(ctx, theme, world) {
  const pits = collectPits(world);
  for (const row of [0, 1, 2]) paintRow(ctx, theme, row, pits.filter((p) => p.row === row));
  for (const ladder of LADDERS) paintLadder(ctx, theme, ladder);
  risoGrain(ctx, theme, 377, 5200);
}

function paintFrame(ctx, theme) {
  ctx.save();
  castShadow(ctx, 2.5, 5, 6);
  ctx.fillStyle = theme.frame;
  ctx.beginPath();
  ctx.rect(-40, -40, LOGICAL_W + 80, LOGICAL_H + 80);
  const [l, t, r, b] = [12, 12, LOGICAL_W - 12, LOGICAL_H - 12];
  ctx.moveTo(l, t);
  tearTo(ctx, l, t, r, t, 5, 1.6);
  tearTo(ctx, r, t, r, b, 6, 1.6);
  tearTo(ctx, r, b, l, b, 7, 1.6);
  tearTo(ctx, l, b, l, t, 8, 1.6);
  ctx.closePath();
  ctx.fill('evenodd');
  ctx.restore();
  risoGrain(ctx, theme, 93, 2600);
}

function remember(key, build) {
  if (!cache.has(key)) {
    if (cache.size >= 2) cache.delete(cache.keys().next().value);
    cache.set(key, build());
  }
  return cache.get(key);
}

export function getStage(theme, world) {
  return remember(`level-${world.levelId}`, () => ({
    back: layer((ctx) => paintBack(ctx, theme)),
    mid: layer((ctx) => {
      paintScenery(ctx, theme, world.scenery);
      risoGrain(ctx, theme, 59, 6400);
    }),
    ground: layer((ctx) => paintGround(ctx, theme, world)),
    front: layer((ctx) => paintFrame(ctx, theme)),
  }));
}

export function getSceneStage(theme, floorY) {
  return remember(`scene-${theme.id}-${floorY}`, () => ({
    back: layer((ctx) => paintBack(ctx, theme)),
    mid: layer((ctx) => {
      ctx.translate(0, floorY - ROWS[1].y);
      paintScenery(ctx, theme, theme.id === 1 ? 'meadow' : 'city');
    }),
    ground: layer((ctx) => {
      ctx.save();
      castShadow(ctx, 0, -2, 5);
      ctx.fillStyle = theme.back;
      ctx.fillRect(-10, floorY + 12, LOGICAL_W + 20, LOGICAL_H);
      ctx.restore();
      paintLedge(ctx, theme, -8, LOGICAL_W + 8, floorY);
      paperFibers(ctx, theme, 31);
      risoGrain(ctx, theme, 377, 5200);
    }),
    front: layer((ctx) => paintFrame(ctx, theme)),
  }));
}

function drawDeep(ctx, image, shift) {
  ctx.drawImage(image, -OVERSCAN / 2 + shift, -OVERSCAN / 2, LOGICAL_W + OVERSCAN, LOGICAL_H + OVERSCAN);
}

export function drawStageDepth(ctx, stage, parallax) {
  ctx.drawImage(stage.back, 0, 0, LOGICAL_W, LOGICAL_H);
  drawDeep(ctx, stage.mid, parallax * -3.5);
  ctx.drawImage(stage.ground, 0, 0, LOGICAL_W, LOGICAL_H);
}

export function drawStageFront(ctx, stage, parallax) {
  drawDeep(ctx, stage.front, parallax * 2);
}
