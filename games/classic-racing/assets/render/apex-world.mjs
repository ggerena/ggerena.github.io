// Circuit scenery. Almost everything is a profile pulled along the road, one slab at a time.
import { curveNow } from '../road-sim.mjs';
import { FAR, HALF_M, anchorAt, projectFrom } from './apex-view.mjs';
import { MAT, RIDGE_ROAD, ROAD_EDGE, hash } from './apex-textures.mjs';
import { box, drawMesh } from './poly-car.mjs';

const STEP = 4;
export const EDGE = ROAD_EDGE * HALF_M;
const NEAR_Z = -4;
const FINE_Z = 56;
const ROAD_REPEAT = 16;

// Pulls the profile edge (x0, y0)-(x1, y1) from z0 to z1. Texture u runs along the road and v across the profile.
export function pull({ raster, near, far, warm, from, to }, [x0, y0, x1, y1, mat, repeat = 16, light = 8, light2 = light]) {
  const { width, height } = mat.texture;
  // Signs on the right-hand wall read from far to near.
  const [u0, u1] = [from / repeat, to / repeat].map((t) => (t - Math.floor(from / repeat)) * (x0 > 0 ? -width : width));
  const point = (anchor, x, y, u, v, l) => {
    const at = projectFrom(anchor, x, y, 0);
    return Object.assign(at, { u: u * at.w, v: v * (height - 0.01) * at.w, l });
  };
  raster.quad(point(near, x0, y0, u0, 1, light), point(far, x0, y0, u1, 1, light), point(far, x1, y1, u1, 0, light2), point(near, x1, y1, u0, 0, light2), mat, warm);
}

// Upright panel across the road, facing the camera.
export function panel(raster, anchor, [x0, x1], [y0, y1], mat, { warm = 0, light = 9, flip = false } = {}) {
  const { width, height } = mat.texture;
  const point = (x, y, u, v) => {
    const at = projectFrom(anchor, x, y, 0);
    return Object.assign(at, { u: u * width * 0.999 * at.w, v: v * height * 0.999 * at.w, l: light });
  };
  const [a, b] = flip ? [1, 0] : [0, 1];
  raster.quad(point(x0, y0, a, 1), point(x1, y0, b, 1), point(x1, y1, b, 0), point(x0, y1, a, 0), mat, warm);
}

function drawRoad(slab, z, { near: sharp, far: calm }) {
  const mat = z > 36 ? calm : sharp;
  const { raster, near, far, warm, from, to } = slab;
  const { width, height } = mat.texture;
  const lap = Math.floor(from / ROAD_REPEAT);
  const point = (anchor, x, u, at) => {
    const corner = projectFrom(anchor, x, 0, 0);
    return Object.assign(corner, { u: u * width * 0.9999 * corner.w, v: (at / ROAD_REPEAT - lap) * height * corner.w, l: 8.4 });
  };
  raster.quad(point(near, -EDGE, 0, from), point(near, EDGE, 1, from), point(far, EDGE, 1, to), point(far, -EDGE, 0, to), mat, warm);
}

export const mirror = (rows) => [...rows, ...rows.map(([x0, y0, x1, y1, ...rest]) => [-x0, y0, -x1, y1, ...rest])];
const LOW_GUARD = [[EDGE, 0, EDGE, 0.85, MAT.guard, 16, 7.5], [EDGE, 0.85, EDGE + 0.4, 0.85, MAT.white, 16, 10]];

const PROFILES = {
  city: mirror([
    [EDGE, 0, EDGE, 1.5, MAT.sponsors, 64, 8.6],
    [EDGE + 0.4, 1.5, EDGE + 7, 5.6, MAT.crowd, 24, 7.5, 9.5],
    [EDGE + 7, 5.6, EDGE + 7, 7.4, MAT.sponsors, 48, 9],
    [EDGE + 7, 0, 70, 0, MAT.paving, 16, 7],
  ]),
  tunnel: [
    ...mirror([[EDGE, 0, EDGE, 4.4, MAT.tunnelWall, 16, 8]]),
    [-EDGE, 4.4, EDGE, 4.4, MAT.tunnelRoof, 16, 7.5],
  ],
  viaduct: mirror(LOW_GUARD),
  cliff: [
    ...LOW_GUARD.map(([x0, y0, x1, y1, ...rest]) => [-x0, y0, -x1, y1, ...rest]),
    [EDGE, 0, EDGE, 0.85, MAT.guard, 16, 7.5],
    [EDGE, 0, EDGE + 2.5, 0.7, MAT.sand, 16, 8],
  ],
};

const CRAG = 8;
export const SIDES = [-1, 1];
const SPOT = 24;
const TOWERS = [MAT.tower, MAT.glassTower, MAT.greyTower];

