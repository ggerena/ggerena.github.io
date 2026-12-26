import { INK, RED, WASHI, GOLD, LIGHT, shape, ball, curve, at, sheep, oniBust } from './art.mjs';
import { pulse } from './micro-core.mjs';
import { kiteAt, kiteInside, kiteProgress, kiteZone, sobaProgress } from './microgames-extra.mjs';
import { PADDLE, RETURN_MS, RING, canHit, flyingAt } from './volley.mjs';
import { bowl, envelope, kite, noodles, oniKing, paddle, paperBall, shuttle } from './props.mjs';

const FADE_MS = 140;

export const moodOf = (s) => ({ win: 'joy', lose: 'oops' })[s.outcome] || 'happy';

export function progressRing(c, radius, k) {
  curve(c, INK, 13, () => c.arc(0, 0, radius, 0, Math.PI * 2));
  curve(c, WASHI, 7, () => c.arc(0, 0, radius, 0, Math.PI * 2));
  if (k > 0) curve(c, '#F07A1E', 7, () => c.arc(0, 0, radius, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2));
}

function goldenBand(c, s) {
  const y = (height) => kiteAt({ height }).y;
  const { from, to } = kiteZone(s);
  c.globalAlpha = kiteInside(s) ? 0.9 : 0.5;
  shape(c, LIGHT, () => c.roundRect(-160, y(to), 320, y(from) - y(to), 14), 0);
  c.globalAlpha = 1;
  curve(c, '#A87400', 4, () => c.roundRect(-160, y(to), 320, y(from) - y(to), 14));
  shape(c, WASHI, () => c.roundRect(-148, y(from) - 24, 296, 16, 8), 3);
  shape(c, '#F07A1E', () => c.roundRect(-146, y(from) - 22, 292 * kiteProgress(s), 12, 6), 0);
}

function drawKite(c, s, { now, age }) {
  const place = kiteAt(s);
  goldenBand(c, s);
  curve(c, INK, 3, () => {
    c.moveTo(-84, 116);
    c.quadraticCurveTo(-20, 130, place.x, place.y + 10);
  });
  sheep(c, { x: -112, y: 108, s: 0.66, mood: moodOf(s), bob: Math.sin(now / 200) * 2 });
  at(c, { ...place, s: 0.62 * pulse(s, age), r: s.speed * -0.25 + Math.sin(now / 170) * 0.06 }, () => kite(c));
}

function drawEnvelope(c, one, { t, now }) {
  const gone = one.takenAt === null ? 0 : (t - one.takenAt) / FADE_MS;
  if (gone >= 1) return;
  c.globalAlpha = 1 - gone * 0.7;
  const wiggle = Math.sin(now / 220 + one.x + one.y) * 0.05;
  at(c, { x: one.x, y: one.y, s: gone ? 1.15 : 1, r: wiggle }, () => envelope(c, one.oni));
  c.globalAlpha = 1;
}

function drawOtoshidama(c, s, { now, age }) {
  sheep(c, { x: 0, y: 154, s: 0.42 * pulse(s, age), mood: moodOf(s), bob: Math.sin(now / 200) * 2 });
  s.envelopes.forEach((one) => drawEnvelope(c, one, { t: s.t + age, now }));
}

function drawSoba(c, s, { now, age }) {
  const k = sobaProgress(s);
  sheep(c, { x: 0, y: -72, s: 1.15, mood: s.pulled && !s.outcome ? 'joy' : moodOf(s), bob: Math.sin(now / 200) * 2 });
  at(c, { y: 96 }, () => noodles(c, 26 + k * 122, Math.sin(now / 80) * (s.grab ? 6 : 1)));
  at(c, { y: 104, s: 1.6 * pulse(s, age) }, () => bowl(c));
}

function hitRing(c, open, now) {
  const radius = RING + (open ? 3 * Math.sin(now / 40) : 0);
  if (open) ball(c, [0, 0, radius], LIGHT, 0);
  [[INK, 13], [open ? '#FFFFFF' : RED, 6]].forEach(([color, width]) => curve(c, color, width, () => c.arc(0, 0, radius, 0, Math.PI * 2)));
}

function drawPaddle(c, s, { now, age }) {
  const t = s.t + age;
  const swing = Math.max(0, 1 - (t - s.swingAt) / 150);
  const locked = t < s.lockedUntil;
  at(c, { ...PADDLE, s: pulse(s, age), r: 0.06 - swing * 0.3 }, () => {
    c.globalAlpha = locked ? 0.5 : 1;
    paddle(c);
    hitRing(c, canHit(s, t), now);
    c.globalAlpha = 1;
  });
}

function drawFlying(c, s, { now, age }, paint) {
  const place = flyingAt(s, age);
  if (place) at(c, { ...place, r: Math.sin(now / 70) * 0.3 }, () => paint(c));
  return Boolean(place);
}

function drawHanetsuki(c, s, view) {
  const { now } = view;
  at(c, { x: 104, y: -86, s: 0.8 }, () => oniBust(c, { laughing: s.outcome === 'lose' }));
  sheep(c, { x: -98, y: 98, s: 0.8, mood: moodOf(s), bob: Math.sin(now / 180) * 3 });
  drawPaddle(c, s, view);
  if (!drawFlying(c, s, view, shuttle)) at(c, s.from, () => shuttle(c));
}

function hitSlot(c, x, done) {
  ball(c, [x, 36, 15], done ? LIGHT : WASHI);
  if (done) curve(c, INK, 4, () => [[-7, 0], [-2, 6], [7, -6]].forEach(([dx, dy]) => c.lineTo(x + dx, 36 + dy)));
}

function drawBoss(c, s, view) {
  const { now, age } = view;
  const landed = s.t + age - s.hitAt - RETURN_MS;
  const swell = landed < 0 ? 1 : 1 + 0.15 * Math.max(0, 1 - landed / 100);
  at(c, { x: Math.sin(now / 420) * 5, y: -88, s: 1.3 * swell }, () => oniKing(c, s.hits));
  sheep(c, { x: -104, y: 104, s: 0.76, mood: moodOf(s), lost: s.slips, bob: Math.sin(now / 180) * 3 });
  drawPaddle(c, s, view);
  [82, 118, 154].forEach((x, i) => hitSlot(c, x, i < s.hits));
  drawFlying(c, s, view, paperBall);
}

export const EXTRA_SCENES = { kite: drawKite, otoshidama: drawOtoshidama, soba: drawSoba, hanetsuki: drawHanetsuki, boss: drawBoss };
