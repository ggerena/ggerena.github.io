import { resetResidue, rubSmudge, settleCrumb } from './residue.mjs';
import { BRIDGE_W, PALETTE, ROCK_W, ROWS, createRng, fromSub } from './rules.mjs';
import { CORRECTION, WORLDS, worldOfLevel } from './themes.mjs';

const MAX_PARTICLES = 160;
const KIND_LIMITS = {
  crumb: 90,
  graphite: 40,
  shaving: 36,
  ink: 24,
};

export function createEffects(seed = 7, levelId = 1) {
  resetResidue();
  return {
    theme: worldOfLevel(levelId) || WORLDS[0],
    fresh: {},
    parallax: 0,
    particles: [],
    rng: createRng(seed),
    reducedMotion: false,
    shakeTime: 0,
    shakeAmp: 0,
    pageTurn: 0,
    pageTurnDir: 0,
    mustacheProgress: 0,
    lockShake: 0,
    floatingMarks: [],
  };
}

function floorBelow(y) {
  const row = ROWS.find((r) => r.y >= y);
  return row ? row.y - 0.5 : 584;
}

function overPit(world, x, floorY) {
  const inside = (list, width) => list.some((b) => Math.abs(b.x - x) < width / 2 && Math.abs(ROWS[b.row].y - floorY) < 2);
  return inside(world.bodies, ROCK_W) || inside(world.bridges, BRIDGE_W);
}

function pushParticle(fx, p) {
  if (fx.reducedMotion && p.kind === 'crumb') {
    settleCrumb({ ...p, y: floorBelow(p.y) });
    return;
  }
  if (fx.reducedMotion && p.kind !== 'shaving') return;
  let countKind = 0;
  let oldestKindIdx = -1;
  for (let i = 0; i < fx.particles.length; i += 1) {
    if (fx.particles[i].kind === p.kind) {
      countKind += 1;
      if (oldestKindIdx === -1) oldestKindIdx = i;
    }
  }
  if (countKind >= KIND_LIMITS[p.kind] && oldestKindIdx >= 0) {
    fx.particles.splice(oldestKindIdx, 1);
  }
  if (fx.particles.length >= MAX_PARTICLES) {
    fx.particles.shift();
  }
  fx.particles.push(p);
}

export function spawnCrumbs(fx, x, y, count = 3) {
  for (let i = 0; i < count; i += 1) {
    const isPink = fx.rng() < 0.65;
    pushParticle(fx, {
      kind: 'crumb',
      x: x + (fx.rng() - 0.5) * 8,
      y: y + (fx.rng() - 0.5) * 8,
      vx: (fx.rng() - 0.5) * 58,
      vy: -20 - fx.rng() * 34,
      life: 0,
      maxLife: 2.4,
      floorY: floorBelow(y + 4),
      size: 2.2 + fx.rng() * 2.2,
      color: isPink ? PALETTE.eraserPink : '#C95C60',
      rot: fx.rng() * Math.PI * 2,
      vrot: (fx.rng() - 0.5) * 6,
    });
  }
}

function rubOut(fx, ev) {
  rubSmudge(fx.rng, ev.x, ev.y, fx.theme.smudge);
  spawnCrumbs(fx, ev.x, ev.y, 4);
  spawnGraphite(fx, ev.x, ev.y, 3);
}

export function spawnGraphite(fx, x, y, count = 5, tint = PALETTE.graphiteSoft) {
  for (let i = 0; i < count; i += 1) {
    pushParticle(fx, {
      kind: 'graphite',
      x: x + (fx.rng() - 0.5) * 14,
      y: y + (fx.rng() - 0.5) * 8,
      vx: (fx.rng() - 0.5) * 70,
      vy: -15 - fx.rng() * 45,
      life: 0,
      maxLife: 0.3 + fx.rng() * 0.3,
      size: 1.8 + fx.rng() * 1.8,
      color: fx.rng() < 0.6 ? PALETTE.graphite : tint,
      rot: 0,
      vrot: 0,
    });
  }
}

export function spawnShavings(fx, x, y, count = 8) {
  for (let i = 0; i < count; i += 1) {
    const angle = fx.rng() * Math.PI * 2;
    const speed = 28 + fx.rng() * 68;
    pushParticle(fx, {
      kind: 'shaving',
      x,
      y: y - 10,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 30,
      life: 0,
      maxLife: 0.6 + fx.rng() * 0.6,
      size: 4 + fx.rng() * 3,
      color: i % 2 === 0 ? PALETTE.wood : PALETTE.pencil,
      rot: fx.rng() * Math.PI * 2,
      vrot: (fx.rng() - 0.5) * 10,
    });
  }
}

