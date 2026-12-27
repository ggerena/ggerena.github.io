// Small software rasteriser: depth-buffered triangles with smooth light, fog and point-sampled textures.
// Every material carries two ramps (daylight and tunnel) indexed by texel, light and fog.

export const CLEAR = 255;
const LEVELS = 16;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / LEVELS);
const FOG_PER_M = 1 / 16;
export const DAY = { tint: [1, 1, 1], fog: [142, 184, 226], reach: 0.9 };
export const TUNNEL = { tint: [1.16, 0.84, 0.36], fog: [70, 42, 8], reach: 0.85 };

export function rgb(hex) {
  return [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
}

export function pack([r, g, b]) {
  return (255 << 24 | b << 16 | g << 8 | r) >>> 0;
}

const byte = (v) => Math.max(0, Math.min(255, Math.round(v)));

function shade(value, light) {
  const lit = Math.min(1, light) * value;
  return light > 1 ? lit + (255 - lit) * Math.min(1, light - 1) : lit;
}

// Colours ending in '!' shine: light, tunnel tint and fog leave them almost untouched.
function buildRamp(colors, { tint, fog, reach }) {
  const ramp = new Uint32Array(colors.length * LEVELS * LEVELS);
  for (let i = 0; i < ramp.length; i++) {
    const { glow, ink } = colors[i >> 8];
    const far = ((i & 15) / 15) ** 1.4 * (glow ? 0.3 : reach);
    const light = glow ? 1 : 0.22 + ((i >> 4 & 15) / 10) * 0.8;
    const lit = ink.map((v, c) => shade(glow ? v : Math.min(255, v * tint[c]), light));
    ramp[i] = pack(lit.map((v, c) => byte(v + (fog[c] - v) * far)));
  }
  return ramp;
}

const SOLID = { width: 1, height: 1, texels: new Uint8Array(1) };

export function material(colors, texture = SOLID, moods = [DAY, TUNNEL]) {
  const list = colors.map((color) => ({ ink: rgb(color), glow: color.endsWith('!') }));
  return { texture, ramps: moods.map((mood) => buildRamp(list, mood)) };
}

// Texture sides must be powers of two; paint(u, v) returns a colour index for u and v in 0..1.
export function texture(width, height, paint) {
  const texels = new Uint8Array(width * height);
  for (let i = 0; i < texels.length; i++) {
    texels[i] = paint(((i % width) + 0.5) / width, (Math.floor(i / width) + 0.5) / height);
  }
  return { width, height, texels };
}

export function createRaster(width, height) {
  const pixels = new Uint32Array(width * height);
  const depth = new Float32Array(width * height);
  const stepX = { w: 0, u: 0, v: 0, l: 0 };
  const stepY = { w: 0, u: 0, v: 0, l: 0 };

  function clear() {
    depth.fill(0);
  }

  function setGradients(a, b, c, det) {
    const [bx, by, cx, cy] = [(b.x - a.x) / det, (b.y - a.y) / det, (c.x - a.x) / det, (c.y - a.y) / det];
    const solve = (axis, p, q) => {
      axis.w = (b.w - a.w) * p + (c.w - a.w) * q;
      axis.u = (b.u - a.u) * p + (c.u - a.u) * q;
      axis.v = (b.v - a.v) * p + (c.v - a.v) * q;
      axis.l = (b.l - a.l) * p + (c.l - a.l) * q;
    };
    solve(stepX, cy, -by);
    solve(stepY, -cx, bx);
  }

  function span(y, from, to, a, tex, ramp) {
    const dx = from + 0.5 - a.x;
    const dy = y + 0.5 - a.y;
    const { w: dw, u: du, v: dv, l: dl } = stepX;
    let w = a.w + dw * dx + stepY.w * dy;
    let u = a.u + du * dx + stepY.u * dy;
    let v = a.v + dv * dx + stepY.v * dy;
    let l = a.l + dl * dx + stepY.l * dy;
    const { texels, width: tw, height: th } = tex;
    const row = y * width;
    for (let x = from; x < to; x++, w += dw, u += du, v += dv, l += dl) {
      const i = row + x;
      if (w <= depth[i]) continue;
      const z = 1 / w;
      const texel = texels[((v * z) & (th - 1)) * tw + ((u * z) & (tw - 1))];
      if (texel === CLEAR) continue;
      const dither = BAYER[(y & 3) * 4 + (x & 3)];
      const fog = Math.min(15, (z * FOG_PER_M + dither) | 0);
      pixels[i] = ramp[texel << 8 | ((l + dither) & 15) << 4 | fog];
      depth[i] = w;
    }
  }

  const edgeX = (p, q, y) => p.x + ((q.x - p.x) * (y - p.y)) / (q.y - p.y);

  function rows(top, low, from, to, visit) {
    for (let y = Math.max(0, Math.ceil(from.y - 0.5)); y < Math.min(height, Math.ceil(to.y - 0.5)); y++) {
      const long = edgeX(top, low, y + 0.5);
      const short = edgeX(from, to, y + 0.5);
      const x0 = Math.max(0, Math.ceil(Math.min(long, short) - 0.5));
      const x1 = Math.min(width, Math.ceil(Math.max(long, short) - 0.5));
      if (x1 > x0) visit(y, x0, x1);
    }
  }

  function outside(a, b, c) {
    return Math.max(a.x, b.x, c.x) < 0 || Math.min(a.x, b.x, c.x) > width
      || Math.max(a.y, b.y, c.y) < 0 || Math.min(a.y, b.y, c.y) > height;
  }

  function scan(a, b, c, draw) {
    if (outside(a, b, c)) return;
    const det = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
    if (Math.abs(det) < 1e-6) return;
    setGradients(a, b, c, det);
    const [top, mid, low] = [a, b, c].sort((p, q) => p.y - q.y);
    rows(top, low, top, mid, draw);
    rows(top, low, mid, low, draw);
  }

  function triangle(a, b, c, mat, warm = 0) {
    scan(a, b, c, (y, x0, x1) => span(y, x0, x1, a, mat.texture, mat.ramps[warm]));
  }

  function quad(a, b, c, d, mat, warm) {
    triangle(a, b, c, mat, warm);
    triangle(a, c, d, mat, warm);
  }

  function darken(y, from, to, a) {
    for (let x = from; x < to; x++) {
      const i = y * width + x;
      const w = a.w + stepX.w * (x + 0.5 - a.x) + stepY.w * (y + 0.5 - a.y);
      if (w > depth[i]) pixels[i] = (255 << 24 | (pixels[i] & 0xfefefe) >>> 1) >>> 0;
    }
  }

  // Ground shadow: halves whatever is already painted.
  function veil(a, b, c, d) {
    scan(a, b, c, (y, x0, x1) => darken(y, x0, x1, a));
    scan(a, c, d, (y, x0, x1) => darken(y, x0, x1, a));
  }

  // Disc tested against the depth buffer but never written to it; half transparent unless solid.
  function puff(cx, cy, w, radius, color, solid = false) {
    const half = (color & 0xfefefe) >>> 1;
    for (let y = Math.max(0, Math.ceil(cy - radius)); y < Math.min(height, cy + radius); y++) {
      const reach = Math.sqrt(Math.max(0, radius * radius - (y - cy) * (y - cy)));
      for (let x = Math.max(0, Math.ceil(cx - reach)); x < Math.min(width, cx + reach); x++) {
        const i = y * width + x;
        if (w > depth[i]) pixels[i] = solid ? color : (255 << 24 | ((pixels[i] & 0xfefefe) >>> 1) + half) >>> 0;
      }
    }
  }

  return { width, height, pixels, depth, clear, triangle, quad, veil, puff };
}
