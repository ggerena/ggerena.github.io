import { drawGoma, drawPencil, drawPencilSignature, drawSacapuntas, drawTinta } from './characters.mjs';
import { drawEffects } from './effects.mjs';
import {
  BRIDGE_W,
  DOG_TRACK_MAX_X,
  DOG_TRACK_MIN_X,
  ERASER_RADIUS,
  LOCK_HALF_W,
  LOCK_HEIGHT,
  LOGICAL_H,
  LOGICAL_W,
  PALETTE,
  PULLEY_OFFSET_X,
  REDRAW_WARN_TICKS,
  ROCK_H,
  ROCK_W,
  ROPE_FADE_MS,
  ROWS,
  SEG_SIZE,
  TICK_HZ,
  createRng,
  fromSub,
} from './rules.mjs';

let paperCanvas = null;

function buildPaperTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = LOGICAL_W;
  c.height = LOGICAL_H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

  const rng = createRng(20261219);
  ctx.fillStyle = 'rgba(231, 224, 202, 0.35)';
  for (let i = 0; i < 420; i += 1) {
    ctx.fillRect(rng() * LOGICAL_W, rng() * LOGICAL_H, 1.4, 1.4);
  }

  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  for (let x = 24; x < LOGICAL_W; x += 24) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, LOGICAL_H);
  }
  for (let y = 24; y < LOGICAL_H; y += 24) {
    ctx.moveTo(0, y);
    ctx.lineTo(LOGICAL_W, y);
  }
  ctx.stroke();

  ctx.strokeStyle = PALETTE.margin;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(28, 0);
  ctx.lineTo(28, LOGICAL_H);
  ctx.stroke();

  for (let y = 78; y < LOGICAL_H; y += 96) {
    ctx.fillStyle = PALETTE.desk;
    ctx.beginPath();
    ctx.arc(13, y, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.paperShadow;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  return c;
}

function drawHouse(ctx, x, y, inkHome, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#F7F1DC';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.fillRect(-20, -28, 36, 28);
  ctx.strokeRect(-20, -28, 36, 28);

  ctx.fillStyle = '#D97B6C';
  ctx.beginPath();
  ctx.moveTo(-25, -27);
  ctx.lineTo(-2, -48);
  ctx.lineTo(21, -27);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(-10, -16, 12, 16);
  ctx.strokeRect(-10, -16, 12, 16);

  ctx.fillStyle = inkHome ? '#FCE48B' : '#BFD7E8';
  ctx.fillRect(5, -22, 8, 8);
  ctx.strokeRect(5, -22, 8, 8);

  if (inkHome) {
    const bob = Math.sin(time * 8) * 1.5;
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.arc(9, -18 + bob, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRowsAndMargins(ctx, world) {
  ctx.save();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';

  for (let r = 0; r < ROWS.length; r += 1) {
    const row = ROWS[r];
    const cutouts = [];
    for (const b of world.bodies) {
      if (b.row === r) cutouts.push([b.x - ROCK_W / 2, b.x + ROCK_W / 2]);
    }
    for (const br of world.bridges) {
      if (br.row === r) cutouts.push([br.x - BRIDGE_W / 2, br.x + BRIDGE_W / 2]);
    }
    cutouts.sort((a, b) => a[0] - b[0]);

    let cursor = 36;
    const end = 354;
    ctx.beginPath();
    for (const [l, ri] of cutouts) {
      if (l > cursor) {
        ctx.moveTo(cursor, row.y);
        ctx.lineTo(l, row.y);
      }
      cursor = Math.max(cursor, ri);
    }
    if (cursor < end) {
      ctx.moveTo(cursor, row.y);
      ctx.lineTo(end, row.y);
    }
    ctx.stroke();
  }

  ctx.strokeStyle = PALETTE.inkLight;
  ctx.lineWidth = 2;
  const drawLadder = (x, y0, y1) => {
    ctx.beginPath();
    ctx.moveTo(x - 4, y0);
    ctx.lineTo(x - 4, y1);
    ctx.moveTo(x + 4, y0);
    ctx.lineTo(x + 4, y1);
    for (let y = y0 + 14; y < y1; y += 16) {
      ctx.moveTo(x - 4, y);
      ctx.lineTo(x + 4, y);
    }
    ctx.stroke();
  };
  drawLadder(348, ROWS[0].y, ROWS[1].y);
  drawLadder(42, ROWS[1].y, ROWS[2].y);

  drawHouse(ctx, 356, ROWS[2].y, world.status === 'won', world.tick / TICK_HZ);
  ctx.restore();
}

function drawGraphiteRect(ctx, x, y, w, h, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = PALETTE.graphite;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.graphiteSoft;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let d = 2; d < w + h; d += 5) {
    ctx.moveTo(x + Math.min(w, d), y + Math.max(0, d - w));
    ctx.lineTo(x + Math.max(0, d - h), y + Math.min(h, d));
  }
  ctx.stroke();
  ctx.strokeStyle = PALETTE.eraserStroke;
  ctx.lineWidth = 1.1;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

function drawRopeSegment(ctx, seg, world) {
  if (!seg.active && !seg.detached) return;
  let drop = 0;
  let alpha = 1;
  if (seg.detached) {
    const elapsedMs = ((world.tick - seg.cutTick) / TICK_HZ) * 1000;
    if (elapsedMs > ROPE_FADE_MS) return;
    const p = elapsedMs / ROPE_FADE_MS;
    drop = p * 26;
    alpha = 1 - p;
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = PALETTE.graphite;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(seg.x - 1.5, seg.y - 6 + drop);
  ctx.lineTo(seg.x + 1.5, seg.y + drop);
  ctx.lineTo(seg.x - 1.5, seg.y + 6 + drop);
  ctx.stroke();
  ctx.restore();
}

function drawWallsAndRopes(ctx, world) {
  for (const seg of world.segments) {
    if (seg.kind === 'rope') {
      drawRopeSegment(ctx, seg, world);
      continue;
    }
    if (!seg.active) continue;
    if (seg.kind === 'wall' || seg.kind === 'redraw' || seg.kind === 'kennel') {
      drawGraphiteRect(ctx, seg.x - SEG_SIZE / 2, seg.y - SEG_SIZE / 2, SEG_SIZE, SEG_SIZE);
    } else if (seg.kind === 'pulleyWall') {
      const mech = world.mechanisms.find((m) => m.id === seg.owner);
      const lift = mech ? fromSub(mech.liftSub) : 0;
      drawGraphiteRect(ctx, seg.x - SEG_SIZE / 2, seg.y - lift - SEG_SIZE / 2, SEG_SIZE, SEG_SIZE);
    } else if (seg.kind === 'bridge') {
      drawGraphiteRect(ctx, seg.x - SEG_SIZE / 2, seg.y - SEG_SIZE / 2, SEG_SIZE, SEG_SIZE - 2);
    } else if (seg.kind === 'spike') {
      const baseY = ROWS[seg.row].y;
      ctx.save();
      ctx.fillStyle = PALETTE.graphite;
      ctx.strokeStyle = PALETTE.eraserStroke;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(seg.x - 10, baseY);
      ctx.lineTo(seg.x, baseY - 24);
      ctx.lineTo(seg.x + 10, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PALETTE.danger;
      ctx.beginPath();
      ctx.moveTo(seg.x - 4, baseY - 14);
      ctx.lineTo(seg.x, baseY - 24);
      ctx.lineTo(seg.x + 4, baseY - 14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = PALETTE.paper;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(seg.x, baseY - 24, 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  for (const br of world.bridges) {
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(br.x - BRIDGE_W / 2 - 4, br.y - 2, 6, 8);
    ctx.fillRect(br.x + BRIDGE_W / 2 - 2, br.y - 2, 6, 8);
  }
}

function drawWallCaps(ctx, world) {
  const seen = new Set();
  for (const seg of world.segments) {
    if ((seg.kind !== 'wall' && seg.kind !== 'redraw') || seen.has(seg.owner)) continue;
    seen.add(seg.owner);
    const siblings = world.segments.filter((s) => s.owner === seg.owner);
    const topY = Math.min(...siblings.map((s) => s.y)) - SEG_SIZE / 2;
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(seg.x - 8, topY - 4, 16, 4);
  }
}

function drawMechanisms(ctx, world, fx, time) {
  for (const body of world.bodies) {
    const yTop = fromSub(body.ySub);
    ctx.save();
    ctx.strokeStyle = PALETTE.inkLight;
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.2;
    ctx.strokeRect(body.x - ROCK_W / 2, body.targetY, ROCK_W, ROCK_H);
    ctx.beginPath();
    ctx.moveTo(body.x - ROCK_W / 2, body.startY);
    ctx.lineTo(body.x - ROCK_W / 2, body.targetY);
    ctx.moveTo(body.x + ROCK_W / 2, body.startY);
    ctx.lineTo(body.x + ROCK_W / 2, body.targetY);
    ctx.stroke();
    ctx.restore();

    const sq = body.squashTicks > 0 ? 1.08 : 1;
    ctx.save();
    ctx.translate(body.x, yTop + body.h / 2);
    ctx.scale(sq, 2 - sq);
    ctx.fillStyle = PALETTE.graphiteSoft;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.2;
    ctx.fillRect(-body.w / 2, -body.h / 2, body.w, body.h);
    ctx.strokeRect(-body.w / 2, -body.h / 2, body.w, body.h);
    ctx.restore();
  }

  for (const mech of world.mechanisms) {
    if (mech.type === 'pulley') {
      const lift = fromSub(mech.liftSub);
      const wheelY = mech.y - 144;
      const wx = mech.x + PULLEY_OFFSET_X * mech.side;
      const weightTop = mech.weightTopY + lift;

      ctx.save();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(mech.x, wheelY);
      ctx.lineTo(wx, wheelY);
      ctx.moveTo(mech.x, wheelY);
      ctx.lineTo(mech.x, mech.y - 72 - lift);
      ctx.stroke();

      ctx.strokeStyle = PALETTE.inkLight;
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(wx - 12, mech.weightTopY, 24, 72);
      ctx.setLineDash([]);

      const drawWheel = (cx) => {
        ctx.save();
        ctx.translate(cx, wheelY);
        ctx.rotate((lift / 48) * Math.PI * 1.8 * mech.side);
        ctx.fillStyle = PALETTE.metal;
        ctx.strokeStyle = PALETTE.eraserStroke;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.lineTo(6, 0);
        ctx.moveTo(0, -6);
        ctx.lineTo(0, 6);
        ctx.stroke();
        ctx.restore();
      };
      drawWheel(mech.x);
      drawWheel(wx);

      const tremble = !mech.released ? Math.sin(time * 18) * 0.7 : 0;
      ctx.fillStyle = PALETTE.metal;
      ctx.strokeStyle = PALETTE.eraserStroke;
      ctx.lineWidth = 1.8;
      ctx.fillRect(wx - 12 + tremble, weightTop, 24, 24);
      ctx.strokeRect(wx - 12 + tremble, weightTop, 24, 24);
      ctx.fillStyle = PALETTE.eraserStroke;
      ctx.beginPath();
      ctx.arc(wx - 8 + tremble, weightTop + 4, 1.5, 0, Math.PI * 2);
      ctx.arc(wx + 8 + tremble, weightTop + 4, 1.5, 0, Math.PI * 2);
      ctx.restore();
    } else if (mech.type === 'redraw') {
      const topY = mech.y - 72;
      drawPencilSignature(ctx, mech.x + 18, topY - 4, 0.7);
      for (let i = 0; i < mech.maxCharges; i += 1) {
        ctx.fillStyle = i < mech.charges ? PALETTE.danger : PALETTE.paperShadow;
        ctx.strokeStyle = PALETTE.eraserStroke;
        ctx.lineWidth = 1;
        ctx.fillRect(mech.x - 10 + i * 11, topY - 16, 8, 8);
        ctx.strokeRect(mech.x - 10 + i * 11, topY - 16, 8, 8);
      }
      if (mech.warningTicks > 0) {
        const p = mech.warningTicks / REDRAW_WARN_TICKS;
        ctx.save();
        ctx.strokeStyle = PALETTE.danger;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(mech.x - 7, mech.y - 72, 14, 72);
        ctx.fillStyle = 'rgba(200,60,54,0.18)';
        ctx.fillRect(mech.x - 7, mech.y - 72 * p, 14, 72 * p);
        ctx.restore();
      }
    } else if (mech.type === 'kennel') {
      ctx.save();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(DOG_TRACK_MIN_X, mech.y);
      ctx.lineTo(DOG_TRACK_MAX_X, mech.y);
      ctx.stroke();
      ctx.fillStyle = 'rgba(201,144,93,0.22)';
      ctx.fillRect(54, mech.y - 48, 66, 48);
      ctx.strokeStyle = PALETTE.wood;
      ctx.lineWidth = 3;
      ctx.strokeRect(54, mech.y - 48, 66, 48);
      ctx.restore();
    } else if (mech.type === 'lock' && !mech.unlocked) {
      const shake = fx.lockShake > 0 ? Math.sin(time * 60) * 3 : 0;
      ctx.save();
      ctx.translate(mech.x + shake, mech.y);
      ctx.fillStyle = PALETTE.metal;
      ctx.strokeStyle = PALETTE.eraserStroke;
      ctx.lineWidth = 2;
      ctx.fillRect(-LOCK_HALF_W, -LOCK_HEIGHT, LOCK_HALF_W * 2, LOCK_HEIGHT);
      ctx.strokeRect(-LOCK_HALF_W, -LOCK_HEIGHT, LOCK_HALF_W * 2, LOCK_HEIGHT);
      ctx.fillStyle = PALETTE.eraserStroke;
      for (const ry of [-42, -26, -10]) {
        ctx.beginPath();
        ctx.arc(-6, ry, 1.4, 0, Math.PI * 2);
        ctx.arc(6, ry, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = PALETTE.pencil;
      ctx.fillRect(-3, -32, 6, 12);
      ctx.strokeRect(-3, -32, 6, 12);
      ctx.restore();
    }
  }
}

function drawPointerGuide(ctx, world, pointerState, time) {
  if (!pointerState || (!pointerState.active && !pointerState.hover)) return;
  const { x, y, rawY, isTouch, active } = pointerState;
  ctx.save();
  if (isTouch && active && rawY !== undefined) {
    ctx.strokeStyle = 'rgba(33,76,128,0.32)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, rawY);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(33,76,128,0.12)';
    ctx.beginPath();
    ctx.arc(x, rawY, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = active ? PALETTE.danger : 'rgba(33,76,128,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, ERASER_RADIUS, 0, Math.PI * 2);
  ctx.stroke();

  if (active) {
    drawGoma(ctx, x, y - 4, {
      remaining: world.remaining,
      budget: world.budget,
      tiltDeg: -10,
      erasing: true,
      time,
      scale: 0.72,
    });
  }
  ctx.restore();
}

function drawFirstLevelHint(ctx, world, pointerState, time) {
  if (world.levelId !== 1 || world.erasedCount > 0 || (pointerState && pointerState.everTouched)) return;
  const phase = (time % 2.2) / 2.2;
  const gx = 174;
  const gy = 144 + Math.sin(phase * Math.PI * 2) * 8;
  ctx.save();
  ctx.strokeStyle = PALETTE.danger;
  ctx.lineWidth = 1.8;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.arc(gx, 144, ERASER_RADIUS + 2 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(237,137,154,0.5)';
  ctx.beginPath();
  ctx.arc(gx, gy + 26, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPageCornerTurn(ctx, fx) {
  if (fx.pageTurn <= 0) return;
  const s = fx.pageTurn * 90;
  ctx.save();
  ctx.fillStyle = PALETTE.paperShadow;
  ctx.beginPath();
  ctx.moveTo(LOGICAL_W, LOGICAL_H - s);
  ctx.lineTo(LOGICAL_W - s, LOGICAL_H);
  ctx.lineTo(LOGICAL_W, LOGICAL_H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#F0E9D4';
  ctx.beginPath();
  ctx.moveTo(LOGICAL_W, LOGICAL_H - s);
  ctx.lineTo(LOGICAL_W - s, LOGICAL_H);
  ctx.lineTo(LOGICAL_W - s * 0.45, LOGICAL_H - s * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function renderWorld(ctx, world, fx, pointerState, time) {
  if (!paperCanvas) paperCanvas = buildPaperTexture();

  ctx.save();
  if (fx.shakeTime > 0 && !fx.reducedMotion) {
    const a = fx.shakeAmp * (fx.shakeTime / 0.18);
    ctx.translate(Math.sin(time * 70) * a, Math.cos(time * 55) * a);
  }

  if (paperCanvas) {
    ctx.drawImage(paperCanvas, 0, 0);
  } else {
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
  }

  drawRowsAndMargins(ctx, world);
  drawMechanisms(ctx, world, fx, time);
  drawWallsAndRopes(ctx, world);
  drawWallCaps(ctx, world);

function isInkUnderTunnel(world, inkX) {
  for (let i = 0; i < world.mechanisms.length; i += 1) {
    const m = world.mechanisms[i];
    if (m.row !== world.ink.row) continue;
    if (world.tunnelsUsed.has(m.id) && Math.abs(inkX - m.x) <= 18) return true;
  }
  return false;
}

function getPencilRenderPos(world) {
  const activeRedraw = world.mechanisms.find((m) => m.type === 'redraw' && (m.warningTicks > 0 || world.pencil.actionTicks > 0));
  if (activeRedraw) {
    return {
      x: Math.min(352, activeRedraw.x + 36),
      y: Math.max(84, activeRedraw.y - 36),
      angle: -46,
      mood: activeRedraw.warningTicks > 0 ? 'ready' : world.pencil.mood,
    };
  }
  const reacted = (world.levelId === 1 && world.tunnelsUsed.size > 0) || (world.levelId === 4 && world.cutRopeOwners.size > 0);
  return {
    x: fromSub(world.pencil.xSub),
    y: world.pencil.y,
    angle: reacted ? -32 : -24,
    mood: reacted ? 'nervous' : world.pencil.mood,
  };
}

  if (world.dog) {
    drawSacapuntas(ctx, fromSub(world.dog.x), world.dog.y, { phase: world.dog.phase, time });
    drawPencil(ctx, fromSub(world.pencil.xSub), world.pencil.y - 12, {
      length: world.pencil.length,
      angleDeg: world.pencil.escaping ? -8 : -18,
      mood: world.pencil.mood,
      sharpened: world.pencil.sharpened,
      time,
      scale: 0.8,
    });
  } else {
    const p = getPencilRenderPos(world);
    drawPencil(ctx, p.x, p.y, {
      length: world.pencil.length,
      angleDeg: p.angle,
      mood: p.mood,
      time,
      scale: 0.72,
    });
  }

  const inkX = fromSub(world.ink.x);
  const inkY = fromSub(world.ink.y);
  drawTinta(ctx, inkX, inkY, {
    dir: world.ink.direction,
    state: world.status === 'won' ? 'home' : world.ink.state,
    time,
    ducking: world.ink.state === 'walk' && isInkUnderTunnel(world, inkX),
  });

  if (world.status === 'lost' || (!pointerState?.active && world.levelId !== 0)) {
    drawGoma(ctx, 72, 558, {
      remaining: world.remaining,
      budget: world.budget,
      mood: world.status === 'lost' ? 'grumpy' : world.remaining < world.budget * 0.25 ? 'worried' : 'calm',
      mustache: world.status === 'lost' ? fx.mustacheProgress : 0,
      time,
      scale: 0.9,
    });
  }

  drawFirstLevelHint(ctx, world, pointerState, time);
  drawEffects(ctx, fx);
  drawPointerGuide(ctx, world, pointerState, time);
  drawPageCornerTurn(ctx, fx);
  ctx.restore();
}

export function renderTitleScene(ctx, time) {
  if (!paperCanvas) paperCanvas = buildPaperTexture();
  if (paperCanvas) ctx.drawImage(paperCanvas, 0, 0);
  else {
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
  }

  const cycle = (time % 4) / 4;
  const lineLen = cycle < 0.45 ? (cycle / 0.45) * 90 : cycle < 0.75 ? 90 : (1 - (cycle - 0.75) / 0.25) * 90;

  ctx.save();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(46, 370);
  ctx.lineTo(344, 370);
  ctx.stroke();

  if (lineLen > 2) {
    drawGraphiteRect(ctx, 195 - 6, 370 - lineLen, 12, lineLen);
  }

  const gomaX = cycle > 0.65 && cycle < 0.92 ? 150 + Math.sin(((cycle - 0.65) / 0.27) * Math.PI) * 32 : 95;
  drawGoma(ctx, gomaX, 342, {
    remaining: 1,
    budget: 1,
    armsCrossed: cycle < 0.62,
    erasing: cycle >= 0.65 && cycle < 0.92,
    tiltDeg: cycle >= 0.65 && cycle < 0.92 ? -10 : 0,
    time,
    scale: 1.05,
  });

  drawPencil(ctx, 305, 315, {
    length: 92,
    angleDeg: cycle < 0.45 ? -145 : -120,
    mood: cycle > 0.7 ? 'surprised' : 'smug',
    time,
    scale: 0.95,
  });

  const tintaX = cycle < 0.45 ? 130 + cycle * 95 : cycle < 0.78 ? 172 : 172 + (cycle - 0.78) * 320;
  drawTinta(ctx, Math.min(310, tintaX), 370, {
    dir: 1,
    state: cycle >= 0.45 && cycle < 0.78 ? 'wait' : 'walk',
    time,
  });
  ctx.restore();
}
