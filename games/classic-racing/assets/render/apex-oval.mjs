// 1994 superspeedway: banked curves, packed grandstands, a carved cliff, a lagoon with palms, a big wheel and an airship.
import { HALF_M, HORIZON, anchorAt, lateralOf } from './apex-view.mjs';
import { drawCatCliff } from './cat-cliff.mjs';
import { CROWD_INKS, MAT, board, cell, hash, near, roadSkin, sponsorWall, tarmac } from './apex-textures.mjs';
import { CLEAR, material, rgb, texture } from './raster.mjs';
import { along, createPanorama, cumulus, drawSea, headland, mix, noise } from './apex-sky.mjs';
import { EDGE, gantry, palmTree, panel } from './apex-world.mjs';
import { box, drawMesh, facing } from './poly-car.mjs';
import { carpet } from './apex-fx.mjs';

const LANE_EDGES = [-0.5, 0, 0.5];

function road(u, v) {
  const x = u * 2.6 - 1.3;
  const side = Math.abs(x);
  if (side > 1.12) return cell(u, v, 128, 16) > 0.6 ? 8 : 7;
  if (side > 1.02) return x < 0 ? 5 : v * 4 % 1 < 0.5 ? 6 : 4;
  if (near(side, [0.985], 0.017)) return x < 0 ? 5 : 4;
  if (v < 0.4 && near(x, LANE_EDGES, 0.018)) return 4;
  return tarmac(x, v, u);
}
const OVAL_ROAD = roadSkin(['#74787e', '#82868c', '#666a72', '#52565e', '#f8f8f0', '#ffd018', '#1c50e0', '#a8a49c', '#98948c'], road);

const ADVERTS = [['SPEED', 0, 4], ['PISTON', 3, 1], ['OVAL 94', 4, 0], ['NITRO', 1, 3]];
const grass = (inks) => material(inks, texture(64, 64, (u, v) => {
  const tuft = cell(u, v, 64, 64) * 0.7 + cell(u, v, 8, 8) * 0.3;
  return (u < 0.5 ? 0 : 1) + (tuft > 0.62 ? 2 : 0);
}));

function garage(u, v) {
  if (v < 0.2) return 1;
  if (v < 0.28) return 2;
  const x = u * 4 % 1;
  if (x < 0.1) return 0;
  return v > 0.42 ? 3 + (cell(u, v, 16, 4) > 0.7) : 0;
}

function stripes(u, v) {
  if (v > 0.16 && v < 0.4) return 1;
  if (v > 0.56 && v < 0.8) return 2;
  return 0;
}

const INKS = {
  stripes: material(['#f8f8f8', '#e01820', '#1040c8'], texture(8, 32, stripes)),
  lucky: material(['#e01820', '#ffe040!', '#f8f8f8'], board('777')),
  wall: material(['#f8f8f8', '#e01820', '#f8f8f8', '#ffd018', '#1040c8', '#8c9098'], texture(256, 32, sponsorWall(ADVERTS))),
  grass: grass(['#3c9c30', '#48ac38', '#349028', '#54b840']),
  fence: material(['#d8e0ec'], texture(32, 16, (u, v) => (v < 0.12 || (u * 16 + v * 8) % 2 < 0.35 || (u * 16 - v * 8 + 16) % 2 < 0.35 ? 0 : CLEAR))),
  garage: material(['#f0f0f4', '#e01820', '#ffffff', '#283040', '#5c7088'], texture(128, 32, garage)),
  fans: material(CROWD_INKS, texture(32, 32, (u, v) => (v < 0.2 + hash(Math.floor(u * 8), 3) * 0.3 ? CLEAR : Math.floor(cell(u, v, 16, 12) * 8)))),
  flag: material(['#f8f8f8', '#101018'], texture(16, 16, (u, v) => (Math.floor(u * 4) + Math.floor(v * 4)) % 2)),
  tent: material(['#f8f8f8', '#e02028'], texture(32, 32, (u, v) => (v < 0.55 && Math.abs(u - 0.5) > v * 0.9 ? CLEAR : +(u * 8 % 1 < 0.5)))),
  roof: material(['#e8f0f8']),
  spoke: material(['#f8f8ff']),
  cabins: ['#e02028', '#ffc818', '#28a0f0', '#30b848'].map((ink) => material([ink])),
  hull: material(['#f8f8ff']),
  band: material(['#e01820']),
};

