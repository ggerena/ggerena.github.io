// Polygon levels (1993-1995): circuit, chase camera, sliding car and scoreboard.
import { SCREEN_W as W, SCREEN_H as H } from '../transition.mjs';
import { APEX_CFG, OVAL_CFG, ANTIGRAV_CFG, createRoad, curveNow } from '../road-sim.mjs';
import { hurtYaw } from '../road-hits.mjs';
import { blinksOut, shake } from './eight-bit.mjs';
import { isBraking } from './sixteen-bit.mjs';
import { createRaster } from './raster.mjs';
import { FAR, anchorAt, createApexView, isCockpitView, lateralOf } from './apex-view.mjs';
import { cockpitMotion, drawCockpit } from './cockpit.mjs';
import { BAY, drawBackdrop } from './apex-sky.mjs';
import { RIDGE, drawWorld, isWarm } from './apex-world.mjs';
import { RIVALS, STOCK_RIVALS, crush, drawMesh, drawShadow } from './poly-car.mjs';
import { swayOf, wheelsOf } from './car-weight.mjs';
import { HERO, STOCK_HERO } from './hero-car.mjs';
import { drawCoin, drawPad, drawSparks, drawTyreSmoke, drawArrivalLine } from './apex-fx.mjs';
import { OVAL_BOARD, RIDGE_BOARD, drawApexHud } from './apex-hud.mjs';
import { LAGOON, SPEEDWAY, drawSlipstream } from './apex-oval.mjs';
import { DUSK_CITY, SHIPS, SKYTRACK, VECTOR_SMOKE, drawBarrier, drawLaneAlarm, drawThrust, drawVectorHud, hoverOf } from './apex-antigrav.mjs';

const raster = createRaster(W, H);
let surface = null;
let overlay = null;

// soft: largest roll and dive of the body; turn: how much the tail follows the wheel and the slide; bent: body shown while it is dented.
// scale: size of every car of the level.
// bank: how much the camera leans into a curve; hover: height of the car over the road; under/behind: extra layers of the level.
const RIDGE_LEVEL = { era: 'thirty-two-bit', cfg: APEX_CFG, backdrop: BAY, scenery: RIDGE, hero: HERO, rivals: RIVALS, scale: 0.88, bank: 0, soft: [0.13, 0.05], turn: [0.09, 0.16], hud: (ctx, state, T) => drawApexHud(ctx, state, T, RIDGE_BOARD) };
const OVAL_LEVEL = {
  era: 'oval', cfg: OVAL_CFG, backdrop: LAGOON, scenery: SPEEDWAY, hero: STOCK_HERO, bent: STOCK_HERO.map(crush), rivals: STOCK_RIVALS, bank: 0.06, soft: [0.13, 0.065],
  under: drawSlipstream, hud: (ctx, state, T) => drawApexHud(ctx, state, T, OVAL_BOARD),
};
const ANTIGRAV_LEVEL = {
  era: 'antigrav', cfg: ANTIGRAV_CFG, backdrop: DUSK_CITY, scenery: SKYTRACK, hero: [SHIPS[0], SHIPS[0]], rivals: SHIPS.slice(1), bank: 0.09,
  hover: hoverOf, behind: drawThrust, under: drawLaneAlarm, smoke: VECTOR_SMOKE, hud: drawVectorHud,
};

const DRAW = {
  car(view, item, x, { rivals, hover, behind, scale }, state) {
    const anchor = anchorAt(view, item.z);
    const lift = hover ? hover(state, item.color) : 0;
    drawShadow(raster, anchor, x, 0, scale);
    drawMesh(raster, rivals[(item.color || 0) % rivals.length], anchor, x, { warm: isWarm(view, item.z), lift, scale });
    behind?.(raster, anchor, x, lift, state);
  },
  coin: (view, item, x) => drawCoin(raster, view, item, x, isWarm(view, item.z)),
  pad: (view, item, x) => drawPad(raster, view, item, x),
  bridge: (view, item, x, level, state) => drawBarrier(raster, view, item, state),
};

function drawTraffic(view, state, level) {
  const { sim } = state;
  const seen = sim.objects.filter((item) => DRAW[item.kind] && item.z > -4.5 && item.z < FAR - 10);
  for (const item of seen.sort((a, b) => b.z - a.z)) DRAW[item.kind](view, item, lateralOf(sim, item.x || 0), level, state);
}

function headingOf({ sim, reducedMotion }, [steer, slide] = [0.13, 0.52]) {
  return sim.steer * steer + sim.slide * slide + (reducedMotion ? 0 : hurtYaw(sim));
}

export function poseOf(state, { hover, soft }) {
  const { steer, slide, boost } = state.sim;
  if (hover && state.reducedMotion) return { roll: 0, pitch: 0 };
  if (hover) return { roll: -steer * 0.2 - slide * 0.16, pitch: boost > 0 ? 0.03 : 0 };
  return { ...swayOf(state, soft), wheels: wheelsOf(state) };
}

