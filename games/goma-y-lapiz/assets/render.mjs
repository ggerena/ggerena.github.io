import { drawGoma } from './goma-render.mjs';
import { drawPencil } from './pencil-render.mjs';
import { drawSacapuntas } from './sacapuntas-render.mjs';
import { drawTinta } from './tinta-render.mjs';
import { drawDog, drawOwnerSignatures, drawPencilActor, drawPlanPreview } from './duel-render.mjs';
import { drawEffects } from './effects.mjs';
import { drawErasables, drawGraphiteBar } from './graphite.mjs';
import { drawHouse, drawMachinery } from './machinery.mjs';
import { drawResidue } from './residue.mjs';
import { ERASER_RADIUS, LOGICAL_H, LOGICAL_W, PALETTE, ROWS, TICK_HZ, fromSub } from './rules.mjs';
import { drawStageDepth, drawStageFront, getSceneStage, getStage } from './stage.mjs';
import { drawSticker } from './sticker.mjs';
import { WORLDS, worldOfLevel } from './themes.mjs';

const TAU = Math.PI * 2;
const RIM = '#FBF4E2';

function ring(ctx, x, y, r, color, dash = []) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.strokeStyle = RIM;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.setLineDash(dash);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawFingerTether(ctx, { x, y, rawY }) {
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = RIM;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, rawY);
  ctx.lineTo(x, y + ERASER_RADIUS);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(231,121,120,0.3)';
  ctx.beginPath();
  ctx.arc(x, rawY, 12, 0, TAU);
  ctx.fill();
}

function drawPointerGuide(ctx, world, pointer, time) {
  if (!pointer || (!pointer.active && !pointer.hover)) return;
  const { x, y, active } = pointer;
  ctx.save();
  if (pointer.isTouch && active) drawFingerTether(ctx, pointer);
  ring(ctx, x, y, ERASER_RADIUS, active ? PALETTE.danger : PALETTE.ink);
  if (active) {
    drawSticker(ctx, 'goma', x, y - 4, 96, (c) => drawGoma(c, 0, 0, {
      remaining: world.remaining,
      budget: world.budget,
      tiltDeg: -10 + Math.sin(time * 34) * 5,
      erasing: true,
      time,
      scale: 0.72,
    }));
  }
  ctx.restore();
}

