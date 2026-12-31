import { PALETTE } from './rules.mjs';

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