function drawHero(view, state, level, down = false, yaw = headingOf(state, level.turn)) {
  const { sim } = state;
  const { hero, bent, hover, behind, scale } = level;
  const anchor = anchorAt(view, 0);
  const lift = shake(state) * 0.02 + (hover ? hover(state) : 0);
  const body = bent && sim.dent > 0 ? bent : hero;
  drawMesh(raster, body[+(down || isBraking(sim))], anchor, lateralOf(sim), { ...poseOf(state, level), yaw, lift, scale, warm: isWarm(view, 0) });
  if (!down) behind?.(raster, anchor, lateralOf(sim), lift, state, sim.boost > 0);
}

function drawPlayer(view, state, level) {
  const { sim } = state;
  const down = state.phase === 'crash' || (state.phase === 'over' && !state.won);
  if (!down && blinksOut(state)) return;
  const anchor = anchorAt(view, 0);
  const x = lateralOf(sim);
  const yaw = headingOf(state, level.turn);
  drawShadow(raster, anchor, x, yaw, level.scale);
  drawHero(view, state, level, down, yaw);
  if (down) return;
  if (sim.sparks > 0) drawSparks(raster, anchor, x, state);
  if (sim.puff > 0) drawTyreSmoke(raster, anchor, x, state, level.smoke);
}

function renderLevel(level, state, { hidePlayer = false, goldBand = false } = {}) {
  const view = createApexView(state, level.cfg);
  raster.clear();
  drawBackdrop(raster, view, level.backdrop);
  drawWorld(raster, view, state.sim, level.scenery);
  if (goldBand && !state.reducedMotion) drawArrivalLine(raster, view);
  if (state.sim.cfg === level.cfg) level.under?.(raster, view, state);
  drawTraffic(view, state, level);
  if (!hidePlayer && !view.cockpit) drawPlayer(view, state, level);
  return raster;
}

const createSurface = () => Object.assign(document.createElement('canvas'), { width: W, height: H });

function paintInto(canvas) {
  const bytes = new Uint8ClampedArray(raster.pixels.buffer);
  canvas.getContext('2d').putImageData(new ImageData(bytes, W, H), 0, 0);
  return canvas;
}

function toSurface() {
  if (typeof document === 'undefined') return null;
  surface ||= createSurface();
  return paintInto(surface);
}

function drawPlayerOf(level, ctx, state) {
  if (typeof document === 'undefined') return;
  overlay ||= createSurface();
  raster.clear();
  raster.pixels.fill(0);
  drawHero(createApexView(state, level.cfg), state, level);
  ctx.drawImage(paintInto(overlay), 0, 0);
}

const LEAN = 0.04;

function leanOf(state, { cfg, bank }, cockpit) {
  if (state.reducedMotion) return 0;
  const turn = bank && state.sim.cfg === cfg ? curveNow(state.sim) * bank : 0;
  return (cockpit ? cockpitMotion(state).leanRad : -state.sim.slide * LEAN) - turn;
}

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

function drawLevel(level, ctx, state, { T = {}, hidePlayer = false, goldBand = false } = {}) {
  const cockpit = isCockpitView(state);
  renderLevel(level, state, { hidePlayer: hidePlayer || cockpit, goldBand });
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  present(ctx, leanOf(state, level, cockpit));
  if (state.sim.boost > 0 && !state.reducedMotion) drawStreaks(ctx, state.clock);
  if (cockpit) drawCockpit(ctx, state, level.era);
  level.hud(ctx, state, T);
  ctx.restore();
}

const POSTCARD = { phase: 'play', clock: 0, crashT: 0, blinkPhase: 0, reducedMotion: true };

function drawIconOf(level, ctx, x, y, size) {
  renderLevel(level, { ...POSTCARD, era: level.era, sim: createRoad(level.cfg) });
  const image = toSurface();
  ctx.save();
  if (image) ctx.drawImage(image, 146, 172, 148, 148, x, y, size, size);
  ctx.strokeStyle = '#c8d0dc';
  ctx.lineWidth = Math.max(2, size * 0.04);
  ctx.strokeRect(x + 1, y + 1, size - 2, size - 2);
  ctx.restore();
}

// render paints the whole scene and returns the raster, so it can be checked without a browser.
const createLevel = (level) => ({
  cfg: level.cfg,
  render: (state, opts) => renderLevel(level, state, opts),
  draw: (ctx, state, opts) => drawLevel(level, ctx, state, opts),
  drawPlayer: (ctx, state) => drawPlayerOf(level, ctx, state),
  drawIcon: (ctx, x, y, size) => drawIconOf(level, ctx, x, y, size),
});

const RIDGE_ERA = createLevel(RIDGE_LEVEL);
export const { render: renderCircuit, draw: drawThirtyTwoBit, drawPlayer: drawThirtyTwoBitPlayer, drawIcon: drawThirtyTwoBitIcon } = RIDGE_ERA;
export const SPEED_OVAL = createLevel(OVAL_LEVEL);
export const ANTIGRAVITY = createLevel(ANTIGRAV_LEVEL);
