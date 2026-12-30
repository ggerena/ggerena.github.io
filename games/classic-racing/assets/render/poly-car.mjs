// Polygon sports cars: lofted body with smooth normals plus flat parts, drawn from any heading.
import { material, texture } from './raster.mjs';
import { projectFrom } from './apex-view.mjs';
import { lettering } from './apex-textures.mjs';

const solid = (color, moods) => material([color], undefined, moods);

function roundel(body, number) {
  const reads = lettering(number);
  return material([body, '#ffffff', '#101018'], texture(32, 32, (u, v) => {
    if (Math.hypot(u - 0.5, v - 0.5) > 0.48) return 0;
    return reads((u - 0.25) / 0.5, (v - 0.2) / 0.6) ? 2 : 1;
  }));
}

const INK = {
  glass: solid('#26364e'), louver: solid('#6884a8'), black: solid('#14151c'), rubber: solid('#1c1c22'), rim: solid('#c4ccd8'), hub: solid('#6c7484'),
  tail: solid('#c81010'), brake: solid('#ff4030!'), amber: solid('#ff8c10!'), clear: solid('#f4f8ff'), plate: solid('#fff4b0'),
  chrome: solid('#a4acb8'), under: solid('#2a2c36'),
};

export const paint = (number, body, stripe, wing = body, roof = body) => ({ roof: solid(roof), body: solid(body), stripe: solid(stripe), wing: solid(wing), roundel: roundel(body, number) });

export const RIVAL_PAINTS = [
  paint('9', '#ffd800', '#1c1c24'), paint('7', '#28c030', '#e02020', '#e02020'), paint('8', '#1c48e0', '#ffffff'),
  paint('2', '#f4f4fa', '#2048d0', '#2048d0'), paint('5', '#ff6c10', '#ffe040'), paint('2', '#a028d0', '#30e0e0'),
];

// Body stations: [z, half width, sill height, deck height].
export const COUPE = {
  body: [[0, 0.93, 0.2, 0.82], [0.45, 1, 0.16, 0.86], [1.1, 0.99, 0.14, 0.86], [1.9, 0.95, 0.14, 0.82], [2.9, 0.98, 0.14, 0.76], [3.6, 0.95, 0.15, 0.64], [4.2, 0.8, 0.2, 0.46]],
  roof: { rear: 0.55, back: 1.35, front: 2.05, nose: 2.95, height: 1.2, base: 0.76, top: 0.57 },
  wing: 1.1,
};
export const LOW_COUPE = { ...COUPE, wing: 0.93, tail: (...parts) => plank(...parts) };
const WEDGE = {
  body: [[0, 0.95, 0.22, 0.8], [0.5, 1.02, 0.16, 0.84], [1.2, 1, 0.14, 0.82], [2, 0.96, 0.14, 0.76], [3, 0.97, 0.14, 0.64], [3.7, 0.93, 0.15, 0.52], [4.3, 0.8, 0.2, 0.36]],
  roof: { rear: 0.7, back: 1.5, front: 2.05, nose: 3.1, height: 1.12, base: 0.74, top: 0.52 },
  wing: 0,
};
export const STOCK = {
  body: [[0, 0.98, 0.2, 0.86], [0.5, 1.04, 0.13, 0.9], [1.1, 1.03, 0.12, 0.9], [2.1, 1, 0.12, 0.86], [3.1, 1.02, 0.12, 0.78], [3.9, 1, 0.13, 0.7], [4.6, 0.92, 0.16, 0.54]],
  roof: { rear: 0.3, back: 0.85, front: 2.2, nose: 2.9, height: 1.42, base: 0.84, top: 0.7 },
  wing: 0.1,
  tail: (...parts) => lip(...parts),
  badge: [1.35, 2.5, 0.2, 0.84],
};
const HATCH = {
  body: [[0, 0.9, 0.22, 0.86], [0.4, 0.95, 0.17, 0.9], [1.1, 0.94, 0.15, 0.9], [1.9, 0.92, 0.15, 0.88], [2.8, 0.94, 0.15, 0.82], [3.4, 0.9, 0.16, 0.74], [3.8, 0.78, 0.2, 0.56]],
  roof: { rear: 0.12, back: 0.55, front: 2, nose: 2.75, height: 1.36, base: 0.78, top: 0.62 },
  wing: 0,
};

