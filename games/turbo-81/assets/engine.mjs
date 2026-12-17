export const LANES = 3;
export const ROWS = 5; // 0 (horizon) .. 4 (player row)

export function levelFor(score, mode = 'A') {
  const base = mode === 'B' ? 3 : 1;
  let lv = 1;
  if (score >= 70) lv = 5;
  else if (score >= 45) lv = 4;
  else if (score >= 25) lv = 3;
  else if (score >= 10) lv = 2;
  return Math.max(base, lv);
}

export function tickMsFor(score, mode = 'A') {
  const lv = levelFor(score, mode);
  if (lv === 1) return 520;
  if (lv === 2) return 415;
  if (lv === 3) return 340;
  if (lv === 4) return 280;
  return Math.max(195, 235 - Math.floor((score - 70) / 15) * 8);
}

export function createGame(rng = Math.random) {
  const state = {
    phase: 'attract', // 'attract' | 'play' | 'crash' | 'over'
    mode: 'A',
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
  };

  function clearGrid() {
    for (let r = 0; r < ROWS; r++) state.grid[r] = [null, null, null];
  }

  function start(mode = 'A') {
    state.phase = 'play';
    state.mode = mode === 'B' ? 'B' : 'A';
    state.score = 0;
    state.newBest = false;
    state.lives = 3;
    state.level = levelFor(0, state.mode);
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
    clearGrid();
    return [{ type: 'start', mode: state.mode, level: state.level }];
  }

  function move(dir) {
    if (state.phase === 'attract' || state.phase === 'over') {
      return start(state.mode);
    }
    if (state.phase !== 'play') return [];
    const next = Math.max(0, Math.min(LANES - 1, state.playerLane + dir));
    if (next === state.playerLane) return [{ type: 'bump' }];
    state.playerLane = next;
    state.movedOnce = true;
    state.idleSpawns = 0;
    const events = [{ type: 'move', dir, lane: next }];
    // Steering into a car already at row 4 causes a crash
    if (state.grid[ROWS - 1][state.playerLane]) {
      events.push(...triggerCrash());
    }
    return events;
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

  function spawnRow(forAttract = false) {
    const lv = forAttract ? 2 : state.level;
    const minGap = lv === 1 ? 2 : 1;
    if (state.gapSinceSpawn < minGap) {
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
    const twoCarChance = lv >= 5 ? 0.72 : lv === 4 ? 0.65 : lv === 3 ? 0.55 : 0;
    const turboChance = lv >= 4 ? (lv >= 5 ? 0.45 : 0.3) : 0;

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

    if (passed > 0) {
      state.score += passed;
      if (state.score > state.best) {
        state.best = state.score;
        state.newBest = true;
      }
      const nextLv = levelFor(state.score, state.mode);
      if (nextLv > state.level) {
        state.level = nextLv;
        state.banner = `LV${nextLv}`;
        state.bannerT = 1.8;
        events.push({ type: 'levelup', level: nextLv });
      }
    }
    return events;
  }

  function update(dt) {
    state.clock += dt;
    state.blinkPhase = Math.floor(state.clock * 5) % 2;
    if (state.bannerT > 0) state.bannerT = Math.max(0, state.bannerT - dt);

    if (state.phase === 'attract') {
      state.tickAcc += dt * 1000;
      if (state.tickAcc >= 480) {
        state.tickAcc -= 480;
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
        return [{ type: 'resume' }];
      }
      return [];
    }

    if (state.phase !== 'play') return [];

    const stepMs = tickMsFor(state.score, state.mode);
    state.tickAcc += dt * 1000;
    const events = [];
    if (state.tickAcc >= stepMs) {
      state.tickAcc -= stepMs;
      events.push(...stepPlay());
    }
    return events;
  }

  return { state, start, move, update };
}
