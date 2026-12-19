export const LANES = 3;
export const ROWS = 5; // 0 (horizon) .. 4 (player row)
export const NEAR_MISS = { bonus: 2, streak: 3 };

export const DIFFICULTIES = {
  1: {
    thresholds: [0, 6, 14, 26, 42],
    tickMs: [680, 600, 530, 460, 400],
    minGap: [2, 2, 2, 1, 1],
    twoCarChance: [0, 0, 0.15, 0.25, 0.35],
    turboChance: [0, 0, 0, 0, 0.1],
  },
  2: {
    thresholds: [0, 10, 25, 45, 70],
    tickMs: [520, 415, 340, 280, 235],
    minGap: [2, 1, 1, 1, 1],
    twoCarChance: [0, 0, 0.55, 0.65, 0.72],
    turboChance: [0, 0, 0, 0.3, 0.45],
    tail: { step: 8, floor: 195 },
  },
  3: {
    thresholds: [0, 10, 25, 45, 70],
    tickMs: [340, 310, 280, 250, 220],
    minGap: [1, 1, 1, 1, 1],
    twoCarChance: [0.55, 0.6, 0.65, 0.7, 0.72],
    turboChance: [0, 0.15, 0.3, 0.4, 0.45],
    tail: { step: 6, floor: 185 },
  },
};

export function normalizeDifficulty(d) {
  if (d === 1 || d === 2 || d === 3) return d;
  if (d === 'A') return 2;
  if (d === 'B') return 3;
  return 1;
}

export function levelFor(score, difficulty = 1) {
  const { thresholds } = DIFFICULTIES[normalizeDifficulty(difficulty)];
  let lv = 1;
  while (lv < thresholds.length && score >= thresholds[lv]) lv++;
  return lv;
}

export function tickMsFor(score, difficulty = 1) {
  const { thresholds, tickMs, tail } = DIFFICULTIES[normalizeDifficulty(difficulty)];
  const lv = levelFor(score, difficulty);
  if (lv < 5 || !tail) return tickMs[lv - 1];
  return Math.max(tail.floor, tickMs[4] - Math.floor((score - thresholds[4]) / 15) * tail.step);
}