const normalise = ([x, y, z]) => {
  const size = Math.hypot(x, y, z) || 1;
  return [x / size, y / size, z / size];
};

function ring([z, half, sill, deck]) {
  const waist = sill + (deck - sill) * 0.45;
  const right = [[half * 0.94, sill], [half, waist], [half * 0.95, deck - 0.09], [half * 0.8, deck], [0, deck + 0.03]];
  const left = right.slice(0, -1).reverse().map(([x, y]) => [-x, y]);
  return [...right, ...left].map(([x, y]) => [x, y, z]);
}

function faceNormal(a, b, c) {
  const p = b.map((v, i) => v - a[i]);
  const q = c.map((v, i) => v - a[i]);
  const n = normalise([p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]);
  const out = a[0] * n[0] + (a[1] - 0.4) * n[1] + (a[2] - 2) * 0.4 * n[2];
  return out < 0 ? n.map((v) => -v) : n;
}

function flat(mat, points, uv) {
  const n = faceNormal(...points);
  return { mat, uv, points, normals: points.map(() => n) };
}

const facing = (mat, points, normal, uv) => ({ mat, uv, points, normals: points.map(() => normal) });

function smoothNormals(rings) {
  return rings.map((points, s) => points.map((point, i) => {
    const ahead = rings[Math.min(rings.length - 1, s + 1)][i];
    const behind = rings[Math.max(0, s - 1)][i];
    const next = points[Math.min(points.length - 1, i + 1)];
    const last = points[Math.max(0, i - 1)];
    const n = faceNormal([0, 0, 0], ahead.map((v, k) => v - behind[k]), next.map((v, k) => v - last[k]));
    const out = point[0] * n[0] + (point[1] - 0.4) * n[1];
    return out < 0 ? n.map((v) => -v) : n;
  }));
}

// low: paint of the band under the waist.
function loft(mat, stations, low = mat) {
  const rings = stations.map(ring);
  const normals = smoothNormals(rings);
  const faces = [];
  for (let s = 0; s + 1 < rings.length; s++) {
    for (let i = 0; i + 1 < rings[s].length; i++) {
      const corners = [[s, i], [s, i + 1], [s + 1, i + 1], [s + 1, i]];
      faces.push({ mat: i % 7 ? mat : low, points: corners.map(([a, b]) => rings[a][b]), normals: corners.map(([a, b]) => normals[a][b]) });
    }
  }
  return faces;
}

const slab = (mat, x0, x1, y0, y1, z, normal = [0, 0.15, -1]) => facing(mat, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], normal);

function box(mat, [x0, x1], [y0, y1], [z0, z1]) {
  return [
    slab(mat, x0, x1, y0, y1, z0),
    facing(mat, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0]),
    facing(mat, [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], [-1, 0, 0]),
    facing(mat, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [1, 0, 0]),
  ];
}

export function lens(mat, cx, cy, radius, z) {
  const rim = Array.from({ length: 8 }, (_, i) => {
    const a = ((i + 0.5) * Math.PI) / 4;
    return [cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, z];
  });
  return [[0, 1, 2, 3], [0, 3, 4, 7], [4, 5, 6, 7]].map((at) => facing(mat, at.map((i) => rim[i]), [0, 0.3, -1]));
}

const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

function inset(mat, corners, amount, lift) {
  const n = faceNormal(...corners);
  const middle = corners.reduce((sum, p) => sum.map((v, i) => v + p[i] / 4), [0, 0, 0]);
  return facing(mat, corners.map((p) => lerp(p, middle, amount).map((v, i) => v + n[i] * lift)), n);
}

