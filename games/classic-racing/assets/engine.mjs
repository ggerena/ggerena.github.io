// Pure game core for Classic Racing (no DOM access, simulatable in Node).
import { transitionTimings, isTransitioning } from './transition.mjs';
import {
  ROAD_CFGS, ROAD, createRoad, activateRoad, changeRoad, calmRoad, stepRoad, brakeRoad, respawnRoad, nearestLane, dodge,
} from './road-sim.mjs';
import { TUNNEL } from './road-hazards.mjs';
import { rearmGutter } from './road-gutter.mjs';
import {
  ERAS, ERA_ORDER, ERA_RUN_LAP_S, META_PASSES, START_ERA, awaitsDriver, eraInfo, levelSeconds, nextEraOf, tickMsForEra, speedFor,
} from './eras.mjs';

export const LANES = 3;
export const ROWS = 5; // 0 (horizon) .. 4 (player row)
export const FLAG_BONUS = 2;
export const BOOST_BONUS = 3;
export const DRIFT_BONUS = 1;
export const NEAR_BONUS = 1;
export const LANE_SPEED = 9; // lanes per second for lanePosition animation
export const MODES = ['classic', 'era-run'];
export const ERA_RUN_LAPS = ERA_ORDER.length;
export const MAX_LIVES = 3;
export const TAP_S = 1 / 30;

function isCar(cell) {
  return !!(cell && cell.kind === 'car');
}

function countSafePasses(leaving, playerLane) {
  let passedNow = 0;
  for (let l = 0; l < LANES; l++) {
    if (isCar(leaving[l]) && l !== playerLane) passedNow++;
  }
  return passedNow;
}

function advanceGrid(state, rng) {
  for (let r = ROWS - 1; r > 0; r--) state.grid[r] = state.grid[r - 1];
  state.grid[0] = spawnRowFor(state, rng);
}

function makeGrid() {
  return Array.from({ length: ROWS }, () => [null, null, null]);
}

function roomFor(state) {
  if (state.mode === 'era-run') return Infinity;
  return levelSeconds(state) ? 0 : eraInfo(state.era).goal - state.levelPassed;
}

function isLevelDone(state) {
  const seconds = levelSeconds(state);
  return seconds ? state.lapT >= seconds : state.levelPassed >= eraInfo(state.era).goal;
}

function isEvolveReady(state) {
  return !!state.nextEra && !isTransitioning(state) && isLevelDone(state);
}

function isWonState(state) {
  return !state.nextEra && isLevelDone(state);
}

function spawnRowFor(state, rng) {
  const info = eraInfo(state.era);
  if (state.gapSinceSpawn < info.minGap) {
    state.gapSinceSpawn++;
    return [null, null, null];
  }
  state.gapSinceSpawn = 0;

  const candidates = [0, 1, 2].filter(l => Math.abs(l - state.lastSafeLane) <= 1);
  let safeLane = candidates[Math.floor(rng() * candidates.length)];

  const antiAfk = state.idleSpawns >= 1;
  if (antiAfk) {
    const alt = candidates.filter(l => l !== state.playerLane);
    if (alt.length) safeLane = alt[Math.floor(rng() * alt.length)];
  }

  const row = [null, null, null];
  const otherLanes = [0, 1, 2].filter(l => l !== safeLane);

  if (rng() < info.twoCarChance) {
    for (const l of otherLanes) row[l] = { kind: 'car', color: Math.floor(rng() * 3) };
  } else {
    let target = otherLanes[Math.floor(rng() * otherLanes.length)];
    if (antiAfk && otherLanes.includes(state.playerLane)) target = state.playerLane;
    row[target] = { kind: 'car', color: Math.floor(rng() * 3) };
  }

  state.lastSafeLane = safeLane;
  state.idleSpawns++;
  return row;
}

function grantLives(state) {
  const lives = Math.min(MAX_LIVES, state.lives + (eraInfo(state.era).bonusLives || 0));
  if (lives === state.lives) return [];
  state.lives = lives;
  return [{ type: 'life', lives }];
}

function enterRoad(state) {
  const cfg = ROAD_CFGS[state.era];
  const { sim } = state;
  if (cfg && sim.active) changeRoad(sim, cfg);
  else if (cfg) activateRoad(sim, state.lanePosition, state.distance, cfg);
  else {
    state.playerLane = nearestLane(ROAD.LANE_X, sim.playerX);
    state.lanePosition = state.playerLane;
    Object.assign(sim, { active: false, maze: null, aim: null });
  }
  state.tapT = 0;
  sim.invulnerable = state.transitionGrace;
}

