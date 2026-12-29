// Rear views at one cell per pixel. Part: [layer, left, top, width, height, inks, spread].
// Layer 0 is the tail and layer 3 the nose; turning slides the far layers sideways.
// Several inks shade the part from top to bottom; spread widens both sides on every row.
import { createGrid, createSprite } from './pixel-runs.mjs';

export const CAR_W = 136;
export const CAR_H = 100;
const SLIDE = 5;

const mirrored = (parts) => parts.flatMap((part) => {
  const [layer, left, top, w, ...rest] = part;
  return [part, [layer, -left - w, top, w, ...rest]];
});

const wheels = (left, w, h) => mirrored([
  [0, left, h, w, h, 'k'], [0, left + 2, h - 4, w - 4, 1, 'g'], [0, left + 2, h - 7, w - 4, 1, 'g'],
  [0, left + 5, h - 5, 2, 5, 'g'], [0, left + w - 6, h - 5, 2, 5, 'g'], [0, left + 1, 1, w - 2, 1, 'n'],
]);

const DRIVER = ['....hhhHh......', '...hhHHHhhh....', '..hhHhhHHhhh...', '..hHhhhhHhhhh..', '.hhhhHhhhHhhh..', '.hhhHHhhhhHhh..', '.shhhhhhhhhhS..', 'sshhhhHhhhhhSS.', '.shhhhhhhhhhS..', '..hhhhhhhhhh...', '...hhhhhhhh....', '....ssssSS.....', '....sssSSS.....', '.bbblllbbbbbB..', 'bbllllbbbbbbBB.', 'blllbbbbbbBBBB.', 'bbbbbbbbbbBBBBB', 'sbbbbbbbbBBBBBS'];
const BLONDE = [
  ['.....yyyyy......', '...yyzzyyyyy....', '..yyzzyyyyyyy...', '..yzyyyyzyyyyy..', '.yyzyyyyyzyyyYy.', '.yyyyyyyyyyyyYyY', '.yyyzyyyyyyyYy.Y', '.YyyyzyyyyyyYYy.', '.YyyyyyyyyyYy.yY', '..YyyyzyyyyY.Y..', '..YYyyyyyyY...Y.', '...Y.ssssSY.....', '.....sssSS......', '...sppppppPs....', '..sspppppPPsS...', '..ssppppPPPsS...', '..ssppppPPPSS...', '..sSpppPPPPSS...'],
  ['.....yyyyyy.....', '...yyzzyyyyyy.yy', '..yyzzyyyyyyyyyY', '..yzyyyyzyyyyyY.', '.yyzyyyyyzyyyyyy', '.yyyyyyyyyyyyyYY', '.yyyzyyyyyyyyY..', '.YyyyzyyyyyyYyyy', '.YyyyyyyyyyYYyY.', '..YyyyzyyyyY.Y..', '..YYyyyyyyYy....', '....Yssss.Y.....', '.....sssSS......', '...sppppppPs....', '..sspppppPPsS...', '..ssppppPPPsS...', '..ssppppPPPSS...', '..sSpppPPPPSS...'],
];

const LAMP = ['..rrrrr..', '.rRRRRRr.', 'rRQQRRRRr', 'rRQRRRRRr', 'rRRRRRRRr', 'rRRRRRRRr', 'rRRRRRRRr', '.rRRRRRr.', '..eeeee..'];

