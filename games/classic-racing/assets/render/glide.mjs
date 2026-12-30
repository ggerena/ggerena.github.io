import { SCREEN_W as W, SCREEN_H as H } from '../transition.mjs';
import { hurtYaw } from '../road-hits.mjs';
import { blinksOut, shake } from './eight-bit.mjs';
import { isBraking } from './sixteen-bit.mjs';
import { FAR, anchorAt, createApexView, isCockpitView, lateralOf } from './apex-view.mjs';
import { drawCockpit } from './cockpit.mjs';
import { blit, fade } from './bakery.mjs';
import { drawHero, drawRival, placerOf, rivalPose } from './glide-cars.mjs';
import { puffOf, swayOf, wheelsOf } from './car-weight.mjs';
import { MEADOW_THEME } from './glide-meadow.mjs';
import { NEON_THEME } from './glide-rain.mjs';
import { GOLDEN_THEME } from './glide-themes.mjs';
import { tubesOf } from './glide-tunnel.mjs';
import { TAIL_Z, drawShadow, drawTrails, spotAt } from './glide-ground.mjs';
import { TOUGE_THEME } from './glide-touge.mjs';
import { STREET_THEME } from './glide-street.mjs';
import { SUMMIT_THEME } from './glide-summit.mjs';
import { drawLine, drawPad, drawRoad, fogAt, inkAt, quad, sceneAt, slabsOf, sliceAt, wall, EDGE } from './glide-road.mjs';
import {
  blast, bloom, boostFlames, drawRain, drawSky, flare, glitter, headLights, lensFlare, mirrorSky, speedLines, spray, streak, tailLights, tyreSmoke, underglow, wallSparks, wetGlow, dust,
} from './glide-fx.mjs';
import { drawAnalogHud, drawArcHud, drawFloatingHud, drawStreetHud, drawSummitHud, drawTougeHud, readout } from './glide-hud.mjs';

const SPOT = 12;
const CAM_BACK = 7;
const FLASH_M = 34;
const DRAG = 0.22;

function drawArt(ctx, { art, h, wide, flip = 1 }, spot, mirrored) {
  const height = h * spot.m;
  const width = (wide || h * art.aspect) * spot.m;
  ctx.save();
  ctx.translate(spot.x, spot.y);
  ctx.scale(flip, mirrored ? -1 : 1);
  blit(ctx, art, -width / 2, -height, width, height);
  ctx.restore();
}

function drawFlank(ctx, view, theme, { x, h, wide, block }, z) {
  const face = x - Math.sign(x) * (wide / 2);
  const [near, far] = [sliceAt(view, z), sliceAt(view, z + block)];
  wall(ctx, near, far, [face, 0, h], inkAt(theme, x < 0 ? [30, 34, 70] : [16, 18, 44], z));
  for (let y = 4; y < h - 1; y += 4) wall(ctx, near, far, [face, y, y + 0.45], inkAt(theme, y % 12 ? [96, 84, 110] : [255, 190, 110], z));
}

function drawProp(ctx, view, theme, { z, prop }, mirrored) {
  const slice = sliceAt(view, z);
  const spot = { x: slice.x + prop.x * slice.m, y: slice.y, m: slice.m };
  const seen = Math.min(1, (FAR - z) / 40) * (1 - fogAt(theme, z) * 0.75);
  ctx.globalAlpha = seen * (mirrored ? 0.3 : 1);
  if (prop.block && !mirrored) drawFlank(ctx, view, theme, prop, z);
  drawArt(ctx, prop, spot, mirrored);
  ctx.globalAlpha = 1;
  if (prop.flash && !mirrored && z > 0 && z < FLASH_M) flare(ctx, { x: spot.x, y: spot.y - prop.h * spot.m * 0.88 }, prop.h * spot.m, 0.32 * (1 - z / FLASH_M));
  if (mirrored && prop.light) streak(ctx, { x: spot.x - prop.flip * spot.m * 1.1, y: spot.y }, prop.h * spot.m * seen);
}

const isWet = (view, theme, z) => theme.wet && !sceneAt(view, theme, z).tube;

function propsOf(view, theme) {
  const list = [];
  for (let k = Math.ceil((view.scroll - 4) / SPOT); k * SPOT - view.scroll < FAR; k++) {
    const z = k * SPOT - view.scroll;
    const scene = sceneAt(view, theme, z);
    for (const prop of scene.props(k, scene !== sceneAt(view, theme, z - SPOT))) list.push({ z: z + 0.01, prop });
  }
  return [...list.reverse(), ...(theme.marks?.(view) || [])];
}

