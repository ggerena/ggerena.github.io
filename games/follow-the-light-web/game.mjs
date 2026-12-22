import { createMaze, guideTiles, stepTowardLight } from './maze.mjs';
import { frontPassed, setPulsePeriod } from './pulse.mjs';
import { LEVELS } from './levels.mjs';
import { inStrongLight } from './lamps.mjs';
import { resetHazards, updateHazards, updateHeart, timedHint, tileOf } from './hazards.mjs';
import {
  HOVER, createGhost, moveGhost, updateTrail, createSoul, updateSoul, addOwnSoul,
  spawnHandNear, updateHand, handTouches, updateCracks, updateMotes,
} from './entities.mjs';

const CRACK_AT = 0.45;
const HANDS_AT = 1.2;
const HANDS_OFF = 0.3;
const SINK_RATE = 0.3;
const INTRO_HOLD = 2.1;
const RISE_TIME = 1.3;
const RESPAWN_TIME = 1.6;
const END_TIME = 2.6;
const NEXT_TIME = 1.9;
const ARRIVE_TIME = 1.1;

const STATES = {
  title: updateTitle,
  intro: updateIntro,
  rise: updateRise,
  arrive: updateArrive,
  play: updatePlay,
  respawn: updateRespawn,
  ending: updateEnding,
  end: () => {},
};

export function createGame(fx) {
  const game = { fx, state: 'title', t: 0, pulseT: 0, overlay: { rgb: '0,0,0', a: 1 } };
  resetRun(game);
  return game;
}

function resetRun(g) {
  Object.assign(g, { playT: 0, deaths: 0, heartT: 0 });
  loadLevel(g, 0);
}

function loadLevel(g, idx) {
  const level = LEVELS[idx];
  const maze = createMaze(level.map);
  const s = maze.start;
  const zoom = level.intro ? 1.35 : 1;
  setPulsePeriod(level.pulse || 3);
  Object.assign(g, { levelIdx: idx, level, maze, puzzle: null, zoom, zoomTarget: zoom });
  g.corpse = { x: s.x + 0.5, y: s.y + 0.5 };
  g.spawn = { x: s.x + (level.intro ? 1.55 : 0.5), y: s.y + 0.5 };
  g.ghost = level.intro ? createGhost(g.corpse.x, g.corpse.y) : createGhost(g.spawn.x, g.spawn.y);
  g.souls = (maze.marks.a || []).map(p => createSoul(p.x, p.y));
  Object.assign(g, {
    hands: [], cracks: [], motes: [], shadow: 0, detach: 0, introT: 0, riseT: 0, respawnT: 0,
    endT: 0, moved: 0, hintT: 0, hintFor: 0, handTimer: 0, crackTimer: 0, audioT: 0, bridge: 0,
    shake: 0, guide: new Set(), guideKey: -1, escapeDir: null, respawned: false,
  });
  resetHazards(g);
  g.cam = { x: g.ghost.x, y: g.ghost.y };
}

function announceLevel(g) {
  g.fx.level({ index: g.levelIdx, total: LEVELS.length, name: g.level.name });
}

export function startIntro(g) {
  g.state = 'intro';
  g.introT = 0;
  announceLevel(g);
}

function enterLevel(g, idx) {
  loadLevel(g, idx);
  g.state = 'arrive';
  g.ghost.z = HOVER;
  g.overlay.a = 1;
  g.fx.audio.rise();
  announceLevel(g);
}

function updateArrive(g, input, dt) {
  g.riseT += dt;
  const k = Math.min(1, g.riseT / ARRIVE_TIME);
  g.overlay.a = 1 - k;
  g.ghost.alpha = k;
  hover(g);
  if (k >= 1) beginPlay(g);
}

export function replay(g) {
  resetRun(g);
  announceLevel(g);
  g.overlay.rgb = '0,0,0';
  g.ghost.alpha = 1;
  g.ghost.z = 0.22;
  g.overlay.a = 0.6;
  g.state = 'rise';
  g.fx.audio.rise();
}

