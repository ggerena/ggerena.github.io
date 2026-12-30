// 1995 antigravity league: hovering ships on a neon skyway over a city at dusk.
import { SCREEN_H as H } from '../transition.mjs';
import { levelProgress } from '../eras.mjs';
import { trickCue } from '../tricks.mjs';
import { HALF_M, HORIZON, anchorAt, projectFrom } from './apex-view.mjs';
import { MAT, cell, hash, near, roadSkin, sponsorWall, windows } from './apex-textures.mjs';
import { CLEAR, material, pack, rgb, texture } from './raster.mjs';
import { WIDTH, along, createPanorama, mix, noise } from './apex-sky.mjs';
import { EDGE, SIDES, gantry, mirror, panel, tower } from './apex-world.mjs';
import { box, drawMesh, facing, loft, slab } from './poly-car.mjs';
import { carpet, cloud } from './apex-fx.mjs';

const FOG = [214, 98, 128];
const MOODS = [
  { tint: [1, 0.9, 1.08], fog: FOG, reach: 0.86 },
  { tint: [0.62, 0.8, 1.2], fog: [20, 60, 110], reach: 0.8 },
];
const ink = (colors, skin) => material([colors].flat(), skin, MOODS);

const LANE_EDGES = [-0.5, 0, 0.5];

function road(u, v) {
  const x = u * 2.6 - 1.3;
  const side = Math.abs(x);
  if (side > 1.1) return v * 8 % 1 < 0.5 ? 1 : 2;
  if (side > 1.01) return 5;
  if (v < 0.5 && near(x, LANE_EDGES, 0.02)) return 4;
  if (v * 2 % 1 < 0.05) return 6;
  if (near(side, [0.25, 0.75], 0.012)) return 6;
  return cell(u, v, 64, 16) > 0.72 ? 1 : 0;
}

const ADVERTS = [['ION', 0, 3], ['PULSE', 1, 4], ['NEXUS', 2, 0], ['HALO', 0, 4]];
const GLASS = windows(8, 24, 0.24, 0.42);

const INKS = {
  wall: ink(['#1c1840', '#281c58', '#ff4fb0!', '#40f0ff!', '#ffe060!', '#6c5cc0'], texture(256, 32, sponsorWall(ADVERTS))),
  rail: ink('#ff4fb0!'),
  lamp: ink('#40f0ff!'),
  deck: ink(['#403868', '#342c58'], texture(32, 32, (u, v) => +(v * 4 % 1 < 0.1 || cell(u, v, 16, 16) > 0.7))),
  tube: ink(['#101838', '#1c2c5c', '#40f0ff!', '#ff4fb0!'], texture(32, 64, (u, v) => {
    if (u * 2 % 1 < 0.1) return 2;
    if (v > 0.2 && v < 0.25) return 3;
    return cell(u, v, 8, 16) > 0.6 ? 1 : 0;
  })),
  towers: [['#2c2058', '#40307c', '#1a1440', '#ffc860!'], ['#382460', '#54388c', '#201848', '#40f0ff!'], ['#241c50', '#382c70', '#181238', '#ff70c0!']]
    .map((colors) => ink(colors, texture(64, 128, GLASS))),
  chevron: ink(['#180c38', '#ffe060!', '#ff4fb0!'], MAT.chevron.texture),
  ring: ink('#40f0ff!'),
  ringLit: ink('#ffffff!'),
};

const curb = [[EDGE, 0, EDGE, 0.55, INKS.deck, 16, 8], [EDGE, 0.55, EDGE + 0.5, 0.75, INKS.rail, 16, 10], [EDGE + 0.5, 0.75, EDGE + 0.5, -2.4, INKS.deck, 16, 4]];

const PROFILES = {
  launch: [...mirror(curb), ...mirror([[EDGE + 1.6, 1.4, EDGE + 1.6, 4.6, INKS.wall, 64, 10], [EDGE + 1.6, 4.6, EDGE + 7, 7.6, MAT.crowd, 24, 6, 9]])],
  skyway: mirror(curb),
  towers: [...mirror(curb), ...mirror([[EDGE + 1, 1.2, EDGE + 1, 2.8, INKS.wall, 64, 10]])],
  tunnel: [...mirror([[EDGE, 0, EDGE + 1.4, 2.4, INKS.tube, 16, 9], [EDGE + 1.4, 2.4, EDGE * 0.6, 5.6, INKS.tube, 16, 9]]), [-EDGE * 0.6, 5.6, EDGE * 0.6, 5.6, INKS.tube, 16, 8]],
};

