import { drawGoma, drawPencil, drawPencilSignature, drawSacapuntas, drawTinta } from './characters.mjs';
import { LOGICAL_H, LOGICAL_W, PALETTE } from './rules.mjs';

export function renderIntro(ctx, elapsedSec, labels) {
  const panel = Math.min(3, Math.floor(elapsedSec / 2));
  const localT = (elapsedSec % 2) / 2;

  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(24, 96, LOGICAL_W - 48, 300);

  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${panel + 1} / 4`, LOGICAL_W / 2, 126);

  const floorY = 310;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(46, floorY);
  ctx.lineTo(344, floorY);
  ctx.stroke();

  if (panel === 0) {
    ctx.fillStyle = '#F7F1DC';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.fillRect(70, floorY - 36, 42, 36);
    ctx.strokeRect(70, floorY - 36, 42, 36);
    ctx.fillStyle = '#D97B6C';
    ctx.beginPath();
    ctx.moveTo(64, floorY - 36);
    ctx.lineTo(91, floorY - 62);
    ctx.lineTo(118, floorY - 36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawTinta(ctx, 130 + localT * 110, floorY, { dir: 1, state: 'walk', time: elapsedSec });
  } else if (panel === 1) {
    const h = Math.min(72, localT * 110);
    ctx.fillStyle = PALETTE.graphite;
    ctx.fillRect(210, floorY - h, 14, h);
    drawPencil(ctx, 265, floorY - 76, { length: 92, angleDeg: -145, mood: 'smug', time: elapsedSec });
    if (localT > 0.55) drawPencilSignature(ctx, 250, floorY - 40, 0.9);
    drawTinta(ctx, 160, floorY, { dir: 1, state: 'wait', time: elapsedSec });
  } else if (panel === 2) {
    ctx.fillStyle = PALETTE.graphite;
    ctx.fillRect(210, floorY - 72, 14, 46);
    drawGoma(ctx, 200, floorY - 12, { remaining: 0.9, budget: 1, erasing: localT < 0.5, tiltDeg: -8, time: elapsedSec });
    drawTinta(ctx, 160 + localT * 120, floorY, { dir: 1, state: 'walk', time: elapsedSec });
  } else {
    drawGoma(ctx, 110, floorY - 18, { remaining: 0.65, budget: 1, mood: 'worried', time: elapsedSec });
    drawPencil(ctx, 290, floorY - 58, { length: 92, angleDeg: -135, mood: 'smug', time: elapsedSec });
    const h = localT * 52;
    ctx.fillStyle = PALETTE.graphite;
    ctx.fillRect(220, floorY - h, 14, h);
  }

  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const caption = labels[panel] || '';
  const words = caption.split(' ');
  let line = '';
  let y = 440;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > LOGICAL_W - 64 && line) {
      ctx.fillText(line, LOGICAL_W / 2, y);
      line = w;
      y += 24;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, LOGICAL_W / 2, y);
}

export function renderEndingScene(ctx, time) {
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

  const floorY = 340;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(42, floorY);
  ctx.lineTo(348, floorY);
  ctx.stroke();

  ctx.fillStyle = '#F7F1DC';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.fillRect(230, floorY - 62, 76, 62);
  ctx.strokeRect(230, floorY - 62, 76, 62);
  ctx.fillStyle = '#D97B6C';
  ctx.beginPath();
  ctx.moveTo(220, floorY - 62);
  ctx.lineTo(268, floorY - 102);
  ctx.lineTo(316, floorY - 62);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  drawTinta(ctx, 250, floorY, { dir: -1, state: 'home', time });
  drawGoma(ctx, 185, floorY - 14, { remaining: 0.56, budget: 1, mood: 'smile', time });
  drawSacapuntas(ctx, 130, floorY, { phase: 'sit', time });

  const cycle = time % 4;
  if (cycle < 2.2) {
    drawPencil(ctx, 74, floorY - 38, { length: 28, angleDeg: -10, mood: 'nervous', sharpened: true, time, scale: 0.85 });
    ctx.fillStyle = PALETTE.graphite;
    ctx.fillRect(92, floorY - Math.min(24, cycle * 20), 6, Math.min(24, cycle * 20));
  } else {
    drawPencil(ctx, 56, floorY - 38, { length: 28, angleDeg: 18, mood: 'panic', sharpened: true, time, scale: 0.85 });
  }
}
