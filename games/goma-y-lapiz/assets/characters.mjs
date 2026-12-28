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

  const r = Math.min(5 * scale, hh * 0.45);
  const wear = 1 - ratio;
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

  const faceX = Math.max(splitX + 4 * scale, hw * 0.28);
  const eyeY = -hh * 0.04;
  const eyeSpread = Math.min(5.2 * scale, (hw - splitX) * 0.34);

  ctx.fillStyle = PALETTE.paper;
  ctx.strokeStyle = PALETTE.paper;
  ctx.lineWidth = 1.5;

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

  const browTilt = mood === 'grumpy' || mustache > 0 ? 2 : mood === 'worried' ? -2 : 0.8;
  ctx.beginPath();
  ctx.moveTo(faceX - eyeSpread - 2.4, eyeY - 4 - browTilt * 0.4);
  ctx.lineTo(faceX - eyeSpread + 2.4, eyeY - 4 + browTilt * 0.5);
  ctx.moveTo(faceX + eyeSpread - 2.4, eyeY - 4 + browTilt * 0.5);
  ctx.lineTo(faceX + eyeSpread + 2.4, eyeY - 4 - browTilt * 0.4);
  ctx.stroke();

  const mouthY = eyeY + Math.max(4, h * 0.19);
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

  if (mustache > 0) {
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

  if (ratio < 0.25) {
    const dropY = -hh + 5 + Math.sin(time * 5) * 1.5;
    ctx.fillStyle = PALETTE.inkLight;
    ctx.beginPath();
    ctx.moveTo(hw - 3, dropY - 3);
    ctx.quadraticCurveTo(hw + 1, dropY + 2, hw - 3, dropY + 4);
    ctx.quadraticCurveTo(hw - 7, dropY + 2, hw - 3, dropY - 3);
    ctx.fill();
  }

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

  ctx.restore();
}

function drawPencilWear(ctx, hexX, hexW, halfH, wear) {
  const chips = Math.round(wear * 6);
  ctx.fillStyle = PALETTE.wood;
  for (let i = 0; i < chips; i += 1) {
    const x = hexX + 3 + ((i * 11) % Math.max(4, hexW - 6));
    const top = i % 2 ? -halfH : halfH - 3;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x + 5, top + 0.6);
    ctx.lineTo(x + 3, top + 3);
    ctx.closePath();
    ctx.fill();
  }
  if (wear < 0.3) return;
  ctx.strokeStyle = PALETTE.eraserStroke;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(hexX + hexW * 0.78, -halfH);
  ctx.lineTo(hexX + hexW * 0.72, -halfH * 0.2);
  ctx.lineTo(hexX + hexW * 0.8, halfH * 0.3);
  ctx.stroke();
}