export function createGame(rng = Math.random) {
  const state = {
    phase: 'attract', // 'attract' | 'play' | 'crash' | 'over'
    difficulty: 1,
    mode: 'G1',
    score: 0,
    best: 0,
    newBest: false,
    lives: 3,
    level: 1,
    playerLane: 1,
    // grid[row][lane] = null | { turbo: boolean }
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
    nearMissStreak: 0,
    nearMissT: 0,
    nearMissBonus: 0,
    pendingNearMiss: -1,
    stepLane: 1,
    stepThreat: false,
    passed: 0,
  };

  function clearGrid() {
    for (let r = 0; r < ROWS; r++) state.grid[r] = [null, null, null];
  }

  function applyDifficulty(d) {
    state.difficulty = normalizeDifficulty(d);
    state.mode = 'G' + state.difficulty;
  }

  function setDifficulty(d) {
    if (state.phase !== 'attract' && state.phase !== 'over') return [{ type: 'locked' }];
    applyDifficulty(d);
    state.level = 1;
    state.tickAcc = 0;
    state.newBest = false;
    return [{ type: 'difficulty', difficulty: state.difficulty }];
  }

  function cycleDifficulty() {
    return setDifficulty((state.difficulty % 3) + 1);
  }

  function start(difficulty) {
    if (difficulty !== undefined) applyDifficulty(difficulty);
    state.phase = 'play';
    state.score = 0;
    state.newBest = false;
    state.lives = 3;
    state.level = 1;
    state.playerLane = 1;
    state.roadPhase = 0;
    state.tickAcc = 0;
    state.crashT = 0;
    state.movedOnce = false;
    state.idleSpawns = 0;
    state.gapSinceSpawn = 1;
    state.lastSafeLane = 1;
    state.bannerT = 1.6;
    state.banner = `LV${state.level}`;
    state.cueT = 0;
    state.paused = false;
    state.nearMissStreak = 0;
    state.nearMissT = 0;
    state.nearMissBonus = 0;
    state.pendingNearMiss = -1;
    state.stepLane = 1;
    state.stepThreat = false;
    state.passed = 0;
    clearGrid();
    return [{ type: 'start', mode: state.mode, level: state.level }];
  }

  function togglePause() {
    if (state.phase !== 'play' && state.phase !== 'crash') return [];
    state.paused = !state.paused;
    return [{ type: 'pause', paused: state.paused }];
  }

  function move(dir) {
    if (state.phase === 'attract' || state.phase === 'over') {
      return start();
    }
    if (state.phase !== 'play' || state.paused) return [];
    const oldLane = state.playerLane;
    const next = Math.max(0, Math.min(LANES - 1, oldLane + dir));
    if (next === oldLane) return [{ type: 'bump' }];
    state.playerLane = next;
    state.movedOnce = true;
    state.idleSpawns = 0;
    state.pendingNearMiss = (state.stepThreat && oldLane === state.stepLane && state.grid[ROWS - 2][oldLane]) ? oldLane : -1;
    const events = [{ type: 'move', dir, lane: next }];
    // Steering into a car already at row 4 causes a crash
    if (state.grid[ROWS - 1][state.playerLane]) {
      events.push(...triggerCrash());
    }
    state.stepLane = state.playerLane;
    state.stepThreat = !!state.grid[ROWS - 2][state.playerLane];
    return events;
  }

  function triggerCrash() {
    state.lives--;
    state.crashLane = state.playerLane;
    state.crashT = 1.25;
    state.phase = 'crash';
    state.nearMissStreak = 0;
    state.nearMissT = 0;
    state.pendingNearMiss = -1;
    if (state.score > state.best) {
      state.best = state.score;
      state.newBest = true;
    }
    return [{ type: 'crash', lives: state.lives, gameOver: state.lives <= 0 }];
  }

  function spawnRow(forAttract = false) {
    const cfg = DIFFICULTIES[state.difficulty];
    const i = forAttract ? 0 : state.level - 1;
    if (state.gapSinceSpawn < cfg.minGap[i]) {
      state.gapSinceSpawn++;
      return [null, null, null];
    }
    state.gapSinceSpawn = 0;

    // Choose a guaranteed reachable safe lane from lastSafeLane
    const candidates = [0, 1, 2].filter(l => Math.abs(l - state.lastSafeLane) <= 1);
    let safeLane = candidates[Math.floor(rng() * candidates.length)];

    // Anti-AFK: if player stays still for 2+ spawns, ensure playerLane is NOT the safe lane
    if (!forAttract && state.idleSpawns >= 2) {
      const alt = candidates.filter(l => l !== state.playerLane);
      if (alt.length) safeLane = alt[Math.floor(rng() * alt.length)];
    }

    const row = [null, null, null];
    const otherLanes = [0, 1, 2].filter(l => l !== safeLane);
    const twoCarChance = cfg.twoCarChance[i];
    const turboChance = cfg.turboChance[i];

    if (rng() < twoCarChance) {
      for (const l of otherLanes) {
        row[l] = { turbo: rng() < turboChance };
      }
    } else {
      // Single rival car; if AFK, aim at playerLane when possible
      let target = otherLanes[Math.floor(rng() * otherLanes.length)];
      if (!forAttract && state.idleSpawns >= 2 && otherLanes.includes(state.playerLane)) {
        target = state.playerLane;
      }
      row[target] = { turbo: rng() < turboChance };
    }

    state.lastSafeLane = safeLane;
    if (!forAttract) state.idleSpawns++;
    return row;
  }

  function stepAttract() {
    state.roadPhase ^= 1;
    for (let r = ROWS - 1; r > 0; r--) state.grid[r] = state.grid[r - 1];
    state.grid[0] = spawnRow(true);
    // Simple demo autopilot dodges row 3/4
    const danger = state.grid[ROWS - 1][state.playerLane] || state.grid[ROWS - 2][state.playerLane];
    if (danger) {
      const safe = [0, 1, 2].find(l => !state.grid[ROWS - 1][l] && !state.grid[ROWS - 2][l]);
      if (safe !== undefined) state.playerLane = safe;
    }
  }

  function stepPlay() {
    const events = [{ type: 'tick', level: state.level }];
    state.roadPhase ^= 1;

    // Score cars leaving row 4 safely
    const leaving = state.grid[ROWS - 1];
    let passed = 0;
    for (let l = 0; l < LANES; l++) {
      if (leaving[l] && l !== state.playerLane) passed++;
    }

    // Advance rows downward
    for (let r = ROWS - 1; r > 0; r--) {
      state.grid[r] = state.grid[r - 1];
    }
    state.grid[0] = spawnRow(false);

    // Check collision at row 4
    if (state.grid[ROWS - 1][state.playerLane]) {
      events.push(...triggerCrash());
      return events;
    }

    // Near miss: the rival we dodged on the previous move arrived at row 4
    // in the adjacent lane while the player is still one lane away.
    const dodgeLane = state.pendingNearMiss;
    state.pendingNearMiss = -1;
    let nearMiss = false;
    if (dodgeLane >= 0 && Math.abs(state.playerLane - dodgeLane) === 1 && state.grid[ROWS - 1][dodgeLane]) {
      nearMiss = true;
      state.nearMissStreak++;
      state.nearMissBonus = NEAR_MISS.bonus;
      state.nearMissT = 0.9;
      events.push({ type: 'nearMiss', bonus: NEAR_MISS.bonus, streak: state.nearMissStreak, lit: state.nearMissStreak >= NEAR_MISS.streak });
    }

    if (passed > 0) state.passed += passed;
    const gained = passed + (nearMiss ? NEAR_MISS.bonus : 0);
    if (gained > 0) {
      state.score += gained;
      if (state.score > state.best) {
        state.best = state.score;
        state.newBest = true;
      }
      const nextLv = levelFor(state.passed, state.difficulty);
      if (nextLv > state.level) {
        state.level = nextLv;
        state.banner = `LV${nextLv}`;
        state.bannerT = 1.8;
        events.push({ type: 'levelup', level: nextLv });
      }
    }
    state.stepLane = state.playerLane;
    state.stepThreat = !!state.grid[ROWS - 2][state.playerLane];
    return events;
  }

  function update(dt) {
    if (state.paused) return [];
    state.clock += dt;
    state.blinkPhase = Math.floor(state.clock * 5) % 2;
    if (state.bannerT > 0) state.bannerT = Math.max(0, state.bannerT - dt);
    if (state.nearMissT > 0) state.nearMissT = Math.max(0, state.nearMissT - dt);

    if (state.phase === 'attract') {
      state.tickAcc += dt * 1000;
      const demoMs = tickMsFor(0, state.difficulty);
      if (state.tickAcc >= demoMs) {
        state.tickAcc -= demoMs;
        stepAttract();
      }
      return [];
    }

    if (state.phase === 'crash') {
      state.crashT -= dt;
      if (state.crashT <= 0) {
        if (state.lives <= 0) {
          state.phase = 'over';
          return [{ type: 'gameover', score: state.score, best: state.best }];
        }
        // Clear lower danger rows so player never insta-dies on respawn
        state.grid[ROWS - 1] = [null, null, null];
        state.grid[ROWS - 2] = [null, null, null];
        state.phase = 'play';
        state.tickAcc = 0;
        state.stepLane = state.playerLane;
        state.stepThreat = false;
        return [{ type: 'resume' }];
      }
      return [];
    }

    if (state.phase !== 'play') return [];
    state.cueT += dt;

    const stepMs = tickMsFor(state.passed, state.difficulty);
    state.tickAcc += dt * 1000;
    const events = [];
    if (state.tickAcc >= stepMs) {
      state.tickAcc -= stepMs;
      events.push(...stepPlay());
    }
    state.stepLane = state.playerLane;
    state.stepThreat = !!state.grid[ROWS - 2][state.playerLane];
    return events;
  }

  return { state, start, move, update, setDifficulty, cycleDifficulty, togglePause };
}
