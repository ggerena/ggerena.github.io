const TAU = Math.PI * 2;
const ACTION_LEN = { peak: 0.38, tunnel: 0.34, diamond: 0.36 };

function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function ring(cx, cy, rx, ry = rx, n = 14) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });
}

function headShape(cx, cy, r) {
  const at = (deg, k = 1) => [cx + Math.cos((deg * Math.PI) / 180) * r * k, cy + Math.sin((deg * Math.PI) / 180) * r * k];
  return [
    at(-162), at(-130, 1.72), at(-102), at(-78), at(-50, 1.72), at(-18),
    at(8, 1.04), at(35), at(65, 0.95), at(90, 0.9), at(115, 0.95), at(145), at(172, 1.04),
  ];
}

export const SHAPES = {
  peak: [[-23, 0], [0, -42], [23, 0]],
  tunnel: [[-27, 0], [-27, -22], [-20, -36], [0, -42], [20, -36], [27, -22], [27, 0]],
  diamond: [[0, 0], [32, -34], [0, -68], [-32, -34], [0, 0]],
};

const MATES = [
  { ears: [[-7, -31], [-10, -40], [-3, -34], [3, -34], [10, -40], [7, -31]], prop: [[6, -14], [17, -14], [17, -5], [6, -5], [6, -14], [17, -14], [21, -22]] },
  { ears: [[-5, -32], [-7, -48], [-1, -34], [2, -34], [6, -48], [6, -32]], prop: [[7, -4], [7, -22], [10, -36], [13, -36], [12, -22], [15, -12], [13, -4], [7, -4]] },
  { ears: [[-2, -34], [0, -41], [3, -36], [6, -40], [5, -33]], prop: [[7, -25], [18, -29], [22, -33], [22, -24], [18, -28]] },
  { ears: [[-9, -30], [-8, -38], [-2, -34], [2, -34], [8, -38], [9, -30]], prop: [[5, -18], [8, -8], [11, -18], [14, -8], [17, -18], [20, -8]] },
];

