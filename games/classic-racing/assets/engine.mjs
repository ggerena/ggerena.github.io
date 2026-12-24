// Pure game core for Classic Racing (no DOM access, simulatable in Node).
import { EVOLVE_AT, EVOLVE_16_AT, EVOLVE_32_AT, META_PASSES, transitionTimings, isTransitioning } from './transition.mjs';
import { COAST_CFG, APEX_CFG, createRoad, activateRoad, changeRoad, calmRoad, stepRoad, brakeRoad, respawnRoad } from './road-sim.mjs';
import { ERAS, START_ERA, eraInfo, nextEraOf, tickMsForEra, twoCarChanceFor, speedFor } from './eras.mjs';

export const LANES = 3;
export const ROWS = 5; // 0 (horizon) .. 4 (player row)
export const COIN_BONUS = 2;
export const BOOST_BONUS = 3;
export const DRIFT_BONUS = 1;
export const LANE_SPEED = 9; // lanes per second for lanePosition animation

const ROAD_CFGS = { 'sixteen-bit': COAST_CFG, 'thirty-two-bit': APEX_CFG };

export function createGame(rng = Math.random) {
  const state = {
    phase: 'attract', // 'attract' | 'play' | 'crash' | 'over'
    era: START_ERA,
    nextEra: nextEraOf(START_ERA),
    transitionPhase: 'none', // 'none' | 'announce' | 'wipe' | 'done'
    transitionProgress: 0,
    transitionT: 0,
    transitionDur: 0,
    transitionGrace: 0,
    reducedMotion: false,
    evolutions: 0,
    won: false,
    score: 0,
    best: 0,
    newBest: false,
    lives: 3,
    passed: 0,
    pickups: 0,
    boosts: 0,
    drifts: 0,
    driftPoints: 0,
    playerLane: 1,
    lanePosition: 1,
    distance: 0,
    curve: 0,
    // grid[row][lane] = null | { kind: 'car', color } | { kind: 'coin' }
    grid: Array.from({ length: ROWS }, () => [null, null, null]),
    roadPhase: 0,
    tickAcc: 0,
    crashT: 0,
    crashLane: 1,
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
    held: 0, // continuous steering input: -1 | 0 | 1
    sim: createRoad(),
  };

  function clearGrid() {
    for (let r = 0; r < ROWS; r++) state.grid[r] = [null, null, null];
  }

  function isCar(cell) {
    return !!(cell && cell.kind === 'car');
  }

  function addScore(points) {
    state.score += points;
    if (state.score > state.best) {
      state.best = state.score;
      state.newBest = true;
    }
  }

  function collectCoin() {
    state.pickups++;
    addScore(COIN_BONUS);
    return { type: 'coin', total: state.pickups, bonus: COIN_BONUS };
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

  function room() {
    const { evolveAt } = eraInfo(state.era);
    return (state.nextEra && state.passed <= evolveAt ? Math.min(evolveAt, META_PASSES) : META_PASSES) - state.passed;
  }

  function evolveIfReady() {
    const ready = !!state.nextEra && !isTransitioning(state) && state.passed >= eraInfo(state.era).evolveAt;
    return ready ? startTransition() : [];
  }

  function gainPasses(events, wanted) {
    const gained = Math.min(wanted, room());
    if (gained <= 0) return;
    state.passed += gained;
    addScore(gained);
    events.push({ type: 'passed', passed: state.passed, gained });
  }

  function finishIfWon(events) {
    if (state.passed < META_PASSES) return false;
    state.phase = 'over';
    state.won = true;
    state.best = Math.max(state.best, state.score);
    events.push({ type: 'win', score: state.score, best: state.best, pickups: state.pickups });
    return true;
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

  function start(difficulty) {
    void difficulty;
    state.phase = 'play';
    state.era = START_ERA;
    state.nextEra = nextEraOf(START_ERA);
    state.transitionPhase = 'none';
    state.transitionProgress = 0;
    state.transitionT = 0;
    state.transitionDur = 0;
    state.transitionGrace = 0;
    state.evolutions = 0;
    state.won = false;
    state.score = 0;
    state.newBest = false;
    state.lives = 3;
    state.passed = 0;
    state.pickups = 0;
    state.boosts = 0;
    state.drifts = 0;
    state.driftPoints = 0;
    state.playerLane = 1;
    state.lanePosition = 1;
    state.distance = 0;
    state.curve = 0;
    state.roadPhase = 0;
    state.tickAcc = 0;
    state.crashT = 0;
    state.crashLane = 1;
    state.banner = '';
    state.bannerT = 1.2;
    state.movedOnce = false;
    state.idleSpawns = 0;
    state.gapSinceSpawn = 1;
    state.lastSafeLane = 1;
    state.blinkPhase = 0;
    state.clock = 0;
    state.cueT = 0;
    state.paused = false;
    state.held = 0;
    state.sim = createRoad();
    clearGrid();
    return [{ type: 'start', era: state.era }];
  }

  function togglePause() {
    if (state.phase !== 'play' && state.phase !== 'crash') return [];
    state.paused = !state.paused;
    return [{ type: 'pause', paused: state.paused }];
  }

  function triggerCrash() {
    state.lives--;
    state.crashLane = state.playerLane;
    state.crashT = 1.25;
    state.phase = 'crash';
    if (state.score > state.best) {
      state.best = state.score;
      state.newBest = true;
    }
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

  function steer(dir) {
    state.held = Math.sign(dir);
  }

  function spawnRow(forAttract = false) {
    const info = eraInfo(state.era);
    const minGap = info.minGap;
    if (state.gapSinceSpawn < minGap) {
      state.gapSinceSpawn++;
      return [null, null, null];
    }
    state.gapSinceSpawn = 0;

    // Guaranteed reachable safe lane from lastSafeLane.
    const candidates = [0, 1, 2].filter(l => Math.abs(l - state.lastSafeLane) <= 1);
    let safeLane = candidates[Math.floor(rng() * candidates.length)];

    // Anti-AFK: from the second consecutive spawn without input, block the player's lane.
    const antiAfk = !forAttract && state.idleSpawns >= 1;
    if (antiAfk) {
      const alt = candidates.filter(l => l !== state.playerLane);
      if (alt.length) safeLane = alt[Math.floor(rng() * alt.length)];
    }

    const row = [null, null, null];
    const otherLanes = [0, 1, 2].filter(l => l !== safeLane);
    const twoCarChance = twoCarChanceFor(state.era, state.passed);

    if (rng() < twoCarChance) {
      for (const l of otherLanes) row[l] = { kind: 'car', color: Math.floor(rng() * 3) };
    } else {
      let target = otherLanes[Math.floor(rng() * otherLanes.length)];
      if (antiAfk && otherLanes.includes(state.playerLane)) target = state.playerLane;
      row[target] = { kind: 'car', color: Math.floor(rng() * 3) };
    }

    state.lastSafeLane = safeLane;
    if (!forAttract) state.idleSpawns++;
    return row;
  }

  function stepAttract() {
    state.roadPhase ^= 1;
    for (let r = ROWS - 1; r > 0; r--) state.grid[r] = state.grid[r - 1];
    state.grid[0] = spawnRow(true);
    const danger = isCar(state.grid[ROWS - 1][state.playerLane]) || isCar(state.grid[ROWS - 2][state.playerLane]);
    if (danger) {
      const safe = [0, 1, 2].find(l => !isCar(state.grid[ROWS - 1][l]) && !isCar(state.grid[ROWS - 2][l]));
      if (safe !== undefined) state.playerLane = safe;
    }
  }

  function stepTransition() {
    // Clear stretch: rows keep scrolling, no rivals, no coins, no collisions.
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

    // Count rivals leaving the player row safely.
    const leaving = state.grid[ROWS - 1];
    let passedNow = 0;
    for (let l = 0; l < LANES; l++) {
      if (isCar(leaving[l]) && l !== state.playerLane) passedNow++;
    }

    // Advance rows toward the player.
    for (let r = ROWS - 1; r > 0; r--) state.grid[r] = state.grid[r - 1];
    state.grid[0] = spawnRow(false);

    // Collision only against rival cars in the player's logical lane.
    if (isCar(state.grid[ROWS - 1][state.playerLane])) {
      events.push(...triggerCrash());
      return events;
    }

    // Count rivals leaving the player row safely. If two rivals pass on the same
    // tick and one of them is the 8th overtake, the evolution arch absorbs the extra.
    gainPasses(events, passedNow);
    if (!finishIfWon(events)) events.push(...evolveIfReady());
    return events;
  }

  const roadFacts = {
    passed: (events, fact) => gainPasses(events, fact.count),
    coin: (events) => events.push(collectCoin()),
    boost: (events) => events.push(collectBoost()),
    drift: (events, fact) => events.push(rewardDrift(fact)),
    hit: (events) => events.push(...triggerCrash()),
  };

  function stepDriving(dt) {
    const events = [];
    if (state.held) state.movedOnce = true;
    for (const fact of stepRoad(state.sim, dt, state.held, state.passed, rng)) {
      roadFacts[fact.type]?.(events, fact);
      if (state.phase !== 'play' || finishIfWon(events)) return events;
    }
    events.push(...evolveIfReady());
    return events;
  }

  function stepTransitionTimer(dt) {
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
    // wipe
    state.transitionProgress = Math.min(1, state.transitionT / state.transitionDur);
    if (state.transitionT >= state.transitionDur) {
      const prev = state.era;
      state.era = state.nextEra || state.era;
      state.nextEra = nextEraOf(state.era);
      state.evolutions++;
      state.transitionPhase = 'done';
      state.transitionProgress = 1;
      state.transitionT = 0;
      state.transitionDur = 0;
      clearGrid();
      state.lastSafeLane = state.playerLane;
      state.gapSinceSpawn = -1; // short clear stretch in the new era
      state.tickAcc = 0;
      state.banner = '';
      state.bannerT = 0;
      if (state.sim.active) changeRoad(state.sim, ROAD_CFGS[state.era]);
      else activateRoad(state.sim, state.lanePosition, state.distance);
      state.sim.invulnerable = state.transitionGrace;
      events.push({ type: 'evolve_done', from: prev, era: state.era, passed: state.passed, lives: state.lives });
    }
    return events;
  }

  function update(dt) {
    if (!(dt > 0)) return [];
    if (state.paused) return [];
    state.clock += dt;
    state.blinkPhase = Math.floor(state.clock * 5) % 2;
    if (state.bannerT > 0) state.bannerT = Math.max(0, state.bannerT - dt);

    // Smooth lane interpolation for the 8-bit renderer and transition.
    const laneDiff = state.playerLane - state.lanePosition;
    const maxStep = LANE_SPEED * dt;
    if (Math.abs(laneDiff) <= maxStep) state.lanePosition = state.playerLane;
    else state.lanePosition += Math.sign(laneDiff) * maxStep;

    // Distance drives the animated asphalt in the 8-bit renderer.
    state.distance += speedFor(state.era) * dt;

    if (state.phase === 'attract') {
      state.tickAcc += dt * 1000;
      const demoMs = tickMsForEra('lcd', 0);
      if (state.tickAcc >= demoMs) {
        state.tickAcc -= demoMs;
        stepAttract();
      }
      return [];
    }

    if (state.phase === 'crash') {
      state.crashT -= dt;
      if (state.sim.active) brakeRoad(state.sim, dt);
      if (state.crashT <= 0) {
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
        // Pending crash resolved: only now can the evolution arch appear.
        return [{ type: 'resume' }, ...evolveIfReady()];
      }
      return [];
    }

    if (state.phase !== 'play') return [];
    state.cueT += dt;
    const events = isTransitioning(state) ? stepTransitionTimer(dt) : [];
    if (state.sim.active) return [...events, ...stepDriving(dt)];

    const stepMs = tickMsForEra(state.era, state.passed);
    state.tickAcc += dt * 1000;
    if (state.tickAcc >= stepMs) {
      state.tickAcc -= stepMs;
      events.push(...stepPlay());
    }
    return events;
  }

  function setReducedMotion(flag) {
    state.reducedMotion = !!flag;
  }

  return { state, start, move, steer, update, togglePause, setReducedMotion };
}

export { EVOLVE_AT, EVOLVE_16_AT, EVOLVE_32_AT, META_PASSES, ERAS };
