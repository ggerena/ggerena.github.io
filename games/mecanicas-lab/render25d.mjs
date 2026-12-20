export const TAU = Math.PI * 2;
export const PAD = 14;
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (lo, hi) => lo + Math.random() * (hi - lo);
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
export const pick = (list) => list[Math.floor(Math.random() * list.length)];
export const ease = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3;
export const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

export function createCamera() {
  const cam = { shake: 0, ox: 0, oy: 0 };
  cam.kick = (amount) => {
    cam.shake = Math.max(cam.shake, amount);
  };
  cam.update = (dt) => {
    cam.shake = Math.max(0, cam.shake - dt * 28);
    cam.ox = (Math.random() - 0.5) * cam.shake;
    cam.oy = (Math.random() - 0.5) * cam.shake;
  };
  cam.apply = (g) => g.translate(cam.ox, cam.oy);
  return cam;
}

export function drawFloor(g, w, h, t) {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#10173a');
  sky.addColorStop(1, '#070a1c');
  g.fillStyle = sky;
  g.fillRect(-20, -20, w + 40, h + 40);
  g.strokeStyle = 'rgba(120,150,255,0.07)';
  g.lineWidth = 1;
  g.beginPath();
  const step = 44;
  const off = (t * 6) % step;
  for (let x = off; x < w; x += step) {
    g.moveTo(x, 0);
    g.lineTo(x, h);
  }
  for (let y = off; y < h; y += step) {
    g.moveTo(0, y);
    g.lineTo(w, y);
  }
  g.stroke();
  g.strokeStyle = 'rgba(140,170,255,0.28)';
  g.lineWidth = 2;
  g.strokeRect(PAD, PAD, w - PAD * 2, h - PAD * 2);
}

const layerScale = (k, taper, bulge) => (1 - taper * k) * (1 - bulge * (1 - Math.sin(Math.PI * k)));

export function stackEllipse(g, o) {
  const { x, y, rx, ry = rx * 0.55, rot = 0, layers = 6, hue = 190, step = 1.7 } = o;
  const { taper = 0, bulge = 0, alpha = 1, lift = 0 } = o;
  let s = 1;
  let cy = y - lift;
  for (let i = 0; i < layers; i++) {
    const k = layers > 1 ? i / (layers - 1) : 0.5;
    s = layerScale(k, taper, bulge);
    cy = y - lift - i * step;
    g.fillStyle = hsl(hue, 70, 22 + 40 * k, alpha);
    g.beginPath();
    g.ellipse(x, cy, Math.max(0.5, rx * s), Math.max(0.5, ry * s), rot, 0, TAU);
    g.fill();
  }
  g.fillStyle = hsl(hue, 85, 80, 0.5 * alpha);
  g.beginPath();
  g.ellipse(x - rx * s * 0.25, cy - ry * s * 0.15, Math.max(0.5, rx * s * 0.45), Math.max(0.5, ry * s * 0.4), rot, 0, TAU);
  g.fill();
}

export function stackDisc(g, x, y, r, layers, hue, extra = {}) {
  stackEllipse(g, { x, y, rx: r, layers, hue, ...extra });
}

export function groundShadow(g, x, y, rx, ry = rx * 0.5, alpha = 0.35) {
  g.fillStyle = `rgba(0,0,0,${alpha})`;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, TAU);
  g.fill();
}

export function glow(g, x, y, r, hue, alpha = 0.6) {
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, hsl(hue, 90, 70, alpha));
  grad.addColorStop(1, hsl(hue, 90, 60, 0));
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = grad;
  g.fillRect(x - r, y - r, r * 2, r * 2);
  g.globalCompositeOperation = 'source-over';
}

export function drawLabel(g, text, x, y, alpha = 0.7, size = 12) {
  g.font = `${size}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.fillStyle = `rgba(225,235,255,${alpha})`;
  g.fillText(text, x, y);
}

const axisBounce = (pos, vel, lo, hi, rest) => {
  if (pos < lo) return { pos: lo, vel: Math.abs(vel) * rest, speed: Math.abs(vel), n: 1 };
  if (pos > hi) return { pos: hi, vel: -Math.abs(vel) * rest, speed: Math.abs(vel), n: -1 };
  return null;
};

export function bounceInArena(b, r, w, h, rest = 0.9) {
  const rx = axisBounce(b.x, b.vx, PAD + r, w - PAD - r, rest);
  const ry = axisBounce(b.y, b.vy, PAD + r, h - PAD - r, rest);
  if (rx) {
    b.x = rx.pos;
    b.vx = rx.vel;
  }
  if (ry) {
    b.y = ry.pos;
    b.vy = ry.vel;
  }
  if (rx) return { speed: rx.speed, nx: rx.n, ny: 0 };
  return ry ? { speed: ry.speed, nx: 0, ny: ry.n } : null;
}

const MAX_PARTICLES = 420;

export function createParticles() {
  const list = [];
  const burst = (x, y, n, hue, speed = 140, life = 0.6) => {
    for (let i = 0; i < n && list.length < MAX_PARTICLES; i++) {
      const a = rand(0, TAU);
      const v = rand(speed * 0.3, speed);
      list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, max: life, hue, size: rand(2, 4) });
    }
  };
  const update = (dt) => {
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.life -= dt;
      if (p.life <= 0) {
        list.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.97;
      p.vy *= 0.97;
    }
  };
  const draw = (g) => {
    g.globalCompositeOperation = 'lighter';
    for (const p of list) {
      g.fillStyle = hsl(p.hue, 90, 68, p.life / p.max);
      g.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    g.globalCompositeOperation = 'source-over';
  };
  return { burst, update, draw, clear: () => (list.length = 0) };
}

export function createTrail(maxAge = 0.5) {
  const pts = [];
  const push = (x, y) => pts.push({ x, y, age: 0 });
  const update = (dt) => {
    for (const p of pts) p.age += dt;
    while (pts.length && pts[0].age > maxAge) pts.shift();
  };
  const draw = (g, hue, width = 7, alpha = 1) => {
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round';
    for (let i = 1; i < pts.length; i++) {
      const k = 1 - pts[i].age / maxAge;
      g.strokeStyle = hsl(hue, 90, 65, k * 0.8 * alpha);
      g.lineWidth = width * k;
      g.beginPath();
      g.moveTo(pts[i - 1].x, pts[i - 1].y);
      g.lineTo(pts[i].x, pts[i].y);
      g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
  };
  return { push, update, draw, clear: () => (pts.length = 0) };
}

const PROGRESS_KEYS = ['score', 'combo', 'best', 'crossed'];

const abortGesture = (s) => {
  for (const key of ['orbit', 'drag', 'grab', 'aim', 'target']) {
    if (s[key]) s[key].on = false;
  }
  if (s.swipe) s.swipe.done = true;
  s.voice?.stop?.();
};

const relayoutState = (s, resetFn) => {
  const saved = {};
  for (const key of PROGRESS_KEYS) {
    if (key in s) saved[key] = s[key];
  }
  resetFn(s);
  Object.assign(s, saved);
};

export const mechanic = (hint, s, fns) => ({
  hint,
  reset: () => fns.reset(s),
  relayout: () => relayoutState(s, fns.reset),
  cancel: () => (fns.cancel ? fns.cancel(s) : abortGesture(s)),
  down: (p) => fns.down(s, p),
  move: (p) => fns.move(s, p),
  up: (p) => fns.up(s, p),
  update: (dt) => fns.update(s, dt),
  draw: (g) => fns.draw(s, g),
  status: () => fns.status(s),
});
