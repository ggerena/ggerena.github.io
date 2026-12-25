import { HITSTOP_MS } from './game.mjs';

const SHAKE_MS = 160;
const MAX_PARTICLES = 160;
const COLORS = ['#C8102E', '#D4A017', '#FFFFFF', '#F4A9B0'];

const rand = (min, max) => min + Math.random() * (max - min);

export function createFx() {
  return { particles: [], hitAt: -9999, amp: 0 };
}

function add(fx, particle) {
  if (fx.particles.length < MAX_PARTICLES) fx.particles.push({ age: 0, spin: rand(-6, 6), ...particle });
}

const paper = () => ({
  kind: 'paper',
  life: 2200,
  size: rand(6, 11),
  color: COLORS[Math.floor(rand(0, COLORS.length))],
});

const MAKERS = {
  paper: () => ({ ...paper(), y: 20, vx: rand(-260, 260), vy: rand(-420, -160), life: rand(700, 1100), gravity: 620 }),
  star: () => ({ kind: 'star', y: -10, vx: rand(-300, 300), vy: rand(-300, 160), life: rand(400, 620), size: rand(7, 13), gravity: 120, color: '#F2C230' }),
  spark: () => ({ kind: 'star', life: rand(320, 460), size: rand(8, 13), vx: rand(-240, 240), vy: rand(-260, 60), gravity: 260, color: '#FFD84A' }),
  gold: () => ({ kind: 'paper', x: rand(-240, 240), y: rand(-460, -180), vx: rand(-20, 20), vy: rand(160, 320), life: rand(1500, 2200), size: rand(8, 14), gravity: 90, color: '#FFD84A' }),
  wool: () => ({ kind: 'dot', x: -100, y: 110, vx: rand(-90, 150), vy: rand(-230, -60), life: rand(500, 900), size: rand(6, 12), gravity: 240, color: '#FFFDF6' }),
};

function burst(fx, name, count, place = {}) {
  for (let i = 0; i < count; i += 1) add(fx, { x: rand(-30, 30), ...MAKERS[name](), ...place });
}

export const sparkle = (fx, place) => burst(fx, 'spark', 6, place);

export const goldRain = (fx) => burst(fx, 'gold', 70);

export function celebrate(fx, now) {
  fx.hitAt = now;
  fx.amp = 4;
  burst(fx, 'paper', 40);
  burst(fx, 'star', 12);
}

export function hurt(fx, now) {
  fx.hitAt = now;
  fx.amp = 8;
  burst(fx, 'wool', 12);
}

export function drizzle(fx) {
  add(fx, { ...paper(), x: rand(-230, 230), y: -300, vx: rand(-20, 20), vy: rand(90, 160), gravity: 20 });
}

function move(particle, dt) {
  const s = dt / 1000;
  particle.age += dt;
  particle.vy += particle.gravity * s;
  particle.x += particle.vx * s;
  particle.y += particle.vy * s;
}

export function stepFx(fx, dt, now) {
  if (now - fx.hitAt < HITSTOP_MS) return;
  fx.particles.forEach((particle) => move(particle, dt));
  fx.particles = fx.particles.filter((particle) => particle.age < particle.life);
}

export function shakeAt(fx, now) {
  const age = now - fx.hitAt;
  if (age >= SHAKE_MS) return [0, 0];
  const fade = fx.amp * (1 - age / SHAKE_MS);
  return [Math.sin(age * 0.9) * fade, Math.cos(age * 0.7) * fade];
}