export function createRenderer(canvas, reduced) {
  const ctx = canvas.getContext('2d');
  let w = 0;
  let h = 0;
  let amp = 1;
  let seed = 0;
  let salt = 0;

  function resize() {
    const box = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = Math.max(1, box.width);
    h = Math.max(1, box.height);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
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

  function layout() {
    const s = Math.max(0.72, Math.min(1.7, w / 430, h / 400));
    return { s, catX: Math.max(158 * s, w * 0.3), lineY: h * 0.74 };
  }

  function drawLine(scene, view) {
    const { s, catX, lineY } = view;
    const peaks = scene.obstacles
      .filter((o) => o.type === 'peak')
      .map((o) => ({ o, x: catX + (o.t - scene.now) * view.speed }))
      .filter(({ x }) => x > -60 * s && x < w + 60 * s);
    const points = [];
    const step = 15 * s;
    for (let x = -10; x <= w + step; x += step) {
      if (!peaks.some((p) => Math.abs(p.x - x) < 26 * s)) points.push([x, lineY]);
    }
    for (const { o, x } of peaks) {
      const k = o.state === 'miss' ? 0.35 : view.bounce(o);
      points.push(...SHAPES.peak.map(([px, py]) => [x + px * s, lineY + py * s * k]));
    }
    points.sort((a, b) => a[0] - b[0]);
    stroke(points);
  }

  function drawObstacle(o, scene, view) {
    const { s, catX, lineY } = view;
    const x = catX + (o.t - scene.now) * view.speed;
    if (x < -60 * s || x > w + 60 * s) return;
    if (o.type !== 'peak') {
      const missed = o.state === 'miss';
      const k = missed ? 0.6 : view.bounce(o);
      stroke(SHAPES[o.type], { place: (px, py) => [x + px * s, lineY + py * s * k], wobble: missed ? 4 : 1 });
    }
    const age = scene.now - (o.hitAt ?? Infinity);
    if (age >= 0 && age < 0.32) sparks(x, lineY - 48 * s, age / 0.32, o.perfect ? 9 : 5, s);
  }

  function sparks(x, y, u, count, s) {
    const n = reduced ? Math.ceil(count / 2) : count;
    ctx.globalAlpha = 1 - u;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI * (0.08 + (0.84 * i) / Math.max(1, n - 1));
      const r = (24 + 34 * u) * s;
      stroke([[x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(a) * (r + 11 * s), y + Math.sin(a) * (r + 11 * s)]]);
    }
    ctx.globalAlpha = 1;
  }

  function catPose(action, clock) {
    const pose = { lift: 0, sx: 1, sy: 1, rot: 0 };
    const u = action ? (clock - action.at) / ACTION_LEN[action.type] : 1;
    if (u < 0 || u >= 1) return pose;
    if (action.type === 'peak') {
      pose.lift = 60 * (u < 0.16 ? 1 - (1 - u / 0.16) ** 2 : 1 - ((u - 0.16) / 0.84) ** 2);
      pose.sy = 1.12 - 0.12 * u;
      pose.sx = 1 / pose.sy;
    } else if (action.type === 'tunnel') {
      const k = u < 0.14 ? u / 0.14 : u > 0.75 ? (1 - u) / 0.25 : 1;
      pose.sy = 1 - 0.58 * k;
      pose.sx = 1 + 0.25 * k;
    } else {
      pose.rot = TAU * (1 - (1 - u) ** 1.6);
      pose.sx = 0.84;
      pose.sy = 0.84;
      pose.lift = 7;
    }
    return pose;
  }

  function scribble(x, y, s, now) {
    const tick = Math.floor(now * 18);
    const points = Array.from({ length: 34 }, (_, i) => {
      const a = i * 2.3 + hash(tick + i) * 1.4;
      const r = (10 + hash(tick * 3 + i) * 24) * s;
      return [x + Math.cos(a) * r, y - 30 * s + Math.sin(a) * r];
    });
    stroke(points, { fill: false });
    for (const ex of [-9, 9]) {
      const cx = x + ex * s;
      const cy = y - 34 * s;
      const r = 5 * s;
      stroke([[cx - r, cy - r], [cx + r, cy + r]]);
      stroke([[cx + r, cy - r], [cx - r, cy + r]]);
    }
  }

  function drawCat(scene, view) {
    const { s, catX, lineY } = view;
    const clock = scene.catClock;
    if (scene.now < scene.scribbleUntil) return scribble(catX, lineY, s, scene.now);
    const pose = catPose(scene.action, clock);
    const bob = Math.abs(Math.sin(scene.beat * Math.PI)) * (reduced ? 1 : 3);
    const cos = Math.cos(pose.rot);
    const sin = Math.sin(pose.rot);
    const place = (px, py) => {
      const x = px * pose.sx;
      const y = (py + 30) * pose.sy;
      const pivot = -30 * pose.sy;
      return [catX + (x * cos - y * sin) * s, lineY + (pivot + x * sin + y * cos - pose.lift) * s];
    };
    const put = (points, options = {}) => stroke(points, { place, ...options });
    const walk = scene.beat * Math.PI;

    const sway = Math.sin(walk) * 5;
    put(Array.from({ length: 37 }, (_, i) => {
      const u = i / 36;
      const a = u * TAU * 4;
      return [-24 - 14 * u - sway * u * u + Math.cos(a) * 4.5, -28 - (32 + bob * 2) * u + Math.sin(a) * 3.5];
    }), { wobble: 0.5 });

    [-19, -9, 3, 12].forEach((lx, i) => {
      const swing = Math.sin(walk + (i % 2 ? Math.PI : 0)) * 6;
      const up = Math.max(0, Math.cos(walk + (i % 2 ? Math.PI : 0))) * 4;
      put([[lx, -17], [lx + swing * 0.5, -8 - up], [lx + swing, -up], [lx + swing + 4, -up]], { wobble: 0.6 });
    });
    put(ring(-5, -25 - bob * 0.4, 22, 12), { closed: true, fill: true });
    const hy = -45 - bob;
    put(headShape(17, hy, 18), { closed: true, fill: true });
    drawFace(put, place, hy, scene, s);
    if (scene.band >= 4) put([[7, hy - 27], [6, hy - 40], [12, hy - 33], [17, hy - 43], [22, hy - 33], [28, hy - 40], [27, hy - 27]], { closed: true, fill: true });
    return undefined;
  }

  function drawFace(put, place, hy, scene, s) {
    const blink = scene.beat % 8 > 7.7;
    for (const ex of [11, 25]) {
      if (blink) put([[ex - 4, hy], [ex + 4, hy]], { wobble: 0.4 });
      else {
        put(ring(ex, hy - 1, 5, 7, 10), { closed: true, wobble: 0.35 });
        dot(...place(ex + 1.5, hy), 2.6 * s);
      }
    }
    put([[16, hy + 9], [19, hy + 11], [22, hy + 9]], { wobble: 0.4 });
    const flex = Math.sin(scene.beat * TAU) * 3;
    for (const dy of [5, 10]) {
      put([[31, hy + dy], [40, hy + dy + flex * 0.4], [48, hy + dy - 4 + flex]], { wobble: 0.6 });
      put([[4, hy + dy], [-5, hy + dy - flex * 0.4], [-12, hy + dy - 3 - flex]], { wobble: 0.6 });
    }
  }

  function drawMate(i, scene, view) {
    const { s, catX, lineY } = view;
    const mate = MATES[i];
    const joined = Math.min(1, (scene.now - (scene.joinedAt[i] ?? -9)) / 0.3);
    const x = catX - (56 + i * 27) * s - (1 - joined) * 50 * s;
    const phase = scene.beat * Math.PI + i * 0.8;
    const hop = Math.abs(Math.sin(phase)) * 5;
    const k = 0.78 * s;
    const place = (px, py) => [x + px * k, lineY + (py - hop) * k];
    const put = (points, options = {}) => stroke(points, { place, wobble: 0.55, ...options });
    const swing = Math.sin(phase) * 5;
    put([[-4, -8], [-4 + swing, hop]]);
    put([[4, -8], [4 - swing, hop]]);
    put(ring(0, -13, 8, 8, 10), { closed: true, fill: true });
    put(mate.ears);
    put(ring(0, -27, 9, 8, 10), { closed: true, fill: true });
    dot(...place(-1, -28), 1.7 * s);
    dot(...place(5, -28), 1.7 * s);
    put(mate.prop);
  }

  function drawNext(scene, view) {
    const next = scene.obstacles.filter((o) => !o.state && o.t > scene.now - 0.13).slice(0, 3);
    const y = h * 0.2;
    const gap = Math.min(92, w * 0.21);
    next.forEach((o, i) => {
      const k = [0.92, 0.62, 0.48][i] * Math.min(1.2, view.s);
      const x = w / 2 + (i - 1) * gap;
      const mid = o.type === 'diamond' ? 34 : 21;
      stroke(SHAPES[o.type], { closed: o.type !== 'diamond', place: (px, py) => [x + px * k, y + (py + mid) * k], wobble: 0.6 });
      const left = o.t - scene.now;
      if (i === 0 && left < 1.2) {
        const r = (34 + Math.max(0, left) * 18) * Math.min(1.2, view.s);
        ctx.globalAlpha = 0.55;
        stroke(ring(x, y, r, r, 28), { closed: true, wobble: 0.4 });
        ctx.globalAlpha = 1;
      }
    });
  }

  function drawLabel(scene, view) {
    const { label } = scene;
    if (!label || scene.now > label.until || scene.now < label.at - 0.5) return;
    ctx.fillStyle = '#fff';
    ctx.font = `700 ${Math.round(19 * Math.min(1.35, view.s))}px "Trebuchet MS", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    const rise = reduced ? 0 : Math.min(1, (scene.now - label.at) * 5) * 8;
    ctx.fillText(label.text, w / 2, h * 0.93 - rise + 8);
  }

  function draw(scene) {
    const view = layout();
    view.speed = (w - view.catX) / (scene.beatLen * 4);
    const phase = ((scene.beat % 1) + 1) % 1;
    const pulse = Math.exp(-phase * 5);
    view.bounce = (o) => (o.state === 'hit' && !reduced ? 1 + 0.18 * pulse : 1);
    amp = reduced ? 0 : 1 + 2 * pulse;
    seed = Math.floor(scene.now * 14) * 17;
    salt = 0;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2.5;
    drawLine(scene, view);
    for (const o of scene.obstacles) drawObstacle(o, scene, view);
    for (let i = scene.band - 1; i >= 0; i--) drawMate(i, scene, view);
    drawCat(scene, view);
    if (scene.showNext) drawNext(scene, view);
    drawLabel(scene, view);
  }

  return { resize, draw };
}