function greenhouse({ body, roof, stripe, roundel: badge }, { rear, back, front, nose, height, base, top }, deck) {
  const low = (side, z) => [side * base, deck, z];
  const high = (side, z) => [side * top, height, z];
  const tailGlass = [low(-1, rear), low(1, rear), high(1, back), high(-1, back)];
  const slats = [0.25, 0.5, 0.75].map((t) => {
    const [a, b] = [lerp(tailGlass[0], tailGlass[3], t), lerp(tailGlass[1], tailGlass[2], t)];
    const up = [0, 0.05, 0.02];
    return facing(INK.louver, [lerp(a, b, 0.12), lerp(a, b, 0.88), lerp(b, a, 0.12), lerp(a, b, 0.12)].map((p, i) => p.map((v, k) => v + up[k] * (i < 2 ? 0.6 : 1.3))), [0, 1, -0.3]);
  });
  const roofUv = [[0, 1], [1, 1], [1, 0], [0, 0]];
  return [
    flat(body, tailGlass),
    inset(INK.glass, tailGlass, 0.12, 0.015),
    ...slats,
    flat(roof, [high(-1, back), high(1, back), high(1, front), high(-1, front)]),
    facing(stripe, [[-0.16, height + 0.012, back], [0.16, height + 0.012, back], [0.16, height + 0.012, front], [-0.16, height + 0.012, front]], [0, 1, 0]),
    flat(INK.glass, [high(-1, front), high(1, front), low(1, nose), low(-1, nose)]),
    facing(badge, [[-0.3, height + 0.02, back + 0.05], [0.3, height + 0.02, back + 0.05], [0.3, height + 0.02, front - 0.05], [-0.3, height + 0.02, front - 0.05]], [0, 1, 0], roofUv),
    ...[-1, 1].flatMap((side) => {
      const pane = [low(side, rear), high(side, back), high(side, front), low(side, nose)];
      return [flat(body, pane), inset(INK.glass, pane, 0.16, 0.012)];
    }),
  ];
}

function wheel(side, z, out = side * (z > 2 ? 0.95 : 1.01)) {
  const spin = Array.from({ length: 10 }, (_, i) => [Math.cos((i * Math.PI) / 5) * 0.34, 0.34 + Math.sin((i * Math.PI) / 5) * 0.34]);
  const at = (x, i, k = 1) => [x, 0.34 + (spin[i % 10][1] - 0.34) * k, z + spin[i % 10][0] * k];
  const faces = [];
  for (let i = 0; i < 10; i++) {
    const n = [0, spin[i][1] - 0.34, spin[i][0]].map((v) => v * 2);
    faces.push(facing(INK.rubber, [at(out, i), at(out, i + 1), at(out - side * 0.3, i + 1), at(out - side * 0.3, i)], n));
  }
  for (let i = 0; i < 10; i += 2) {
    const cap = (mat, k, lift) => facing(mat, [at(out + side * lift, i, k), at(out + side * lift, i + 1, k), at(out + side * lift, i + 2, k), [out + side * lift, 0.34, z]], [side, 0.3, 0]);
    faces.push(cap(INK.rubber, 1, 0), cap(i % 4 ? INK.hub : INK.rim, 0.66, 0.012));
  }
  return faces;
}

export function tailCap({ body, stripe, low = body }, station) {
  const rim = ring(station);
  const deck = station[3];
  return [
    ...[[0, 1, 7, 8], [1, 2, 6, 7], [2, 3, 5, 6], [3, 4, 5, 5]].map((at, i) => facing(i ? body : low, at.map((i) => rim[i]), [0, 0.35, -1])),
    slab(stripe, -0.16, 0.16, deck - 0.1, deck, -0.012),
    facing(stripe, [[-0.16, deck + 0.045, 0], [0.16, deck + 0.045, 0], [0.16, deck + 0.085, 0.5], [-0.16, deck + 0.085, 0.5]], [0, 1, 0]),
  ];
}

