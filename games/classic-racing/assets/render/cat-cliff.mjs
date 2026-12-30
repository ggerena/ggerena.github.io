import { cell, hash } from './apex-textures.mjs';
import { BEND_GAIN, anchorAt, projectFrom } from './apex-view.mjs';
import { CLEAR, DAY, material, texture } from './raster.mjs';

const [LIGHT, MIDDLE, DEEP] = [0, 1, 2];
const CLIFF = { from: 240, beyond: 60, left: -96, right: 72, tall: 76, columns: 12, turn: 1.2 };
const HEAD = { x: 0.5, y: 0.47, wide: 0.215, tall: 0.31 };
const EDGE_U = 0.05;

const inside = (x, y, rx, ry) => (x / rx) ** 2 + (y / ry) ** 2 < 1;

function triangle(x, y, [ax, ay], [bx, by], [cx, cy]) {
  const side = (px, py, qx, qy) => (x - px) * (qy - py) - (y - py) * (qx - px);
  const turns = [side(ax, ay, bx, by), side(bx, by, cx, cy), side(cx, cy, ax, ay)];
  return turns.every((v) => v <= 0) || turns.every((v) => v >= 0);
}

const ear = (x, y, grow = 0) => triangle(Math.abs(x), y, [0.76 + grow * 0.6, 1.5 + grow], [0.14 - grow, 0.78 - grow], [1.02 + grow, 0.3 - grow]);
const head = (x, y, grow = 0) => inside(x, y, 1 + grow, 1 + grow) || ear(x, y, grow);

function face(x, y) {
  const away = Math.abs(x);
  if (triangle(away, y, [0.75, 1.24], [0.4, 0.84], [0.86, 0.6])) return DEEP;
  if (inside(away - 0.43, y - 0.14, 0.2, 0.25)) return inside(away - 0.48, y - 0.22, 0.07, 0.08) ? LIGHT : DEEP;
  if (triangle(x, y, [-0.15, -0.18], [0.15, -0.18], [0, -0.36])) return DEEP;
  if (y < -0.36 && Math.abs(Math.hypot(away - 0.2, y + 0.36) - 0.2) < 0.055) return DEEP;
  if (away > 0.55 && away < 1.1 && [-0.24, -0.46].some((row) => Math.abs(y - row - (away - 0.55) * (row + 0.35) * 0.6) < 0.035)) return DEEP;
  if (inside(away - 0.2, y + 0.42, 0.34, 0.26)) return LIGHT;
  return x + y * 0.5 < 0.42 ? LIGHT : MIDDLE;
}

function strata(u, up) {
  if (cell(u, up, 48, 5) > 0.86) return DEEP;
  return cell(u, up, 12, 20) > 0.45 ? MIDDLE : LIGHT;
}

export function carvedCat(u, v) {
  const up = 1 - v;
  const [x, y] = [(u - HEAD.x) / HEAD.wide, (up - HEAD.y) / HEAD.tall];
  if (head(x, y)) return face(x, y);
  const rim = 0.74 + hash(Math.floor(u * 22), 5) * 0.12 - Math.max(0, EDGE_U - Math.min(u, 1 - u)) * 6;
  if (up > rim) return CLEAR;
  if (head(x, y, 0.14)) return DEEP;
  return up > rim - 0.03 ? LIGHT : Math.max(MIDDLE, strata(u, up));
}

const ROCK = material(['#f2bd68', '#c07a34', '#5e3115'], texture(256, 128, carvedCat), [{ ...DAY, reach: 0.22 }]);

function headingAt({ distance, track }) {
  let heading = 0;
  for (let d = CLIFF.from; d < distance % track.lap; d += 2) heading -= track.curveAt(d) * BEND_GAIN * 2;
  return heading;
}

export function drawCatCliff(raster, view) {
  const at = view.distance % view.track.lap;
  const heading = view.distance && at < CLIFF.from + 200 ? headingAt(view) : CLIFF.turn;
  if (heading >= CLIFF.turn) return false;
  const ahead = CLIFF.beyond + CLIFF.from - Math.min(at, CLIFF.from);
  const [cos, sin] = [Math.cos(heading), Math.sin(heading)];
  const anchor = { ...anchorAt(view, 0), y: 0, turn: 0 };
  const { width, height } = ROCK.texture;
  const corner = (column, up) => {
    const share = column / CLIFF.columns;
    const side = CLIFF.left + (CLIFF.right - CLIFF.left) * share;
    const spot = projectFrom(anchor, side * cos + ahead * sin, up * CLIFF.tall, ahead * cos - side * sin);
    return Object.assign(spot, { u: share * width * 0.999 * spot.w, v: (1 - up) * height * 0.999 * spot.w, l: 10 });
  };
  for (let column = 0; column < CLIFF.columns; column++) {
    const [a, b, c, d] = [corner(column, 0), corner(column + 1, 0), corner(column + 1, 1), corner(column, 1)];
    if (Math.max(a.w, b.w) < 0.12) raster.quad(a, b, c, d, ROCK);
  }
  return true;
}
