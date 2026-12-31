import { drawPencil, drawPencilSignature } from './pencil-render.mjs';
import { drawSacapuntas } from './sacapuntas-render.mjs';
import { planFootprint } from './pencil.mjs';
import { PALETTE, PENCIL_DRAW_TICKS, SEG_SIZE } from './rules.mjs';
import { drawSticker } from './sticker.mjs';
import { CORRECTION } from './themes.mjs';

const SMEAR_AT = 0.78;
const FINISH_AT = 0.87;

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

function drawPlanStrokes(ctx, plan, fp, p) {
  if (plan.draw.type === 'spikes') {
    ghostSpikes(ctx, fp, Math.max(0.25, p));
    return;
  }
  const w = fp.r - fp.l;
  const h = fp.b - fp.t;
  ctx.strokeRect(fp.l, fp.t, w, h);
  ctx.beginPath();
  for (let y = 0; y < h * p; y += 4) {
    ctx.moveTo(fp.l + 1, fp.b - y);
    ctx.lineTo(fp.r - 1, fp.b - Math.min(h, y + 4));
  }
  ctx.stroke();
}

export function drawPlanPreview(ctx, world, time) {
  const pen = world.pencil;
  if (pen.state !== 'draw' || !pen.plan) return;
  const fp = planFootprint(world, pen.plan);
  const p = Math.min(1, pen.ticks / PENCIL_DRAW_TICKS);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = PALETTE.paper;
  ctx.globalAlpha = 0.9;
  ctx.lineWidth = 6.5;
  drawPlanStrokes(ctx, pen.plan, fp, p);
  ctx.globalAlpha = 0.8 + Math.sin(time * 14) * 0.2;
  ctx.strokeStyle = CORRECTION;
  ctx.lineWidth = 2.2;
  drawPlanStrokes(ctx, pen.plan, fp, p);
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

function strikePose(pen, fp, time, calm) {
  const p = Math.min(1, pen.ticks / PENCIL_DRAW_TICKS);
  const target = { x: (fp.l + fp.r) / 2 + 6, y: Math.min(fp.b, fp.t + 16) - 14 };
  if (calm) return { beat: 'prepare', x: pen.x, y: pen.y, angle: 112, stretch: 1 };
  if (p < SMEAR_AT) {
    const k = p / SMEAR_AT;
    return { beat: 'prepare', x: pen.x + 20 * k, y: pen.y - 16 * k, angle: 112 + 44 * k + Math.sin(time * 30) * 7 * (1 - k), stretch: 1 - 0.12 * k };
  }
  if (p < FINISH_AT) {
    const k = (p - SMEAR_AT) / (FINISH_AT - SMEAR_AT);
    return { beat: 'smear', x: pen.x + 20 + (target.x - pen.x - 20) * k, y: pen.y - 16 + (target.y - pen.y + 16) * k, angle: 156 - 40 * k, stretch: 1.4, target };
  }
  return { beat: 'finish', x: target.x, y: target.y, angle: 108, stretch: 0.92, target };
}

function drawSmear(ctx, pen, pose) {
  const x0 = Math.min(350, pen.x + 30);
  const y0 = pen.y - 44;
  const { x, y } = pose;
  const blade = (color, spread, reach) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(x0 + spread, (y0 + y) / 2, x - reach, y + 12);
    ctx.quadraticCurveTo(x0 - spread, (y0 + y) / 2, x0, y0);
    ctx.fill();
  };
  ctx.save();
  blade(PALETTE.paper, 34, 8);
  blade(PALETTE.pencil, 25, 7);
  blade(CORRECTION, 9, 6);
  ctx.restore();
}

function drawImpact(ctx, { x, y }, time) {
  ctx.save();
  ctx.translate(x - 8, y + 14);
  ctx.lineCap = 'round';
  for (const [color, width] of [[PALETTE.paper, 5], [CORRECTION, 2]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2 + 0.2;
      const r = 17 + Math.sin(time * 40 + i) * 2;
      ctx.moveTo(Math.cos(a) * 11, Math.sin(a) * 11);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function restPose(pen, time) {
  const hopY = pen.hop > 0 ? -Math.sin((pen.hop / 30) * Math.PI) * 26 : 0;
  const angles = { fly: -10, stunned: -70 + Math.sin(time * 9) * 20, ko: 8 };
  return { beat: 'rest', x: pen.x, y: pen.y + hopY, angle: angles[pen.state] ?? -24, stretch: 1 };
}

function pencilMood(pen) {
  if (pen.hop > 0) return 'surprised';
  if (pen.state === 'draw') return 'ready';
  if (pen.state === 'stunned' || pen.state === 'ko') return 'grumpy';
  return pen.length < pen.startLength * 0.5 ? 'nervous' : 'smug';
}

export function drawPencilActor(ctx, world, time, calm = false) {
  const pen = world.pencil;
  const drawing = pen.state === 'draw' && pen.plan;
  const pose = drawing ? strikePose(pen, planFootprint(world, pen.plan), time, calm) : restPose(pen, time);
  if (pose.beat === 'smear') drawSmear(ctx, pen, pose);
  if (pose.beat === 'finish') drawImpact(ctx, pose, time);
  drawSticker(ctx, 'pencil', pose.x, pose.y, 240, (c) => {
    const rad = (pose.angle * Math.PI) / 180;
    c.rotate(rad);
    c.scale(pose.stretch, 2 - pose.stretch);
    drawPencil(c, 0, 0, {
      length: pen.length,
      startLength: pen.startLength,
      angleDeg: 0,
      mood: pencilMood(pen),
      time,
      scale: 0.8,
    });
  });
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
  drawSticker(ctx, 'dog', dog.x, dog.y + arc - 20, 88, (c) => drawSacapuntas(c, 0, 20, { phase: phaseMap[dog.state], time, scale: 0.95, flip }));
  if (dog.state === 'home') {
    ctx.save();
    ctx.fillStyle = PALETTE.pencil;
    for (let i = 0; i < dog.maxCharges; i += 1) {
      ctx.globalAlpha = i < dog.charges ? 1 : 0.25;
      ctx.beginPath();
      ctx.arc(dog.x - 40 - i * 9, dog.y - 6, 3, 0, Math.PI * 2);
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
  const paint = DOODLE_PIECES[seg.shape] || DOODLE_PIECES.scribble;
  ctx.save();
  ctx.lineCap = 'round';
  for (const [color, width] of [[PALETTE.paper, 7], [PALETTE.graphite, 2.4]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    paint(ctx, seg);
  }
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
