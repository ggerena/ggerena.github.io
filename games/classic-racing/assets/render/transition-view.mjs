import { SCREEN_W as W, SCREEN_H as H, TRANSITION, clamp01 } from '../transition.mjs';
import { CRT, MONACO, topdownGate } from './topdown.mjs';
import { RALLY } from './maze.mjs';
import { drawNight, nightView } from './night.mjs';
import { drawHandheld, screenAt } from './handheld.mjs';
import { drawTurbo, drawTurboPlayer } from './turbo.mjs';
import { drawEightBit, drawEightBitPlayer } from './eight-bit.mjs';
import { createView } from './road-projection.mjs';
import { drawSixteenBit, drawSixteenBitPlayer } from './sixteen-bit.mjs';
import { createCoastView, project } from './coast-view.mjs';
import { ANTIGRAVITY, SPEED_OVAL, drawThirtyTwoBit, drawThirtyTwoBitPlayer } from './thirty-two-bit.mjs';
import { createApexView } from './apex-view.mjs';
import { sliceAt } from './glide-road.mjs';
import { SIXTY_FOUR, ONE_TWENTY_EIGHT, TOUGE_NIGHT, STREET_RACE, SUMMIT_CIRCUIT, MODERN_HD } from './glide.mjs';
import { GATE_SKINS, gateRect, drawGate } from './evolution-gate.mjs';

const CX = W / 2;
const COAST_CAR_BOTTOM = 296;
const ZOOM_SHARE = 0.8;
const FADE_FROM = 0.4;
const PALE = 0.5;
const smooth = (t) => clamp01(t) ** 2 * (3 - 2 * clamp01(t));
const BURST_Y = 190;

function groundGate(cfg) {
  const onRoad = (view, z) => {
    const { x, y, m } = sliceAt(view, z);
    return { x, y, half: m * 5.4 };
  };
  return (st, progress) => gateRect(createApexView(st, cfg), progress, st.reducedMotion, onRoad);
}

const bitGate = (st, progress) => gateRect(createView(st), progress, st.reducedMotion);

const GATES = {
  crt: { drawOld: CRT.draw, drawNew: drawNight, drawCar: CRT.drawPlayer, gate: topdownGate, skin: GATE_SKINS.night },
  night: {
    drawOld: drawNight,
    drawNew: MONACO.draw,
    drawCar: () => {},
    gate: (st, progress) => gateRect(nightView(st), progress, st.reducedMotion),
    skin: GATE_SKINS.monaco,
  },
  monaco: { drawOld: MONACO.draw, drawNew: RALLY.draw, drawCar: MONACO.drawPlayer, gate: topdownGate, skin: GATE_SKINS.rally },
  turbo: { drawOld: drawTurbo, drawNew: drawEightBit, drawCar: drawTurboPlayer, gate: bitGate, skin: GATE_SKINS.bits },
  'eight-bit': { drawOld: drawEightBit, drawNew: drawSixteenBit, drawCar: drawEightBitPlayer, gate: bitGate, skin: GATE_SKINS.pixel },
  'sixteen-bit': {
    drawOld: drawSixteenBit,
    drawNew: drawThirtyTwoBit,
    drawCar: drawSixteenBitPlayer,
    gate: (st, progress) => gateRect(createCoastView(st), progress, st.reducedMotion, project),
    skin: GATE_SKINS.metal,
  },
  'thirty-two-bit': {
    drawOld: drawThirtyTwoBit,
    drawNew: SPEED_OVAL.draw,
    drawCar: drawThirtyTwoBitPlayer,
    gate: groundGate(),
    skin: GATE_SKINS.oval,
  },
  oval: { drawOld: SPEED_OVAL.draw, drawNew: ANTIGRAVITY.draw, drawCar: SPEED_OVAL.drawPlayer, gate: groundGate(SPEED_OVAL.cfg), skin: GATE_SKINS.antigrav },
  antigrav: { drawOld: ANTIGRAVITY.draw, drawNew: SIXTY_FOUR.draw, drawCar: ANTIGRAVITY.drawPlayer, gate: groundGate(ANTIGRAVITY.cfg), skin: GATE_SKINS.meadow },
  'sixty-four-bit': {
    drawOld: SIXTY_FOUR.draw,
    drawNew: ONE_TWENTY_EIGHT.draw,
    drawCar: SIXTY_FOUR.drawPlayer,
    gate: groundGate(SIXTY_FOUR.theme.cfg),
    skin: GATE_SKINS.neon,
  },
  'one-twenty-eight-bit': {
    drawOld: ONE_TWENTY_EIGHT.draw,
    drawNew: TOUGE_NIGHT.draw,
    drawCar: ONE_TWENTY_EIGHT.drawPlayer,
    gate: groundGate(ONE_TWENTY_EIGHT.theme.cfg),
    skin: GATE_SKINS.touge,
  },
  touge: { drawOld: TOUGE_NIGHT.draw, drawNew: STREET_RACE.draw, drawCar: TOUGE_NIGHT.drawPlayer, gate: groundGate(TOUGE_NIGHT.theme.cfg), skin: GATE_SKINS.street },
  street: { drawOld: STREET_RACE.draw, drawNew: SUMMIT_CIRCUIT.draw, drawCar: STREET_RACE.drawPlayer, gate: groundGate(STREET_RACE.theme.cfg), skin: GATE_SKINS.summit },
  summit: { drawOld: SUMMIT_CIRCUIT.draw, drawNew: MODERN_HD.draw, drawCar: SUMMIT_CIRCUIT.drawPlayer, gate: groundGate(SUMMIT_CIRCUIT.theme.cfg), skin: GATE_SKINS.golden },
};

