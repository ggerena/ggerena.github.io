// 32-bit era: polygon circuit, chase camera, drifting car and metal scoreboard.
import { SCREEN_W as W, SCREEN_H as H } from '../transition.mjs';
import { blinksOut, shake } from './eight-bit.mjs';
import { isBraking } from './sixteen-bit.mjs';
import { createRaster } from './raster.mjs';
import { FAR, anchorAt, createApexView, lateralOf } from './apex-view.mjs';
import { drawBackdrop } from './apex-sky.mjs';
import { drawWorld, isWarm } from './apex-world.mjs';
import { HERO, RIVALS, drawMesh, drawShadow } from './poly-car.mjs';
import { drawBlast, drawCoin, drawPad, drawSparks, drawTyreSmoke, drawArrivalLine } from './apex-fx.mjs';
import { drawApexHud } from './apex-hud.mjs';

const raster = createRaster(W, H);
let surface = null;

const DRAW = {
  car(view, item, x) {
    const anchor = anchorAt(view, item.z);
    drawShadow(raster, anchor, x);
    drawMesh(raster, RIVALS[(item.color || 0) % RIVALS.length], anchor, x, { warm: isWarm(view, item.z) });
  },
  coin: (view, item, x) => drawCoin(raster, view, item, x, isWarm(view, item.z)),
  pad: (view, item, x) => drawPad(raster, view, item, x),
};

function drawTraffic(view, sim) {
  const seen = sim.objects.filter((item) => item.z > -4.5 && item.z < FAR - 10);
  for (const item of seen.sort((a, b) => b.z - a.z)) DRAW[item.kind](view, item, lateralOf(sim, item.x));
}

const SPIN = 5;

function headingOf(state) {
  const { sim, phase, crashT, reducedMotion } = state;
  if (phase !== 'play' && !state.won) return reducedMotion ? 0.5 : Math.max(0, 1.25 - crashT) * SPIN;
  return sim.steer * 0.13 + sim.slide * 0.52;
}

function drawPlayer(view, state) {
  const { sim } = state;
  const down = state.phase === 'crash' || (state.phase === 'over' && !state.won);
  if (!down && blinksOut(state)) return;
  const anchor = anchorAt(view, 0);
  const x = lateralOf(sim);
  const yaw = headingOf(state);
  drawShadow(raster, anchor, x, yaw);
  drawMesh(raster, HERO[+(down || isBraking(sim))], anchor, x, {
    yaw, roll: -sim.steer * 0.025 - sim.slide * 0.05, pitch: sim.boost > 0 ? 0.03 : 0, lift: shake(state) * 0.02, warm: isWarm(view, 0),
  });
  if (down) drawBlast(raster, anchor, x, state);
  else if (sim.skid) drawTyreSmoke(raster, anchor, x, state);
  if (sim.drift) drawSparks(raster, anchor, x, state);
}

// Paints the whole scene and returns the raster, so it can be checked without a browser.
export function renderCircuit(state, { hidePlayer = false, goldBand = false } = {}) {
  const view = createApexView(state);
  raster.clear();
  drawBackdrop(raster, view);
  drawWorld(raster, view, state.sim);
  if (goldBand && !state.reducedMotion) drawArrivalLine(raster, view);
  drawTraffic(view, state.sim);
  if (!hidePlayer) drawPlayer(view, state);
  return raster;
}

function toSurface() {
  if (typeof document === 'undefined') return null;
  if (!surface) {
    surface = Object.assign(document.createElement('canvas'), { width: W, height: H });
  }
  const bytes = new Uint8ClampedArray(raster.pixels.buffer);
  surface.getContext('2d').putImageData(new ImageData(bytes, W, H), 0, 0);
  return surface;
}

const LEAN = 0.04;

function present(ctx, lean) {
  const image = toSurface();
  if (!image) return;
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(lean);
  const zoom = 1 + Math.abs(lean) * 1.5;
  ctx.scale(zoom, zoom);
  ctx.drawImage(image, -W / 2, -H / 2);
  ctx.restore();
}

const STREAKS = [0.1, 0.32, 0.6, 0.86, 2.3, 2.6, 2.85, 3.05];

function drawStreaks(ctx, clock) {
  ctx.strokeStyle = 'rgba(236, 246, 255, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  STREAKS.forEach((angle, i) => {
    const from = 120 + ((clock * 700 + i * 53) % 110);
    ctx.moveTo(W / 2 + Math.cos(angle) * from, 172 + Math.sin(angle) * from * 0.8);
    ctx.lineTo(W / 2 + Math.cos(angle) * (from + 46), 172 + Math.sin(angle) * (from + 46) * 0.8);
  });
  ctx.stroke();
}

export function drawThirtyTwoBit(ctx, state, { T = {}, hidePlayer = false, goldBand = false } = {}) {
  renderCircuit(state, { hidePlayer, goldBand });
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  present(ctx, state.reducedMotion ? 0 : -state.sim.slide * LEAN);
  if (state.sim.boost > 0 && !state.reducedMotion) drawStreaks(ctx, state.clock);
  drawApexHud(ctx, state, T);
  ctx.restore();
}

const POSTCARD = { era: 'thirty-two-bit', phase: 'play', clock: 0, crashT: 0, blinkPhase: 0, reducedMotion: true };

export function drawThirtyTwoBitIcon(ctx, x, y, size, sim) {
  renderCircuit({ ...POSTCARD, sim });
  const image = toSurface();
  ctx.save();
  if (image) ctx.drawImage(image, 146, 172, 148, 148, x, y, size, size);
  ctx.strokeStyle = '#c8d0dc';
  ctx.lineWidth = Math.max(2, size * 0.04);
  ctx.strokeRect(x + 1, y + 1, size - 2, size - 2);
  ctx.restore();
}