export function tower(slab, side, k, mats = TOWERS) {
  const inner = side * (EDGE + 9 + hash(k, side) * 12);
  const outer = inner + side * (10 + hash(k, side + 5) * 12);
  const height = (16 + hash(k, side + 9) ** 1.6 * 62) * Math.min(1, (FAR - slab.z) / 60);
  const mat = mats[Math.floor(hash(k, side + 3) * mats.length)];
  pull({ ...slab, far: anchorAt(slab.view, slab.z + 16), to: slab.from + 16 }, [inner, 0, inner, height, mat, 16, side < 0 ? 10 : 5.5]);
  panel(slab.raster, slab.near, [inner, outer].sort((a, b) => a - b), [0, height], mat, { light: 7.6 });
}

// The rock face changes height and depth every few metres so its silhouette stays jagged.
function crag(slab, k) {
  const at = (i) => [EDGE + 4 + hash(i, 1) * 3, 7 + hash(i, 2) * 9];
  const { raster, view, near } = slab;
  const next = anchorAt(view, slab.z + CRAG);
  const [[x0, y0], [x1, y1]] = [at(k), at(k + 1)];
  const { width, height } = MAT.rock.texture;
  const corner = (anchor, x, y, u, v, l) => {
    const p = projectFrom(anchor, x, y, 0);
    return Object.assign(p, { u: u * width * p.w, v: v * (height - 0.01) * p.w, l });
  };
  const lit = 5.5 + hash(k, 4) * 4;
  raster.quad(corner(near, EDGE + 2.5, 0.6, 0, 1, 5), corner(next, EDGE + 2.5, 0.6, 1, 1, 5), corner(next, x1, y1, 1, 0.32, lit), corner(near, x0, y0, 0, 0.32, lit), MAT.rock);
  raster.quad(corner(near, x0, y0, 0, 0.3, 10), corner(next, x1, y1, 1, 0.3, 10), corner(next, x1 + 14, y1 + 6, 1, 0, 8), corner(near, x0 + 14, y0 + 6, 0, 0, 8), MAT.rock);
}

export function palmTree(slab, x) {
  const height = 7.5;
  panel(slab.raster, slab.near, [x - height / 2, x + height / 2], [0, height], MAT.palm);
}

function curveSign(slab, bend, mat = MAT.chevron) {
  const side = -Math.sign(bend);
  const x = side * (EDGE + 1.6);
  panel(slab.raster, slab.near, [x - 1.5, x + 1.5], [1, 2.6], mat, { flip: bend < 0, warm: slab.warm, light: 10 });
}

function lampPost(slab, side) {
  const x = side * (EDGE + 0.5);
  panel(slab.raster, slab.near, [x - 0.08, x + 0.08], [0.8, 8], MAT.steel, { light: 5 });
  panel(slab.raster, slab.near, [x - side * 2.2, x].sort((a, b) => a - b), [7.9, 8.05], MAT.steel, { light: 7 });
}

const PROPS = {
  city(slab, k) {
    SIDES.forEach((side) => tower(slab, side, k));
    if (k % 2) lampPost(slab, 1);
  },
  tunnel() {},
  viaduct(slab, k) {
    if (k % 3 === 0) palmTree(slab, -(EDGE + 2.2));
    else lampPost(slab, k % 2 ? 1 : -1);
  },
  cliff(slab, k) {
    if (k % 2) palmTree(slab, -(EDGE + 2.4));
  },
};

const frame = (view, z) => ({ anchor: anchorAt(view, z), z });

export function gantry(raster, view, z, sign, height = 5.2) {
  const { anchor } = frame(view, z);
  for (const side of SIDES) panel(raster, anchor, [side * (EDGE + 0.5) - 0.5, side * (EDGE + 0.5) + 0.5], [0, height + 1.6], MAT.blue, { light: side < 0 ? 9 : 6 });
  for (const y of [height + 0.1, height + 1.2]) panel(raster, anchor, [-EDGE, EDGE], [y, y + 0.16], MAT.steel, { light: 9 });
  panel(raster, anchorAt(view, z - 0.1), [-3.4, 3.4], [height - 0.2, height + 1.6], sign, { light: 10 });
  for (const side of SIDES) panel(raster, anchorAt(view, z - 0.1), [side * 5 - 1, side * 5 + 1], [height, height + 1.4], MAT.checks, { light: 9 });
}

export function overpass(raster, view, z) {
  const near = anchorAt(view, z);
  const far = anchorAt(view, z + 9);
  const slab = { raster, near, far, warm: 0, from: 0, to: 9 };
  pull(slab, [-60, 7.4, 60, 9.4, MAT.girder, 16, 5, 8]);
  panel(raster, near, [-60, 60], [7.2, 8], MAT.girder, { light: 9 });
  panel(raster, near, [-60, 60], [8, 9.6], MAT.concrete, { light: 8 });
  for (const side of SIDES) panel(raster, near, [side * 11 - 1, side * 11 + 1], [0, 7.4], MAT.concrete, { light: 6 });
}