const CONVERTIBLE = [
  [2, -31, 63, 62, 1, 'L'], [2, -32, 62, 64, 2, 'oD', 0.5], [2, -31, 60, 62, 12, 'VvvvUU'],
  [2, -24, 60, 7, 11, 'V', -0.1], [2, -13, 60, 3, 11, 'V'], [2, 20, 60, 4, 11, 'V'],
  ...mirrored([[2, -33, 61, 2, 13, 'LoD', 0], [2, -46, 59, 9, 5, 'LWcoD'], [2, -45, 60, 7, 1, 'o'], [2, -38, 56, 5, 2, 'DE']]),
  [1, -33, 51, 66, 4, 'tT'], [1, -8, 54, 16, 6, 'tT'],
  [1, -26, 67, DRIVER], [1, 9, 67, BLONDE],
  [1, -34, 49, 68, 2, 'kn', 1], [0, -31, 47, 62, 4, 'oLkk', 0.5],
  [0, -38, 48, 6, 4, 'LM', 1], [0, 32, 48, 6, 4, 'Lo', 1],
  [0, -42, 44, 84, 6, 'oLoooD', 1.2], [0, -28, 45, 56, 2, 'kg'],
  [0, -49, 38, 98, 1, 'M'], [0, -50, 37, 100, 13, 'knnnnnnnnnnnk'],
  [0, -29, 35, 58, 1, 'g'], [0, -29, 32, 58, 1, 'g'], [0, -29, 29, 58, 1, 'g'], [0, -4, 35, 8, 7, 'cWWcG'], [0, -2, 33, 4, 3, 'o'],
  ...mirrored([
    [0, -38, 50, 4, 6, 'nk'], [0, -47, 53, 5, 6, 'oD'],
  ]),
  [0, -46, 53, 92, 4, 'iiiI'],
  ...[-48, -37, 28, 39].map((left) => [0, left, 36, LAMP]),
  [0, -50, 24, 100, 1, 'w'], [0, -50, 23, 100, 13, 'iiiiiiIIIIEEE', -0.15],
  [0, -40, 21, 25, 2, 'L'], [0, -35, 21, 12, 1, 'M'], [0, 17, 20, 20, 1, 'L'],
  [0, -27, 15, 54, 8, 'knkkknnk'], [0, -13, 24, 26, 10, 'G'], [0, -12, 23, 24, 8, 'wWWWWWWc'],
  ...mirrored([[0, -24, 13, 5, 5, 'cWgkG'], [0, -18, 13, 5, 5, 'cWgkG'], [0, -23, 11, 3, 2, 'k'], [0, -17, 11, 3, 2, 'k'], [0, -30, 17, 10, 1, 'c'], [0, -49, 19, 4, 3, 'aA']]),
  [0, -9, 21, ['kkk.kk...kkk..k', 'k...k.k..k.k.kk', 'k...kk...kkk..k', 'k...k.k....k..k', 'kkk.k.k..kkk..k']],
];

const COUPE = [
  [2, -27, 54, 54, 3, 'MLo', 1], [2, -29, 51, 58, 13, 'okkkkkkkkkkkk', 0.6], [2, -27, 49, 54, 10, 'uvvuUU', 0.5],
  ...[47, 44, 41].map((top) => [1, -31, top, 62, 1, 'n']), [2, -20, 49, 9, 9, 'V', -0.2],
  [1, -40, 40, 80, 5, 'LooD', 1.5], [0, -48, 43, 96, 3, 'MoD'], ...mirrored([[0, -40, 40, 5, 4, 'D']]),
  [0, -49, 34, 98, 23, 'LoooooooooooDDDDDEE'], [0, -46, 30, 92, 10, 'k'],
  ...mirrored([[0, -45, 29, 20, 8, 'RRrrre'], [0, -45, 29, 6, 8, 'aaA'], [0, -30, 29, 4, 4, 'wW'], [0, -38, 28, 6, 2, 'Q'], [0, -30, 13, 8, 4, 'cgk']]),
  [0, -24, 28, 48, 1, 'g'], [0, -24, 25, 48, 1, 'g'], [0, -11, 28, 22, 7, 'wWc'], [0, -7, 26, 14, 2, 'B'], [0, -34, 15, 68, 5, 'nk'],
];

const SEDAN = [
  [2, -28, 57, 56, 2, 'ML', 0.6], [2, -29, 55, 58, 15, 'ooooD', 0.5], [2, -26, 53, 52, 12, 'uvvvUU', 0.4],
  [2, -20, 53, 11, 12, 'V', -0.2], [2, 8, 53, 3, 12, 'V'], ...mirrored([[2, -18, 47, 10, 6, 'nk']]),
  [1, -42, 42, 84, 6, 'MLoooD', 0.8], [0, -49, 37, 98, 25, 'LoooooooooDDDDEE'], [0, -47, 33, 94, 1, 'c'],
  ...mirrored([[0, -46, 31, 17, 8, 'RRrre'], [0, -46, 31, 17, 2, 'aA'], [0, -34, 28, 5, 4, 'wW'], [0, -43, 28, 5, 1, 'Q'], [0, -28, 10, 7, 3, 'cg']]),
  [0, -27, 31, 54, 8, 'oDDDDDDL'], [0, -11, 30, 22, 7, 'wWc'], [0, -7, 28, 14, 2, 'k'], [0, -50, 19, 100, 6, 'WcGgnn'],
];

