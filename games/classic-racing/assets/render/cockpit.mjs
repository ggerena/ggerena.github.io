import { SCREEN_W as W, SCREEN_H as H } from '../transition.mjs';
import { GUTTER, mouthAhead } from '../road-gutter.mjs';

const DEG = Math.PI / 180;
const DASH_Y = 262;
const MIRROR_W = 76;
const MIRROR_H = 16;
const MIRROR_X = (W - MIRROR_W) / 2;
const MIRROR_Y = 94;
const WHEEL_X = W / 2;
const WHEEL_Y = 314;

export function cockpitMotion(state) {
  const { sim, phase, reducedMotion, clock } = state;
  const down = phase === 'crash' || (phase === 'over' && !state.won);
  const steerAngle = (sim.steer || 0) * 35 * DEG + (sim.slide || 0) * 10 * DEG;
  if (reducedMotion) return { steerAngle, leanRad: 0, bobY: 0, shakeX: 0 };
  const amp = sim.boost > 0 ? 2 : 1.1;
  return {
    steerAngle,
    leanRad: -(sim.slide || 0) * DEG,
    bobY: Math.sin(clock * 14) * amp,
    shakeX: down || sim.hurt > 0 ? Math.sin(clock * 45) * 3 : 0,
  };
}

function drawPillars(ctx, color, width, inset) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(inset + width, 0);
  ctx.lineTo(width, DASH_Y + 6);
  ctx.lineTo(0, DASH_Y + 6);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(W, 0);
  ctx.lineTo(W - inset - width, 0);
  ctx.lineTo(W - width, DASH_Y + 6);
  ctx.lineTo(W, DASH_Y + 6);
  ctx.closePath();
  ctx.fill();
}

function drawMirror(ctx, era, sim) {
  const x = MIRROR_X;
  const y = MIRROR_Y;
  const shift = Math.max(-10, Math.min(10, -(sim.steer || 0) * 8));
  ctx.save();
  ctx.fillStyle = era === 'thirty-two-bit' ? '#1c2028' : '#10141c';
  ctx.fillRect(x - 2, y - 2, MIRROR_W + 4, MIRROR_H + 4);
  if (era === 'thirty-two-bit') {
    ctx.fillStyle = '#5c8ce0';
    ctx.fillRect(x, y, MIRROR_W, 8);
    ctx.fillStyle = '#585c68';
    ctx.fillRect(x, y + 8, MIRROR_W, 8);
  } else if (era === 'sixty-four-bit') {
    ctx.fillStyle = '#74b8f0';
    ctx.fillRect(x, y, MIRROR_W, 8);
    ctx.fillStyle = '#48884c';
    ctx.fillRect(x, y + 8, MIRROR_W, 8);
    ctx.fillStyle = '#525660';
    ctx.fillRect(x + 22 + shift, y + 8, 32, 8);
  } else if (era === 'one-twenty-eight-bit') {
    ctx.fillStyle = '#181838';
    ctx.fillRect(x, y, MIRROR_W, 8);
    ctx.fillStyle = '#24223a';
    ctx.fillRect(x, y + 8, MIRROR_W, 8);
    ctx.fillStyle = '#ff48a8';
    ctx.fillRect(x + 12 + shift, y + 6, 12, 2);
    ctx.fillStyle = '#48f0ff';
    ctx.fillRect(x + 48 + shift, y + 6, 14, 2);
  } else {
    ctx.fillStyle = '#d8a46c';
    ctx.fillRect(x, y, MIRROR_W, 8);
    ctx.fillStyle = '#3c3e44';
    ctx.fillRect(x, y + 8, MIRROR_W, 8);
    ctx.fillStyle = '#f2f4f8';
    ctx.fillRect(x + 36 + shift, y + 9, 4, 6);
  }
  ctx.strokeStyle = era === 'one-twenty-eight-bit' ? '#48e8ff' : '#8a929e';
  ctx.lineWidth = 1;
  ctx.strokeRect(x - 1.5, y - 1.5, MIRROR_W + 3, MIRROR_H + 3);
  ctx.restore();
}

function drawWheelPoly(ctx, angle) {
  ctx.save();
  ctx.translate(WHEEL_X, WHEEL_Y);
  ctx.rotate(angle);
  ctx.strokeStyle = '#141820';
  ctx.lineWidth = 10;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = Math.cos(a) * 44;
    const py = Math.sin(a) * 44;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = '#d4242c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-8, -42);
  ctx.lineTo(8, -42);
  ctx.stroke();
  ctx.fillStyle = '#262c36';
  ctx.fillRect(-38, -6, 76, 10);
  ctx.fillRect(-12, -12, 24, 24);
  ctx.restore();
}

function drawWheelRound(ctx, angle, rim, accent, hub) {
  ctx.save();
  ctx.translate(WHEEL_X, WHEEL_Y);
  ctx.rotate(angle);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 44, -Math.PI / 2 - 0.16, -Math.PI / 2 + 0.16);
  ctx.stroke();
  ctx.fillStyle = hub;
  ctx.fillRect(-38, -5, 76, 9);
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDash32(ctx, sim, angle) {
  drawPillars(ctx, '#202630', 5, 10);
  ctx.fillStyle = '#3a424e';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, DASH_Y + 12);
  ctx.lineTo(44, DASH_Y);
  ctx.lineTo(W - 44, DASH_Y);
  ctx.lineTo(W, DASH_Y + 12);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#242a34';
  ctx.fillRect(48, DASH_Y + 6, W - 96, 18);
  ctx.fillStyle = '#141820';
  ctx.fillRect(0, DASH_Y + 24, W, H - DASH_Y - 24);
  ctx.fillStyle = sim.boost > 0 ? '#ffe14d' : '#e02828';
  ctx.fillRect(W / 2 - 46, DASH_Y + 11, 22, 6);
  ctx.fillStyle = '#38d868';
  ctx.fillRect(W / 2 + 24, DASH_Y + 11, 22, 6);
  drawWheelPoly(ctx, angle);
}