export function spawnInkSplash(fx, x, y, count = 8) {
  for (let i = 0; i < count; i += 1) {
    const angle = fx.rng() * Math.PI * 2;
    const speed = 24 + fx.rng() * 54;
    pushParticle(fx, {
      kind: 'ink',
      x,
      y: y - 10,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 20,
      life: 0,
      maxLife: 0.4 + fx.rng() * 0.4,
      size: 2.5 + fx.rng() * 2.5,
      color: PALETTE.ink,
      rot: 0,
      vrot: 0,
    });
  }
}

export function handleWorldEvents(fx, events) {
  for (let i = 0; i < events.length; i += 1) {
    const ev = events[i];
    if (ev.type === 'erased') {
      rubOut(fx, ev);
    } else if (ev.type === 'rockLanded') {
      spawnGraphite(fx, ev.x, ev.y, 12);
      if (!fx.reducedMotion) {
        fx.shakeTime = 0.18;
        fx.shakeAmp = 3.2;
      }
    } else if (ev.type === 'metalHit') {
      fx.lockShake = 0.25;
      spawnGraphite(fx, ev.x, ev.y, 4);
    } else if (ev.type === 'pencilCaught') {
      spawnShavings(fx, ev.x, ev.y, 16);
    } else if (ev.type === 'pencilDrew') {
      fx.fresh[ev.id.replace(/R$/, '')] = 1.4;
      spawnGraphite(fx, ev.x, ev.y, 10, CORRECTION);
    } else if (ev.type === 'pencilDodge') {
      spawnGraphite(fx, ev.x, ev.y + 10, 6);
    } else if (ev.type === 'pencilKO' || ev.type === 'lockOpened') {
      spawnShavings(fx, ev.x, ev.y, 20);
      if (!fx.reducedMotion) {
        fx.shakeTime = 0.18;
        fx.shakeAmp = 2.4;
      }
    } else if (ev.type === 'loss') {
      fx.mustacheProgress = 0.01;
      if (ev.reason === 'spike' || ev.reason === 'rock') {
        spawnInkSplash(fx, ev.x, ev.y, 14);
      }
    } else if (ev.type === 'win') {
      fx.pageTurnDir = 1;
      fx.pageTurn = 0;
    }
  }
}

function updateScene(fx, dt, world) {
  for (const id of Object.keys(fx.fresh)) {
    fx.fresh[id] -= dt;
    if (fx.fresh[id] <= 0) delete fx.fresh[id];
  }
  const goal = fx.reducedMotion ? 0 : (fromSub(world.ink.x) / 390 - 0.5) * 2;
  fx.parallax += (goal - fx.parallax) * Math.min(1, dt * 3);
}

function landed(p, world) {
  return p.kind === 'crumb' && p.vy > 0 && p.y >= p.floorY && !overPit(world, p.x, p.floorY);
}

export function updateEffects(fx, dt, world) {
  updateScene(fx, dt, world);
  if (fx.shakeTime > 0) fx.shakeTime = Math.max(0, fx.shakeTime - dt);
  if (fx.lockShake > 0) fx.lockShake = Math.max(0, fx.lockShake - dt);
  if (fx.mustacheProgress > 0 && fx.mustacheProgress < 1) {
    fx.mustacheProgress = Math.min(1, fx.mustacheProgress + dt * 3.2);
  }
  if (fx.pageTurnDir !== 0) {
    fx.pageTurn = Math.min(1, fx.pageTurn + dt / 0.4);
  }
  if (world && world.dog && world.dog.state === 'sharpen' && fx.rng() < 0.35) {
    spawnShavings(fx, world.pencil.x, world.pencil.y, 2);
  }
  for (let i = fx.particles.length - 1; i >= 0; i -= 1) {
    const p = fx.particles[i];
    p.life += dt;
    if (p.life >= p.maxLife) {
      fx.particles.splice(i, 1);
      continue;
    }
    p.vy += (p.kind === 'crumb' ? 260 : 160) * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vrot * dt;
    if (!landed(p, world)) continue;
    settleCrumb({ ...p, y: p.floorY - fx.rng() * 1.5 });
    fx.particles.splice(i, 1);
  }
}

export function drawEffects(ctx, fx) {
  for (let i = 0; i < fx.particles.length; i += 1) {
    const p = fx.particles[i];
    const alpha = Math.max(0, 1 - p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    if (p.kind === 'shaving') {
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'crumb') {
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.8);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