export function updateGame(g, input, dt) {
  const prevPulse = g.pulseT;
  g.t += dt;
  g.pulseT += dt;
  STATES[g.state](g, input, dt, prevPulse);
  updateAmbient(g, dt);
  updateCamera(g, dt);
}

function approach(value, target, rate) {
  return value + (target - value) * (1 - Math.exp(-rate));
}

function ease(k) {
  return k * k * (3 - 2 * k);
}

function updateTitle(g, input, dt) {
  g.overlay.a = Math.max(0, g.overlay.a - dt * 0.7);
}

function updateIntro(g, input, dt) {
  g.introT += dt;
  g.overlay.a = Math.max(0, g.overlay.a - dt * 1.2);
  if (g.introT > 1 && g.detach < 1) g.fx.hint('hold');
  const holding = input.holding() && g.introT > 0.4;
  g.detach = Math.min(1, Math.max(0, g.detach + (holding ? dt / INTRO_HOLD : -dt / 1.2)));
  g.ghost.alpha = g.detach;
  g.ghost.z = ease(g.detach) * 0.22;
  if (g.detach < 1) return;
  g.state = 'rise';
  g.riseT = 0;
  g.fx.audio.rise();
  g.fx.hint(null);
}

function updateRise(g, input, dt) {
  g.riseT += dt;
  g.overlay.a = Math.max(0, g.overlay.a - dt);
  const k = ease(Math.min(1, g.riseT / RISE_TIME));
  g.ghost.alpha = 1;
  g.ghost.z = 0.22 + (HOVER - 0.22) * k;
  g.ghost.x = g.corpse.x + (g.spawn.x - g.corpse.x) * k * 0.6;
  if (g.riseT >= RISE_TIME) beginPlay(g);
}

function beginPlay(g) {
  g.state = 'play';
  g.zoomTarget = 1;
  timedHint(g, g.level.hint || 'move', g.level.hint ? 7 : 0);
}

function updatePlay(g, input, dt, prevPulse) {
  const gh = g.ghost;
  const v = input.vector();
  g.playT += dt;
  if (gh.grab) updateGrabbed(g, v, dt);
  else freeMove(g, v, dt);
  gh.grace -= dt;
  hover(g);
  updateShadow(g, dt, prevPulse);
  updateThreats(g, dt);
  updateGuide(g);
  updatePlayHint(g, dt);
  if (updateHazards(g, dt)) sinkGhost(g);
  checkLight(g);
}


function freeMove(g, v, dt) {
  const gh = g.ghost;
  const bx = gh.x;
  const by = gh.y;
  moveGhost(gh, g.maze, v, dt);
  gh.sink = Math.max(0, gh.sink - dt * 0.8);
  gh.shake = 0;
  g.moved += Math.hypot(gh.x - bx, gh.y - by);
}

function hover(g) {
  const gh = g.ghost;
  const bob = HOVER + Math.sin(g.t * 2.3) * 0.06;
  gh.z = bob * (1 - gh.sink) - gh.sink * 0.6;
}

function updateShadow(g, dt, prevPulse) {
  const { i } = tileOf(g);
  const dark = g.maze.dark[i] === 1 && !inStrongLight(g, g.ghost.x, g.ghost.y);
  const d = dark ? g.maze.distAll[i] : g.maze.dist[i];
  if (frontPassed(prevPulse, g.pulseT, d)) g.fx.audio.bell(dark ? 0.35 : 1);
  g.shadow = dark ? g.shadow + dt : Math.max(0, g.shadow - dt * 1.3);
  if (g.ghost.grab) g.shadow = Math.max(g.shadow, HANDS_AT);
}

function warnLevel(g) {
  if (g.shadow <= CRACK_AT) return 0;
  return 0.3 + 0.7 * Math.min(1, (g.shadow - CRACK_AT) / (HANDS_AT - CRACK_AT));
}

