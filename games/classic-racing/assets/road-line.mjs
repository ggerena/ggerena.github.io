// Racing line of the 2004 circuit: outside, apex and outside again. Following it through a corner pays a faster exit.
import { ease } from './track.mjs';

const SWING = 0.48;
const LEAD_M = 130;

// lineHold and lineApex: seconds on the line in this corner and near its apex; lineOff: seconds away from it; lineWait: seconds blocked by a rival.
export const NO_LINE = { lineHold: 0, lineApex: 0, lineOff: 0, lineWait: 0, lineOn: false };

export function cornersOf(segments) {
  let start = 0;
  return segments.map(([length, curve]) => {
    start += length;
    return { start: start - length, length, side: Math.sign(curve) };
  }).filter(({ side }) => side);
}

// Returns, for a distance, the sideways position of the line, the share of the corner already driven and the corner number (-1 on straights).
export function createLine(segments) {
  const lap = segments.reduce((sum, [length]) => sum + length, 0);
  const corners = cornersOf(segments);
  const last = corners.at(-1);
  const lineAt = (distance) => {
    const laps = Math.floor(distance / lap);
    const d = distance - laps * lap;
    const i = corners.findIndex(({ start, length }) => d < start + length);
    const next = corners[i] || { ...corners[0], start: corners[0].start + lap };
    if (d >= next.start) {
      const t = (d - next.start) / next.length;
      return { x: -next.side * SWING * Math.cos(2 * Math.PI * t), t, turn: laps * corners.length + i };
    }
    const before = i < 0 ? last : corners[i - 1] || (laps > 0 ? last : { side: 0 });
    const share = ease(1 - (next.start - d) / LEAD_M);
    return { x: -SWING * (before.side + (next.side - before.side) * share), t: 0, turn: -1 };
  };
  return { corners, lap, lineAt };
}

// A rival standing on the line, `reach` metres ahead at most.
export function blocksLine({ distance, cfg: { LINE } }, item, reach = LINE.reach) {
  return item.kind === 'car' && item.z > 0 && item.z < reach && Math.abs(item.x - LINE.path.lineAt(distance + item.z).x) < LINE.near;
}

function trackLine(road, h, { t }) {
  const { LINE } = road.cfg;
  if (road.lineOn) {
    road.lineOff = 0;
    road.lineHold += h;
    if (t > LINE.apexFrom && t < LINE.apexTo) road.lineApex += h;
    return;
  }
  road.lineOff += h;
  if (road.lineOff > LINE.slip) Object.assign(road, { lineHold: 0, lineApex: 0 });
}

const earned = ({ lineOn, lineHold, lineApex, cfg: { LINE } }, { t }) => lineOn && t >= LINE.pay && lineHold >= LINE.hold && lineApex >= LINE.apex;

const unsettled = (road) => road.calming || road.offroad || road.invulnerable > 0;

// True when the corner has just been completed; each corner pays once, and a contact or the grass spoils it.
export function followLine(road, h) {
  const { LINE } = road.cfg;
  if (!LINE) return false;
  const at = LINE.path.lineAt(road.distance);
  const lost = unsettled(road);
  if (lost || at.turn !== road.lineTurn) Object.assign(road, NO_LINE, { lineTurn: at.turn });
  if (road.offroad || road.hurt > 0) road.lineDone = at.turn;
  road.lineOn = !road.offroad && Math.abs(road.playerX - at.x) < LINE.width;
  if (lost || at.turn < 0 || at.turn === road.lineDone) return false;
  const blocked = road.objects.some((item) => blocksLine(road, item));
  if (blocked) road.lineWait += h;
  if (!blocked || road.lineWait > LINE.wait) trackLine(road, h, at);
  const pays = !blocked && earned(road, at);
  if (pays) road.lineDone = at.turn;
  return pays;
}

const GEARS = [[0.8, 4], [0.4, 5], [0, 6]];
const LOOK_M = 80;

export function suggestedGear({ distance, cfg: { track } }) {
  const curve = Math.abs(track.curveAt(distance + LOOK_M));
  return GEARS.find(([from]) => curve >= from)[1];
}
