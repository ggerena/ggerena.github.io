// Single Z -> screen projection for road, curbs, signs, coins and cars.
import { SCREEN_W as W, SCREEN_H as H } from '../transition.mjs';
import { curvatureAt } from '../track.mjs';

export const VIEW_HORIZON_Y = 160;
export const PLAYER_Y = 270;
export const VANISH_X = W / 2;
export const STRIP_H = 2;
export const STRIPS = (H - VIEW_HORIZON_Y) / STRIP_H;
export const Z_FAR = 110;

const SPAN = PLAYER_Y - VIEW_HORIZON_Y;
const CAMERA_Z = 7;
const CAMERA_START = 0.31;
const CAMERA_FOLLOW = 0.6;
const CAMERA_EASE_S = 0.6;
const CURVE_GAIN = 0.0065;

export const Z_TABLE = Array.from({ length: STRIPS }, (_, i) => {
  const p = (i * STRIP_H + 1) / SPAN;
  return CAMERA_Z / p - CAMERA_Z;
});

export function roadHalf(y) {
  return 8 + (212 * (y - VIEW_HORIZON_Y)) / SPAN;
}

export function curbWidth(y) {
  return 0.16 * roadHalf(y);
}

function bendTable(distance, gain) {
  const table = [0];
  let slope = 0;
  for (let z = 1; z <= Z_FAR; z++) {
    slope += curvatureAt(distance + z) * gain;
    table.push(table[z - 1] + slope);
  }
  return table;
}

function cameraBlend(road) {
  const t = Math.min(1, road.time / CAMERA_EASE_S);
  return CAMERA_START + (CAMERA_FOLLOW - CAMERA_START) * t * t * (3 - 2 * t);
}

function skyShift(road, reduced) {
  return -road.heading * (reduced ? 0.4 : 1.2);
}

export function laneOffset(lanePosition) {
  return ((Math.max(0, Math.min(2, lanePosition)) - 1) * 2) / 3;
}

export function createView(state) {
  const road = state.sim;
  if (!road?.active) {
    return { bend: null, camX: CAMERA_START * laneOffset(state.lanePosition), scroll: state.distance * 0.2, shift: 0 };
  }
  return {
    bend: bendTable(road.distance, CURVE_GAIN * (1 - road.calm)),
    camX: road.playerX * cameraBlend(road),
    scroll: road.scrollBase * 0.2 + road.distance,
    shift: skyShift(road, state.reducedMotion),
  };
}

function bendAt(view, z) {
  if (!view.bend || z <= 0) return 0;
  const at = Math.min(Z_FAR - 1e-6, z);
  const i = Math.floor(at);
  return view.bend[i] + (view.bend[i + 1] - view.bend[i]) * (at - i);
}

export function turnAt(view, z) {
  const slope = bendAt(view, z + 9) - bendAt(view, z + 8);
  return Math.abs(slope) > 0.045 ? Math.sign(slope) : 0;
}

export function projectPoint(view, z, lateral = 0) {
  const p = CAMERA_Z / (Math.max(z, -3) + CAMERA_Z);
  const y = VIEW_HORIZON_Y + SPAN * p;
  const half = roadHalf(y);
  return {
    x: VANISH_X + (bendAt(view, z) + lateral - view.camX) * half,
    y,
    half,
    scale: 0.1 + 0.9 * Math.min(1.3, p),
  };
}
