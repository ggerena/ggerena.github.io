import { INK, RED, WASHI, ball, curve, at, sheep } from './art.mjs';
import { pulse } from './micro-core.mjs';
import { moodOf, progressRing } from './microart-extra.mjs';
import { BRUSH, EYE, FACE, SLOTS, darumaProgress, komaProgress } from './microgames-final.mjs';
import { PIECE_SIZE, darumaBody, feature, flatBrow, okame, openEye, rotor, spinTop, woolBrow } from './props-final.mjs';

function dashedSlot(c, kind) {
  const [rx, ry] = PIECE_SIZE[kind];
  const { x, y } = SLOTS[kind];
  c.setLineDash([7, 6]);
  ball(c, [x, y, rx, ry], '#FFF1C4', 4);
  c.setLineDash([]);
}

function sneeze(c, age) {
  const k = Math.min(1, age / 320);
  c.globalAlpha = 1 - k * 0.6;
  [-0.7, 0, 0.7].forEach((spread) => ball(c, [k * 130, SLOTS.nose.y + 6 + spread * k * 70, 10 + k * 14], '#CFE4F2', 3));
  c.globalAlpha = 1;
}

function drawFukuwarai(c, s, { age }) {
  const lost = s.outcome === 'lose';
  const tilt = (kind) => (lost && kind === 'nose' ? 0.7 : 0);
  at(c, { x: lost ? Math.sin(age / 22) * 7 : 0 }, () => {
    at(c, { ...FACE, s: pulse(s, age) }, () => okame(c));
    Object.keys(SLOTS).filter((kind) => !s.pieces.some((one) => one.kind === kind)).forEach((kind) => at(c, SLOTS[kind], () => feature(c, kind, false)));
    s.pieces.filter((one) => !one.placed).forEach((one) => dashedSlot(c, one.kind));
    s.pieces.forEach(({ kind, x, y, placed }) => at(c, { x, y, r: tilt(kind) }, () => feature(c, kind, !placed)));
  });
  if (lost) sneeze(c, age);
}

function turnArrow(c, k, side) {
  const end = -Math.PI / 2 + side * k * Math.PI * 2;
  curve(c, INK, 20, () => c.arc(0, 0, 112, 0, Math.PI * 2));
  curve(c, WASHI, 13, () => c.arc(0, 0, 112, 0, Math.PI * 2));
  curve(c, '#F07A1E', 13, () => c.arc(0, 0, 112, -Math.PI / 2, end, side < 0));
  at(c, { x: Math.cos(end) * 112, y: Math.sin(end) * 112, r: end + (side * Math.PI) / 2 }, () => {
    [[INK, 15], ['#FFD84A', 8]].forEach(([color, width]) => curve(c, color, width, () => {
      c.moveTo(-8, -18);
      c.lineTo(12, 0);
      c.lineTo(-8, 18);
    }));
  });
}

function drawKoma(c, s, { now, age }) {
  const won = s.outcome === 'win';
  const k = komaProgress(s);
  const wobble = Math.sin(now / 90) * 0.09 * (1 - k);
  if (!s.outcome) turnArrow(c, k, s.swing < 0 ? -1 : 1);
  at(c, { y: won ? -Math.min(75, age * 0.25) : 0, r: s.outcome === 'lose' ? Math.min(1.1, age / 160) : wobble, s: pulse(s, age) }, () => {
    spinTop(c, s.swing + (now / 90) * k);
    if (won) at(c, { y: -116 }, () => rotor(c, now));
    sheep(c, { x: 0, y: -74, s: 0.5, mood: moodOf(s) });
    [-1, 1].forEach((side) => ball(c, [side * 10, -48, 8, 7], '#FFE0CC', 3));
  });
}

function inkStroke(c, points) {
  const [first] = points;
  curve(c, INK, BRUSH * 2, () => {
    c.moveTo(first.x, first.y);
    c.lineTo(first.x + 0.1, first.y);
    points.forEach(({ x, y }) => c.lineTo(x, y));
  });
}

function awakeFace(c, age) {
  const k = Math.min(1, age / 180);
  [-1, 1].forEach((side) => {
    at(c, { x: side * EYE.x, y: EYE.y, s: 1 + 0.18 * k }, () => openEye(c));
    at(c, { x: side * 74, y: -104 - k * 14, s: 0.5 + 0.8 * k, r: side * -0.2 }, () => woolBrow(c));
  });
}

function drawDaruma(c, s, { now, age }) {
  at(c, { r: s.outcome === 'lose' ? Math.sin(age / 60) * 0.08 : 0 }, () => {
    darumaBody(c);
    if (s.outcome === 'win') {
      awakeFace(c, age);
      return;
    }
    [-1, 1].forEach((side) => at(c, { x: side * EYE.x, y: -106 }, () => flatBrow(c)));
    at(c, { x: -EYE.x, y: EYE.y }, () => openEye(c));
    at(c, EYE, () => progressRing(c, 60, darumaProgress(s)));
    ball(c, [EYE.x, EYE.y, 54], '#FFFFFF', 0);
    c.setLineDash([9, 8]);
    curve(c, RED, 4, () => c.arc(EYE.x, EYE.y, 40 + 3 * Math.sin(now / 90), 0, Math.PI * 2));
    c.setLineDash([]);
    s.strokes.forEach((points) => inkStroke(c, points));
  });
}

export const FINAL_SCENES = { fukuwarai: drawFukuwarai, koma: drawKoma, daruma: drawDaruma };
