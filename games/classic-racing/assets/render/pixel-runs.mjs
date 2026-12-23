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

export function runsOf({ cells, w, h }) {
  const runs = [];
  cells.forEach((row, y) => {
    for (let x = 0, end = 0; x < w; x = end) {
      end = x + 1;
      while (end < w && row[end] === row[x]) end++;
      if (row[x]) runs.push([x, y, end - x, row[x]]);
    }
  });
  return { runs, w, h };
}

export function drawRuns(ctx, { runs }, x, y, cell) {
  for (const [cx, cy, w, ink] of runs) {
    const x0 = Math.round(x + cx * cell);
    const y0 = Math.round(y + cy * cell);
    px(ctx, x0, y0, Math.round(x + (cx + w) * cell) - x0, Math.round(y + (cy + 1) * cell) - y0, ink);
  }
}
