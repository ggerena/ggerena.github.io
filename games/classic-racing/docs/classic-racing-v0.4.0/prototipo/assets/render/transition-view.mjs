import {
  SCREEN_W as W, SCREEN_H as H, HORIZON_Y, arcY, wipeY, roadHalfAtY, ARC_END_Y,
} from '../transition.mjs';
import { drawLcd, drawLcdPlayer, rowMetrics } from './lcd.mjs';
import { drawEightBit, drawEightBitPlayer } from './eight-bit.mjs';
import { traceRoad } from './eight-bit-world.mjs';
import { createView } from './road-projection.mjs';
import { drawSixteenBit, drawSixteenBitPlayer } from './sixteen-bit.mjs';
import { createCoastView, project } from './coast-view.mjs';
import { drawThirtyTwoBit } from './thirty-two-bit.mjs';
import { GATE_SKINS, gateRect, drawGate } from './evolution-gate.mjs';

const CX = W / 2;
// Lowest pixel of either player car sprite on the last row; once the sweep passes it the 8-bit car is whole.
const CAR_ZONE_BOTTOM = rowMetrics(4).y + 26;
const COAST_CAR_BOTTOM = 296;

const GATES = {
  'eight-bit': {
    drawOld: drawEightBit,
    drawNew: drawSixteenBit,
    drawCar: drawEightBitPlayer,
    gate: (st, progress) => gateRect(createView(st), progress, st.reducedMotion),
    skin: GATE_SKINS.pixel,
  },
  'sixteen-bit': {
    drawOld: drawSixteenBit,
    drawNew: drawThirtyTwoBit,
    drawCar: drawSixteenBitPlayer,
    gate: (st, progress) => gateRect(createCoastView(st), progress, st.reducedMotion, project),
    skin: GATE_SKINS.metal,
  },
};

function drawArch(g, ay, T, reduced) {
  const half = roadHalfAtY(ay) + 10;
  const bandH = 13;
  const top = ay - bandH / 2;
  g.save();
  // Support posts on both sides (span the 3 lanes)
  g.fillStyle = reduced ? '#1e2a5c' : '#141a3a';
  g.fillRect(CX - half - 5, ay - 4, 5, 20);
  g.fillRect(CX + half, ay - 4, 5, 20);
  // Colored band (magenta / cyan / yellow, never white)
  const stripes = reduced ? ['#c23a8a', '#3a8fc2', '#c2a23a'] : ['#ff3ea5', '#39d7ff', '#ffe14d'];
  g.fillStyle = stripes[0];
  g.fillRect(CX - half, top, half * 2, bandH);
  g.fillStyle = stripes[1];
  g.fillRect(CX - half, top + bandH * 0.36, half * 2, bandH * 0.3);
  g.fillStyle = stripes[2];
  g.fillRect(CX - half, top + bandH - 3, half * 2, 3);
  g.fillStyle = '#0c1230';
  g.fillRect(CX - half, top, half * 2, 2);
  g.fillRect(CX - half + half * 0.33, top + 3, 2, bandH - 3);
  g.fillRect(CX + half - half * 0.33, top + 3, 2, bandH - 3);
  // Checkered pixels along the band
  for (let i = 0; i < 14; i++) {
    g.fillStyle = i % 2 === 0 ? '#101a3a' : '#ffe14d';
    g.fillRect(CX - half + 4 + i * ((half * 2 - 8) / 14), top + bandH - 6, 5, 3);
  }
  // Era label plate centered on the arch band (never overlaps the LCD banner above)
  const label = `${T.era8}`;
  g.font = '900 11px ui-monospace, monospace';
  const tw = g.measureText(label).width;
  const bh = 15;
  const bw = Math.min(half * 2 - 8, tw + 14);
  const by = ay - bh / 2;
  g.fillStyle = '#101a3a';
  g.fillRect(CX - bw / 2, by, bw, bh);
  g.strokeStyle = stripes[2];
  g.lineWidth = 2;
  g.strokeRect(CX - bw / 2 + 1, by + 1, bw - 2, bh - 2);
  g.fillStyle = stripes[2];
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, CX, by + bh / 2 + 0.5, bw - 6);
  // Small arrow hinting the crossing
  g.fillStyle = stripes[1];
  g.beginPath();
  g.moveTo(CX - 7, ay + bandH / 2 + 2);
  g.lineTo(CX + 7, ay + bandH / 2 + 2);
  g.lineTo(CX, ay + bandH / 2 + 11);
  g.closePath();
  g.fill();
  g.restore();
}

