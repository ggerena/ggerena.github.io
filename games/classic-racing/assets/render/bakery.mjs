let jobs = [];

export function newCanvas(width, height) {
  return Object.assign(document.createElement('canvas'), { width: Math.round(width), height: Math.round(height) });
}

export function bake(width, height, paint, group = '') {
  let canvas = null;
  const sprite = () => {
    if (canvas || typeof document === 'undefined') return canvas;
    canvas = newCanvas(width, height);
    paint(canvas.getContext('2d'), canvas.width, canvas.height);
    return canvas;
  };
  sprite.aspect = width / height;
  jobs.push({ sprite, group });
  return sprite;
}

export function warmUp(groups) {
  const next = jobs.find(({ group }) => !group || groups.includes(group));
  if (!next) return;
  jobs = jobs.filter((job) => job !== next);
  next.sprite();
}

export function blit(ctx, sprite, x, y, w, h) {
  const image = sprite();
  if (image) ctx.drawImage(image, x, y, w, h);
}

export function fade(g, [x0, y0, x1, y1], stops) {
  const paint = g.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([at, color]) => paint.addColorStop(at, color));
  return paint;
}

export function glow(g, x, y, radius, stops) {
  const paint = g.createRadialGradient(x, y, 0, x, y, radius);
  stops.forEach(([at, color]) => paint.addColorStop(at, color));
  g.fillStyle = paint;
  g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

export const softLight = (ink, size = 64) => bake(size, size, (g, w) => glow(g, w / 2, w / 2, w / 2, [
  [0, `rgba(${ink}, 1)`], [0.25, `rgba(${ink}, 0.55)`], [0.6, `rgba(${ink}, 0.14)`], [1, `rgba(${ink}, 0)`],
]));