const SWEEP = ['#ff3ea5', '#39d7ff', '#ffe14d'];
const RAYS = 12;

// Speed lines that shoot outwards from the car during the first instant of the wipe.
function drawBurst(g, { transitionT, reducedMotion }) {
  const t = (transitionT * 1000) / TRANSITION.BURST_MS;
  if (reducedMotion || t >= 1) return;
  g.save();
  g.globalAlpha = 1 - t * t;
  g.lineWidth = 5 - t * 3;
  for (let i = 0; i < RAYS; i++) {
    const angle = ((i + 0.5) / RAYS) * Math.PI * 2;
    const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
    const from = 50 + t * 170;
    g.strokeStyle = SWEEP[i % 3];
    g.beginPath();
    g.moveTo(CX + dx * from, BURST_Y + dy * from);
    g.lineTo(CX + dx * (from + 90), BURST_Y + dy * (from + 90));
    g.stroke();
  }
  g.restore();
}

function drawSweepBand(g, wy, progress, minY) {
  // Colored horizontal sweep line, no white flash.
  const bandH = 24;
  const y = Math.max(minY, Math.min(H, wy));
  g.save();
  g.fillStyle = 'rgba(8, 12, 34, 0.55)';
  g.fillRect(0, y - bandH / 2 - 3, W, bandH + 6);
  for (let x = 0; x < W; x += 20) {
    const k = Math.floor(x / 20) + Math.floor(progress * 20);
    g.fillStyle = SWEEP[k % 3];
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
    ctx.drawImage(nextCanvas, 0, 0, W, H);
    ctx.restore();
  }

  function announceHandheld(st, { T, muted }) {
    drawHandheld(ctx, st, { T, muted });
  }

  // The maze pales towards the ink of the LCD, so the handheld takes over without a jump.
  function drawPalingMaze(g, st, { T }, share) {
    RALLY.draw(g, st, { T });
    g.fillStyle = `rgba(178, 191, 155, ${(share * PALE).toFixed(3)})`;
    g.fillRect(0, 0, W, H);
  }

  function announceMaze(st, opts) {
    drawPalingMaze(ctx, st, opts, smooth(st.transitionProgress));
    ctx.fillStyle = '#080c28';
    ctx.fillRect(CX - 90, 42, 180, 28);
    drawBanner(ctx, opts.T.evolveBanner);
  }

  function announceGate(st, { T }) {
    const { drawOld, drawNew, drawCar, gate, skin } = GATES[st.era];
    drawOld(ctx, st, { T, hidePlayer: true });
    drawNew(nextCtx, st, { T, hidePlayer: true });
    const arch = gate(st, st.transitionProgress);
    const hole = arch.clip || arch;
    copyClipped(() => ctx.rect(hole.x, hole.y, hole.w, hole.h));
    drawGate(ctx, arch, skin);
    drawCar(ctx, st);
    drawBanner(ctx, T.evolveBanner);
  }

  function zoom(t) {
    const { x, y, w, h } = screenAt(t);
    ctx.drawImage(nextCanvas, x, y, w, h);
  }

  const settled = (progress) => Math.min(1, progress / ZOOM_SHARE);

  function wipeIntoHandheld(st, opts) {
    drawHandheld(ctx, st, opts);
    drawPalingMaze(nextCtx, st, opts, 1);
    ctx.save();
    ctx.globalAlpha = 1 - smooth((st.transitionProgress - FADE_FROM) / (1 - FADE_FROM));
    zoom(st.reducedMotion ? 1 : smooth(settled(st.transitionProgress)));
    ctx.restore();
  }

  function wipeOutOfHandheld(st, { T, muted }) {
    drawHandheld(ctx, st, { T, muted });
    drawTurbo(nextCtx, st, { T });
    zoom(st.reducedMotion ? 0 : 1 - settled(st.transitionProgress));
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

  const ANNOUNCES = { rally: announceMaze, lcd: announceHandheld };
  const WIPES = { rally: wipeIntoHandheld, lcd: wipeOutOfHandheld };

  return {
    renderAnnounce: (st, opts) => (ANNOUNCES[st.era] || announceGate)(st, opts),
    renderWipe(st, opts) {
      (WIPES[st.era] || wipeGate)(st, opts);
      if (st.era !== 'rally') drawBurst(ctx, st);
    },
  };
}
