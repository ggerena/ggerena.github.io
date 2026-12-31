import { LIVES } from './game.mjs';
import { GOLD, shape, ball, at, starPath, sheep, kagami } from './art.mjs';
import { drawCover } from './cover.mjs';
import { drawMicro } from './microart.mjs';
import { demoOf } from './demo.mjs';
import { OVERLAYS, drawHud, drawOrder, drawTime } from './hud.mjs';
import { backdrop } from './scenery.mjs';
import { shakeAt } from './fx.mjs';

export const LAYOUTS = {
  wide: {
    w: 910,
    h: 570,
    floor: 470,
    sun: [455, 250],
    sunR: 170,
    kadomatsu: [[75, 530, 1.15], [835, 530, 1.15]],
    scene: { x: 455, y: 302, s: 1.12 },
    finale: { x: 250, y: 400, s: 1.1 },
    menuSheep: { x: 122, y: 380, s: 1.2 },
    menuPile: { x: 278, y: 396, s: 1 },
    orderY: 84,
    intro: { y: -176, band: 66, order: [-185, 0, 44], hint: [185, 0] },
    time: [165, 518, 580],
  },
  tall: {
    w: 390,
    h: 690,
    floor: 540,
    sun: [195, 330],
    sunR: 135,
    kadomatsu: [[36, 612, 0.72], [354, 612, 0.72]],
    scene: { x: 195, y: 362, s: 1 },
    finale: { x: 195, y: 605, s: 0.62 },
    menuSheep: { x: 88, y: 240, s: 0.62 },
    menuPile: { x: 195, y: 243, s: 0.55 },
    orderY: 116,
    intro: { y: -204, band: 116, order: [0, -20, 54], hint: [0, 33] },
    time: [124, 632, 250],
  },
};

export const pickLayout = (width, height) => (width > height ? LAYOUTS.wide : LAYOUTS.tall);

export const toScene = ({ scene }, { x, y }) => ({ x: (x - scene.x) / scene.s, y: (y - scene.y) / scene.s });

const PARTICLES = {
  dot(c, p) {
    ball(c, [0, 0, p.size * (1 - p.age / p.life / 2)], p.color, 2);
  },
  star(c, p) {
    shape(c, p.color, () => starPath(c, p.size), 2);
  },
  paper(c, p) {
    shape(c, p.color, () => c.rect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66), 1);
  },
};

function drawParticles(c, particles) {
  particles.forEach((p) => {
    c.globalAlpha = Math.min(1, (1 - p.age / p.life) * 2);
    at(c, { x: p.x, y: p.y, r: (p.spin * p.age) / 1000 }, () => PARTICLES[p.kind](c, p));
  });
  c.globalAlpha = 1;
}

function inScene(c, place, [dx, dy], paint) {
  at(c, { x: place.x + dx, y: place.y + dy, s: place.s }, paint);
}

function onStage(view) {
  const { game } = view;
  if (game.phase !== 'intro') return { ...view, micro: game.micro };
  const micro = demoOf(game.micro, game.t);
  return { ...view, micro, age: micro.age };
}

function drawPlay(c, view) {
  const { layout, game, fx, now, still } = view;
  const shown = onStage(view);
  inScene(c, layout.scene, still ? [0, 0] : shakeAt(fx, now), () => {
    if (game.phase !== 'speed') drawMicro(c, shown.micro, shown);
    OVERLAYS[game.phase](c, shown);
    drawParticles(c, fx.particles);
  });
  drawHud(c, view);
  if (game.phase === 'speed') return;
  if (game.phase === 'act') drawOrder(c, view);
  drawTime(c, view);
}

function drawFinale(c, view) {
  const { layout, now, fx } = view;
  const bob = Math.abs(Math.sin(now / 260)) * -8;
  inScene(c, layout.finale, [0, 0], () => {
    sheep(c, { x: -142, y: 20, mood: 'joy', bob, lost: LIVES });
    sheep(c, { x: 142, y: 20, mood: 'joy', ribbon: GOLD, bob: -8 - bob });
    kagami(c);
    drawParticles(c, fx.particles);
  });
}

const SCREENS = {
  menu(c, view) {
    const { layout, now } = view;
    sheep(c, { ...layout.menuSheep, mood: 'joy', bob: Math.sin(now / 300) * 5 });
    drawCover(c, view);
  },
  play: drawPlay,
  paused: drawPlay,
  closing: drawFinale,
  result: drawFinale,
};

function cachedBackdrop(view) {
  const { layout, ratio, cache } = view;
  const key = `${layout.w}@${ratio}`;
  if (cache.key === key) return cache.canvas;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(layout.w * ratio);
  canvas.height = Math.round(layout.h * ratio);
  const c = canvas.getContext('2d');
  c.scale(ratio, ratio);
  c.lineJoin = 'round';
  backdrop(c, layout);
  cache.key = key;
  cache.canvas = canvas;
  return canvas;
}

export function render(c, view) {
  const { layout, ratio } = view;
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.drawImage(cachedBackdrop(view), 0, 0, layout.w, layout.h);
  SCREENS[view.mode](c, view);
}