const RING_PARTS = 14;
const LIT_M = 26;

// Hoops over the road; they flare up as the ship flies through.
function hoop(slab) {
  const mat = slab.z < LIT_M ? INKS.ringLit : INKS.ring;
  const point = (i, radius) => {
    const angle = -0.35 + (i / RING_PARTS) * (Math.PI + 0.7);
    return Object.assign(projectFrom(slab.near, Math.cos(angle) * radius, 1.2 + Math.sin(angle) * radius * 0.8, 0), { l: 10 });
  };
  const [inner, outer] = [EDGE + 1, EDGE + (slab.z < LIT_M ? 1.9 : 1.5)];
  for (let i = 0; i < RING_PARTS; i++) slab.raster.quad(point(i, inner), point(i + 1, inner), point(i + 1, outer), point(i, outer), mat);
}

const PROPS = {
  launch: (slab, k) => SIDES.forEach((side) => tower(slab, side, k, INKS.towers)),
  skyway(slab, k) {
    if (k % 2) hoop(slab);
    else for (const side of SIDES) panel(slab.raster, slab.near, [side * (EDGE + 1.2) - 0.15, side * (EDGE + 1.2) + 0.15], [-3, 4.5], INKS.lamp, { light: 10 });
  },
  towers: (slab, k) => SIDES.forEach((side) => tower(slab, side, k, INKS.towers)),
};

function shuttleMesh() {
  const [body, glow] = [ink('#584890'), ink('#ffe060!')];
  return [...box(body, [-1.2, 1.2], [0, 1], [-4, 5]), ...box(body, [-3, 3], [0.2, 0.4], [-3, 0]), slab(glow, -1, 1, 0.2, 0.8, -4.05), ...box(glow, [-1.22, 1.22], [0.45, 0.6], [-3.6, 4.6])];
}
const SHUTTLE = shuttleMesh();

function drawShuttles(raster, view) {
  for (const [k, side] of [[0, -1], [1, 1]]) {
    const along = (view.clock * 0.09 + k * 0.5) % 1;
    const anchor = { ...anchorAt(view, 0), x: 0, y: 0, z: 40 + along * 90, turn: 0 };
    drawMesh(raster, SHUTTLE, anchor, side * (16 + k * 7), { lift: 13 + k * 5, yaw: side * 0.15 });
  }
}

export const SKYTRACK = {
  road: roadSkin(['#343060', '#3c386c', '#2c2854', '#2c2854', '#d8ccff!', '#ff4fb0!', '#241f48'], road, MOODS),
  profiles: PROFILES,
  props: PROPS,
  fine: {},
  landmarks: [[232, (raster, view, z) => gantry(raster, view, z, MAT.start, 6)], [1080, (raster, view, z) => gantry(raster, view, z, MAT.check, 6)]],
  chevron: INKS.chevron,
  air: drawShuttles,
};

const SKY = ['#120838', '#34145f', '#7c2478', '#e4506c', '#ffa868'].map(rgb);
const SUN = { x: 512, y: HORIZON - 26, r: 52 };

function duskColor(x, y) {
  const base = along(SKY, (y / HORIZON) ** 1.15);
  const haze = Math.max(0, noise(x, y * 7, 64) * 0.7 + noise(x, y * 7, 16) * 0.3 - 0.5) * 1.5;
  const sky = mix(base, y < 90 ? [150, 60, 150] : [255, 200, 130], Math.min(0.7, haze));
  const off = Math.hypot(x - SUN.x, y - SUN.y);
  if (off < SUN.r) return (y - SUN.y) > 0 && (y - SUN.y) % 9 < 2.5 ? sky : mix([255, 244, 170], [255, 110, 120], (y - SUN.y + SUN.r) / (2 * SUN.r));
  return mix(sky, [255, 190, 120], Math.max(0, 1 - (off - SUN.r) / 90) * 0.45);
}

function megacity(canvas) {
  for (let k = 0; k < 96; k++) {
    const x = Math.floor((k / 96) * WIDTH + hash(k, 3) * 8);
    const tall = 12 + Math.floor(hash(k, 5) ** 2.4 * 84);
    const wide = 6 + Math.floor(hash(k, 9) * 9);
    const back = tall > 40;
    canvas(x, HORIZON - tall, wide, tall + 6, back ? '#4c1f68' : '#37165a');
    canvas(x, HORIZON - tall, 1, tall + 6, '#a83c84');
    if (back) canvas(x + Math.floor(wide / 2), HORIZON - tall - 10, 1, 10, '#a83c84');
    for (let y = 4; y < tall; y += 4) if (hash(k, y) > 0.5) canvas(x + 2 + Math.floor(hash(y, k) * (wide - 4)), HORIZON - tall + y, 2, 1, k % 3 ? '#ffd070' : '#50f0ff');
  }
}