function drawFirstLevelHint(ctx, world, pointer, time) {
  if (world.levelId !== 1 || world.erasedCount > 0 || pointer?.everTouched) return;
  const y = 170 + Math.sin(((time % 2.2) / 2.2) * TAU) * 8;
  ctx.save();
  ring(ctx, 174, 144, ERASER_RADIUS + 2 + Math.sin(time * 5) * 2, PALETTE.danger, [4, 3]);
  ctx.fillStyle = PALETTE.eraserPink;
  ctx.strokeStyle = RIM;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(174, y, 9, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawPageCornerTurn(ctx, fx) {
  if (fx.pageTurn <= 0) return;
  const s = fx.pageTurn * 90;
  const flap = (color, x, y) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(LOGICAL_W, LOGICAL_H - s);
    ctx.lineTo(LOGICAL_W - s, LOGICAL_H);
    ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
  };
  flap(PALETTE.paperShadow, LOGICAL_W, LOGICAL_H);
  flap(RIM, LOGICAL_W - s * 0.45, LOGICAL_H - s * 0.45);
}

function isInkUnderTunnel(world, inkX) {
  return world.segments.some((seg) => seg.row === world.ink.row && seg.active && world.tunnelsUsed.has(seg.owner) && Math.abs(inkX - seg.x) <= 18);
}

function drawInkActor(ctx, world, time) {
  const { ink } = world;
  const x = fromSub(ink.x);
  drawSticker(ctx, 'tinta', x, fromSub(ink.y) - 16, 72, (c) => drawTinta(c, 0, 16, {
    dir: ink.direction,
    state: world.status === 'won' ? 'home' : ink.state,
    time,
    ducking: ink.state === 'walk' && isInkUnderTunnel(world, x),
  }));
}

function gomaMood(world) {
  if (world.status === 'lost') return 'grumpy';
  return world.remaining < world.budget * 0.25 ? 'worried' : 'calm';
}

function drawRestingGoma(ctx, world, fx, pointer, time) {
  const lost = world.status === 'lost';
  if (!lost && pointer?.active) return;
  drawSticker(ctx, 'goma', 72, 558, 96, (c) => drawGoma(c, 0, 0, {
    remaining: world.remaining,
    budget: world.budget,
    mood: gomaMood(world),
    mustache: lost ? fx.mustacheProgress : 0,
    time,
    scale: 0.9,
  }));
}

function applyShake(ctx, fx, time) {
  if (fx.shakeTime <= 0 || fx.reducedMotion) return;
  const a = fx.shakeAmp * (fx.shakeTime / 0.18);
  ctx.translate(Math.sin(time * 70) * a, Math.cos(time * 55) * a);
}

export function renderWorld(ctx, world, fx, pointer, time) {
  const theme = worldOfLevel(world.levelId);
  const stage = getStage(theme, world);
  ctx.save();
  applyShake(ctx, fx, time);
  drawStageDepth(ctx, stage, fx.parallax);
  drawResidue(ctx);
  drawHouse(ctx, 360, ROWS[2].y, world.status === 'won', world.tick / TICK_HZ);
  drawMachinery(ctx, world, theme, fx, time);
  drawErasables(ctx, world, fx.fresh);
  drawOwnerSignatures(ctx, world);
  drawPlanPreview(ctx, world, time);
  drawDog(ctx, world, time);
  drawInkActor(ctx, world, time);
  drawRestingGoma(ctx, world, fx, pointer, time);
  drawPencilActor(ctx, world, time, fx.reducedMotion);
  drawFirstLevelHint(ctx, world, pointer, time);
  drawEffects(ctx, fx);
  drawStageFront(ctx, stage, fx.parallax);
  drawPointerGuide(ctx, world, pointer, time);
  drawPageCornerTurn(ctx, fx);
  ctx.restore();
}

function titleBarHeight(cycle) {
  if (cycle < 0.45) return (cycle / 0.45) * 90;
  return cycle < 0.75 ? 90 : (1 - (cycle - 0.75) / 0.25) * 90;
}

function titleInkX(cycle) {
  if (cycle < 0.45) return 130 + cycle * 95;
  return cycle < 0.78 ? 172 : Math.min(310, 172 + (cycle - 0.78) * 320);
}

function drawTitleGoma(ctx, cycle, time) {
  const rubbing = cycle > 0.65 && cycle < 0.92;
  const x = rubbing ? 150 + Math.sin(((cycle - 0.65) / 0.27) * Math.PI) * 32 : 95;
  drawSticker(ctx, 'goma', x, 350, 96, (c) => drawGoma(c, 0, 0, {
    remaining: rubbing ? 0.7 : 1,
    budget: 1,
    armsCrossed: cycle < 0.62,
    erasing: rubbing,
    tiltDeg: rubbing ? -10 : 0,
    time,
    scale: 1.15,
  }));
}

export function renderTitleScene(ctx, time) {
  const stage = getSceneStage(WORLDS[0], 370);
  const cycle = (time % 4) / 4;
  const drawing = cycle < 0.45;
  drawStageDepth(ctx, stage, Math.sin(time * 0.6));
  const height = titleBarHeight(cycle);
  if (drawing) {
    ctx.fillStyle = PALETTE.danger;
    ctx.fillRect(189, 370 - height, 12, height);
  } else drawGraphiteBar(ctx, 189, 370 - height, 12, height);
  drawTitleGoma(ctx, cycle, time);
  drawSticker(ctx, 'pencil', 285, 300, 240, (c) => drawPencil(c, 0, 0, {
    length: 92,
    angleDeg: drawing ? 145 + Math.sin(time * 26) * 6 : -120,
    mood: cycle > 0.7 ? 'surprised' : 'smug',
    time,
  }));
  drawSticker(ctx, 'dog', 262, 350, 88, (c) => drawSacapuntas(c, 0, 20, { phase: cycle > 0.7 ? 'wag' : 'sit', time }));
  drawSticker(ctx, 'tinta', titleInkX(cycle), 354, 72, (c) => drawTinta(c, 0, 16, {
    state: cycle >= 0.45 && cycle < 0.78 ? 'wait' : 'walk',
    time,
  }));
  drawStageFront(ctx, stage, Math.sin(time * 0.6));
}