function drawRails(ctx, view, theme, slabs) {
  if (!theme.rail) return;
  for (const { near, far } of slabs) {
    const [face, top, at = EDGE + 0.3] = sceneAt(view, theme, near.z + 0.01).rail || theme.rail;
    for (const x of [-at, at]) {
      wall(ctx, near, far, [x, 0.25, 0.8], inkAt(theme, face, near.z));
      wall(ctx, near, far, [x, 0.72, 0.84], inkAt(theme, top, near.z));
    }
  }
}

const facing = (view, z, x) => anchorAt(view, z).turn - Math.atan((x - view.camX) / Math.max(3, z + (view.camBack ?? CAM_BACK)));

const DRAW = {
  car(ctx, { view, theme }, item, x) {
    const spot = spotAt(view, item.z, x);
    const { rivals } = theme.cars;
    const car = rivals[(item.color || 0) % rivals.length];
    const pose = rivalPose(item, facing(view, item.z, x), item.z + view.camBack);
    const place = placerOf(spot, pose, pose.from);
    const alpha = Math.min(1, (FAR - item.z) / 60);
    if (isWet(view, theme, item.z)) drawRival(ctx, car, { ...spot, y: spot.y + 0.5 * spot.m }, pose, { alpha: 0.2 * alpha, flip: -0.8 });
    drawShadow(ctx, place, car.floor, theme.shade);
    if (theme.halo) underglow(ctx, spot, theme.halo.rivals[(item.color || 0) % theme.halo.rivals.length]);
    drawRival(ctx, car, spot, pose, { alpha });
    if (theme.night) tailLights(ctx, car.lamps.map((lamp) => place(lamp)), { alpha: 0.55 * alpha, size: 0.5 });
  },
};

function drawObjects(ctx, scene, props, sim) {
  const items = sim.objects.filter((item) => DRAW[item.kind] && item.z > -4 && item.z < FAR - 10);
  const list = [...props, ...items.map((item) => ({ z: item.z, item }))].sort((a, b) => b.z - a.z);
  for (const entry of list) {
    if (entry.paint) entry.paint(ctx, scene);
    else if (entry.prop) drawProp(ctx, scene.view, scene.theme, entry, false);
    else DRAW[entry.item.kind](ctx, scene, entry.item, lateralOf(sim, entry.item.x));
  }
}

const isDown = ({ phase, won }) => phase === 'crash' || (phase === 'over' && !won);
const isWreck = (state) => isDown(state) && !state.sim.cfg.HIT;

function spinOf(state) {
  if (state.reducedMotion) return 0;
  return isWreck(state) ? Math.sin((1.25 - state.crashT) * 6) * 1.13 : hurtYaw(state.sim);
}

function drawLamps(ctx, lamps, { view, theme }, { sim, reducedMotion }, x) {
  const braking = isBraking(sim);
  if (!theme.night && !braking) return;
  if (isWet(view, theme, 0)) wetGlow(ctx, lamps, spotAt(view, TAIL_Z, x).y);
  tailLights(ctx, lamps, { alpha: braking ? 0.95 : 0.45 });
  if (!theme.night || theme.calm || reducedMotion || sim.boost <= 0) return;
  drawTrails(ctx, view, lamps, { x, drag: lateralOf(sim, sim.vx || 0) * DRAG, alpha: 0.5 });
}

function drawExhaust(ctx, spot, { view, theme }, state, pipes) {
  const { sim } = state;
  if (sim.boost > 0 && !theme.calm) boostFlames(ctx, pipes, state.reducedMotion ? 0 : state.clock, theme.flame);
  if (isWreck(state)) {
    blast(ctx, spot, state);
    return;
  }
  if (sim.sparks > 0) wallSparks(ctx, spot, state);
  if (theme.rain && isWet(view, theme, 0)) spray(ctx, spot, state);
  if (theme.dust) dust(ctx, spot, state, theme.dust);
  if (sim.puff > 0) tyreSmoke(ctx, spot, state, puffOf(state) * (theme.night ? 0.4 : 1));
}