const CAMPER = [
  [2, -30, 90, 60, 3, 'MaA'], [1, -39, 87, 4, 5, 'g'], [1, 35, 87, 4, 5, 'g'], [1, -39, 86, 78, 1, 'c'],
  [1, -38, 83, 76, 5, 'wwWWc', 1], [1, -43, 78, 86, 30, 'WWWWWWWWc'], [1, -37, 74, 74, 21, 'k'], [1, -36, 73, 72, 19, 'uvvvvUU'],
  [1, -30, 73, 14, 19, 'V', -0.3], [1, 12, 73, 5, 19, 'V'], ...mirrored([[1, -35, 72, 9, 17, 'pP']]), [1, -36, 57, 72, 1, 'c'],
  [0, -46, 50, 92, 2, 'cW'], [0, -46, 48, 92, 35, 'LooooooooooooDDDDE'], [0, -30, 46, 60, 1, 'D'], [0, -30, 24, 60, 1, 'D'], [0, -6, 27, 12, 2, 'cG'],
  ...mirrored([[0, -44, 42, 9, 17, 'k'], [0, -43, 41, 7, 5, 'aaA'], [0, -43, 35, 7, 5, 'Rrr'], [0, -43, 29, 7, 3, 'wW'], [0, -30, 46, 1, 22, 'D']]),
  [0, -12, 42, 24, 9, 'cwWWWWWc'], [0, -8, 39, 16, 3, 'B'], [0, -48, 20, 96, 7, 'WWcGgn'],
];

const RACER = [
  [2, -24, 53, 48, 3, 'ML', 1.4], [2, -27, 50, 54, 11, 'o', 0.8], [2, -24, 49, 48, 9, 'uvvUU', 0.7], [2, -17, 49, 8, 9, 'V', -0.2],
  [1, -44, 40, 88, 6, 'MooooD', 0.8], ...mirrored([[0, -38, 47, 4, 8, 'nk']]), [0, -48, 51, 96, 4, 'MoDE'],
  [0, -50, 35, 100, 25, 'MooooooooDDDDDEE'], ...mirrored([[2, -9, 54, 6, 4, 'b'], [1, -11, 41, 7, 7, 'b'], [0, -11, 51, 7, 3, 'b'], [0, -11, 35, 7, 21, 'bbbbB']]),
  ...mirrored([[0, -46, 32, 12, 10, 'n'], [0, -45, 31, 10, 8, 'RRrre', 0], [0, -43, 29, 4, 2, 'Q'], [0, -31, 31, 9, 8, 'n'], [0, -30, 30, 7, 6, 'aaA'], [0, -24, 12, 8, 5, 'cWgk']]),
  [0, -36, 18, 72, 7, 'gnk'], [0, -11, 26, 22, 7, 'wWc'], [0, -7, 24, 14, 2, 'k'],
];

const BUBBLE = [
  [2, -16, 61, 32, 2, 'ML', 4], [2, -25, 59, 50, 5, 'Lo', 1.2], [2, -31, 54, 62, 14, 'ooooD', 0.5],
  [2, -20, 55, 40, 12, 'uvvvUU', 0.6], [2, -15, 55, 9, 12, 'V', -0.2], [1, -30, 44, 60, 6, 'MLo', 1.2],
  [0, -36, 40, 72, 28, 'LoooooooooooDDDDEE', 0.35], ...[37, 35, 33].map((top) => [0, -15, top, 30, 1, 'E']),
  ...mirrored([[0, -46, 32, 14, 3, 'ML', 0.7], [0, -49, 29, 18, 17, 'oooooDDDEE'], [0, -45, 29, 9, 11, 'n'], [0, -44, 28, 7, 9, 'aRRrre'], [0, -42, 26, 3, 2, 'Q'], [0, -20, 11, 7, 4, 'cWgk']]),
  [0, -10, 29, 20, 7, 'wWc'], [0, -6, 27, 12, 2, 'k'], [0, -47, 17, 94, 5, 'WwcGg'],
];

