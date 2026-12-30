// The player's car: red over ivory, four round lamps, flared arches and a wing. Each generation rebuilds the same car with better means.
import { INK, LOW_COUPE, STOCK, box, buildCabin, facing, lens, loft, paint, rearWing, slab, solid, tailCap, wheel } from './poly-car.mjs';

export const LIVERY = { red: '#e0141e', ivory: '#f6ead0' };
export const LAMP_SPOTS = [-0.72, -0.43, 0.43, 0.72];
const AXLES = [0.78, 3.3];
const HUB = 0.34;
const ARCH = { inner: 0.39, outer: 0.52, cut: 0.4, steps: 7 };
export const FLAT_BLACK = solid('#1a1b22');

export function refine(stations, parts = 4) {
  const bend = (k, i, t) => {
    const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map((at) => stations[Math.max(0, Math.min(stations.length - 1, at))][k]);
    return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  };
  const curve = stations.slice(1).flatMap((_, i) => Array.from({ length: parts }, (__, p) => [0, 1, 2, 3].map((k) => bend(k, i, p / parts))));
  return [...curve, stations[stations.length - 1]];
}

// Everything that stays on the road while the body leans.
const planted = (faces, axle) => faces.map((face) => ({ ...face, floor: true, axle }));

const trackAt = (track, z) => (z > 2 ? track - 0.05 : track);

function chassis(side, track, axles) {
  return axles.flatMap((z) => {
    const out = side * trackAt(track, z);
    const [x, near, far] = [side * Math.min(0.76, track - 0.28), z - 0.5, z + 0.5];
    const liner = facing(INK.black, [[x, 0.14, near], [x, 0.14, far], [x, 0.8, far], [x, 0.8, near]], [side, 0, 0]);
    return [...planted([liner]), ...planted(wheel(side, z, out), z > 2 ? [out, z] : undefined)];
  });
}

function flare(mat, side, z, x) {
  const spot = (step, radius, out) => {
    const angle = Math.PI * (0.05 + (0.9 * step) / ARCH.steps);
    return [side * out, HUB + Math.sin(angle) * radius, z + Math.cos(angle) * radius];
  };
  return Array.from({ length: ARCH.steps }, (_, k) => {
    const rise = Math.sin((Math.PI * (k + 0.5)) / ARCH.steps);
    return [
      facing(mat, [spot(k, ARCH.inner, x), spot(k + 1, ARCH.inner, x), spot(k + 1, ARCH.outer, x - 0.02), spot(k, ARCH.outer, x - 0.02)], [side, 0.35 * rise, 0]),
      facing(mat, [spot(k, ARCH.outer, x - 0.02), spot(k + 1, ARCH.outer, x - 0.02), spot(k + 1, ARCH.outer, x - 0.24), spot(k, ARCH.outer, x - 0.24)], [side * 0.4, rise, 0]),
    ];
  }).flat();
}

export const openWheels = (faces, axles = AXLES) => faces.filter(({ points }) => {
  const [x, y, z] = [0, 1, 2].map((k) => points.reduce((sum, point) => sum + point[k], 0) / points.length);
  return Math.abs(x) < 0.8 || y > 0.7 || axles.every((axle) => Math.abs(z - axle) > ARCH.cut);
});

function lamps(y, braking) {
  const red = braking ? INK.brake : INK.tail;
  return LAMP_SPOTS.flatMap((x) => [...lens(FLAT_BLACK, x, y, 0.15, -0.018), ...lens(red, x, y, 0.12, -0.026)]);
}

const pipes = () => [-1, 1].flatMap((side) => box(INK.chrome, [side * 0.46 - 0.08, side * 0.46 + 0.08], [0.2, 0.3], [-0.09, 0]));

export const running = (track, mat, axles = AXLES) => [-1, 1].flatMap((side) => [...chassis(side, track, axles), ...axles.flatMap((z) => flare(mat, side, z, trackAt(track, z) + 0.02))]);

// 1993-1994: the boxy coupe. `parts` is how finely the body is modelled.
export function classicHero({ shape, parts, number = '3', wing = LIVERY.ivory, roof = LIVERY.red, track = 1.04 }, braking) {
  const colors = { ...paint(number, LIVERY.red, LIVERY.ivory, wing, roof), low: solid(LIVERY.ivory) };
  const deck = shape.body[0][3];
  return [
    ...openWheels(loft(colors.body, refine(shape.body, parts), colors.low)),
    ...tailCap(colors, shape.body[0]), ...buildCabin(shape, colors), ...running(track, colors.body),
    slab(INK.black, -0.9, 0.9, deck - 0.39, deck - 0.09, -0.012), slab(INK.under, -0.86, 0.86, 0.18, 0.34, -0.012),
    slab(INK.plate, -0.2, 0.2, deck - 0.32, deck - 0.17, -0.024),
    ...lamps(deck - 0.24, braking), ...pipes(), ...rearWing(shape, colors.wing),
  ];
}

export const HERO = [false, true].map((braking) => classicHero({ shape: LOW_COUPE, parts: 2 }, braking));
export const STOCK_HERO = [false, true].map((braking) => classicHero({ shape: STOCK, parts: 2, number: '7', wing: '#f8d020', roof: '#1c48e0', track: 1.07 }, braking));
