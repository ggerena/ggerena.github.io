import { ROOM, PATH, TUNING } from './config.mjs';

const TARGETS = PATH.slice(1);
const LAST = TARGETS.length - 1;
const DEATH_SECONDS = 0.9;
const RETRY_INTRO = 0.7;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const clamp01 = (v) => clamp(v, 0, 1);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const round1 = (v) => Math.round(v * 10) / 10;

function segDist2(px, pz, a, b) {
  const abx = b.x - a.x;
  const abz = b.z - a.z;
  const len2 = abx * abx + abz * abz;
  const raw = len2 > 0 ? ((px - a.x) * abx + (pz - a.z) * abz) / len2 : 0;
  const t = clamp01(raw);
  const dx = px - (a.x + abx * t);
  const dz = pz - (a.z + abz * t);
  return dx * dx + dz * dz;
}

function distToPath(x, z) {
  let best = Infinity;
  for (let i = 1; i < PATH.length; i += 1) {
    const d2 = segDist2(x, z, PATH[i - 1], PATH[i]);
    if (d2 < best) best = d2;
  }
  return Math.sqrt(best);
}

export function createGame({ soul, hands, guide, audio, track, onState, onFallen, onResetFallen }) {
  let state = 'title';
  let attempt = 0;
  let energy = TUNING.energyMax;
  let waypoint = 1;
  let pulseTimer = 0;
  let playTime = 0;
  let grabbed = false;
  let offPath = false;
  let introSeconds = TUNING.introSeconds;
  let introTime = 0;
  let phaseTime = 0;
  let fallenCount = 0;
  const motion = { x0: 0, z0: 0, y0: 0 };

  function setState(next, data = {}) {
    state = next;
    phaseTime = 0;
    onState?.(next, data);
  }

  function snapshot() {
    return {
      state,
      attempt,
      energy: Math.max(0, energy),
      energyNorm: Math.max(0, energy) / TUNING.energyMax,
      grabbed,
      offPath,
      playTime: round1(playTime),
      fallen: fallenCount,
    };
  }

  function begin(resetRun) {
    if (resetRun) {
      attempt = 0;
      fallenCount = 0;
      onResetFallen?.();
    }
    attempt += 1;
    energy = TUNING.energyMax;
    waypoint = 0;
    pulseTimer = TUNING.pulseInterval;
    playTime = 0;
    grabbed = false;
    offPath = false;
    introTime = 0;
    introSeconds = attempt === 1 ? TUNING.introSeconds : RETRY_INTRO;
    soul.place(ROOM.spawn.x, ROOM.spawn.z);
    soul.setVisible(true);
    hands.reset();
    guide.reset();
    guide.setTarget(TARGETS[0]);
    guide.setVisible(true);
    audio.setGrab(false);
    setState('intro');
    track?.('game_start', { room: 1, attempt });
  }

  function win() {
    grabbed = false;
    audio.setGrab(false);
    guide.setVisible(false);
    motion.x0 = soul.position.x;
    motion.z0 = soul.position.z;
    motion.y0 = soul.position.y;
    setState('ascending');
    audio.victory();
    track?.('game_over', {
      room: 1,
      result: 'win',
      attempts: attempt,
      time_s: round1(playTime),
      fallen: fallenCount,
    });
  }

  function die() {
    grabbed = false;
    audio.setGrab(false);
    guide.setVisible(false);
    motion.x0 = soul.position.x;
    motion.z0 = soul.position.z;
    fallenCount += 1;
    onFallen?.(soul.position.x, soul.position.z);
    setState('dying');
    audio.death();
    track?.('game_over', {
      room: 1,
      result: 'dead',
      attempts: attempt,
      time_s: round1(playTime),
      fallen: fallenCount,
    });
  }

  function advance() {
    if (waypoint === LAST) {
      win();
      return;
    }
    waypoint += 1;
    guide.setTarget(TARGETS[waypoint]);
    pulseTimer = TUNING.pulseInterval * 0.4;
  }

  function updateTitle(dt, t) {
    soul.setVisible(true);
    soul.update(dt, t, { y: ROOM.hoverY, energy: 0.8, grabbed: false, scale: 1 });
    hands.update(dt, t, null, false);
  }

  function updateIntro(dt, t) {
    introTime += dt;
    const k = clamp01(introTime / introSeconds);
    const e = ease(k);
    soul.setVisible(true);
    soul.update(dt, t, {
      y: lerp(0.45, ROOM.hoverY, e),
      energy: 0.35 + 0.65 * e,
      grabbed: false,
      scale: 0.55 + 0.45 * e,
    });
    hands.update(dt, t, null, false);
    guide.update(dt, t, soul.position, false);
    if (k >= 1) {
      setState('playing');
      pulseTimer = TUNING.pulseInterval - 0.5;
    }
  }

  function updatePlaying(dt, t, input) {
    playTime += dt;
    const speed = grabbed ? TUNING.grabbedSpeed : TUNING.moveSpeed;
    if (input && (input.x || input.y)) {
      const { x, z } = soul.position;
      soul.position.x = clamp(x + input.x * speed * dt, -TUNING.bounds.x, TUNING.bounds.x);
      soul.position.z = clamp(z + input.y * speed * dt, TUNING.bounds.zMin, TUNING.bounds.zMax);
    }
    offPath = distToPath(soul.position.x, soul.position.z) > TUNING.offPathLimit;
    grabbed = hands.update(dt, t, soul.position, offPath);
    audio.setGrab(grabbed);

    const norm = clamp01(energy / TUNING.energyMax);
    soul.update(dt, t, { y: ROOM.hoverY, energy: norm, grabbed, scale: 0.9 + 0.1 * norm });

    if (grabbed) energy -= TUNING.drainPerSec * dt;
    else energy = Math.min(TUNING.energyMax, energy + TUNING.regenPerSec * dt);
    if (energy <= 0) {
      energy = 0;
      die();
      return;
    }

    pulseTimer += dt;
    const launch = pulseTimer >= TUNING.pulseInterval;
    if (launch) {
      pulseTimer = 0;
      audio.pulse(waypoint);
    }
    guide.update(dt, t, soul.position, launch);

    const portalDist = Math.hypot(
      soul.position.x - ROOM.portal.x,
      soul.position.z - ROOM.portal.z
    );
    if (portalDist < TUNING.waypointRadius) {
      win();
      return;
    }

    const target = TARGETS[waypoint];
    const dist = Math.hypot(soul.position.x - target.x, soul.position.z - target.z);
    if (dist < TUNING.waypointRadius || (waypoint < LAST && soul.position.z < target.z - 2)) {
      advance();
    }
  }

  function updateDying(dt, t) {
    const k = clamp01(phaseTime / DEATH_SECONDS);
    const e = ease(k);
    soul.update(dt, t, {
      y: lerp(ROOM.hoverY, 0.1, e),
      energy: 1 - e,
      grabbed: false,
      scale: 1 - 0.7 * e,
    });
    hands.update(dt, t, null, false);
    guide.update(dt, t, soul.position, false);
    if (k >= 1) {
      soul.setVisible(false);
      setState('dead');
    }
  }

  function updateDead(dt, t) {
    hands.update(dt, t, null, false);
    guide.update(dt, t, soul.position, false);
  }

  function updateAscending(dt, t) {
    const k = clamp01(phaseTime / TUNING.ascendSeconds);
    const e = ease(k);
    soul.position.x = lerp(motion.x0, ROOM.portal.x, e);
    soul.position.z = lerp(motion.z0, ROOM.portal.z + 0.75, e);
    soul.update(dt, t, {
      y: lerp(motion.y0, ROOM.portal.y + 0.1, e),
      energy: 1,
      grabbed: false,
      scale: 0.9 + 0.45 * e,
    });
    hands.update(dt, t, null, false);
    guide.update(dt, t, soul.position, false);
    if (k >= 1) {
      setState('won', { time: round1(playTime), attempts: attempt, fallen: fallenCount });
    }
  }

  function updateWon(dt, t) {
    soul.update(dt, t, { y: ROOM.portal.y + 0.1, energy: 1, grabbed: false, scale: 1.35 });
    hands.update(dt, t, null, false);
  }

  function update(dt, t, input) {
    phaseTime += dt;
    if (state === 'title') updateTitle(dt, t);
    else if (state === 'intro') updateIntro(dt, t);
    else if (state === 'playing') updatePlaying(dt, t, input);
    else if (state === 'dying') updateDying(dt, t);
    else if (state === 'dead') updateDead(dt, t);
    else if (state === 'ascending') updateAscending(dt, t);
    else if (state === 'won') updateWon(dt, t);
    return snapshot();
  }

  soul.place(ROOM.spawn.x, ROOM.spawn.z);
  guide.setVisible(false);
  guide.setTarget(PATH[1]);

  return {
    update,
    startRun: () => begin(true),
    retry: () => begin(false),
    snapshot,
    get state() { return state; },
  };
}
