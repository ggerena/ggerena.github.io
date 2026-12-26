(() => {
'use strict';
const modules = {};
modules['micro-core'] = (() => {
const FIELD_W = 390;
const FIELD_H = 520;

const FURS = [
  { body: '#FFF8EE', shade: '#EFDFC8', ear: '#FFD3DA', stripe: '#E4CDB0' },
  { body: '#FFE7C7', shade: '#F5CFA4', ear: '#FFC2CC', stripe: '#E9B788' },
  { body: '#DCE9F5', shade: '#BFD3E6', ear: '#FFD3DA', stripe: '#A9C1D8' },
  { body: '#D9EFE3', shade: '#B7DDCB', ear: '#FFD3DA', stripe: '#9CCDB6' },
  { body: '#E9E3F5', shade: '#CFC5E6', ear: '#FFD3DA', stripe: '#B7AAD6' },
  { body: '#4E4A57', shade: '#3A3642', ear: '#FFC2CC', stripe: '#6A6575' },
];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const lerp = (a, b, k) => a + (b - a) * k;
const between = (rng, min, max) => min + rng() * (max - min);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const inside = (point, center, radius) => dist(point, center) <= radius;
const pick = (list, rng) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
const furFor = (rng) => pick(FURS, rng);

const mirrored = (rng, round = 1) => round > 21 && rng() < 0.5;

function shuffle(list, rng) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function finish(s, win, why) {
  s.outcome = win ? 'win' : 'lose';
  s.why = why;
}
return { FIELD_W, FIELD_H, FURS, clamp, lerp, between, dist, inside, pick, furFor, mirrored, shuffle, finish };
})();
modules['copy'] = (() => {
const UI = {
  title: 'Gatitos Doctores',
  play: 'Jugar',
  dedication: 'Para Pepi y Rodrigo, con cariño 🐾',
  credits: 'Para Pepi y Rodrigo, que saben que una pastilla puede volver.',
  speed: '¡Más rápido!',
  go: '¡Ya!',
  pause: 'Pausa',
  resume: 'Seguir',
  soundOn: 'Sonido: sí',
  soundOff: 'Sonido: no',
  feedback: 'Opina',
  home: 'Volver al inicio',
  endTitle: 'Fin del turno',
  attention: 'Atenciones',
  streak: 'Mejor racha',
  lastReason: 'Último motivo',
  retry: 'Otro turno',
  waitRing: 'Espera el aro',
  roundWord: 'Ronda',
  levelWord: 'Nivel',
  hintGo: '¡Listo!',
};

const ORDERS = {
  purrito: '¡Envuelve!',
  temperatura: '¡Mide la temperatura!',
  pastilla: '¡Da la pastilla!',
  auscultar: '¡Busca el latido!',
  sutura: '¡Une los puntos!',
  orejitas: '¡Limpia la orejita!',
  frecuencia: '¡Marca el pulso!',
};

const RESULTS = {
  purrito: {
    win: '¡Quedó hecho un purrito!',
    fail: { timeout: 'Faltó doblar la toalla' },
  },
  temperatura: {
    win: '¡Temperatura registrada!',
    fail: { dark: 'Faltó encenderlo', timeout: 'Faltó terminar la medición' },
  },
  pastilla: {
    win: '¡Se la tragó!',
    fail: { spat: '¡La escupió!', premio: 'Faltó el premio', cheek: 'Faltó tocar la mejilla', mouth: 'Faltó acertar a la boca' },
  },
  auscultar: {
    win: '¡Se escuchó clarito!',
    fail: { purr: 'El ronroneo tapó el latido', timeout: 'Faltó escuchar el pecho' },
  },
  sutura: {
    win: '¡Quedó cerradito!',
    fail: { one: 'Faltó un punto', open: 'Quedaron puntos abiertos' },
  },
  orejitas: {
    win: '¡Sin manchitas!',
    fail: { one: 'Quedó una manchita', many: 'Quedaron manchitas' },
  },
  frecuencia: {
    win: '¡Pulso registrado!',
    fail: { late: 'Faltaron marcas de pulso' },
  },
};

const HINTS = {
  purrito: { touch: 'Desliza la toalla {a}', mouse: 'Arrastra la toalla {a}', key: 'Flecha {a}' },
  temperatura: {
    power: { touch: 'Toca el botón de encendido', mouse: 'Clic en el botón de encendido', key: 'Enter para encender' },
    hold: { touch: 'Mantén apretado el botón', mouse: 'Mantén apretado el botón', key: 'Mantén Espacio' },
  },
  pastilla: {
    mouth: { touch: 'Toca cuando abra la boca', mouse: 'Clic cuando abra la boca', key: 'Espacio al abrir' },
    cheek: { touch: '¡Toca la mejilla {a}!', mouse: '¡Clic en la mejilla {a}!', key: 'Flecha {a}' },
    premio: { touch: '¡Toca el premio!', mouse: '¡Clic en el premio!', key: 'Enter para premio' },
  },
  auscultar: {
    tap: { touch: 'Toca la llave iluminada', mouse: 'Clic en la llave iluminada', key: 'Enter en la llave' },
    drag: { touch: 'Arrastra el estetoscopio al pecho', mouse: 'Arrastra el estetoscopio al pecho', key: 'Mantén {a} al pecho' },
  },
  sutura: { touch: 'Arrastra del punto A al B', mouse: 'Arrastra del punto A al B', key: 'Pulsa A y luego B' },
  orejitas: { touch: 'Frota en círculos sobre la oreja', mouse: 'Gira en círculos sobre la oreja', key: 'Alterna ← y →' },
  frecuencia: {
    one: { touch: 'Toca cuando brille el corazón', mouse: 'Clic cuando brille el corazón', key: 'Espacio al latir' },
    duo: { touch: 'Toca el botón iluminado al latir', mouse: 'Clic en el botón iluminado', key: 'Flecha ← o →' },
  },
};

function reasonFor(id, why) {
  const entry = RESULTS[id];
  if (why === 'win') return entry.win;
  return entry.fail[why] || entry.fail.timeout || Object.values(entry.fail)[0];
}

function fill(template, values) {
  return Object.entries(values).reduce((text, [name, value]) => text.replace(`{${name}}`, value), template);
}
return { UI, ORDERS, RESULTS, HINTS, reasonFor, fill };
})();
modules['micro-purrito'] = (() => {
const { dist, finish, furFor, mirrored } = modules['micro-core'];
const { HINTS, fill } = modules['copy'];

const PUR = {
  startR: 68,
  advance: 64,
  cross: 55,
  folds: {
    right: { from: { x: 104, y: 360 }, arrow: '→', dx: 1, dy: 0 },
    left: { from: { x: 286, y: 360 }, arrow: '←', dx: -1, dy: 0 },
    up: { from: { x: 195, y: 462 }, arrow: '↑', dx: 0, dy: -1 },
  },
  order: { 1: ['right'], 2: ['right', 'left'], 3: ['up', 'right', 'left'] },
};

const ARROW_KEY = { right: 'ArrowRight', left: 'ArrowLeft', up: 'ArrowUp' };

const MIRROR = { right: 'left', left: 'right', up: 'up' };

const current = (s) => s.list[s.done];
const currentFold = (s) => PUR.folds[current(s)];

function complete(s) {
  s.done += 1;
  if (s.done >= s.list.length) finish(s, true, 'win');
}

function onKey(s, action) {
  if (action.type !== 'keydown') return;
  const fold = current(s);
  if (fold && ARROW_KEY[fold] === action.key) complete(s);
}

function onDown(s, action) {
  if (s.drag || s.lock) return;
  const fold = currentFold(s);
  if (!fold || dist(action, fold.from) > PUR.startR) return;
  s.drag = { id: action.pointerId ?? 'key', ox: action.x, oy: action.y };
}

function onMove(s, action) {
  if (!s.drag || action.pointerId !== s.drag.id) return;
  const fold = currentFold(s);
  if (!fold) return;
  const dx = action.x - s.drag.ox;
  const dy = action.y - s.drag.oy;
  const forward = dx * fold.dx + dy * fold.dy;
  const cross = Math.abs(dx * fold.dy - dy * fold.dx);
  if (cross > PUR.cross) {
    s.drag = null;
    return;
  }
  if (forward >= PUR.advance) {
    complete(s);
    s.drag = null;
    s.lock = true;
  }
}

function onRelease(s) {
  s.drag = null;
  s.lock = false;
}

const purrito = {
  create(level, rng, round) {
    const order = PUR.order[level] || PUR.order[3];
    const list = mirrored(rng, round) ? order.map((name) => MIRROR[name]) : order;
    return { list, done: 0, drag: null, lock: false, fur: furFor(rng) };
  },
  step() {},
  send(s, action) {
    if (action.type === 'keydown') onKey(s, action);
    else if (action.type === 'down') onDown(s, action);
    else if (action.type === 'move') onMove(s, action);
    else if (action.type === 'up' || action.type === 'cancel') onRelease(s);
  },
  timeUp(s) {
    finish(s, false, 'timeout');
  },
  cancel(s) {
    s.drag = null;
    s.lock = false;
  },
  hint(s, device) {
    const fold = PUR.folds[s.list[Math.min(s.done, s.list.length - 1)]];
    return fill(HINTS.purrito[device] || HINTS.purrito.touch, { a: fold.arrow });
  },
};
return { PUR, purrito };
})();
modules['micro-temperatura'] = (() => {
const { dist, finish, furFor, mirrored } = modules['micro-core'];
const { HINTS } = modules['copy'];

const TEMP = {
  discR: 44,
  outerR: 60,
  graceMs: 150,
  power: { x: 300, y: 432, r: 46 },
  discs: [{ x: 150, y: 300 }, { x: 300, y: 300 }],
  holdMs: { 1: 1200, 2: 1200, 3: 700 },
};

const pidOf = (action) => action.pointerId ?? 'touch';

function activeDisc(s) {
  return s.discs[Math.min(s.reading, s.total - 1)];
}

function completeReading(s) {
  s.progress = 0;
  s.grace = 0;
  s.bipAt = s.t;
  s.reading += 1;
  if (s.reading >= s.total) {
    finish(s, true, 'win');
    return;
  }
  s.lock = s.held ? s.held.id : null;
  s.held = null;
}

function release(s, id) {
  if (s.held && s.held.id === id) {
    s.held = null;
    s.progress = 0;
    s.grace = 0;
  }
  if (s.lock === id) s.lock = null;
}

function onDown(s, action) {
  const id = pidOf(action);
  if (s.level >= 2 && !s.powered) {
    if (dist(action, TEMP.power) <= TEMP.power.r) s.powered = true;
    return;
  }
  if (!s.powered || s.lock !== null || s.held) return;
  if (dist(action, activeDisc(s)) <= TEMP.discR) s.held = { id, x: action.x, y: action.y };
}

function onKey(s, action) {
  const down = action.type === 'keydown';
  if (action.key === 'Enter') {
    if (down && s.level >= 2 && !s.powered) s.powered = true;
    return;
  }
  if (action.key !== 'Space') return;
  if (!down) {
    release(s, 'key');
    return;
  }
  if (!s.powered || s.lock !== null || s.held) return;
  const disc = activeDisc(s);
  s.held = { id: 'key', x: disc.x, y: disc.y };
}

function onMove(s, action) {
  if (s.held && s.held.id === pidOf(action) && s.held.id !== 'key') {
    s.held.x = action.x;
    s.held.y = action.y;
  }
}

function advance(s, dt) {
  if (!s.held) return;
  const gap = dist(s.held, activeDisc(s));
  if (gap > TEMP.outerR) {
    s.grace += dt;
    if (s.grace > TEMP.graceMs) {
      s.held = null;
      s.progress = 0;
      s.grace = 0;
    }
    return;
  }
  s.grace = 0;
  s.progress += dt;
  if (s.progress >= s.need) completeReading(s);
}

const temperatura = {
  create(level, rng, round) {
    return {
      level, discs: mirrored(rng, round) ? [...TEMP.discs].reverse() : TEMP.discs, need: TEMP.holdMs[level] || TEMP.holdMs[3], total: level >= 3 ? 2 : 1,
      powered: level < 2, reading: 0, progress: 0, grace: 0, held: null, lock: null,
      bipAt: -1, fur: furFor(rng),
    };
  },
  step: advance,
  send(s, action) {
    if (action.type === 'down') onDown(s, action);
    else if (action.type === 'move') onMove(s, action);
    else if (action.type === 'up' || action.type === 'cancel') release(s, pidOf(action));
    else if (action.type === 'keydown' || action.type === 'keyup') onKey(s, action);
  },
  timeUp(s) {
    finish(s, false, s.level >= 2 && !s.powered ? 'dark' : 'timeout');
  },
  cancel(s) {
    s.held = null;
    s.progress = 0;
    s.grace = 0;
    s.lock = null;
  },
  hint(s, device) {
    const table = HINTS.temperatura;
    const key = s.powered ? 'hold' : 'power';
    return (table[key][device] || table[key].touch);
  },
};
return { TEMP, activeDisc, temperatura };
})();
modules['micro-pastilla'] = (() => {
const { dist, finish, furFor } = modules['micro-core'];
const { HINTS, fill } = modules['copy'];

const PILL = {
  mouth: { x: 195, y: 330, r: 48 },
  cheeks: { left: { x: 118, y: 280, r: 38 }, right: { x: 272, y: 280, r: 38 } },
  premio: { x: 305, y: 172, r: 40 },
  period: 1800,
  closed: 600,
  premioMs: { 1: 0, 2: 1500, 3: 2000 },
};

function mouthOpen(s) {
  const local = ((s.t - s.cycleAt) % PILL.period + PILL.period) % PILL.period;
  return local >= PILL.closed;
}

function setState(s, state) {
  s.state = state;
  s.stateAt = s.t;
}

function afterMouth(s) {
  if (s.level === 1) {
    finish(s, true, 'win');
    return;
  }
  s.deadline = s.t + PILL.premioMs[s.level];
  setState(s, s.level === 3 ? 'cheek' : 'premio');
}

function spit(s) {
  s.spat = true;
  s.spatAt = s.t;
  s.cycleAt = s.t - PILL.closed;
  setState(s, 'mouth');
}

function tap(s, point) {
  if (s.state === 'mouth') {
    if (mouthOpen(s) && dist(point, PILL.mouth) <= PILL.mouth.r) afterMouth(s);
  } else if (s.state === 'cheek') {
    if (dist(point, PILL.cheeks[s.side]) <= PILL.cheeks[s.side].r) setState(s, 'premio');
  } else if (dist(point, PILL.premio) <= PILL.premio.r) {
    finish(s, true, 'win');
  }
}

function onKey(s, key) {
  if (key === 'Space') tap(s, PILL.mouth);
  else if (key === 'Enter') tap(s, PILL.premio);
  else if (key === 'ArrowLeft') tap(s, PILL.cheeks.left);
  else if (key === 'ArrowRight') tap(s, PILL.cheeks.right);
}

function advance(s) {
  if ((s.state === 'cheek' || s.state === 'premio') && s.t > s.deadline) spit(s);
}

const pastilla = {
  create(level, rng) {
    return {
      level, fur: furFor(rng), side: rng() < 0.5 ? 'left' : 'right',
      state: 'mouth', stateAt: 0, cycleAt: 0, deadline: 0, spat: false, spatAt: -1,
    };
  },
  step: advance,
  send(s, action) {
    if (action.type === 'down') tap(s, action);
    else if (action.type === 'keydown') onKey(s, action.key);
  },
  timeUp(s) {
    if (s.state === 'cheek') finish(s, false, 'cheek');
    else if (s.state === 'premio') finish(s, false, 'premio');
    else finish(s, false, s.spat ? 'spat' : 'mouth');
  },
  cancel() {},
  hint(s, device) {
    const table = HINTS.pastilla;
    if (s.state === 'mouth') return table.mouth[device] || table.mouth.touch;
    if (s.state === 'cheek') return fill(table.cheek[device] || table.cheek.touch, { a: s.side === 'left' ? '←' : '→' });
    return table.premio[device] || table.premio.touch;
  },
};
return { PILL, mouthOpen, pastilla };
})();
modules['micro-auscultar'] = (() => {
const { clamp, dist, finish, furFor } = modules['micro-core'];
const { HINTS, fill } = modules['copy'];

const AUSC = {
  railY: 284,
  fingerY: 320,
  min: 36,
  max: 354,
  speed: 240,
  magnet: 42,
  grab: 72,
  offsetY: 36,
  tap: { x: 318, y: 92, r: 42 },
  single: [156, 234],
  pair: [156, 266],
  mirror: (x) => 390 - x,
  listenMs: { 1: 600, 2: 600, 3: 500 },
};

const pidOf = (action) => action.pointerId ?? 'touch';
const focusX = (s) => s.foci[s.focus];

function completeFocus(s) {
  s.x = focusX(s);
  s.focus += 1;
  s.progress = 0;
  if (s.focus >= s.foci.length) finish(s, true, 'win');
}

function tryMagnet(s) {
  if (s.outcome || !s.silenced || s.drag || s.keys.left || s.keys.right) return;
  if (Math.abs(s.x - focusX(s)) <= AUSC.magnet) completeFocus(s);
}

function onKey(s, action) {
  const down = action.type === 'keydown';
  if (action.key === 'Enter') {
    if (down && s.level >= 2 && !s.silenced) s.silenced = true;
    return;
  }
  if (action.key === 'ArrowLeft' || action.key === 'ArrowRight') {
    const side = action.key === 'ArrowLeft' ? 'left' : 'right';
    s.keys[side] = down;
    if (!down) tryMagnet(s);
  }
}

function onDown(s, action) {
  if (s.drag) return;
  if (s.level >= 2 && !s.silenced && dist(action, AUSC.tap) <= AUSC.tap.r) {
    s.silenced = true;
    return;
  }
  if (dist(action, { x: s.x, y: AUSC.railY }) > AUSC.grab) return;
  s.drag = { id: pidOf(action), offset: s.x - action.x };
}

function onMove(s, action) {
  if (!s.drag || s.drag.id !== pidOf(action)) return;
  s.x = clamp(action.x + s.drag.offset, AUSC.min, AUSC.max);
}

function onUp(s, action) {
  if (!s.drag || s.drag.id !== pidOf(action)) return;
  s.drag = null;
  tryMagnet(s);
}

function advance(s, dt) {
  const dir = (s.keys.right ? 1 : 0) - (s.keys.left ? 1 : 0);
  if (dir && !s.drag) s.x = clamp(s.x + (dir * AUSC.speed * dt) / 1000, AUSC.min, AUSC.max);
  if (!s.silenced || Math.abs(s.x - focusX(s)) > AUSC.magnet) {
    s.progress = 0;
    return;
  }
  s.progress += dt;
  if (s.progress >= s.need) completeFocus(s);
}

const auscultar = {
  create(level, rng) {
    const side = rng() < 0.5 ? 'left' : 'right';
    const pair = side === 'left' ? AUSC.pair : AUSC.pair.map(AUSC.mirror);
    const foci = level === 3 ? [...pair] : [side === 'left' ? AUSC.single[0] : AUSC.single[1]];
    return {
      level, fur: furFor(rng), side, foci, focus: 0, x: side === 'left' ? AUSC.min : AUSC.max,
      drag: null, keys: { left: false, right: false }, silenced: level < 2,
      progress: 0, need: AUSC.listenMs[level] || AUSC.listenMs[3],
    };
  },
  step: advance,
  send(s, action) {
    if (action.type === 'down') onDown(s, action);
    else if (action.type === 'move') onMove(s, action);
    else if (action.type === 'up' || action.type === 'cancel') onUp(s, action);
    else if (action.type === 'keydown' || action.type === 'keyup') onKey(s, action);
  },
  timeUp(s) {
    finish(s, false, s.level >= 2 && !s.silenced ? 'purr' : 'timeout');
  },
  cancel(s) {
    s.drag = null;
    s.keys.left = false;
    s.keys.right = false;
    s.progress = 0;
  },
  hint(s, device) {
    const table = HINTS.auscultar;
    if (s.level >= 2 && !s.silenced) return table.tap[device] || table.tap.touch;
    const arrow = focusX(s) < s.x ? '←' : '→';
    return fill(table.drag[device] || table.drag.touch, { a: arrow });
  },
};
return { AUSC, auscultar };
})();
modules['micro-sutura'] = (() => {
const { clamp, dist, finish, furFor, mirrored } = modules['micro-core'];
const { HINTS } = modules['copy'];

const SUT = {
  xL: 142,
  xR: 247,
  gap: 105,
  r: 30,
  rows: { 1: [266], 2: [226, 306], 3: [196, 276, 356] },
  flip: { 1: [false], 2: [false, false], 3: [false, true, false] },
};

const pidOf = (action) => action.pointerId ?? 'touch';

function pairList(level, mirror = false) {
  const rows = SUT.rows[level] || SUT.rows[3];
  const flips = SUT.flip[level] || SUT.flip[3];
  return rows.map((y, i) => {
    const flip = Boolean(flips[i]) !== mirror;
    const left = { x: SUT.xL, y };
    const right = { x: SUT.xR, y };
    return flip ? { a: right, b: left } : { a: left, b: right };
  });
}

const currentPair = (s) => s.pairs[Math.min(s.done, s.pairs.length - 1)];

function segDist(p, q, c) {
  const vx = q.x - p.x;
  const vy = q.y - p.y;
  const len = vx * vx + vy * vy;
  const k = len ? clamp(((c.x - p.x) * vx + (c.y - p.y) * vy) / len, 0, 1) : 0;
  return Math.hypot(c.x - (p.x + vx * k), c.y - (p.y + vy * k));
}

function completePair(s, lockId) {
  s.done += 1;
  s.stroke = null;
  s.keyArmed = false;
  if (s.done >= s.pairs.length) finish(s, true, 'win');
  else if (lockId !== undefined) s.lockId = lockId;
}

function onDown(s, action) {
  if (s.stroke || s.lockId !== undefined) return;
  const pair = currentPair(s);
  if (dist(action, pair.a) > SUT.r) return;
  s.stroke = { id: pidOf(action), last: { x: action.x, y: action.y } };
}

function onMove(s, action) {
  if (!s.stroke || s.stroke.id !== pidOf(action)) return;
  const pair = currentPair(s);
  if (segDist(s.stroke.last, action, pair.b) <= SUT.r) {
    completePair(s, s.stroke.id);
    return;
  }
  s.stroke.last = { x: action.x, y: action.y };
}

function onUp(s, action) {
  const id = pidOf(action);
  if (s.stroke && s.stroke.id === id) s.stroke = null;
  if (s.lockId === id) s.lockId = undefined;
}

function onKey(s, key) {
  if (key === 'a') s.keyArmed = true;
  else if (key === 'b' && s.keyArmed) completePair(s);
}

const sutura = {
  create(level, rng, round) {
    return {
      level, fur: furFor(rng), pairs: pairList(level, mirrored(rng, round)), done: 0, stroke: null, lockId: undefined, keyArmed: false,
    };
  },
  step() {},
  send(s, action) {
    if (action.type === 'down') onDown(s, action);
    else if (action.type === 'move') onMove(s, action);
    else if (action.type === 'up' || action.type === 'cancel') onUp(s, action);
    else if (action.type === 'keydown') onKey(s, action.key);
  },
  timeUp(s) {
    finish(s, false, s.pairs.length - s.done === 1 ? 'one' : 'open');
  },
  cancel(s) {
    s.stroke = null;
    s.lockId = undefined;
    s.keyArmed = false;
  },
  hint(s, device) {
    return HINTS.sutura[device] || HINTS.sutura.touch;
  },
};
return { SUT, pairList, currentPair, sutura };
})();
modules['micro-orejitas'] = (() => {
const { dist, finish, furFor } = modules['micro-core'];
const { HINTS } = modules['copy'];

const EAR = {
  left: { x: 118, y: 166, kind: 'left' },
  right: { x: 272, y: 166, kind: 'right' },
  fold: { x: 195, y: 272, kind: 'fold' },
  inner: 12,
  outer: 64,
  need: 240,
  taps: 4,
  minMove: 3,
  maxJump: 90,
  foldAfter: 2,
};

const pidOf = (action) => action.pointerId ?? 'touch';

const currentStain = (s) => s.stains[Math.min(s.index, s.stains.length - 1)];

function cleanStain(s) {
  s.cleaned += 1;
  s.index += 1;
  s.angle = 0;
  s.taps = 0;
  s.keyLast = '';
  s.cleanAt = s.t;
  if (s.index >= s.stains.length) {
    finish(s, true, 'win');
    return;
  }
  if (s.drag) s.lockId = s.drag.id;
  s.drag = null;
}

function angleTo(stain, point) {
  return (Math.atan2(point.y - stain.y, point.x - stain.x) * 180) / Math.PI;
}

function sample(s, action) {
  const stain = currentStain(s);
  const gap = dist(action, stain);
  if (gap < EAR.inner || gap > EAR.outer) {
    s.drag.lastAng = null;
    s.drag.lastPos = null;
    return;
  }
  if (s.drag.lastPos && dist(action, s.drag.lastPos) < EAR.minMove) return;
  const angle = angleTo(stain, action);
  if (s.drag.lastAng !== null) {
    const gapAngle = Math.abs(angle - s.drag.lastAng);
    const delta = Math.min(gapAngle, 360 - gapAngle);
    if (delta <= EAR.maxJump) s.angle += delta;
  }
  s.drag.lastAng = angle;
  s.drag.lastPos = { x: action.x, y: action.y };
  if (s.angle >= EAR.need) cleanStain(s);
}

function onDown(s, action) {
  if (s.drag || s.lockId !== undefined) return;
  s.drag = { id: pidOf(action), lastAng: null, lastPos: null };
  sample(s, action);
}

function onMove(s, action) {
  if (s.drag && s.drag.id === pidOf(action)) sample(s, action);
}

function onUp(s, action) {
  const id = pidOf(action);
  if (s.drag && s.drag.id === id) s.drag = null;
  if (s.lockId === id) s.lockId = undefined;
}

function onKey(s, key) {
  const dir = key === 'ArrowLeft' ? 'left' : key === 'ArrowRight' ? 'right' : '';
  if (!dir || dir === s.keyLast) return;
  s.keyLast = dir;
  s.taps += 1;
  if (s.taps >= EAR.taps) cleanStain(s);
}

function stainList(level, rng) {
  const first = rng() < 0.5 ? EAR.left : EAR.right;
  const second = first === EAR.left ? EAR.right : EAR.left;
  const one = { x: first.x, y: first.y, kind: first.kind };
  if (level === 1) return [one];
  const two = { x: second.x, y: second.y, kind: second.kind };
  if (level === 2) return [one, two];
  return [one, two, { x: EAR.fold.x, y: EAR.fold.y, kind: EAR.fold.kind }];
}

const orejitas = {
  create(level, rng) {
    return {
      level, fur: furFor(rng), stains: stainList(level, rng), index: 0, cleaned: 0,
      angle: 0, taps: 0, keyLast: '', drag: null, lockId: undefined, cleanAt: -1,
    };
  },
  step() {},
  send(s, action) {
    if (action.type === 'down') onDown(s, action);
    else if (action.type === 'move') onMove(s, action);
    else if (action.type === 'up' || action.type === 'cancel') onUp(s, action);
    else if (action.type === 'keydown') onKey(s, action.key);
  },
  timeUp(s) {
    finish(s, false, s.stains.length - s.index === 1 ? 'one' : 'many');
  },
  cancel(s) {
    s.drag = null;
    s.lockId = undefined;
    s.keyLast = '';
  },
  hint(s, device) {
    return HINTS.orejitas[device] || HINTS.orejitas.touch;
  },
};
return { EAR, currentStain, orejitas };
})();
modules['micro-frecuencia'] = (() => {
const { dist, finish, furFor } = modules['micro-core'];
const { HINTS } = modules['copy'];

const PULSE = {
  beats: [1000, 2000, 3000, 4000, 5000],
  window: 320,
  r: 52,
  single: { x: 195, y: 408 },
  left: { x: 135, y: 408 },
  right: { x: 255, y: 408 },
  need: { 1: 1, 2: 2, 3: 3 },
};

const litButton = (s) => (s.level < 3 ? 'single' : s.expect % 2 === 0 ? 'left' : 'right');

function buttonAt(s, action) {
  if (s.level < 3) return dist(action, PULSE.single) <= PULSE.r ? 'single' : '';
  if (dist(action, PULSE.left) <= PULSE.r) return 'left';
  if (dist(action, PULSE.right) <= PULSE.r) return 'right';
  return '';
}

function keyButton(s, key) {
  if (s.level < 3) return key === 'Space' || key === 'Enter' ? 'single' : '';
  if (key === 'ArrowLeft') return 'left';
  if (key === 'ArrowRight') return 'right';
  return '';
}

function beatAt(t) {
  return PULSE.beats.findIndex((center) => Math.abs(t - center) <= PULSE.window);
}

function press(s, button) {
  if (!button) return;
  const beat = beatAt(s.t);
  if (beat < 0) {
    s.nudgeAt = s.t;
    return;
  }
  if (s.marked[beat]) return;
  if (s.level === 3 && button !== litButton(s)) {
    s.wrongAt = s.t;
    return;
  }
  s.marked[beat] = true;
  s.marks += 1;
  s.expect += 1;
  s.beatAt = s.t;
  if (s.marks >= s.need) finish(s, true, 'win');
}

const frecuencia = {
  create(level, rng) {
    return {
      level, fur: furFor(rng), need: PULSE.need[level] || PULSE.need[3],
      marked: PULSE.beats.map(() => false), marks: 0, expect: 0,
      beatAt: -1, nudgeAt: -1, wrongAt: -1,
    };
  },
  step() {},
  send(s, action) {
    if (action.type === 'down') press(s, buttonAt(s, action));
    else if (action.type === 'keydown') press(s, keyButton(s, action.key));
  },
  timeUp(s) {
    finish(s, false, 'late');
  },
  cancel() {},
  hint(s, device) {
    const table = HINTS.frecuencia;
    const key = s.level === 3 ? 'duo' : 'one';
    return table[key][device] || table[key].touch;
  },
};
return { PULSE, litButton, buttonAt, frecuencia };
})();
modules['microgames'] = (() => {
const { purrito } = modules['micro-purrito'];
const { temperatura } = modules['micro-temperatura'];
const { pastilla } = modules['micro-pastilla'];
const { auscultar } = modules['micro-auscultar'];
const { sutura } = modules['micro-sutura'];
const { orejitas } = modules['micro-orejitas'];
const { frecuencia } = modules['micro-frecuencia'];

const MICRO_IDS = ['purrito', 'temperatura', 'pastilla', 'auscultar', 'sutura', 'orejitas', 'frecuencia'];

const MICROS = { purrito, temperatura, pastilla, auscultar, sutura, orejitas, frecuencia };

function createMicro(id, level, rng, round = 1) {
  const s = MICROS[id].create(level, rng, round);
  s.id = id;
  s.round = round;
  s.t = 0;
  s.outcome = null;
  s.why = '';
  return s;
}

function stepMicro(s, dt) {
  if (s.outcome || dt <= 0) return;
  s.t += dt;
  MICROS[s.id].step(s, dt);
}

function sendMicro(s, action) {
  if (!s.outcome) MICROS[s.id].send(s, action);
}

function timeUp(s) {
  if (!s.outcome) MICROS[s.id].timeUp(s);
}

function cancelMicro(s) {
  if (!s.outcome) MICROS[s.id].cancel(s);
}

function stepsOf(s) {
  const direct = s.done ?? s.reading ?? s.focus ?? s.cleaned ?? s.marks;
  if (direct === undefined) return ['mouth', 'cheek', 'premio'].indexOf(s.state);
  return direct + (s.powered || s.silenced ? 1 : 0);
}

const gestureOf = (s) => Boolean(s.drag || s.held || s.stroke || s.keyArmed || s.taps || s.keys?.left || s.keys?.right);

function hintMicro(s, device) {
  return MICROS[s.id].hint(s, device);
}
return { MICRO_IDS, createMicro, stepMicro, sendMicro, timeUp, cancelMicro, stepsOf, gestureOf, hintMicro };
})();
modules['game'] = (() => {
const { shuffle } = modules['micro-core'];
const { MICRO_IDS, cancelMicro, createMicro, sendMicro, stepMicro, timeUp } = modules['microgames'];
const { reasonFor } = modules['copy'];

const GAME_ID = 'gatitos-doctores';
const VERSION = '0.1.3';
const LIVES = 3;
const ROUNDS_PER_LEVEL = 7;
const MAX_LEVEL = 3;
const ACT_MS = [7000, 6000, 5500];
const SPEED_AFTER = [7, 14];

const PHASE_MS = { intro: 1350, result: 950, speed: 750, swap: 150, over: 0 };
const STEP_MS = 10;
const EPS = 1e-6;

const levelFor = (round) => Math.min(MAX_LEVEL, Math.floor((round - 1) / ROUNDS_PER_LEVEL) + 1);
const actMs = (g) => ACT_MS[g.level - 1];
const phaseMs = (g) => (g.phase === 'act' ? actMs(g) : (PHASE_MS[g.phase] ?? 0));

function enter(g, phase) {
  g.phase = phase;
  g.t = 0;
}

function nextId(g) {
  if (g.played < g.pool.length) return g.pool[g.played];
  if (!g.deck.length) {
    g.deck = shuffle(g.pool, g.rng);
    if (g.deck.length > 1 && g.deck[0] === g.last) g.deck.push(g.deck.shift());
  }
  return g.deck.shift();
}

function startRound(g) {
  g.round = g.played + 1;
  g.level = levelFor(g.round);
  const id = nextId(g);
  g.last = id;
  g.actT = 0;
  g.micro = createMicro(id, g.level, g.rng, g.round);
  enter(g, 'intro');
  return [{ type: 'round', id, round: g.round, level: g.level }];
}

function createGame(rng = Math.random, { pool = MICRO_IDS } = {}) {
  const g = {
    rng, pool, deck: [], last: '', micro: null, phase: '', t: 0, actT: 0, paused: false, frozen: '',
    round: 0, level: 1, lives: LIVES, played: 0, wins: 0, streak: 0, bestStreak: 0, lastWhy: '',
  };
  startRound(g);
  return g;
}

function settle(g) {
  const { id, outcome, why } = g.micro;
  const win = outcome === 'win';
  g.played += 1;
  if (win) {
    g.wins += 1;
    g.streak += 1;
    g.bestStreak = Math.max(g.bestStreak, g.streak);
  } else {
    g.lives -= 1;
    g.streak = 0;
  }
  g.lastWhy = reasonFor(id, why);
  enter(g, 'result');
  return [{ type: 'result', id, win, why, text: g.lastWhy }];
}

function afterResult(g) {
  if (g.lives <= 0) {
    enter(g, 'over');
    return [{ type: 'over' }];
  }
  if (SPEED_AFTER.includes(g.played)) {
    enter(g, 'speed');
    return [{ type: 'speed', level: levelFor(g.played + 1) }];
  }
  enter(g, 'swap');
  return [{ type: 'swap' }];
}

const PHASE_END = {
  intro(g) {
    enter(g, 'act');
    g.t = g.actT;
    g.actT = 0;
    return [{ type: 'go' }];
  },
  act(g) {
    timeUp(g.micro);
    return settle(g);
  },
  result: afterResult,
  speed: startRound,
  swap: startRound,
};

function tick(g, dt) {
  const events = [];
  if (g.paused) return events;
  let left = dt;
  while (left > EPS && g.phase !== 'over') {
    const limit = phaseMs(g);
    const step = Math.min(left, STEP_MS, limit - g.t);
    left -= step;
    g.t += step;
    if (g.phase === 'act') {
      stepMicro(g.micro, step);
      if (g.micro.outcome) {
        events.push(...settle(g));
        continue;
      }
    }
    if (g.t >= limit - EPS) events.push(...PHASE_END[g.phase](g));
  }
  return events;
}

function send(g, action) {
  if (g.paused || g.phase !== 'act' || g.micro.outcome) return [];
  sendMicro(g.micro, action);
  return g.micro.outcome ? settle(g) : [];
}

function pauseGame(g) {
  if (g.paused || g.phase === 'over') return false;
  g.paused = true;
  g.frozen = g.phase;
  if (g.frozen === 'act' || g.frozen === 'intro') cancelMicro(g.micro);
  return true;
}

function resumeGame(g) {
  if (!g.paused) return false;
  g.paused = false;
  if (g.frozen === 'act') g.actT = g.t;
  if (g.frozen === 'act' || g.frozen === 'intro') enter(g, 'intro');
  return true;
}

function quitGame(g) {
  g.paused = false;
  enter(g, 'over');
  g.micro = null;
}
return { GAME_ID, VERSION, LIVES, ROUNDS_PER_LEVEL, MAX_LEVEL, ACT_MS, SPEED_AFTER, levelFor, phaseMs, createGame, tick, send, pauseGame, resumeGame, quitGame };
})();
modules['input'] = (() => {
const KEY_NAMES = {
  ' ': 'Space',
  Space: 'Space',
  Spacebar: 'Space',
  Enter: 'Enter',
  ArrowLeft: 'ArrowLeft',
  ArrowRight: 'ArrowRight',
  ArrowUp: 'ArrowUp',
  ArrowDown: 'ArrowDown',
  KeyA: 'a',
  KeyB: 'b',
  A: 'a',
  B: 'b',
  a: 'a',
  b: 'b',
};

function keyName(event) {
  if (event.code && KEY_NAMES[event.code]) return KEY_NAMES[event.code];
  return KEY_NAMES[event.key] || '';
}

function isEscape(event) {
  return event.key === 'Escape' || event.code === 'Escape';
}

function createInput({ canvas, win, doc, getField, isPlaying, onAction, onPause }) {
  let active = null;
  let last = { x: 0, y: 0 };

  function pointOf(event) {
    const box = canvas.getBoundingClientRect();
    const map = getField();
    const sx = (event.clientX - box.left) * (map.width / box.width);
    const sy = (event.clientY - box.top) * (map.height / box.height);
    return { x: (sx - map.ox) / map.k, y: (sy - map.oy) / map.k };
  }

  function releaseCapture(id) {
    try {
      canvas.releasePointerCapture(id);
    } catch {
      return;
    }
  }

  function end(type, event) {
    const id = event.pointerId;
    if (active === null || active !== id) return;
    active = null;
    releaseCapture(id);
    const point = event.clientX === undefined ? last : pointOf(event);
    last = point;
    onAction({ type, x: point.x, y: point.y, pointerId: id });
  }

  function onPointerDown(event) {
    if (!isPlaying()) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (active !== null) return;
    if (event.preventDefault) event.preventDefault();
    active = event.pointerId;
    last = pointOf(event);
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      last = pointOf(event);
    }
    onAction({ type: 'down', x: last.x, y: last.y, pointerId: event.pointerId, touch: event.pointerType !== 'mouse' });
  }

  function onPointerMove(event) {
    if (active === null || active !== event.pointerId) return;
    last = pointOf(event);
    onAction({ type: 'move', x: last.x, y: last.y, pointerId: event.pointerId });
  }

  function onPointerEnd(event) {
    end(event.type === 'pointercancel' ? 'cancel' : 'up', event);
  }

  function onLostCapture(event) {
    if (active === null || active !== event.pointerId) return;
    active = null;
    onAction({ type: 'up', x: last.x, y: last.y, pointerId: event.pointerId });
  }

  function onKeyDown(event) {
    if (isPlaying() && isEscape(event)) {
      onPause('key');
      return;
    }
    if (!isPlaying()) return;
    const key = keyName(event);
    if (!key) return;
    if (event.preventDefault) event.preventDefault();
    if (event.repeat) return;
    onAction({ type: 'keydown', key });
  }

  function onKeyUp(event) {
    if (!isPlaying()) return;
    const key = keyName(event);
    if (!key) return;
    onAction({ type: 'keyup', key });
  }

  function cancelActive() {
    if (active === null) return;
    const id = active;
    active = null;
    releaseCapture(id);
    onAction({ type: 'cancel', x: last.x, y: last.y, pointerId: id });
  }

  function interrupt() {
    cancelActive();
    if (isPlaying()) onPause('interrupt');
  }

  function onVisibility() {
    if (doc.hidden) interrupt();
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  win.addEventListener('pointermove', onPointerMove, true);
  win.addEventListener('pointerup', onPointerEnd, true);
  win.addEventListener('pointercancel', onPointerEnd, true);
  win.addEventListener('lostpointercapture', onLostCapture, true);
  win.addEventListener('keydown', onKeyDown);
  win.addEventListener('keyup', onKeyUp);
  win.addEventListener('blur', interrupt);
  win.addEventListener('pagehide', interrupt);
  doc.addEventListener('visibilitychange', onVisibility);

  return {
    cancel: cancelActive,
    pointOf,
    activeId: () => active,
  };
}
return { createInput };
})();
modules['audio'] = (() => {
const midi = (note) => 440 * 2 ** ((note - 69) / 12);
const VOLUME = 0.75;

function makeNoise(ctx) {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate / 3), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function envelope(a, at, peak, length) {
  const gain = a.ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  gain.connect(a.master);
  return gain;
}

function tone(a, { type = 'sine', from, to = from, at, length, peak, bend = length }) {
  const osc = a.ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, at + bend);
  osc.connect(envelope(a, at, peak, length));
  osc.start(at);
  osc.stop(at + length + 0.02);
}

function noise(a, { at, length, peak, frequency, type = 'lowpass' }) {
  const source = a.ctx.createBufferSource();
  const filter = a.ctx.createBiquadFilter();
  source.buffer = a.noise;
  filter.type = type;
  filter.frequency.value = frequency;
  source.connect(filter);
  filter.connect(envelope(a, at, peak, length));
  source.start(at);
  source.stop(at + length + 0.02);
}

function chime(a, notes, at, step, peak) {
  notes.forEach((note, i) => {
    tone(a, { from: midi(note), at: at + i * step, length: 0.22, peak });
    tone(a, { type: 'triangle', from: midi(note) * 2, at: at + i * step, length: 0.12, peak: peak * 0.3 });
  });
}

const SOUNDS = {
  tap(a, at) {
    tone(a, { type: 'triangle', from: 520, to: 440, at, length: 0.06, peak: 0.18 });
  },
  nudge(a, at) {
    tone(a, { type: 'triangle', from: 300, to: 220, at, length: 0.1, peak: 0.16 });
  },
  good(a, at) {
    chime(a, [76, 81], at, 0.07, 0.16);
  },
  bip(a, at) {
    tone(a, { from: 880, at, length: 0.14, peak: 0.22 });
    tone(a, { type: 'triangle', from: 1320, at, length: 0.18, peak: 0.1 });
  },
  win(a, at) {
    chime(a, [72, 76, 79, 84], at, 0.075, 0.16);
  },
  lose(a, at) {
    tone(a, { type: 'triangle', from: 420, to: 280, at, length: 0.24, peak: 0.22 });
    tone(a, { type: 'triangle', from: 280, to: 180, at: at + 0.16, length: 0.3, peak: 0.18 });
  },
  round(a, at) {
    tone(a, { from: 660, at, length: 0.1, peak: 0.14 });
    tone(a, { from: 880, at: at + 0.11, length: 0.14, peak: 0.14 });
  },
  go(a, at) {
    tone(a, { type: 'square', from: 720, to: 900, at, length: 0.08, peak: 0.1 });
  },
  speed(a, at) {
    [72, 76, 79, 84, 88].forEach((note, i) => tone(a, { type: 'sawtooth', from: midi(note), at: at + i * 0.09, length: 0.11, peak: 0.09 }));
    noise(a, { at, length: 0.42, peak: 0.12, frequency: 2200, type: 'bandpass' });
  },
  over(a, at) {
    chime(a, [67, 64, 60], at, 0.16, 0.15);
  },
  spoon(a, at) {
    noise(a, { at, length: 0.06, peak: 0.2, frequency: 900 });
  },
};

function openContext(a) {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  a.ctx = new Context();
  a.master = a.ctx.createGain();
  a.master.gain.value = a.muted ? 0 : VOLUME;
  a.master.connect(a.ctx.destination);
  a.noise = makeNoise(a.ctx);
}

function resume(a) {
  if (!a.ctx) openContext(a);
  const state = a.ctx?.state;
  if (state === 'suspended' || state === 'interrupted') a.ctx.resume().catch(() => {});
}

function createAudio(muted) {
  const a = { ctx: null, master: null, noise: null, muted };

  return {
    unlock() {
      try { resume(a); } catch { return; }
    },
    suspend() {
      try { a.ctx?.suspend().catch(() => {}); } catch { return; }
    },
    setMuted(value) {
      a.muted = value;
      if (a.master) a.master.gain.value = value ? 0 : VOLUME;
    },
    play(name, arg) {
      try {
        if (!a.ctx) return;
        if (a.ctx.state !== 'running') resume(a);
        if (a.ctx.state !== 'running') return;
        SOUNDS[name](a, a.ctx.currentTime, arg);
      } catch {
        return;
      }
    },
  };
}
return { createAudio };
})();
modules['telemetry'] = (() => {
const ENDPOINT = 'https://ggerena-game-telemetry.gery-gerena-ae6.workers.dev/e';

const SID = (typeof crypto !== 'undefined' && crypto.randomUUID)
  ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
  : `${Date.now().toString(36)}x`;

const isMobile = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const isPwa = () => (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches)
  || (typeof navigator !== 'undefined' && navigator.standalone === true);

function addLocationMeta(meta) {
  if (typeof location === 'undefined') return;
  if (location.hostname) meta.host = location.hostname;
  const params = new URLSearchParams(location.search);
  const source = params.get('r');
  const campaign = params.get('c');
  if (source) meta.r = source.slice(0, 32);
  if (campaign) meta.c = campaign.slice(0, 48);
}

function pageMeta(version) {
  const meta = { v: version };
  try {
    addLocationMeta(meta);
    if (typeof document !== 'undefined' && document.referrer) {
      meta.ref = new URL(document.referrer).hostname;
    } else {
      meta.ref = 'direct';
    }
  } catch {
    return meta;
  }
  return meta;
}

function createTracker(game, version) {
  const base = pageMeta(version);

  function track(event, data = {}) {
    if (!ENDPOINT || typeof navigator === 'undefined') return;
    try {
      const payload = JSON.stringify({
        game,
        event,
        sid: SID,
        device: isMobile() ? 'mobile' : 'desktop',
        pwa: isPwa(),
        ...data,
        meta: { ...base, ...(data.meta || {}) },
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon(ENDPOINT, new Blob([payload], { type: 'text/plain' }));
      } else {
        fetch(ENDPOINT, { method: 'POST', body: payload, keepalive: true }).catch(() => {});
      }
    } catch {
      return;
    }
  }

  if (typeof window !== 'undefined') {
    track('page_view', { level: typeof location !== 'undefined' ? location.pathname : '/' });
  }

  return { track };
}
return { createTracker };
})();
modules['feedback'] = (() => {
const ENDPOINT = 'https://ggerena-game-telemetry.gery-gerena-ae6.workers.dev/feedback';
const MAX_SHOT = 92160;
const MAX_TEXT = 500;

const COPY = {
  title: 'Cuéntanos qué pasó',
  placeholder: '¿Qué te gustó o qué falló?',
  privacy: 'Mensaje anónimo. La captura es opcional y se usa solo para revisar el juego. Datos tratados según la Ley 19.628 y la Ley 21.719.',
  shot: 'Adjuntar captura de pantalla',
  cancel: 'Cerrar',
  send: 'Enviar',
  sending: 'Enviando…',
  ok: '¡Gracias! Recibido.',
  err: 'No se pudo enviar. Prueba de nuevo.',
  tooShort: 'Escribe al menos 3 caracteres.',
  wait: 'Espera unos segundos antes de enviar de nuevo.',
};

const BROWSERS = [
  [/Edg\//i, 'Edge'],
  [/OPR\/|Opera/i, 'Opera'],
  [/SamsungBrowser/i, 'Samsung'],
  [/Firefox\/|FxiOS/i, 'Firefox'],
  [/Chrome\/|CriOS/i, 'Chrome'],
  [/Safari\//i, 'Safari'],
];

const STOP = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend'];

function detectOS() {
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'iOS';
  if (/Android/i.test(ua)) return 'Android';
  if (/CrOS/i.test(ua)) return 'ChromeOS';
  if (/Windows/i.test(ua)) return 'Windows';
  if (/Mac OS X|Macintosh/i.test(ua)) return 'macOS';
  if (/Linux/i.test(ua)) return 'Linux';
  return 'Other';
}

function detectBrowser() {
  if (navigator.brave) return 'Brave';
  const ua = navigator.userAgent || '';
  const match = BROWSERS.find(([pattern]) => pattern.test(ua));
  return match ? match[1] : 'Other';
}

function mediaMatches(query) {
  return typeof matchMedia === 'function' && matchMedia(query).matches;
}

function deviceInfo() {
  return {
    device: mediaMatches('(pointer: coarse)') ? 'mobile' : 'desktop',
    os: detectOS(),
    browser: detectBrowser(),
    viewport: `${Math.max(10, Math.round(innerWidth / 10) * 10)}x${Math.max(10, Math.round(innerHeight / 10) * 10)}`,
    lang: (document.documentElement.lang || 'es').slice(0, 2).toLowerCase(),
    pwa: mediaMatches('(display-mode: standalone)') || navigator.standalone === true,
  };
}

function encodeCanvas(src) {
  if (!src || !src.width || !src.height) return '';
  const scale = src.width > 480 ? 480 / src.width : 1;
  const tmp = document.createElement('canvas');
  tmp.width = Math.max(1, Math.round(src.width * scale));
  tmp.height = Math.max(1, Math.round(src.height * scale));
  const ctx = tmp.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(src, 0, 0, tmp.width, tmp.height);
  for (const quality of [0.72, 0.55]) {
    let data = tmp.toDataURL('image/webp', quality);
    if (!data.startsWith('data:image/webp')) data = tmp.toDataURL('image/jpeg', quality);
    if (data.length <= MAX_SHOT) return data;
  }
  return '';
}

function grabShot(source) {
  try {
    const target = typeof source === 'function' ? source() : document.getElementById('game');
    return encodeCanvas(target);
  } catch {
    return '';
  }
}

function contextInfo(getContext) {
  let extra = {};
  if (typeof getContext === 'function') {
    try { extra = getContext() || {}; } catch { extra = {}; }
  }
  return { dpr: Math.round((devicePixelRatio || 1) * 10) / 10, ...extra };
}

function buildPayload(game, version, form, getContext) {
  const payload = {
    game,
    message: form.message,
    hp: form.hp,
    ...deviceInfo(),
    app_version: version,
    context: contextInfo(getContext),
  };
  if (form.shot) payload.screenshot = form.shot;
  return payload;
}

async function postFeedback(payload) {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

function draftProblem(message, lastSentAt) {
  if (message.length < 3) return 'tooShort';
  return Date.now() - lastSentAt < 15000 ? 'wait' : '';
}

function buildDom(version) {
  const backdrop = document.createElement('div');
  backdrop.className = 'fb-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-labelledby', 'gg-fb-title');
  backdrop.innerHTML = `
    <div class="fb-box">
      <div class="fb-head">
        <h2 id="gg-fb-title">${COPY.title}</h2>
        <span class="fb-ver">v${version}</span>
      </div>
      <textarea id="gg-fb-text" maxlength="${MAX_TEXT}" rows="4" placeholder="${COPY.placeholder}"></textarea>
      <div class="fb-shot" hidden>
        <img alt="">
        <label><input type="checkbox" checked><span>${COPY.shot}</span></label>
      </div>
      <input class="fb-hp" id="gg-fb-hp" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">
      <div class="fb-meta">
        <a href="https://ggerena.cl" target="_blank" rel="noopener noreferrer">ggerena.cl</a>
        <span class="fb-count">0/${MAX_TEXT}</span>
      </div>
      <p class="fb-priv">${COPY.privacy}</p>
      <p class="fb-status" role="status" aria-live="polite"></p>
      <div class="fb-actions">
        <button id="gg-fb-cancel" type="button">${COPY.cancel}</button>
        <button id="gg-fb-send" type="button">${COPY.send}</button>
      </div>
    </div>`;
  document.body.appendChild(backdrop);
  return backdrop;
}

function partsOf(backdrop) {
  const pick = (selector) => backdrop.querySelector(selector);
  return {
    text: pick('#gg-fb-text'),
    shotWrap: pick('.fb-shot'),
    shotImg: pick('.fb-shot img'),
    shotChk: pick('.fb-shot input'),
    hp: pick('.fb-hp'),
    count: pick('.fb-count'),
    status: pick('.fb-status'),
    cancel: pick('#gg-fb-cancel'),
    send: pick('#gg-fb-send'),
  };
}

function mountFeedback({ game, version = '0.1.2', getContext, captureCanvas, onOpen, onClose } = {}) {
  const backdrop = buildDom(version);
  const el = partsOf(backdrop);
  const stage = document.getElementById('stage');
  let shot = '';
  let opener = null;
  let sending = false;
  let lastSentAt = 0;

  const isOpen = () => backdrop.classList.contains('open');

  function setStatus(text, tone) {
    el.status.textContent = text;
    el.status.className = tone ? `fb-status ${tone}` : 'fb-status';
  }

  function open(via = 'button') {
    if (isOpen()) return;
    opener = document.activeElement;
    shot = grabShot(captureCanvas);
    el.shotWrap.hidden = !shot;
    if (shot) el.shotImg.src = shot;
    setStatus('', '');
    backdrop.classList.add('open');
    if (stage) stage.inert = true;
    if (onOpen) onOpen(via);
    el.text.focus();
  }

  function close() {
    if (!isOpen()) return;
    backdrop.classList.remove('open');
    if (stage) stage.inert = false;
    if (onClose) onClose();
    const back = opener && opener.isConnected ? opener : null;
    back?.focus();
  }

  const guardKey = (event) => {
    if (!isOpen()) return;
    event.stopImmediatePropagation();
    if (event.key === 'Escape') close();
  };

  function onSend() {
    const message = el.text.value.trim();
    const problem = draftProblem(message, lastSentAt);
    if (problem) {
      setStatus(COPY[problem], 'err');
      return;
    }
    sending = true;
    el.send.disabled = true;
    el.send.textContent = COPY.sending;
    setStatus('', '');
    const form = { message, hp: el.hp.value, shot: shot && el.shotChk.checked ? shot : '' };
    postFeedback(buildPayload(game, version, form, getContext))
      .then(() => {
        lastSentAt = Date.now();
        el.text.value = '';
        el.count.textContent = `0/${MAX_TEXT}`;
        setStatus(COPY.ok, 'ok');
        setTimeout(() => { if (isOpen()) close(); }, 1300);
      })
      .catch(() => setStatus(COPY.err, 'err'))
      .finally(() => {
        sending = false;
        el.send.disabled = false;
        el.send.textContent = COPY.send;
      });
  }

  STOP.forEach((name) => backdrop.addEventListener(name, (event) => event.stopPropagation()));
  window.addEventListener('keydown', guardKey, true);
  window.addEventListener('keyup', guardKey, true);
  backdrop.addEventListener('click', (event) => {
    event.stopPropagation();
    if (event.target === backdrop) close();
  });
  el.cancel.addEventListener('click', close);
  el.send.addEventListener('click', () => { if (!sending) onSend(); });
  el.text.addEventListener('input', () => {
    el.count.textContent = `${el.text.value.length}/${MAX_TEXT}`;
  });

  return { open, close };
}
return { mountFeedback };
})();
modules['layout'] = (() => {
const { clamp, FIELD_H } = modules['micro-core'];

const WIDE = { wide: true, w: 900, h: 640, field: { ox: 404, oy: 36, k: 1.1 } };
const MAX_SCALE = 1.4;

function layoutFor(width, height) {
  if (width > height * 1.15) {
    return { ...WIDE, k: Math.min(width / WIDE.w, height / WIDE.h, MAX_SCALE) };
  }
  const w = 390;
  const h = Math.round(clamp((height * w) / width, 660, 800));
  const oy = Math.round(h - FIELD_H - (h - 660) * 0.4);
  return { wide: false, w, h, field: { ox: 0, oy, k: 1 }, k: Math.min(width / w, height / h, MAX_SCALE) };
}

function fieldMap(layout) {
  return { width: layout.w, height: layout.h, ...layout.field };
}
return { layoutFor, fieldMap };
})();
modules['palette'] = (() => {
const C = {
  ink: '#1E293B',
  mint: '#E6F7F2',
  cream: '#FFF8EE',
  blue: '#4EA8DE',
  green: '#52B788',
  pink: '#FF758F',
  yellow: '#FFD65C',
  soft: '#CBE9E1',
  white: '#FFFFFF',
  lav: '#E7E1F6',
  lavLine: '#B9A8E0',
  thread: '#7CC8F0',
  rose: '#FBD0D8',
  dark: '#3B4A5E',
  gold: '#F4B740',
  smudge: '#B08968',
};

const FONT = '"SF Pro Rounded", "Segoe UI Variable Display", "Segoe UI", system-ui, -apple-system, sans-serif';

function font(c, size, weight = 900) {
  c.font = `${weight} ${size}px ${FONT}`;
}
return { C, FONT, font };
})();
modules['art'] = (() => {
const { C, font } = modules['palette'];

const TAU = Math.PI * 2;

function shape(c, fill, path, lw = 3, stroke = C.ink) {
  c.beginPath();
  path();
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (lw > 0) {
    c.lineWidth = lw;
    c.strokeStyle = stroke;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.stroke();
  }
}

function rr(c, x, y, w, h, r) {
  const k = Math.max(0, Math.min(r, w / 2, h / 2));
  c.moveTo(x + k, y);
  c.arcTo(x + w, y, x + w, y + h, k);
  c.arcTo(x + w, y + h, x, y + h, k);
  c.arcTo(x, y + h, x, y, k);
  c.arcTo(x, y, x + w, y, k);
  c.closePath();
}

const box = (c, x, y, w, h, r, fill, lw = 3, stroke = C.ink) => shape(c, fill, () => rr(c, x, y, w, h, r), lw, stroke);

const dot = (c, x, y, r, fill, lw = 3, stroke = C.ink) => shape(c, fill, () => c.arc(x, y, Math.max(0, r), 0, TAU), lw, stroke);

function oval(c, x, y, rx, ry, fill, lw = 3, stroke = C.ink, rot = 0) {
  shape(c, fill, () => c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU), lw, stroke);
}

function line(c, pts, color = C.ink, lw = 3, dash = []) {
  c.save();
  c.beginPath();
  c.setLineDash(dash);
  pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
  c.strokeStyle = color;
  c.lineWidth = lw;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.stroke();
  c.restore();
}

function text(c, str, x, y, size, opts = {}) {
  c.save();
  font(c, size, opts.weight ?? 900);
  c.textAlign = opts.align || 'center';
  c.textBaseline = opts.baseline || 'middle';
  if (opts.stroke) {
    c.lineWidth = opts.lw || 4;
    c.strokeStyle = opts.stroke;
    c.lineJoin = 'round';
    c.strokeText(str, x, y);
  }
  c.fillStyle = opts.fill || C.ink;
  c.fillText(str, x, y);
  c.restore();
}

function roundedText(c, str, x, y, size, opts = {}) {
  text(c, str, x, y, size, { stroke: C.ink, lw: Math.max(4, size * 0.22), ...opts });
}

const DIRS = { '→': 0, '←': Math.PI, '↑': -Math.PI / 2, '↓': Math.PI / 2, right: 0, left: Math.PI, up: -Math.PI / 2, down: Math.PI / 2 };

function arrowGlyph(c, x, y, size, dir = 0, color = C.ink) {
  const angle = typeof dir === 'string' ? (DIRS[dir] ?? 0) : dir;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.strokeStyle = color;
  c.lineWidth = Math.max(4, size * 0.24);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-size * 0.5, 0);
  c.lineTo(size * 0.42, 0);
  c.moveTo(size * 0.06, -size * 0.34);
  c.lineTo(size * 0.44, 0);
  c.lineTo(size * 0.06, size * 0.34);
  c.stroke();
  c.restore();
}

function arrowBadge(c, x, y, arrow, opts = {}) {
  const r = (opts.r || 30) * (opts.scale || 1);
  dot(c, x, y, r + 5, C.white, 3);
  dot(c, x, y, r, C.yellow, 3.5);
  arrowGlyph(c, x, y, r * 0.95, arrow, C.ink);
}

function heartPath(c, x, y, s) {
  c.moveTo(x, y + s * 0.92);
  c.bezierCurveTo(x - s * 1.25, y + s * 0.12, x - s * 0.74, y - s * 0.86, x, y - s * 0.28);
  c.bezierCurveTo(x + s * 0.74, y - s * 0.86, x + s * 1.25, y + s * 0.12, x, y + s * 0.92);
  c.closePath();
}

const heart = (c, x, y, s, fill = C.pink, lw = 3) => shape(c, fill, () => heartPath(c, x, y, s), lw);

function star4(c, x, y, r, fill = C.yellow, lw = 2.5) {
  shape(c, fill, () => {
    for (let i = 0; i < 8; i += 1) {
      const k = i % 2 === 0 ? r : r * 0.38;
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      if (i === 0) c.moveTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
      else c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
    }
    c.closePath();
  }, lw);
}

function checkMark(c, x, y, s, color = C.green, lw = 5) {
  c.save();
  c.strokeStyle = color;
  c.lineWidth = lw;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(x - s * 0.55, y + s * 0.02);
  c.lineTo(x - s * 0.1, y + s * 0.46);
  c.lineTo(x + s * 0.6, y - s * 0.42);
  c.stroke();
  c.restore();
}

function targetRing(c, x, y, r, color = C.yellow, dash = [9, 8], lw = 4) {
  c.save();
  c.beginPath();
  c.setLineDash(dash);
  c.arc(x, y, Math.max(1, r), 0, TAU);
  c.lineWidth = lw;
  c.strokeStyle = color;
  c.lineCap = 'round';
  c.stroke();
  c.restore();
}

function arc(c, x, y, r, start, end, color, lw = 5) {
  c.save();
  c.beginPath();
  c.arc(x, y, Math.max(1, r), start, end);
  c.strokeStyle = color;
  c.lineWidth = lw;
  c.lineCap = 'round';
  c.stroke();
  c.restore();
}

function capsule(c, x, y, len, wide, rot, left, right, lw = 3) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.save();
  c.beginPath();
  rr(c, -len / 2, -wide / 2, len, wide, wide / 2);
  c.clip();
  c.fillStyle = left;
  c.fillRect(-len / 2, -wide / 2, len / 2, wide);
  c.fillStyle = right;
  c.fillRect(0, -wide / 2, len / 2, wide);
  c.restore();
  if (lw > 0) {
    line(c, [[0, -wide / 2], [0, wide / 2]], C.ink, lw);
    box(c, -len / 2, -wide / 2, len, wide, wide / 2, null, lw);
  }
  c.restore();
}

function pawPrint(c, x, y, s, color, alpha = 1) {
  c.save();
  c.globalAlpha = alpha;
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y + s * 0.32, s * 0.52, s * 0.42, 0, 0, TAU);
  c.fill();
  [[-0.62, -0.18], [-0.22, -0.5], [0.22, -0.5], [0.62, -0.18]].forEach(([dx, dy]) => {
    c.beginPath();
    c.ellipse(x + dx * s, y + dy * s, s * 0.2, s * 0.26, dx * 0.5, 0, TAU);
    c.fill();
  });
  c.restore();
}

function crossMark(c, x, y, s, color, lw = 6) {
  line(c, [[x - s, y - s], [x + s, y + s]], color, lw);
  line(c, [[x + s, y - s], [x - s, y + s]], color, lw);
}
return { TAU, shape, rr, box, dot, oval, line, text, roundedText, arrowGlyph, arrowBadge, heartPath, heart, star4, checkMark, targetRing, arc, capsule, pawPrint, crossMark };
})();
modules['cat'] = (() => {
const { C } = modules['palette'];
const { shape, rr, box, dot, oval, line, heart, capsule, pawPrint, crossMark, targetRing, TAU } = modules['art'];
const { lerp } = modules['micro-core'];

const DARK_LINE = 'rgba(30,41,59,0.5)';

function silhouettes(c, layout) {
  const w = layout.w;
  const list = layout.wide
    ? [['paw', 88, 170, 70, -0.3], ['paw', w - 86, 196, 58, 0.35], ['heart', 118, 512, 46, -0.2],
      ['heart', w - 104, 520, 38, 0.25], ['pill', 70, 360, 68, 0.55], ['pill', w - 74, 372, 58, -0.4],
      ['cat', 116, 96, 44, -0.12], ['paw', w - 186, 574, 52, 0.2], ['paw', 196, 578, 46, 0.1]]
    : [['paw', 44, 206, 42, -0.35], ['paw', 348, 604, 54, 0.4], ['heart', 352, 198, 24, -0.2],
      ['pill', 40, 622, 40, 0.6], ['paw', 350, 304, 32, 0.2], ['heart', 34, 594, 20, 0.3],
      ['cat', 350, 436, 28, 0.16], ['pill', 36, 350, 34, -0.5]];
  c.save();
  c.fillStyle = C.ink;
  c.globalAlpha = 0.06;
  list.forEach(([kind, x, y, s, rot]) => {
    if (kind === 'paw') pawPrint(c, x, y, s, C.ink, 0.06);
    if (kind === 'heart') heart(c, x, y, s, C.ink, 0);
    if (kind === 'pill') capsule(c, x, y, s, s * 0.42, rot, C.ink, C.ink, 0);
    if (kind === 'cat') {
      dot(c, x, y, s, C.ink, 0);
      shape(c, C.ink, () => {
        c.moveTo(x - s * 0.9, y - s * 0.3);
        c.lineTo(x - s * 0.66, y - s * 1.12);
        c.lineTo(x - s * 0.14, y - s * 0.84);
        c.moveTo(x + s * 0.9, y - s * 0.3);
        c.lineTo(x + s * 0.66, y - s * 1.12);
        c.lineTo(x + s * 0.14, y - s * 0.84);
        c.closePath();
      }, 0);
    }
  });
  c.restore();
}

function drawBed(c) {
  box(c, 26, 358, 338, 128, 28, 'rgba(30,41,59,0.08)', 0);
  box(c, 30, 344, 330, 136, 28, C.cream, 3.5);
  line(c, [[52, 462], [338, 462]], C.soft, 4);
  const g = c.createLinearGradient(0, 350, 0, 474);
  g.addColorStop(0, 'rgba(255,255,255,0.5)');
  g.addColorStop(1, 'rgba(203,233,225,0)');
  c.fillStyle = g;
  c.beginPath();
  rr(c, 34, 348, 322, 122, 24);
  c.fill();
}

function earPath(c, x, y, r, side) {
  c.moveTo(x + side * 0.86 * r, y - 0.3 * r);
  c.lineTo(x + side * 0.62 * r, y - 1.04 * r);
  c.lineTo(x + side * 0.16 * r, y - 0.76 * r);
  c.closePath();
}

function innerEar(c, x, y, r, side, fur) {
  const cx = x + side * 0.5467 * r;
  const cy = y - 0.7 * r;
  const pts = [[0.86, -0.3], [0.62, -1.04], [0.16, -0.76]].map(([px, py]) => {
    const px2 = x + side * px * r;
    const py2 = y + py * r;
    return [cx + (px2 - cx) * 0.52, cy + (py2 - cy) * 0.52];
  });
  shape(c, fur.ear, () => {
    c.moveTo(pts[0][0], pts[0][1]);
    c.lineTo(pts[1][0], pts[1][1]);
    c.lineTo(pts[2][0], pts[2][1]);
    c.closePath();
  }, 0);
}

function drawEar(c, x, y, r, side, fur, lw) {
  shape(c, fur.body, () => earPath(c, x, y, r, side), lw);
  innerEar(c, x, y, r, side, fur);
}

function lookOf(look) {
  if (typeof look === 'number') return { x: look, y: 0 };
  return look || { x: 0, y: 0 };
}

function drawEye(c, cx, cy, r, mood, look, side) {
  const lx = look.x * 0.17 * r;
  const ly = look.y * 0.13 * r;
  const ex = cx + lx;
  const ey = cy + ly;
  if (mood === 'happy') {
    c.save();
    c.beginPath();
    c.arc(cx, cy + 0.07 * r, 0.15 * r, Math.PI + 0.45, TAU - 0.45);
    c.strokeStyle = C.ink;
    c.lineWidth = Math.max(3.5, r * 0.065);
    c.lineCap = 'round';
    c.stroke();
    c.restore();
    return;
  }
  const big = mood === 'worry' ? 0.8 : 1;
  oval(c, ex, ey, 0.105 * r * big, 0.15 * r * big, C.ink, 0);
  dot(c, ex - 0.03 * r, ey - 0.05 * r, 0.04 * r, C.white, 0);
  if (mood === 'worry') {
    const inner = side > 0 ? -0.1 : 0.1;
    line(c, [[cx + inner * r, cy - 0.17 * r], [cx - inner * r, cy - 0.3 * r]], C.ink, Math.max(3, r * 0.055));
  }
  if (mood === 'away') {
    line(c, [[cx - 0.14 * r, cy - 0.12 * r], [cx + 0.14 * r, cy - 0.1 * r]], C.ink, Math.max(3, r * 0.055));
  }
}

function drawMouth(c, x, y, r, mouth) {
  if (mouth === 'none') return;
  const lw = Math.max(2.6, r * 0.052);
  if (mouth === 'worry') {
    oval(c, x, y + 0.36 * r, 0.085 * r, 0.105 * r, C.ink, 0);
    return;
  }
  line(c, [[x, y + 0.2 * r], [x, y + 0.27 * r]], C.ink, lw);
  const size = mouth === 'smile' ? 0.15 * r : 0.12 * r;
  [-1, 1].forEach((side) => {
    c.save();
    c.beginPath();
    c.arc(x + side * size, y + 0.26 * r, size, 0.12, Math.PI - 0.12);
    c.strokeStyle = C.ink;
    c.lineWidth = lw;
    c.lineCap = 'round';
    c.stroke();
    c.restore();
  });
}

function drawWhiskers(c, x, y, r) {
  [-1, 1].forEach((side) => {
    line(c, [[x + side * 0.62 * r, y + 0.16 * r], [x + side * 0.99 * r, y + 0.09 * r]], DARK_LINE, 2.2);
    line(c, [[x + side * 0.6 * r, y + 0.28 * r], [x + side * 0.96 * r, y + 0.36 * r]], DARK_LINE, 2.2);
  });
}

function catHead(c, o) {
  const { x, y, r, fur } = o;
  const mood = o.mood || 'idle';
  const look = lookOf(o.look);
  const ears = o.ears ?? 'small';
  const lw = Math.max(3, r * 0.055);
  if (ears === 'small') {
    drawEar(c, x, y, r, -1, fur, lw);
    drawEar(c, x, y, r, 1, fur, lw);
  }
  dot(c, x, y, r, fur.body, lw);
  if (o.stripes !== false) {
    [-1, 0, 1].forEach((i) => {
      line(c, [[x + i * 0.2 * r, y - 0.94 * r + Math.abs(i) * 0.07 * r], [x + i * 0.16 * r, y - 0.72 * r]], fur.stripe, Math.max(3.5, r * 0.07));
    });
  }
  oval(c, x, y + 0.235 * r, 0.4 * r, 0.29 * r, '#FFFDF8', 0);
  if (o.blush !== false) {
    oval(c, x - 0.58 * r, y + 0.22 * r, 0.14 * r, 0.085 * r, 'rgba(255,117,143,0.36)', 0);
    oval(c, x + 0.58 * r, y + 0.22 * r, 0.14 * r, 0.085 * r, 'rgba(255,117,143,0.36)', 0);
  }
  drawWhiskers(c, x, y, r);
  drawEye(c, x - 0.36 * r, y - 0.13 * r, r, mood, look, -1);
  drawEye(c, x + 0.36 * r, y - 0.13 * r, r, mood, look, 1);
  shape(c, C.pink, () => {
    c.moveTo(x - 0.11 * r, y + 0.07 * r);
    c.quadraticCurveTo(x, y - 0.01 * r, x + 0.11 * r, y + 0.07 * r);
    c.quadraticCurveTo(x + 0.04 * r, y + 0.2 * r, x, y + 0.2 * r);
    c.quadraticCurveTo(x - 0.04 * r, y + 0.2 * r, x - 0.11 * r, y + 0.07 * r);
    c.closePath();
  }, Math.max(2.2, r * 0.04));
  drawMouth(c, x, y, r, o.mouth || 'closed');
}

function catBody(c, o) {
  const { fur, x = 195, top = 238, bottom = 466, wide = 190 } = o;
  box(c, x - wide / 2, top, wide, bottom - top, wide * 0.42, fur.body, 3.5);
  c.save();
  c.globalAlpha = 0.7;
  oval(c, x, top + (bottom - top) * 0.6, wide * 0.26, (bottom - top) * 0.3, fur.shade, 0);
  c.restore();
}

function teamPaw(c, o) {
  const { x, fur, sleeve, y = 462, r = 22 } = o;
  box(c, x - r * 0.78, y - r * 0.2, r * 1.56, 92, r * 0.5, sleeve, 3.5);
  dot(c, x, y - r * 0.15, r, fur.body, 3.5);
  [-0.3, 0.3].forEach((dx) => {
    line(c, [[x + dx * r * 0.7, y - r * 0.42], [x + dx * r * 0.55, y - r * 0.08]], C.ink, 2.4);
  });
}

function handPointer(c, x, y, o = {}) {
  const scale = o.scale || 1;
  const press = o.press || 0;
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.rotate(-0.2);
  shape(c, C.white, () => rr(c, -8, -2 + press * 6, 16, 44, 8), 3.2);
  shape(c, C.white, () => rr(c, -15, 24 + press * 6, 31, 32, 14), 3.2);
  line(c, [[-4, 34 + press * 6], [-4, 44 + press * 6]], DARK_LINE, 2.4);
  line(c, [[4, 34 + press * 6], [4, 44 + press * 6]], DARK_LINE, 2.4);
  c.restore();
}

function hintOn(c, x, y, clock, o = {}) {
  if (o.hide) return;
  const bob = Math.sin(clock / 150);
  const phase = (clock % 800) / 800;
  c.save();
  c.globalAlpha = (1 - phase) * 0.65;
  targetRing(c, x, y, 12 + phase * 34, o.ring || C.ink, [1, 0], 3);
  c.restore();
  handPointer(c, x + 17, y + 17 + bob * 5, { press: Math.max(0, -bob), scale: o.scale || 1 });
}

function hintPath(c, from, to, clock, o = {}) {
  if (o.hide) return;
  const k = (Math.sin(clock / 520 - Math.PI / 2) + 1) / 2;
  const x = lerp(from.x, to.x, k);
  const y = lerp(from.y, to.y, k);
  if (o.trail !== false) {
    c.save();
    c.globalAlpha = 0.75;
    line(c, [[from.x, from.y], [to.x, to.y]], o.ring || C.white, 4, [8, 8]);
    c.restore();
  }
  if (o.dots !== false) {
    dot(c, from.x, from.y, 5, C.white, 2.5);
  }
  handPointer(c, x + 12, y + 12, { scale: o.scale || 1 });
}

function hintCircle(c, cx, cy, radius, clock, o = {}) {
  if (o.hide) return;
  const ang = clock / 240;
  const x = cx + Math.cos(ang) * radius;
  const y = cy + Math.sin(ang) * radius;
  c.save();
  c.globalAlpha = 0.7;
  targetRing(c, cx, cy, radius, o.ring || C.white, [6, 8], 3);
  c.restore();
  dot(c, x, y, 11, C.white, 3);
  handPointer(c, x + 12, y + 12, { scale: o.scale || 0.9 });
}
return { silhouettes, drawBed, catHead, catBody, teamPaw, handPointer, hintOn, hintPath, hintCircle };
})();
modules['cover'] = (() => {
const { FURS } = modules['micro-core'];
const { C } = modules['palette'];
const { box, dot, line, capsule, star4, shape, crossMark } = modules['art'];
const { catBody, catHead, drawBed } = modules['cat'];

const PATIENT = FURS[1];
const VET_BLUE = FURS[2];
const VET_GREEN = FURS[4];

function vet(c, x, fur, sleeve, look) {
  box(c, x - 46, 228, 92, 142, 38, sleeve, 3.5);
  catHead(c, { x, y: 184, r: 44, fur, mood: 'idle', look, mouth: 'smile' });
}

function stethoscope(c) {
  line(c, [[64, 232], [76, 266], [94, 290], [112, 298]], C.ink, 5);
  dot(c, 114, 300, 11, '#DCE4EE', 3);
  dot(c, 114, 300, 4.5, C.ink, 0);
}

function surgicalCap(c, x, y, r) {
  shape(c, C.green, () => {
    c.moveTo(x - 0.76 * r, y - 0.5 * r);
    c.quadraticCurveTo(x - 0.74 * r, y - 1.2 * r, x, y - 1.2 * r);
    c.quadraticCurveTo(x + 0.74 * r, y - 1.2 * r, x + 0.76 * r, y - 0.5 * r);
    c.quadraticCurveTo(x, y - 0.74 * r, x - 0.76 * r, y - 0.5 * r);
    c.closePath();
  }, 3.5);
  crossMark(c, x, y - 0.88 * r, 0.12 * r, C.white, 4.5);
}

function chart(c) {
  c.save();
  c.translate(195, 360);
  c.rotate(-0.05);
  const shadow = 'rgba(30,41,59,0.12)';
  box(c, -82, -42, 172, 92, 10, shadow, 0);
  box(c, -86, -47, 172, 92, 10, C.white, 3);
  line(c, [[-62, -27], [34, -27]], C.soft, 5);
  dot(c, 55, -27, 8, C.pink, 2.5);
  line(c, [[-62, -8], [18, -8]], C.soft, 4);
  line(c, [[-62, 8], [4, 8]], C.soft, 4);
  line(c, [[-62, 24], [26, 24]], C.soft, 4);
  capsule(c, 42, 14, 42, 21, 0.5, C.pink, C.white, 3);
  star4(c, 68, -6, 10, C.yellow, 2.2);
  star4(c, 20, 0, 6, C.yellow, 2);
  line(c, [[24, 22], [16, 32]], C.ink, 2.6);
  line(c, [[38, 30], [34, 42]], C.ink, 2.6);
  c.restore();
}

function drawCover(c, clock = 0) {
  const bob = Math.sin(clock / 420) * 2.5;
  vet(c, 84, VET_BLUE, C.blue, { x: 0.85, y: 0.55 });
  stethoscope(c);
  vet(c, 306, VET_GREEN, C.green, { x: -0.85, y: 0.55 });
  surgicalCap(c, 306, 184 + bob * 0.3, 44);
  drawBed(c);
  catBody(c, { fur: PATIENT, x: 195, top: 286, bottom: 422, wide: 116 });
  catHead(c, { x: 195, y: 252 + bob * 0.4, r: 50, fur: PATIENT, mood: 'away', look: { x: 0.95, y: 0.08 }, mouth: 'closed' });
  chart(c);
  star4(c, 136, 316, 7, C.yellow, 2);
}
return { drawCover };
})();
modules['scene-kit'] = (() => {
const { FURS } = modules['micro-core'];
const { C, font } = modules['palette'];
const { box, dot, heart, star4, text, checkMark, TAU } = modules['art'];
const { catBody, catHead, drawBed, teamPaw } = modules['cat'];

const TEAM = FURS[0];
const CHIP = {
  done: { fill: C.green, ink: '#1B6E4B' },
  now: { fill: C.yellow, ink: C.ink },
  next: { fill: C.white, ink: '#5B6B7C' },
};

function moodOf(s, fallback = 'idle') {
  if (s.outcome === 'win') return 'happy';
  if (s.outcome === 'lose') return 'worry';
  return fallback;
}

function mouthOf(s) {
  if (s.outcome === 'win') return 'smile';
  return s.outcome === 'lose' ? 'worry' : 'closed';
}

function drawTeam(c, y = 482) {
  teamPaw(c, { x: 40, y, fur: TEAM, sleeve: C.blue, r: 17 });
  teamPaw(c, { x: 350, y, fur: TEAM, sleeve: C.green, r: 17 });
}

function drawPatient(c, s, { body, head }) {
  drawBed(c);
  catBody(c, { fur: s.fur, x: 195, ...body });
  catHead(c, { x: 195, fur: s.fur, mood: moodOf(s), mouth: mouthOf(s), ...head });
}

function doneMark(c, x, y, r = 15) {
  dot(c, x, y, r, C.green, 2.8);
  checkMark(c, x, y, r * 0.8, C.white, 4.5);
}

function confetti(c, now, pts) {
  pts.forEach(([x, y, color], i) => {
    const k = (now / 1100 + i * 0.29) % 1;
    const size = Math.sin(k * Math.PI) * 11 + 2;
    star4(c, x + Math.sin(now / 480 + i * 1.7) * 7, y - k * 24, size, color, 2);
  });
}

function winBurst(c, now) {
  const list = [[64, 110, C.yellow], [330, 96, C.pink], [78, 200, C.pink], [320, 206, C.yellow], [195, 62, C.yellow]];
  confetti(c, now, list);
  [0, 1, 2].forEach((i) => {
    const k = (now / 1400 + i * 0.33) % 1;
    c.save();
    c.globalAlpha = 1 - k;
    heart(c, 118 + i * 78, 118 - k * 46, 13 + (i % 2) * 3, C.pink, 2.5);
    c.restore();
  });
}

function stepChip(c, item, i, order, { x, y }) {
  const look = order < 0 ? CHIP.done : order === 0 ? CHIP.now : CHIP.next;
  dot(c, x + 14, y, 13, look.fill, 3);
  if (order < 0) checkMark(c, x + 14, y, 10, C.white, 4);
  else text(c, String(i + 1), x + 14, y + 1, 15);
  text(c, item, x + 31, y + 1, 14, { fill: look.ink, align: 'left' });
}

function stepChips(c, items, active, y) {
  const w = 78;
  const gap = 8;
  const total = items.length * w + (items.length - 1) * gap;
  const x0 = 195 - total / 2;
  items.forEach((item, i) => stepChip(c, item, i, i - active, { x: x0 + i * (w + gap), y }));
}

function pulseRing(c, x, y, r, now, color = C.white) {
  const k = (now % 900) / 900;
  c.save();
  c.globalAlpha = 1 - k;
  c.beginPath();
  c.arc(x, y, r + k * 14, 0, TAU);
  c.strokeStyle = color;
  c.lineWidth = 4;
  c.stroke();
  c.restore();
}

function chip(c, x, y, label, fill = C.white) {
  c.save();
  font(c, 14, 900);
  const w = Math.max(46, c.measureText(label).width + 24);
  const h = 27;
  box(c, x - w / 2, y - h / 2, w, h, 14, fill, 2.8);
  text(c, label, x, y + 0.5, 14, { fill: C.ink });
  c.restore();
}

function stepBadge(c, x, y, n, fill = C.white) {
  dot(c, x, y, 12, fill, 2.8);
  text(c, String(n), x, y + 1, 13, { fill: C.ink });
}
return { moodOf, mouthOf, drawTeam, drawPatient, doneMark, confetti, winBurst, stepChips, pulseRing, chip, stepBadge };
})();
modules['scenes-a'] = (() => {
const { C } = modules['palette'];
const { box, dot, oval, line, text, heart, shape, arrowBadge, targetRing, checkMark, arc, capsule, arrowGlyph, TAU } = modules['art'];
const { catBody, catHead, drawBed, hintOn, hintPath } = modules['cat'];
const { moodOf, mouthOf, drawTeam, drawPatient, doneMark, pulseRing, chip, stepChips, stepBadge } = modules['scene-kit'];
const { clamp } = modules['micro-core'];
const { PUR } = modules['micro-purrito'];
const { TEMP, activeDisc } = modules['micro-temperatura'];
const { PILL, mouthOpen } = modules['micro-pastilla'];
const { AUSC } = modules['micro-auscultar'];

const TOP = -Math.PI / 2;
const FAINT = 'rgba(30,41,59,0.4)';

const FLAP = {
  right: { x: 40, y: 262, w: 108, h: 188 },
  left: { x: 242, y: 262, w: 108, h: 188 },
  up: { x: 84, y: 420, w: 222, h: 74 },
};

const FOLDED = {
  right: [[62, 262], [232, 276], [176, 450], [62, 450]],
  left: [[328, 262], [158, 276], [214, 450], [328, 450]],
  up: [[84, 366], [306, 366], [320, 450], [70, 450]],
};

function dashBox(c, r, fill, stroke) {
  c.save();
  c.setLineDash([9, 8]);
  box(c, r.x, r.y, r.w, r.h, 19, fill, 3, stroke);
  c.restore();
}

function foldTarget(fold) {
  return { x: fold.from.x + fold.dx * PUR.advance, y: fold.from.y + fold.dy * PUR.advance };
}

function dragDistance(s, fold, pointer) {
  if (!s.drag || !pointer) return 0;
  const along = (pointer.x - s.drag.ox) * fold.dx + (pointer.y - s.drag.oy) * fold.dy;
  return clamp(along, 0, PUR.advance);
}

function drawFolded(c, name) {
  const [first, ...rest] = FOLDED[name];
  shape(c, '#F1F9F7', () => {
    c.moveTo(first[0], first[1]);
    rest.forEach(([x, y]) => c.lineTo(x, y));
    c.closePath();
  }, 3.5);
}

function drawNextFold(c, name, number) {
  dashBox(c, FLAP[name], 'rgba(255,255,255,0.55)', FAINT);
  stepBadge(c, PUR.folds[name].from.x, PUR.folds[name].from.y, number, C.cream);
}

function drawActiveFold(c, v, name) {
  const s = v.micro;
  const fold = PUR.folds[name];
  const target = foldTarget(fold);
  const slide = dragDistance(s, fold, v.pointer);
  const flap = FLAP[name];
  const bob = s.drag ? 0 : Math.sin(v.clock / 150) * 3;
  const ox = fold.dx * (slide + bob);
  const oy = fold.dy * (slide + bob);
  box(c, flap.x + ox, flap.y + oy, flap.w, flap.h, 19, C.white, 3.5);
  box(c, flap.x + ox + 10, flap.y + oy + 10, flap.w - 20, flap.h - 20, 12, 'rgba(255,214,92,0.28)', 0);
  targetRing(c, target.x, target.y, 28, C.ink, [6, 6], 3);
  arrowBadge(c, fold.from.x + ox, fold.from.y + oy, fold.arrow, { r: 26 });
  if (v.hint && !s.drag) hintPath(c, fold.from, target, v.clock, { ring: C.ink, dots: false });
}

function drawPurrito(c, v) {
  const s = v.micro;
  drawBed(c);
  box(c, 48, 250, 294, 212, 24, C.white, 3.5);
  line(c, [[70, 440], [320, 440]], C.blue, 4);
  catBody(c, { fur: s.fur, x: 195, top: 206, bottom: 446, wide: 156 });
  const folded = s.outcome === 'win' ? ['up', 'right', 'left'] : s.list.slice(0, s.done);
  folded.forEach((name) => drawFolded(c, name));
  s.list.forEach((name, i) => {
    if (i > s.done) drawNextFold(c, name, i + 1);
  });
  catHead(c, { x: 195, y: 162, r: 78, fur: s.fur, mood: moodOf(s), look: { x: 0, y: 0.5 }, mouth: mouthOf(s) });
  if (s.done < s.list.length) drawActiveFold(c, v, s.list[s.done]);
  if (s.list.length > 1) stepRow(c, s.list.length, s.done);
  drawTeam(c, 498);
}

function stepRow(c, total, done, y = 34) {
  for (let i = 0; i < total; i += 1) {
    const x = 195 + (i - (total - 1) / 2) * 46;
    if (i < done) doneMark(c, x, y, 13);
    else stepBadge(c, x, y, i + 1, i === done ? C.yellow : C.white);
  }
}

function drawDisc(c, spot, order, clock) {
  if (order < 0) {
    doneMark(c, spot.x, spot.y, 24);
    return;
  }
  dot(c, spot.x, spot.y, TEMP.discR, 'rgba(255,255,255,0.85)', 0);
  targetRing(c, spot.x, spot.y, TEMP.discR, order === 0 ? C.ink : FAINT, [8, 7], 4);
  if (order === 0) pulseRing(c, spot.x, spot.y, TEMP.discR, clock, C.yellow);
  else stepBadge(c, spot.x, spot.y, 2);
}

function drawPower(c, on, clock) {
  const { x, y, r } = TEMP.power;
  dot(c, x, y, r, on ? C.green : C.yellow, 3.5);
  if (!on) pulseRing(c, x, y, r, clock, C.yellow);
  arc(c, x, y, 17, TOP + 0.62, TOP + TAU - 0.62, C.ink, 6);
  line(c, [[x, y - 20], [x, y - 2]], C.ink, 6);
  if (on) doneMark(c, x + 30, y - 30, 12);
}

function drawThermometer(c, spot, reading) {
  c.save();
  c.translate(spot.x, spot.y);
  c.rotate(0.5);
  box(c, -10, -96, 20, 100, 10, C.white, 3);
  const mercury = 14 + reading * 66;
  box(c, -4, -mercury, 8, mercury, 4, C.pink, 0);
  dot(c, 0, 4, 16, C.white, 3);
  dot(c, 0, 4, 10, C.pink, 0);
  c.restore();
}

function drawReading(c, s, disc) {
  const spot = { x: disc.x, y: disc.y - 104 };
  const frac = clamp(s.progress / s.need, 0, 1);
  dot(c, spot.x, spot.y, 27, C.white, 3);
  arc(c, spot.x, spot.y, 19, TOP, TOP + TAU, C.soft, 9);
  if (frac > 0) arc(c, spot.x, spot.y, 19, TOP, TOP + TAU * frac, C.green, 9);
}

function drawTemp(c, v) {
  const s = v.micro;
  const disc = activeDisc(s);
  const total = clamp((s.reading + s.progress / s.need) / s.total, 0, 1);
  drawPatient(c, s, {
    body: { top: 226, bottom: 452, wide: 236 },
    head: { y: 132, r: 74, look: { x: (disc.x - 195) / 150, y: 0.6 } },
  });
  s.discs.slice(0, s.total).forEach((spot, i) => drawDisc(c, spot, i - s.reading, v.clock));
  if (s.level >= 2) drawPower(c, s.powered, v.clock);
  if (!s.outcome) {
    drawThermometer(c, disc, total);
    drawReading(c, s, disc);
  }
  const spot = s.powered ? disc : TEMP.power;
  if (v.hint && !s.held && !s.outcome) hintOn(c, spot.x, spot.y, v.clock);
  if (s.bipAt >= 0 && (s.outcome || s.t - s.bipAt < 650)) chip(c, 195, 226, '¡Bip!', C.yellow);
  if (s.total > 1) stepRow(c, s.total, s.reading);
  drawTeam(c, 492);
}

function pillIcon(c, x, y, rot = 0, scale = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(scale, scale);
  capsule(c, 0, 0, 44, 21, 0, C.pink, C.white, 3);
  c.restore();
}

const PILL_STEPS = { 1: ['mouth'], 2: ['mouth', 'premio'], 3: ['mouth', 'cheek', 'premio'] };
const PILL_LABELS = { mouth: 'Boca', cheek: 'Mejilla', premio: 'Premio' };

function drawTreat(c, live, clock) {
  const { x, y, r } = PILL.premio;
  c.save();
  c.globalAlpha = live ? 1 : 0.5;
  if (live) pulseRing(c, x, y, r, clock, C.yellow);
  dot(c, x, y, r - 4, live ? C.yellow : C.white, 3.5);
  oval(c, x - 3, y, 17, 10, C.gold, 2.6);
  shape(c, C.gold, () => {
    c.moveTo(x + 12, y);
    c.lineTo(x + 24, y - 9);
    c.lineTo(x + 24, y + 9);
    c.closePath();
  }, 2.6);
  dot(c, x - 11, y - 2, 2.4, C.ink, 0);
  c.restore();
}

function drawOpenMouth(c, s, clock, hint) {
  const { x, y } = PILL.mouth;
  const local = (s.t - s.cycleAt) % PILL.period;
  const left = 1 - clamp((local - PILL.closed) / (PILL.period - PILL.closed), 0, 1);
  oval(c, x, y, 40, 34, '#3B2B36', 3.5);
  oval(c, x, y + 16, 25, 13, C.pink, 2.5);
  arc(c, x, y, 56, TOP, TOP + TAU * left, C.yellow, 8);
  if (hint) hintOn(c, x, y, clock, { ring: C.white });
}

function drawMouthZone(c, v) {
  const s = v.micro;
  const { x, y } = PILL.mouth;
  if (s.state === 'mouth' && !s.outcome && mouthOpen(s)) {
    drawOpenMouth(c, s, v.clock, v.hint);
    return;
  }
  if (s.state === 'mouth' && !s.outcome) targetRing(c, x, y, 56, FAINT, [9, 8], 4);
  line(c, [[x - 20, y], [x - 8, y + 7], [x, y], [x + 8, y + 7], [x + 20, y]], C.ink, 4);
}

function drawCheek(c, v) {
  const s = v.micro;
  const cheek = PILL.cheeks[s.side];
  const { x, y, r } = cheek;
  if (s.state === 'mouth') {
    targetRing(c, x, y, r, FAINT, [6, 8], 3);
    return;
  }
  if (s.state !== 'cheek') return;
  oval(c, x, y, r + 4, r, s.fur.body, 3.5);
  pillIcon(c, x, y, s.side === 'left' ? -0.5 : 0.5, 0.95);
  pulseRing(c, x, y, r, v.clock, C.yellow);
  if (v.hint) hintOn(c, x, y, v.clock);
}

function drawLoosePill(c, s) {
  if (s.state !== 'mouth' || s.outcome === 'win') return;
  const from = PILL.mouth;
  const k = s.spat ? clamp((s.t - s.spatAt) / 450, 0, 1) : 1;
  const x = from.x + (300 - from.x) * k;
  const y = from.y + (446 - from.y) * k - Math.sin(k * Math.PI) * 50;
  pillIcon(c, x, y, k * 6);
}

function drawDeadline(c, s) {
  if (s.state === 'mouth' || s.outcome) return;
  const left = clamp((s.deadline - s.t) / PILL.premioMs[s.level], 0, 1);
  box(c, 60, 48, 270, 16, 8, C.white, 3);
  box(c, 64, 52, 262 * left, 8, 4, left > 0.35 ? C.green : '#F59E0B', 0);
}

function drawPill(c, v) {
  const s = v.micro;
  drawPatient(c, s, {
    body: { top: 340, bottom: 456, wide: 220 },
    head: { y: 262, r: 118, look: s.state === 'premio' ? { x: 0.8, y: -0.6 } : { x: 0, y: 0.8 }, mouth: 'none' },
  });
  drawMouthZone(c, v);
  if (s.level === 3) drawCheek(c, v);
  drawLoosePill(c, s);
  const live = s.state === 'premio' && !s.outcome;
  if (s.level > 1) drawTreat(c, live, v.clock);
  if (live && v.hint) hintOn(c, PILL.premio.x, PILL.premio.y, v.clock);
  drawDeadline(c, s);
  const steps = PILL_STEPS[s.level];
  const active = s.outcome === 'win' ? steps.length : steps.indexOf(s.state);
  if (steps.length > 1) stepChips(c, steps.map((name) => PILL_LABELS[name]), active, 24);
  drawTeam(c, 492);
}

function drawTap(c, on, clock) {
  const { x, y, r } = AUSC.tap;
  dot(c, x, y, r - 4, on ? C.green : C.yellow, 3.5);
  if (on) {
    checkMark(c, x, y, 20, C.white, 7);
    return;
  }
  pulseRing(c, x, y, r, clock, C.yellow);
  shape(c, C.white, () => {
    c.moveTo(x, y - 24);
    c.bezierCurveTo(x + 24, y + 4, x + 14, y + 20, x, y + 20);
    c.bezierCurveTo(x - 14, y + 20, x - 24, y + 4, x, y - 24);
    c.closePath();
  }, 3.2);
}

function drawFocus(c, s, x, order, clock) {
  const y = AUSC.railY;
  if (order < 0) {
    doneMark(c, x, y);
    return;
  }
  dot(c, x, y, AUSC.magnet, 'rgba(255,255,255,0.75)', 0);
  targetRing(c, x, y, AUSC.magnet, order ? FAINT : C.ink, [8, 7], 4);
  heart(c, x, y, order ? 13 : 17 * (1 + 0.16 * Math.sin(clock / 90)), order ? C.rose : C.pink, 3);
}

function drawPurr(c, x, clock) {
  const wobble = Math.sin(clock / 45) * 2;
  oval(c, x + wobble, AUSC.railY, 58, 32, C.lav, 3);
  text(c, 'PRRR', x + wobble, AUSC.railY + 1, 22);
  [-1, 1].forEach((side) => {
    const mid = side > 0 ? 0 : Math.PI;
    arc(c, x + side * 54, AUSC.railY, 18, mid - 0.7, mid + 0.7, C.lavLine, 4);
  });
}

function drawInstrument(c, x) {
  c.save();
  c.beginPath();
  c.moveTo(x, AUSC.railY + 24);
  c.quadraticCurveTo(x + 10, 420, x < 195 ? 40 : 350, 490);
  c.strokeStyle = C.ink;
  c.lineWidth = 7;
  c.stroke();
  c.restore();
  dot(c, x, AUSC.railY, 27, 'rgba(232,238,246,0.72)', 4);
  dot(c, x, AUSC.railY, 9, null, 3);
  dot(c, x, AUSC.fingerY + 6, 17, C.blue, 3.5);
}

function drawAuscHint(c, v, target) {
  const s = v.micro;
  const y = AUSC.fingerY + 6;
  if (!s.silenced) hintOn(c, AUSC.tap.x, AUSC.tap.y, v.clock);
  else if (!s.drag && Math.abs(s.x - target) > AUSC.magnet) hintPath(c, { x: s.x, y }, { x: target, y }, v.clock, { ring: C.ink });
}

function drawAuscKeys(c, s, target) {
  const toLeft = target < s.x;
  const x = clamp(s.x + (toLeft ? -44 : 44), 20, 370);
  arrowGlyph(c, x, AUSC.fingerY + 40, 26, toLeft ? 'left' : 'right', C.ink);
}

function drawAusc(c, v) {
  const s = v.micro;
  const target = s.foci[Math.min(s.focus, s.foci.length - 1)];
  drawPatient(c, s, {
    body: { top: 206, bottom: 456, wide: 270 },
    head: { y: s.level > 1 ? 156 : 132, r: 72, look: { x: (s.x - 195) / 170, y: 0.7 }, stripes: s.level < 2 },
  });
  s.foci.forEach((x, i) => drawFocus(c, s, x, i - s.focus, v.clock));
  if (!s.silenced) drawPurr(c, target, v.clock);
  if (s.level > 1) drawTap(c, s.silenced, v.clock);
  drawInstrument(c, s.x);
  if (s.progress > 0 && !s.outcome) arc(c, target, AUSC.railY, 48, TOP, TOP + TAU * clamp(s.progress / s.need, 0, 1), C.green, 9);
  if (s.outcome) return;
  if (v.device === 'key' && s.silenced) drawAuscKeys(c, s, target);
  if (v.hint) drawAuscHint(c, v, target);
}
return { drawPurrito, drawTemp, drawPill, drawAusc };
})();
modules['scenes-b'] = (() => {
const { C } = modules['palette'];
const { box, dot, oval, line, text, heart, shape, arrowGlyph, targetRing, checkMark, arc, crossMark, TAU } = modules['art'];
const { catBody, catHead, drawBed, hintOn, hintPath, hintCircle } = modules['cat'];
const { moodOf, mouthOf, doneMark, drawTeam, drawPatient, pulseRing, chip, stepBadge } = modules['scene-kit'];
const { clamp } = modules['micro-core'];
const { EAR, currentStain } = modules['micro-orejitas'];
const { currentPair } = modules['micro-sutura'];
const { PULSE, litButton } = modules['micro-frecuencia'];
const { UI } = modules['copy'];

const TOP = -Math.PI / 2;
const FAINT = 'rgba(30,41,59,0.38)';

function thread(c, a, b, sag, color, lw) {
  c.save();
  c.beginPath();
  c.moveTo(a.x, a.y);
  if (sag) c.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + sag, b.x, b.y);
  else c.lineTo(b.x, b.y);
  c.strokeStyle = color;
  c.lineWidth = lw;
  c.lineCap = 'round';
  c.stroke();
  c.restore();
}

function bow(c, mx, my) {
  dot(c, mx - 10, my, 7.5, C.thread, 2.6);
  dot(c, mx + 10, my, 7.5, C.thread, 2.6);
  dot(c, mx, my, 5, C.white, 2.6);
}

function drawPairClosed(c, pair) {
  thread(c, pair.a, pair.b, 14, C.ink, 9);
  thread(c, pair.a, pair.b, 14, C.thread, 5);
  const mx = (pair.a.x + pair.b.x) / 2;
  const my = (pair.a.y + pair.b.y) / 2 + 7;
  bow(c, mx, my);
}

function drawPairActive(c, v, pair) {
  const s = v.micro;
  const live = !s.outcome ? (s.stroke ? v.pointer : s.keyArmed ? { x: (pair.a.x + pair.b.x) / 2, y: pair.a.y } : null) : null;
  if (live) {
    thread(c, pair.a, live, 0, C.ink, 9);
    thread(c, pair.a, live, 0, C.thread, 5);
  }
  targetRing(c, pair.b.x, pair.b.y, 23, C.ink, [6, 6], 3.5);
  if (!s.outcome) pulseRing(c, pair.b.x, pair.b.y, 23, v.clock, C.yellow);
  dot(c, pair.b.x, pair.b.y, 20, C.white, 3.2);
  text(c, 'B', pair.b.x, pair.b.y + 1, 18);
  pulseRing(c, pair.a.x, pair.a.y, 20, v.clock, C.white);
  dot(c, pair.a.x, pair.a.y, 20, C.yellow, 3.2);
  text(c, 'A', pair.a.x, pair.a.y + 1, 18);
}

function drawPairFuture(c, pair, n) {
  line(c, [[pair.a.x, pair.a.y], [pair.b.x, pair.b.y]], FAINT, 4, [7, 8]);
  targetRing(c, pair.a.x, pair.a.y, 20, FAINT, [6, 6], 3.5);
  targetRing(c, pair.b.x, pair.b.y, 20, FAINT, [6, 6], 3.5);
  stepBadge(c, (pair.a.x + pair.b.x) / 2, pair.a.y, n, C.cream);
}

function cloth(c) {
  c.save();
  c.setLineDash([9, 9]);
  line(c, [[50, 196], [50, 400]], C.lavLine, 3.5);
  line(c, [[340, 196], [340, 400]], C.lavLine, 3.5);
  c.restore();
}

function drawSutura(c, v) {
  const s = v.micro;
  drawBed(c);
  box(c, 34, 170, 322, 250, 34, C.lav, 3.5);
  cloth(c);
  catHead(c, { x: 195, y: 104, r: 62, fur: s.fur, mood: moodOf(s), look: { x: 0, y: 0.7 }, mouth: mouthOf(s) });
  s.pairs.forEach((pair, i) => {
    if (i < s.done) drawPairClosed(c, pair);
    else if (i === s.done) drawPairActive(c, v, pair);
    else drawPairFuture(c, pair, i - s.done + 1);
  });
  if (!s.outcome && v.hint && !s.stroke && s.lockId === undefined) {
    const pair = currentPair(s);
    if (v.device === 'key') hintOn(c, s.keyArmed ? pair.b.x : pair.a.x, pair.a.y, v.clock);
    else hintPath(c, pair.a, pair.b, v.clock, { ring: C.ink });
  }
  drawTeam(c, 500);
}

const ORE = { x: 195, y: 330, r: 104 };

function bigEar(c, side, fur) {
  const { x, y, r } = ORE;
  const bx = x + side * 0.86 * r;
  const by = y - 0.3 * r;
  const tx = x + side * 0.74 * r;
  const ty = y - 1.56 * r;
  const ix = x + side * 0.16 * r;
  const iy = y - 0.76 * r;
  shape(c, fur.body, () => {
    c.moveTo(bx, by);
    c.lineTo(tx, ty);
    c.lineTo(ix, iy);
    c.closePath();
  }, 3.5);
  const cx = (bx + tx + ix) / 3;
  const cy = (by + ty + iy) / 3;
  const shrink = (px, py) => [cx + (px - cx) * 0.5, cy + (py - cy) * 0.5];
  shape(c, fur.ear, () => {
    const p0 = shrink(bx, by);
    const p1 = shrink(tx, ty);
    const p2 = shrink(ix, iy);
    c.moveTo(p0[0], p0[1]);
    c.lineTo(p1[0], p1[1]);
    c.lineTo(p2[0], p2[1]);
    c.closePath();
  }, 0);
}

function smudges(c, x, y, k) {
  if (k <= 0.02) return;
  c.save();
  c.globalAlpha = 0.25 + 0.75 * k;
  const r = 17 + 6 * k;
  oval(c, x - 8, y + 4, r, r * 0.72, C.smudge, 0, C.ink, -0.4);
  oval(c, x + 10, y + 8, r * 0.8, r * 0.6, C.smudge, 0, C.ink, 0.3);
  oval(c, x + 2, y - 8, r * 0.7, r * 0.55, C.smudge, 0, C.ink, 0.1);
  c.restore();
}

function foldPatch(c, s, k) {
  const { x, y } = EAR.fold;
  oval(c, x, y, 34, 24, s.fur.shade, 3.2);
  line(c, [[x - 22, y + 6], [x, y - 8], [x + 22, y + 6]], C.ink, 3.2);
  smudges(c, x, y, k);
}

function bubbles(c, x, y, clock) {
  for (let i = 0; i < 4; i += 1) {
    const a = clock / 520 + i * 1.7;
    const rad = 20 + ((i * 13 + clock / 90) % 28);
    dot(c, x + Math.cos(a) * rad, y + Math.sin(a) * rad, 4 + (i % 2) * 2, 'rgba(255,255,255,0.9)', 2);
  }
}

function drawStainActive(c, v, stain) {
  const s = v.micro;
  const progress = clamp(s.angle / EAR.need, 0, 1);
  const remain = 1 - progress;
  if (stain.kind === 'fold') foldPatch(c, s, remain);
  else smudges(c, stain.x, stain.y, remain);
  targetRing(c, stain.x, stain.y, 42, C.ink, [8, 7], 4);
  arc(c, stain.x, stain.y, 34, TOP, TOP + TAU, 'rgba(255,255,255,0.7)', 9);
  if (progress > 0) arc(c, stain.x, stain.y, 34, TOP, TOP + TAU * progress, C.green, 9);
  if (!s.outcome) bubbles(c, stain.x, stain.y, v.clock);
}

function drawStainDone(c, v, stain, i) {
  const s = v.micro;
  if (i === s.cleaned - 1 && s.cleanAt >= 0 && s.t - s.cleanAt < 420) pulseRing(c, stain.x, stain.y, 26, v.clock, C.yellow);
  doneMark(c, stain.x, stain.y, 14);
}

function drawStainNext(c, stain, n) {
  targetRing(c, stain.x, stain.y, 42, FAINT, [8, 7], 3.5);
  stepBadge(c, stain.x, stain.y, n, C.cream);
}

function drawEarKeys(c, stain, s) {
  const y = Math.min(466, stain.y + 72);
  const next = s.keyLast === 'left' ? 'right' : 'left';
  ['left', 'right'].forEach((dir) => {
    const x = stain.x + (dir === 'left' ? -40 : 40);
    const hot = dir === next;
    if (hot) pulseRing(c, x, y, 22, s.t, C.yellow);
    dot(c, x, y, 22, hot ? C.yellow : C.cream, 3);
    arrowGlyph(c, x, y, 22, dir, hot ? C.ink : FAINT);
  });
}

function drawOrejas(c, v) {
  const s = v.micro;
  const stain = currentStain(s);
  drawBed(c);
  catBody(c, { fur: s.fur, x: ORE.x, top: 350, bottom: 456, wide: 256 });
  bigEar(c, -1, s.fur);
  bigEar(c, 1, s.fur);
  catHead(c, {
    x: ORE.x,
    y: ORE.y,
    r: ORE.r,
    fur: s.fur,
    ears: 'none',
    mood: moodOf(s),
    mouth: mouthOf(s),
    look: { x: clamp((stain.x - ORE.x) / 150, -1, 1), y: clamp((stain.y - ORE.y) / 140, -1, 1) },
  });
  s.stains.forEach((spot, i) => {
    if (i < s.index) drawStainDone(c, v, spot, i);
    else if (i === s.index) drawStainActive(c, v, spot);
    else drawStainNext(c, spot, i - s.index + 1);
  });
  if (!s.outcome) {
    if (v.device === 'key') drawEarKeys(c, stain, s);
    else if (v.hint && !s.drag && s.lockId === undefined) hintCircle(c, stain.x, stain.y, 36, v.clock, { ring: C.ink });
  }
  drawTeam(c, 500);
}

const HEART = { x: 195, y: 262 };
const PANEL = { x: 52, y: 336, w: 286, h: 132 };
const DOT_Y = 322;

function targetBeat(s) {
  const i = s.marked.findIndex((m, j) => !m && PULSE.beats[j] + PULSE.window >= s.t);
  if (i >= 0) return i;
  return s.marked.findIndex((m) => !m);
}

function pulseState(s) {
  const idx = targetBeat(s);
  if (idx < 0 || s.outcome) return { idx, k: 0, win: false, beat: 0 };
  const beat = PULSE.beats[idx];
  const win = Math.abs(s.t - beat) <= PULSE.window;
  const k = clamp((s.t - (beat - PULSE.window)) / PULSE.window, 0, 1);
  return { idx, k, win, beat };
}

function drawBeatDots(c, s, clock) {
  const idx = targetBeat(s);
  PULSE.beats.forEach((_, i) => {
    const x = 195 + (i - 2) * 28;
    if (s.marked[i]) {
      dot(c, x, DOT_Y, 8.5, C.green, 2.6);
      checkMark(c, x, DOT_Y, 6, C.white, 2.6);
    } else if (i === idx && !s.outcome) {
      pulseRing(c, x, DOT_Y, 8.5, clock, C.yellow);
      dot(c, x, DOT_Y, 8.5, C.yellow, 2.6);
    } else {
      dot(c, x, DOT_Y, 8, C.soft, 2.6);
    }
  });
}

function drawMonitor(c, s, clock) {
  const st = pulseState(s);
  arc(c, HEART.x, HEART.y, 46, TOP, TOP + TAU, 'rgba(255,255,255,0.75)', 8);
  if (st.k > 0) arc(c, HEART.x, HEART.y, 46, TOP, TOP + TAU * st.k, st.win ? C.green : C.blue, 9);
  if (st.win) pulseRing(c, HEART.x, HEART.y, 46, clock, C.green);
  const all = s.marked.map((m, i) => (m ? 9999 : Math.abs(s.t - PULSE.beats[i])));
  const dist = all.length ? Math.min(...all) : 9999;
  const thump = Math.max(0, 1 - dist / 420);
  const recent = s.beatAt >= 0 && s.t - s.beatAt < 260 ? 1 - (s.t - s.beatAt) / 260 : 0;
  const size = 30 * (1 + 0.2 * thump + 0.22 * recent);
  heart(c, HEART.x, HEART.y, size, s.outcome === 'lose' ? C.rose : C.pink, 3.5);
}

function drawPulseButton(c, spot, lit, clock) {
  if (lit) pulseRing(c, spot.x, spot.y, PULSE.r, clock, C.yellow);
  dot(c, spot.x, spot.y, PULSE.r, lit ? C.yellow : C.white, 3.5);
  dot(c, spot.x, spot.y, PULSE.r - 9, lit ? 'rgba(255,255,255,0.4)' : C.cream, 0);
  heart(c, spot.x, spot.y - 10, 16, C.pink, 3);
  const tone = lit ? C.ink : FAINT;
  line(c, [[spot.x - 28, spot.y + 16], [spot.x - 12, spot.y + 16], [spot.x - 5, spot.y + 6], [spot.x + 3, spot.y + 27], [spot.x + 10, spot.y + 16], [spot.x + 28, spot.y + 16]], tone, 4);
}

function drawPulseButtons(c, s, clock) {
  const lit = litButton(s);
  if (s.level < 3) {
    drawPulseButton(c, PULSE.single, true, clock);
    return;
  }
  drawPulseButton(c, PULSE.left, lit === 'left', clock);
  drawPulseButton(c, PULSE.right, lit === 'right', clock);
  if (s.wrongAt >= 0 && s.t - s.wrongAt < 500 && !s.outcome) {
    const bad = lit === 'left' ? PULSE.right : PULSE.left;
    crossMark(c, bad.x, bad.y, 18, '#C62F4A', 8);
  }
}

function drawPulse(c, v) {
  const s = v.micro;
  const clock = v.clock;
  const lit = litButton(s);
  drawPatient(c, s, {
    body: { top: 200, bottom: 460, wide: 214 },
    head: {
      y: 128,
      r: 70,
      look: { x: s.level === 3 ? (lit === 'left' ? -0.6 : 0.6) : 0, y: 0.7 },
      mood: s.outcome ? undefined : s.t - s.beatAt < 380 ? 'happy' : undefined,
      mouth: s.outcome ? undefined : s.t - s.beatAt < 380 ? 'smile' : undefined,
    },
  });
  drawMonitor(c, s, clock);
  drawBeatDots(c, s, clock);
  box(c, PANEL.x, PANEL.y + 6, PANEL.w, PANEL.h, 26, 'rgba(30,41,59,0.10)', 0);
  box(c, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 26, C.white, 3.5);
  drawPulseButtons(c, s, clock);
  if (s.nudgeAt >= 0 && s.t - s.nudgeAt < 700 && !s.outcome) chip(c, 195, 492, UI.waitRing, C.yellow);
  if (!s.outcome && v.hint && pulseState(s).win) {
    const spot = lit === 'left' ? PULSE.left : lit === 'right' ? PULSE.right : PULSE.single;
    hintOn(c, spot.x, spot.y, clock);
  }
  drawTeam(c, 504);
}
return { drawSutura, drawOrejas, drawPulse };
})();
modules['scenes'] = (() => {
const { drawPurrito, drawTemp, drawPill, drawAusc } = modules['scenes-a'];
const { drawSutura, drawOrejitas, drawFrecuencia } = modules['scenes-b'];

const SCENES = {
  purrito: drawPurrito,
  temperatura: drawTemp,
  pastilla: drawPill,
  auscultar: drawAusc,
  sutura: drawSutura,
  orejitas: drawOrejitas,
  frecuencia: drawFrecuencia,
};

const drawMicro = (c, v) => SCENES[v.micro.id](c, v);
return { drawMicro };
})();
modules['hud'] = (() => {
const { C, font } = modules['palette'];
const { box, dot, heart, text, checkMark, crossMark } = modules['art'];
const { clamp } = modules['micro-core'];
const { LIVES, phaseMs } = modules['game'];
const { hintMicro } = modules['microgames'];
const { ORDERS, UI } = modules['copy'];

const TALL = { hearts: { x: 30, y: 30 }, round: { x: 212, y: 30 }, bar: { x: 14, y: 53, w: 258 }, order: { x: 195, y: 97, w: 362, size: 30, hint: 29 } };
const WIDE = { hearts: { x: 56, y: 60 }, round: { x: 316, y: 60 }, bar: { x: 40, y: 98, w: 300 }, order: { x: 208, y: 270, w: 340, size: 38, hint: 46 } };
const BAR_H = 14;

function fitText(c, str, x, y, size, maxWidth, opts = {}) {
  c.save();
  font(c, size, 900);
  const wide = c.measureText(str).width;
  c.restore();
  text(c, str, x, y, wide > maxWidth ? (size * maxWidth) / wide : size, opts);
}

function drawHearts(c, g, at) {
  const lost = g.phase === 'result' && g.micro.outcome === 'lose';
  for (let i = 0; i < LIVES; i += 1) {
    const shake = lost && i === g.lives ? Math.sin(g.t / 28) * 4 : 0;
    heart(c, at.x + i * 36 + shake, at.y, 14, i < g.lives ? C.pink : C.white, 3);
  }
}

function barColor(left, clock) {
  if (left > 2000) return C.green;
  if (left > 1000) return '#F59E0B';
  return Math.sin(clock / 60) > 0 ? '#E11D48' : '#FB7185';
}

function timeLeft(g) {
  const total = phaseMs({ ...g, phase: 'act' });
  if (g.phase === 'intro') return { left: total - g.actT, total };
  if (g.phase === 'act') return { left: total - g.t, total };
  return { left: total - g.micro.t, total };
}

function drawBar(c, g, at, clock) {
  const { left, total } = timeLeft(g);
  const k = clamp(left / total, 0, 1);
  box(c, at.x, at.y, at.w, BAR_H + 6, 10, C.white, 3);
  if (k > 0.01) box(c, at.x + 3, at.y + 3, (at.w - 6) * k, BAR_H, 7, barColor(left, clock), 0);
  text(c, `${Math.ceil(clamp(left, 0, total) / 1000)} s`, at.x + at.w + 9, at.y + 11, 17, { align: 'left' });
}

function hintText(micro, device) {
  if (device === 'touch') return hintMicro(micro, 'touch');
  return `${hintMicro(micro, 'mouse')} · ${hintMicro(micro, 'key')}`;
}

function drawResult(c, g, at) {
  const win = g.micro.outcome === 'win';
  const grow = 1 + 0.12 * Math.max(0, 1 - g.t / 160);
  c.save();
  c.translate(at.x, at.y + 12);
  c.scale(grow, grow);
  box(c, -at.w / 2, -27, at.w, 54, 18, win ? '#D8F3E3' : '#FFE1E7', 4);
  dot(c, -at.w / 2 + 29, 0, 17, win ? C.green : C.pink, 3);
  if (win) checkMark(c, -at.w / 2 + 29, 0, 14, C.white, 5);
  else crossMark(c, -at.w / 2 + 29, 0, 6, C.white, 5);
  fitText(c, g.lastWhy, 21, 1, 23, at.w - 74);
  c.restore();
}

function drawOrder(c, g, at, device) {
  if (g.phase === 'result') {
    drawResult(c, g, at);
    return;
  }
  const pop = g.phase === 'intro' ? 1 + 0.16 * Math.max(0, 1 - g.t / 220) : 1;
  fitText(c, ORDERS[g.micro.id], at.x, at.y, at.size * pop, at.w);
  const hy = at.y + at.hint;
  const pw = Math.min(at.w, 344);
  box(c, at.x - pw / 2, hy - 16, pw, 32, 16, '#FFF9DB', 2.5);
  fitText(c, hintText(g.micro, device), at.x, hy + 1, 17, pw - 22, { fill: '#164E43' });
}

function drawHud(c, g, { layout, clock, device }) {
  const at = layout.wide ? WIDE : TALL;
  drawHearts(c, g, at.hearts);
  text(c, `${UI.roundWord} ${g.round}`, at.round.x, at.round.y, 18);
  drawBar(c, g, at.bar, clock);
  drawOrder(c, g, at.order, device);
}

function centerOf(layout) {
  return { x: layout.field.ox + 195 * layout.field.k, y: layout.field.oy + 250 * layout.field.k };
}

function drawSpeed(c, g, layout) {
  const { x, y } = centerOf(layout);
  const grow = 1 + 0.05 * Math.sin(g.t / 55);
  c.save();
  c.fillStyle = 'rgba(230,247,242,0.72)';
  c.fillRect(0, 0, layout.w, layout.h);
  c.translate(x, y);
  c.rotate(-0.04);
  c.scale(grow, grow);
  box(c, -165, -62, 330, 124, 30, C.yellow, 5);
  text(c, UI.speed, 0, -12, 42);
  text(c, `${UI.levelWord} ${g.level + 1}`, 0, 32, 20);
  c.restore();
}

function drawReady(c, g, layout) {
  const { x, y } = centerOf(layout);
  c.save();
  c.translate(x, y);
  box(c, -92, -32, 184, 64, 24, C.yellow, 4);
  text(c, UI.hintGo, 0, 1, 30);
  c.restore();
}

function drawGo(c, g, layout) {
  const { ox, oy, k } = layout.field;
  c.save();
  c.globalAlpha = 1 - g.t / 320;
  const inset = 5 + g.t / 40;
  box(c, ox + inset, oy + inset, 390 * k - inset * 2, 520 * k - inset * 2, 30, null, 7, C.yellow);
  c.restore();
}

function drawSwap(c, g, layout) {
  c.save();
  c.globalAlpha = clamp(g.t / 130, 0, 1);
  c.fillStyle = C.mint;
  c.fillRect(0, 0, layout.w, layout.h);
  c.restore();
}

function drawOverlay(c, g, layout) {
  if (g.phase === 'speed') drawSpeed(c, g, layout);
  else if (g.phase === 'swap') drawSwap(c, g, layout);
  else if (g.phase === 'intro' && g.actT > 0) drawReady(c, g, layout);
  else if (g.phase === 'act' && g.t < 320) drawGo(c, g, layout);
}
return { drawHud, drawOverlay };
})();
modules['view'] = (() => {
const { C } = modules['palette'];
const { silhouettes } = modules['cat'];
const { drawCover } = modules['cover'];
const { drawMicro } = modules['scenes'];
const { winBurst } = modules['scene-kit'];
const { drawHud, drawOverlay } = modules['hud'];

function paintBase(c, canvas, layout) {
  c.setTransform(canvas.width / layout.w, 0, 0, canvas.height / layout.h, 0, 0);
  c.fillStyle = C.mint;
  c.fillRect(0, 0, layout.w, layout.h);
  silhouettes(c, layout);
}

function paintCover(c, layout, clock) {
  c.save();
  if (layout.wide) {
    c.translate(28, 24);
    c.scale(1.16, 1.16);
  } else {
    c.translate(0, (layout.h - 660) * 0.45 + 4);
  }
  drawCover(c, clock);
  c.restore();
}

function paintField(c, g, view) {
  const { ox, oy, k } = view.layout.field;
  c.save();
  c.translate(ox, oy);
  c.scale(k, k);
  drawMicro(c, { micro: g.micro, clock: view.clock, device: view.device, hint: view.hint, pointer: view.pointer });
  if (g.phase === 'result' && g.micro.outcome === 'win') winBurst(c, view.clock);
  c.restore();
}

function paint(canvas, g, view) {
  const c = canvas.getContext('2d');
  paintBase(c, canvas, view.layout);
  if (!g || !g.micro) {
    paintCover(c, view.layout, view.clock);
    return;
  }
  paintField(c, g, view);
  drawHud(c, g, view);
  drawOverlay(c, g, view.layout);
}
return { paint };
})();
modules['install'] = (() => {
const hasManifest = () => Boolean(document.querySelector('link[rel="manifest"]'));

function makeBtn(cls, text, onClick, aria) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = cls;
  btn.textContent = text;
  if (aria) btn.setAttribute('aria-label', aria);
  btn.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
  return btn;
}

function showUpdateBanner(onReload) {
  if (document.getElementById('pwa-update-banner')) return;
  const bar = document.createElement('div');
  bar.id = 'pwa-update-banner';
  bar.className = 'pwa-update';
  bar.setAttribute('role', 'status');
  const label = document.createElement('span');
  label.textContent = '✨ Nueva versión';
  bar.append(label, makeBtn('pwa-update-btn', 'Actualizar', onReload), makeBtn('pwa-update-close', '✕', () => bar.remove(), 'Cerrar'));
  document.body.appendChild(bar);
}

function watchInstalling(nw, notify) {
  if (!nw) return;
  nw.addEventListener('statechange', () => {
    if (nw.state === 'installed' && navigator.serviceWorker.controller) notify(nw);
  });
}

function registerWorker() {
  if (!('serviceWorker' in navigator) || !hasManifest() || !location.protocol.startsWith('http')) return;
  const hadController = Boolean(navigator.serviceWorker.controller);
  let waiting = null;
  let reloading = false;
  const reload = () => {
    if (reloading) return;
    reloading = true;
    waiting?.postMessage({ type: 'SKIP_WAITING' });
    location.reload();
  };
  const notify = (w) => { if (w) waiting = w; showUpdateBanner(reload); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloading) notify(null); });
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    if (reg.waiting && hadController) notify(reg.waiting);
    reg.addEventListener('updatefound', () => watchInstalling(reg.installing, notify));
  }).catch(() => {});
}
return { registerWorker };
})();
modules['main'] = (() => {
const { GAME_ID, VERSION, createGame, pauseGame, quitGame, resumeGame, send, tick } = modules['game'];
const { gestureOf, stepsOf } = modules['microgames'];
const { createInput } = modules['input'];
const { createAudio } = modules['audio'];
const { createTracker } = modules['telemetry'];
const { mountFeedback } = modules['feedback'];
const { fieldMap, layoutFor } = modules['layout'];
const { paint } = modules['view'];
const { registerWorker } = modules['install'];
const { UI } = modules['copy'];

const MUTE_KEY = `${GAME_ID}-mute`;
const HINT_BACK_MS = 1500;
const MAX_FRAME_MS = 100;

const $ = (id) => document.getElementById(id);
const stage = $('stage');
const canvas = $('game');

function readMuted() {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

function saveMuted(value) {
  try {
    localStorage.setItem(MUTE_KEY, value ? '1' : '0');
  } catch {
    return;
  }
}

const app = {
  mode: 'menu',
  game: null,
  layout: layoutFor(innerWidth, innerHeight),
  clock: 0,
  last: performance.now(),
  playMs: 0,
  gestureAt: -HINT_BACK_MS,
  pointer: null,
  device: matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse',
  muted: readMuted(),
};

const audio = createAudio(app.muted);
const tracker = createTracker(GAME_ID, VERSION);

function setMode(mode, focusId) {
  app.mode = mode;
  document.body.dataset.mode = mode;
  document.activeElement?.blur();
  if (focusId) $(focusId).focus({ preventScroll: true });
}

function runData(g) {
  return {
    level: String(g.level),
    score: g.wins,
    duration_s: Math.round(app.playMs / 1000),
    meta: { round: g.round, streak: g.bestStreak, slug: g.micro?.id || '' },
  };
}

function showOver(g) {
  $('res-att').textContent = String(g.wins);
  $('res-streak').textContent = String(g.bestStreak);
  $('res-why').textContent = g.lastWhy;
  audio.play('over');
  tracker.track('run_end', runData(g));
  setMode('over', 'btn-retry');
}

const ON_EVENT = {
  round() {
    app.gestureAt = -Infinity;
    audio.play('round');
  },
  go() {
    audio.play('go');
  },
  result(g, event) {
    audio.play(event.win ? 'win' : 'lose');
    tracker.track('round_end', {
      level: String(g.level),
      score: event.win ? 1 : 0,
      duration_s: Math.round(g.micro.t / 1000),
      meta: { round: g.round, slug: event.id, why: event.why, ms: Math.round(g.micro.t) },
    });
  },
  speed() {
    audio.play('speed');
  },
  swap() {},
  over: showOver,
};

function handle(events) {
  events.forEach((event) => ON_EVENT[event.type](app.game, event));
}

function advance(now) {
  const dt = Math.min(MAX_FRAME_MS, Math.max(0, now - app.last));
  app.last = now;
  if (app.mode === 'paused') return;
  app.clock += dt;
  if (app.mode !== 'play') return;
  app.playMs += dt;
  handle(tick(app.game, dt));
}

function stepSound(micro, before) {
  if (micro.outcome) return;
  const after = stepsOf(micro);
  if (after > before.steps) audio.play(micro.id === 'temperatura' ? 'bip' : 'good');
  else if (micro.nudgeAt !== before.nudge || micro.wrongAt !== before.wrong) audio.play('nudge');
}

function noteDevice(action) {
  if (action.type === 'keydown') app.device = 'key';
  if (action.type === 'down') app.device = action.touch ? 'touch' : 'mouse';
  if (action.x === undefined) return;
  app.pointer = action.type === 'down' || action.type === 'move' ? { x: action.x, y: action.y } : null;
}

function onAction(action) {
  advance(performance.now());
  noteDevice(action);
  const { micro, phase } = app.game;
  if (app.mode !== 'play' || phase !== 'act') return;
  const before = { steps: stepsOf(micro), nudge: micro.nudgeAt, wrong: micro.wrongAt };
  const events = send(app.game, action);
  if (gestureOf(micro) || stepsOf(micro) !== before.steps) app.gestureAt = app.clock;
  stepSound(micro, before);
  handle(events);
}

function pause() {
  if (app.mode !== 'play') return;
  advance(performance.now());
  if (app.mode !== 'play') return;
  input.cancel();
  if (!pauseGame(app.game)) return;
  app.pointer = null;
  audio.suspend();
  setMode('paused', 'btn-resume');
}

const input = createInput({
  canvas,
  win: window,
  doc: document,
  getField: () => fieldMap(app.layout),
  isPlaying: () => app.mode === 'play',
  onAction,
  onPause: pause,
});

function play() {
  audio.unlock();
  app.game = createGame();
  app.playMs = 0;
  app.pointer = null;
  app.last = performance.now();
  setMode('play');
  tracker.track('run_start', { level: '1' });
  handle([{ type: 'round' }]);
}

function resume() {
  audio.unlock();
  resumeGame(app.game);
  app.gestureAt = -Infinity;
  app.last = performance.now();
  setMode('play');
}

function home() {
  tracker.track('run_quit', runData(app.game));
  quitGame(app.game);
  app.game = null;
  setMode('menu', 'btn-play');
}

function paintSound() {
  $('btn-sound').textContent = app.muted ? UI.soundOff : UI.soundOn;
  $('btn-sound').setAttribute('aria-pressed', String(!app.muted));
}

function toggleSound() {
  app.muted = !app.muted;
  audio.setMuted(app.muted);
  saveMuted(app.muted);
  paintSound();
}

function availableBox() {
  const style = getComputedStyle(document.body);
  const [top, right, bottom, left] = ['Top', 'Right', 'Bottom', 'Left'].map((side) => parseFloat(style[`padding${side}`]) || 0);
  const box = document.body.getBoundingClientRect();
  return { left, top, width: box.width - left - right, height: box.height - top - bottom };
}

function resize() {
  const box = availableBox();
  const layout = layoutFor(box.width, box.height);
  app.layout = layout;
  document.body.dataset.layout = layout.wide ? 'wide' : 'tall';
  stage.style.width = `${layout.w}px`;
  stage.style.height = `${layout.h}px`;
  stage.style.left = `${box.left + (box.width - layout.w * layout.k) / 2}px`;
  stage.style.top = `${box.top + (box.height - layout.h * layout.k) / 2}px`;
  stage.style.transform = `scale(${layout.k})`;
  const density = Math.min(3, devicePixelRatio || 1) * layout.k;
  canvas.width = Math.round(layout.w * density);
  canvas.height = Math.round(layout.h * density);
}

function onResize() {
  pause();
  resize();
}

function draw() {
  paint(canvas, app.game, {
    layout: app.layout,
    clock: app.clock,
    device: app.device,
    pointer: app.pointer,
    hint: app.clock - app.gestureAt > HINT_BACK_MS,
  });
}

function frame(now) {
  advance(now);
  draw();
  requestAnimationFrame(frame);
}

const feedback = mountFeedback({
  game: GAME_ID,
  version: VERSION,
  captureCanvas: () => canvas,
  getContext: () => ({ screen: app.mode, ...(app.game ? { level: app.game.level, round: app.game.round, score: app.game.wins, slug: app.game.micro?.id || '' } : {}) }),
  onOpen: (via) => tracker.track('feedback_open', { meta: { via } }),
});

document.querySelectorAll('[data-version]').forEach((button) => {
  button.textContent = `v${VERSION}`;
  button.setAttribute('aria-label', `Versión ${VERSION}. ${UI.feedback}`);
  button.addEventListener('click', () => feedback.open('version'));
});
$('btn-play').addEventListener('click', play);
$('btn-retry').addEventListener('click', play);
$('btn-resume').addEventListener('click', resume);
$('btn-pause').addEventListener('click', pause);
$('btn-pause-menu').addEventListener('click', home);
$('btn-sound').addEventListener('click', toggleSound);
$('btn-pause-fb').addEventListener('click', () => feedback.open('pause'));
$('btn-result-fb').addEventListener('click', () => feedback.open('result'));
window.addEventListener('resize', onResize);

paintSound();
resize();
registerWorker();
requestAnimationFrame(frame);
return {  };
})();
})();
