import { at, kagami, mikan } from './art.mjs';
import { burst, carry } from './gesture-kit.mjs';

const LOOP_MS = 3200;
const CARRY_MS = 1000;
const LAND_MS = 260;
const TOP = { x: 0, y: -102 };
const HOME = { x: 128, y: -8 };

const ease = (k) => k * k * (3 - 2 * k);

function landed(c, age) {
  const squash = 0.28 * Math.max(0, 1 - age / LAND_MS);
  at(c, { x: TOP.x, y: TOP.y + 19 * squash, sx: 1 + squash, sy: 1 - squash }, () => mikan(c));
  if (age < LAND_MS) burst(c, { x: TOP.x, y: TOP.y - 4 });
}

export function drawCover(c, { layout, now, still }) {
  const t = still ? LOOP_MS : now % LOOP_MS;
  at(c, layout.menuPile, () => {
    kagami(c, { fruit: false });
    if (t < CARRY_MS) carry(c, { from: HOME, to: TOP, k: ease(t / CARRY_MS), paint: mikan });
    else landed(c, t - CARRY_MS);
  });
}