function drawSweepBand(g, wy, progress, minY) {
  // Colored horizontal sweep line, no white flash.
  const bandH = 14;
  const y = Math.max(minY, Math.min(H, wy));
  g.save();
  g.fillStyle = 'rgba(8, 12, 34, 0.55)';
  g.fillRect(0, y - bandH / 2 - 3, W, bandH + 6);
  for (let x = 0; x < W; x += 20) {
    const k = Math.floor(x / 20) + Math.floor(progress * 20);
    g.fillStyle = k % 3 === 0 ? '#ff3ea5' : k % 3 === 1 ? '#39d7ff' : '#ffe14d';
    g.fillRect(x, y - bandH / 2, 16, bandH);
  }
  g.fillStyle = '#0c1230';
  g.fillRect(0, y - bandH / 2 - 3, W, 2);
  g.fillRect(0, y + bandH / 2 + 1, W, 2);
  g.restore();
}

function drawBanner(ctx, text) {
  ctx.save();
  ctx.font = '900 15px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#102058';
  ctx.fillText(text, CX + 1, 57, W - 40);
  ctx.fillStyle = '#ffe14d';
  ctx.fillText(text, CX, 56, W - 40);
  ctx.restore();
}

function drawDimVeil(ctx, progress, wy) {
  // Reduced motion: short console power-on with a calm dim veil, no flashing.
  const alpha = (1 - progress) * 0.28;
  ctx.fillStyle = `rgba(10, 16, 44, ${alpha.toFixed(3)})`;
  ctx.fillRect(0, 0, W, wy);
  ctx.fillStyle = '#0c1230';
  ctx.fillRect(0, Math.max(0, wy - 2), W, 3);
}

export function createTransitionView(ctx, nextCanvas, nextCtx) {
  function copyClipped(trace) {
    ctx.save();
    ctx.beginPath();
    trace();
    ctx.clip();
    ctx.drawImage(nextCanvas, 0, 0);
    ctx.restore();
  }

  function announceLcd(st, { T, muted }) {
    const ay = arcY(st.transitionProgress);
    drawLcd(ctx, st, { T, muted });
    drawEightBit(nextCtx, st, { T, hidePlayer: true });
    copyClipped(() => traceRoad(ctx, ay));
    drawLcdPlayer(ctx, st);
    drawArch(ctx, ay, T, st.reducedMotion);
  }

  function announceGate(st, { T }) {
    const { drawOld, drawNew, drawCar, gate, skin } = GATES[st.era];
    drawOld(ctx, st, { T, hidePlayer: true });
    drawNew(nextCtx, st, { T, hidePlayer: true });
    const arch = gate(st, st.transitionProgress);
    copyClipped(() => ctx.rect(arch.x, arch.y, arch.w, arch.h));
    drawGate(ctx, arch, skin);
    drawCar(ctx, st);
    drawBanner(ctx, T.evolveBanner);
  }

  function wipeLcd(st, { T, muted }) {
    const wy = wipeY(st.transitionProgress);
    const playerUnrevealed = wy < CAR_ZONE_BOTTOM;
    drawLcd(ctx, st, { T, muted });
    drawEightBit(nextCtx, st, { T, hidePlayer: playerUnrevealed, goldBand: !playerUnrevealed });
    copyClipped(() => {
      ctx.rect(0, 0, W, wy);
      traceRoad(ctx, ARC_END_Y);
    });
    if (st.reducedMotion) drawDimVeil(ctx, st.transitionProgress, wy);
    else if (playerUnrevealed) drawSweepBand(ctx, wy, st.transitionProgress, HORIZON_Y);
    if (playerUnrevealed) drawLcdPlayer(ctx, st);
  }

  function wipeGate(st, { T }) {
    const { drawOld, drawNew, drawCar, gate } = GATES[st.era];
    const wy = st.transitionProgress * H;
    const playerUnrevealed = wy < COAST_CAR_BOTTOM;
    drawOld(ctx, st, { T, hidePlayer: true });
    drawNew(nextCtx, st, { T, hidePlayer: playerUnrevealed, goldBand: !playerUnrevealed });
    const arch = gate(st, 1);
    copyClipped(() => {
      ctx.rect(0, 0, W, wy);
      ctx.rect(arch.x, arch.y, arch.w, arch.h);
    });
    if (st.reducedMotion) drawDimVeil(ctx, st.transitionProgress, wy);
    else if (playerUnrevealed) drawSweepBand(ctx, wy, st.transitionProgress, 0);
    if (playerUnrevealed) drawCar(ctx, st);
  }

  return {
    renderAnnounce: (st, opts) => (st.era === 'lcd' ? announceLcd : announceGate)(st, opts),
    renderWipe: (st, opts) => (st.era === 'lcd' ? wipeLcd : wipeGate)(st, opts),
  };
}
