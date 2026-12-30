import { cornersOf } from './road-line.mjs';

export const GUTTER = {
  FROM: 20, TO: 70, END: 135, WARN_M: 110,
  ENTER: 0.74, MIDDLE: 0.82, LEAVE: 0.68, INNER: 0.88, OUTER: 1.04,
  TOUCH_S: 0.24, REST_S: 1.2, GOOD_S: 0.16, EASE_S: 0.1, SHOW_S: 0.65,
  DRAG: 0.45, LIFT: 0.04, WIDTH: 0.32, BEHIND: -2, AHEAD: 32, SLOTS: 3,
};

export const NO_GUTTER = { gutter: '', gutterT: 0, gutterSide: 0, gutterSlots: 0, gutterEase: 0, gutterShow: 0, gutterArmed: true };

export const createHairpins = (segments) => ({ corners: cornersOf(segments), lap: segments.reduce((sum, [length]) => sum + length, 0) });

export function hairpinAt({ corners, lap }, distance) {
  const laps = Math.floor(distance / lap);
  const at = distance - laps * lap;
  const index = corners.findIndex(({ start, length }) => at >= start && at < start + length);
  return index < 0 ? null : { ...corners[index], d: at - corners[index].start, turn: laps * corners.length + index };
}

export const mouthShut = (road, side) => road.objects.some((item) => item.kind === 'car' && !item.done
  && item.z > GUTTER.BEHIND && item.z < GUTTER.AHEAD && Math.abs(item.x - side * GUTTER.MIDDLE) < GUTTER.WIDTH);

export function mouthAhead(road) {
  const { cfg, distance, gutterTurn } = road;
  if (!cfg.GUTTER || road.calming) return null;
  for (const ahead of [0, GUTTER.WARN_M - GUTTER.FROM]) {
    const pin = hairpinAt(cfg.GUTTER, distance + ahead);
    if (pin && pin.d - ahead < GUTTER.TO && pin.turn !== gutterTurn) return { side: pin.side, shut: mouthShut(road, pin.side) };
  }
  return null;
}

function letGo(road, ease = 0) {
  const good = road.gutter === 'rest' && road.gutterSlots === GUTTER.SLOTS;
  Object.assign(road, NO_GUTTER, { gutterEase: ease, gutterShow: good ? GUTTER.SHOW_S : 0 });
}

function enterGutter(road, input, x, facts) {
  const pin = hairpinAt(road.cfg.GUTTER, road.distance);
  if (!pin || pin.d < GUTTER.FROM || pin.d > GUTTER.TO || pin.turn === road.gutterTurn || input !== pin.side) return;
  if (road.calming || road.offroad || road.hurt > 0 || road.invulnerable > 0) return;
  if (road.playerX * pin.side >= GUTTER.ENTER || x * pin.side < GUTTER.ENTER) return;
  road.gutterTurn = pin.turn;
  if (mouthShut(road, pin.side)) return;
  Object.assign(road, NO_GUTTER, { gutter: 'touch', gutterSide: pin.side, gutterSlots: 1 });
  facts.push({ type: 'gutter', slot: 1 });
}

function feelTouch(road, h, input) {
  const side = road.gutterSide;
  if (input === -side || road.playerX * side < GUTTER.LEAVE) {
    letGo(road);
    return;
  }
  if (!input && road.gutterArmed) {
    Object.assign(road, { gutter: 'rest', gutterT: 0 });
    return;
  }
  road.gutterArmed ||= input === side;
  road.gutterT += h;
  if (road.gutterT > GUTTER.TOUCH_S + 1e-6) letGo(road);
}

function feelRest(road, input) {
  const pin = hairpinAt(road.cfg.GUTTER, road.distance);
  if (input) letGo(road);
  else if (!pin || pin.d >= GUTTER.END || road.gutterT >= GUTTER.REST_S) letGo(road, GUTTER.EASE_S);
}

export function feelGutter(road, h, { input, wanted, push }, facts) {
  if (!road.cfg.GUTTER) return wanted;
  if (road.gutter === 'touch') feelTouch(road, h, input);
  else if (road.gutter === 'rest') feelRest(road, input);
  else enterGutter(road, input, road.playerX + wanted * h, facts);
  if (road.gutter === 'rest') {
    road.vx = 0;
    return 0;
  }
  if (road.gutter === 'touch') {
    road.vx = road.gutterSide * Math.min(GUTTER.DRAG, wanted * road.gutterSide);
    return road.vx;
  }
  return wanted + (push * road.gutterEase) / GUTTER.EASE_S;
}

export function settleGutter(road, h, facts) {
  if (!road.cfg.GUTTER) return;
  if (road.offroad || road.calming || road.hurt > 0) {
    Object.assign(road, NO_GUTTER);
    return;
  }
  road.gutterShow = Math.max(0, road.gutterShow - h);
  road.gutterEase = Math.max(0, road.gutterEase - h);
  if (road.gutter !== 'rest') return;
  road.gutterT += h;
  const slots = Math.min(GUTTER.SLOTS, 1 + Math.floor((road.gutterT + 1e-6) / (GUTTER.GOOD_S / (GUTTER.SLOTS - 1))));
  if (slots === road.gutterSlots) return;
  road.gutterSlots = slots;
  if (slots === GUTTER.SLOTS) road.gutterWins++;
  facts.push({ type: 'gutter', slot: slots });
}

export const rearmGutter = (road) => { road.gutterArmed = false; };