const DEEP = [FOG, [120, 44, 110], [52, 22, 84], [24, 12, 56]];
const LIGHTS = ['#ffc860', '#50f0ff', '#ff70c0'].map((color) => pack(rgb(color)));

// The city far below: haze at the horizon and street lights that twinkle.
function drawDepths(raster, clock) {
  const { width, pixels } = raster;
  for (let y = HORIZON; y < H; y++) pixels.fill(pack(along(DEEP, ((y - HORIZON) / (H - HORIZON)) * 1.6).map(Math.round)), y * width, (y + 1) * width);
  for (let k = 0; k < 170; k++) {
    const y = HORIZON + 8 + Math.floor(hash(k, 1) ** 1.6 * 136);
    const x = Math.floor(hash(k, 2) * width);
    if (hash(k, Math.floor(clock * 2 + hash(k, 4) * 3)) > 0.2) pixels.fill(LIGHTS[k % 3], y * width + x, y * width + Math.min(width, x + 1 + Math.floor((y - HORIZON) / 50)));
  }
}

export const DUSK_CITY = { panorama: createPanorama(duskColor, megacity), floor: drawDepths };

const HULL = [[0, 0.52, 0.4, 0.8], [0.6, 0.64, 0.34, 0.88], [1.6, 0.6, 0.34, 0.86], [2.8, 0.44, 0.38, 0.72], [3.9, 0.22, 0.44, 0.6], [4.7, 0.06, 0.48, 0.54]];
const CANOPY = [[1.1, 0.3, 0.84, 0.92], [1.8, 0.34, 0.82, 1.12], [2.5, 0.28, 0.74, 1], [3.1, 0.14, 0.66, 0.74]];
const GLASS_INK = ink('#203c70');
const DARK = ink('#1c1830');
const FLAME = ink('#a0ffff!');

function ship(color, trim) {
  const [paint, accent] = [ink(color), ink(trim)];
  return [
    ...loft(paint, HULL), ...loft(GLASS_INK, CANOPY), slab(DARK, -0.5, 0.5, 0.42, 0.78, -0.02), slab(FLAME, -0.3, 0.3, 0.52, 0.68, -0.04),
    ...SIDES.flatMap((side) => {
      const across = (a, b) => [side * a, side * b].sort((p, q) => p - q);
      return [
        facing(accent, [[side * 0.45, 0.62, 0.3], [side * 0.7, 0.56, 0.1], [side * 0.7, 0.56, 2.6], [side * 0.4, 0.62, 2.9]], [0, 1, -0.1]),
        ...box(paint, across(0.64, 1.04), [0.28, 0.72], [-0.2, 3.1]),
        ...box(accent, across(0.62, 1.06), [0.72, 0.77], [0.4, 2.8]),
        ...box(accent, across(0.8, 0.88), [0.72, 1.36], [-0.15, 0.6]),
        slab(DARK, ...across(0.66, 1.02), 0.3, 0.7, -0.22), slab(FLAME, ...across(0.72, 0.96), 0.38, 0.62, -0.24),
      ];
    }),
  ];
}
export const SHIPS = [ship('#f02430', '#ffffff'), ship('#f4f4ff', '#ff8c20'), ship('#ffd020', '#4030c0'), ship('#28c890', '#f4f4ff'), ship('#5064ff', '#ffe060')];

export const VECTOR_SMOKE = pack(rgb('#ff9ce0'));
const PLASMA = pack(rgb('#58e8ff'));
const CORE = pack(rgb('#f4ffff'));

export const hoverOf = ({ clock, reducedMotion }, k = 5) => 0.24 + (reducedMotion ? 0 : Math.sin(clock * 5 + k * 1.7) * 0.05);

export function drawThrust(raster, anchor, x, lift, { clock }, boosting = false) {
  const pulse = 1 + (Math.floor(clock * 24) % 2) * 0.2;
  for (const side of [-0.84, 0.84]) {
    const spot = [x + side, 0.5 + lift, -1.9];
    cloud(raster, anchor, spot, (boosting ? 0.34 : 0.21) * pulse, PLASMA);
    cloud(raster, anchor, spot, (boosting ? 0.17 : 0.1) * pulse, CORE, true);
  }
}

