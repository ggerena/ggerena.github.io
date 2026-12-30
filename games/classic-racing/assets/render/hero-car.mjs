// The player's car: red over ivory, four round lamps, flared arches and a wing. Each generation rebuilds the same car with better means.
import { COUPE, INK, LOW_COUPE, STOCK, box, buildCabin, facing, lens, loft, paint, rearWing, slab, solid, tailCap, wheel } from './poly-car.mjs';

export const LIVERY = { red: '#e0141e', ivory: '#f6ead0' };
export const LAMP_SPOTS = [-0.72, -0.43, 0.43, 0.72];
const AXLES = [0.78, 3.3];
const HUB = 0.34;
const ARCH = { inner: 0.39, outer: 0.52, cut: 0.4, steps: 7 };
const FLAT_BLACK = solid('#1a1b22');
const HALO = solid('#ff8a78!');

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

function chassis(side, track) {
  return AXLES.flatMap((z) => {
    const out = side * trackAt(track, z);
    const [x, near, far] = [side * 0.76, z - 0.5, z + 0.5];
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

const openWheels = (faces) => faces.filter(({ points }) => {
  const [x, y, z] = [0, 1, 2].map((k) => points.reduce((sum, point) => sum + point[k], 0) / points.length);
  return Math.abs(x) < 0.8 || y > 0.7 || AXLES.every((axle) => Math.abs(z - axle) > ARCH.cut);
});

function lamps(y, braking, { radius = 0.12, ring = false } = {}) {
  const red = braking ? INK.brake : INK.tail;
  return LAMP_SPOTS.flatMap((x) => [
    ...lens(FLAT_BLACK, x, y, radius + 0.03, -0.018), ...lens(red, x, y, radius, -0.026),
    ...(ring ? lens(braking ? HALO : INK.black, x, y, radius * 0.5, -0.032) : []),
  ]);
}

const pipes = () => [-1, 1].flatMap((side) => box(INK.chrome, [side * 0.46 - 0.08, side * 0.46 + 0.08], [0.2, 0.3], [-0.09, 0]));

const running = (track, mat) => [-1, 1].flatMap((side) => [...chassis(side, track), ...AXLES.flatMap((z) => flare(mat, side, z, trackAt(track, z) + 0.02))]);

// 1993-1997: the boxy coupe. `parts` is how finely the body is modelled.
export function classicHero({ shape = COUPE, parts, number = '3', wing = LIVERY.ivory, roof = LIVERY.red, track = 1.04 }, braking) {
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
export const HERO_64 = classicHero({ parts: 5 });
export const STOCK_HERO = [false, true].map((braking) => classicHero({ shape: STOCK, parts: 2, number: '7', wing: '#f8d020', roof: '#1c48e0', track: 1.07 }, braking));

const BODY = refine([
  [0, 0.94, 0.26, 0.86], [0.5, 1.02, 0.18, 0.9], [1.2, 1, 0.15, 0.86], [2, 0.96, 0.15, 0.8], [2.9, 1, 0.15, 0.76], [3.6, 0.97, 0.16, 0.64], [4.25, 0.78, 0.22, 0.44],
]);
const CABIN = refine([[0.35, 0.66, 0.8, 0.88], [1, 0.7, 0.8, 1.1], [1.7, 0.68, 0.8, 1.23], [2.3, 0.68, 0.76, 1.16], [3.1, 0.72, 0.7, 0.78]]);
const ROOF = refine([[1.05, 0.5, 1.08, 1.13], [1.7, 0.52, 1.16, 1.25], [2.2, 0.5, 1.12, 1.19]], 3);

const rear = (mat, [low, y0], [high, y1], z = 0) => facing(mat, [[-low, y0, z], [low, y0, z], [high, y1, z], [-high, y1, z]], [0, 0.2, -1]);

function modernShell(body, low) {
  const [, half, sill, deck] = BODY[0];
  return [
    ...loft(body, BODY, low), ...loft(INK.glass, CABIN), ...loft(body, ROOF),
    rear(low, [half * 0.88, sill], [half, 0.53]), rear(body, [half, 0.53], [half * 0.95, deck - 0.09]), rear(body, [half * 0.95, deck - 0.09], [half * 0.8, deck + 0.02]),
    rear(INK.black, [0.66, 0.2], [0.8, 0.4], -0.012), slab(INK.plate, -0.2, 0.2, 0.47, 0.58, -0.02), ...pipes(),
    facing(body, [[-0.8, deck + 0.05, 0.02], [0.8, deck + 0.05, 0.02], [0.74, deck + 0.02, 0.4], [-0.74, deck + 0.02, 0.4]], [0, 1, -0.2]),
  ];
}

const stretch = (faces, by) => faces.map((face) => ({ ...face, points: face.points.map((point) => point.map((v, i) => v * by[i])) }));

export function modernRival(color) {
  const body = solid(color);
  return [
    ...modernShell(body, body), rear(INK.black, [0.88, 0.6], [0.87, 0.75], -0.012), slab(INK.brake, -0.84, 0.84, 0.66, 0.7, -0.024),
    ...[-1, 1].flatMap((side) => [...wheel(side, 0.78), ...wheel(side, 3.3), slab(INK.brake, side * 0.74 - 0.12, side * 0.74 + 0.12, 0.64, 0.76, -0.03)]),
  ];
}

function shortCoupe(color, sill) {
  const [body, low] = [solid(color), solid(sill)];
  return [
    ...modernShell(body, low), rear(INK.black, [0.88, 0.58], [0.87, 0.77], -0.012),
    facing(body, [[-0.05, 0.88, 0.32], [0.05, 0.88, 0.32], [0.05, 1.13, 0.98], [-0.05, 1.13, 0.98]], [0, 0.8, -0.6]),
    ...[-1, 1].flatMap((side) => [...wheel(side, 0.78), ...wheel(side, 3.3), slab(INK.brake, side * 0.6 - 0.23, side * 0.6 + 0.23, 0.63, 0.73, -0.03)]),
  ];
}

export const mountainRivals = () => [
  stretch(shortCoupe('#ece9dc', '#16171d'), [1, 1, 0.94]), stretch(modernRival('#2c62c8'), [0.94, 1.1, 0.86]),
  stretch(modernRival('#c4703a'), [1.03, 0.9, 1.02]), stretch(modernRival('#7844b4'), [1, 0.97, 1.06]),
];

// wing: height over the boot; plates: closed ends; skirts: side blades.
export function modernHero({ wing, plates = 0, skirts = false, ring = false, track = 1.05 }) {
  const [red, ivory, deck] = [solid(LIVERY.red), solid(LIVERY.ivory), BODY[0][3]];
  const blade = deck + wing;
  return [
    ...openWheels(modernShell(red, ivory)), ...running(track, red), slab(INK.black, -0.9, 0.9, 0.55, 0.83, -0.014), ...lamps(0.69, false, { radius: 0.115, ring }),
    ...box(ivory, [-0.98, 0.98], [blade, blade + 0.06], [-0.14, 0.26]),
    ...[-1, 1].flatMap((side) => [
      ...box(INK.black, [side * 0.6 - 0.04, side * 0.6 + 0.04], [deck, blade], [0, 0.16]),
      ...(plates ? box(red, [side * 0.99 - 0.025, side * 0.99 + 0.025], [blade - plates, blade + 0.12], [-0.18, 0.32]) : []),
      ...(skirts ? box(FLAT_BLACK, [side * 0.99 - 0.03, side * 0.99 + 0.03], [0.12, 0.2], [1.3, 2.8]) : []),
    ]),
  ];
}