function tailPanel(deck) {
  const z = -0.012;
  const mid = deck - 0.24;
  return [
    slab(INK.black, -0.86, 0.86, mid - 0.13, mid + 0.13, z),
    slab(INK.under, -0.86, 0.86, 0.18, 0.36, z),
    slab(INK.plate, -0.2, 0.2, mid - 0.075, mid + 0.075, z * 2),
    ...[-1, 1].flatMap((side) => [
      ...lens(INK.tail, side * 0.71, mid, 0.115, z * 2), ...lens(INK.amber, side * 0.47, mid, 0.1, z * 2), ...lens(INK.clear, side * 0.29, mid, 0.05, z * 2),
      ...box(INK.chrome, [side * 0.42 - 0.07, side * 0.42 + 0.07], [0.2, 0.29], [-0.1, 0]),
    ]),
  ];
}

const post = (side, deck, height) => box(INK.black, [side * 0.55 - 0.035, side * 0.55 + 0.035], [deck - 0.02, height], [0, 0.18]);

function spoiler(mat, height, deck) {
  if (!height) return [];
  return [
    ...box(mat, [-0.94, 0.94], [height, height + 0.055], [-0.14, 0.26]),
    ...[-1, 1].flatMap((side) => [
      ...post(side, deck, height),
      ...box(mat, [side * 0.955 - 0.02, side * 0.955 + 0.02], [height - 0.08, height + 0.13], [-0.16, 0.3]),
    ]),
  ];
}

const plank = (mat, height, deck) => [...box(mat, [-1, 1], [height, height + 0.06], [-0.14, 0.3]), ...[-1, 1].flatMap((side) => post(side, deck, height))];

function lip(mat, height, deck) {
  const [tip, foot] = [deck + height, deck - 0.02];
  return [
    slab(mat, -0.88, 0.88, foot, tip, -0.06),
    facing(mat, [[-0.88, tip, -0.06], [0.88, tip, -0.06], [0.84, foot, 0.42], [-0.84, foot, 0.42]], [0, 1, 0.3]),
    ...[-1, 1].map((side) => facing(mat, [[side * 0.88, foot, -0.06], [side * 0.88, tip, -0.06], [side * 0.84, foot, 0.42], [side * 0.84, foot, 0.42]], [side, 0.2, 0])),
  ];
}

export const rearWing = ({ wing, tail = spoiler, body }, mat) => tail(mat, wing, body[0][3]);

function door(mat, side, [z0, z1, y0, y1] = [1.65, 2.2, 0.26, 0.74]) {
  const x = side * 1.005;
  const uv = side < 0 ? [[1, 1], [0, 1], [0, 0], [1, 0]] : [[0, 1], [1, 1], [1, 0], [0, 0]];
  return facing(mat, [[x * 1.04, y0, z0], [x * 1.04, y0, z1], [x, y1, z1], [x, y1, z0]], [side, 0.35, 0], uv);
}

// Glasshouse, numbers and stripes over any body.
export function buildCabin(shape, colors) {
  const hood = shape.body.slice(4).map(([z, , , y]) => [y + 0.045, z]);
  const strip = ([[y0, z0], [y1, z1]]) => facing(colors.stripe, [[-0.16, y0, z0], [0.16, y0, z0], [0.16, y1, z1], [-0.16, y1, z1]], [0, 1, 0]);
  return [
    ...greenhouse(colors, shape.roof, shape.body[1][3]),
    ...[-1, 1].map((side) => door(colors.roundel, side, shape.badge)),
    strip(hood.slice(0, 2)), strip(hood.slice(1, 3)),
  ];
}

function buildCar(shape, colors) {
  const deck = shape.body[0][3];
  return [
    ...loft(colors.body, shape.body),
    ...tailCap(colors, shape.body[0]),
    ...buildCabin(shape, colors),
    ...[-1, 1].flatMap((side) => [...wheel(side, 0.78), ...wheel(side, 3.3)]),
    ...tailPanel(deck),
    ...rearWing(shape, colors.wing),
  ];
}