function updateThreats(g, dt) {
  const warn = warnLevel(g);
  g.cracks = updateCracks(g.cracks, g.ghost, warn, dt);
  g.crackTimer -= dt;
  if (warn > 0 && g.crackTimer <= 0) {
    g.fx.audio.crackle(warn);
    g.crackTimer = 1 - warn * 0.45;
  }
  spawnHands(g, dt);
  const active = g.shadow > HANDS_OFF || Boolean(g.ghost.grab);
  g.hands = g.hands.filter(h => updateHand(h, g.ghost, g.maze, dt, active));
  if (g.ghost.grab || g.ghost.grace > 0) return;
  const catcher = g.hands.find(h => handTouches(h, g.ghost));
  if (catcher) grabGhost(g, catcher);
}

function spawnHands(g, dt) {
  g.handTimer -= dt;
  if (g.shadow < HANDS_AT || g.handTimer > 0 || g.ghost.grab) return;
  g.handTimer = 1.25;
  if (spawnHandNear(g.hands, g.ghost, g.maze)) g.fx.audio.rumble();
}

function grabGhost(g, hand) {
  const gh = g.ghost;
  gh.grab = hand;
  gh.escape = 0;
  gh.vx = 0;
  gh.vy = 0;
  g.shake = 0.5;
  g.fx.audio.grab();
  g.fx.hint('pull');
}

function escapeDir(g) {
  const { tx, ty } = tileOf(g);
  const step = stepTowardLight(g.maze, tx, ty);
  if (!step) return { x: 0, y: -1 };
  const dx = step.x + 0.5 - g.ghost.x;
  const dy = step.y + 0.5 - g.ghost.y;
  const d = Math.hypot(dx, dy) || 1;
  return { x: dx / d, y: dy / d };
}

function pullStrength(gh, v, dir) {
  const h = gh.grab;
  const toward = v.x * dir.x + v.y * dir.y;
  const ax = gh.x - h.x;
  const ay = gh.y - h.y;
  const al = Math.hypot(ax, ay) || 1;
  const away = (v.x * ax + v.y * ay) / al;
  if (toward > 0.35) return 1.6 * v.mag;
  if (away > 0.5) return 0.7 * v.mag;
  return 0;
}

function updateGrabbed(g, v, dt) {
  const gh = g.ghost;
  const h = gh.grab;
  const k = Math.min(1, dt * 3);
  gh.x += (h.x - gh.x) * k;
  gh.y += (h.y - gh.y) * k;
  const dir = escapeDir(g);
  g.escapeDir = dir;
  const pull = pullStrength(gh, v, dir);
  gh.escape = Math.max(0, gh.escape + (pull > 0 ? pull * dt : -dt * 0.3));
  gh.shake = pull;
  gh.sink = Math.min(1, gh.sink + dt * SINK_RATE);
  if (gh.escape >= 1) freeGhost(g, dir);
  else if (gh.sink >= 1) sinkGhost(g);
}

function freeGhost(g, dir) {
  const gh = g.ghost;
  gh.grab.retract = true;
  gh.grab = null;
  gh.vx = dir.x * 4.5;
  gh.vy = dir.y * 4.5;
  gh.grace = 1.1;
  gh.shake = 0;
  g.escapeDir = null;
  g.shadow = HANDS_OFF * 0.9;
  g.fx.audio.free();
  g.fx.hint(null);
}

function sinkGhost(g) {
  addOwnSoul(g.souls, g.ghost);
  g.deaths += 1;
  g.state = 'respawn';
  g.respawnT = 0;
  g.respawned = false;
  g.escapeDir = null;
  g.overlay.rgb = '0,0,0';
  g.fx.audio.sink();
  g.fx.hint(null);
}

function updateRespawn(g, input, dt) {
  const half = RESPAWN_TIME / 2;
  g.respawnT += dt;
  if (g.respawnT < half) {
    g.overlay.a = g.respawnT / half;
    g.ghost.z -= dt * 0.6;
    g.hands = g.hands.filter(h => updateHand(h, g.ghost, g.maze, dt, true));
    return;
  }
  if (!g.respawned) respawnGhost(g);
  g.overlay.a = Math.max(0, 1 - (g.respawnT - half) / half);
  if (g.respawnT >= RESPAWN_TIME) g.state = 'play';
}

