import {
  LOCK_HALF_W,
  LOCK_HEIGHT,
  PALETTE,
  PULLEY_OFFSET_X,
  ROCK_H,
  ROCK_W,
  fromSub,
} from './rules.mjs';
import { drawSticker } from './sticker.mjs';

const TAU = Math.PI * 2;
const RIM = '#FBF4E2';

function cord(ctx, points) {
  const trace = (color, width) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.stroke();
  };
  ctx.save();
  ctx.lineJoin = 'round';
  trace('rgba(28,26,40,0.55)', 4.4);
  trace(PALETTE.twine, 2.8);
  ctx.setLineDash([2, 3]);
  trace(PALETTE.wood, 1.2);
  ctx.restore();
}

function ghostBox(ctx, theme, x, y, w, h) {
  ctx.save();
  ctx.strokeStyle = theme.trace;
  ctx.globalAlpha = 0.55;
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

function rockShape(ctx) {
  ctx.beginPath();
  ctx.moveTo(-ROCK_W / 2 + 1, -ROCK_H / 2 + 1);
  ctx.lineTo(ROCK_W / 2 - 1, -ROCK_H / 2 + 1);
  ctx.lineTo(ROCK_W / 2 - 1, ROCK_H / 2 - 7);
  ctx.lineTo(ROCK_W / 2 - 9, ROCK_H / 2 - 1);
  ctx.lineTo(-ROCK_W / 2 + 6, ROCK_H / 2 - 1);
  ctx.lineTo(-ROCK_W / 2 + 1, ROCK_H / 2 - 9);
  ctx.closePath();
}

function paintRock(ctx) {
  rockShape(ctx);
  ctx.fillStyle = PALETTE.stone;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.moveTo(-ROCK_W / 2, ROCK_H / 2);
  ctx.lineTo(-10, 4);
  ctx.lineTo(12, 9);
  ctx.lineTo(ROCK_W / 2, -5);
  ctx.lineTo(ROCK_W / 2, ROCK_H / 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(251,244,226,0.45)';
  for (let i = 0; i < 24; i += 1) ctx.fillRect(-34 + ((i * 29) % 68), -16 + ((i * 17) % 32), 1.4, 1.4);
  ctx.restore();
  ctx.strokeStyle = PALETTE.eraserStroke;
  ctx.lineWidth = 1.6;
  rockShape(ctx);
  ctx.stroke();
}

function drawRock(ctx, body, theme) {
  if (!body.landed) ghostBox(ctx, theme, body.x - ROCK_W / 2, body.targetY, ROCK_W, ROCK_H);
  const squash = body.squashTicks > 0 ? 1.08 : 1;
  drawSticker(ctx, 'rock', body.x, fromSub(body.ySub) + ROCK_H / 2, 96, (c) => {
    c.scale(squash, 2 - squash);
    paintRock(c);
  }, { rim: body.landed ? 0 : 2, lift: body.landed ? 0 : 5 });
}

function paintWheel(ctx, angle) {
  ctx.fillStyle = PALETTE.brass;
  ctx.strokeStyle = PALETTE.eraserStroke;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.rotate(angle);
  ctx.fillStyle = PALETTE.brassDark;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.arc(Math.cos((i / 4) * TAU) * 5.6, Math.sin((i / 4) * TAU) * 5.6, 1.9, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = RIM;
  ctx.beginPath();
  ctx.arc(0, 0, 2, 0, TAU);
  ctx.fill();
}

function paintWeight(ctx) {
  ctx.fillStyle = PALETTE.brass;
  ctx.strokeStyle = PALETTE.eraserStroke;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(-8, -11);
  ctx.lineTo(8, -11);
  ctx.lineTo(12, 11);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.brassDark;
  ctx.fillRect(-11, 5, 22, 5);
  ctx.fillStyle = 'rgba(251,244,226,0.6)';
  ctx.fillRect(-5, -8, 3, 11);
  ctx.stroke();
}

function drawPulley(ctx, mech, theme, time) {
  const lift = fromSub(mech.liftSub);
  const wheelY = mech.y - 144;
  const wx = mech.x + PULLEY_OFFSET_X * mech.side;
  const weightTop = mech.weightTopY + lift;
  const sway = mech.released ? 0 : Math.sin(time * 18) * 0.7;
  cord(ctx, [[mech.x, mech.y - 72 - lift], [mech.x, wheelY - 9], [wx, wheelY - 9], [wx, weightTop]]);
  if (!mech.open) ghostBox(ctx, theme, wx - 12, mech.weightTopY + 48, 24, 24);
  const angle = (lift / 48) * Math.PI * 1.8 * mech.side;
  drawSticker(ctx, 'wheel', mech.x, wheelY, 32, (c) => paintWheel(c, angle), { rim: 1.6, lift: 2 });
  drawSticker(ctx, 'wheel', wx, wheelY, 32, (c) => paintWheel(c, angle), { rim: 1.6, lift: 2 });
  drawSticker(ctx, 'weight', wx + sway, weightTop + 12, 40, paintWeight, { rim: 1.8, lift: 4 });
}

function paintLock(ctx) {
  ctx.fillStyle = PALETTE.brass;
  ctx.strokeStyle = PALETTE.eraserStroke;
  ctx.lineWidth = 2;
  ctx.fillRect(-LOCK_HALF_W, -LOCK_HEIGHT / 2, LOCK_HALF_W * 2, LOCK_HEIGHT);
  ctx.strokeRect(-LOCK_HALF_W, -LOCK_HEIGHT / 2, LOCK_HALF_W * 2, LOCK_HEIGHT);
  ctx.fillStyle = PALETTE.brassDark;
  for (const y of [-18, 0, 18]) ctx.fillRect(-LOCK_HALF_W + 1, y - 2, LOCK_HALF_W * 2 - 2, 3);
  ctx.fillStyle = PALETTE.eraserStroke;
  ctx.beginPath();
  ctx.arc(0, -8, 3.6, 0, TAU);
  ctx.fill();
  ctx.fillRect(-1.6, -7, 3.2, 10);
}

export function drawMachinery(ctx, world, theme, fx, time) {
  for (const body of world.bodies) drawRock(ctx, body, theme);
  for (const mech of world.mechanisms) {
    if (mech.type === 'pulley') drawPulley(ctx, mech, theme, time);
    else if (mech.type === 'lock' && !mech.unlocked) {
      const shake = fx.lockShake > 0 ? Math.sin(time * 60) * 3 : 0;
      drawSticker(ctx, 'lock', mech.x + shake, mech.y - LOCK_HEIGHT / 2, 64, paintLock);
    }
  }
}

function paintHouse(ctx, inkHome, bob) {
  ctx.lineWidth = 1.8;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = PALETTE.eraserStroke;
  ctx.fillStyle = '#F3DFB4';
  ctx.fillRect(-18, -6, 36, 28);
  ctx.strokeRect(-18, -6, 36, 28);
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.moveTo(-24, -5);
  ctx.lineTo(0, -27);
  ctx.lineTo(24, -5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(-13, 6, 12, 16);
  ctx.strokeRect(-13, 6, 12, 16);
  ctx.fillStyle = inkHome ? '#FCE08A' : '#BCD6D2';
  ctx.fillRect(4, 2, 10, 9);
  ctx.strokeRect(4, 2, 10, 9);
  if (!inkHome) return;
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(9, 7 + bob, 2.4, 0, TAU);
  ctx.fill();
}

export function drawHouse(ctx, x, floorY, inkHome, time, scale = 1) {
  drawSticker(ctx, 'house', x, floorY - 23 * scale, 128, (c) => {
    c.scale(scale, scale);
    paintHouse(c, inkHome, Math.sin(time * 8) * 1.5);
  });
}
