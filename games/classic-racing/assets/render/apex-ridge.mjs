import { FAR, anchorAt, projectFrom } from './apex-view.mjs';
import { MAT, RIDGE_ROAD, hash } from './apex-textures.mjs';
import { CRAG, EDGE, SIDES, mirror, palmTree, panel, pull, tower } from './apex-world.mjs';
import { box, drawMesh } from './poly-car.mjs';

const LOW_GUARD = [[EDGE, 0, EDGE, 0.85, MAT.guard, 16, 7.5], [EDGE, 0.85, EDGE + 0.4, 0.85, MAT.white, 16, 10]];

const COAST = [
  [-(EDGE + 0.4), -0.4, -(EDGE + 7), -1.4, MAT.beach, 16, 10],
  [-(EDGE + 7), -1.4, -(EDGE + 9.5), -1.6, MAT.foam, 16, 10],
  [-(EDGE + 9.5), -1.6, -(EDGE + 26), -1.8, MAT.shallow, 16, 10],
];

const PROFILES = {
  city: [
    ...mirror([[EDGE, 0, EDGE, 1.5, MAT.sponsors, 64, 8.6], [EDGE + 7, 0, 70, 0, MAT.paving, 16, 7]]),
    [EDGE + 0.4, 1.5, EDGE + 7, 5.6, MAT.crowd, 24, 7.5, 9.5],
    [EDGE + 7, 5.6, EDGE + 7, 7.4, MAT.sponsors, 48, 9],
    [-EDGE, 0, -(EDGE + 7), 0, MAT.paving, 16, 8],
  ],
  tunnel: [
    ...mirror([[EDGE, 0, EDGE, 4.4, MAT.tunnelWall, 16, 8]]),
    [-EDGE, 4.4, EDGE, 4.4, MAT.tunnelRoof, 16, 7.5],
  ],
  viaduct: [...mirror(LOW_GUARD), ...COAST],
  cliff: [
    ...LOW_GUARD.map(([x0, y0, x1, y1, ...rest]) => [-x0, y0, -x1, y1, ...rest]),
    ...COAST,
    [EDGE, 0, EDGE, 0.85, MAT.guard, 16, 7.5],
    [EDGE, 0, EDGE + 2.5, 0.7, MAT.sand, 16, 8],
  ],
};

function terraces(slab, side, k) {
  const near = Math.min(1, (FAR - slab.z) / 60);
  const floors = [[9, 7 + hash(k, 41) * 4], [12, 14 + hash(k, 42) * 8], [16, 24 + hash(k, 43) * 22]];
  const depth = 14;
  const far = anchorAt(slab.view, slab.z + depth);
  floors.forEach(([gap, top], i) => {
    const [inner, outer, base] = [side * (EDGE + gap), side * (EDGE + 27), i ? floors[i - 1][1] * near : 0];
    const height = top * near;
    pull({ ...slab, far, to: slab.from + depth }, [inner, base, inner, height, MAT.blueGlass, 16, side < 0 ? 10 : 6]);
    pull({ ...slab, far, to: slab.from + depth }, [inner, height, side * (EDGE + gap + 4), height, MAT.white, 16, 10]);
    panel(slab.raster, slab.near, [inner, outer].sort((a, b) => a - b), [base, height], MAT.blueGlass, { light: 7.6 });
  });
}

// The rock face changes height and depth every few metres so its silhouette stays jagged.
function crag(slab, k) {
  const at = (i) => [EDGE + 4 + hash(i, 1) * 3, 7 + hash(i, 2) * 9];
  const { raster, view, near } = slab;
  const next = anchorAt(view, slab.z + CRAG);
  const [[x0, y0], [x1, y1]] = [at(k), at(k + 1)];
  const { width, height } = MAT.ochre.texture;
  const corner = (anchor, x, y, u, v, l) => {
    const p = projectFrom(anchor, x, y, 0);
    return Object.assign(p, { u: u * width * p.w, v: v * (height - 0.01) * p.w, l });
  };
  const lit = 5.5 + hash(k, 4) * 4;
  raster.quad(corner(near, EDGE + 2.5, 0.6, 0, 1, 5), corner(next, EDGE + 2.5, 0.6, 1, 1, 5), corner(next, x1, y1, 1, 0.32, lit), corner(near, x0, y0, 0, 0.32, lit), MAT.ochre);
  raster.quad(corner(near, x0, y0, 0, 0.3, 10), corner(next, x1, y1, 1, 0.3, 10), corner(next, x1 + 14, y1 + 6, 1, 0, 8), corner(near, x0 + 14, y0 + 6, 0, 0, 8), MAT.ochre);
}