function respawnGhost(g) {
  g.respawned = true;
  g.ghost = createGhost(g.spawn.x, g.spawn.y);
  g.ghost.alpha = 1;
  g.ghost.z = HOVER;
  Object.assign(g, { hands: [], cracks: [], shadow: 0, guideKey: -1 });
  resetHazards(g);
  g.cam.x = g.spawn.x;
  g.cam.y = g.spawn.y;
}

function updateGuide(g) {
  const { tx, ty, i } = tileOf(g);
  if (i === g.guideKey) return;
  g.guideKey = i;
  g.guide = guideTiles(g.maze, tx, ty);
}

function updatePlayHint(g, dt) {
  g.hintT += dt;
  if (g.hintT < 0 || !hintDone(g)) return;
  g.hintT = -Infinity;
  if (!g.ghost.grab) g.fx.hint(null);
}

function hintDone(g) {
  if (g.hintFor) return g.hintT > g.hintFor;
  return g.moved > 2.2 || g.hintT > 6;
}

function checkLight(g) {
  const L = g.maze.light;
  if (Math.hypot(g.ghost.x - L.x - 0.5, g.ghost.y - L.y - 0.5) > 0.62) return;
  g.state = 'ending';
  g.endT = 0;
  g.overlay.rgb = '255,238,190';
  g.fx.audio.chord();
  g.fx.hint(null);
}

function updateEnding(g, input, dt) {
  const gh = g.ghost;
  const L = g.maze.light;
  g.endT += dt;
  gh.x = approach(gh.x, L.x + 0.5, dt * 3);
  gh.y = approach(gh.y, L.y + 0.5, dt * 3);
  gh.z += dt * 0.5;
  g.overlay.a = Math.min(1, g.endT / 1.6);
  const last = g.levelIdx >= LEVELS.length - 1;
  if (g.endT < (last ? END_TIME : NEXT_TIME)) return;
  if (last) finishRun(g);
  else enterLevel(g, g.levelIdx + 1);
}

function finishRun(g) {
  g.state = 'end';
  g.fx.showEnd({ time: g.playT, souls: g.deaths });
}

function updateAmbient(g, dt) {
  g.souls.forEach(s => updateSoul(s, g.maze, dt));
  g.motes = updateMotes(g.motes, g.maze.light, dt);
  updateTrail(g.ghost, dt);
  updateHeart(g, dt);
  g.shake = Math.max(0, g.shake - dt);
  g.audioT -= dt;
  if (g.audioT > 0) return;
  g.audioT = 0.12;
  g.fx.audio.setWhisper(whisperLevel(g));
  g.fx.audio.setPresence(presence(g));
}

function whisperLevel(g) {
  const ref = g.ghost.alpha > 0 ? g.ghost : g.corpse;
  const nearest = Math.min(...g.souls.map(s => Math.hypot(s.x - ref.x, s.y - ref.y)));
  const level = Math.max(0, 1 - nearest / 2.6);
  return g.state === 'intro' ? Math.max(level, g.detach * 0.8) : level;
}

function presence(g) {
  const { i } = tileOf(g);
  const d = g.maze.distAll[i];
  if (d < 0) return 0;
  return Math.max(0, 1 - d / g.maze.maxDist);
}

function updateCamera(g, dt) {
  const intro = g.state === 'title' || g.state === 'intro';
  const focus = intro ? g.corpse : g.ghost;
  const tx = focus.x + (intro ? 0 : g.ghost.vx * 0.22);
  const ty = focus.y + (intro ? 0 : g.ghost.vy * 0.22);
  g.cam.x = approach(g.cam.x, tx, dt * 4);
  g.cam.y = approach(g.cam.y, ty, dt * 4);
  g.zoom = approach(g.zoom, g.zoomTarget, dt * 1.4);
}
