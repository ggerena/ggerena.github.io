// Procedural textures and materials for the 32-bit circuit. Built once, no image files.
import { CLEAR, material, texture } from './raster.mjs';

export function hash(a, b = 0) {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

export const cell = (u, v, across, along) => hash(Math.floor(u * across), Math.floor(v * along));

const GLYPHS = {
  A: '0111010001111111000110001', B: '1111010001111101000111110', C: '0111110000100001000001111',
  D: '1111010001100011000111110', E: '1111110000111101000011111', G: '0111110000100111000101111',
  H: '1000110001111111000110001', I: '0111000100001000010001110', K: '1000110010111001001010001',
  L: '1000010000100001000011111', N: '1000111001101011001110001', O: '0111010001100011000101110',
  P: '1111010001111101000010000', R: '1111010001111101001010001', S: '0111110000011100000111110',
  T: '1111100100001000010000100', U: '1000110001100011000101110', V: '1000110001010100101000100', X: '1000101010001000101010001',
  2: '1111000001011101000011111', 3: '1111000001011100000111110', 5: '1111110000111100000111110',
  4: '1001010010111110001000010', 7: '1111100010001000100001000', 8: '0111010001011101000101110', 9: '0111010001011110000101110',
};

// Text painter on a grid of 6 x 5 cells per letter; returns true on ink.
export function lettering(text) {
  const across = text.length * 6 - 1;
  return (u, v) => {
    if (u < 0 || u >= 1 || v < 0 || v >= 1) return false;
    const column = Math.floor(u * across);
    const glyph = GLYPHS[text[Math.floor(column / 6)]];
    const inner = column % 6;
    return !!glyph && inner < 5 && glyph[Math.floor(v * 5) * 5 + inner] === '1';
  };
}

const LANE_EDGES = [-0.5, 0, 0.5];
export const near = (x, marks, width) => marks.some((mark) => Math.abs(x - mark) < width);

export function tarmac(x, v, u) {
  const worn = near(Math.abs(x), [0.17, 0.33, 0.67, 0.83], 0.05) ? 0.3 : 0;
  const grain = cell(u, v, 128, 24) * 0.62 + cell(u + 0.37, v, 32, 8) * 0.38;
  if (grain + worn > 0.98) return 3;
  if (grain + worn > 0.62) return 2;
  return grain < 0.3 ? 1 : 0;
}

export const ROAD_EDGE = 1.3;

function road(u, v) {
  const x = u * 2 * ROAD_EDGE - ROAD_EDGE;
  const side = Math.abs(x);
  if (side > 1.12) return cell(u, v, 128, 16) > 0.6 ? 8 : 7;
  if (side > 1.02) return v * 4 % 1 < 0.5 ? 5 : 6;
  if (near(side, [0.985], 0.017)) return 4;
  if (v < 0.45 && near(x, LANE_EDGES, 0.02)) return 4;
  return tarmac(x, v, u);
}

const ROAD_INKS = ['#5a6478', '#687288', '#4b5468', '#3a4254', '#f4f4ec', '#e02c28', '#f4f4ec', '#8c919c', '#7c818e'];

// Sharp copy for the first metres and a smaller, calmer one far away.
export const roadSkin = (inks, paint, moods) => ({
  near: material(inks, texture(256, 128, paint), moods),
  far: material(inks, texture(64, 32, (u, v) => {
    const ink = paint(u, v);
    return ink === 3 ? 2 : ink;
  }), moods),
});
export const RIDGE_ROAD = roadSkin(ROAD_INKS, road);

// Row of adverts: [text, ground, ink] as positions of the material colours.
export function sponsorWall(adverts) {
  const signs = adverts.map(([text, ground, ink]) => ({ ink, ground, reads: lettering(text) }));
  return (u, v) => {
    if (v < 0.1) return 0;
    if (v > 0.93) return 5;
    const at = u * signs.length;
    const { ink, ground, reads } = signs[Math.floor(at)];
    const x = at % 1;
    if (x < 0.07 || x > 0.93) return 3;
    return reads((x - 0.16) / 0.68, (v - 0.24) / 0.54) ? ink : ground;
  };
}
const SPONSORS = [['CLASSIC', 0, 1], ['APEX', 3, 4], ['RACING 93', 1, 0], ['TURBO', 4, 2]];

const CROWD = ['#d8a888', '#f0f0f0', '#c83030', '#3858b0', '#e8c840', '#584038', '#282830', '#58a868'];
export const CROWD_INKS = CROWD;
const crowd = (u, v) => (v * 16 % 1 > 0.82 ? 6 : Math.floor(cell(u, v, 128, 32) * 8));

export const windows = (columns, floors, gapX, gapY) => (u, v) => {
  const x = u * columns % 1;
  const y = v * floors % 1;
  if (x < gapX || y < gapY) return x < 0.08 ? 1 : 0;
  return cell(u, v, columns, floors) > 0.72 ? 3 : 2;
};

function tunnelWall(u, v) {
  const module = u * 2 % 1;
  if (v > 0.93) return 1;
  if (v > 0.86) return 4;
  if (v > 0.4 && v < 0.44) return 5;
  if (v > 0.48 && v < 0.5) return 4;
  if (v > 0.14 && v < 0.26 && module < 0.38) return 6;
  if (v > 0.1 && v < 0.3) return module < 0.44 ? 5 : 0;
  if (u * 4 % 1 < 0.04) return 1;
  return cell(u, v, 32, 16) > 0.55 ? 2 : 3;
}

function tunnelRoof(u, v) {
  const band = Math.abs(v - 0.5);
  const lit = u * 2 % 1 > 0.3 && u * 2 % 1 < 0.68;
  if (lit && band > 0.035 && band < 0.06) return 6;
  if (lit && band > 0.02 && band < 0.075) return 4;
  if (band < 0.17) return band > 0.1 && band < 0.16 ? 3 : 0;
  return u * 2 % 1 < 0.06 ? 1 : 2;
}

const crag = (u, v) => {
  const grain = cell(u, v, 16, 16) * 0.55 + cell(u, v, 32, 32) * 0.45;
  if (v < 0.36 || cell(u, v, 8, 8) > 0.8) return grain > 0.5 ? 4 : 3;
  if (grain > 0.68) return 2;
  return grain > 0.34 ? 1 : 0;
};

const foam = (u, v) => {
  const crest = 0.5 + Math.sin(u * Math.PI * 4) * 0.18 + (cell(u, v, 32, 1) - 0.5) * 0.16;
  if (v > crest) return 0;
  return v > crest - 0.22 ? 1 : 2;
};

const guard = (u, v) => {
  if (v < 0.14) return 0;
  if (v > 0.88) return 3;
  return u * 4 % 1 < 0.03 ? 3 : 1 + (cell(u, v, 32, 8) > 0.7);
};

function chevron(u, v) {
  if (near(u, [0, 1], 0.03) || near(v, [0, 1], 0.05)) return 2;
  return (u * 2 + Math.abs(v - 0.5)) % 1 < 0.42 ? 1 : 0;
}

function palm(u, v) {
  const x = u - 0.5;
  if (v > 0.34 && Math.abs(x - 0.09 * Math.sin((v - 0.34) * 2.4)) < 0.022 + v * 0.012) return v * 32 % 1 < 0.35 ? 1 : 0;
  const reach = Math.hypot(x, (v - 0.27) * 1.25);
  const angle = Math.atan2((v - 0.27) * 1.25 - x * x * 1.7, x);
  const leaf = Math.abs(((angle * 9) / (2 * Math.PI) + 9.2) % 1 - 0.5);
  if (reach > 0.47 || leaf * (0.5 + reach) > 0.2 || (reach > 0.2 && hash(Math.floor(reach * 60), Math.floor(angle * 9)) < 0.22)) return CLEAR;
  return v < 0.24 ? 4 - (leaf > 0.14) : 2 + (leaf < 0.08);
}

export function board(text) {
  const reads = lettering(text);
  return texture(128, 32, (u, v) => {
    if (near(u, [0, 1], 0.015) || near(v, [0, 1], 0.07)) return 2;
    return reads((u - 0.09) / 0.82, (v - 0.22) / 0.56) ? 1 : 0;
  });
}

function finish(u, v) {
  if (near(v, [0, 1], 0.05)) return 1;
  if (u < 0.12 || u > 0.88) return (Math.floor(u * 32) + Math.floor(v * 6)) % 2;
  if (u > 0.33 && u < 0.67) return NINETY_THREE((u - 0.37) / 0.26, (v - 0.14) / 0.72) ? 2 : 0;
  const slant = (u * 9 + (u < 0.5 ? v : -v) + 1) % 1;
  if (slant < 0.42) return 2;
  return slant < 0.5 || slant > 0.92 ? 0 : 3;
}
const NINETY_THREE = lettering('93');

const checks = (u, v) => ((Math.floor(u * 16) + Math.floor(v * 2)) % 2);

export const MAT = {
  sponsors: material(['#f4f4f4', '#d81820', '#f4f4f4', '#f8d000', '#1030c8', '#30343c'], texture(256, 32, sponsorWall(SPONSORS))),
  crowd: material(CROWD, texture(128, 32, crowd)),
  tower: material(['#d8c4a8', '#b8a288', '#5888a0', '#a8d0dc'], texture(64, 128, windows(8, 20, 0.45, 0.4))),
  glassTower: material(['#c0ccd8', '#8c9cb0', '#2c5c94', '#7cb8e0'], texture(64, 128, windows(10, 24, 0.16, 0.3))),
  greyTower: material(['#98a0ac', '#707884', '#384858', '#b8c8d0'], texture(64, 128, windows(12, 16, 0.3, 0.5))),
  tunnelWall: material(['#241a0e', '#3c2e1c', '#7a6846', '#86724e', '#9c8458', '#b8842c', '#ffd878!'], texture(64, 64, tunnelWall)),
  tunnelRoof: material(['#4a3c26', '#4e402a', '#625238', '#5a4a30', '#a07c3c', '#f0c860!', '#ffe49c!'], texture(32, 128, tunnelRoof)),
  guard: material(['#ffffff', '#dce0e4', '#c8ccd4', '#84888f'], texture(64, 16, guard)),
  chevron: material(['#0c1450', '#ffc818', '#e8e8f0'], texture(64, 32, chevron)),
  palm: material(['#b49468', '#8c6c44', '#1c6028', '#349038', '#68c048'], texture(64, 64, palm)),
  start: material(['#f8f8f8', '#e01820', '#101018'], board('START')),
  check: material(['#f8f8f8', '#e01820', '#2038b8'], board('CHECK POINT')),
  finish: material(['#f8f8f8', '#101018', '#e01820', '#1838d0'], texture(128, 32, finish)),
  blueGlass: material(['#a8d4f0', '#5c94c4', '#1454a4', '#3c90d8'], texture(64, 128, windows(8, 20, 0.12, 0.22))),
  redDeck: material(['#d82c24']),
  ochre: material(['#7c4c24', '#a86c34', '#cc9450', '#2c7c30', '#4cac3c'], texture(64, 64, crag)),
  beach: material(['#f4ead0', '#e6d8b4'], texture(32, 32, (u, v) => +(cell(u, v, 32, 32) > 0.72))),
  foam: material(['#ffffff', '#a8f0ec', '#48d0d0'], texture(64, 16, foam)),
  shallow: material(['#48d0d0', '#34bcc8'], texture(32, 16, (u, v) => +(cell(u, v, 16, 16) > 0.6))),
  checks: material(['#f8f8f8', '#101018'], texture(32, 4, checks)),
  concrete: material(['#a4a8a8', '#8c9090'], texture(32, 32, (u, v) => +(cell(u, v, 32, 32) > 0.6 || v * 4 % 1 < 0.08))),
  paving: material(['#8c9098']),
  sand: material(['#d8c890']),
  steel: material(['#8890a0']),
  girder: material(['#8c3420']),
  blue: material(['#1838d0']),
  white: material(['#f4f4f8']),
  red: material(['#e02020']),
  dark: material(['#20222c']),
};
