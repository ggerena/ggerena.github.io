import { PALETTE, getEraserDimensions } from './rules.mjs';

function roundedBodyPath(ctx, hw, hh, r, wear = 0) {
  const topCut = r * 1.15 + wear * hh * 0.85;
  const lowCut = r * 0.8 + wear * hh * 0.4;
  ctx.beginPath();
  ctx.moveTo(-hw + topCut, -hh);
  ctx.lineTo(hw - r * 0.85, -hh);
  ctx.quadraticCurveTo(hw, -hh, hw, -hh + r * 0.85);
  ctx.lineTo(hw, hh - r * 0.7);
  ctx.quadraticCurveTo(hw, hh, hw - r * 0.9, hh);
  ctx.lineTo(-hw + lowCut, hh);
  ctx.quadraticCurveTo(-hw, hh, -hw, hh - lowCut);
  ctx.lineTo(-hw, -hh + topCut * 0.8);
  ctx.quadraticCurveTo(-hw + 2, -hh + 3, -hw + topCut, -hh);
  ctx.closePath();
}

function drawGomaWear(ctx, hw, hh, splitX, wear) {
  ctx.fillStyle = 'rgba(52,51,66,0.42)';
  const smudges = Math.round(wear * 7);
  for (let i = 0; i < smudges; i += 1) {
    ctx.beginPath();
    ctx.ellipse(-hw + 2 + ((i * 5) % Math.max(4, splitX + hw)), -hh * 0.7 + ((i * 7) % (hh * 1.5)), 3.4, 1.5, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (wear < 0.35) return;
  ctx.fillStyle = PALETTE.paper;
  ctx.beginPath();
  ctx.moveTo(splitX, -hh - 1);
  ctx.lineTo(splitX + 9 * wear, -hh - 1);
  ctx.lineTo(splitX + 3, -hh + 5 * wear);
  ctx.lineTo(splitX, -hh + 9 * wear);
  ctx.fill();
}

function drawGomaBody(ctx, { w, h, hw, hh, splitX, r, wear }) {
  roundedBodyPath(ctx, hw, hh, r, wear);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = PALETTE.eraserPink;
  ctx.fillRect(-hw - 2, -hh - 2, splitX + hw + 2, h + 4);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(splitX, -hh - 2, hw - splitX + 2, h + 4);
  ctx.fillStyle = 'rgba(52,59,75,0.12)';
  ctx.fillRect(-hw, hh * 0.55, w, hh * 0.6);
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(splitX, hh * 0.62, hw - splitX, Math.max(1.6, h * 0.08));
  drawGomaWear(ctx, hw, hh, splitX, wear);
  ctx.restore();

  roundedBodyPath(ctx, hw, hh, r, wear);
  ctx.strokeStyle = PALETTE.eraserStroke;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(splitX, -hh + 1);
  ctx.lineTo(splitX, hh - 1);
  ctx.strokeStyle = 'rgba(52,59,75,0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawGomaEyes(ctx, faceX, eyeY, eyeSpread, h, erasing) {
  if (erasing) {
    ctx.beginPath();
    ctx.moveTo(faceX - eyeSpread - 2, eyeY);
    ctx.lineTo(faceX - eyeSpread + 2, eyeY);
    ctx.moveTo(faceX + eyeSpread - 2, eyeY);
    ctx.lineTo(faceX + eyeSpread + 2, eyeY);
    ctx.stroke();
  } else {
    const eyeR = Math.max(1.5, Math.min(2.3, h * 0.085));
    ctx.beginPath();
    ctx.arc(faceX - eyeSpread, eyeY, eyeR, 0, Math.PI * 2);
    ctx.arc(faceX + eyeSpread, eyeY, eyeR, 0, Math.PI * 2);
    ctx.fill();
  }
}

function gomaBrowTilt(mood, mustache) {
  if (mood === 'grumpy' || mustache > 0) return 2;
  return mood === 'worried' ? -2 : 0.8;
}

function drawGomaBrows(ctx, faceX, eyeY, eyeSpread, browTilt) {
  ctx.beginPath();
  ctx.moveTo(faceX - eyeSpread - 2.4, eyeY - 4 - browTilt * 0.4);
  ctx.lineTo(faceX - eyeSpread + 2.4, eyeY - 4 + browTilt * 0.5);
  ctx.moveTo(faceX + eyeSpread - 2.4, eyeY - 4 + browTilt * 0.5);
  ctx.lineTo(faceX + eyeSpread + 2.4, eyeY - 4 - browTilt * 0.4);
  ctx.stroke();
}

function drawGomaMouth(ctx, faceX, mouthY, mood, ratio) {
  ctx.beginPath();
  if (mood === 'smile') {
    ctx.arc(faceX, mouthY - 1.5, 3.2, 0.15, Math.PI - 0.15);
  } else if (mood === 'worried' || ratio < 0.25) {
    ctx.arc(faceX, mouthY + 2, 2.8, Math.PI + 0.3, -0.3);
  } else {
    ctx.moveTo(faceX - 3, mouthY);
    ctx.lineTo(faceX + 3, mouthY);
  }
  ctx.stroke();
}

function drawGomaMustache(ctx, faceX, mouthY, mustache) {
  ctx.save();
  ctx.strokeStyle = PALETTE.pencil;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  const mp = Math.min(1, mustache);
  ctx.beginPath();
  ctx.moveTo(faceX, mouthY - 1.5);
  ctx.quadraticCurveTo(faceX - 5 * mp, mouthY - 4.5, faceX - 9 * mp, mouthY + 1.5);
  ctx.moveTo(faceX, mouthY - 1.5);
  ctx.quadraticCurveTo(faceX + 5 * mp, mouthY - 4.5, faceX + 9 * mp, mouthY + 1.5);
  ctx.stroke();
  ctx.restore();
}

function drawGomaFace(ctx, { h, hw, hh, splitX, scale, ratio, erasing, mood, mustache }) {
  const faceX = Math.max(splitX + 4 * scale, hw * 0.28);
  const eyeY = -hh * 0.04;
  const eyeSpread = Math.min(5.2 * scale, (hw - splitX) * 0.34);
  ctx.fillStyle = PALETTE.paper;
  ctx.strokeStyle = PALETTE.paper;
  ctx.lineWidth = 1.5;
  drawGomaEyes(ctx, faceX, eyeY, eyeSpread, h, erasing);
  drawGomaBrows(ctx, faceX, eyeY, eyeSpread, gomaBrowTilt(mood, mustache));
  const mouthY = eyeY + Math.max(4, h * 0.19);
  drawGomaMouth(ctx, faceX, mouthY, mood, ratio);
  if (mustache > 0) drawGomaMustache(ctx, faceX, mouthY, mustache);
}

function drawGomaDrop(ctx, hw, hh, time) {
  const dropY = -hh + 5 + Math.sin(time * 5) * 1.5;
  ctx.fillStyle = PALETTE.inkLight;
  ctx.beginPath();
  ctx.moveTo(hw - 3, dropY - 3);
  ctx.quadraticCurveTo(hw + 1, dropY + 2, hw - 3, dropY + 4);
  ctx.quadraticCurveTo(hw - 7, dropY + 2, hw - 3, dropY - 3);
  ctx.fill();
}

function drawGomaArms(ctx, hw, hh, scale, armsCrossed) {
  if (armsCrossed) {
    ctx.strokeStyle = PALETTE.eraserStroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-hw + 2, hh * 0.25);
    ctx.lineTo(hw - 4, hh * 0.45);
    ctx.moveTo(hw - 2, hh * 0.25);
    ctx.lineTo(-hw + 4, hh * 0.45);
    ctx.stroke();
  } else {
    ctx.strokeStyle = PALETTE.eraserStroke;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-hw, 2);
    ctx.lineTo(-hw - 5 * scale, 5);
    ctx.moveTo(hw, 2);
    ctx.lineTo(hw + 5 * scale, 5);
    ctx.stroke();
  }
}

