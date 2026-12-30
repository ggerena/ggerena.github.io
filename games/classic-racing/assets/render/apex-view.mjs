// Low chase camera over a road that bends and climbs in metres.
import { SCREEN_W as W } from '../transition.mjs';
import { supportsCockpit } from '../eras.mjs';
import { APEX_CFG, curveNow } from '../road-sim.mjs';
import { eyeOf } from '../road-body.mjs';

export const HALF_M = 5.4;
export const HORIZON = 172;
export const FAR = 220;
const CAM_BACK = 7;
const CAM_H = 2.2;
const FOLLOW = 0.6;
const COCKPIT_BACK = 5.6;
const COCKPIT_H = 1.35;
const COCKPIT_FOLLOW = 1;
export const FOCAL = (APEX_CFG.HALF_PX / HALF_M) * CAM_BACK;
export const BEND_GAIN = 0.0155;
const BEND_REACH = 110;
const NEAREST = 0.8;

function buildTables(road, cfg) {
  const own = road.cfg === cfg;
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

export function isCockpitView(state, camera = state.camera) {
  return camera === 'cockpit' && supportsCockpit(state.era);
}

export function createApexView(state, cfg = APEX_CFG, { camera } = {}) {
  const road = state.sim;
  const cockpit = isCockpitView(state, camera);
  return {
    ...buildTables(road, cfg),
    track: cfg.track,
    cockpit,
    camBack: cockpit ? COCKPIT_BACK : CAM_BACK,
    camH: cockpit ? COCKPIT_H : CAM_H,
    camX: cockpit ? lateralOf(road) * COCKPIT_FOLLOW : lateralOf(road, state.reducedMotion ? road.playerX : eyeOf(road)) * FOLLOW,
    scroll: road.scrollBase * 0.2 + road.distance,
    distance: road.cfg === cfg ? road.distance : 0,
    shift: road.heading * (state.reducedMotion ? 0.4 : 1.2),
    clock: state.reducedMotion ? 0 : state.clock,
  };
}

// Where a rigid object stands: every vertex shares the bend and rise of its own spot.
export function anchorAt(view, z) {
  return {
    x: sample(view.bend, z) - view.camX,
    y: sample(view.rise, z),
    z,
    turn: Math.atan(sample(view.slopes, z)),
    camBack: view.camBack ?? CAM_BACK,
    camH: view.camH ?? CAM_H,
  };
}

export function projectFrom(anchor, x, y, z) {
  const camBack = anchor.camBack ?? CAM_BACK;
  const camH = anchor.camH ?? CAM_H;
  const w = 1 / Math.max(NEAREST, anchor.z + z + camBack);
  return {
    x: W / 2 + FOCAL * (anchor.x + x) * w,
    y: HORIZON + FOCAL * (camH - anchor.y - y) * w,
    w,
    u: 0,
    v: 0,
    l: 8,
  };
}

export function project(view, x, y, z) {
  return projectFrom(anchorAt(view, z), x, y, 0);
}