const FORCE = ink(['#ff2038!', '#ffd0d0!', '#ffe040!'], texture(64, 32, (u, v) => {
  if (v < 0.1 || v > 0.92 || u < 0.03 || u > 0.97) return 1;
  if ((u * 4 + v * 2) % 1 < 0.42) return 0;
  return cell(u, v, 32, 16) > 0.75 ? 2 : CLEAR;
}));
const ALARM = ink('#ff3048!', texture(32, 32, (u, v) => (Math.abs(Math.abs(u - 0.5) - Math.abs(v - 0.5)) < 0.1 ? 0 : CLEAR)));
const WALL_X = [0.5 * HALF_M, 1.06 * HALF_M];

export function drawBarrier(raster, view, item) {
  const span = WALL_X.map((x) => x * item.side).sort((a, b) => a - b);
  for (const z of [item.length, item.length / 2, 0]) panel(raster, anchorAt(view, item.z + z), span, [0, 2.7], FORCE, { light: 10 });
}

// Red crosses on the lane that is about to close.
export function drawLaneAlarm(raster, view, { sim, clock, reducedMotion }) {
  if (!sim.closed || (!reducedMotion && Math.floor(clock * 6) % 3 === 0)) return;
  const wall = sim.objects.find((item) => item.kind === 'bridge');
  if (wall && wall.z < 4) return;
  for (const z of [16, 28, 42, 58, 76]) {
    if (!wall || z < wall.z) carpet(raster, view, { x: sim.closed * 0.75 * HALF_M, half: 0.2 * HALF_M, z, length: 6, light: 9, mat: ALARM });
  }
}

const FONT = '"Arial Black", "Arial Bold", Arial, sans-serif';

function write(ctx, value, x, y, { size, color, align = 'left', max = 140 }) {
  ctx.font = `italic 900 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(3, size * 0.22);
  ctx.strokeStyle = '#180c38';
  ctx.strokeText(value, x, y, max);
  ctx.fillStyle = color;
  ctx.fillText(value, x, y, max);
}

// Slanted blocks: `lit` of `count` in one colour, the rest dimmed.
function blocks(ctx, [x, y, w, h, gap], count, lit, color) {
  for (let i = 0; i < count; i++) {
    const left = x + i * (w + gap);
    ctx.fillStyle = i < lit ? color : 'rgba(24, 12, 56, 0.6)';
    ctx.beginPath();
    ctx.moveTo(left + h * 0.35, y);
    ctx.lineTo(left + w + h * 0.35, y);
    ctx.lineTo(left + w, y + h);
    ctx.lineTo(left, y + h);
    ctx.closePath();
    ctx.fill();
  }
}

const TOP_KMH = 430;
const CUE_INK = { warning: '#ff5468', done: '#40f0ff' };

export function drawVectorHud(ctx, state, T) {
  const { sim, score, lives, pickups } = state;
  const { text: goal, share } = levelProgress(state);
  ctx.textBaseline = 'middle';
  write(ctx, T.score || 'SCORE', 12, 14, { size: 13, color: '#ff8cd0', max: 60 });
  write(ctx, String(Math.min(9999, score)), 12, 34, { size: 23, color: '#ffffff' });
  write(ctx, goal, 220, 18, { size: 24, color: '#ffe060', align: 'center' });
  blocks(ctx, [152, 34, 11, 7, 3], 10, Math.floor(share * 10), '#ffe060');
  blocks(ctx, [366, 9, 16, 12, 5], 3, lives, '#ff4fb0');
  write(ctx, `●${pickups}`, 430, 36, { size: 14, color: '#ffe060', align: 'right', max: 60 });
  write(ctx, String(Math.round(sim.speed)), 394, 284, { size: 34, color: sim.boost > 0 ? '#40f0ff' : '#ffffff', align: 'right' });
  write(ctx, 'km/h', 432, 291, { size: 12, color: '#ff8cd0', align: 'right', max: 36 });
  blocks(ctx, [306, 305, 6, 9, 3], 14, Math.round((sim.speed / TOP_KMH) * 14), sim.boost > 0 ? '#40f0ff' : '#ff4fb0');
  const cue = trickCue(state, T);
  if (cue) write(ctx, cue.text, 220, 74, { size: 26, color: cue.warning ? CUE_INK.warning : CUE_INK.done, align: 'center', max: 300 });
  else if (sim.driftShow > 0) write(ctx, `${T.drift} +${sim.driftPaid}`, 220, 74, { size: 24, color: '#ffe060', align: 'center', max: 220 });
}