export function drawPencil(ctx, x, y, opts = {}) {
  const {
    length = 92,
    startLength = 92,
    angleDeg = -28,
    mood = 'smug',
    sharpened = false,
    time = 0,
    scale = 1,
  } = opts;

  const bodyLen = Math.max(12, (length - 20) * scale);
  const halfH = 8.5 * scale;
  const coneLen = 14 * scale;
  const wear = Math.max(0, Math.min(1, 1 - length / startLength));
  const bob = mood === 'panic' ? Math.sin(time * 24) * 2.5 : Math.sin(time * 2.2) * 1.2;

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate((angleDeg * Math.PI) / 180);

  ctx.fillStyle = PALETTE.eraserPink;
  ctx.strokeStyle = PALETTE.eraserStroke;
  ctx.lineWidth = 1.4;
  ctx.fillRect(-bodyLen - 6 * scale, -halfH, 7 * scale, halfH * 2);
  ctx.strokeRect(-bodyLen - 6 * scale, -halfH, 7 * scale, halfH * 2);

  ctx.fillStyle = PALETTE.metal;
  ctx.fillRect(-bodyLen, -halfH, 5 * scale, halfH * 2);

  const hexX = -bodyLen + 5 * scale;
  const hexW = bodyLen - 5 * scale;
  ctx.fillStyle = PALETTE.pencil;
  ctx.fillRect(hexX, -halfH, hexW, halfH * 2);
  ctx.fillStyle = '#F3CD68';
  ctx.fillRect(hexX, -halfH, hexW, halfH * 0.62);
  ctx.fillStyle = '#C99628';
  ctx.fillRect(hexX, halfH * 0.38, hexW, halfH * 0.62);
  ctx.strokeStyle = PALETTE.eraserStroke;
  ctx.strokeRect(hexX, -halfH, hexW, halfH * 2);
  drawPencilWear(ctx, hexX, hexW, halfH, wear);

  ctx.beginPath();
  ctx.moveTo(0, -halfH);
  ctx.lineTo(coneLen, 0);
  ctx.lineTo(0, halfH);
  ctx.closePath();
  ctx.fillStyle = PALETTE.wood;
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(coneLen * 0.56, -halfH * 0.44);
  ctx.lineTo(sharpened ? coneLen + 3 * scale : coneLen * (1 - wear * 0.25), 0);
  ctx.lineTo(coneLen * 0.56, halfH * 0.44);
  ctx.closePath();
  ctx.fillStyle = PALETTE.graphite;
  ctx.fill();

  const fx = Math.min(-6 * scale, -hexW * 0.35);
  ctx.fillStyle = PALETTE.eraserStroke;
  ctx.strokeStyle = PALETTE.eraserStroke;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(fx - 4 * scale, -2 * scale, 1.5 * scale, 0, Math.PI * 2);
  ctx.arc(fx + 4 * scale, -2 * scale, 1.5 * scale, 0, Math.PI * 2);
  ctx.fill();

  const browLift = mood === 'surprised' || mood === 'panic' ? -2.2 : 0;
  ctx.beginPath();
  ctx.moveTo(fx - 7 * scale, -5 * scale + browLift);
  ctx.lineTo(fx - 1 * scale, -6 * scale + (mood === 'grumpy' ? 2 : 0));
  ctx.moveTo(fx + 1 * scale, -6 * scale + (mood === 'grumpy' ? 2 : 0));
  ctx.lineTo(fx + 7 * scale, -5 * scale + browLift);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(fx - 5 * scale, 2.5 * scale);
  ctx.quadraticCurveTo(fx - 2 * scale, 0.5 * scale, fx, 2.5 * scale);
  ctx.quadraticCurveTo(fx + 2 * scale, 0.5 * scale, fx + 5 * scale, 2.5 * scale);
  ctx.stroke();

  ctx.restore();
}

export function drawPencilSignature(ctx, x, y, alpha = 0.85) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 10, y + 4);
  ctx.bezierCurveTo(x - 4, y - 5, x + 2, y + 6, x + 10, y - 2);
  ctx.lineTo(x + 16, y + 1);
  ctx.strokeStyle = PALETTE.paper;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = PALETTE.danger;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