export function portal(raster, view, z, mat = MAT.concrete) {
  const near = anchorAt(view, z);
  for (const side of SIDES) panel(raster, near, [side * EDGE, side * 60].sort((a, b) => a - b), [0, 7.5], mat, { light: side < 0 ? 9 : 7 });
  panel(raster, near, [-60, 60], [4.4, 7.5], mat, { light: 8.5 });
  panel(raster, anchorAt(view, z - 0.1), [-EDGE, EDGE], [4.4, 4.8], MAT.checks, { light: 9 });
}

// Fixed places of the lap, in metres.
const LANDMARKS = [
  [232, (raster, view, z) => gantry(raster, view, z, MAT.start)],
  [360, overpass],
  [560, portal],
  [1060, (raster, view, z) => gantry(raster, view, z, MAT.check)],
  [1700, (raster, view, z) => gantry(raster, view, z, MAT.check)],
  [2240, portal],
  [2560, overpass],
  [2760, (raster, view, z) => gantry(raster, view, z, MAT.start)],
];

const HELICOPTER = [
  ...box(MAT.red, [-0.8, 0.8], [0, 1.5], [0, 3]), ...box(MAT.white, [-0.82, 0.82], [0.4, 0.75], [-0.02, 3.02]),
  ...box(MAT.red, [-0.2, 0.2], [0.9, 1.3], [-3.6, 0]), ...box(MAT.white, [-0.08, 0.08], [0.9, 2.2], [-3.9, -3.2]),
  ...box(MAT.dark, [-0.85, -0.7], [-0.5, -0.4], [0, 3]), ...box(MAT.dark, [0.7, 0.85], [-0.5, -0.4], [0, 3]),
];
const ROTOR = [...box(MAT.dark, [-4, 4], [1.75, 1.82], [1.4, 1.7]), ...box(MAT.dark, [-0.1, 0.1], [1.5, 1.8], [1.4, 1.7])];

function drawHelicopter(raster, view) {
  const sway = Math.sin(view.clock * 0.5);
  const anchor = { ...anchorAt(view, 0), x: 0, y: 0, z: 46, turn: 0 };
  const pose = { yaw: 0.9 + sway * 0.25, roll: 0.12, lift: 15 + sway * 1.2 };
  drawMesh(raster, HELICOPTER, anchor, 14 + sway * 8, pose);
  drawMesh(raster, ROTOR, anchor, 14 + sway * 8, { ...pose, yaw: view.clock * 23 });
}

export const cyc = (at, period) => ((at % period) + period) % period;
const sceneOf = (view, z) => (view.distance && view.track.sceneAt(view.distance + z)) || view.track.sceneAt(0);

export const isWarm = (view, z) => (sceneOf(view, z) === 'tunnel' ? 1 : 0);

// The first level of this family: what stands beside each scene, fixed places of the lap and what flies above.
export const RIDGE = {
  road: RIDGE_ROAD,
  profiles: PROFILES,
  props: PROPS,
  fine: { cliff: crag },
  landmarks: LANDMARKS,
  air: drawHelicopter,
};

function drawSlab(raster, view, road, scenery, index, size) {
  const from = index * STEP;
  const z = from - view.scroll;
  const scene = sceneOf(view, z + 0.01);
  const slab = {
    raster, view, z, from, to: from + size,
    near: anchorAt(view, z), far: anchorAt(view, z + size), warm: scene === 'tunnel' ? 1 : 0,
  };
  // Neighbouring slabs only see the bend for z > 0, so the first ones extend straight behind the camera.
  drawRoad(slab, z, scenery.road);
  for (const row of scenery.profiles[scene]) pull(slab, row);
  if (cyc(from, CRAG) === 0) scenery.fine[scene]?.(slab, from / CRAG);
  if (cyc(from, SPOT)) return;
  scenery.props[scene]?.(slab, from / SPOT);
  const bend = view.distance ? curveNow(road, road.distance + z + 20) : 0;
  if (Math.abs(bend) > 0.35) curveSign(slab, bend, scenery.chevron);
}

function drawSlabs(raster, view, road, scenery) {
  const first = Math.ceil((view.scroll + NEAR_Z) / STEP);
  for (let index = first - 1; index * STEP - view.scroll < FAR;) {
    const wide = index * STEP - view.scroll > FINE_Z && index % 2 === 0;
    drawSlab(raster, view, road, scenery, index, wide ? STEP * 2 : STEP);
    index += wide ? 2 : 1;
  }
}

export function drawWorld(raster, view, road, scenery = RIDGE) {
  drawSlabs(raster, view, road, scenery);
  const { lap } = view.track;
  for (const [at, draw] of view.distance ? scenery.landmarks : []) {
    const z = cyc(at - view.distance, lap);
    if (z < FAR) draw(raster, view, z);
  }
  if (!isWarm(view, 0)) scenery.air(raster, view);
}
