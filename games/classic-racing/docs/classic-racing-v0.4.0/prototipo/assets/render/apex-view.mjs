// Low chase camera over a road that bends and climbs in metres.
import { SCREEN_W as W } from '../transition.mjs';
import { APEX_CFG, curveNow } from '../road-sim.mjs';

export const HALF_M = 5.4;
export const HORIZON = 172;
export const FAR = 220;
const CAM_BACK = 7;
const CAM_H = 2.2;
const FOLLOW = 0.6;
export const FOCAL = (APEX_CFG.HALF_PX / HALF_M) * CAM_BACK;
const BEND_GAIN = 0.0155;
const BEND_REACH = 110;
const NEAREST = 0.8;

function buildTables(road) {
  const own = road.cfg === APEX_CFG;
  const { heightAt } = road.cfg.track;
  const base = own ? heightAt(road.distance) : 0;
  const bend = [0];
  const rise = [0];
  const slopes = [0];
  for (let z = 1; z <= FAR + 20; z++) {
    const turn = own && z <= BEND_REACH ? curveNow(road, road.distance + z) * BEND_GAIN : 0;
    slopes.push(slopes[z - 1] + turn);
    bend.push(bend[z - 1] + slopes[z]);
    rise.push(own ? heightAt(road.distance + z) - base : 0);
  }
  return { bend, rise, slopes };
}

function sample(table, z) {
  if (z <= 0) return 0;
  const i = Math.min(table.length - 2, Math.floor(z));
  return table[i] + (table[i + 1] - table[i]) * (z - i);
}

export function lateralOf(road, x = road.playerX) {
  return ((x * road.cfg.HALF_PX) / APEX_CFG.HALF_PX) * HALF_M;
}

export function createApexView(state) {
  const road = state.sim;
  return {
    ...buildTables(road),
    camX: lateralOf(road) * FOLLOW,
    scroll: road.scrollBase * 0.2 + road.distance,
    distance: road.cfg === APEX_CFG ? road.distance : 0,
    shift: road.heading * (state.reducedMotion ? 0.4 : 1.2),
    clock: state.reducedMotion ? 0 : state.clock,
  };
}

// Where a rigid object stands: every vertex shares the bend and rise of its own spot.
export function anchorAt(view, z) {
  return { x: sample(view.bend, z) - view.camX, y: sample(view.rise, z), z, turn: Math.atan(sample(view.slopes, z)) };
}

export function projectFrom(anchor, x, y, z) {
  const w = 1 / Math.max(NEAREST, anchor.z + z + CAM_BACK);
  return {
    x: W / 2 + FOCAL * (anchor.x + x) * w,
    y: HORIZON + FOCAL * (CAM_H - anchor.y - y) * w,
    w,
    u: 0,
    v: 0,
    l: 8,
  };
}

export function project(view, x, y, z) {
  return projectFrom(anchorAt(view, z), x, y, 0);
}
