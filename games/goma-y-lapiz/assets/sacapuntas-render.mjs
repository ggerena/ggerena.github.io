import { PALETTE } from './rules.mjs';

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
