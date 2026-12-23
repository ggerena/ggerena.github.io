import { SCREEN_W, SCREEN_H } from '../transition.mjs';
import { px } from './eight-bit-world.mjs';

export function createGrid(w, h) {
  const cells = Array.from({ length: h }, () => new Array(w).fill(''));
  const put = (x, y, ink) => {
    const row = cells[Math.round(y)];
    const col = Math.round(x);
    if (row && col >= 0 && col < w) row[col] = ink;
  };
  return { w, h, cells, put };
}

function rowRuns(row) {
  const runs = [];
  for (let x = 0, end = 0; x < row.length; x = end) {
    end = x + 1;
    while (end < row.length && row[end] === row[x]) end++;
    if (row[x]) runs.push([x, end - x, row[x]]);
  }
  return runs;
}

// Touching runs share one base stripe of their most repeated ink; the rest is painted over it.
function layered(runs) {
  const groups = [];
  for (const run of runs) {
    const last = groups.at(-1)?.at(-1);
    if (last && last[0] + last[1] === run[0]) groups.at(-1).push(run);
    else groups.push([run]);
  }
  const layers = [[], []];
  for (const group of groups) {
    const counts = new Map();
    for (const [, , ink] of group) counts.set(ink, (counts.get(ink) || 0) + 1);
    const base = [...counts].reduce((best, count) => (count[1] > best[1] ? count : best))[0];
    const own = group.filter(([, , ink]) => ink === base);
    const [endX, endW] = own.at(-1);
    layers[0].push([own[0][0], endX + endW - own[0][0], base]);
    layers[1].push(...group.filter(([, , ink]) => ink !== base));
  }
  return layers;
}

// Equal runs on consecutive rows become one block.
function stack(rows) {
  const blocks = [];
  let open = new Map();
  rows.forEach((runs, y) => {
    const next = new Map();
    for (const [x, width, ink] of runs) {
      const key = `${x},${width},${ink}`;
      const block = open.get(key) || [x, y, width, 0, ink];
      if (!block[3]) blocks.push(block);
      block[3]++;
      next.set(key, block);
    }
    open = next;
  });
  return blocks;
}

function blocksOf(rows) {
  const layers = rows.map((row) => layered(rowRuns(row)));
  return [0, 1].flatMap((layer) => stack(layers.map((row) => row[layer])));
}

// Cuts the drawing by rows and by columns and keeps the cheaper set of blocks.
export function runsOf({ cells, w, h }) {
  const byRow = blocksOf(cells);
  const byColumn = blocksOf(cells[0].map((_, x) => cells.map((row) => row[x])));
  const runs = byRow.length <= byColumn.length ? byRow : byColumn.map(([y, x, bh, bw, ink]) => [x, y, bw, bh, ink]);
  return { runs, w, h };
}

// Commonest ink of a block; far sprites need less of it filled, so thin trunks and posts survive.
function commonest(inks, need) {
  const votes = new Map();
  const filled = inks.filter(Boolean);
  if (filled.length < inks.length * need) return '';
  for (const ink of filled) votes.set(ink, (votes.get(ink) || 0) + 1);
  return [...votes].reduce((best, vote) => (vote[1] > best[1] ? vote : best))[0];
}

function shrink(grid, k) {
  const small = createGrid(Math.ceil(grid.w / k), Math.ceil(grid.h / k));
  for (let i = 0; i < small.w * small.h; i++) {
    const x = i % small.w;
    const y = Math.floor(i / small.w);
    const block = grid.cells.slice(y * k, y * k + k).flatMap((row) => row.slice(x * k, x * k + k));
    small.put(x, y, commonest(block, k < 4 ? 0.5 : 0.25));
  }
  return small;
}

const STEPS = [1, 2, 3, 4, 6, 8, 12];

// One sprite at several sizes: distant copies use fewer, larger cells.
export function createSprite(grid) {
  return STEPS.map((k) => ({ k, ...runsOf(k > 1 ? shrink(grid, k) : grid) }));
}

export function drawRuns(ctx, { runs }, x, y, cell, inks) {
  for (const [cx, cy, w, h, ink] of runs) {
    const x0 = Math.round(x + cx * cell);
    const y0 = Math.round(y + cy * cell);
    const x1 = Math.round(x + (cx + w) * cell);
    if (x0 >= SCREEN_W || x1 <= 0 || y0 >= SCREEN_H) continue;
    px(ctx, x0, y0, x1 - x0, Math.round(y + (cy + h) * cell) - y0, inks ? inks[ink] : ink);
  }
}

export function drawSprite(ctx, sprite, x, y, cell, finest = 1, inks = null) {
  const size = sprite.find(({ k }) => k * cell >= finest) || sprite[sprite.length - 1];
  drawRuns(ctx, size, x, y, cell * size.k, inks);
}
