import { EDGE, inkAt, quad, sceneAt, wall } from './glide-road.mjs';

function drawTube(ctx, { theme }, { near, far, middle }, { wall: tile, roof, lamp }) {
  const height = 5.2;
  const ends = [near.x - EDGE * near.m, near.x + EDGE * near.m, far.x + EDGE * far.m, far.x - EDGE * far.m];
  const [top, end] = [near.y - height * near.m, far.y - height * far.m];
  quad(ctx, [ends[0], top, ends[1], top, ends[2], end, ends[3], end], inkAt(theme, roof, near.z));
  for (const x of [-EDGE, EDGE]) {
    wall(ctx, near, far, [x, 0, height], inkAt(theme, tile, near.z));
    wall(ctx, near, far, [x, 0, 1.1], inkAt(theme, tile.map((v) => v * 0.6), near.z));
    wall(ctx, near, middle, [x, 3.5, 3.9], inkAt(theme, lamp, near.z / 2));
  }
}

export function tubesOf({ view, theme }, slabs) {
  return slabs.flatMap((slab) => {
    const { tube } = sceneAt(view, theme, slab.near.z + 0.01);
    return tube && slab.far.z > -5 ? [{ z: slab.near.z + 0.02, paint: (ctx, scene) => drawTube(ctx, scene, slab, tube) }] : [];
  });
}
