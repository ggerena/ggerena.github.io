import { TRACKS } from './rules.mjs';

const ATTRACT_TYPES = ['peak', 'tunnel', 'diamond'];

export function newScene(track) {
  return {
    now: 0, beat: 0, beatLen: 60 / track.bpm, catClock: 0, stop: 0, action: null, scribbleUntil: -99,
    band: 0, joinedAt: [], obstacles: [], label: null, showNext: false,
  };
}

export function makeAttract() {
  const scene = newScene(TRACKS[0]);
  scene.band = 2;
  return { scene, count: 0, zero: performance.now() / 1000 };
}

export function stepAttract(attract, dt) {
  const { scene } = attract;
  scene.now = performance.now() / 1000 - attract.zero;
  scene.beat = scene.now / scene.beatLen;
  scene.catClock += dt;
  while (scene.obstacles.length < 5) {
    const i = attract.count++;
    scene.obstacles.push({ t: (i + 1) * scene.beatLen * 2, type: ATTRACT_TYPES[i % 3], state: '', bar: 0 });
  }
  for (const o of scene.obstacles) {
    if (o.state || scene.now < o.t) continue;
    o.state = 'hit';
    o.hitAt = scene.now;
    scene.action = { type: o.type, at: scene.catClock };
  }
  scene.obstacles = scene.obstacles.filter((o) => scene.now - o.t < 3);
}