function stampPart(grid, pose, [layer, left, top, w, h, inks = 'o', spread = 0]) {
  const x0 = CAR_W / 2 + left + pose * layer * SLIDE;
  for (let y = 0; y < h; y++) {
    const grow = Math.round(spread * y);
    const ink = inks[Math.floor((y * inks.length) / h)];
    for (let x = -grow; x < w + grow; x++) grid.put(x0 + x, CAR_H - top + y, ink);
  }
}

function stampDrawing(grid, pose, [layer, left, top, rows]) {
  rows.forEach((row, y) => [...row].forEach((ink, x) => {
    if (ink !== '.') grid.put(CAR_W / 2 + left + pose * layer * SLIDE + x, CAR_H - top + y, ink);
  }));
}

const FLANK = 17;

function flankInk(x, up, { roof, vents }) {
  if (up > roof - 2) return 'L';
  if (Math.hypot(x - 11, (up - 7) * 0.62) < 4.6) return Math.hypot(x - 11, (up - 7) * 0.62) < 2 ? 'c' : 'k';
  if (vents && x > 1 && x < 11 && up > 15 && up < 32) return up % 4 < 2 ? 'k' : 'D';
  if (up > 46) return x > 2 && x < 15 && up > 56 && up < 72 ? 'v' : 'W';
  return up < 12 ? 'E' : 'D';
}

// The side that shows while turning: air intakes, front wheel and sill.
function stampFlank(grid, pose, body) {
  for (let x = 0; x < FLANK; x++) {
    for (let up = 1 + Math.round(x * 0.2); up < body.roof - x * 0.35; up++) {
      grid.put(CAR_W / 2 - 0.5 + pose * (body.half + x), CAR_H - up, flankInk(x, up, body));
    }
  }
}

// Broken reflections over the flat paint, so the bodywork reads as polished metal.
function polish({ cells }, shine) {
  cells.forEach((row, y) => row.forEach((ink, x) => {
    if (ink !== 'o' && ink !== 'D') return;
    const wave = Math.sin(x * 0.16 + y * 0.75) + Math.sin(x * 0.09 - y * 0.52 + 2);
    if (wave > shine) row[x] = ink === 'o' ? 'L' : 'o';
    if (wave < -shine - 0.18) row[x] = ink === 'o' ? 'D' : 'E';
  }));
}

function buildCar({ parts, tyres, ...body }, pose, frame) {
  const grid = createGrid(CAR_W, CAR_H);
  if (pose) stampFlank(grid, pose, body);
  for (const part of [...wheels(...tyres), ...parts]) {
    const art = Array.isArray(part[3]) && part[3];
    if (art) stampDrawing(grid, pose, [...part.slice(0, 3), Array.isArray(art[0]) ? art[frame] : art]);
    else stampPart(grid, pose, part);
  }
  polish(grid, body.shine || 1.78);
  return createSprite(grid);
}

const posesOf = (body, frame = 0) => [-1, 0, 1].map((pose) => buildCar(body, pose, frame));

const HERO = { parts: CONVERTIBLE, tyres: [-48, 20, 12], half: 47, roof: 42, vents: true, shine: 1.62 };
export const HERO_ART = [0, 1].map((frame) => posesOf(HERO, frame));

export const RIVAL_ART = [
  { parts: COUPE, tyres: [-47, 18, 13], half: 46, roof: 38, vents: true },
  { parts: SEDAN, tyres: [-46, 15, 14], half: 46, roof: 40 },
  { parts: CAMPER, tyres: [-44, 14, 15], half: 43, roof: 80 },
  { parts: RACER, tyres: [-49, 20, 13], half: 47, roof: 38, vents: true },
  { parts: BUBBLE, tyres: [-46, 14, 14], half: 44, roof: 34 },
].map((body) => posesOf(body));