const outerWall = [[EDGE, 0, EDGE, 1.2, INKS.wall, 64, 9], [EDGE + 0.02, 1.2, EDGE + 0.02, 2.3, INKS.fence, 8, 9]];

const PROFILES = {
  stands: [
    ...outerWall,
    [EDGE + 2, 1.4, EDGE + 11, 7.6, MAT.crowd, 24, 7.5, 10], [EDGE + 11, 7.6, EDGE + 11, 9, INKS.wall, 48, 8],
    [EDGE + 11.5, 9.4, EDGE + 18, 13.4, MAT.crowd, 24, 7, 9], [EDGE + 18, 15.4, EDGE + 9, 16.2, INKS.roof, 16, 5, 7],
    [-EDGE, 0, -EDGE, 0.7, MAT.white, 16, 9], [-EDGE, 0, -(EDGE + 9), 0, INKS.grass, 16, 8],
    [-(EDGE + 9), 0, -(EDGE + 9), 4.4, INKS.garage, 32, 9], [-(EDGE + 9), 4.4, -(EDGE + 17), 4.6, INKS.roof, 16, 10], [-(EDGE + 9), 0, -200, 0, INKS.grass, 16, 8],
  ],
  bank: [
    [EDGE, 0, EDGE, 1.7, INKS.stripes, 16, 10], [EDGE + 0.02, 1.7, EDGE + 0.02, 2.6, INKS.fence, 8, 9],
    [EDGE + 3, 2.4, EDGE + 13, 8.6, MAT.crowd, 24, 7.5, 10], [EDGE + 13, 8.6, EDGE + 13, 10, INKS.stripes, 16, 9],
    [EDGE + 13, 7, EDGE + 60, 8, INKS.grass, 16, 8],
    [-EDGE, 0, -EDGE, 0.8, INKS.stripes, 16, 9], [-EDGE, 0, -(EDGE + 4), -0.6, MAT.paving, 16, 9], [-(EDGE + 4), -0.6, -200, -1.4, INKS.grass, 16, 9],
  ],
  shore: [
    ...outerWall.slice(0, 1),
    [EDGE + 0.4, 1, EDGE + 18, 5.5, INKS.grass, 16, 9, 7], [EDGE + 18, 5.5, 60, 8, INKS.grass, 16, 7],
    [-EDGE, 0, -EDGE, 0.85, MAT.guard, 16, 8], [-EDGE, 0, -(EDGE + 6), -0.8, MAT.sand, 16, 9],
  ],
};

const CHEER_M = 45;

// Fans jump and wave when the player comes close.
function cheer(slab, k) {
  const { clock } = slab.view;
  const excited = slab.z < CHEER_M ? Math.abs(Math.sin(clock * 9 + k)) * 0.8 : 0;
  for (const row of [0, 1]) {
    const x = EDGE + 3.4 + row * 4 + hash(k, row) * 2;
    const y = 2.4 + row * 2.7 + excited;
    panel(slab.raster, slab.near, [x - 0.9, x + 0.9], [y - 0.4, y + 1.1], INKS.fans, { light: 10 });
    if (row === k % 2) panel(slab.raster, slab.near, [x, x + 1.5], [y + 1, y + 1.9 + excited * 0.4], INKS.flag, { light: 10 });
  }
}

const PROPS = {
  stands(slab, k) {
    const x = -(EDGE + 5.5);
    panel(slab.raster, slab.near, [x - 1.8, x + 1.8], [0, 2.8], INKS.tent, { light: 10, flip: k % 2 === 0 });
  },
  bank(slab, k) {
    palmTree(slab, -(EDGE + 12 + hash(k, 2) * 16));
    if (k % 2) panel(slab.raster, slab.near, [-(EDGE + 9), -(EDGE + 5.5)], [-0.6, 2.2], INKS.tent, { light: 10 });
  },
  shore(slab, k) {
    palmTree(slab, -(EDGE + 2.6));
    if (k % 2) palmTree(slab, EDGE + 7);
  },
};