function advanceTransition(state, clearGrid, dt) {
  const events = [];
  if (state.transitionPhase !== 'announce' && state.transitionPhase !== 'wipe') return events;
  state.transitionT += dt;
  if (state.transitionPhase === 'announce') {
    state.transitionProgress = Math.min(1, state.transitionT / state.transitionDur);
    if (state.transitionT >= state.transitionDur) {
      const timings = transitionTimings(state.reducedMotion);
      state.transitionPhase = 'wipe';
      state.transitionT = 0;
      state.transitionProgress = 0;
      state.transitionDur = timings.wipe;
      state.transitionGrace = timings.grace;
      clearGrid();
      events.push({ type: 'evolve_cross', from: state.era, to: state.nextEra, passed: state.passed });
    }
    return events;
  }
  state.transitionProgress = Math.min(1, state.transitionT / state.transitionDur);
  if (state.transitionT >= state.transitionDur) {
    const prev = state.era;
    state.era = state.nextEra || state.era;
    state.nextEra = nextEraOf(state.era);
    state.evolutions++;
    state.lap++;
    state.lapT = 0;
    state.levelPassed = 0;
    state.transitionPhase = 'done';
    state.transitionProgress = 1;
    state.transitionT = 0;
    state.transitionDur = 0;
    clearGrid();
    enterRoad(state);
    state.lastSafeLane = state.playerLane;
    state.idleSpawns = 0;
    state.gapSinceSpawn = -1;
    state.tickAcc = 0;
    state.banner = '';
    state.bannerT = 0;
    events.push(...grantLives(state), { type: 'evolve_done', from: prev, era: state.era, passed: state.passed, lives: state.lives });
  }
  return events;
}

function stepAttract(state, dt, rng) {
  state.sim.invulnerable = 1;
  stepRoad(state.sim, dt, dodge(state.sim), 0, rng);
}

function stepCrashFor(state, dt, evolveIfReady) {
  state.crashT -= dt;
  if (state.sim.active) brakeRoad(state.sim, dt);
  if (state.crashT > 0) return [];
  if (state.lives <= 0) {
    state.phase = 'over';
    state.won = false;
    return [{ type: 'gameover', score: state.score, best: state.best, era: state.era, passed: state.passed }];
  }
  state.grid[ROWS - 1] = [null, null, null];
  state.grid[ROWS - 2] = [null, null, null];
  state.phase = 'play';
  state.tickAcc = 0;
  if (state.sim.active) respawnRoad(state.sim);
  return [{ type: 'resume' }, ...evolveIfReady()];
}

function clearGridFor(state) {
  for (let r = 0; r < ROWS; r++) state.grid[r] = [null, null, null];
}

function makeInitialState() {
  return {
    phase: 'attract',
    mode: 'classic',
    nextMode: 'classic',
    run: 'race',
    startEra: START_ERA,
    lastHit: 'car',
    lap: 1,
    lapT: 0,
    era: START_ERA,
    nextEra: nextEraOf(START_ERA),
    transitionPhase: 'none',
    transitionProgress: 0,
    transitionT: 0,
    transitionDur: 0,
    transitionGrace: 0,
    reducedMotion: false,
    evolutions: 0,
    won: false,
    score: 0,
    best: 0,
    bests: { classic: 0, 'era-run': 0 },
    newBest: false,
    lives: MAX_LIVES,
    passed: 0,
    levelPassed: 0,
    flags: 0,
    boosts: 0,
    drifts: 0,
    driftPoints: 0,
    playerLane: 1,
    lanePosition: 1,
    distance: 0,
    curve: 0,
    grid: makeGrid(),
    roadPhase: 0,
    tickAcc: 0,
    crashT: 0,
    crashLane: 1,
    tunnelT: 0,
    tunnelDone: false,
    banner: '',
    bannerT: 0,
    movedOnce: false,
    idleSpawns: 0,
    gapSinceSpawn: 99,
    lastSafeLane: 1,
    blinkPhase: 0,
    clock: 0,
    cueT: 0,
    paused: false,
    held: 0,
    tapDir: 0,
    tapT: 0,
    sim: { ...createRoad(ROAD_CFGS[START_ERA]), active: true },
  };
}

