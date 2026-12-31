import { TAU, MATES, hash, headShape, ring } from './shapes.mjs';

const ACTION_LEN = { peak: 0.38, tunnel: 0.34, diamond: 0.36 };
const CROWN = [[7, -27], [6, -40], [12, -33], [17, -43], [22, -33], [28, -40], [27, -27]];

function jumpPose(u) {
  const sy = 1.12 - 0.12 * u;
  const lift = 60 * (u < 0.16 ? 1 - (1 - u / 0.16) ** 2 : 1 - ((u - 0.16) / 0.84) ** 2);
  return { lift, sx: 1 / sy, sy, rot: 0 };
}

function squashAmount(u) {
  if (u < 0.14) return u / 0.14;
  return u > 0.75 ? (1 - u) / 0.25 : 1;
}

function squashPose(u) {
  const k = squashAmount(u);
  return { lift: 0, sx: 1 + 0.25 * k, sy: 1 - 0.58 * k, rot: 0 };
}

function spinPose(u) {
  return { lift: 7, sx: 0.84, sy: 0.84, rot: TAU * (1 - (1 - u) ** 1.6) };
}

const POSES = { peak: jumpPose, tunnel: squashPose, diamond: spinPose };

function catPose(action, clock) {
  const u = action ? (clock - action.at) / ACTION_LEN[action.type] : 1;
  return u < 0 || u >= 1 ? { lift: 0, sx: 1, sy: 1, rot: 0 } : POSES[action.type](u);
}

function placeCat(pose, { s, catX, lineY }) {
  const cos = Math.cos(pose.rot);
  const sin = Math.sin(pose.rot);
  const pivot = -30 * pose.sy;
  return (px, py) => {
    const x = px * pose.sx;
    const y = (py + 30) * pose.sy;
    return [catX + (x * cos - y * sin) * s, lineY + (pivot + x * sin + y * cos - pose.lift) * s];
  };
}

function drawScribble(now, { brush, s, catX: x, lineY: y }) {
  const tick = Math.floor(now * 18);
  brush.stroke(Array.from({ length: 34 }, (_, i) => {
    const a = i * 2.3 + hash(tick + i) * 1.4;
    const r = (10 + hash(tick * 3 + i) * 24) * s;
    return [x + Math.cos(a) * r, y - 30 * s + Math.sin(a) * r];
  }));
  for (const ex of [-9, 9]) {
    const cx = x + ex * s;
    const cy = y - 34 * s;
    const r = 5 * s;
    brush.stroke([[cx - r, cy - r], [cx + r, cy + r]]);
    brush.stroke([[cx + r, cy - r], [cx - r, cy + r]]);
  }
}

function drawTail(put, walk, bob) {
  const sway = Math.sin(walk) * 5;
  put(Array.from({ length: 37 }, (_, i) => {
    const u = i / 36;
    const a = u * TAU * 4;
    return [-24 - 14 * u - sway * u * u + Math.cos(a) * 4.5, -28 - (32 + bob * 2) * u + Math.sin(a) * 3.5];
  }), { wobble: 0.5 });
}

function drawLegs(put, walk) {
  [-19, -9, 3, 12].forEach((lx, i) => {
    const phase = walk + (i % 2 ? Math.PI : 0);
    const swing = Math.sin(phase) * 6;
    const up = Math.max(0, Math.cos(phase)) * 4;
    put([[lx, -17], [lx + swing * 0.5, -8 - up], [lx + swing, -up], [lx + swing + 4, -up]], { wobble: 0.6 });
  });
}

function drawEye(put, pupil, ex, hy, blink) {
  if (blink) {
    put([[ex - 4, hy], [ex + 4, hy]], { wobble: 0.4 });
    return;
  }
  put(ring(ex, hy - 1, 5, 7, 10), { closed: true, wobble: 0.35 });
  pupil(ex + 1.5, hy);
}

function drawFace(put, pupil, hy, beat) {
  for (const ex of [11, 25]) drawEye(put, pupil, ex, hy, beat % 8 > 7.7);
  put([[16, hy + 9], [19, hy + 11], [22, hy + 9]], { wobble: 0.4 });
  const flex = Math.sin(beat * TAU) * 3;
  for (const dy of [5, 10]) {
    put([[31, hy + dy], [40, hy + dy + flex * 0.4], [48, hy + dy - 4 + flex]], { wobble: 0.6 });
    put([[4, hy + dy], [-5, hy + dy - flex * 0.4], [-12, hy + dy - 3 - flex]], { wobble: 0.6 });
  }
}

export function drawCat(scene, view) {
  if (scene.now < scene.scribbleUntil) {
    drawScribble(scene.now, view);
    return;
  }
  const { brush, s } = view;
  const place = placeCat(catPose(scene.action, scene.catClock), view);
  const put = (points, options = {}) => brush.stroke(points, { place, ...options });
  const solid = { closed: true, fill: true };
  const walk = scene.beat * Math.PI;
  const bob = Math.abs(Math.sin(walk)) * (view.reduced ? 1 : 3);
  const hy = -45 - bob;
  drawTail(put, walk, bob);
  drawLegs(put, walk);
  put(ring(-5, -25 - bob * 0.4, 22, 12), solid);
  put(headShape(17, hy, 18), solid);
  drawFace(put, (x, y) => brush.dot(...place(x, y), 2.6 * s), hy, scene.beat);
  if (scene.band >= 4) put(CROWN.map(([x, y]) => [x, hy + y]), solid);
}

export function drawMate(i, scene, { brush, s, catX, lineY }) {
  const mate = MATES[i];
  const joined = Math.min(1, (scene.now - (scene.joinedAt[i] ?? -9)) / 0.3);
  const x = catX - (56 + i * 27) * s - (1 - joined) * 50 * s;
  const phase = scene.beat * Math.PI + i * 0.8;
  const hop = Math.abs(Math.sin(phase)) * 5;
  const k = 0.78 * s;
  const place = (px, py) => [x + px * k, lineY + (py - hop) * k];
  const put = (points, options = {}) => brush.stroke(points, { place, wobble: 0.55, ...options });
  const swing = Math.sin(phase) * 5;
  put([[-4, -8], [-4 + swing, hop]]);
  put([[4, -8], [4 - swing, hop]]);
  put(ring(0, -13, 8, 8, 10), { closed: true, fill: true });
  put(mate.ears);
  put(ring(0, -27, 9, 8, 10), { closed: true, fill: true });
  brush.dot(...place(-1, -28), 1.7 * s);
  brush.dot(...place(5, -28), 1.7 * s);
  put(mate.prop);
}