function drawPlayer(ctx, scene, state) {
  const { view, theme } = scene;
  const { sim } = state;
  if (!isDown(state) && blinksOut(state)) return;
  const x = lateralOf(sim);
  const spot = spotAt(view, 0, x);
  spot.y += shake(state) * 0.5;
  const yaw = facing(view, 0, x) + sim.steer * 0.13 + sim.slide * 0.46 + spinOf(state);
  const { hero } = theme.cars;
  const pose = { ...swayOf(state, theme.soft), yaw, wheels: wheelsOf(state) };
  const place = placerOf(spot, pose);
  drawShadow(ctx, place, hero.floor, theme.shade);
  if (theme.beam) headLights(ctx, spot, theme.beam);
  if (theme.halo) underglow(ctx, spot, theme.halo.hero);
  drawHero(ctx, hero, spot, pose, isBraking(sim));
  drawLamps(ctx, hero.lamps.map((lamp) => place(lamp)), scene, state, x);
  drawExhaust(ctx, spot, scene, state, hero.pipes.map((pipe) => place(pipe)));
}

function drawGround(ctx, { view, theme, dry }, slabs, props) {
  drawRoad(ctx, view, theme, slabs);
  if (!dry) mirrorSky(ctx, view, theme, slabs);
  glitter(ctx, view, theme, slabs);
  for (const entry of props) if (isWet(view, theme, entry.z)) drawProp(ctx, view, theme, entry, true);
  drawRails(ctx, view, theme, slabs);
}

function drawWorld(ctx, theme, state, { hidePlayer, goldBand }) {
  const view = { ...createApexView(state, theme.cfg), moving: !state.reducedMotion };
  const scene = { view, theme, dry: !!sceneAt(view, theme, 0).tube };
  const slabs = slabsOf(view);
  const props = propsOf(view, theme);
  drawSky(ctx, view, theme);
  drawGround(ctx, scene, slabs, props);
  theme.paint?.(ctx, view, state);
  if (goldBand && !state.reducedMotion) drawLine(ctx, view);
  for (const item of state.sim.objects) if (item.kind === 'pad' && item.z > -4) drawPad(ctx, view, lateralOf(state.sim, item.x), item);
  drawObjects(ctx, scene, [...props, ...tubesOf(scene, slabs)], state.sim);
  if (!hidePlayer && !view.cockpit) drawPlayer(ctx, scene, state);
  if (theme.rain && !scene.dry) drawRain(ctx, state, theme.rain);
  if (state.sim.boost > 0 && !theme.calm && !state.reducedMotion) speedLines(ctx, state.clock);
  bloom(ctx, theme.bloom);
  lensFlare(ctx, view, theme);
  if (view.cockpit) drawCockpit(ctx, state, state.era);
}

function drawIcon(ctx, theme, [x, y, size]) {
  ctx.save();
  ctx.fillStyle = fade(ctx, [0, y, 0, y + size], [[0, `rgb(${theme.fog})`], [0.6, `rgb(${theme.fog})`], [0.62, `rgb(${theme.road})`], [1, `rgb(${theme.road})`]]);
  ctx.fillRect(x, y, size, size);
  quad(ctx, [x, y + size, x, y + size * 0.62, x + size * 0.3, y + size * 0.62, x + size * 0.02, y + size], `rgb(${theme.ground})`);
  drawHero(ctx, theme.cars.hero, { x: x + size / 2, y: y + size * 0.76, m: size * 0.36 }, { yaw: 0.36 });
  ctx.strokeStyle = '#f4f6fa';
  ctx.lineWidth = Math.max(2, size * 0.04);
  ctx.strokeRect(x + 1, y + 1, size - 2, size - 2);
  ctx.restore();
}

function createEra(theme, drawHud) {
  return {
    theme,
    draw(ctx, state, { T = {}, hidePlayer = false, goldBand = false } = {}) {
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.clip();
      drawWorld(ctx, theme, state, { hidePlayer, goldBand });
      ctx.textBaseline = 'middle';
      drawHud(ctx, readout(state, T));
      ctx.restore();
    },
    drawPlayer(ctx, state) {
      if (isCockpitView(state)) return;
      drawPlayer(ctx, { view: createApexView(state, theme.cfg), theme }, state);
    },
    drawIcon: (ctx, x, y, size) => drawIcon(ctx, theme, [x, y, size]),
  };
}

export const SIXTY_FOUR = createEra(MEADOW_THEME, drawAnalogHud);
export const ONE_TWENTY_EIGHT = createEra(NEON_THEME, drawArcHud);
export const TOUGE_NIGHT = createEra(TOUGE_THEME, drawTougeHud);
export const STREET_RACE = createEra(STREET_THEME, drawStreetHud);
export const SUMMIT_CIRCUIT = createEra(SUMMIT_THEME, drawSummitHud);
export const MODERN_HD = createEra(GOLDEN_THEME, drawFloatingHud);
