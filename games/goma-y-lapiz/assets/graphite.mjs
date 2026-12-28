import { drawDoodleSegment } from './duel-render.mjs';
import { makeCanvas } from './paper.mjs';
import { PALETTE, ROPE_FADE_MS, ROWS, SEG_SIZE, TICK_HZ, createRng, fromSub } from './rules.mjs';
import { CORRECTION } from './themes.mjs';

const HALF = SEG_SIZE / 2;
const RIM = '#FBF4E2';
const SHADOW = 'rgba(28,26,40,0.3)';
let tile = null;

function getTile() {
  if (tile) return tile;
  const { canvas, ctx } = makeCanvas(48, 48);
  const rng = createRng(4411);
  ctx.fillStyle = PALETTE.graphite;
  ctx.fillRect(0, 0, 48, 48);
  for (let i = 0; i < 46; i += 1) {
    const x = rng() * 60 - 6;
    const y = rng() * 60 - 6;
    const len = 5 + rng() * 9;
    ctx.globalAlpha = 0.2 + rng() * 0.4;
    ctx.strokeStyle = i % 4 ? PALETTE.graphiteSoft : '#201F2E';
    ctx.lineWidth = 0.7 + rng() * 0.7;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y - len);
    ctx.stroke();
  }
  tile = canvas;
  return tile;
}

function graphiteFill(ctx) {
  const pattern = ctx.createPattern(getTile(), 'repeat');
  pattern.setTransform(new DOMMatrix([0.5, 0, 0, 0.5, 0, 0]));
  return pattern;
}

function boxPath(ctx, seg, lift = 0) {
  ctx.rect(seg.x - HALF, seg.y - HALF - lift, SEG_SIZE, SEG_SIZE);
}

function spikePath(ctx, seg) {
  const base = ROWS[seg.row].y;
  ctx.moveTo(seg.x - 10, base);
  ctx.lineTo(seg.x - 1, base - 25);
  ctx.lineTo(seg.x + 1, base - 25);
  ctx.lineTo(seg.x + 10, base);
  ctx.closePath();
}

const SHAPES = {
  wall: boxPath,
  bridge: boxPath,
  spike: spikePath,
  pulleyWall(ctx, seg, world) {
    const mech = world.mechanisms.find((m) => m.id === seg.owner);
    boxPath(ctx, seg, mech ? fromSub(mech.liftSub) : 0);
  },
};

function traceAll(ctx, world, segs) {
  ctx.beginPath();
  for (const seg of segs) SHAPES[seg.kind](ctx, seg, seg.kind === 'pulleyWall' ? world : 0);
}

function strokeCutout(ctx) {
  ctx.lineJoin = 'round';
  ctx.save();
  ctx.translate(2.5, 3.5);
  ctx.strokeStyle = SHADOW;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = RIM;
  ctx.lineWidth = 5.6;
  ctx.stroke();
}

function drawSolids(ctx, world) {
  const solids = world.segments.filter((s) => s.active && SHAPES[s.kind]);
  if (!solids.length) return;
  ctx.save();
  traceAll(ctx, world, solids);
  strokeCutout(ctx);
  ctx.fillStyle = graphiteFill(ctx);
  ctx.fill();
  ctx.strokeStyle = PALETTE.graphite;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

function drawPlankTops(ctx, world) {
  ctx.fillStyle = PALETTE.wood;
  for (const seg of world.segments) {
    if (seg.kind === 'bridge' && seg.active) ctx.fillRect(seg.x - 5, seg.y - 4.6, 10, 3.6);
  }
}

function drawFreshInk(ctx, world, fresh) {
  for (const [owner, left] of Object.entries(fresh)) {
    const segs = world.segments.filter((s) => s.active && s.owner === owner && SHAPES[s.kind]);
    ctx.save();
    ctx.globalAlpha = Math.min(1, left);
    ctx.fillStyle = CORRECTION;
    traceAll(ctx, world, segs);
    ctx.fill();
    ctx.restore();
  }
}

function ropeMotion(seg, tick) {
  if (!seg.detached) return seg.active ? { drop: 0, alpha: 1 } : null;
  const p = ((tick - seg.cutTick) / TICK_HZ) * 1000 / ROPE_FADE_MS;
  return p > 1 ? null : { drop: p * 26, alpha: 1 - p };
}

function drawRope(ctx, seg, world) {
  const motion = ropeMotion(seg, world.tick);
  if (!motion) return;
  const y = seg.y + motion.drop;
  const trace = (color, width) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(seg.x, y - 6);
    ctx.lineTo(seg.x, y + 6);
    ctx.stroke();
  };
  ctx.save();
  ctx.globalAlpha = motion.alpha;
  trace(RIM, 8);
  trace(PALETTE.graphite, 4.2);
  ctx.strokeStyle = PALETTE.twine;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  for (let k = -5; k < 6; k += 4) {
    ctx.moveTo(seg.x - 2, y + k + 2);
    ctx.lineTo(seg.x + 2, y + k - 1);
  }
  ctx.stroke();
  ctx.restore();
}

function drawWallCaps(ctx, world) {
  const tops = new Map();
  for (const seg of world.segments) {
    if (seg.kind === 'wall' && seg.active) tops.set(seg.owner, Math.min(tops.get(seg.owner)?.y ?? Infinity, seg.y) === seg.y ? seg : tops.get(seg.owner));
  }
  for (const seg of tops.values()) {
    ctx.fillStyle = RIM;
    ctx.fillRect(seg.x - 10.6, seg.y - HALF - 5.6, 21.2, 6.6);
    ctx.fillStyle = PALETTE.graphite;
    ctx.fillRect(seg.x - 8, seg.y - HALF - 3, 16, 4);
  }
}

export function drawErasables(ctx, world, fresh) {
  drawSolids(ctx, world);
  drawPlankTops(ctx, world);
  drawWallCaps(ctx, world);
  drawFreshInk(ctx, world, fresh);
  for (const seg of world.segments) {
    if (seg.kind === 'rope') drawRope(ctx, seg, world);
    else if (seg.kind === 'doodle' && seg.active) drawDoodleSegment(ctx, seg);
  }
}

export function drawGraphiteBar(ctx, x, y, w, h) {
  if (h <= 0) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  strokeCutout(ctx);
  ctx.fillStyle = graphiteFill(ctx);
  ctx.fill();
  ctx.restore();
}