function lampPost(slab, side) {
  const x = side * (EDGE + 0.5);
  panel(slab.raster, slab.near, [x - 0.08, x + 0.08], [0.8, 8], MAT.steel, { light: 5 });
  panel(slab.raster, slab.near, [x - side * 2.2, x].sort((a, b) => a - b), [7.9, 8.05], MAT.steel, { light: 7 });
}

const PROPS = {
  city(slab, k) {
    terraces(slab, -1, k);
    if (k % 2) terraces(slab, 1, k);
    else tower(slab, 1, k);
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

function finishArch(raster, view, z) {
  const anchor = anchorAt(view, z);
  const front = anchorAt(view, z - 0.1);
  for (const side of SIDES) {
    panel(raster, anchor, [side * (EDGE + 0.6) - 0.6, side * (EDGE + 0.6) + 0.6], [0, 9], side < 0 ? MAT.red : MAT.blue, { light: 9 });
    panel(raster, front, [side * (EDGE + 0.6) - 0.6, side * (EDGE + 0.6) + 0.6], [4.4, 5.2], MAT.checks, { light: 9 });
  }
  panel(raster, front, [-EDGE, EDGE], [5.4, 9], MAT.finish, { light: 10 });
}

function overpass(raster, view, z) {
  const near = anchorAt(view, z);
  const far = anchorAt(view, z + 9);
  const slab = { raster, near, far, warm: 0, from: 0, to: 9 };
  pull(slab, [-60, 7.4, 60, 9.4, MAT.girder, 16, 5, 8]);
  panel(raster, near, [-60, 60], [7.2, 8], MAT.girder, { light: 9 });
  panel(raster, near, [-60, 60], [8, 9.6], MAT.redDeck, { light: 9 });
  panel(raster, near, [-60, 60], [9.6, 9.9], MAT.white, { light: 10 });
  for (const side of SIDES) panel(raster, near, [side * 11 - 1, side * 11 + 1], [0, 7.4], MAT.concrete, { light: 6 });
}

function portal(raster, view, z, mat = MAT.concrete) {
  const near = anchorAt(view, z);
  for (const side of SIDES) panel(raster, near, [side * EDGE, side * 60].sort((a, b) => a - b), [0, 7.5], mat, { light: side < 0 ? 9 : 7 });
  panel(raster, near, [-60, 60], [4.4, 7.5], mat, { light: 8.5 });
  panel(raster, anchorAt(view, z - 0.1), [-EDGE, EDGE], [4.4, 4.8], MAT.checks, { light: 9 });
}

// Fixed places of the lap, in metres.
const LANDMARKS = [
  [140, overpass],
  [232, finishArch],
  [360, overpass],
  [560, portal],
  [1060, finishArch],
  [1700, finishArch],
  [2240, portal],
  [2560, overpass],
  [2760, finishArch],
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
  const pose = { yaw: 0.9 + sway * 0.25, roll: 0.12, lift: 15 + sway * 1.2, scale: 1.3 };
  drawMesh(raster, HELICOPTER, anchor, 14 + sway * 8, pose);
  drawMesh(raster, ROTOR, anchor, 14 + sway * 8, { ...pose, yaw: view.clock * 23 });
}

// The first level of this family: what stands beside each scene, fixed places of the lap and what flies above.
export const RIDGE = {
  road: RIDGE_ROAD,
  profiles: PROFILES,
  props: PROPS,
  fine: { cliff: crag },
  landmarks: LANDMARKS,
  air: drawHelicopter,
};