const turnBy = ([x, y, z], angle) => [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle), z];
const WHEEL_R = 12;
const PARTS = 12;
const WHEEL = Array.from({ length: PARTS }, (_, i) => {
  const [a, b] = [(i / PARTS) * Math.PI * 2, ((i + 1) / PARTS) * Math.PI * 2];
  const bar = (points, mat, angle) => facing(mat, points.map((point) => turnBy(point, angle)), [0, 0.4, -1]);
  const [rim, inner] = [[WHEEL_R, 0, 1.6], [WHEEL_R - 0.7, 0, 1.6]];
  return [
    facing(INKS.spoke, [turnBy(rim, a), turnBy(rim, b), turnBy(inner, b), turnBy(inner, a)], [0, 0.4, -1]),
    bar([[0, -0.12, 1.6], [WHEEL_R, -0.12, 1.6], [WHEEL_R, 0.12, 1.6], [0, 0.12, 1.6]], INKS.spoke, a),
    bar([[WHEEL_R - 0.4, -1, 1.5], [WHEEL_R + 1.4, -1, 1.5], [WHEEL_R + 1.4, 1, 1.5], [WHEEL_R - 0.4, 1, 1.5]], INKS.cabins[i % 4], a),
  ];
}).flat();
const LEGS = [-1, 1].map((side) => facing(MAT.blue, [[side * 6, -15, 1.7], [side * 7, -15, 1.7], [0.4, 0.4, 1.7], [-0.4, 0.4, 1.7]], [0, 0.4, -1]));

function bigWheel(raster, view, z) {
  const anchor = anchorAt(view, z);
  drawMesh(raster, LEGS, anchor, -34, { lift: 14 });
  drawMesh(raster, WHEEL, anchor, -34, { lift: 14, roll: view.clock * 0.35 });
}

const LUCKY = { half: EDGE + 2.6, low: 9, high: 17 };

function luckyArch(raster, view, z) {
  const { half, low, high } = LUCKY;
  const near = anchorAt(view, z);
  for (const side of [-1, 1]) {
    panel(raster, near, [side * half - 1, side * half + 1], [0, high], INKS.stripes, { light: 10 });
    panel(raster, near, [side * half - 1.5, side * half + 1.5], [high, high + 1.4], INKS.band, { light: 10 });
  }
  panel(raster, anchorAt(view, z - 0.1), [-half, half], [low, high], INKS.lucky, { light: 10 });
  for (const y of [low - 0.5, high]) panel(raster, anchorAt(view, z - 0.2), [-half - 1, half + 1], [y, y + 0.5], INKS.cabins[1], { light: 10 });
}

function airshipMesh() {
  const [rings, sides] = [8, 10];
  const at = (i, j) => {
    const [t, a] = [(i / rings) * Math.PI, (j / sides) * Math.PI * 2];
    const girth = Math.sin(t) ** 0.7 * 2.6;
    return [Math.cos(a) * girth, Math.sin(a) * girth, 1.6 - Math.cos(t) * 8];
  };
  const skin = [];
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < sides; j++) {
      const points = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)];
      const middle = points.reduce((sum, p) => sum.map((v, k) => v + p[k] / 4), [0, 0, 0]);
      const size = Math.hypot(middle[0], middle[1]) || 1;
      skin.push(facing(i === 3 || i === 5 ? INKS.band : INKS.hull, points, [middle[0] / size, middle[1] / size, 0]));
    }
  }
  return [...skin, ...box(MAT.blue, [-0.7, 0.7], [-3.4, -2.5], [0.4, 3.4]), ...box(INKS.band, [-0.1, 0.1], [0, 3.6], [-7, -4.6]), ...box(INKS.band, [-3.2, 3.2], [-0.1, 0.1], [-7, -4.6])];
}
const AIRSHIP = airshipMesh();