const grid = (shapes, paints) => paints.map((colors, i) => buildCar(shapes[i % shapes.length], colors));
export const RIVALS = grid([WEDGE, LOW_COUPE, HATCH], RIVAL_PAINTS);
export const RIVALS_64 = grid([WEDGE, COUPE, HATCH], RIVAL_PAINTS.slice(0, 4));

// A crushed rear corner: vertices behind the axle move in and down on one side.
export const crush = (faces) => faces.map((face) => (face.floor ? face : { ...face, points: face.points.map(([x, y, z]) => (z < 0.7 && x > 0.4 ? [x - 0.2, y - (y > 0.5 ? 0.14 : 0), z + 0.24] : [x, y, z])) }));

export const STOCK_RIVALS = [
  paint('2', '#1c50e0', '#ffd018', '#ffd018', '#f4f4fa'), paint('8', '#ffc800', '#1c1c24', '#ffc800', '#1c1c24'), paint('5', '#18a048', '#ffffff', '#ffffff', '#ffd018'),
  paint('3', '#f4f4fa', '#e02020', '#1c50e0', '#e02020'), paint('9', '#ff6c10', '#1c48e0', '#1c48e0'), paint('2', '#24242c', '#30e0e0', '#30e0e0'),
].map((colors) => buildCar(STOCK, colors));

const LIGHT = normalise([-0.45, 0.8, -0.55]);
const PIVOT = 1.6;

function turner({ yaw = 0, roll = 0, pitch = 0 }) {
  const [cy, sy, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(roll), Math.sin(roll)];
  return ([x, y, z]) => {
    const [rx, ry] = [x * cr - y * sr, x * sr + y * cr + z * pitch];
    return [rx * cy + z * sy, ry, z * cy - rx * sy];
  };
}

// Front wheels point where the driver steers.
function steered(point, [ax, az], angle) {
  const [x, z] = [point[0] - ax, point[2] - az];
  return [ax + x * Math.cos(angle) + z * Math.sin(angle), point[1], az + z * Math.cos(angle) - x * Math.sin(angle)];
}

// The model origin sits under its rear axle area; anchor.z is the middle of the car on the road.
export function drawMesh(raster, faces, anchor, x, { scale = 1, warm = 0, lift = 0, wheels = 0, toScreen = projectFrom, ...pose } = {}) {
  const yaw = (pose.yaw || 0) + anchor.turn;
  const [body, floor] = [turner({ ...pose, yaw }), turner({ yaw })];
  for (const { mat, points, normals, uv, axle, floor: planted } of faces) {
    const turn = planted ? floor : body;
    const corners = points.map((corner, i) => {
      const point = axle && wheels ? steered(corner, axle, wheels) : corner;
      const [px, py, pz] = turn([point[0] * scale, point[1] * scale, (point[2] - PIVOT) * scale]);
      const [nx, ny, nz] = turn(normals[i]);
      const at = toScreen(anchor, x + px, py + lift, pz);
      const glow = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2];
      at.l = Math.max(0.5, Math.min(14.4, 4.2 + 7 * Math.max(0, glow) + 5 * Math.max(0, glow) ** 10));
      if (uv) {
        at.u = uv[i][0] * mat.texture.width * at.w * 0.999;
        at.v = uv[i][1] * mat.texture.height * at.w * 0.999;
      }
      return at;
    });
    raster.quad(...corners, mat, warm);
  }
}

export function drawShadow(raster, anchor, x, yaw = 0, scale = 1) {
  const turn = turner({ yaw: yaw + anchor.turn });
  raster.veil(...[[-1.02, -0.25], [1.2, -0.25], [1.2, 4], [-1.02, 4]].map(([px, pz]) => {
    const [tx, , tz] = turn([px * scale, 0, (pz - PIVOT) * scale]);
    return projectFrom(anchor, x + tx, 0.03, tz);
  }));
}

export { box, facing, loft, slab, wheel, solid, INK };