export function drawTinta(ctx, x, y, opts = {}) {
  const {
    dir = 1,
    state = 'walk',
    time = 0,
    ducking = false,
  } = opts;

  ctx.save();
  ctx.translate(x, y);

  if (state === 'squashed') {
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.ellipse(0, -3, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.paper;
    ctx.beginPath();
    ctx.arc(-4, -3.5, 1.5, 0, Math.PI * 2);
    ctx.arc(4, -3.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (state === 'spiked') {
    ctx.fillStyle = PALETTE.ink;
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 10, -12 + Math.sin(a) * 8, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const headY = ducking ? -18 : -22;
  const walkCycle = state === 'walk' ? Math.floor(time * 8) % 2 : 0;
  const swing = state === 'walk' ? (walkCycle === 0 ? 5 : -5) : 0;

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const scarfWave = Math.sin(time * 9) * (state === 'walk' ? 2.5 : 0.8);
  ctx.strokeStyle = PALETTE.inkLight;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, headY + 6);
  ctx.quadraticCurveTo(-dir * 6, headY + 8 + scarfWave, -dir * 12, headY + 6 + scarfWave);
  ctx.stroke();

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, headY + 5);
  ctx.lineTo(0, -9);

  if (state === 'fall' || state === 'spiked' || state === 'scared') {
    ctx.moveTo(0, headY + 8);
    ctx.lineTo(-7, headY + 1);
    ctx.moveTo(0, headY + 8);
    ctx.lineTo(7, headY + 1);
    ctx.moveTo(0, -9);
    ctx.lineTo(-5, -1);
    ctx.moveTo(0, -9);
    ctx.lineTo(5, -1);
  } else if (state === 'wait' || state === 'worried') {
    ctx.moveTo(0, headY + 8);
    ctx.lineTo(dir * 6, headY - 2);
    ctx.moveTo(0, headY + 8);
    ctx.lineTo(-dir * 5, headY + 12);
    ctx.moveTo(0, -9);
    ctx.lineTo(-3, 0);
    ctx.moveTo(0, -9);
    ctx.lineTo(3, 0);
  } else if (state === 'home') {
    const wave = Math.sin(time * 12) * 3;
    ctx.moveTo(0, headY + 8);
    ctx.lineTo(7, headY + 1 + wave);
    ctx.moveTo(0, headY + 8);
    ctx.lineTo(-5, headY + 13);
    ctx.moveTo(0, -9);
    ctx.lineTo(-3, 0);
    ctx.moveTo(0, -9);
    ctx.lineTo(3, 0);
  } else {
    ctx.moveTo(0, headY + 8);
    ctx.lineTo(-swing, headY + 14);
    ctx.moveTo(0, headY + 8);
    ctx.lineTo(swing, headY + 14);
    ctx.moveTo(0, -9);
    ctx.lineTo(swing * 0.9, 0);
    ctx.moveTo(0, -9);
    ctx.lineTo(-swing * 0.9, 0);
  }
  ctx.stroke();

  ctx.fillStyle = PALETTE.paper;
  ctx.beginPath();
  ctx.arc(0, headY, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.ink;
  const lookX = state === 'worried' ? -dir * 1.5 : dir * 1.8;
  ctx.beginPath();
  const bigEyes = state === 'fall' || state === 'spiked' || state === 'scared';
  const eyeY = state === 'scared' ? headY - 1.8 : headY - 0.5;
  ctx.arc(lookX - 1.4, eyeY, bigEyes ? 1.5 : 1.1, 0, Math.PI * 2);
  ctx.arc(lookX + 1.8, eyeY, bigEyes ? 1.5 : 1.1, 0, Math.PI * 2);
  ctx.fill();

  if (state === 'scared') {
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.danger;
    ctx.textAlign = 'center';
    ctx.fillText('!', dir * 2, headY - 9 - Math.abs(Math.sin(time * 10)) * 2);
  }

  if (state === 'worried') {
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.ink;
    ctx.textAlign = 'center';
    ctx.fillText('?', 0, headY - 10);
  }

  ctx.restore();
}

export function drawSacapuntas(ctx, x, y, opts = {}) {
  const { phase = 'locked', time = 0, scale = 1, flip = false } = opts;
  const wagSpeed = phase === 'wag' ? 28 : phase === 'sit' ? 10 : phase === 'chase' ? 20 : 2;
  const wag = Math.sin(time * wagSpeed) * (phase === 'locked' ? 0.15 : 0.65);
  const runBounce = phase === 'chase' ? Math.abs(Math.sin(time * 22)) * 3 : 0;

  ctx.save();
  ctx.translate(x, y - runBounce);
  ctx.scale(flip ? -scale : scale, scale);

  ctx.strokeStyle = PALETTE.eraserStroke;
  ctx.lineWidth = 2;
  ctx.save();
  ctx.translate(-14, -14);
  ctx.rotate(wag - 0.6);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-9, -6);
  ctx.lineTo(-6, -12);
  ctx.stroke();
  ctx.fillStyle = PALETTE.wood;
  ctx.beginPath();
  ctx.arc(-6, -12, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  const legOff = phase === 'chase' ? Math.sin(time * 22) * 4 : 0;
  ctx.strokeStyle = PALETTE.eraserStroke;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-8, -6);
  ctx.lineTo(-8 - legOff, 0);
  ctx.moveTo(8, -6);
  ctx.lineTo(8 + legOff, 0);
  ctx.stroke();

  ctx.fillStyle = PALETTE.metal;
  ctx.strokeStyle = PALETTE.eraserStroke;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-14, -22, 28, 17, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#C3CFD0';
  ctx.fillRect(-10, -16, 12, 7);
  ctx.strokeRect(-10, -16, 12, 7);
  ctx.fillStyle = PALETTE.eraserStroke;
  ctx.beginPath();
  ctx.arc(-7, -12.5, 1.2, 0, Math.PI * 2);
  ctx.arc(-1, -12.5, 1.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = PALETTE.wood;
  ctx.beginPath();
  ctx.moveTo(2, -22);
  ctx.lineTo(6, -30);
  ctx.lineTo(10, -22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-9, -22);
  ctx.lineTo(-5, -29);
  ctx.lineTo(-1, -22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.graphite;
  ctx.beginPath();
  ctx.arc(14, -13, 3.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = PALETTE.paper;
  ctx.beginPath();
  ctx.arc(8, -17, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.eraserStroke;
  ctx.beginPath();
  ctx.arc(8.8, -17, 1.2, 0, Math.PI * 2);
  ctx.fill();

  if (phase === 'sharpen') {
    const spin = time * 18;
    ctx.strokeStyle = PALETTE.danger;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(16, -13, 9, spin, spin + Math.PI * 1.4);
    ctx.stroke();
  }

  ctx.restore();
}
