import { PALETTE } from './rules.mjs';

function limb(ctx, x0, y0, x1, y1) {
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
}

function limbsRaised(ctx, { headY }) {
  limb(ctx, 0, headY + 8, -7, headY + 1);
  limb(ctx, 0, headY + 8, 7, headY + 1);
  limb(ctx, 0, -9, -5, -1);
  limb(ctx, 0, -9, 5, -1);
}

function limbsWaiting(ctx, { headY, dir }) {
  limb(ctx, 0, headY + 8, dir * 6, headY - 2);
  limb(ctx, 0, headY + 8, -dir * 5, headY + 12);
  limb(ctx, 0, -9, -3, 0);
  limb(ctx, 0, -9, 3, 0);
}

function limbsWaving(ctx, { headY, time }) {
  const wave = Math.sin(time * 12) * 3;
  limb(ctx, 0, headY + 8, 7, headY + 1 + wave);
  limb(ctx, 0, headY + 8, -5, headY + 13);
  limb(ctx, 0, -9, -3, 0);
  limb(ctx, 0, -9, 3, 0);
}

function limbsWalking(ctx, { headY, swing }) {
  limb(ctx, 0, headY + 8, -swing, headY + 14);
  limb(ctx, 0, headY + 8, swing, headY + 14);
  limb(ctx, 0, -9, swing * 0.9, 0);
  limb(ctx, 0, -9, -swing * 0.9, 0);
}

const TINTA_LIMBS = {
  fall: limbsRaised,
  spiked: limbsRaised,
  scared: limbsRaised,
  wait: limbsWaiting,
  worried: limbsWaiting,
  home: limbsWaving,
};

function walkSwing(time) {
  return Math.floor(time * 8) % 2 === 0 ? 5 : -5;
}

function drawSquashedTinta(ctx) {
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.ellipse(0, -3, 14, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.paper;
  ctx.beginPath();
  ctx.arc(-4, -3.5, 1.5, 0, Math.PI * 2);
  ctx.arc(4, -3.5, 1.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawInkDrops(ctx) {
  ctx.fillStyle = PALETTE.ink;
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 10, -12 + Math.sin(a) * 8, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTintaScarf(ctx, headY, dir, scarfWave) {
  ctx.strokeStyle = PALETTE.inkLight;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, headY + 6);
  ctx.quadraticCurveTo(-dir * 6, headY + 8 + scarfWave, -dir * 12, headY + 6 + scarfWave);
  ctx.stroke();
}

function drawTintaEyes(ctx, headY, dir, state) {
  ctx.fillStyle = PALETTE.ink;
  const lookX = state === 'worried' ? -dir * 1.5 : dir * 1.8;
  ctx.beginPath();
  const bigEyes = state === 'fall' || state === 'spiked' || state === 'scared';
  const eyeY = state === 'scared' ? headY - 1.8 : headY - 0.5;
  ctx.arc(lookX - 1.4, eyeY, bigEyes ? 1.5 : 1.1, 0, Math.PI * 2);
  ctx.arc(lookX + 1.8, eyeY, bigEyes ? 1.5 : 1.1, 0, Math.PI * 2);
  ctx.fill();
}

function drawTintaMark(ctx, headY, dir, state, time) {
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
    drawSquashedTinta(ctx);
    ctx.restore();
    return;
  }

  if (state === 'spiked') drawInkDrops(ctx);

  const headY = ducking ? -18 : -22;
  const swing = state === 'walk' ? walkSwing(time) : 0;

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  drawTintaScarf(ctx, headY, dir, Math.sin(time * 9) * (state === 'walk' ? 2.5 : 0.8));

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, headY + 5);
  ctx.lineTo(0, -9);

  (TINTA_LIMBS[state] || limbsWalking)(ctx, { headY, dir, swing, time });
  ctx.stroke();

  ctx.fillStyle = PALETTE.paper;
  ctx.beginPath();
  ctx.arc(0, headY, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawTintaEyes(ctx, headY, dir, state);
  drawTintaMark(ctx, headY, dir, state, time);

  ctx.restore();
}
