import { drawPencil, drawPencilSignature, drawSacapuntas } from './characters.mjs';
import { planFootprint } from './pencil.mjs';
import { PALETTE, PENCIL_DRAW_TICKS, SEG_SIZE } from './rules.mjs';

function ghostSpikes(ctx, fp, p) {
  const baseY = fp.b;
  for (const dx of [-36, -12, 12, 36]) {
    const cx = (fp.l + fp.r) / 2 + dx;
    ctx.beginPath();
    ctx.moveTo(cx - 10, baseY);
    ctx.lineTo(cx, baseY - 24 * p);
    ctx.lineTo(cx + 10, baseY);
    ctx.stroke();
  }
}

export function drawPlanPreview(ctx, world, time) {
  const pen = world.pencil;
  if (pen.state !== 'draw' || !pen.plan) return;
  const fp = planFootprint(world, pen.plan);
  const p = Math.min(1, pen.ticks / PENCIL_DRAW_TICKS);
  const pulse = 0.55 + Math.sin(time * 14) * 0.25;
  ctx.save();
  ctx.strokeStyle = PALETTE.danger;
  ctx.fillStyle = `rgba(200,60,54,${0.12 + p * 0.18})`;
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.globalAlpha = pulse + 0.2;
  if (pen.plan.draw.type === 'spikes') ghostSpikes(ctx, fp, Math.max(0.25, p));
  else {
    ctx.strokeRect(fp.l, fp.t, fp.r - fp.l, fp.b - fp.t);
    const h = (fp.b - fp.t) * p;
    ctx.fillRect(fp.l, fp.b - h, fp.r - fp.l, h);
  }
  ctx.setLineDash([]);
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  const tipX = pen.x - 10;
  const tipY = pen.y + 18;
  ctx.moveTo(tipX, tipY);
  const tx = (fp.l + fp.r) / 2 + Math.sin(time * 22) * ((fp.r - fp.l) / 2);
  ctx.quadraticCurveTo(tipX - 10, (tipY + fp.t) / 2, tx, fp.b - (fp.b - fp.t) * p);
  ctx.stroke();
  ctx.restore();
}

function koStars(ctx, x, y, time) {
  ctx.save();
  ctx.fillStyle = PALETTE.star;
  for (let i = 0; i < 3; i += 1) {
    const a = time * 3 + (i / 3) * Math.PI * 2;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('★', x + Math.cos(a) * 16 - 4, y - 16 + Math.sin(a) * 5);
  }
  ctx.restore();
}

export function drawPencilActor(ctx, world, time) {
  const pen = world.pencil;
  const hopY = pen.hop > 0 ? -Math.sin((pen.hop / 30) * Math.PI) * 26 : 0;
  let angleDeg = -24;
  let mood = 'smug';
  if (pen.state === 'fly') angleDeg = -10;
  else if (pen.state === 'draw') {
    angleDeg = 112 + Math.sin(time * 30) * 7;
    mood = 'ready';
  } else if (pen.state === 'stunned') {
    angleDeg = -70 + Math.sin(time * 9) * 20;
    mood = 'grumpy';
  } else if (pen.state === 'ko') {
    angleDeg = 8;
    mood = 'grumpy';
  } else if (pen.length < pen.startLength * 0.5) mood = 'nervous';
  if (pen.hop > 0) mood = 'surprised';
  drawPencil(ctx, pen.x, pen.y + hopY, { length: pen.length, angleDeg, mood, time, scale: 0.8, sharpened: pen.length < pen.startLength });
  if (pen.state === 'stunned' || pen.state === 'ko') koStars(ctx, pen.x - 18, pen.y, time);
  if (pen.state === 'ko') drawKoStamp(ctx, pen.x - 40, pen.y + 34);
}

function drawKoStamp(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.18);
  ctx.strokeStyle = PALETTE.danger;
  ctx.fillStyle = PALETTE.danger;
  ctx.lineWidth = 2.4;
  ctx.globalAlpha = 0.85;
  ctx.strokeRect(-26, -15, 52, 26);
  ctx.font = '900 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('K.O.', 0, 5);
  ctx.restore();
}

export function drawDog(ctx, world, time) {
  const dog = world.dog;
  if (!dog) return;
  const pen = world.pencil;
  const phaseMap = { home: 'sit', run: 'chase', sharpen: 'sharpen', back: 'chase' };
  const target = dog.state === 'back' ? 338 : pen.x;
  const flip = dog.state === 'run' || dog.state === 'back' ? target < dog.x : dog.state === 'home';
  const arc = dog.state === 'run' || dog.state === 'back' ? -Math.abs(Math.sin(dog.ticks * 0.18)) * 10 : 0;
  drawSacapuntas(ctx, dog.x, dog.y + arc, { phase: phaseMap[dog.state], time, scale: 0.95, flip });
  if (dog.state === 'home') {
    ctx.save();
    ctx.fillStyle = PALETTE.wood;
    for (let i = 0; i < dog.maxCharges; i += 1) {
      ctx.globalAlpha = i < dog.charges ? 1 : 0.25;
      ctx.beginPath();
      ctx.arc(dog.x - 8 + i * 8, dog.y + 7, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

const DOODLE_PIECES = {
  flower(ctx, seg) {
    ctx.beginPath();
    if (seg.localIndex === 1) {
      ctx.arc(seg.x, seg.y - 4, 4, 0, Math.PI * 2);
      ctx.moveTo(seg.x, seg.y);
      ctx.lineTo(seg.x, seg.y + 10);
    } else {
      const d = seg.localIndex === 0 ? 1 : -1;
      ctx.ellipse(seg.x + d * 3, seg.y - 4, 6, 3.5, d * 0.5, 0, Math.PI * 2);
    }
    ctx.stroke();
  },
  mustache(ctx, seg) {
    const d = seg.localIndex - 1;
    ctx.beginPath();
    ctx.moveTo(seg.x - 6, seg.y);
    ctx.quadraticCurveTo(seg.x, seg.y + 6 - Math.abs(d) * 4, seg.x + 6, seg.y - (d === 0 ? 0 : 3 * d));
    ctx.stroke();
  },
  scribble(ctx, seg) {
    ctx.beginPath();
    ctx.moveTo(seg.x - 6, seg.y + 3);
    for (let i = 0; i < 4; i += 1) ctx.lineTo(seg.x - 4 + i * 3.4, seg.y + (i % 2 ? 5 : -5));
    ctx.stroke();
  },
};

export function drawDoodleSegment(ctx, seg) {
  ctx.save();
  ctx.strokeStyle = PALETTE.graphite;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  (DOODLE_PIECES[seg.shape] || DOODLE_PIECES.scribble)(ctx, seg);
  if (seg.localIndex === 2) drawPencilSignature(ctx, seg.x + 4, seg.y + 12, 0.6);
  ctx.restore();
}

export function drawOwnerSignatures(ctx, world) {
  const seen = new Set();
  for (const seg of world.segments) {
    if (!seg.pencil || !seg.active || seg.kind !== 'wall' || seen.has(seg.owner)) continue;
    seen.add(seg.owner);
    const top = Math.min(...world.segments.filter((s) => s.owner === seg.owner).map((s) => s.y));
    drawPencilSignature(ctx, seg.x + 14, top - SEG_SIZE / 2 + 4, 0.75);
  }
}
