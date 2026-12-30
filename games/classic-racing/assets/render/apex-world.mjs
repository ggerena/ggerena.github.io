// Circuit scenery. Almost everything is a profile pulled along the road, one slab at a time.
import { curveNow } from '../road-sim.mjs';
import { FAR, HALF_M, anchorAt, projectFrom } from './apex-view.mjs';
import { MAT, ROAD_EDGE, hash } from './apex-textures.mjs';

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
export const CRAG = 8;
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

export function palmTree(slab, x) {
  const height = 7.5;
  panel(slab.raster, slab.near, [x - height / 2, x + height / 2], [0, height], MAT.palm);
}

function curveSign(slab, bend, mat = MAT.chevron) {
  const side = -Math.sign(bend);
  const x = side * (EDGE + 1.6);
  panel(slab.raster, slab.near, [x - 1.5, x + 1.5], [1, 2.6], mat, { flip: bend < 0, warm: slab.warm, light: 10 });
}

const frame = (view, z) => ({ anchor: anchorAt(view, z), z });

export function gantry(raster, view, z, sign, height = 5.2) {
  const { anchor } = frame(view, z);
  for (const side of SIDES) panel(raster, anchor, [side * (EDGE + 0.5) - 0.5, side * (EDGE + 0.5) + 0.5], [0, height + 1.6], MAT.blue, { light: side < 0 ? 9 : 6 });
  for (const y of [height + 0.1, height + 1.2]) panel(raster, anchor, [-EDGE, EDGE], [y, y + 0.16], MAT.steel, { light: 9 });
  panel(raster, anchorAt(view, z - 0.1), [-3.4, 3.4], [height - 0.2, height + 1.6], sign, { light: 10 });
  for (const side of SIDES) panel(raster, anchorAt(view, z - 0.1), [side * 5 - 1, side * 5 + 1], [height, height + 1.4], MAT.checks, { light: 9 });
}

export const cyc = (at, period) => ((at % period) + period) % period;
const sceneOf = (view, z) => (view.distance && view.track.sceneAt(view.distance + z)) || view.track.sceneAt(0);

export const isWarm = (view, z) => (sceneOf(view, z) === 'tunnel' ? 1 : 0);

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

export function drawWorld(raster, view, road, scenery) {
  drawSlabs(raster, view, road, scenery);
  const { lap } = view.track;
  for (const [at, draw] of view.distance ? scenery.landmarks : []) {
    const z = cyc(at - view.distance, lap);
    if (z < FAR) draw(raster, view, z);
  }
  if (!isWarm(view, 0)) scenery.air(raster, view);
}
