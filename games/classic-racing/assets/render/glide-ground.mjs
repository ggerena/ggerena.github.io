import { lampTrail } from './glide-fx.mjs';
import { quad, sliceAt } from './glide-road.mjs';

export const TAIL_Z = -1.6;
const TRAIL_M = 2.6;

export function spotAt(view, z, x) {
  const slice = sliceAt(view, z);
  return { x: slice.x + x * slice.m, y: slice.y, m: slice.m };
}

// shade: [darkness, how far the sun throws it aside].
export function drawShadow(ctx, place, { half, length, axles, track }, [dark, aside] = [0.42, 0]) {
  const patch = (grow, shift, alpha) => {
    const corners = [[-half - grow, -grow], [half + grow, -grow], [half + grow, length + grow], [-half - grow, length + grow]].map(([x, z]) => place([x + shift, 0, z], true));
    quad(ctx, corners.flatMap(({ x, y }) => [x, y]), `rgba(8, 10, 24, ${dark * alpha})`);
  };
  for (const grow of [0.16, 0.06, -0.06]) patch(grow, aside, 0.3);
  ctx.fillStyle = `rgba(6, 7, 16, ${Math.min(0.75, dark + 0.25)})`;
  for (const side of [-1, 1]) {
    const { x, y, m } = place([side * (track - 0.14), 0, axles[0] - 0.12], true);
    ctx.beginPath();
    ctx.ellipse(x, y, 0.24 * m, 0.06 * m, 0, 0, 6.3);
    ctx.fill();
  }
}

// The lamps draw their own path on the dark road, back towards the camera, starting on the lens.
export function drawTrails(ctx, view, lamps, { x, drag, alpha }) {
  const start = spotAt(view, TAIL_Z, x);
  for (const lamp of lamps) {
    lampTrail(ctx, (t) => {
      const spot = spotAt(view, TAIL_Z - TRAIL_M * t, x - drag * t * t);
      const wide = spot.m / start.m;
      return { x: spot.x + (lamp.x - start.x) * wide, y: spot.y + (lamp.y - start.y) * wide, m: spot.m };
    }, alpha);
  }
}