function drawDash64(ctx, sim, angle) {
  drawPillars(ctx, '#1b2822', 6, 12);
  ctx.fillStyle = '#26342e';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, DASH_Y + 14);
  ctx.quadraticCurveTo(W / 2, DASH_Y - 8, W, DASH_Y + 14);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#141c18';
  ctx.fillRect(72, DASH_Y + 8, W - 144, 22);
  const ratio = Math.min(1, Math.max(0, (sim.speed || 0) / 360));
  const gx = W / 2 - 78;
  const gy = DASH_Y + 22;
  ctx.strokeStyle = '#7cd89c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(gx, gy, 11, Math.PI, 0);
  ctx.stroke();
  const na = Math.PI + ratio * Math.PI;
  ctx.strokeStyle = '#ffe14d';
  ctx.beginPath();
  ctx.moveTo(gx, gy);
  ctx.lineTo(gx + Math.cos(na) * 9, gy + Math.sin(na) * 9);
  ctx.stroke();
  ctx.fillStyle = sim.boost > 0 ? '#ffe14d' : '#2f6fe0';
  ctx.fillRect(W / 2 + 54, DASH_Y + 14, 28, 7);
  drawWheelRound(ctx, angle, '#18201c', '#ffe14d', '#2f3d36');
}

function drawDash128(ctx, sim, angle) {
  drawPillars(ctx, '#14182e', 5, 11);
  ctx.strokeStyle = 'rgba(72, 232, 255, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(18, 12);
  ctx.lineTo(8, DASH_Y);
  ctx.moveTo(W - 18, 12);
  ctx.lineTo(W - 8, DASH_Y);
  ctx.stroke();

  ctx.fillStyle = '#181c2e';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, DASH_Y + 10);
  ctx.lineTo(36, DASH_Y);
  ctx.lineTo(W - 36, DASH_Y);
  ctx.lineTo(W, DASH_Y + 10);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0c1020';
  ctx.fillRect(58, DASH_Y + 6, W - 116, 20);
  const leds = Math.round(Math.min(1, Math.max(0, (sim.speed || 0) / 360)) * 10);
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i < leds ? (i > 7 ? '#ff48a8' : '#48e8ff') : '#262c44';
    ctx.fillRect(W / 2 - 58 + i * 12, DASH_Y + 12, 8, 6);
  }
  drawWheelRound(ctx, angle, '#101424', '#48e8ff', '#242a44');
}

function drawDashHd(ctx, sim, angle, reducedMotion) {
  drawPillars(ctx, 'rgba(20, 22, 26, 0.9)', 4, 8);
  if (sim.boost > 0 && !reducedMotion) {
    ctx.fillStyle = 'rgba(255, 226, 168, 0.12)';
    ctx.fillRect(0, 0, 14, DASH_Y);
    ctx.fillRect(W - 14, 0, 14, DASH_Y);
  }
  ctx.fillStyle = '#1b1d22';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, DASH_Y + 12);
  ctx.quadraticCurveTo(W / 2, DASH_Y - 4, W, DASH_Y + 12);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0e1014';
  ctx.fillRect(W / 2 - 56, DASH_Y + 8, 112, 18);
  ctx.strokeStyle = '#3d424c';
  ctx.lineWidth = 1;
  ctx.strokeRect(W / 2 - 55.5, DASH_Y + 8.5, 111, 17);
  ctx.fillStyle = sim.boost > 0 ? '#ffd87a' : '#eef1f5';
  ctx.font = '700 10px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${Math.round(sim.speed || 0)} KM/H`, W / 2, DASH_Y + 17);
  drawWheelRound(ctx, angle, '#121418', '#e0a868', '#252830');
}

const CABINS = { oval: 'thirty-two-bit', antigrav: 'one-twenty-eight-bit', touge: 'one-twenty-eight-bit', street: 'one-twenty-eight-bit', summit: 'sixty-four-bit' };

function drawGutterSlots(ctx, sim) {
  const mouth = mouthAhead(sim);
  const side = sim.gutterSide || mouth?.side;
  if (!side) return;
  for (let k = 0; k < GUTTER.SLOTS; k++) {
    const x = side < 0 ? 14 + k * 24 : W - 34 - k * 24;
    ctx.fillStyle = '#091327';
    ctx.fillRect(x - 2, DASH_Y - 12, 24, 14);
    ctx.fillStyle = k < sim.gutterSlots ? '#ffdb62' : mouth?.shut ? '#5c6672' : '#beebe7';
    ctx.fillRect(x, DASH_Y - (k < sim.gutterSlots ? 10 : 6), 20, k < sim.gutterSlots ? 10 : 4);
  }
}

export function drawCockpit(ctx, state, level) {
  const era = CABINS[level] || level;
  const { steerAngle, bobY, shakeX } = cockpitMotion(state);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();
  ctx.translate(shakeX, bobY);
  drawMirror(ctx, era, state.sim);
  if (era === 'thirty-two-bit') drawDash32(ctx, state.sim, steerAngle);
  else if (era === 'sixty-four-bit') drawDash64(ctx, state.sim, steerAngle);
  else if (era === 'one-twenty-eight-bit') drawDash128(ctx, state.sim, steerAngle);
  else drawDashHd(ctx, state.sim, steerAngle, state.reducedMotion);
  drawGutterSlots(ctx, state.sim);
  ctx.restore();
}
