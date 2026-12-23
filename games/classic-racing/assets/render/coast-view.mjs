import { SCREEN_W as W, SCREEN_H as H } from '../transition.mjs';
import { curveNow } from '../road-sim.mjs';

export const HORIZON = 160;
export const GROUND_Y = 270;
export const HALF = 272;
export const FAR = 180;
export const ROW_H = 2;
const SPAN = GROUND_Y - HORIZON;
const CAMERA_Z = 7;
const FOLLOW = 0.6;
const CURVE_GAIN = 0.0046;
const HILLS = 1.4;

function buildTables(road, gain) {
  const bend = [0];
  const rise = [0];
  const base = road.cfg.track.heightAt(road.distance);
  let slope = 0;
  for (let z = 1; z <= FAR; z++) {
    if (z <= 110) slope += curveNow(road, road.distance + z) * CURVE_GAIN;
    bend.push(bend[z - 1] + slope);
    rise.push((road.cfg.track.heightAt(road.distance + z) - base) * gain);
  }
  return { bend, rise };
}

function sample(table, z) {
  if (z <= 0) return 0;
  const at = Math.min(FAR - 1e-6, z);
  const i = Math.floor(at);
  return table[i] + (table[i + 1] - table[i]) * (at - i);
}

export function project(view, z, lateral = 0) {
  const p = CAMERA_Z / (Math.max(z, -4) + CAMERA_Z);
  const half = 10 + (HALF - 10) * p;
  return {
    x: W / 2 + (sample(view.bend, z) + lateral - view.camX) * half,
    y: HORIZON + SPAN * p * (1 - sample(view.rise, z)),
    half,
    scale: p,
  };
}

export function lateralOf(road, x = road.playerX) {
  return (x * road.cfg.HALF_PX) / HALF;
}

function visibleRows(view) {
  const rows = [];
  let top = H;
  for (let z = -3; z < FAR && top > 0; z += Math.max(0.05, (z + CAMERA_Z) * 0.012)) {
    const y = Math.floor(project(view, z).y / ROW_H) * ROW_H;
    while (y < top) {
      top -= ROW_H;
      rows.push({ y: top, z });
    }
  }
  return rows.reverse();
}

export function createCoastView(state) {
  const road = state.sim;
  const hills = state.reducedMotion ? 0.4 : HILLS;
  const view = {
    ...buildTables(road, hills),
    camX: lateralOf(road) * FOLLOW,
    scroll: road.scrollBase * 0.2 + road.distance,
    shift: Math.round(-road.heading * (state.reducedMotion ? 0.4 : 1.2)),
  };
  view.rows = visibleRows(view);
  view.crest = view.rows.length ? view.rows[0].y : HORIZON;
  return view;
}
