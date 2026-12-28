// Racing line painted on the 2004 circuit: white at rest, turquoise when followed and gold after a perfect corner.
import { SUMMIT_CFG } from '../road-sim.mjs';
import { blocksLine } from '../road-line.mjs';
import { HALF_M } from './apex-view.mjs';
import { quad, sliceAt } from './glide-road.mjs';

const LINE_HALF = SUMMIT_CFG.LINE.width * HALF_M;
const LINE_FROM = 4;
const LINE_TO = 105;
const LINE_STEP = 3;
const ARROW_M = 10;

function lineInk({ boost, lineOn }) {
  if (boost > 0) return '255, 208, 82';
  return lineOn ? '25, 216, 207' : '226, 244, 255';
}

function drawArrow(ctx, [near, far], [x0, x1], color) {
  const [a, b] = [near.x + x0 * near.m, far.x + x1 * far.m];
  const middle = near.y + (far.y - near.y) * 0.45;
  ctx.fillStyle = color;
  ctx.beginPath();
  [[a - near.m * 0.62, near.y], [b, far.y], [a + near.m * 0.62, near.y], [(a + b) / 2, middle]].forEach((point, i) => ctx[i ? 'lineTo' : 'moveTo'](...point));
  ctx.closePath();
  ctx.fill();
}

const FADED = 0.3;
const rivalsOnLine = (sim) => (sim.cfg === SUMMIT_CFG ? sim.objects.filter((item) => blocksLine(sim, item, LINE_TO)) : []);

function drawPiece(ctx, slices, centers, { ink, alpha, arrow, seen }) {
  const [near, far] = slices;
  const [a, b] = [near.x + centers[0] * near.m, far.x + centers[1] * far.m];
  const [wide, thin] = [LINE_HALF * near.m, LINE_HALF * far.m];
  quad(ctx, [a - wide, near.y, a + wide, near.y, b + thin, far.y, b - thin, far.y], `rgba(${ink}, ${(alpha * seen).toFixed(3)})`);
  if (arrow) drawArrow(ctx, slices, centers, `rgba(255, 255, 255, ${(0.85 * seen).toFixed(3)})`);
}

export function drawRacingLine(ctx, view, { sim }) {
  const { lineAt } = SUMMIT_CFG.LINE.path;
  const ink = lineInk(sim);
  const busy = rivalsOnLine(sim);
  const first = Math.ceil((view.distance + LINE_FROM) / LINE_STEP) * LINE_STEP;
  for (let d = first + LINE_TO - LINE_FROM; d >= first; d -= LINE_STEP) {
    const z = d - view.distance;
    const slices = [sliceAt(view, z), sliceAt(view, z + LINE_STEP)];
    if (slices[0].y <= slices[1].y) continue;
    const { x, turn } = lineAt(d);
    const seen = (1 - z / (LINE_TO + 12)) * (busy.some((item) => Math.abs(item.z - z) < 8) ? FADED : 1);
    drawPiece(ctx, slices, [x * HALF_M, lineAt(d + LINE_STEP).x * HALF_M], { ink, alpha: turn < 0 ? 0.3 : 0.56, arrow: d % ARROW_M < LINE_STEP, seen });
  }
}
