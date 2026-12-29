import { RED, WASHI, LIGHT, shape, at, bow, mikan, sheep } from './art.mjs';
import { FULL, arrow, burst, carry, finger, ghost, outlined, route, verdict } from './gesture-kit.mjs';
import { mix } from './micro-core.mjs';
import { SNOW_Y, bellPower, bellZone, mikanTop, mochiAt } from './microgames.mjs';
import { SOBA_GOAL, sobaProgress } from './microgames-extra.mjs';
import { EYE, SLOTS } from './microgames-final.mjs';
import { inkStroke } from './microart-final.mjs';
import { gaugeX } from './microart-bell.mjs';
import { envelope } from './props.mjs';
import { PIECE_SIZE, feature } from './props-final.mjs';
import { PADDLE, canHit } from './volley.mjs';

const loop = (now, period, travel) => Math.min(1, (now % period) / travel);
const tapping = (now) => now % 360 < 200;

function freeSpot(s) {
  const room = (x) => Math.min(...s.balls.map((one) => Math.abs(one.to - x)), 999);
  return [115, -115, 0].sort((a, b) => room(b) - room(a))[0];
}

function example(c, x, oni) {
  at(c, { x, y: 158, s: 0.5 }, () => envelope(c, oni));
  at(c, { x: x + 36, y: 158 }, () => verdict(c, !oni));
}

function glow(c, { x, y }, kind, now) {
  const [rx, ry] = PIECE_SIZE[kind];
  const grow = 12 + 4 * Math.sin(now / 70);
  outlined(c, LIGHT, 6, () => c.ellipse(x, y, rx + grow, ry + grow, 0, 0, FULL));
}

function timedTap(c, place, { now, active, ready, struck }) {
  if (!active) finger(c, place, struck);
  else if (ready) finger(c, place, tapping(now));
}

function volley(c, s, now, active) {
  route(c, mix(s.from, PADDLE, 0.35), PADDLE);
  timedTap(c, { x: PADDLE.x + 8, y: PADDLE.y + 22 }, { now, active, ready: canHit(s), struck: s.t - s.swingAt < 260 });
}

const RUB = Array.from({ length: 40 }, (_, i) => ({ x: EYE.x + Math.sin(i / 2.6) * 26, y: EYE.y - 26 + i * 1.35 }));

const SOBA_START = { x: 0, y: 88 };

export const sobaPath = (s) => ({ from: SOBA_START, to: { x: 0, y: SOBA_START.y - SOBA_GOAL[s.level - 1] } });

const GUIDES = {
  mochi(c, s, now, active) {
    timedTap(c, { x: 0, y: 92, s: 1.1 }, { now, active, ready: mochiAt(s).kind === 'open', struck: Math.abs(now - 540) < 160 });
  },
  snow(c, s, now) {
    const from = { x: s.x, y: SNOW_Y };
    const to = { x: freeSpot(s), y: SNOW_Y };
    const { x } = mix(from, to, loop(now, 800, 450));
    route(c, from, to);
    ghost(c, { x, y: SNOW_Y }, () => sheep(c, { x: 0, y: 0, s: 0.72, mood: 'joy' }));
    finger(c, { x, y: SNOW_Y + 22 }, true);
  },
  bell(c, s, now, active) {
    const power = bellPower(s);
    const { from, to } = bellZone(s);
    const inGold = power >= from && power <= to;
    const place = { x: gaugeX(power), y: 148, s: 0.75 };
    const down = active ? !inGold && (s.holding || now > 200) : s.holding;
    finger(c, place, down);
    if (inGold && !down) burst(c, place);
  },
  mikan: (c, s, now) => carry(c, { from: s.home, to: mikanTop(s), k: loop(now, 900, 500), paint: mikan }),
  sheep(c, _, now) {
    at(c, { y: 154, s: 1 + 0.06 * Math.sin(now / 110) }, () => {
      shape(c, WASHI, () => c.roundRect(-52, -30, 104, 60, 22), 5);
      at(c, { s: 1.5 }, () => bow(c, RED));
    });
  },
  kite(c, s, now, active) {
    const rise = active ? s.height + s.speed * 0.12 < s.center : s.holding;
    finger(c, { x: 122, y: 92 }, rise);
    arrow(c, { x: 88, y: 120 - s.height * 270 }, rise ? 1 : -1);
  },
  otoshidama(c, s, now) {
    const red = s.envelopes.find((one) => !one.oni && one.takenAt === null);
    if (red) finger(c, { x: red.x, y: red.y + 12 }, tapping(now));
    example(c, -118, false);
    example(c, 78, true);
  },
  soba(c, s, now, active) {
    const { from, to } = sobaPath(s);
    route(c, from, to);
    finger(c, mix(from, to, active ? loop(now, 900, 600) : sobaProgress(s)), true);
  },
  hanetsuki: volley,
  boss: volley,
  fukuwarai(c, s, now) {
    const loose = s.pieces.filter((one) => !one.placed);
    const { kind, x, y } = loose[Math.floor(now / 480) % loose.length];
    glow(c, { x, y }, kind, now);
    glow(c, SLOTS[kind], kind, now);
    carry(c, { from: { x, y }, to: SLOTS[kind], k: loop(now, 480, 360), paint: () => feature(c, kind, true) });
  },
  koma(c, _, now) {
    const end = -Math.PI / 2 + loop(now, 1200, 900) * FULL;
    outlined(c, LIGHT, 11, () => c.arc(0, 0, 112, -Math.PI / 2, end));
    finger(c, { x: Math.cos(end) * 112, y: Math.sin(end) * 112 }, true);
  },
  daruma(c, _, now) {
    const points = RUB.slice(0, 1 + Math.floor(loop(now, 1000, 750) * (RUB.length - 1)));
    inkStroke(c, points);
    finger(c, points.at(-1), true);
  },
};

export const drawGesture = (c, s, now, active = false) => GUIDES[s.id](c, s, now, active);
