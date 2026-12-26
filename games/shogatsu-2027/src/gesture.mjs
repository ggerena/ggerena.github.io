import { INK, shape, curve, at, mikan } from './art.mjs';
import { mix } from './micro-core.mjs';
import { mikanTop, mochiAt } from './microgames.mjs';
import { EYE, SLOTS } from './microgames-final.mjs';
import { feature } from './props-final.mjs';
import { isOpen } from './volley.mjs';

function hand(c) {
  shape(c, '#FFFDF6', () => {
    c.moveTo(-9, 0);
    c.quadraticCurveTo(0, -12, 9, 0);
    c.lineTo(9, 26);
    c.lineTo(30, 32);
    c.quadraticCurveTo(38, 40, 32, 66);
    c.lineTo(-10, 66);
    c.quadraticCurveTo(-28, 48, -24, 34);
    c.lineTo(-9, 40);
    c.closePath();
  }, 5);
}

function holdRing(c, fill, lift) {
  curve(c, INK, 13, () => c.arc(0, 0, 30, 0, Math.PI * 2));
  curve(c, '#FFD84A', 8, () => c.arc(0, 0, 30, -Math.PI / 2, -Math.PI / 2 + fill * Math.PI * 2));
  at(c, { y: lift }, () => hand(c));
}

function strokeGuide(c, draw) {
  curve(c, INK, 14, draw);
  curve(c, '#FFD84A', 7, draw);
}

const GESTURES = {
  tap(c, now) {
    const k = (now % 500) / 500;
    curve(c, '#FFD84A', 6, () => c.arc(0, 0, 10 + k * 26, 0, Math.PI * 2));
    at(c, { y: 4 + Math.abs(Math.sin(k * Math.PI)) * 14 }, () => hand(c));
  },
  hold(c, now) {
    const k = Math.min(1, (now % 1000) / 700);
    holdRing(c, k, k < 1 ? 2 : 20);
  },
  drag(c, now) {
    strokeGuide(c, () => {
      c.moveTo(-62, 0);
      c.lineTo(62, 0);
      c.moveTo(-48, -13); c.lineTo(-62, 0); c.lineTo(-48, 13);
      c.moveTo(48, -13); c.lineTo(62, 0); c.lineTo(48, 13);
    });
    at(c, { x: Math.sin(now / 190) * 46, y: 2 }, () => hand(c));
  },
  pull(c, now) {
    const k = Math.min(1, (now % 800) / 600);
    strokeGuide(c, () => {
      c.moveTo(0, 30);
      c.lineTo(0, -110);
      c.moveTo(-14, -94);
      c.lineTo(0, -110);
      c.lineTo(14, -94);
    });
    at(c, { y: 30 - k * 120 }, () => hand(c));
  },
};
const GESTURE_OF = { snow: 'drag', kite: 'hold', soba: 'pull' };

function carryGesture(c, { from, to, paint }, now) {
  const { x, y } = mix(from, to, Math.min(1, (now % 900) / 650));
  c.setLineDash([12, 10]);
  curve(c, '#F07A1E', 7, () => {
    c.moveTo(from.x, from.y);
    c.lineTo(to.x, to.y);
  });
  c.setLineDash([]);
  at(c, { x, y }, () => paint(c));
  at(c, { x, y: y + 8 }, () => hand(c));
}

const SCENE_GESTURES = {
  bell(c, _, now) {
    const phase = (now % 900) / 900;
    const hold = Math.min(1, phase / 0.65);
    const lift = Math.max(0, (phase - 0.65) / 0.35);
    at(c, { y: 65, s: 0.65 }, () => holdRing(c, hold, 2 + lift * 26));
  },
  mikan: (c, s, now) => carryGesture(c, { from: s.home, to: mikanTop(s), paint: mikan }, now),
  fukuwarai(c, { pieces: [piece] }, now) {
    carryGesture(c, { from: piece, to: SLOTS[piece.kind], paint: () => feature(c, piece.kind, true) }, now);
  },
  otoshidama(c, s, now) {
    const red = s.envelopes.find((one) => !one.oni && one.takenAt === null);
    if (red) at(c, { x: red.x, y: red.y + 8 }, () => GESTURES.tap(c, now));
  },
  koma(c, _, now) {
    const angle = now / 160;
    strokeGuide(c, () => c.arc(0, 0, 112, angle - 0.9, angle));
    at(c, { x: Math.cos(angle) * 112, y: Math.sin(angle) * 112 }, () => hand(c));
  },
  daruma(c, _, now) {
    at(c, { x: EYE.x + Math.sin(now / 90) * 34, y: EYE.y + Math.sin(now / 400) * 30 }, () => hand(c));
  },
};

const TIMED_WAIT = {
  mochi: (s) => mochiAt(s).kind !== 'open',
  hanetsuki: (s) => !isOpen(s),
  boss: (s) => !isOpen(s),
};

export function drawGesture(c, s, now, active = false) {
  if (active && TIMED_WAIT[s.id]?.(s)) return;
  const own = SCENE_GESTURES[s.id];
  if (own) own(c, s, now);
  else at(c, { y: 84, s: 1.15 }, () => GESTURES[GESTURE_OF[s.id] || 'tap'](c, now));
}