export function createGame(rng = Math.random) {
  const state = makeInitialState();

  const clearGrid = () => clearGridFor(state);

  function raiseBest() {
    if (state.run !== 'race' || state.score <= state.best) return;
    setBest(state.mode, state.score);
    state.newBest = true;
  }

  function addScore(points) {
    state.score += points;
    raiseBest();
  }

  function collectFlag() {
    state.flags++;
    addScore(FLAG_BONUS);
    return { type: 'flag', total: state.flags, bonus: FLAG_BONUS };
  }

  function collectBoost() {
    state.boosts++;
    addScore(BOOST_BONUS);
    return { type: 'boost', total: state.boosts, bonus: BOOST_BONUS };
  }

  function rewardDrift({ chain }) {
    if (chain === 1) state.drifts++;
    state.driftPoints += DRIFT_BONUS;
    addScore(DRIFT_BONUS);
    return { type: 'drift', chain, bonus: DRIFT_BONUS };
  }

  function rewardNear({ chain }) {
    addScore(NEAR_BONUS);
    return { type: 'near', chain, bonus: NEAR_BONUS };
  }

  function evolveIfReady() {
    return isEvolveReady(state) ? startTransition() : [];
  }

  function gainPasses(events, wanted) {
    if (levelSeconds(state) && state.mode === 'classic') {
      addScore(wanted);
      events.push({ type: 'overtake' });
      return;
    }
    const gained = Math.min(wanted, roomFor(state));
    if (gained <= 0) return;
    state.passed += gained;
    state.levelPassed += gained;
    addScore(gained);
    events.push({ type: 'passed', passed: state.passed, gained });
  }

  function finishIfWon(events) {
    if (!isWonState(state)) return false;
    state.phase = 'over';
    state.won = true;
    raiseBest();
    events.push({ type: 'win', score: state.score, best: state.best });
    return true;
  }

  function stepClock(dt, events) {
    if (state.phase !== 'play' || isTransitioning(state) || awaitsDriver(state)) return false;
    state.lapT += dt;
    if (!levelSeconds(state)) return false;
    events.push(...evolveIfReady());
    return finishIfWon(events);
  }

  function startTransition() {
    const timings = transitionTimings(state.reducedMotion);
    state.transitionPhase = 'announce';
    state.transitionProgress = 0;
    state.transitionT = 0;
    state.transitionDur = timings.announce;
    state.transitionGrace = timings.grace;
    state.banner = 'EVOLVE';
    state.bannerT = timings.announce + timings.wipe;
    clearGrid();
    if (state.sim.active) calmRoad(state.sim);
    return [{
      type: 'evolve_announce',
      from: state.era,
      to: state.nextEra,
      passed: state.passed,
    }];
  }

  function setBest(mode, best) {
    state.bests[mode] = best;
    if (mode === state.mode) state.best = best;
  }

  function setMode(mode) {
    if (!MODES.includes(mode)) return;
    state.nextMode = mode;
    if (state.phase !== 'attract') return;
    state.mode = mode;
    state.best = state.bests[mode];
  }

  function start(mode) {
    setMode(mode);
    const { bests, nextMode, reducedMotion, held } = state;
    Object.assign(state, makeInitialState(), { phase: 'play', mode: nextMode, nextMode, bests, best: bests[nextMode], reducedMotion, held, bannerT: 1.2, gapSinceSpawn: 1 });
    return [{ type: 'start', era: state.era, mode: state.mode }];
  }

  function togglePause() {
    if (state.phase !== 'play' && state.phase !== 'crash') return [];
    state.paused = !state.paused;
    state.tapT = 0;
    rearmGutter(state.sim);
    return [{ type: 'pause', paused: state.paused }];
  }

  function triggerCrash({ soft = false, cause = 'car' } = {}) {
    state.lives--;
    state.lastHit = cause;
    if (soft && state.lives > 0) return [{ type: 'crash', lives: state.lives, gameOver: false, soft }];
    state.crashLane = state.playerLane;
    state.crashT = 1.25;
    state.tapT = 0;
    state.phase = 'crash';
    raiseBest();
    return [{ type: 'crash', lives: state.lives, gameOver: state.lives <= 0 }];
  }

  function move(dir) {
    if (state.phase === 'attract') {
      return start();
    }
    if (state.phase !== 'play' || state.paused || state.sim.active) return [];
    const oldLane = state.playerLane;
    const next = Math.max(0, Math.min(LANES - 1, oldLane + dir));
    if (next === oldLane) return [{ type: 'bump' }];
    state.playerLane = next;
    state.movedOnce = true;
    state.idleSpawns = 0;
    const events = [{ type: 'move', dir, lane: next }];
    // Steering into a rival already at the player row crashes, except while evolving.
    if (!isTransitioning(state) && isCar(state.grid[ROWS - 1][state.playerLane])) {
      events.push(...triggerCrash());
    }
    return events;
  }

  function steer(dir, pressed = Math.sign(dir) !== state.held) {
    const next = Math.sign(dir);
    if (next && pressed && state.phase === 'play' && !state.paused) Object.assign(state, { tapDir: next, tapT: TAP_S });
    state.held = next;
  }

  // Four-way stick of the maze: 0 up, 1 right, 2 down, 3 left.
  function aim(heading) {
    if (state.phase === 'play' && !state.paused) Object.assign(state, { movedOnce: true }).sim.aim = heading;
  }

  function stepTransition() {
    // Clear stretch: rows keep scrolling, no rivals, no collisions.
    state.roadPhase ^= 1;
    clearGrid();
    return [];
  }

  function stepPlay() {
    const events = [{ type: 'tick', era: state.era }];
    state.roadPhase ^= 1;

    if (isTransitioning(state)) {
      events.push(...stepTransition());
      return events;
    }

    const passedNow = countSafePasses(state.grid[ROWS - 1], state.playerLane);
    advanceGrid(state, rng);

    // Collision only against rival cars in the player's logical lane.
    if (isCar(state.grid[ROWS - 1][state.playerLane])) {
      events.push(...triggerCrash());
      return events;
    }

    // Count rivals leaving the player row safely. If two rivals pass on the same
    // tick and one of them completes the level, the evolution arch absorbs the extra.
    gainPasses(events, passedNow);
    if (!finishIfWon(events)) events.push(...evolveIfReady());
    return events;
  }

  const roadFacts = {
    passed: (events, fact) => gainPasses(events, fact.count),
    flag: (events) => events.push(collectFlag()),
    boost: (events) => events.push(collectBoost()),
    slip: (events) => events.push({ type: 'slip' }),
    gutter: (events, { slot }) => events.push({ type: 'gutter', slot }),
    near: (events, fact) => events.push(rewardNear(fact)),
    drift: (events, fact) => events.push(rewardDrift(fact)),
    scrape: (events) => events.push({ type: 'scrape' }),
    hit: (events, fact) => events.push(...triggerCrash(fact)),
  };

  function takeSteer(dt) {
    const dir = state.tapT > 1e-6 ? state.tapDir : state.held;
    state.tapT = Math.max(0, state.tapT - dt);
    return dir;
  }

  function stepDriving(dt) {
    const events = [];
    const dir = takeSteer(dt);
    if (dir) state.movedOnce = true;
    const closedBefore = state.sim.closed !== 0;
    for (const fact of stepRoad(state.sim, dt, dir, state.levelPassed, rng)) {
      roadFacts[fact.type]?.(events, fact);
      if (state.phase !== 'play' || finishIfWon(events)) return events;
    }
    if (closedBefore && !state.sim.closed && !state.sim.calming && state.era === 'monaco' && !state.tunnelDone) {
      state.tunnelDone = true;
      state.tunnelT = TUNNEL.DARK_S;
    }
    events.push(...evolveIfReady());
    return events;
  }

  function update(dt) {
    if (!(dt > 0)) return [];
    if (state.paused) return [];
    state.clock += dt;
    state.blinkPhase = Math.floor(state.clock * 5) % 2;
    if (state.bannerT > 0) state.bannerT = Math.max(0, state.bannerT - dt);

    const laneDiff = state.playerLane - state.lanePosition;
    const maxStep = LANE_SPEED * dt;
    if (Math.abs(laneDiff) <= maxStep) state.lanePosition = state.playerLane;
    else state.lanePosition += Math.sign(laneDiff) * maxStep;

    state.distance += speedFor(state.era) * dt;

    if (state.phase === 'attract') {
      stepAttract(state, dt, rng);
      return [];
    }

    if (state.phase === 'crash') return stepCrashFor(state, dt, evolveIfReady);

    if (state.phase !== 'play') return [];
    state.tunnelT = Math.max(0, state.tunnelT - dt);
    state.cueT += dt;
    const events = isTransitioning(state) ? advanceTransition(state, clearGrid, dt) : [];
    if (stepClock(dt, events)) return events;
    if (state.sim.active) return [...events, ...stepDriving(dt)];

    const stepMs = tickMsForEra(state.era, state.levelPassed);
    state.tickAcc += dt * 1000;
    if (state.tickAcc >= stepMs) {
      state.tickAcc -= stepMs;
      events.push(...stepPlay());
    }
    return events;
  }

  function jumpTo(era, test = false) {
    if (!Object.hasOwn(ERAS, era)) return [];
    const cfg = ROAD_CFGS[era];
    const run = era === START_ERA ? 'race' : 'practice';
    const { bests, reducedMotion, held, nextMode } = state;
    const fresh = makeInitialState();
    Object.assign(state, fresh, {
      phase: 'play', era, startEra: era, run: test ? 'test' : run, lap: ERA_ORDER.indexOf(era) + 1,
      nextEra: nextEraOf(era), mode: nextMode, nextMode,
      bests, best: bests[nextMode], reducedMotion, held, bannerT: 1.2, gapSinceSpawn: 1,
      sim: { ...createRoad(cfg), active: Boolean(cfg) },
    });
    return [{ type: 'start', era, mode: state.mode }];
  }

  function setReducedMotion(flag) {
    state.reducedMotion = !!flag;
  }

  return { state, start, move, steer, aim, update, togglePause, setReducedMotion, setMode, setBest, jumpTo };
}

export { ERA_RUN_LAP_S, META_PASSES, ERAS };
