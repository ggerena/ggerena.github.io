import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, send, steer, tick } from '../src/game.mjs';
import { BOSS_ID, MICRO_IDS, bellPower, bellZone, createMicro, mochiAt, sendMicro, stepMicro } from '../src/microgames.mjs';
import { kiteInside } from '../src/microgames-extra.mjs';
import { EYE, SLOTS } from '../src/microgames-final.mjs';
import { demoOf } from '../src/demo.mjs';
import { sobaPath } from '../src/gesture.mjs';
import { hasLearned } from '../src/learned.mjs';

const ALL_IDS = [...MICRO_IDS, BOSS_ID];
const LEVELS = [1, 2, 3];
const half = () => 0.5;
const play = (id) => createGame(half, { only: id });

function drag(g, from, ...path) {
  send(g, 'press', from);
  path.forEach((point) => send(g, 'move', point));
}

const hitFirst = (g) => {
  tick(g, 1450 + g.micro.impacts[0]);
  send(g, 'press');
};

const RIGHT = {
  snow(g) {
    steer(g, 1);
    tick(g, 300);
  },
  mikan: (g) => drag(g, g.micro.home, { x: 0, y: 0 }),
  kite(g) {
    send(g, 'press');
    tick(g, 1100);
  },
  otoshidama: (g) => send(g, 'press', g.micro.envelopes[0]),
  soba: (g) => drag(g, { x: 0, y: 100 }, { x: 0, y: 50 }),
  hanetsuki: hitFirst,
  boss: hitFirst,
  fukuwarai: (g) => drag(g, g.micro.pieces[0], SLOTS.nose),
  koma: (g) => drag(g, { x: 90, y: 0 }, { x: 0, y: 90 }),
  daruma: (g) => drag(g, { x: EYE.x - 40, y: EYE.y }, { x: EYE.x + 40, y: EYE.y }),
};

test('un toque accidental no oculta la guía', () => {
  ALL_IDS.forEach((id) => {
    const g = play(id);
    send(g, 'press', { x: 0, y: -170 });
    send(g, 'release');
    assert.equal(g.learned, false, id);
  });
});

test('el gesto correcto oculta la guía', () => {
  Object.entries(RIGHT).forEach(([id, gesture]) => {
    const g = play(id);
    gesture(g);
    assert.equal(g.learned, true, id);
  });
  assert.equal(hasLearned(createMicro('sheep', 1, half)), false);
});

test('la demostración muestra el gesto en 0,5 s sin alterar la ronda', () => {
  ALL_IDS.forEach((id) => LEVELS.forEach((level) => {
    const s = createMicro(id, level, half);
    const before = JSON.stringify(s);
    for (let t = 0; t <= 1450; t += 10) demoOf(s, t);
    assert.equal(JSON.stringify(s), before);
  }));
  LEVELS.forEach((level) => {
    const demo = (id) => demoOf(createMicro(id, level, half), 500);
    assert.equal(mochiAt(demo('mochi')).kind, 'open');
    assert.equal(demo('mochi').outcome, 'win');
    assert.ok(kiteInside(demo('kite')));
    assert.ok(demo('bell').holding);
    assert.deepEqual([demo('boss').hits, demo('hanetsuki').hits], [1, 1]);
  });
});

test('mikan: un toque suelto lejos del centro no oculta la guía; arrastrar sí', () => {
  const g = play('mikan');
  const { x, y } = g.micro.home;
  send(g, 'press', { x: x - 32, y });
  assert.equal(g.learned, false);
  send(g, 'move', { x: x - 40, y });
  send(g, 'release');
  assert.equal(g.learned, false);
  drag(g, { x: x - 32, y }, { x: x - 64, y });
  assert.equal(g.learned, true);
});

test('bell: imitar la demostración gana en los 3 niveles, incluso con 60 ms de error', () => {
  LEVELS.forEach((level) => [0, 0.5, 0.999].forEach((luck) => {
    const s = createMicro('bell', level, () => luck);
    const frames = Array.from({ length: 1450 }, (_, t) => demoOf(s, t));
    const pressed = frames.findIndex((one) => one.holding);
    const released = frames.findIndex((one, t) => t > pressed && !one.holding);
    const { from, to } = bellZone(frames[released]);
    assert.ok(pressed <= 200 && released < 1200);
    assert.ok(bellPower(frames[released]) > from && bellPower(frames[released]) < to);
    [-60, 0, 60].forEach((slip) => {
      const real = createMicro('bell', level, () => luck);
      sendMicro(real, 'press');
      for (let ms = pressed; ms < released + slip; ms += 1) stepMicro(real, 1);
      sendMicro(real, 'release');
      assert.equal(real.outcome, 'win', `${level} ${luck} ${slip}`);
    });
  }));
});

test('soba: el recorrido mostrado completa la ronda en los 3 niveles', () => {
  LEVELS.forEach((level) => {
    const s = createMicro('soba', level, half);
    const { from, to } = sobaPath(s);
    sendMicro(s, 'press', from);
    sendMicro(s, 'move', { x: to.x, y: to.y + 5 });
    assert.equal(s.outcome, null);
    sendMicro(s, 'move', to);
    assert.equal(s.outcome, 'win');
  });
});
