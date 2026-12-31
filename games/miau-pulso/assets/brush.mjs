import { TAU, hash } from './shapes.mjs';

export function createBrush(canvas) {
  const ctx = canvas.getContext('2d');
  const size = { w: 0, h: 0 };
  let amp = 1;
  let seed = 0;
  let salt = 0;

  function resize() {
    const box = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    size.w = Math.max(1, box.width);
    size.h = Math.max(1, box.height);
    canvas.width = Math.round(size.w * dpr);
    canvas.height = Math.round(size.h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
  }

  function begin(nextAmp, nextSeed) {
    amp = nextAmp;
    seed = nextSeed;
    salt = 0;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, size.w, size.h);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2.5;
  }

  function stroke(points, { closed = false, fill = false, place = (x, y) => [x, y], wobble = 1 } = {}) {
    ctx.beginPath();
    points.forEach(([px, py], i) => {
      const [x, y] = place(px, py);
      salt += 1;
      const dx = (hash(seed + salt) - 0.5) * amp * wobble;
      const dy = (hash(seed + salt + 0.5) - 0.5) * 2 * amp * wobble;
      if (i) ctx.lineTo(x + dx, y + dy);
      else ctx.moveTo(x + dx, y + dy);
    });
    if (closed) ctx.closePath();
    if (fill) {
      ctx.fillStyle = '#000';
      ctx.fill();
    }
    ctx.stroke();
  }

  function dot(x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = '#fff';
    ctx.fill();
  }

  return { ctx, size, resize, begin, stroke, dot };
}
