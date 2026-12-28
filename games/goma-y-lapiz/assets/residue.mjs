import { makeCanvas } from './paper.mjs';
import { LOGICAL_H, LOGICAL_W } from './rules.mjs';

let sheet = null;

function getSheet() {
  if (typeof document === 'undefined') return null;
  if (!sheet) sheet = makeCanvas(LOGICAL_W, LOGICAL_H);
  return sheet;
}

export function resetResidue() {
  if (sheet) sheet.ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
}

export function rubSmudge(rng, x, y, tone) {
  const target = getSheet();
  if (!target) return;
  const { ctx } = target;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.5 + rng() * 0.35);
  ctx.fillStyle = `rgba(${tone},0.1)`;
  ctx.beginPath();
  ctx.ellipse(0, 0, 13 + rng() * 5, 7 + rng() * 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 6; i += 1) {
    const dy = -6 + i * 2.3 + rng();
    const half = 6 + rng() * 9;
    ctx.strokeStyle = `rgba(${tone},${(0.1 + rng() * 0.2).toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(-half, dy);
    ctx.lineTo(half * 0.9, dy + rng() * 1.6);
    ctx.stroke();
  }
  ctx.restore();
}

export function settleCrumb(crumb) {
  const target = getSheet();
  if (!target) return;
  const { ctx } = target;
  const s = crumb.size;
  ctx.save();
  ctx.translate(crumb.x, crumb.y);
  ctx.rotate(crumb.rot);
  ctx.fillStyle = 'rgba(28,26,40,0.28)';
  ctx.fillRect(-s / 2 + 0.7, -s * 0.3 + 0.9, s, s * 0.62);
  ctx.fillStyle = crumb.color;
  ctx.fillRect(-s / 2, -s * 0.3, s, s * 0.62);
  ctx.restore();
}

export function drawResidue(ctx) {
  if (sheet) ctx.drawImage(sheet.canvas, 0, 0, LOGICAL_W, LOGICAL_H);
}