export function drawGoma(ctx, x, y, opts = {}) {
  const {
    remaining = 1,
    budget = 1,
    tiltDeg = 0,
    erasing = false,
    armsCrossed = false,
    mood = 'calm',
    mustache = 0,
    time = 0,
    scale = 1,
  } = opts;

  const { width, height, ratio } = getEraserDimensions(remaining, budget);
  const w = width * scale;
  const h = height * scale;
  const breathe = erasing ? 1 : 1 + Math.sin(time * 2.4) * 0.025;
  const squashY = erasing ? 0.92 : 1;
  const hw = w / 2;
  const hh = h / 2;
  const pinkFrac = Math.max(0.18, Math.min(0.56, 0.2 + ratio * 0.36));
  const splitX = -hw + w * pinkFrac;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((tiltDeg * Math.PI) / 180);
  ctx.scale(breathe, squashY * (2 - breathe));

  drawGomaBody(ctx, { w, h, hw, hh, splitX, r: Math.min(5 * scale, hh * 0.45), wear: 1 - ratio });

  drawGomaFace(ctx, { h, hw, hh, splitX, scale, ratio, erasing, mood, mustache });
  if (ratio < 0.25) drawGomaDrop(ctx, hw, hh, time);
  drawGomaArms(ctx, hw, hh, scale, armsCrossed);
  ctx.restore();
}
