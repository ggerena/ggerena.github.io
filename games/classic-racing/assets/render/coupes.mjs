import { FLAT_BLACK, LIVERY, openWheels, refine, running } from './hero-car.mjs';
import { INK, box, door, facing, flat, inset, lens, lerp, loft, paint, ring, slab, solid } from './poly-car.mjs';
import { PASS, RALLY, SPORT, TOURER, TUNER } from './coupe-shapes.mjs';

const GLASS = solid('#1c2a3e');
const SKY = solid('#8fb4d0');
const EMBER = solid('#ff9a84!');
const SHINE = solid('#fffaf0');
const both = (part) => [-1, 1].flatMap(part);

function backWindow(corners) {
  const [a, b, c, d] = corners;
  const at = (across, up) => lerp(lerp(a, b, across), lerp(d, c, across), up).map((v, k) => v + [0, 0.02, -0.03][k]);
  return [inset(GLASS, corners, 0.13, 0.015), facing(SKY, [at(0.12, 0.68), at(0.88, 0.68), at(0.86, 0.88), at(0.14, 0.88)], [0, 0.5, -1])];
}

function cabin({ rear, back, front, nose, height, base, top }, deck, body) {
  const low = (side, z) => [side * base, deck, z];
  const high = (side, z) => [side * top, height, z];
  const tail = [low(-1, rear), low(1, rear), high(1, back), high(-1, back)];
  const crown = (z) => [0, height + 0.035, z];
  return [
    flat(body, tail), ...backWindow(tail), flat(GLASS, [high(-1, front), high(1, front), low(1, nose), low(-1, nose)]),
    ...both((side) => {
      const pane = [low(side, rear), high(side, back), high(side, front), low(side, nose)];
      const middle = (back + front) / 2;
      const pillar = [[base, deck, middle], [top, height, middle], [top, height, middle + 0.1], [base, deck, middle + 0.1]].map(([x, y, z]) => [side * (x + 0.02), y, z]);
      return [
        facing(body, [high(side, back), crown(back), crown(front), high(side, front)], [side * 0.3, 1, 0]),
        flat(body, pane), inset(GLASS, pane, 0.15, 0.012), facing(body, pillar, [side, 0.35, 0]),
      ];
    }),
  ];
}

function tailCap(station, body, low) {
  const rim = ring(station);
  return [[0, 1, 7, 8], [1, 2, 6, 7], [2, 3, 5, 6], [3, 4, 5, 5]].map((at, i) => facing(i ? body : low, at.map((k) => rim[k]), [0, 0.3, -1]));
}

function bumper([, half, sill], low) {
  const [foot, top] = [sill + 0.03, sill + 0.19];
  return [
    ...box(low, [-half * 0.93, half * 0.93], [foot, top], [-0.05, 0]), slab(SHINE, -half * 0.91, half * 0.91, top - 0.022, top, -0.056, [0, 1, -0.6]),
    slab(FLAT_BLACK, -half * 0.62, half * 0.62, 0.2, sill + 0.02, 0.3), slab(INK.black, -0.25, 0.25, sill + 0.2, sill + 0.34, -0.03), slab(INK.plate, -0.19, 0.19, sill + 0.22, sill + 0.32, -0.04),
  ];
}

const exhaust = ({ x, y, r = 0.06 }) => [...lens(INK.chrome, x, y, r, -0.07), ...lens(INK.black, x, y, r * 0.72, -0.078)];

function lamp({ x, y, r, w, h, halo }, braking) {
  const red = braking ? INK.brake : INK.tail;
  if (!r) return [slab(FLAT_BLACK, x - w - 0.03, x + w + 0.03, y - h - 0.03, y + h + 0.03, -0.018), slab(red, x - w, x + w, y - h, y + h, -0.03)];
  return [...lens(FLAT_BLACK, x, y, r + 0.03, -0.018), ...lens(red, x, y, r, -0.028), ...(halo ? lens(braking ? EMBER : INK.black, x, y, r * 0.45, -0.034) : [])];
}

function wing({ y, half, from, to, thick = 0.05, strut = 0, plate = 0 }, deck, mat, edge) {
  return [
    ...box(mat, [-half, half], [y, y + thick], [from, to]),
    ...both((side) => [
      ...(strut ? box(INK.black, [side * strut - 0.03, side * strut + 0.03], [deck - 0.02, y], [from + 0.1, to - 0.04]) : []),
      ...(plate ? box(edge, [side * half - 0.02, side * half + 0.02], [y - plate, y + thick + 0.05], [from - 0.03, to + 0.05]) : []),
    ]),
  ];
}

