import { drawGoma } from './goma-render.mjs';
import { drawPencil, drawPencilSignature } from './pencil-render.mjs';
import { drawSacapuntas } from './sacapuntas-render.mjs';
import { drawTinta } from './tinta-render.mjs';
import { drawGraphiteBar } from './graphite.mjs';
import { drawHouse } from './machinery.mjs';
import { LOGICAL_W, PALETTE } from './rules.mjs';
import { drawStageDepth, drawStageFront, getSceneStage } from './stage.mjs';
import { drawSticker } from './sticker.mjs';
import { WORLDS } from './themes.mjs';

const FLOOR = 340;

const goma = (ctx, x, y, opts) => drawSticker(ctx, 'goma', x, y, 96, (c) => drawGoma(c, 0, 0, opts));
const pencil = (ctx, x, y, opts) => drawSticker(ctx, 'pencil', x, y, 240, (c) => drawPencil(c, 0, 0, opts));
const tinta = (ctx, x, opts) => drawSticker(ctx, 'tinta', x, FLOOR - 16, 72, (c) => drawTinta(c, 0, 16, opts));
const bar = (ctx, x, h, gap = 0) => drawGraphiteBar(ctx, x, FLOOR - h, 14, h - gap);

const PANELS = [
  (ctx, k, time) => {
    drawHouse(ctx, 92, FLOOR, false, time, 1.5);
    tinta(ctx, 140 + k * 110, { state: 'walk', time });
  },
  (ctx, k, time) => {
    bar(ctx, 210, Math.min(72, k * 110));
    pencil(ctx, 275, FLOOR - 92, { length: 92, angleDeg: 145 + Math.sin(time * 26) * 6, mood: 'smug', time });
    if (k > 0.55) drawPencilSignature(ctx, 250, FLOOR - 30, 0.9);
    tinta(ctx, 160, { state: 'wait', time });
  },
  (ctx, k, time) => {
    bar(ctx, 210, 72, 26);
    goma(ctx, 200, FLOOR - 58, { remaining: 0.9, budget: 1, erasing: k < 0.5, tiltDeg: -8, time });
    tinta(ctx, 160 + k * 120, { state: 'walk', time });
  },
  (ctx, k, time) => {
    goma(ctx, 110, FLOOR - 16, { remaining: 0.5, budget: 1, mood: 'worried', time });
    bar(ctx, 220, k * 52);
    pencil(ctx, 290, FLOOR - 76, { length: 92, angleDeg: 150, mood: 'smug', time });
  },
];

function wrapLines(ctx, text, maxWidth) {
  const glue = text.includes(' ') ? ' ' : '';
  const lines = [''];
  for (const word of text.split(glue)) {
    const last = lines.length - 1;
    const test = lines[last] ? lines[last] + glue + word : word;
    if (ctx.measureText(test).width > maxWidth) lines.push(word);
    else lines[last] = test;
  }
  return lines;
}

function drawCaption(ctx, text, panel) {
  ctx.save();
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'center';
  ctx.font = '700 17px system-ui, sans-serif';
  wrapLines(ctx, text, LOGICAL_W - 76).forEach((line, i) => ctx.fillText(line, LOGICAL_W / 2, 432 + i * 25));
  for (let i = 0; i < 4; i += 1) {
    ctx.globalAlpha = i === panel ? 1 : 0.3;
    ctx.beginPath();
    ctx.arc(LOGICAL_W / 2 - 24 + i * 16, 530, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function renderIntro(ctx, elapsedSec, labels) {
  const panel = Math.min(3, Math.floor(elapsedSec / 2));
  const stage = getSceneStage(WORLDS[0], FLOOR);
  const drift = elapsedSec / 4 - 1;
  drawStageDepth(ctx, stage, drift);
  PANELS[panel](ctx, (elapsedSec % 2) / 2, elapsedSec);
  drawCaption(ctx, labels[panel] || '', panel);
  drawStageFront(ctx, stage, drift);
}

export function renderEndingScene(ctx, time) {
  const stage = getSceneStage(WORLDS[2], FLOOR);
  const cycle = time % 4;
  const fleeing = cycle >= 2.2;
  drawStageDepth(ctx, stage, Math.sin(time * 0.5));
  drawHouse(ctx, 272, FLOOR, true, time, 1.9);
  tinta(ctx, 222, { dir: -1, state: 'home', time });
  goma(ctx, 176, FLOOR - 13, { remaining: 0.56, budget: 1, mood: 'smile', time });
  drawSticker(ctx, 'dog', 126, FLOOR - 20, 88, (c) => drawSacapuntas(c, 0, 20, { phase: 'sit', time }));
  if (!fleeing) drawGraphiteBar(ctx, 92, FLOOR - Math.min(24, cycle * 20), 6, Math.min(24, cycle * 20));
  pencil(ctx, fleeing ? 56 : 74, FLOOR - 38, {
    length: 28,
    startLength: 92,
    angleDeg: fleeing ? 18 : 40,
    mood: fleeing ? 'panic' : 'nervous',
    sharpened: true,
    time,
    scale: 0.85,
  });
  drawStageFront(ctx, stage, Math.sin(time * 0.5));
}