function drawAirship(raster, view) {
  const sway = Math.sin(view.clock * 0.3);
  drawMesh(raster, AIRSHIP, { ...anchorAt(view, 0), x: 0, y: 0, z: 62, turn: 0 }, -17 + sway * 6, { yaw: 1.1 + sway * 0.15, lift: 21 + sway });
}

export const SPEEDWAY = {
  road: OVAL_ROAD,
  profiles: PROFILES,
  props: PROPS,
  fine: { stands: cheer },
  landmarks: [
    [232, (raster, view, z) => gantry(raster, view, z, MAT.start, 5.8)], [520, bigWheel], [590, luckyArch],
    [1150, (raster, view, z) => gantry(raster, view, z, MAT.check, 5.8)], [1330, bigWheel],
  ],
  air(raster, view) {
    if (!drawCatCliff(raster, view)) drawAirship(raster, view);
  },
};

const SKY = ['#0344b4', '#0f66d8', '#3c98f0', '#94d0fa', '#d8f2ff'].map(rgb);
const CLOUD = ['#9cb8dc', '#c4d8ec', '#f0f6fc', '#ffffff', '#ffffff'].map(rgb);
const PUFFS = [[150, 70, 46, 150], [380, 110, 60, 160], [600, 60, 34, 120], [790, 120, 70, 164], [960, 60, 40, 140]];

function skyColor(x, y) {
  const wisp = Math.max(0, noise(x, y * 4, 64) - 0.7) * 0.8;
  const base = mix(along(SKY, (y / HORIZON) ** 1.3), [255, 255, 255], wisp);
  const cloud = cumulus(PUFFS, CLOUD, x, y);
  return cloud ? mix(base, cloud.color, cloud.cover) : base;
}

function sailboat(canvas, x, tall) {
  for (let y = 0; y < tall; y++) canvas(x - Math.floor(y / 2), HORIZON - tall + y, Math.floor(y / 2) + 1, 1, '#ffffff');
  for (let y = 0; y < tall; y++) canvas(x + 2, HORIZON - tall + y, Math.floor(y / 3) + 1, 1, '#ff7040');
  canvas(x - 5, HORIZON, 12, 2, '#1c3c90');
}

export const LAGOON = {
  panorama: createPanorama(skyColor, (canvas) => {
    headland(canvas, 0, 330, 26, ['#2c8c48', '#54b058']);
    headland(canvas, 560, 860, 34, ['#2c7c50', '#4ca460']);
    headland(canvas, 700, 1020, 18, ['#3c9c48', '#6cc05c']);
    for (let k = 0; k < 16; k++) {
      const [x, tall] = [340 + k * 13, 8 + Math.floor(hash(k, 21) * 24)];
      canvas(x, HORIZON - tall, 9, tall + 4, k % 3 ? '#f4f8fc' : '#ffd8b0');
      for (let y = 3; y < tall; y += 4) canvas(x + 1, HORIZON - tall + y, 7, 1, '#6cb0dc');
    }
    [120, 250, 590, 660, 905].forEach((x, i) => sailboat(canvas, x, 9 + (i % 3) * 4));
  }),
  floor: drawSea,
};

// Air trail behind each rival: same colour as every other boost of the game.
const TRAIL = material(['#30f0ff!', '#e8ffff!'], texture(32, 32, (u, v) => {
  if (Math.abs(u - 0.5) > 0.46) return CLEAR;
  const wave = (v * 3 + 1 - Math.abs(u - 0.5) * 1.6) % 1;
  return wave < 0.26 ? 0 : wave < 0.34 ? 1 : CLEAR;
}));
const TRAIL_M = 13;

export function drawSlipstream(raster, view, { sim }) {
  for (const item of sim.objects) {
    if (item.kind !== 'car' || item.drafted || item.z < 5) continue;
    carpet(raster, view, { x: lateralOf(sim, item.x), half: 0.19 * HALF_M, z: item.z - 2.6 - TRAIL_M / 2, length: TRAIL_M, light: 9, mat: TRAIL });
  }
}