const fins = ({ count, y }) => Array.from({ length: count }, (_, k) => (k - (count - 1) / 2) * 0.24).flatMap((x) => box(INK.under, [x - 0.02, x + 0.02], [0.27, y], [-0.03, 0.3]));

const badges = (mat, half) => [-1, 1].map((side) => {
  const face = door(mat, side, [1.45, 1.95, 0.36, 0.82]);
  return { ...face, points: face.points.map(([, y, z]) => [side * (half + 0.02), y, z]) };
});

function build({ shape, color, low = color, blade = color, edge = color, tail }, braking) {
  const [body, skirt] = [solid(color), solid(low)];
  const { roof, axles, track } = shape;
  const [end, next] = shape.body;
  return [
    ...openWheels(loft(body, refine(shape.body, 6), skirt), axles), ...running(track, body, axles),
    ...cabin(roof, next[3], body), ...tailCap(end, body, skirt), ...bumper(end, skirt),
    ...(tail.panel ? [slab(INK.black, -end[1] * 0.95, end[1] * 0.95, ...tail.panel, -0.012)] : []),
    ...tail.lamps.flatMap((spot) => lamp(spot, braking)), ...tail.pipes.flatMap(exhaust),
    ...(tail.wing ? wing(tail.wing, end[3], solid(blade), solid(edge)) : []), ...(tail.fins ? fins(tail.fins) : []),
    ...(tail.vents ? both((side) => [slab(INK.black, side * 0.6 - 0.16, side * 0.6 + 0.16, 0.38, 0.47, -0.056)]) : []),
    ...(tail.skirts ? both((side) => box(skirt, [side * 0.97 - 0.03, side * 0.97 + 0.03], [0.13, 0.23], [1.35, 2.8])) : []),
    ...(tail.number ? badges(paint(tail.number, color, low).roundel, shape.body[3][1]) : []),
  ];
}

const pointsOf = (list, z) => list.map(({ x, y }) => [x, y, z]);

export function garageCar(spec, moods) {
  const { shape, tail } = spec;
  return {
    faces: moods.map((braking) => build(spec, braking)), lamps: pointsOf(tail.lamps, -0.03), pipes: pointsOf(tail.pipes, -0.08),
    floor: { half: shape.body[1][1], length: shape.body[shape.body.length - 1][0], axles: shape.axles, track: shape.track },
  };
}

export const rounds = (y, outer, inner, [r, s = r], halo = false) => [-outer, -inner, inner, outer].map((x, k) => ({ x, y, r: k % 3 ? s : r, halo }));
export const bars = (y, x, w, h) => [-x, x].map((at) => ({ x: at, y, w, h }));
export const twin = (x, y, r) => [-x, x].map((at) => ({ x: at, y, r }));

const hero = (shape, tail) => garageCar({ shape, tail, color: LIVERY.red, low: LIVERY.ivory, blade: LIVERY.ivory, edge: LIVERY.red }, [false, true]);

export const HEROES = {
  rally: hero(RALLY, {
    panel: [0.62, 0.86], lamps: rounds(0.74, 0.68, 0.43, [0.095]), pipes: [{ x: 0.5, y: 0.45, r: 0.055 }], number: '3',
    wing: { y: 1.42, half: 0.68, from: 0.06, to: 0.56, thick: 0.06, plate: 0.06 },
  }),
  rain: hero(SPORT, { panel: [0.57, 0.83], lamps: rounds(0.7, 0.71, 0.44, [0.105]), pipes: twin(0.52, 0.42), wing: { y: 1.03, half: 0.84, from: -0.08, to: 0.22, strut: 0.55 } }),
  touge: hero(PASS, { panel: [0.57, 0.83], lamps: rounds(0.7, 0.71, 0.44, [0.105]), pipes: twin(0.52, 0.42), wing: { y: 1.05, half: 0.82, from: -0.1, to: 0.18, strut: 0.6, plate: 0.05 } }),
  street: hero(TUNER, {
    panel: [0.54, 0.8], lamps: rounds(0.67, 0.75, 0.47, [0.12, 0.08]), pipes: [{ x: 0.3, y: 0.4, r: 0.075 }, { x: 0.48, y: 0.4, r: 0.075 }], vents: true, skirts: true,
    wing: { y: 1.14, half: 0.9, from: -0.12, to: 0.2, thick: 0.045, strut: 0.58, plate: 0.05 },
  }),
  summit: hero(TOURER, {
    panel: [0.57, 0.83], lamps: rounds(0.7, 0.73, 0.45, [0.115], true), pipes: twin(0.62, 0.42, 0.065), fins: { count: 4, y: 0.4 },
    wing: { y: 1.12, half: 0.93, from: -0.16, to: 0.16, thick: 0.035, strut: 0.5, plate: 0.14 },
  }),
};
