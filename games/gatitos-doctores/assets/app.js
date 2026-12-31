(() => {
'use strict';
const modules = {};
modules['micro-core'] = (() => {
const FIELD_W = 390;
const FIELD_H = 520;

const FURS = [
  { body: '#F4BE80', shade: '#D8925A', ear: '#EBC0B0', stripe: '#CB7F45', light: '#FFF1D8', eye: '#86A85E', pattern: 'tabby' },
  { body: '#FFF5E4', shade: '#DDC8BC', ear: '#EBC4BC', stripe: '#E3A262', light: '#FFFDF7', eye: '#7FB08F', pattern: 'calico', patch: '#6B6072' },
  { body: '#BFC6CE', shade: '#9099AB', ear: '#E2BFC4', stripe: '#7F8A9E', light: '#F4F3EE', eye: '#E0B04E', pattern: 'tabby' },
  { body: '#F5E6CF', shade: '#D3BBA6', ear: '#A98876', stripe: '#8F6F61', light: '#FFF8EA', eye: '#6BA8C9', pattern: 'siamese' },
  { body: '#CF9A70', shade: '#A97250', ear: '#E6B9A8', stripe: '#94593A', light: '#FBE7CC', eye: '#B9B45C', pattern: 'tabby' },
  { body: '#5A5C72', shade: '#41435A', ear: '#C79CA6', stripe: '#6F7188', light: '#FFF9EE', eye: '#E3C45C', pattern: 'tuxedo' },
];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const lerp = (a, b, k) => a + (b - a) * k;
const between = (rng, min, max) => min + rng() * (max - min);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const inside = (point, center, radius) => dist(point, center) <= radius;
const pick = (list, rng) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
const PATIENTS = FURS.slice(0, 3);
const furFor = (rng) => pick(PATIENTS, rng);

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
return { FIELD_W, FIELD_H, FURS, clamp, lerp, between, dist, inside, pick, PATIENTS, furFor, mirrored, shuffle, finish };
})();
modules['copy'] = (() => {
const UI = {
  title: 'Gatitos Doctores',
  play: 'Jugar',
  dedication: 'Para Mango y Canela 🐾',
  dedicationCats: 'Para Mango y Canela 🐾',
  credits: 'Para Pepi y Rodrigo, que saben que una pastilla puede volver.',
  go: '¡Ya!',
  pause: 'Pausa',
  resume: 'Seguir',
  soundOn: 'Sonido: sí',
  soundOff: 'Sonido: no',
  home: 'Volver al inicio',
  endTitle: 'Fin del turno',
  attention: 'Atenciones',
  streak: 'Mejor racha',
  lastReason: 'Último motivo',
  retry: 'Otro turno',
  waitRing: 'Espera el aro',
  roundWord: 'Ronda',
  hintGo: '¡Listo!',
  finaleWord: 'Final',
  journeyWord: 'Jornada',
  healed: '+1 corazón',
  skip: 'Toca para seguir',
  discharged: '¡Alta médica!',
  purr: 'prrr',
};

const JOURNEYS = [
  { name: 'Mañana', title: 'Primera consulta', goal: ['Conoce las 7 atenciones', 'de la clínica'] },
  { name: 'Tarde', title: 'Pacientes traviesos', goal: ['Más manchitas, ronroneos', 'y pastillas que vuelven'] },
  { name: 'Noche', title: 'Guardia veterinaria', goal: ['Mide dos veces y sigue', 'el pulso de lado a lado'] },
  { name: 'Paciente final', title: 'Último de la guardia', goal: ['Revisar, curar y abrigar', 'para darle el alta'] },
];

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
return { UI, JOURNEYS, ORDERS, RESULTS, HINTS, reasonFor, fill };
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
  rest: 600,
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

const rested = (s) => s.t - s.pressAt >= PULSE.rest;

const beatsHeard = (s) => PULSE.beats.filter((center) => center <= s.t).length;

function press(s, button) {
  if (!button) return;
  const ready = rested(s);
  s.pressAt = s.t;
  const beat = beatAt(s.t);
  if (beat < 0 || !ready) {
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
      beatAt: -1, nudgeAt: -1, wrongAt: -1, pressAt: -Infinity,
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
return { PULSE, litButton, buttonAt, rested, beatsHeard, frecuencia };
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
modules['journey'] = (() => {
const { furFor } = modules['micro-core'];

const ROUNDS_PER_JOURNEY = 7;
const JOURNEY_COUNT = 3;
const FINALE_INDEX = JOURNEY_COUNT;
const FINALE = ['auscultar', 'pastilla', 'purrito'];

const LIGHT_NAMES = ['morning', 'rain', 'night', 'night'];

const journeyAt = (round) => Math.floor((round - 1) / ROUNDS_PER_JOURNEY) % JOURNEY_COUNT;
const closesJourney = (played) => played % ROUNDS_PER_JOURNEY === 0;
const closesShift = (played) => played >= ROUNDS_PER_JOURNEY * JOURNEY_COUNT;
const createFinale = (rng) => ({ done: 0, fur: furFor(rng) });

function journeyOf(g) {
  if (g.finale) return FINALE_INDEX;
  return journeyAt(g.phase === 'journey' ? g.played + 1 : g.round);
}

const lightOf = (g) => LIGHT_NAMES[journeyOf(g)];

function progressOf(g) {
  if (g.finale) return { at: FINALE.indexOf(g.micro.id) + 1, total: FINALE.length };
  return { at: ((g.round - 1) % ROUNDS_PER_JOURNEY) + 1, total: ROUNDS_PER_JOURNEY };
}
return { ROUNDS_PER_JOURNEY, JOURNEY_COUNT, FINALE_INDEX, FINALE, journeyAt, closesJourney, closesShift, createFinale, journeyOf, lightOf, progressOf };
})();
modules['game'] = (() => {
const { shuffle } = modules['micro-core'];
const { MICRO_IDS, cancelMicro, createMicro, gestureOf, sendMicro, stepMicro, stepsOf, timeUp } = modules['microgames'];
const { reasonFor } = modules['copy'];
const { FINALE, ROUNDS_PER_JOURNEY, closesJourney, closesShift, createFinale, journeyOf } = modules['journey'];

const GAME_ID = 'gatitos-doctores';
const LIVES = 3;
const MAX_LEVEL = 3;
const ACT_MS = [7000, 6000, 5500];
const INTRO_OPEN_MS = 300;
const SKIP_AFTER_MS = 600;

const PHASE_MS = { intro: 1350, result: 950, journey: 4200, discharge: 1900, swap: 150, over: 0 };
const STEP_MS = 10;
const EPS = 1e-6;

const levelFor = (round) => Math.min(MAX_LEVEL, Math.floor((round - 1) / ROUNDS_PER_JOURNEY) + 1);
const actMs = (g) => ACT_MS[g.level - 1];
const phaseMs = (g) => (g.phase === 'act' ? actMs(g) : (PHASE_MS[g.phase] ?? 0));

function enter(g, phase) {
  g.phase = phase;
  g.t = 0;
}

function nextId(g) {
  if (g.finale) return FINALE[g.finale.done];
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
  if (g.finale) g.micro.fur = g.finale.fur;
  enter(g, 'intro');
  return [{ type: 'round', id, round: g.round, level: g.level }];
}

function createGame(rng = Math.random, { pool = MICRO_IDS, endless = false, opening = false } = {}) {
  const g = {
    rng, pool, deck: [], last: '', micro: null, phase: '', t: 0, actT: 0, paused: false, frozen: '',
    round: 0, level: 1, lives: LIVES, played: 0, wins: 0, streak: 0, bestStreak: 0, lastWhy: '',
    endless, finale: null, healed: false, discharged: false,
  };
  startRound(g);
  if (opening) enter(g, 'journey');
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
    if (g.finale) g.finale.done += 1;
  } else {
    g.lives -= 1;
    g.streak = 0;
  }
  g.lastWhy = reasonFor(id, why);
  enter(g, 'result');
  return [{ type: 'result', id, win, why, text: g.lastWhy }];
}

function closeJourney(g) {
  g.healed = g.lives < LIVES;
  g.lives = Math.min(LIVES, g.lives + 1);
  if (!g.endless && closesShift(g.played)) g.finale = createFinale(g.rng);
  enter(g, 'journey');
  return [{ type: 'journey', index: journeyOf(g), healed: g.healed }];
}

function discharge(g) {
  g.discharged = true;
  enter(g, 'discharge');
  return [{ type: 'discharge' }];
}

function endShift(g) {
  enter(g, 'over');
  return [{ type: 'over' }];
}

function nextRound(g) {
  enter(g, 'swap');
  return [{ type: 'swap' }];
}

function afterResult(g) {
  if (g.lives <= 0) return endShift(g);
  if (g.finale) return g.finale.done >= FINALE.length ? discharge(g) : nextRound(g);
  return closesJourney(g.played) ? closeJourney(g) : nextRound(g);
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
  journey: startRound,
  discharge: endShift,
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

const introOpen = (g) => g.phase === 'intro' && g.actT === 0 && g.t >= INTRO_OPEN_MS;

const accepts = (g) => !g.paused && (g.phase === 'act' || introOpen(g)) && !g.micro.outcome;

function send(g, action) {
  if (!accepts(g)) return [];
  const { micro } = g;
  const steps = stepsOf(micro);
  sendMicro(micro, action);
  const started = g.phase === 'intro' && (gestureOf(micro) || stepsOf(micro) !== steps || micro.outcome);
  const events = started ? PHASE_END.intro(g) : [];
  if (micro.outcome) events.push(...settle(g));
  return events;
}

function skipJourney(g, action) {
  const pressed = action.type === 'down' || action.type === 'keydown';
  if (g.paused || g.phase !== 'journey' || !pressed || g.t < SKIP_AFTER_MS) return [];
  return startRound(g);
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
return { GAME_ID, LIVES, MAX_LEVEL, ACT_MS, INTRO_OPEN_MS, SKIP_AFTER_MS, levelFor, phaseMs, createGame, tick, accepts, send, skipJourney, pauseGame, resumeGame, quitGame };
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
  pulse(a, at) {
    SOUNDS.heartbeat(a, at);
    tone(a, { type: 'triangle', from: 392, to: 330, at, length: 0.1, peak: 0.2 });
  },
  win(a, at) {
    chime(a, [72, 76, 79, 84], at, 0.075, 0.14);
    noise(a, { at: at + 0.22, length: 0.36, peak: 0.05, frequency: 640 });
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
  journey(a, at) {
    chime(a, [67, 72, 76, 79], at, 0.16, 0.1);
    noise(a, { at, length: 0.5, peak: 0.05, frequency: 900 });
  },
  purr(a, at) {
    for (let i = 0; i < 22; i += 1) {
      const swell = Math.sin(((i + 1) / 23) * Math.PI);
      noise(a, { at: at + i * 0.042, length: 0.04, peak: 0.05 + 0.2 * swell, frequency: 190 });
      tone(a, { type: 'triangle', from: 62, at: at + i * 0.042, length: 0.036, peak: 0.03 + 0.12 * swell });
    }
  },
  cloth(a, at) {
    noise(a, { at, length: 0.16, peak: 0.16, frequency: 1700, type: 'bandpass' });
    noise(a, { at: at + 0.09, length: 0.2, peak: 0.12, frequency: 1100, type: 'bandpass' });
  },
  thread(a, at) {
    noise(a, { at, length: 0.09, peak: 0.1, frequency: 3200, type: 'bandpass' });
    tone(a, { from: 620, to: 930, at: at + 0.04, length: 0.13, peak: 0.12 });
  },
  glass(a, at) {
    [2093, 3322, 4720].forEach((from, i) => tone(a, { from, at, length: 0.32 - i * 0.08, peak: 0.09 / (i + 1) }));
  },
  heartbeat(a, at) {
    [0, 0.17].forEach((wait, i) => tone(a, { from: 118 - i * 14, to: 62, at: at + wait, length: 0.13, peak: 0.42 - i * 0.12 }));
  },
  relief(a, at) {
    noise(a, { at, length: 0.42, peak: 0.05, frequency: 640 });
    chime(a, [72, 76, 79], at + 0.06, 0.1, 0.13);
  },
  shutter(a, at) {
    noise(a, { at, length: 0.05, peak: 0.24, frequency: 2600, type: 'bandpass' });
    noise(a, { at: at + 0.09, length: 0.07, peak: 0.18, frequency: 1500, type: 'bandpass' });
  },
  over(a, at) {
    chime(a, [67, 64, 60], at, 0.16, 0.15);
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
    play(name, delay = 0) {
      try {
        if (!a.ctx) return;
        if (a.ctx.state !== 'running') resume(a);
        if (a.ctx.state !== 'running') return;
        SOUNDS[name](a, a.ctx.currentTime + delay);
      } catch {
        return;
      }
    },
  };
}
return { createAudio };
})();
modules['env'] = (() => {
// © Gery Gerena — https://ggerena.cl
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

const isDev = () => {
  try { return location.protocol === 'file:' || LOCAL_HOSTS.has(location.hostname); } catch (_) { return false; }
};
return { isDev };
})();
modules['telemetry'] = (() => {
// © Gery Gerena — https://ggerena.cl
// Lightweight cookieless beacon telemetry for ggerena.cl games.
// No envía nada en dev (localhost o file:).
const { isDev } = modules['env'];

const ENDPOINT = 'https://ggerena-game-telemetry.gery-gerena-ae6.workers.dev/e';

const SID = (typeof crypto !== 'undefined' && crypto.randomUUID)
  ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
  : Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-4);

const isMobile = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const isPwa = () => (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const curLang = () => (document.documentElement.lang || 'es').slice(0, 2).toLowerCase();

const siteOf = (host) => {
  const parts = host.split('.');
  const keep = /^[a-z]{2}$/.test(parts[parts.length - 1]) && /^(co|com|org|net|gob|gov|edu|ac)$/.test(parts[parts.length - 2]) ? 3 : 2;
  return parts.slice(-keep).join('.');
};
const getRef = () => {
  try { return document.referrer ? (siteOf(new URL(document.referrer).hostname).slice(0, 48) || 'direct') : 'direct'; }
  catch (_) { return 'direct'; }
};
const getHost = () => {
  try { return (location.hostname || '').slice(0, 48) || 'local'; }
  catch (_) { return 'local'; }
};
const SOURCES = new Set(['wa', 'ig', 'x', 'li', 'fb', 'tt', 'yt', 'th', 'bsky', 'mail', 'qr', 'gh', 'dc', 'tg']);
const getParam = (a, b) => {
  try { const p = new URLSearchParams(location.search); const v = (p.get(a) || p.get(b) || '').trim(); return /^(?=.*[a-z])(?!.*\d{6})[\w-]{1,24}$/i.test(v) ? v : ''; }
  catch (_) { return ''; }
};
const getReturning = (game) => {
  try {
    const k = 'ggSeen_' + game;
    const seen = localStorage.getItem(k) ? 1 : 0;
    localStorage.setItem(k, '1');
    return seen;
  } catch (_) { return 0; }
};

const ERROR_LIMIT = 3;

const beacon = (body) => {
  try { return navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'text/plain' })); } catch (_) { return false; }
};

function scrub(text) {
  return String(text)
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/https?:\/\/\S+/gi, '[url]')
    .replace(/[^\s@]+@[^\s@]+/g, '[email]')
    .replace(/\d{6,}/g, '[n]')
    .slice(0, 120);
}

const OWN = location.origin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function stackPlace(err) {
  const m = String(err.stack || '').replace(/#\S*/g, '').match(new RegExp(OWN + '/[^\\s?#:]*?([\\w.-]+\\.(?:m?js|html))(?:\\?[^\\s#:]*)?:(\\d+):\\d+'));
  return m ? { f: m[1], l: Number(m[2]) } : { f: '', l: 0 };
}

function errorMeta(e) {
  const err = e.reason || e.error || {};
  const place = String(e.filename).startsWith(location.origin + '/') ? { f: e.filename.split(/[?#]/)[0].split('/').pop(), l: e.lineno || 0 } : stackPlace(err);
  if (!/^[\w.-]+\.(m?js|html)$/.test(place.f)) place.f = '';
  return { m: scrub(e.message || err.message || err), f: place.f.slice(0, 40), l: place.l };
}

function safeContext(fn) {
  try { return (fn && fn()) || {}; } catch (_) { return {}; }
}

function watchErrors(send) {
  let count = 0;
  const onError = (e) => {
    if (count >= ERROR_LIMIT) return;
    count += 1;
    try { send('js_error', { meta: errorMeta(e) }); } catch (_) {}
  };
  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onError);
}

function watchLeaves(send, context) {
  let active = 0;
  let since = performance.now();
  let visible = document.visibilityState !== 'hidden';
  let leaves = 0;
  const leave = () => {
    if (!visible) return;
    visible = false;
    active += performance.now() - since;
    leaves += 1;
    send('session_end', { duration_s: Math.round(active / 1000), meta: { n: leaves, ...safeContext(context) } });
  };
  const back = () => { visible = true; since = performance.now(); };
  document.addEventListener('visibilitychange', () => (document.visibilityState === 'hidden' ? leave() : back()));
  window.addEventListener('pagehide', leave);
}

function createTracker(game, opts = {}) {
  let startedAt = 0;
  function send(event, data = {}) {
    if (isDev()) return;
    try {
      const payload = JSON.stringify({
        game,
        event,
        sid: SID,
        device: isMobile() ? 'mobile' : 'desktop',
        lang: curLang(),
        pwa: isPwa(),
        ...data,
      });
      if (!beacon(payload)) fetch(ENDPOINT, { method: 'POST', body: payload, keepalive: true }).catch(() => {});
    } catch (_) {}
  }
  const pageMeta = { ref: getRef(), host: getHost(), ret: getReturning(game) };
  if (opts.version) pageMeta.v = opts.version;
  const utm = getParam('utm_source', 'r').toLowerCase();
  if (utm) pageMeta.utm = SOURCES.has(utm) ? utm : 'other';
  const camp = getParam('utm_campaign', 'c');
  if (camp) pageMeta.camp = camp;
  send('page_view', { meta: pageMeta });
  watchErrors(send);
  watchLeaves(send, opts.context);
  return {
    start(data = {}) {
      startedAt = performance.now();
      send('game_start', data);
    },
    elapsed() {
      return startedAt ? Math.max(0, Math.round((performance.now() - startedAt) / 1000)) : 0;
    },
    track: send,
  };
}
return { createTracker };
})();
modules['feedback-i18n'] = (() => {
// © Gery Gerena — https://ggerena.cl
const COPY = {
  es: {
    btn: 'Opina',
    title: 'Enviar feedback',
    placeholder: '¿Encontraste un bug o tienes una idea para mejorar el juego?',
    privacy: 'Envío anónimo para mejorar el juego. No incluyas datos personales (nombre, correo o teléfono). Se adjuntan datos técnicos genéricos (navegador, sistema y tamaño de pantalla).',
    send: 'Enviar',
    sending: 'Enviando…',
    cancel: 'Cerrar',
    ok: '¡Gracias! Tu comentario se envió.',
    tooShort: 'Escribe al menos 3 caracteres.',
    wait: 'Espera unos segundos antes de enviar otro.',
    err: 'No se pudo enviar. Intenta de nuevo.',
    shot: 'Adjuntar pantallazo',
  },
  en: {
    btn: 'Feedback',
    title: 'Send feedback',
    placeholder: 'Found a bug or have an idea to improve the game?',
    privacy: 'Anonymous feedback to improve the game. Please do not include personal data (name, email, phone). Generic technical info (browser, OS, screen size) is attached.',
    send: 'Send',
    sending: 'Sending…',
    cancel: 'Close',
    ok: 'Thanks! Your feedback was sent.',
    tooShort: 'Please write at least 3 characters.',
    wait: 'Please wait a few seconds before sending again.',
    err: 'Could not send. Please try again.',
    shot: 'Attach screenshot',
  },
  pt: {
    btn: 'Opinião',
    title: 'Enviar opinião',
    placeholder: 'Encontrou um bug ou tem uma ideia para melhorar o jogo?',
    privacy: 'Envio anônimo para melhorar o jogo. Não inclua dados pessoais (nome, e-mail ou telefone). São anexados dados técnicos genéricos (navegador, sistema e tamanho da tela).',
    send: 'Enviar',
    sending: 'Enviando…',
    cancel: 'Fechar',
    ok: 'Obrigado! Seu comentário foi enviado.',
    tooShort: 'Escreva pelo menos 3 caracteres.',
    wait: 'Aguarde alguns segundos antes de enviar outro.',
    err: 'Não foi possível enviar. Tente novamente.',
    shot: 'Anexar captura',
  },
  ja: {
    btn: 'かんそう',
    title: 'かんそうを おくる',
    placeholder: 'へんな ところや、いい アイデアを おしえて ください',
    privacy: 'なまえは わかりません。ゲームを よく するために つかいます。なまえ、メール、でんわばんごうは 書かないで ください。ブラウザ、OS、画面の 大きさも いっしょに おくります。',
    send: 'おくる',
    sending: 'おくっています…',
    cancel: 'とじる',
    ok: 'ありがとうございます！おくりました。',
    tooShort: '3文字 いじょう 書いて ください。',
    wait: '少し まって から、もう一度 おくって ください。',
    err: 'おくれませんでした。もう一度 おねがいします。',
    shot: '画面の しゃしんも おくる',
  },
  zh: {
    btn: '反馈',
    title: '发送反馈',
    placeholder: '发现了问题或有改进建议？欢迎告诉我们',
    privacy: '匿名提交，仅用于改进游戏。请勿包含个人信息（姓名、邮箱或电话）。系统会自动附带浏览器、系统和屏幕尺寸信息。',
    send: '发送',
    sending: '发送中…',
    cancel: '关闭',
    ok: '感谢！你的反馈已发送。',
    tooShort: '请至少输入3个字符。',
    wait: '请稍等几秒再发送。',
    err: '发送失败，请重试。',
    shot: '附加截图',
  },
  ko: {
    btn: '의견',
    title: '의견 보내기',
    placeholder: '버그를 발견했거나 게임을 개선할 아이디어가 있나요?',
    privacy: '게임 개선을 위한 익명 전송입니다. 개인정보(이름, 이메일, 전화번호)는 입력하지 마세요. 일반적인 기술 정보(브라우저, 운영체제, 화면 크기)가 함께 전송됩니다.',
    send: '보내기',
    sending: '보내는 중…',
    cancel: '닫기',
    ok: '감사합니다! 의견이 전송되었어요.',
    tooShort: '3자 이상 입력해 주세요.',
    wait: '잠시 후 다시 보내 주세요.',
    err: '전송하지 못했어요. 다시 시도해 주세요.',
    shot: '스크린샷 첨부',
  },
  nl: {
    btn: 'Feedback',
    title: 'Feedback sturen',
    placeholder: 'Een bug gevonden of een idee om het spel te verbeteren?',
    privacy: 'Anonieme feedback om het spel te verbeteren. Vul geen persoonsgegevens in (naam, e-mail, telefoon). Algemene technische info (browser, besturingssysteem, schermgrootte) wordt meegestuurd.',
    send: 'Versturen',
    sending: 'Versturen…',
    cancel: 'Sluiten',
    ok: 'Bedankt! Je feedback is verstuurd.',
    tooShort: 'Schrijf minstens 3 tekens.',
    wait: 'Wacht een paar seconden voordat je opnieuw verstuurt.',
    err: 'Versturen mislukt. Probeer het opnieuw.',
    shot: 'Screenshot bijvoegen',
  },
  it: {
    btn: 'Opinione',
    title: 'Invia un’opinione',
    placeholder: 'Hai trovato un bug o hai un’idea per migliorare il gioco?',
    privacy: 'Invio anonimo per migliorare il gioco. Non inserire dati personali (nome, e-mail o telefono). Vengono allegati dati tecnici generici (browser, sistema e dimensioni dello schermo).',
    send: 'Invia',
    sending: 'Invio in corso…',
    cancel: 'Chiudi',
    ok: 'Grazie! Il tuo commento è stato inviato.',
    tooShort: 'Scrivi almeno 3 caratteri.',
    wait: 'Attendi qualche secondo prima di inviarne un altro.',
    err: 'Invio non riuscito. Riprova.',
    shot: 'Allega screenshot',
  },
  fr: {
    btn: 'Avis',
    title: 'Envoyer un avis',
    placeholder: 'Vous avez trouvé un bug ou avez une idée pour améliorer le jeu ?',
    privacy: 'Envoi anonyme pour améliorer le jeu. N’indiquez aucune donnée personnelle (nom, e-mail ou téléphone). Des informations techniques génériques (navigateur, système et taille d’écran) sont jointes.',
    send: 'Envoyer',
    sending: 'Envoi…',
    cancel: 'Fermer',
    ok: 'Merci ! Votre avis a été envoyé.',
    tooShort: 'Écrivez au moins 3 caractères.',
    wait: 'Patientez quelques secondes avant d’en envoyer un autre.',
    err: 'Échec de l’envoi. Réessayez.',
    shot: 'Joindre une capture d’écran',
  },
  de: {
    btn: 'Feedback',
    title: 'Feedback senden',
    placeholder: 'Hast du einen Fehler gefunden oder eine Idee, um das Spiel zu verbessern?',
    privacy: 'Anonymes Feedback zur Verbesserung des Spiels. Bitte keine persönlichen Daten angeben (Name, E-Mail, Telefon). Allgemeine technische Angaben (Browser, Betriebssystem, Bildschirmgröße) werden mitgesendet.',
    send: 'Senden',
    sending: 'Wird gesendet…',
    cancel: 'Schließen',
    ok: 'Danke! Dein Feedback wurde gesendet.',
    tooShort: 'Bitte schreibe mindestens 3 Zeichen.',
    wait: 'Bitte warte ein paar Sekunden, bevor du erneut sendest.',
    err: 'Senden fehlgeschlagen. Bitte versuche es erneut.',
    shot: 'Screenshot anhängen',
  },
};

const getLang = () => {
  const l = (document.documentElement.lang || 'es').slice(0, 2).toLowerCase();
  return COPY[l] ? l : 'es';
};
return { COPY, getLang };
})();
modules['feedback-style'] = (() => {
// © Gery Gerena — https://ggerena.cl
const FB_CSS = `
    #gg-fb-dock{position:fixed;z-index:9990;display:flex;align-items:center;gap:8px;pointer-events:none}
    #gg-fb-dock.bl{left:var(--fb-left,calc(env(safe-area-inset-left,0px) + 8px));bottom:var(--fb-bottom,calc(env(safe-area-inset-bottom,0px) + 8px))}
    #gg-fb-dock.br{flex-direction:row-reverse;right:var(--fb-right,calc(env(safe-area-inset-right,0px) + 8px));bottom:var(--fb-bottom,calc(env(safe-area-inset-bottom,0px) + 8px))}
    #gg-fb-dock.tl{left:var(--fb-left,calc(env(safe-area-inset-left,0px) + 8px));top:var(--fb-top,calc(env(safe-area-inset-top,0px) + 8px))}
    #gg-fb-version{color:var(--fb-ver-color,#f4f4f6);font:600 12px/1.1 var(--fb-font,system-ui,-apple-system,sans-serif);text-shadow:0 1px 3px rgba(0,0,0,.8);user-select:none;-webkit-user-select:none}
    #gg-fb-version.dev{pointer-events:auto;padding:12px 4px;touch-action:manipulation}
    #gg-fb-btn{pointer-events:auto;box-sizing:border-box;flex:none;width:48px;height:48px;min-width:48px;margin:0;padding:0;display:grid;place-items:center;border:var(--fb-border,1px solid rgba(255,255,255,.28));border-radius:var(--fb-radius,999px);background:var(--fb-bg,rgba(20,22,28,.76));color:var(--fb-fg,#f4f4f6);font:600 22px/1 var(--fb-font,system-ui,-apple-system,sans-serif);box-shadow:var(--fb-shadow,0 2px 8px rgba(0,0,0,.28));cursor:pointer;touch-action:manipulation}
    #gg-fb-btn:focus-visible{outline:2px solid #f7c948;outline-offset:2px}
    #gg-fb-backdrop{position:fixed;inset:0;height:100dvh;box-sizing:border-box;z-index:9999;display:none;align-items:flex-start;justify-content:center;padding:calc(env(safe-area-inset-top,0px) + 16px) 16px calc(env(safe-area-inset-bottom,0px) + 16px);overflow-y:auto;background:rgba(10,12,18,.68);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}
    @media (min-height:700px) and (pointer:fine){#gg-fb-backdrop{align-items:center}}
    #gg-fb-backdrop.open{display:flex}
    #gg-fb-box{box-sizing:border-box;width:min(100%,400px);background:#1b1f2a;color:#f3f5f8;border:1px solid rgba(255,255,255,.16);border-radius:14px;padding:14px 16px;font:400 14px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:0 16px 40px rgba(0,0,0,.45);text-align:left;text-shadow:none}
    #gg-fb-box *{box-sizing:border-box}
    #gg-fb-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
    #gg-fb-title{margin:0;font:700 17px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif;color:#fff;text-shadow:none}
    #gg-fb-ver{font:600 12px/1.2 system-ui,-apple-system,sans-serif;color:#b8c0d4;background:rgba(255,255,255,.08);padding:3px 8px;border-radius:999px;white-space:nowrap}
    #gg-fb-text{display:block;width:100%;min-height:96px;max-height:200px;margin:0;padding:10px 12px;background:#11141c;color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:10px;font:400 16px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;resize:vertical}
    #gg-fb-text::placeholder{color:rgba(255,255,255,.45);opacity:1}
    #gg-fb-text:focus{outline:2px solid #f7c948;outline-offset:1px;border-color:transparent}
    #gg-fb-meta{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:6px 0;font:500 12.5px/1.2 system-ui,-apple-system,sans-serif;color:#a8b2c8}
    #gg-fb-home{color:#a8b2c8;text-decoration:none;padding:4px 0}#gg-fb-home:hover,#gg-fb-home:focus-visible{color:#f7c948;text-decoration:underline}
    #gg-fb-priv{margin:0 0 8px;font:400 12.5px/1.4 system-ui,-apple-system,sans-serif;color:#aeb7cc}
    #gg-fb-status{min-height:18px;margin:0 0 8px;font:600 14px/1.35 system-ui,-apple-system,sans-serif}
    #gg-fb-status.ok{color:#6ee7b7}
    #gg-fb-status.err{color:#fca5a5}
    #gg-fb-actions{display:flex;justify-content:flex-end;gap:8px}
    #gg-fb-actions button{min-height:48px;padding:10px 18px;border-radius:10px;border:1px solid rgba(255,255,255,.18);font:600 16px/1.1 system-ui,-apple-system,"Segoe UI",sans-serif;cursor:pointer;box-shadow:none;text-shadow:none;touch-action:manipulation}
    #gg-fb-cancel{background:transparent;color:#d6dce8}
    #gg-fb-send{background:#f7c948;color:#141720;border-color:transparent}
    #gg-fb-send:disabled{opacity:.55;cursor:not-allowed}
    #gg-fb-cancel:focus-visible,#gg-fb-send:focus-visible{outline:2px solid #f7c948;outline-offset:2px}
    #gg-fb-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none}
    #gg-fb-dev{position:fixed;z-index:9991;top:calc(env(safe-area-inset-top,0px) + 8px);right:calc(env(safe-area-inset-right,0px) + 8px);width:34px;height:34px;padding:0;border:1px solid rgba(255,255,255,.3);border-radius:999px;background:rgba(20,22,28,.8);color:#fff;font:600 15px/1 system-ui,sans-serif;cursor:pointer;opacity:.8;box-shadow:0 2px 8px rgba(0,0,0,.3);touch-action:manipulation}
    #gg-fb-dev:hover{opacity:1}
    #gg-fb-shot-wrap{margin:6px 0 8px}
    #gg-fb-shot-img{display:block;max-width:100%;max-height:130px;border-radius:8px;border:1px solid rgba(255,255,255,.18);margin-bottom:4px;background:#000}
    #gg-fb-shot-lbl{display:inline-flex;align-items:center;gap:8px;min-height:40px;font:500 13px/1.2 system-ui,-apple-system,sans-serif;color:#d6dce8;cursor:pointer}
    #gg-fb-shot-chk{width:18px;height:18px;margin:0;accent-color:#f7c948}
`;

return { FB_CSS };
})();
modules['feedback-dom'] = (() => {
// © Gery Gerena — https://ggerena.cl
const { FB_CSS } = modules['feedback-style'];

const POS_CLASS = { 'bottom-left': 'bl', 'bottom-right': 'br', 'top-left': 'tl' };

function createFeedbackDom({ pos, version, dev, home }) {
  const style = document.createElement('style');
  style.textContent = FB_CSS;
  document.head.appendChild(style);

  const dock = document.createElement('div');
  dock.id = 'gg-fb-dock';
  dock.className = POS_CLASS[pos] || 'bl';
  dock.innerHTML = '<span id="gg-fb-version"></span><button id="gg-fb-btn" type="button"><span aria-hidden="true">💬</span></button>';
  const verTag = dock.querySelector('#gg-fb-version');
  verTag.textContent = `v${version}`;
  verTag.classList.toggle('dev', dev);
  const btn = dock.querySelector('#gg-fb-btn');

  const devBtn = document.createElement('button');
  devBtn.id = 'gg-fb-dev';
  devBtn.type = 'button';
  devBtn.title = 'Dev screenshot feedback';
  devBtn.setAttribute('aria-label', 'Dev screenshot feedback');
  devBtn.textContent = '🐛';
  devBtn.hidden = true;

  const backdrop = document.createElement('div');
  backdrop.id = 'gg-fb-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-labelledby', 'gg-fb-title');
  backdrop.innerHTML = `
    <div id="gg-fb-box">
      <div id="gg-fb-head">
        <h2 id="gg-fb-title"></h2>
        <span id="gg-fb-ver"></span>
      </div>
      <textarea id="gg-fb-text" maxlength="500" rows="4"></textarea>
      <div id="gg-fb-meta">${home ? '<a id="gg-fb-home" href="https://ggerena.cl" target="_blank" rel="noopener noreferrer">ggerena.cl</a>' : '<span></span>'}<span id="gg-fb-count">0/500</span></div>
      <div id="gg-fb-shot-wrap" hidden>
        <img id="gg-fb-shot-img" alt="">
        <label id="gg-fb-shot-lbl"><input id="gg-fb-shot-chk" type="checkbox" checked><span id="gg-fb-shot-txt"></span></label>
      </div>
      <input id="gg-fb-hp" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">
      <p id="gg-fb-priv"></p>
      <p id="gg-fb-status" role="status" aria-live="polite"></p>
      <div id="gg-fb-actions">
        <button id="gg-fb-cancel" type="button"></button>
        <button id="gg-fb-send" type="button"></button>
      </div>
    </div>
  `;

  backdrop.querySelector('#gg-fb-ver').textContent = `v${version}`;

  document.body.appendChild(dock);
  document.body.appendChild(devBtn);
  document.body.appendChild(backdrop);
  return { dock, verTag, btn, devBtn, backdrop };
}

return { createFeedbackDom };
})();
modules['feedback-data'] = (() => {
// © Gery Gerena — https://ggerena.cl
const { getLang } = modules['feedback-i18n'];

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

const BROWSERS = [
  [/Edg\//i, 'Edge'],
  [/OPR\/|Opera/i, 'Opera'],
  [/SamsungBrowser/i, 'Samsung'],
  [/Firefox\/|FxiOS/i, 'Firefox'],
  [/Chrome\/|CriOS/i, 'Chrome'],
  [/Safari\//i, 'Safari'],
];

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
    viewport: roundedViewport(),
    lang: getLang(),
    pwa: mediaMatches('(display-mode: standalone)') || navigator.standalone === true,
  };
}

function roundedDpr() {
  return Math.round((window.devicePixelRatio || 1) * 10) / 10;
}

function readContext(getContext) {
  if (typeof getContext !== 'function') return {};
  try { return getContext() || {}; } catch (_) { return {}; }
}

function roundedViewport() {
  const w = Math.max(10, Math.round(window.innerWidth / 10) * 10);
  const h = Math.max(10, Math.round(window.innerHeight / 10) * 10);
  return `${w}x${h}`;
}

function findMainCanvas() {
  let best = null;
  let bestArea = 0;
  for (const c of document.querySelectorAll('canvas')) {
    const area = (c.width || 0) * (c.height || 0);
    if (area > bestArea) { best = c; bestArea = area; }
  }
  return best;
}

function encodeCanvas(src) {
  const maxW = 480;
  const scale = src.width > maxW ? maxW / src.width : 1;
  const tmp = document.createElement('canvas');
  tmp.width = Math.max(1, Math.round(src.width * scale));
  tmp.height = Math.max(1, Math.round(src.height * scale));
  const ctx = tmp.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(src, 0, 0, tmp.width, tmp.height);
  for (const q of [0.72, 0.55]) {
    let data = tmp.toDataURL('image/webp', q);
    if (!data.startsWith('data:image/webp')) data = tmp.toDataURL('image/jpeg', q);
    if (data.length <= 92160) return data;
  }
  return '';
}

function captureCanvasShot(captureCanvas) {
  try {
    if (typeof captureCanvas === 'function') {
      const custom = captureCanvas();
      if (typeof custom === 'string' && custom.startsWith('data:image/')) return custom;
      if (custom && custom.width && custom.height) return encodeCanvas(custom);
    }
    const c = findMainCanvas();
    return c ? encodeCanvas(c) : '';
  } catch (_) {
    return '';
  }
}

function buildFeedbackPayload({ game, version, message, hp, getContext, dev, shot }) {
  const context = { dpr: roundedDpr(), ...readContext(getContext) };
  if (dev) {
    context.dev = true;
    context.screen = `${screen.width}x${screen.height}`;
    context.url = location.pathname;
  }
  const payload = { game, message, hp, ...deviceInfo(), app_version: version, context };
  if (shot) payload.screenshot = shot;
  return payload;
}
return { captureCanvasShot, buildFeedbackPayload };
})();
modules['feedback'] = (() => {
// © Gery Gerena — https://ggerena.cl
// Cáscara canónica: botón 💬, versión y modal de feedback anónimo.
const { isDev } = modules['env'];
const { COPY, getLang } = modules['feedback-i18n'];
const { createFeedbackDom } = modules['feedback-dom'];
const { buildFeedbackPayload, captureCanvasShot } = modules['feedback-data'];


const FEEDBACK_ENDPOINT = 'https://ggerena-game-telemetry.gery-gerena-ae6.workers.dev/feedback';
const COOLDOWN_MS = 15000;
const CLOSE_AFTER_MS = 2000;
const STOP_EVENTS = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click'];

function safeCall(fn, arg) {
  try { fn?.(arg); } catch (_) {}
}

function draftProblem(message, lastSentAt) {
  if (message.length < 3) return 'tooShort';
  return Date.now() - lastSentAt < COOLDOWN_MS ? 'wait' : '';
}

async function postFeedback(payload) {
  const res = await fetch(FEEDBACK_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

function pageLock(backdrop) {
  let inerted = [];
  return {
    lock() {
      inerted = [...document.body.children].filter((el) => el !== backdrop && !el.inert);
      inerted.forEach((el) => { el.inert = true; });
    },
    unlock() {
      inerted.forEach((el) => { el.inert = false; });
      inerted = [];
    },
  };
}

function onSevenTaps(el, unlock) {
  let taps = 0;
  let timer = 0;
  el.addEventListener('click', () => {
    taps += 1;
    clearTimeout(timer);
    timer = setTimeout(() => { taps = 0; }, 4000);
    if (taps >= 7) {
      taps = 0;
      unlock();
    }
  });
}

function modalParts(backdrop) {
  const q = (id) => backdrop.querySelector(`#gg-fb-${id}`);
  return {
    title: q('title'), text: q('text'), count: q('count'), priv: q('priv'), status: q('status'),
    hp: q('hp'), cancel: q('cancel'), send: q('send'),
    shotWrap: q('shot-wrap'), shotImg: q('shot-img'), shotChk: q('shot-chk'), shotTxt: q('shot-txt'),
  };
}

function setStatus(ui, text, kind = '') {
  ui.status.textContent = text;
  ui.status.className = kind;
}

function paintCopy(ui, btn, version, sending) {
  const t = COPY[getLang()];
  btn.setAttribute('aria-label', `${t.btn} (v${version})`);
  btn.title = t.btn;
  ui.title.textContent = t.title;
  ui.text.placeholder = t.placeholder;
  ui.text.setAttribute('aria-label', t.title);
  ui.priv.textContent = t.privacy;
  ui.shotTxt.textContent = t.shot;
  ui.cancel.textContent = t.cancel;
  ui.send.textContent = sending ? t.sending : t.send;
}

function createModal(dom, opts) {
  const { btn, backdrop } = dom;
  const ui = modalParts(backdrop);
  const page = pageLock(backdrop);
  let lastSentAt = 0;
  let sending = false;
  let opener = null;
  let shot = '';
  let closeTimer = 0;

  const isOpen = () => backdrop.classList.contains('open');
  const sync = () => paintCopy(ui, btn, opts.version, sending);

  function open(via = 'button') {
    if (isOpen()) return;
    clearTimeout(closeTimer);
    opener = document.activeElement;
    shot = captureCanvasShot(opts.captureCanvas);
    ui.shotWrap.hidden = !shot;
    ui.shotChk.checked = via === 'dev';
    if (shot) ui.shotImg.src = shot;
    ui.send.disabled = sending;
    safeCall(opts.onOpen, via);
    sync();
    setStatus(ui, '');
    backdrop.classList.add('open');
    page.lock();
    ui.text.focus();
  }

  function close() {
    if (!isOpen()) return;
    clearTimeout(closeTimer);
    backdrop.classList.remove('open');
    page.unlock();
    safeCall(opts.onClose);
    (opener?.isConnected ? opener : btn).focus();
  }

  async function send() {
    if (sending) return;
    const message = ui.text.value.trim();
    const problem = draftProblem(message, lastSentAt);
    if (problem) {
      setStatus(ui, COPY[getLang()][problem], 'err');
      return;
    }
    sending = true;
    let sent = false;
    ui.send.disabled = true;
    setStatus(ui, '');
    sync();
    try {
      await postFeedback(buildFeedbackPayload({
        ...opts, message, hp: ui.hp.value, dev: isDev(), shot: ui.shotChk.checked ? shot : '',
      }));
      sent = true;
      lastSentAt = Date.now();
      ui.text.value = '';
      ui.count.textContent = '0/500';
      setStatus(ui, COPY[getLang()].ok, 'ok');
      if (isOpen()) closeTimer = setTimeout(close, CLOSE_AFTER_MS);
    } catch {
      setStatus(ui, COPY[getLang()].err, 'err');
    } finally {
      sending = false;
      ui.send.disabled = sent;
      sync();
    }
  }

  ui.cancel.addEventListener('click', close);
  ui.send.addEventListener('click', send);
  ui.text.addEventListener('input', () => { ui.count.textContent = `${ui.text.value.length}/500`; });
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
  window.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    e.stopImmediatePropagation();
    if (e.key === 'Escape') close();
  }, true);

  return { open, close, sync, isOpen };
}

function mountFeedback({ game, version, pos = 'bottom-left', home = true, getContext, onOpen, onClose, onVersionSecret, captureCanvas } = {}) {
  if (document.getElementById('gg-fb-dock')) return undefined;
  const dev = isDev();
  const dom = createFeedbackDom({ pos, version, dev, home });
  const modal = createModal(dom, { game, version, getContext, onOpen, onClose, captureCanvas });

  dom.btn.addEventListener('click', () => modal.open('button'));
  dom.devBtn.addEventListener('click', () => modal.open('dev'));
  if (dev) {
    onSevenTaps(dom.verTag, () => {
      dom.devBtn.hidden = false;
      safeCall(onVersionSecret);
    });
  }
  for (const el of [dom.dock, dom.devBtn, dom.backdrop]) {
    for (const type of STOP_EVENTS) el.addEventListener(type, (e) => e.stopPropagation());
  }

  modal.sync();
  return modal;
}
return { mountFeedback, isDev };
})();
modules['version'] = (() => {
// © Gery Gerena — https://ggerena.cl
const APP_VERSION = '0.4.1';
return { APP_VERSION };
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
  ink: '#79543D',
  deep: '#4A3226',
  mint: '#A9C2A0',
  paper: '#FFF3DD',
  cream: '#FFF9EE',
  white: '#FFFDF7',
  coral: '#E88C78',
  honey: '#E9B95F',
  blue: '#7FA6C9',
  green: '#6F9466',
  pink: '#DE8E8A',
  soft: '#DCE5D0',
  lav: '#EBDFD6',
  lavLine: '#B79A86',
  thread: '#5FA9C6',
  rose: '#F2D5CA',
  gold: '#D99B3C',
  life: '#D9706B',
  leaf: '#4F6B45',
  smudge: '#A9825F',
  nose: '#C78E88',
  shadow: 'rgba(121,84,61,0.20)',
  faint: 'rgba(121,84,61,0.50)',
};

const LIGHTS = {
  morning: {
    wall: ['#FFF3DD', '#F8DDB0'], panel: '#F3D3A0', counter: ['#E9C590', '#D3A56E'],
    sky: ['#FFE7B0', '#FFF6E0'], orb: '#F6C35B', far: '#BFD9BE', hill: '#83C9B3', field: '#A9CC98',
    glow: 'rgba(255,214,120,0.42)', edge: 'rgba(214,150,96,0.20)', face: '#285568',
  },
  rain: {
    wall: ['#EDEBDC', '#C9DAD3'], panel: '#B5CCC5', counter: ['#D6BD9A', '#B99C7D'],
    sky: ['#9DB8C4', '#D9E3DF'], orb: '#E9EEE6', far: '#A9BFC3', hill: '#6E9FA0', field: '#7FAE9C',
    glow: 'rgba(214,232,236,0.34)', edge: 'rgba(98,112,150,0.24)', face: '#234A5B',
  },
  night: {
    wall: ['#F2D3A6', '#BBA6BF'], panel: '#A592B4', counter: ['#B98F78', '#866A7D'],
    sky: ['#1F3F5E', '#5D7FA0'], orb: '#FFF0C4', far: '#45688A', hill: '#7C93B8', field: '#38607A',
    glow: 'rgba(255,196,104,0.46)', edge: 'rgba(66,54,112,0.40)', face: '#1D3850',
  },
};

const FONT = '"SF Pro Rounded", "Segoe UI Variable Display", "Segoe UI", system-ui, -apple-system, sans-serif';

const SERIF = '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, "Noto Serif", serif';

function font(c, size, weight = 900, family = FONT) {
  c.font = `${weight} ${size}px ${family}`;
}
return { C, LIGHTS, FONT, SERIF, font };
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
  font(c, size, opts.weight ?? 900, opts.family);
  c.textAlign = opts.align || 'center';
  c.textBaseline = opts.baseline || 'middle';
  if (opts.stroke) {
    c.lineWidth = opts.lw || 4;
    c.strokeStyle = opts.stroke;
    c.lineJoin = 'round';
    c.strokeText(str, x, y);
  }
  c.fillStyle = opts.fill || C.deep;
  c.fillText(str, x, y);
  c.restore();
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
  dot(c, x, y, r, C.coral, 3);
  arrowGlyph(c, x, y, r * 0.95, arrow, C.deep);
}

function heartPath(c, x, y, s) {
  c.moveTo(x, y + s * 0.92);
  c.bezierCurveTo(x - s * 1.25, y + s * 0.12, x - s * 0.74, y - s * 0.86, x, y - s * 0.28);
  c.bezierCurveTo(x + s * 0.74, y - s * 0.86, x + s * 1.25, y + s * 0.12, x, y + s * 0.92);
  c.closePath();
}

const heart = (c, x, y, s, fill = C.pink, lw = 3) => shape(c, fill, () => heartPath(c, x, y, s), lw);

function paintedHeart(c, x, y, s, color) {
  const wash = c.createRadialGradient(x - s * 0.35, y - s * 0.3, s * 0.05, x, y, s * 1.15);
  wash.addColorStop(0, '#FFE3D3');
  wash.addColorStop(0.35, color);
  wash.addColorStop(1, color);
  heart(c, x, y, s, wash, Math.max(1.6, s * 0.12));
}

function petal(c, x, y, r, color, rot) {
  c.save();
  c.globalAlpha *= 0.8;
  oval(c, x, y, r, r * 0.55, color, 0, C.ink, rot);
  c.globalAlpha *= 0.5;
  oval(c, x - r * 0.2, y, r * 0.5, r * 0.22, C.white, 0, C.ink, rot);
  c.restore();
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

function targetRing(c, x, y, r, color = C.honey, dash = [9, 8], lw = 4) {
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
return { TAU, shape, rr, box, dot, oval, line, text, arrowGlyph, arrowBadge, heartPath, heart, paintedHeart, petal, checkMark, targetRing, arc, capsule, pawPrint, crossMark };
})();
modules['cat-fur'] = (() => {
const { oval, line, shape } = modules['art'];

const TABBY = [
  [[0, -0.92], [0, -0.52]], [[-0.24, -0.86], [-0.17, -0.55]], [[0.24, -0.86], [0.17, -0.55]],
  [[-0.98, 0.0], [-0.72, 0.06]], [[0.98, 0.0], [0.72, 0.06]],
  [[-0.94, 0.3], [-0.72, 0.28]], [[0.94, 0.3], [0.72, 0.28]],
];
const HAIRS = [[-0.62, -0.5], [0.55, -0.56], [-0.8, -0.2], [0.82, -0.24], [-0.5, 0.68], [0.46, 0.7], [-0.12, -0.66], [0.36, -0.36], [-0.34, 0.8], [0.7, 0.52]];

function tabby(c, { x, y, r, fur }) {
  TABBY.forEach((stripe) => line(c, stripe.map(([px, py]) => [x + px * r, y + py * r]), fur.stripe, r * 0.085));
}

function calico(c, { x, y, r, fur }) {
  oval(c, x - 0.62 * r, y - 0.5 * r, 0.58 * r, 0.5 * r, fur.stripe, 0, fur.stripe, -0.5);
  oval(c, x + 0.72 * r, y - 0.58 * r, 0.46 * r, 0.42 * r, fur.patch, 0, fur.patch, 0.5);
  oval(c, x + 0.86 * r, y + 0.42 * r, 0.3 * r, 0.26 * r, fur.stripe, 0);
}

function siamese(c, { x, y, r, fur }) {
  c.globalAlpha = 0.55;
  oval(c, x, y + 0.16 * r, 0.62 * r, 0.56 * r, fur.stripe, 0);
  c.globalAlpha = 0.6;
  oval(c, x, y + 0.2 * r, 0.42 * r, 0.42 * r, fur.stripe, 0);
  c.globalAlpha = 1;
}

function tuxedo(c, { x, y, r, fur }) {
  shape(c, fur.light, () => {
    c.moveTo(x, y - 0.62 * r);
    c.quadraticCurveTo(x + 0.1 * r, y - 0.05 * r, x + 0.56 * r, y + 0.36 * r);
    c.quadraticCurveTo(x + 0.4 * r, y + 0.98 * r, x, y + 0.98 * r);
    c.quadraticCurveTo(x - 0.4 * r, y + 0.98 * r, x - 0.56 * r, y + 0.36 * r);
    c.quadraticCurveTo(x - 0.1 * r, y - 0.05 * r, x, y - 0.62 * r);
  }, 0);
}

const PATTERNS = { tabby, calico, siamese, tuxedo };

function furMarks(c, o) {
  const { x, y, r, fur } = o;
  if (o.stripes !== false || fur.pattern !== 'tabby') PATTERNS[fur.pattern](c, o);
  HAIRS.forEach(([px, py]) => {
    line(c, [[x + px * r, y + py * r], [x + px * r * 1.05, y + py * r + r * 0.09]], fur.shade, Math.max(1.2, r * 0.02));
  });
}

function bodyMarks(c, { x, top, bottom, wide, fur }) {
  const h = bottom - top;
  if (fur.pattern === 'calico') {
    oval(c, x - wide * 0.4, top + h * 0.5, wide * 0.24, h * 0.22, fur.stripe, 0, fur.stripe, 0.4);
    oval(c, x + wide * 0.42, top + h * 0.72, wide * 0.22, h * 0.2, fur.patch, 0, fur.patch, -0.4);
    return;
  }
  if (fur.pattern !== 'tabby') return;
  [0.38, 0.54, 0.7].forEach((k) => {
    [-1, 1].forEach((side) => {
      line(c, [[x + side * wide * 0.52, top + h * k], [x + side * wide * 0.34, top + h * (k + 0.03)]], fur.stripe, 7);
    });
  });
}
return { furMarks, bodyMarks };
})();
modules['cat-face'] = (() => {
const { C } = modules['palette'];
const { shape, dot, oval, line, arc, TAU } = modules['art'];

const blinking = (clock) => clock % 3900 < 130 || (clock % 3900 > 260 && clock % 3900 < 360 && clock % 11700 < 3900);

function closedEye(c, x, y, r, up, color = C.deep) {
  const a = up ? [Math.PI + 0.4, TAU - 0.4] : [0.4, Math.PI - 0.4];
  arc(c, x, y + (up ? 0.07 : -0.06) * r, 0.16 * r, a[0], a[1], color, Math.max(3, r * 0.06));
}

function pupilWidth(mood, clock) {
  if (mood === 'worry') return 0.125;
  return 0.085 + 0.02 * Math.sin(clock / 900);
}

function openEye(c, o, cx, cy) {
  const { r, fur, mood, look, clock } = o;
  const px = cx + look.x * 0.055 * r;
  const py = cy + look.y * 0.045 * r;
  oval(c, cx, cy, 0.185 * r, 0.205 * r, fur.eye, Math.max(2.2, r * 0.045), C.deep);
  oval(c, cx, cy + 0.06 * r, 0.13 * r, 0.11 * r, 'rgba(255,253,247,0.28)', 0);
  oval(c, px, py, pupilWidth(mood, clock) * r, 0.155 * r, C.deep, 0);
  dot(c, px - 0.05 * r, py - 0.07 * r, 0.05 * r, C.white, 0);
  dot(c, px + 0.045 * r, py + 0.07 * r, 0.024 * r, C.white, 0);
}

function brow(c, o, cx, cy, side) {
  const { r, mood } = o;
  const lw = Math.max(3, r * 0.055);
  if (mood === 'worry') line(c, [[cx - side * 0.13 * r, cy - 0.34 * r], [cx + side * 0.13 * r, cy - 0.25 * r]], C.deep, lw);
  if (mood === 'away') line(c, [[cx - 0.19 * r, cy - 0.12 * r], [cx + 0.19 * r, cy - 0.12 * r]], C.deep, lw * 1.3);
}

function drawEyes(c, o) {
  const { x, y, r, mood, clock } = o;
  [-1, 1].forEach((side) => {
    const cx = x + side * 0.39 * r;
    const cy = y - 0.1 * r;
    if (mood === 'happy') closedEye(c, cx, cy, r, true);
    else if (mood === 'sleep' || blinking(clock)) closedEye(c, cx, cy, r, false);
    else openEye(c, o, cx, cy);
    brow(c, o, cx, cy, side);
  });
}

function drawMouth(c, { x, y, r, mouth }) {
  if (mouth === 'none') return;
  const lw = Math.max(2.4, r * 0.045);
  if (mouth === 'worry') {
    oval(c, x, y + 0.4 * r, 0.08 * r, 0.09 * r, C.deep, 0);
    return;
  }
  if (mouth === 'smile') oval(c, x, y + 0.42 * r, 0.09 * r, 0.1 * r, C.pink, lw, C.deep);
  line(c, [[x, y + 0.22 * r], [x, y + 0.31 * r]], C.deep, lw);
  [-1, 1].forEach((side) => arc(c, x + side * 0.13 * r, y + 0.3 * r, 0.13 * r, 0.1, Math.PI - 0.1, C.deep, lw));
}

function drawMuzzle(c, { x, y, r, fur }) {
  [-1, 1].forEach((side) => oval(c, x + side * 0.16 * r, y + 0.34 * r, 0.24 * r, 0.2 * r, fur.light, 0));
  shape(c, C.nose, () => {
    c.moveTo(x - 0.11 * r, y + 0.1 * r);
    c.quadraticCurveTo(x, y + 0.04 * r, x + 0.11 * r, y + 0.1 * r);
    c.quadraticCurveTo(x + 0.05 * r, y + 0.22 * r, x, y + 0.23 * r);
    c.quadraticCurveTo(x - 0.05 * r, y + 0.22 * r, x - 0.11 * r, y + 0.1 * r);
  }, Math.max(1.8, r * 0.03), C.deep);
}

function drawWhiskers(c, { x, y, r, clock }) {
  const sway = Math.sin(clock / 700) * 0.02;
  [-1, 1].forEach((side) => {
    [[0.24, 0.12, 0.05], [0.32, 0.3, 0.02], [0.4, 0.48, -0.02]].forEach(([from, to, bend]) => {
      c.beginPath();
      c.moveTo(x + side * 0.42 * r, y + from * r);
      c.quadraticCurveTo(x + side * 0.8 * r, y + (from - 0.04 + bend) * r, x + side * 1.22 * r, y + (to + sway) * r);
      c.strokeStyle = 'rgba(255,253,247,0.95)';
      c.lineWidth = Math.max(2.6, r * 0.045);
      c.stroke();
      c.strokeStyle = C.faint;
      c.lineWidth = Math.max(1.2, r * 0.018);
      c.stroke();
    });
  });
}

function drawFace(c, o) {
  const { x, y, r } = o;
  [-1, 1].forEach((side) => oval(c, x + side * 0.66 * r, y + 0.22 * r, 0.15 * r, 0.09 * r, 'rgba(201,139,164,0.34)', 0));
  drawEyes(c, o);
  drawMuzzle(c, o);
  drawMouth(c, o);
  drawWhiskers(c, o);
}
return { blinking, closedEye, drawFace };
})();
modules['cat'] = (() => {
const { C } = modules['palette'];
const { shape, rr, box, oval, line } = modules['art'];
const { bodyMarks, furMarks } = modules['cat-fur'];
const { drawFace } = modules['cat-face'];

const life = { clock: 0 };

const breath = () => Math.sin(life.clock / 620);

const breathLift = (r) => breath() * 0.012 * r;

function drawBed(c) {
  oval(c, 195, 478, 178, 20, C.shadow, 0);
  box(c, 30, 344, 330, 136, 30, '#C6D6BA', 3);
  box(c, 38, 350, 314, 112, 24, C.cream, 0);
  c.save();
  c.beginPath();
  rr(c, 38, 350, 314, 112, 24);
  c.clip();
  for (let i = 0; i < 12; i += 1) {
    line(c, [[20 + i * 34, 340], [-30 + i * 34, 470]], 'rgba(169,194,160,0.26)', 9);
  }
  c.restore();
  c.save();
  c.setLineDash([7, 7]);
  box(c, 44, 356, 302, 100, 20, null, 2, 'rgba(111,148,102,0.45)');
  c.restore();
}

function earShape(c, r, spread, tall) {
  c.moveTo(-spread * r, 0.16 * r);
  c.quadraticCurveTo(-spread * 0.86 * r, -tall * 0.62 * r, 0.06 * r, -tall * r);
  c.quadraticCurveTo(spread * 0.92 * r, -tall * 0.5 * r, spread * r, 0.16 * r);
}

const earColor = (fur, side) => {
  if (fur.pattern === 'siamese') return fur.stripe;
  if (fur.pattern !== 'calico') return fur.body;
  return side < 0 ? fur.stripe : fur.patch;
};

function catEar(c, o) {
  const { x, y, r, side, fur, rot = 0, tall = 0.62, lw = Math.max(2.6, r * 0.045) } = o;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(side, 1);
  shape(c, earColor(fur, side), () => earShape(c, r, 0.36, tall), lw);
  shape(c, fur.ear, () => earShape(c, r * 0.62, 0.34, tall * 0.98), 0);
  [-0.1, 0.02, 0.14].forEach((dx) => line(c, [[dx * r, 0.1 * r], [(dx * 0.7 + 0.02) * r, -0.16 * r]], fur.light, Math.max(1.6, r * 0.03)));
  c.restore();
}

function earTwitch(side) {
  const t = (life.clock + (side > 0 ? 1700 : 0)) % 4300;
  return t < 320 ? Math.sin((t / 320) * Math.PI * 3) * 0.12 : 0;
}

function headPath(c, x, y, r) {
  c.moveTo(x, y - 0.88 * r);
  c.bezierCurveTo(x + 0.62 * r, y - 0.92 * r, x + 1.02 * r, y - 0.46 * r, x + 1.0 * r, y + 0.12 * r);
  c.lineTo(x + 1.09 * r, y + 0.34 * r);
  c.quadraticCurveTo(x + 0.98 * r, y + 0.36 * r, x + 0.94 * r, y + 0.42 * r);
  c.lineTo(x + 0.95 * r, y + 0.6 * r);
  c.bezierCurveTo(x + 0.7 * r, y + 0.92 * r, x + 0.32 * r, y + 0.98 * r, x, y + 0.98 * r);
  c.bezierCurveTo(x - 0.32 * r, y + 0.98 * r, x - 0.7 * r, y + 0.92 * r, x - 0.95 * r, y + 0.6 * r);
  c.lineTo(x - 0.94 * r, y + 0.42 * r);
  c.quadraticCurveTo(x - 0.98 * r, y + 0.36 * r, x - 1.09 * r, y + 0.34 * r);
  c.lineTo(x - 1.0 * r, y + 0.12 * r);
  c.bezierCurveTo(x - 1.02 * r, y - 0.46 * r, x - 0.62 * r, y - 0.92 * r, x, y - 0.88 * r);
  c.closePath();
}

function headVolume(c, x, y, r) {
  const g = c.createRadialGradient(x - 0.35 * r, y - 0.45 * r, 0.1 * r, x, y, 1.25 * r);
  g.addColorStop(0, 'rgba(255,248,224,0.42)');
  g.addColorStop(0.55, 'rgba(255,248,224,0)');
  g.addColorStop(1, 'rgba(112,94,150,0.36)');
  c.fillStyle = g;
  c.fillRect(x - 1.2 * r, y - 1.1 * r, 2.4 * r, 2.2 * r);
}

function lookOf(look) {
  return look || { x: 0, y: 0 };
}

function catHead(c, options) {
  const { x, r, fur } = options;
  const y = options.y + (options.still ? 0 : breathLift(r));
  const o = { ...options, y, mood: options.mood || 'idle', mouth: options.mouth || 'closed', look: lookOf(options.look), clock: life.clock };
  if (options.ears !== 'none') {
    [-1, 1].forEach((side) => catEar(c, { x: x + side * 0.58 * r, y: y - 0.62 * r, r, side, fur, rot: side * 0.3 + earTwitch(side) }));
  }
  shape(c, fur.body, () => headPath(c, x, y, r), 0);
  c.save();
  c.beginPath();
  headPath(c, x, y, r);
  c.clip();
  furMarks(c, o);
  headVolume(c, x, y, r);
  c.restore();
  shape(c, null, () => headPath(c, x, y, r), Math.max(2.6, r * 0.045));
  drawFace(c, o);
}

function tailCurve(c, x, y) {
  const wag = Math.sin(life.clock / 540) * 16;
  c.beginPath();
  c.moveTo(x - 16, y);
  c.bezierCurveTo(x + 40, y + 12, x + 54, y - 46, x + 24 + wag, y - 78);
}

function catTail(c, x, y, fur) {
  const color = fur.pattern === 'siamese' ? fur.stripe : fur.body;
  c.save();
  c.lineCap = 'round';
  [[C.ink, 27], [color, 21]].forEach(([stroke, width]) => {
    tailCurve(c, x, y);
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke();
  });
  c.setLineDash([6, 17]);
  tailCurve(c, x, y);
  c.strokeStyle = fur.stripe;
  c.lineWidth = 19;
  c.lineCap = 'butt';
  c.stroke();
  c.restore();
}

function bodyPath(c, { x, top, bottom, wide }) {
  const h = bottom - top;
  const half = wide / 2;
  c.moveTo(x - half * 0.34, top);
  c.bezierCurveTo(x - half * 0.84, top + h * 0.12, x - half * 1.06, top + h * 0.5, x - half, bottom - h * 0.16);
  c.quadraticCurveTo(x - half * 0.94, bottom, x - half * 0.6, bottom);
  c.lineTo(x + half * 0.6, bottom);
  c.quadraticCurveTo(x + half * 0.94, bottom, x + half, bottom - h * 0.16);
  c.bezierCurveTo(x + half * 1.06, top + h * 0.5, x + half * 0.84, top + h * 0.12, x + half * 0.34, top);
  c.closePath();
}

function chest(c, { x, top, bottom, wide, fur }) {
  const h = bottom - top;
  oval(c, x, top + h * 0.5, wide * 0.27, h * 0.42, fur.light, 0);
  [-1, 0, 1].forEach((i) => line(c, [[x + i * 12, top + h * 0.72], [x + i * 9, top + h * 0.8]], fur.shade, 2));
  const g = c.createLinearGradient(x - wide / 2, top, x + wide / 2, bottom);
  g.addColorStop(0, 'rgba(255,248,224,0.30)');
  g.addColorStop(0.5, 'rgba(255,248,224,0)');
  g.addColorStop(1, 'rgba(112,94,150,0.34)');
  c.fillStyle = g;
  c.fillRect(x - wide, top - 10, wide * 2, h + 20);
}

function frontPaws(c, { x, bottom, wide, fur }) {
  [-1, 1].forEach((side) => {
    const px = x + side * wide * 0.24;
    oval(c, px, bottom - 4, 21, 13, fur.pattern === 'siamese' ? fur.stripe : fur.light, 2.8);
    [-6, 6].forEach((dx) => line(c, [[px + dx, bottom - 7], [px + dx, bottom + 2]], C.faint, 2));
  });
}

function catBody(c, options) {
  const o = { x: 195, top: 238, bottom: 466, wide: 190, ...options };
  o.wide *= 1 + breath() * 0.012;
  if (o.tail !== false) catTail(c, o.x + o.wide * 0.46, o.bottom - 22, o.fur);
  oval(c, o.x, o.bottom + 2, o.wide * 0.52, 11, C.shadow, 0);
  shape(c, o.fur.body, () => bodyPath(c, o), 0);
  c.save();
  c.beginPath();
  bodyPath(c, o);
  c.clip();
  bodyMarks(c, o);
  chest(c, o);
  c.restore();
  shape(c, null, () => bodyPath(c, o), 3);
  if (o.paws !== false) frontPaws(c, o);
}
return { life, breathLift, drawBed, catEar, catHead, catBody };
})();
modules['sprites'] = (() => {
const { PATIENTS } = modules['micro-core'];
const { arc, box, dot, oval, line } = modules['art'];
const { breathLift, life } = modules['cat'];
const { blinking, closedEye } = modules['cat-face'];
const { C } = modules['palette'];

const SRC = {
  cover: './assets/cover-doctors-ghibli.webp',
  patients: './assets/patients-ghibli.webp',
  ears: './assets/ears-ghibli.webp',
  doctors: './assets/doctors-ghibli.webp',
  walker: './assets/walker-ghibli.webp',
};
const CELL = { w: 350, h: 512, x: 154, y: 138, r: 104, chin: 242, dome: 54, feet: 504 };
const EARS = { w: 300, h: 392, x: 150, y: 300 };
const DOCTOR = { w: 310, h: 390, x: 155, y: 114, r: 88, lids: ['#F6C98A', '#F3D2AE'] };
const PAW = { x: 620, w: 90, h: 190, step: 195, ball: 36 };
const SEPIA = '#5B3A29';
const LIDS = ['#F8D9A2', '#F6D3A6', '#CFCECB'];
const EYE = 0.41;
const images = {};

function preloadSprites() {
  Object.entries(SRC).forEach(([name, src]) => {
    images[name] = new Image();
    images[name].src = src;
  });
}

const ready = (name) => Boolean(images[name]?.naturalWidth);
const cellOf = (fur) => (ready('patients') ? PATIENTS.indexOf(fur) : -1);
const hasSprite = (fur) => cellOf(fur) >= 0;

function slice(c, index, head, { from, to, top, bottom }) {
  const k = head.r / CELL.r;
  c.drawImage(images.patients, index * CELL.w, from, CELL.w, to - from, head.x - CELL.x * k, top, CELL.w * k, bottom - top);
}

const headY = ({ y, r }, row) => y + breathLift(r) + ((row - CELL.y) * r) / CELL.r;

function patientBody(c, { fur, head, bottom }) {
  const index = cellOf(fur);
  if (index < 0) return false;
  oval(c, head.x, bottom - 2, head.r * 1.5, 11, C.shadow, 0);
  slice(c, index, head, { from: CELL.chin - 2, to: CELL.feet, top: headY(head, CELL.chin - 2), bottom });
  return true;
}

function lid(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0.2 * r, x, y, 0.27 * r);
  g.addColorStop(0, color);
  g.addColorStop(1, `${color}00`);
  oval(c, x, y, 0.27 * r, 0.27 * r, g, 0);
}

function eyes(c, { x, y, r, mood }, color) {
  const happy = mood === 'happy';
  if (!happy && mood !== 'sleep' && !blinking(life.clock)) return;
  [-1, 1].forEach((side) => {
    lid(c, x + side * EYE * r, y, r, color);
    closedEye(c, x + side * EYE * r, y, r, happy, SEPIA);
  });
}

function brows(c, { x, y, r, mood }) {
  if (mood !== 'worry') return;
  [-1, 1].forEach((side) => {
    line(c, [[x + side * 0.52 * r, y - 0.28 * r], [x + side * 0.28 * r, y - 0.38 * r]], SEPIA, Math.max(3, r * 0.05));
  });
}

function smile(c, { x, y, r, mood }) {
  if (mood !== 'happy') return;
  oval(c, x, y + 0.54 * r, 0.22 * r, 0.09 * r, '#FFF6E6', 0);
  [-1, 1].forEach((side) => arc(c, x + side * 0.1 * r, y + 0.47 * r, 0.1 * r, 0.1, Math.PI - 0.1, SEPIA, Math.max(2, r * 0.035)));
}

function expression(c, head, index) {
  const o = { ...head, y: head.y + breathLift(head.r) };
  eyes(c, o, LIDS[index]);
  brows(c, o);
  smile(c, o);
}

function patientHead(c, { fur, ...head }) {
  const index = cellOf(fur);
  if (index < 0) return false;
  slice(c, index, head, { from: 0, to: CELL.chin, top: headY(head, 0), bottom: headY(head, CELL.chin) });
  expression(c, head, index);
  return true;
}

function patientLongEars(c, { fur, ...head }) {
  const index = ready('ears') ? cellOf(fur) : -1;
  if (index < 0) return false;
  const k = head.r / CELL.r;
  const top = head.y + breathLift(head.r) - EARS.y * k;
  c.drawImage(images.ears, index * EARS.w, 0, EARS.w, EARS.h, head.x - EARS.x * k, top, EARS.w * k, EARS.h * k);
  expression(c, head, index);
  return true;
}

function tuckedBody(c, body, top) {
  c.save();
  c.beginPath();
  c.rect(44, 0, 302, top + 10);
  c.clip();
  const drawn = patientBody(c, body);
  c.restore();
  if (!drawn) return false;
  box(c, 30, top, 330, 480 - top, 26, '#C6D6BA', 3);
  line(c, [[52, top + 13], [338, top + 13]], C.cream, 6);
  return true;
}

function drawDoctors(c, { x, feet, width }) {
  if (!ready('cover')) return;
  const { naturalWidth, naturalHeight } = images.cover;
  const h = ((width * naturalHeight) / naturalWidth) * (1 + Math.sin(life.clock / 620) * 0.004);
  oval(c, x, feet - 5, width * 0.36, 12, C.shadow, 0);
  c.drawImage(images.cover, x - width / 2, feet - h, width, h);
}

function drawDoctor(c, index, { x, y, r }) {
  if (!ready('doctors')) return;
  const k = r / DOCTOR.r;
  const head = { x, y: y + breathLift(r) * 1.6, r: r * 0.98, mood: 'idle' };
  c.drawImage(images.doctors, index * DOCTOR.w, 0, DOCTOR.w, DOCTOR.h, x - DOCTOR.x * k, head.y - DOCTOR.y * k, DOCTOR.w * k, DOCTOR.h * k);
  eyes(c, head, DOCTOR.lids[index]);
}

function drawPaw(c, index, { x, y, r }) {
  if (!ready('doctors')) return;
  const k = r / PAW.ball;
  const lift = Math.sin(life.clock / 620 + index * 1.4) * 1.6;
  c.drawImage(images.doctors, PAW.x, index * PAW.step, PAW.w, PAW.h, x - (PAW.w * k) / 2, y - r * 1.2 + lift, PAW.w * k, PAW.h * k);
}

const STEP_MS = 230;
const WALK = { w: 215, h: 300, feet: 298, mid: 105 };
const GEAR = {
  morning: { from: [690, 0, 141, 130], at: [-8, 108], size: 0.62 },
  rain: { from: [432, 0, 240, 300], at: [44, 268], size: 0.95, behind: true },
  night: { from: [700, 140, 92, 160], at: [-8, 104], size: 0.6 },
};

function drawGear(c, { from: [sx, sy, w, h], at, size, behind }, sway) {
  c.save();
  c.translate(at[0], -at[1]);
  c.rotate(sway);
  c.drawImage(images.walker, sx, sy, w, h, (-w * size) / 2, behind ? -h * size * 0.5 : -4, w * size, h * size);
  c.restore();
}

function lanternGlow(c, clock) {
  const r = 120 + Math.sin(clock / 260) * 8;
  const g = c.createRadialGradient(-8, -58, 4, -8, -58, r);
  g.addColorStop(0, 'rgba(255,214,130,0.62)');
  g.addColorStop(1, 'rgba(255,214,130,0)');
  dot(c, -8, -58, r, g, 0);
}

function drawWalker(c, { x, feet, height, name, clock }) {
  if (!ready('walker')) return;
  const frame = Math.floor(clock / STEP_MS) % 2;
  const beat = Math.sin((clock / STEP_MS) * Math.PI);
  const gear = GEAR[name];
  c.save();
  c.translate(x, feet);
  c.scale(height / WALK.h, height / WALK.h);
  oval(c, 0, 0, 78, 9, C.shadow, 0);
  c.translate(0, -Math.abs(beat) * 6);
  c.rotate(beat * 0.012);
  if (name === 'night') lanternGlow(c, clock);
  if (gear.behind) drawGear(c, gear, 0.06 + beat * 0.03);
  c.drawImage(images.walker, frame * WALK.w, 0, WALK.w - 1, WALK.h, -WALK.mid, -WALK.feet, WALK.w - 1, WALK.h);
  if (!gear.behind) drawGear(c, gear, beat * 0.09);
  c.restore();
}
return { preloadSprites, hasSprite, patientBody, patientHead, patientLongEars, tuckedBody, drawDoctors, drawDoctor, drawPaw, drawWalker };
})();
modules['cover'] = (() => {
const { drawDoctors } = modules['sprites'];

function drawCover(c) {
  drawDoctors(c, { x: 195, feet: 500, width: 322 });
}
return { drawCover };
})();
modules['hints'] = (() => {
const { C } = modules['palette'];
const { shape, rr, dot, line, targetRing } = modules['art'];
const { lerp } = modules['micro-core'];

const DARK_LINE = C.faint;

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
return { handPointer, hintOn, hintPath, hintCircle };
})();
modules['scene-kit'] = (() => {
const { C, font } = modules['palette'];
const { box, dot, heart, petal, text, checkMark, TAU } = modules['art'];
const { catBody, catHead, drawBed } = modules['cat'];
const { drawPaw, patientBody, patientHead, tuckedBody } = modules['sprites'];
const { UI } = modules['copy'];

const CHIP = {
  done: { fill: C.green, ink: C.leaf },
  now: { fill: C.honey, ink: C.deep },
  next: { fill: C.white, ink: C.ink },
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
  drawPaw(c, 0, { x: 40, y, r: 19 });
  drawPaw(c, 1, { x: 350, y, r: 19 });
}

const CLOSE_UP = 100;

function drawSprite(c, s, { body, head }) {
  const close = head.r > CLOSE_UP;
  const spot = { x: 195, y: head.y, r: close ? head.r : head.r * 1.12 };
  const torso = { fur: s.fur, head: spot, bottom: close ? 640 : body.bottom + 8 };
  if (!(close ? tuckedBody(c, torso, 410) : patientBody(c, torso))) return false;
  return patientHead(c, { ...spot, fur: s.fur, mood: head.mood || moodOf(s) });
}

function drawPatient(c, s, { body, head }) {
  drawBed(c);
  if (drawSprite(c, s, { body, head })) return;
  catBody(c, { fur: s.fur, x: 195, ...body, top: Math.min(body.top, head.y + head.r * 0.62) });
  catHead(c, { x: 195, fur: s.fur, mood: moodOf(s), mouth: mouthOf(s), ...head });
}

function doneMark(c, x, y, r = 15) {
  dot(c, x, y, r, C.green, 2.8);
  checkMark(c, x, y, r * 0.8, C.white, 4.5);
}

function confetti(c, now, pts) {
  pts.forEach(([x, y, color], i) => {
    const k = (now / 1100 + i * 0.29) % 1;
    const size = Math.sin(k * Math.PI) * 9 + 2;
    petal(c, x + Math.sin(now / 480 + i * 1.7) * 12, y - 12 + k * 34, size, color, now / 600 + i);
  });
}

function winBurst(c, now) {
  const list = [[64, 110, C.honey], [330, 96, C.pink], [78, 200, C.pink], [320, 206, C.honey], [195, 62, C.honey]];
  confetti(c, now, list);
  text(c, UI.purr, 312 + Math.sin(now / 45) * 1.5, 262, 21, { stroke: C.cream, lw: 6 });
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
  else text(c, String(i + 1), x + 14, y + 1, 16);
  text(c, item, x + 30, y + 1, 16, { fill: look.ink, align: 'left' });
}

function stepChips(c, items, active, y) {
  const w = 94;
  const gap = 8;
  const total = items.length * w + (items.length - 1) * gap;
  const x0 = 195 - total / 2;
  box(c, x0 - 8, y - 19, total + 20, 38, 19, 'rgba(255,249,238,0.92)', 2, C.faint);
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
  font(c, 16, 900);
  const w = Math.max(46, c.measureText(label).width + 24);
  const h = 27;
  box(c, x - w / 2, y - h / 2, w, h, 14, fill, 2.8);
  text(c, label, x, y + 0.5, 16, { fill: C.ink });
  c.restore();
}

function stepBadge(c, x, y, n, fill = C.white) {
  dot(c, x, y, 12, fill, 2.8);
  text(c, String(n), x, y + 1, 16, { fill: C.ink });
}
return { moodOf, mouthOf, drawTeam, drawPatient, doneMark, confetti, winBurst, stepChips, pulseRing, chip, stepBadge };
})();
modules['tools'] = (() => {
const { C } = modules['palette'];
const { arc, box, dot, line, oval, shape } = modules['art'];

function metal(c, x, y, r) {
  const g = c.createRadialGradient(x - r * 0.4, y - r * 0.5, r * 0.1, x, y, r);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(0.45, '#D3E0E5');
  g.addColorStop(0.8, '#9DB4BF');
  g.addColorStop(1, '#C4D3D9');
  return g;
}

function thermometer(c, spot, reading) {
  c.save();
  c.translate(spot.x, spot.y);
  c.rotate(0.5);
  box(c, -9, -112, 26, 116, 13, C.shadow, 0);
  box(c, -13, -116, 26, 116, 13, C.white, 2.8);
  box(c, -13, -116, 26, 26, 13, C.mint, 2.8);
  box(c, -4, -82, 8, 78, 4, '#E3E9E6', 0);
  const level = 12 + reading * 62;
  box(c, -4, -4 - level, 8, level, 4, C.pink, 0);
  for (let i = 0; i < 6; i += 1) line(c, [[7, -20 - i * 11], [11, -20 - i * 11]], C.faint, 1.8);
  line(c, [[-8, -80], [-8, -16]], 'rgba(255,255,255,0.95)', 3);
  dot(c, 0, 4, 17, C.white, 2.8);
  dot(c, 0, 4, 11, C.pink, 0);
  dot(c, -4, 0, 3.5, 'rgba(255,255,255,0.85)', 0);
  c.restore();
}

function chestPiece(c, x, railY, gripY) {
  const tube = () => {
    c.moveTo(x, railY + 24);
    c.bezierCurveTo(x + 34, 392, x < 195 ? 20 : 370, 400, x < 195 ? 40 : 350, 490);
  };
  shape(c, null, tube, 10, C.ink);
  shape(c, null, tube, 5, C.thread);
  oval(c, x + 3, railY + 6, 29, 27, C.shadow, 0);
  dot(c, x, railY, 28, metal(c, x, railY, 28), 2.8);
  dot(c, x, railY, 19, 'rgba(255,253,247,0.62)', 2, C.faint);
  arc(c, x, railY, 23, Math.PI * 1.1, Math.PI * 1.55, 'rgba(255,255,255,0.95)', 3);
  dot(c, x, gripY, 17, C.coral, 2.8);
  [-5, 0, 5].forEach((dy) => line(c, [[x - 6, gripY + dy], [x + 6, gripY + dy]], C.deep, 1.8));
}

function needle(c, x, y, angle) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  shape(c, null, () => c.arc(0, -16, 22, 0.2, 2.6), 6, C.ink);
  shape(c, null, () => c.arc(0, -16, 22, 0.2, 2.6), 3, '#DDE8EC');
  c.restore();
}

function towelBase(c) {
  box(c, 54, 257, 294, 212, 26, C.shadow, 0);
  box(c, 48, 250, 294, 212, 26, '#F9F3E6', 3);
  for (let i = 0; i < 9; i += 1) line(c, [[66 + i * 32, 262], [66 + i * 32, 450]], 'rgba(169,194,160,0.28)', 8);
  [438, 448].forEach((y, i) => line(c, [[56, y], [334, y]], i ? C.honey : C.mint, i ? 2 : 6));
}

function cotton(c, x, y, clock) {
  const a = clock / 260;
  const px = x + Math.cos(a) * 6;
  const py = y + Math.sin(a) * 6;
  line(c, [[px + 8, py + 8], [px + 46, py + 52]], C.ink, 8);
  line(c, [[px + 8, py + 8], [px + 46, py + 52]], C.thread, 4.5);
  [[-7, 0], [6, -5], [5, 7], [-3, 8], [-2, -8]].forEach(([dx, dy]) => dot(c, px + dx, py + dy, 9, C.white, 1.6, C.faint));
  dot(c, px, py, 9, C.white, 0);
}

function wave(phase) {
  if (phase > 0.42 && phase < 0.48) return -16;
  if (phase >= 0.48 && phase < 0.56) return 10;
  return phase > 0.7 && phase < 0.8 ? -4 : 0;
}

function heartMonitor(c, spot, since) {
  const { x, y, w, h } = spot;
  box(c, x, y, w, h, 12, '#4F5F4A', 3);
  for (let i = 1; i < 5; i += 1) line(c, [[x + (w * i) / 5, y + 5], [x + (w * i) / 5, y + h - 5]], 'rgba(220,229,208,0.16)', 1.5);
  const pts = [];
  for (let i = 0; i <= 44; i += 1) {
    const phase = (((since / 1000 + i / 28) % 1) + 1) % 1;
    pts.push([x + 8 + (i / 44) * (w - 16), y + h / 2 + wave(phase)]);
  }
  line(c, pts, '#DCE5D0', 2.6);
  line(c, [[x + 8, y + 6], [x + w * 0.35, y + 6]], 'rgba(255,253,247,0.45)', 2.5);
}
return { thermometer, chestPiece, needle, towelBase, cotton, heartMonitor };
})();
modules['scenes-a'] = (() => {
const { C } = modules['palette'];
const { box, dot, oval, line, text, heart, shape, arrowBadge, targetRing, checkMark, arc, capsule, arrowGlyph, TAU } = modules['art'];
const { catBody, catHead, drawBed } = modules['cat'];
const { hasSprite, patientBody, patientHead } = modules['sprites'];
const { hintOn, hintPath } = modules['hints'];
const { moodOf, mouthOf, drawTeam, drawPatient, doneMark, pulseRing, chip, stepChips, stepBadge } = modules['scene-kit'];
const { clamp } = modules['micro-core'];
const { chestPiece, thermometer, towelBase } = modules['tools'];
const { PUR } = modules['micro-purrito'];
const { TEMP, activeDisc } = modules['micro-temperatura'];
const { PILL, mouthOpen } = modules['micro-pastilla'];
const { AUSC } = modules['micro-auscultar'];

const TOP = -Math.PI / 2;
const FAINT = C.faint;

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
  shape(c, '#FBF6EA', () => {
    c.moveTo(first[0], first[1]);
    rest.forEach(([x, y]) => c.lineTo(x, y));
    c.closePath();
  }, 3);
  const [, from, to] = FOLDED[name];
  line(c, [from, to].map(([x, y]) => [x + (x < 195 ? 9 : -9), y - 6]), C.mint, 5);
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
  box(c, flap.x + ox + 10, flap.y + oy + 10, flap.w - 20, flap.h - 20, 12, 'rgba(169,194,160,0.32)', 0);
  targetRing(c, target.x, target.y, 28, C.ink, [6, 6], 3);
  arrowBadge(c, fold.from.x + ox, fold.from.y + oy, fold.arrow, { r: 26 });
  if (v.hint && !s.drag) hintPath(c, fold.from, target, v.clock, { ring: C.ink, dots: false });
}

function purritoFace(s) {
  if (s.outcome) return s.outcome === 'win' ? 'joy' : 'nervous';
  if (s.drag) return 'surprised';
  return s.done ? 'relief' : 'nervous';
}

const PURRITO_MOOD = { joy: 'happy', nervous: 'worry', relief: 'sleep', surprised: 'idle' };

function drawPurrito(c, v) {
  const s = v.micro;
  drawBed(c);
  towelBase(c);
  const head = { x: 195, y: 162, r: 78, fur: s.fur };
  if (!patientBody(c, { fur: s.fur, head, bottom: 456 })) catBody(c, { fur: s.fur, x: 195, top: 206, bottom: 446, wide: 156, tail: false });
  const folded = s.outcome === 'win' ? ['up', 'right', 'left'] : s.list.slice(0, s.done);
  folded.forEach((name) => drawFolded(c, name));
  s.list.forEach((name, i) => {
    if (i > s.done) drawNextFold(c, name, i + 1);
  });
  const face = purritoFace(s);
  if (!patientHead(c, { ...head, mood: PURRITO_MOOD[face] })) catHead(c, { ...head, mood: moodOf(s), look: { x: 0, y: 0.5 }, mouth: mouthOf(s) });
  if (s.done < s.list.length) drawActiveFold(c, v, s.list[s.done]);
  if (s.list.length > 1) stepRow(c, s.list.length, s.done);
  drawTeam(c, 498);
}

function stepRow(c, total, done, y = 34) {
  for (let i = 0; i < total; i += 1) {
    const x = 195 + (i - (total - 1) / 2) * 46;
    if (i < done) doneMark(c, x, y, 13);
    else stepBadge(c, x, y, i + 1, i === done ? C.honey : C.white);
  }
}

function drawDisc(c, spot, order, clock) {
  if (order < 0) {
    doneMark(c, spot.x, spot.y, 24);
    return;
  }
  dot(c, spot.x, spot.y, TEMP.discR, 'rgba(255,255,255,0.85)', 0);
  targetRing(c, spot.x, spot.y, TEMP.discR, order === 0 ? C.ink : FAINT, [8, 7], 4);
  if (order === 0) pulseRing(c, spot.x, spot.y, TEMP.discR, clock, C.coral);
  else stepBadge(c, spot.x, spot.y, 2);
}

function drawPower(c, on, clock) {
  const { x, y, r } = TEMP.power;
  dot(c, x, y, r, on ? C.green : C.coral, 3.5);
  if (!on) pulseRing(c, x, y, r, clock, C.coral);
  arc(c, x, y, 17, TOP + 0.62, TOP + TAU - 0.62, C.ink, 6);
  line(c, [[x, y - 20], [x, y - 2]], C.ink, 6);
  if (on) doneMark(c, x + 30, y - 30, 12);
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
    thermometer(c, disc, total);
    drawReading(c, s, disc);
  }
  const spot = s.powered ? disc : TEMP.power;
  if (v.hint && !s.held && !s.outcome) hintOn(c, spot.x, spot.y, v.clock);
  if (s.bipAt >= 0 && (s.outcome || s.t - s.bipAt < 650)) chip(c, 195, 226, '¡Bip!', C.honey);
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
  if (live) pulseRing(c, x, y, r, clock, C.coral);
  dot(c, x, y, r - 4, live ? C.coral : C.white, 3.5);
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
  oval(c, x, y, 40, 34, '#6B3F52', 3.5);
  oval(c, x, y + 16, 25, 13, C.pink, 2.5);
  arc(c, x, y, 56, TOP, TOP + TAU * left, C.coral, 8);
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
  if (!hasSprite(s.fur)) line(c, [[x - 20, y], [x - 8, y + 7], [x, y], [x + 8, y + 7], [x + 20, y]], C.ink, 4);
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
  pulseRing(c, x, y, r, v.clock, C.coral);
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
  box(c, 64, 52, 262 * left, 8, 4, left > 0.35 ? C.green : C.honey, 0);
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
  dot(c, x, y, r - 4, on ? C.green : C.coral, 3.5);
  if (on) {
    checkMark(c, x, y, 20, C.white, 7);
    return;
  }
  pulseRing(c, x, y, r, clock, C.coral);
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
  heart(c, x, y, order ? 13 : 17 * (1 + 0.16 * Math.sin(clock / 90)), order ? C.rose : C.coral, 3);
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
  chestPiece(c, s.x, AUSC.railY, AUSC.fingerY + 6);
  if (s.progress > 0 && !s.outcome) arc(c, target, AUSC.railY, 48, TOP, TOP + TAU * clamp(s.progress / s.need, 0, 1), C.green, 9);
  if (s.outcome) return;
  if (v.device === 'key' && s.silenced) drawAuscKeys(c, s, target);
  if (v.hint) drawAuscHint(c, v, target);
}
return { purritoFace, drawPurrito, drawTemp, drawPill, drawAusc };
})();
modules['scenes-b'] = (() => {
const { C } = modules['palette'];
const { box, dot, oval, line, text, heart, shape, arrowGlyph, targetRing, checkMark, arc, crossMark, TAU } = modules['art'];
const { catBody, catEar, catHead, drawBed } = modules['cat'];
const { patientBody, patientHead, patientLongEars, tuckedBody } = modules['sprites'];
const { hintOn, hintPath, hintCircle } = modules['hints'];
const { moodOf, mouthOf, doneMark, drawTeam, drawPatient, pulseRing, chip, stepBadge } = modules['scene-kit'];
const { clamp } = modules['micro-core'];
const { cotton, heartMonitor, needle } = modules['tools'];
const { EAR, currentStain } = modules['micro-orejitas'];
const { currentPair } = modules['micro-sutura'];
const { PULSE, litButton, rested } = modules['micro-frecuencia'];
const { UI } = modules['copy'];

const TOP = -Math.PI / 2;
const FAINT = C.faint;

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
  if (live) needle(c, live.x, live.y, pair.a.x < pair.b.x ? 0 : Math.PI / 2);
  targetRing(c, pair.b.x, pair.b.y, 23, C.ink, [6, 6], 3.5);
  if (!s.outcome) pulseRing(c, pair.b.x, pair.b.y, 23, v.clock, C.coral);
  dot(c, pair.b.x, pair.b.y, 20, C.white, 3.2);
  text(c, 'B', pair.b.x, pair.b.y + 1, 18);
  pulseRing(c, pair.a.x, pair.a.y, 20, v.clock, C.white);
  dot(c, pair.a.x, pair.a.y, 20, C.coral, 3.2);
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
  const head = { x: 195, y: 104, r: 62, fur: s.fur, mood: moodOf(s) };
  if (!patientBody(c, { fur: s.fur, head, bottom: 460 })) catBody(c, { fur: s.fur, x: 195, top: 140, bottom: 452, wide: 236 });
  box(c, 40, 178, 322, 250, 34, C.shadow, 0);
  box(c, 34, 170, 322, 250, 34, C.lav, 3);
  box(c, 116, 184, 158, 222, 40, s.fur.body, 2.5, C.faint);
  cloth(c);
  if (!patientHead(c, head)) catHead(c, { ...head, look: { x: 0, y: 0.7 }, mouth: mouthOf(s) });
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
  catEar(c, { x: ORE.x + side * 60, y: 292, r: 158, side, fur, rot: side * 0.15, tall: 1.2, lw: 3.5 });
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
  if (s.drag && v.pointer) cotton(c, v.pointer.x, v.pointer.y, v.clock);
}

function drawStainDone(c, v, stain, i) {
  const s = v.micro;
  if (i === s.cleaned - 1 && s.cleanAt >= 0 && s.t - s.cleanAt < 420) pulseRing(c, stain.x, stain.y, 26, v.clock, C.coral);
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
    if (hot) pulseRing(c, x, y, 22, s.t, C.coral);
    dot(c, x, y, 22, hot ? C.coral : C.cream, 3);
    arrowGlyph(c, x, y, 22, dir, hot ? C.ink : FAINT);
  });
}

function drawEaredCat(c, s, stain) {
  const head = { ...ORE, fur: s.fur, mood: moodOf(s) };
  if (tuckedBody(c, { fur: s.fur, head, bottom: 640 }, 418)) {
    if (patientLongEars(c, head)) return;
  }
  catBody(c, { fur: s.fur, x: ORE.x, top: 350, bottom: 456, wide: 256 });
  bigEar(c, -1, s.fur);
  bigEar(c, 1, s.fur);
  catHead(c, {
    ...head,
    ears: 'none',
    mouth: mouthOf(s),
    look: { x: clamp((stain.x - ORE.x) / 150, -1, 1), y: clamp((stain.y - ORE.y) / 140, -1, 1) },
  });
}

function drawOrejas(c, v) {
  const s = v.micro;
  const stain = currentStain(s);
  drawBed(c);
  drawEaredCat(c, s, stain);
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
  const win = rested(s) && Math.abs(s.t - beat) <= PULSE.window;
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
      pulseRing(c, x, DOT_Y, 8.5, clock, C.honey);
      dot(c, x, DOT_Y, 8.5, C.honey, 2.6);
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
  if (lit) pulseRing(c, spot.x, spot.y, PULSE.r, clock, C.coral);
  dot(c, spot.x, spot.y, PULSE.r, lit ? C.coral : C.white, 3.5);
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
    crossMark(c, bad.x, bad.y, 18, C.deep, 8);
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
  box(c, PANEL.x, PANEL.y + 6, PANEL.w, PANEL.h, 26, 'rgba(112,94,150,0.24)', 0);
  box(c, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 26, C.white, 3.5);
  if (s.level < 3) [62, 256].forEach((x) => heartMonitor(c, { x, y: 380, w: 72, h: 52 }, s.t));
  drawPulseButtons(c, s, clock);
  if (s.nudgeAt >= 0 && s.t - s.nudgeAt < 700 && !s.outcome) chip(c, 195, 492, UI.waitRing, C.honey);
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
const { drawSutura, drawOrejas, drawPulse } = modules['scenes-b'];

const SCENES = {
  purrito: drawPurrito,
  temperatura: drawTemp,
  pastilla: drawPill,
  auscultar: drawAusc,
  sutura: drawSutura,
  orejitas: drawOrejas,
  frecuencia: drawPulse,
};

const drawMicro = (c, v) => SCENES[v.micro.id](c, v);
return { drawMicro };
})();
modules['hud'] = (() => {
const { C, SERIF, font } = modules['palette'];
const { box, dot, paintedHeart, text, checkMark, crossMark } = modules['art'];
const { clamp } = modules['micro-core'];
const { LIVES, phaseMs } = modules['game'];
const { hintMicro } = modules['microgames'];
const { JOURNEYS, ORDERS, UI } = modules['copy'];
const { journeyOf, progressOf } = modules['journey'];

const TALL = { sheet: { x: 6, y: 4, w: 378, h: 142 }, hearts: { x: 28, y: 29 }, round: { x: 185, y: 29 }, bar: { x: 14, y: 53, w: 258 }, order: { x: 195, y: 92, w: 350, size: 26, hint: 33 } };
const WIDE = { sheet: { x: 18, y: 26, w: 376, h: 290 }, hearts: { x: 58, y: 62 }, round: { x: 296, y: 62 }, bar: { x: 40, y: 98, w: 300 }, order: { x: 206, y: 210, w: 340, size: 38, hint: 50 } };
const BAR_H = 14;

function fitText(c, str, x, y, size, maxWidth, opts = {}) {
  c.save();
  font(c, size, 900, opts.family);
  const wide = c.measureText(str).width;
  c.restore();
  text(c, str, x, y, wide > maxWidth ? (size * maxWidth) / wide : size, opts);
}

function drawHearts(c, g, at) {
  const lost = g.phase === 'result' && g.micro.outcome === 'lose';
  for (let i = 0; i < LIVES; i += 1) {
    const shake = lost && i === g.lives ? Math.sin(g.t / 28) * 4 : 0;
    paintedHeart(c, at.x + i * 33 + shake, at.y, 14, i < g.lives ? C.life : '#E9DCC8');
  }
}

function barColor(left, clock) {
  if (left > 2000) return C.green;
  if (left > 1000) return C.honey;
  return Math.sin(clock / 60) > 0 ? '#C9584A' : C.coral;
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
  box(c, at.x, at.y, at.w, BAR_H + 6, 10, C.white, 2);
  if (k > 0.01) box(c, at.x + 3, at.y + 3, (at.w - 6) * k, BAR_H, 7, barColor(left, clock), 0);
  text(c, `${Math.ceil(clamp(left, 0, total) / 1000)} s`, at.x + at.w + 9, at.y + 11, 17, { align: 'left' });
}

function hintRows(micro, device, both) {
  const shown = both && device !== 'touch' ? ['mouse', 'key'] : [device];
  return shown.map((name) => hintMicro(micro, name));
}

function drawResult(c, g, at) {
  const win = g.micro.outcome === 'win';
  const grow = 1 + 0.12 * Math.max(0, 1 - g.t / 160);
  c.save();
  c.translate(at.x, at.y + 12);
  c.scale(grow, grow);
  box(c, -at.w / 2, -27, at.w, 54, 18, win ? C.soft : C.rose, 2.5);
  dot(c, -at.w / 2 + 29, 0, 17, win ? C.green : C.pink, 3);
  if (win) checkMark(c, -at.w / 2 + 29, 0, 14, C.white, 5);
  else crossMark(c, -at.w / 2 + 29, 0, 6, C.white, 5);
  fitText(c, g.lastWhy, 21, 1, 23, at.w - 74, { family: SERIF });
  c.restore();
}

function drawOrder(c, g, at, device) {
  if (g.phase === 'result') {
    drawResult(c, g, at);
    return;
  }
  const pop = g.phase === 'intro' ? 1 + 0.16 * Math.max(0, 1 - g.t / 220) : 1;
  fitText(c, ORDERS[g.micro.id], at.x, at.y, at.size * pop, at.w, { family: SERIF });
  const hy = at.y + at.hint;
  const pw = Math.min(at.w, 344);
  hintRows(g.micro, device, at === WIDE.order).forEach((row, i) => {
    box(c, at.x - pw / 2, hy - 16 + i * 36, pw, 32, 16, C.soft, 1.6);
    fitText(c, row, at.x, hy + 1 + i * 36, 17, pw - 22);
  });
}

function roundLabel(g) {
  if (g.endless) return `${UI.roundWord} ${g.round}`;
  const { at, total } = progressOf(g);
  return `${g.finale ? UI.finaleWord : JOURNEYS[journeyOf(g)].name} ${at}/${total}`;
}

function drawSheet(c, { x, y, w, h }) {
  box(c, x + 3, y + 5, w, h, 18, C.shadow, 0);
  box(c, x, y, w, h, 18, 'rgba(255,249,238,0.95)', 2, C.ink);
}

function drawHud(c, g, { layout, clock, device }) {
  const at = layout.wide ? WIDE : TALL;
  drawSheet(c, at.sheet);
  drawHearts(c, g, at.hearts);
  text(c, roundLabel(g), at.round.x, at.round.y, 16);
  drawBar(c, g, at.bar, clock);
  drawOrder(c, g, at.order, device);
}

function centerOf(layout) {
  return { x: layout.field.ox + 195 * layout.field.k, y: layout.field.oy + 250 * layout.field.k };
}

function drawReady(c, g, layout) {
  const { x, y } = centerOf(layout);
  c.save();
  c.translate(x, y);
  box(c, -92, -32, 184, 64, 24, C.honey, 2.5);
  text(c, UI.hintGo, 0, 1, 30, { family: SERIF });
  c.restore();
}

function drawGo(c, g, layout) {
  const { ox, oy, k } = layout.field;
  c.save();
  c.globalAlpha = 1 - g.t / 320;
  const inset = 5 + g.t / 40;
  box(c, ox + inset, oy + inset, 390 * k - inset * 2, 520 * k - inset * 2, 30, null, 7, C.honey);
  c.restore();
}

function drawSwap(c, g, layout) {
  c.save();
  c.globalAlpha = clamp(g.t / 130, 0, 1);
  c.fillStyle = C.paper;
  c.fillRect(0, 0, layout.w, layout.h);
  c.restore();
}

function drawOverlay(c, g, layout) {
  if (g.phase === 'swap') drawSwap(c, g, layout);
  else if (g.phase === 'intro' && g.actT > 0) drawReady(c, g, layout);
  else if (g.phase === 'act' && g.t < 320) drawGo(c, g, layout);
}
return { drawHud, drawOverlay };
})();
modules['landscape'] = (() => {
const { LIGHTS } = modules['palette'];
const { dot, line, shape, arc, box, oval } = modules['art'];

const RIDGES = [[0.2, 0.74], [0.27, 0.6], [0.34, 0.46]];

function skyFill(c, w, h, L) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, L.sky[0]);
  g.addColorStop(1, L.sky[1]);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}

function orb(c, w, h, L, s, at) {
  const x = w * at[0];
  const y = h * at[1];
  const g = c.createRadialGradient(x, y, 0, x, y, s * 0.42);
  g.addColorStop(0, L.glow);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  dot(c, x, y, s * 0.085, L.orb, 0);
}

function stars(c, w, h, clock) {
  for (let i = 0; i < 26; i += 1) {
    const twinkle = 0.45 + 0.4 * Math.sin(clock / 500 + i * 2.1);
    dot(c, ((i * 97) % 100) * 0.01 * w, ((i * 41) % 46) * 0.01 * h, 1 + (i % 3) * 0.5, `rgba(255,243,221,${twinkle.toFixed(2)})`, 0);
  }
}

function hills(c, w, h, color, base, wave) {
  shape(c, color, () => {
    c.moveTo(0, h);
    c.lineTo(0, base);
    c.bezierCurveTo(w * 0.22, base - wave, w * 0.36, base + wave * 0.7, w * 0.56, base - wave * 0.2);
    c.bezierCurveTo(w * 0.74, base - wave * 1.1, w * 0.86, base + wave * 0.3, w, base - wave * 0.4);
    c.lineTo(w, h);
  }, 0);
}

function peakPath(c, x, base, s) {
  c.moveTo(x - 0.72 * s, base);
  c.bezierCurveTo(x - 0.46 * s, base - 0.08 * s, x - 0.4 * s, base - 0.5 * s, x - 0.27 * s, base - 0.68 * s);
  c.quadraticCurveTo(x - 0.28 * s, base - 0.86 * s, x - 0.23 * s, base - 0.93 * s);
  c.quadraticCurveTo(x - 0.15 * s, base - 0.88 * s, x - 0.1 * s, base - 0.79 * s);
  c.quadraticCurveTo(x, base - 0.81 * s, x + 0.1 * s, base - 0.79 * s);
  c.quadraticCurveTo(x + 0.15 * s, base - 0.88 * s, x + 0.23 * s, base - 0.93 * s);
  c.quadraticCurveTo(x + 0.28 * s, base - 0.86 * s, x + 0.27 * s, base - 0.68 * s);
  c.bezierCurveTo(x + 0.4 * s, base - 0.5 * s, x + 0.46 * s, base - 0.08 * s, x + 0.72 * s, base);
  c.closePath();
}

function snowCap(c, x, base, s) {
  shape(c, 'rgba(255,249,238,0.92)', () => {
    c.moveTo(x - 0.4 * s, base - s);
    c.lineTo(x + 0.4 * s, base - s);
    c.lineTo(x + 0.36 * s, base - 0.46 * s);
    [[0.24, 0.38], [0.15, 0.49], [0.05, 0.33], [-0.06, 0.46], [-0.17, 0.35], [-0.25, 0.48], [-0.37, 0.42]].forEach(([px, py]) => c.lineTo(x + px * s, base - py * s));
    c.closePath();
  }, 0);
}

function peakFace(c, x, base, s, color) {
  const y = base - 0.62 * s;
  const lw = Math.max(1.4, s * 0.014);
  [-1, 1].forEach((side) => {
    arc(c, x + side * 0.12 * s, y - 0.015 * s, 0.045 * s, 0.35, Math.PI - 0.35, color, lw);
    arc(c, x + side * 0.024 * s, y + 0.055 * s, 0.024 * s, 0.1, Math.PI - 0.1, color, lw);
    [0.03, 0.06].forEach((dy, i) => line(c, [[x + side * 0.17 * s, y + dy * s], [x + side * 0.27 * s, y + (dy + (i ? 0.02 : -0.012)) * s]], color, lw * 0.7));
  });
  oval(c, x, y + 0.035 * s, 0.02 * s, 0.014 * s, color, 0);
}

function ridges(c, x, base, s) {
  RIDGES.forEach(([dx, up]) => {
    [-1, 1].forEach((side) => {
      line(c, [[x + side * (0.74 - up * 0.6) * s, base - (up - 0.34) * s], [x + side * (0.5 - dx) * s, base - (up - 0.38) * s]], 'rgba(121,84,61,0.14)', s * 0.035);
    });
  });
}

function clinic(c, x, y, s) {
  box(c, x - 0.5 * s, y - 0.62 * s, s, 0.62 * s, 3, '#FFF3DD', 0);
  shape(c, '#79543D', () => {
    c.moveTo(x - 0.62 * s, y - 0.58 * s);
    c.lineTo(x, y - 1.04 * s);
    c.lineTo(x + 0.62 * s, y - 0.58 * s);
    c.closePath();
  }, 0);
  box(c, x - 0.13 * s, y - 0.36 * s, 0.26 * s, 0.36 * s, 3, '#83C9B3', 0);
  [-0.33, 0.33].forEach((dx) => box(c, x + dx * s - 0.09 * s, y - 0.44 * s, 0.18 * s, 0.18 * s, 2, '#EAB653', 0));
  line(c, [[x, y - 0.86 * s], [x, y - 0.68 * s]], '#FFF9EE', s * 0.05);
  line(c, [[x - 0.09 * s, y - 0.77 * s], [x + 0.09 * s, y - 0.77 * s]], '#FFF9EE', s * 0.05);
}

function tailPath(c, w, h, s) {
  c.save();
  c.beginPath();
  c.moveTo(w * 0.79, h * 0.78);
  c.bezierCurveTo(w * 0.58, h * 0.83, w * 0.92, h * 0.88, w * 0.46, h * 1.02);
  c.strokeStyle = 'rgba(255,243,221,0.78)';
  c.lineWidth = s * 0.06;
  c.lineCap = 'round';
  c.stroke();
  c.restore();
}

function drawLandscape(c, w, h, name, clock = 0, { size = 1, orbAt = [0.2, 0.24] } = {}) {
  const L = LIGHTS[name];
  const s = Math.min(w * 0.92, h * 0.86) * size;
  const base = h * 0.76;
  skyFill(c, w, h, L);
  if (name === 'night') stars(c, w, h, clock);
  orb(c, w, h, L, s, orbAt);
  hills(c, w, h, L.far, h * 0.62, h * 0.09);
  shape(c, L.hill, () => peakPath(c, w / 2, base, s), 0);
  c.save();
  c.beginPath();
  peakPath(c, w / 2, base, s);
  c.clip();
  snowCap(c, w / 2, base, s);
  ridges(c, w / 2, base, s);
  c.restore();
  peakFace(c, w / 2, base, s, L.face);
  hills(c, w, h, L.field, h * 0.75, h * 0.035);
  tailPath(c, w, h, s);
  clinic(c, w * 0.79, h * 0.785, s * 0.17);
}

function drawRain(c, w, h, clock, count = 34) {
  for (let i = 0; i < count; i += 1) {
    const x = ((i * 71) % 100) * 0.01 * w;
    const y = (((i * 37) % 100) * 0.01 * h + clock * (0.22 + (i % 4) * 0.03)) % h;
    line(c, [[x, y], [x - 3, y + 13]], 'rgba(255,253,247,0.55)', 1.6);
  }
}
return { drawLandscape, drawRain };
})();
modules['texture'] = (() => {
const TILE = 180;
const cache = { grain: null };

function makeGrain() {
  const tile = document.createElement('canvas');
  tile.width = TILE;
  tile.height = TILE;
  const c = tile.getContext('2d');
  const image = c.createImageData(TILE, TILE);
  for (let i = 0; i < image.data.length; i += 4) {
    const light = Math.random() < 0.5;
    image.data[i] = light ? 255 : 92;
    image.data[i + 1] = light ? 250 : 78;
    image.data[i + 2] = light ? 236 : 120;
    image.data[i + 3] = Math.random() * 26;
  }
  c.putImageData(image, 0, 0);
  for (let i = 0; i < 46; i += 1) {
    const x = Math.random() * TILE;
    const y = Math.random() * TILE;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.random() * 14 - 7, y + Math.random() * 8 - 4);
    c.strokeStyle = i % 2 ? 'rgba(255,253,247,0.22)' : 'rgba(112,94,150,0.10)';
    c.lineWidth = 0.8;
    c.stroke();
  }
  return tile;
}

function paperGrain(c, w, h) {
  cache.grain ||= makeGrain();
  c.fillStyle = c.createPattern(cache.grain, 'repeat');
  c.fillRect(0, 0, w, h);
}

function washes(c, w, h, color) {
  for (let i = 0; i < 9; i += 1) {
    const x = ((i * 61 + 13) % 100) * 0.01 * w;
    const y = ((i * 43 + 7) % 100) * 0.01 * h;
    const r = 60 + ((i * 29) % 70);
    const g = c.createRadialGradient(x, y, r * 0.3, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.86, color);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
}
return { paperGrain, washes };
})();
modules['backdrop'] = (() => {
const { clamp } = modules['micro-core'];
const { drawLandscape } = modules['landscape'];

const ART = {
  cover: { src: './assets/bg-cover-ghibli.webp', focus: 0.12, edge: 822 / 1024 },
  clinic: { src: './assets/bg-clinic-ghibli.webp', focus: 0, edge: 801 / 1024 },
  morning: { src: './assets/journey-morning-ghibli.webp' },
  rain: { src: './assets/journey-rain-ghibli.webp' },
  night: { src: './assets/journey-night-ghibli.webp' },
};
const PANE = [[0, 0.143], [0.135, 0.183], [0.135, 0.552], [0, 0.572]];
const TINTS = { morning: null, rain: '#C3D3DA', night: '#A99BC6' };
const images = {};

function preloadBackdrops() {
  Object.entries(ART).forEach(([name, { src }]) => {
    images[name] = new Image();
    images[name].src = src;
  });
}

const backdropReady = (name) => Boolean(images[name]?.naturalWidth);

function placement(name, { w, h, field }, counterY) {
  const { naturalWidth, naturalHeight } = images[name];
  const { focus, edge } = ART[name];
  const scale = Math.max(w / naturalWidth, h / naturalHeight);
  const iw = naturalWidth * scale;
  const ih = naturalHeight * scale;
  return { x: (w - iw) * focus, y: clamp(field.oy + counterY * field.k - edge * ih, h - ih, 0), iw, ih };
}

function titleVeil(c, { w, h, wide }) {
  const g = wide ? c.createLinearGradient(w, 0, w * 0.45, 0) : c.createLinearGradient(0, 0, 0, h * 0.4);
  g.addColorStop(0, 'rgba(255,249,238,0.86)');
  g.addColorStop(0.6, 'rgba(255,249,238,0.62)');
  g.addColorStop(1, 'rgba(255,249,238,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}

function tint(c, { w, h }, color) {
  if (!color) return;
  c.save();
  c.globalCompositeOperation = 'multiply';
  c.fillStyle = color;
  c.fillRect(0, 0, w, h);
  c.restore();
}

function drawBackdrop(c, name, layout, light, counterY) {
  const { x, y, iw, ih } = placement(name, layout, counterY);
  c.drawImage(images[name], x, y, iw, ih);
  if (name === 'cover') titleVeil(c, layout);
  else tint(c, layout, TINTS[light]);
}

function drawScenery(c, name, { w, h, view = 0.8, clock }) {
  if (!backdropReady(name)) {
    drawLandscape(c, w, h, name, clock);
    return { x: 0, y: 0, iw: w, ih: h };
  }
  const { naturalWidth, naturalHeight } = images[name];
  const scale = Math.max(w / naturalWidth, h / naturalHeight);
  const iw = naturalWidth * scale;
  const ih = naturalHeight * scale;
  const spot = { x: (w - iw) * 0.6, y: (h - ih) * view, iw, ih };
  c.drawImage(images[name], spot.x, spot.y, iw, ih);
  return spot;
}

function panePath(c, layout, counterY) {
  const { x, y, iw, ih } = placement('clinic', layout, counterY);
  PANE.forEach(([px, py]) => c.lineTo(x + px * iw, y + py * ih));
  c.closePath();
}
return { preloadBackdrops, backdropReady, drawBackdrop, drawScenery, panePath };
})();
modules['room'] = (() => {
const { C, LIGHTS } = modules['palette'];
const { box, dot, oval, line, shape, rr, heart } = modules['art'];
const { drawLandscape, drawRain } = modules['landscape'];
const { paperGrain, washes } = modules['texture'];
const { backdropReady, drawBackdrop, panePath } = modules['backdrop'];

const WINDOW = { x: 14, y: 14, w: 218, h: 236 };
const COUNTER_Y = 398;
const cache = { key: '', layer: null };

function wall(c, L) {
  const g = c.createLinearGradient(-420, -200, 420, 420);
  g.addColorStop(0, L.wall[0]);
  g.addColorStop(1, L.wall[1]);
  c.fillStyle = g;
  c.fillRect(-500, -320, 1700, 1100);
  c.fillStyle = L.panel;
  c.globalAlpha = 0.55;
  c.fillRect(-500, 292, 1700, 120);
  c.globalAlpha = 1;
  for (let x = -480; x < 1200; x += 44) line(c, [[x, 300], [x, 400]], 'rgba(112,94,150,0.10)', 2);
  line(c, [[-500, 292], [1200, 292]], 'rgba(255,253,247,0.65)', 6);
}

function windowPath(c) {
  const { x, y, w, h } = WINDOW;
  c.moveTo(x, y + h);
  c.lineTo(x, y + 74);
  c.quadraticCurveTo(x, y, x + 74, y);
  c.lineTo(x + w - 74, y);
  c.quadraticCurveTo(x + w, y, x + w, y + 74);
  c.lineTo(x + w, y + h);
  c.closePath();
}

function drawWindow(c, name) {
  const { x, y, w, h } = WINDOW;
  shape(c, C.shadow, () => {
    c.save();
    c.translate(6, 8);
    windowPath(c);
    c.restore();
  }, 0);
  c.save();
  c.beginPath();
  windowPath(c);
  c.clip();
  c.translate(x - 96, y);
  drawLandscape(c, w + 110, h, name, 0, { size: 0.76, orbAt: [0.37, 0.2] });
  c.restore();
  shape(c, null, () => windowPath(c), 11, '#FFF9EE');
  shape(c, null, () => windowPath(c), 2, 'rgba(40,85,104,0.35)');
  line(c, [[x + w / 2, y + 4], [x + w / 2, y + h]], '#FFF9EE', 6);
  line(c, [[x + 4, y + 104], [x + w - 4, y + 104]], '#FFF9EE', 6);
  box(c, x - 12, y + h - 4, w + 24, 14, 6, '#FFF9EE', 2, 'rgba(40,85,104,0.35)');
}

function jar(c, x, y, w, h, fill) {
  box(c, x, y - h, w, h, 7, 'rgba(255,253,247,0.6)', 2, C.faint);
  box(c, x + 3, y - h * 0.62, w - 6, h * 0.58, 5, fill, 0);
  box(c, x + 1, y - h - 6, w - 2, 9, 4, '#D9B98C', 2, C.faint);
  line(c, [[x + 6, y - h + 8], [x + 6, y - 9]], 'rgba(255,253,247,0.8)', 3);
}

function plant(c, x, y) {
  [[-0.9, 26], [-0.35, 36], [0.25, 38], [0.8, 28]].forEach(([a, len]) => {
    oval(c, x + Math.sin(a) * len * 0.6, y - 20 - Math.cos(a) * len * 0.5, 7, len * 0.5, '#7FB59A', 1.6, C.faint, a);
  });
  shape(c, '#CF9A78', () => {
    c.moveTo(x - 16, y - 22);
    c.lineTo(x + 16, y - 22);
    c.lineTo(x + 11, y);
    c.lineTo(x - 11, y);
    c.closePath();
  }, 2, C.faint);
}

function picture(c, x, y) {
  box(c, x + 4, y + 5, 74, 62, 5, C.shadow, 0);
  box(c, x, y, 74, 62, 5, '#D9B98C', 2, C.faint);
  box(c, x + 6, y + 6, 62, 50, 3, C.cream, 0);
  [[20, '#EDB67C'], [44, '#B98360']].forEach(([dx, color]) => {
    dot(c, x + dx + 5, y + 38, 12, color, 0);
    shape(c, color, () => {
      c.moveTo(x + dx - 6, y + 34);
      c.lineTo(x + dx - 4, y + 19);
      c.lineTo(x + dx + 5, y + 27);
      c.lineTo(x + dx + 14, y + 19);
      c.lineTo(x + dx + 16, y + 34);
    }, 0);
  });
  heart(c, x + 37, y + 16, 5, C.pink, 0);
}

function shelf(c, y) {
  box(c, 262, y, 260, 11, 4, '#D3A56E', 2, C.faint);
  box(c, 262, y + 11, 260, 7, 0, C.shadow, 0);
}

function lamp(c, on) {
  line(c, [[368, 268], [368, 214]], '#A8815A', 5);
  oval(c, 368, 270, 17, 5, '#A8815A', 0);
  shape(c, on ? '#FFE0A0' : '#EFD9B4', () => {
    c.moveTo(354, 184);
    c.lineTo(382, 184);
    c.lineTo(394, 218);
    c.lineTo(342, 218);
    c.closePath();
  }, 2, C.faint);
}

function counter(c, L) {
  const g = c.createLinearGradient(0, COUNTER_Y, 0, 540);
  g.addColorStop(0, L.counter[0]);
  g.addColorStop(1, L.counter[1]);
  c.fillStyle = g;
  c.fillRect(-500, COUNTER_Y, 1700, 300);
  line(c, [[-500, COUNTER_Y], [1200, COUNTER_Y]], 'rgba(255,249,238,0.75)', 4);
  for (let i = 0; i < 9; i += 1) {
    const y = COUNTER_Y + 14 + i * 15;
    const x = -460 + ((i * 173) % 260);
    line(c, [[x, y], [x + 290, y + 3], [x + 640, y - 2]], 'rgba(112,72,60,0.10)', 2);
  }
}

function props(c, name) {
  picture(c, 292, 30);
  shelf(c, 156);
  jar(c, 300, 156, 24, 34, '#C6DDE2');
  jar(c, 330, 156, 20, 26, '#EBCB88');
  plant(c, 372, 156);
  shelf(c, 272);
  jar(c, 304, 272, 26, 30, '#CFC2E2');
  lamp(c, name === 'night');
}

function drawnRoom(c, layout, name) {
  const { ox, oy, k } = layout.field;
  c.save();
  c.translate(ox, oy);
  c.scale(k, k);
  wall(c, LIGHTS[name]);
  drawWindow(c, name);
  props(c, name);
  counter(c, LIGHTS[name]);
  c.restore();
  washes(c, layout.w, layout.h, 'rgba(255,253,247,0.16)');
}

function buildLayer(canvas, layout, name, art) {
  const layer = document.createElement('canvas');
  layer.width = canvas.width;
  layer.height = canvas.height;
  const c = layer.getContext('2d');
  c.scale(canvas.width / layout.w, canvas.height / layout.h);
  if (art) drawBackdrop(c, art, layout, name, COUNTER_Y);
  else drawnRoom(c, layout, name);
  return layer;
}

function motes(c, clock, color) {
  for (let i = 0; i < 12; i += 1) {
    const x = 30 + ((i * 83 + clock / 60) % 250);
    const y = 300 - ((i * 47 + clock / 45) % 280);
    dot(c, x, y, 1.4 + (i % 3) * 0.6, color, 0);
  }
}

function windowRain(c, clock) {
  c.save();
  c.beginPath();
  windowPath(c);
  c.clip();
  c.translate(WINDOW.x, WINDOW.y);
  drawRain(c, WINDOW.w, WINDOW.h, clock);
  c.restore();
}

function lampGlow(c, clock) {
  const r = 150 + Math.sin(clock / 800) * 5;
  const g = c.createRadialGradient(368, 206, 4, 368, 206, r);
  g.addColorStop(0, 'rgba(255,218,140,0.62)');
  g.addColorStop(1, 'rgba(255,218,140,0)');
  c.fillStyle = g;
  c.fillRect(368 - r, 206 - r, r * 2, r * 2);
}

function paneRain(c, layout, clock) {
  c.save();
  c.beginPath();
  panePath(c, layout, COUNTER_Y);
  c.clip();
  drawRain(c, layout.w, layout.h, clock, 90);
  c.restore();
}

const LIVE = {
  morning: (c, clock) => motes(c, clock, 'rgba(255,253,240,0.75)'),
  rain: windowRain,
  night: lampGlow,
};

function drawRoom(c, canvas, layout, name, clock, backdrop = 'clinic') {
  const art = backdropReady(backdrop) ? backdrop : '';
  const key = `${canvas.width}x${canvas.height}-${layout.field.ox},${layout.field.oy}-${name}-${art}`;
  if (cache.key !== key) Object.assign(cache, { key, layer: buildLayer(canvas, layout, name, art) });
  c.drawImage(cache.layer, 0, 0, layout.w, layout.h);
  if (art && name === 'rain') {
    paneRain(c, layout, clock);
    return;
  }
  const { ox, oy, k } = layout.field;
  c.save();
  c.translate(ox, oy);
  c.scale(k, k);
  LIVE[name](c, clock);
  c.restore();
}

function sunbeam(c, layout, L) {
  const { ox, oy, k } = layout.field;
  const g = c.createLinearGradient(ox, oy, ox + 330 * k, oy + 430 * k);
  g.addColorStop(0, L.glow);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(ox + 20 * k, oy + 20 * k);
  c.lineTo(ox + 230 * k, oy + 20 * k);
  c.lineTo(ox + 400 * k, oy + 470 * k);
  c.lineTo(ox + 110 * k, oy + 470 * k);
  c.closePath();
  c.fill();
}

function branch(c, x, y, side, clock) {
  c.save();
  c.translate(x, y);
  c.rotate(side * (0.06 + Math.sin(clock / 1100) * 0.03));
  [[-16, 20, 0.5], [6, 34, 0.1], [22, 14, -0.5]].forEach(([dx, dy, rot]) => oval(c, side * dx, dy, 10, 27, 'rgba(126,152,104,0.80)', 0, C.ink, side * rot));
  c.restore();
}

function drawAmbient(c, layout, name, clock) {
  const { w, h } = layout;
  const { ox, oy, k } = layout.field;
  const L = LIGHTS[name];
  c.save();
  c.globalAlpha = 0.45;
  if (name !== 'night' && !backdropReady('clinic')) sunbeam(c, layout, L);
  c.restore();
  branch(c, ox + 384 * k, oy - 8, -1, clock);
  const g = c.createRadialGradient(w / 2, h * 0.58, Math.min(w, h) * 0.36, w / 2, h * 0.58, Math.max(w, h) * 0.66);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(1, L.edge);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  paperGrain(c, w, h);
}

function roundedClip(c, x, y, w, h, r) {
  c.beginPath();
  rr(c, x, y, w, h, r);
  c.clip();
}
return { WINDOW, drawRoom, drawAmbient, roundedClip };
})();
modules['journey-card'] = (() => {
const { C, SERIF } = modules['palette'];
const { box, dot, line, text, paintedHeart, checkMark } = modules['art'];
const { drawRain } = modules['landscape'];
const { drawScenery } = modules['backdrop'];
const { drawWalker } = modules['sprites'];
const { paperGrain } = modules['texture'];
const { clamp } = modules['micro-core'];
const { journeyOf, lightOf, JOURNEY_COUNT } = modules['journey'];
const { JOURNEYS, UI } = modules['copy'];
const { SKIP_AFTER_MS } = modules['game'];

const WALK_MS = 3600;

function pips(c, x, y, current) {
  for (let i = 0; i < JOURNEY_COUNT; i += 1) {
    const px = x + (i - 1) * 42;
    if (i) line(c, [[px - 28, y], [px - 14, y]], C.faint, 3);
    dot(c, px, y, 13, i < current ? C.green : i === current ? C.honey : C.cream, 2.5);
    if (i < current) checkMark(c, px, y, 9, C.white, 3);
    else text(c, String(i + 1), px, y + 1, 16);
  }
}

function healBadge(c, x, y, t) {
  const pop = 1 + 0.25 * Math.max(0, 1 - Math.abs(t - 500) / 260);
  c.save();
  c.translate(x, y);
  c.scale(pop, pop);
  box(c, -66, -17, 132, 34, 17, C.soft, 2);
  paintedHeart(c, -48, 0, 10, C.life);
  text(c, UI.healed, 12, 1, 16);
  c.restore();
}

function label(c, g, layout) {
  const index = journeyOf(g);
  const copy = JOURNEYS[index];
  const slide = 1 - clamp(g.t / 320, 0, 1);
  c.save();
  c.translate(layout.wide ? 306 : layout.w / 2, layout.h - 176 + slide * 60);
  box(c, -165, -96, 338, 242, 16, C.shadow, 0);
  box(c, -169, -102, 338, 242, 16, C.cream, 2);
  c.save();
  c.setLineDash([5, 6]);
  box(c, -160, -93, 320, 224, 11, null, 1.6, C.faint);
  c.restore();
  const over = index < JOURNEY_COUNT ? `${UI.journeyWord} ${index + 1} · ${copy.name}` : copy.name;
  text(c, over, 0, -66, 19, { fill: C.leaf });
  text(c, copy.title, 0, -34, 27, { family: SERIF, weight: 700 });
  copy.goal.forEach((row, i) => text(c, row, 0, 0 + i * 21, 17, { weight: 700 }));
  if (g.healed) healBadge(c, 0, 54, g.t);
  else pips(c, 0, 54, index);
  if (g.t > SKIP_AFTER_MS) text(c, UI.skip, 0, 102, 16, { weight: 700, fill: C.leaf });
  c.restore();
}

function drawJourney(c, g, layout, clock) {
  const name = lightOf(g);
  const { w, h, wide } = layout;
  const land = wide ? h : h - 226;
  const scene = drawScenery(c, name, { w, h: land, clock });
  if (!wide) {
    c.fillStyle = C.paper;
    c.fillRect(0, land - 1, w, h - land + 1);
  }
  const k = clamp(g.t / WALK_MS, 0, 1);
  const from = wide ? 0.58 : 0.14;
  const x = w * (from + k * (0.74 - from));
  const u = (x - scene.x) / scene.iw;
  drawWalker(c, { x, feet: scene.y + scene.ih * (0.79 + 0.12 * u), height: wide ? 190 : 138, name, clock });
  if (name === 'rain') drawRain(c, w, land, clock, 60);
  label(c, g, layout);
  paperGrain(c, w, h);
}
return { drawJourney };
})();
modules['doctors'] = (() => {
const { C } = modules['palette'];
const { line, shape } = modules['art'];
const { catBody, catHead } = modules['cat'];
const { patientBody, patientHead } = modules['sprites'];

function blanket(c, x, y, r) {
  shape(c, '#F7F1E4', () => {
    c.moveTo(x - r * 0.9, y + r * 0.86);
    c.quadraticCurveTo(x - r * 1.35, y + r * 2, x - r * 0.8, y + r * 2.4);
    c.lineTo(x + r * 0.8, y + r * 2.4);
    c.quadraticCurveTo(x + r * 1.35, y + r * 2, x + r * 0.9, y + r * 0.86);
    c.quadraticCurveTo(x, y + r * 1.36, x - r * 0.9, y + r * 0.86);
  }, 2);
  line(c, [[x + r * 0.86, y + r * 0.95], [x - r * 0.45, y + r * 2.35]], C.mint, 5);
}

function drawSwaddled(c, { x, y, r, fur, mood }) {
  const head = { x, y, r, fur };
  const painted = patientBody(c, { fur, head, bottom: y + r * 2.4 });
  if (!painted) catBody(c, { fur, x, top: y + r * 0.5, bottom: y + r * 2.3, wide: r * 2.1, tail: false, paws: false });
  blanket(c, x, y, r);
  if (!patientHead(c, { ...head, mood })) catHead(c, { ...head, mood, mouth: 'smile' });
}
return { drawSwaddled };
})();
modules['photo'] = (() => {
const { C, SERIF } = modules['palette'];
const { box, text, petal } = modules['art'];
const { drawScenery } = modules['backdrop'];
const { drawSwaddled } = modules['doctors'];
const { drawDoctor } = modules['sprites'];
const { paperGrain } = modules['texture'];
const { roundedClip } = modules['room'];
const { clamp } = modules['micro-core'];
const { UI } = modules['copy'];

const W = 330;
const H = 268;

function portrait(c, fur, clock) {
  c.save();
  roundedClip(c, -W / 2 + 14, -H / 2 + 14, W - 28, 196, 6);
  c.translate(-W / 2, -H / 2);
  drawScenery(c, 'night', { w: W, h: 224, view: 0.2, clock });
  c.fillStyle = 'rgba(255,205,130,0.20)';
  c.fillRect(0, 0, W, H);
  drawDoctor(c, 0, { x: 80, y: 100, r: 42 });
  drawDoctor(c, 1, { x: 250, y: 100, r: 42 });
  drawSwaddled(c, { x: 165, y: 138, r: 38, fur, mood: 'happy' });
  c.restore();
}

function drawPhoto(c, { x, y, scale, fur, clock }) {
  c.save();
  c.translate(x, y);
  c.rotate(-0.035);
  c.scale(scale, scale);
  box(c, -W / 2 + 6, -H / 2 + 9, W, H, 8, C.shadow, 0);
  box(c, -W / 2, -H / 2, W, H, 8, C.cream, 2, C.ink);
  box(c, -W / 2 + 11, -H / 2 + 11, W - 22, 202, 7, '#EADBC0', 0);
  portrait(c, fur, clock);
  text(c, UI.dedicationCats, 0, H / 2 - 28, 18, { family: SERIF, weight: 700 });
  c.restore();
  box(c, x - 34, y - (H / 2) * scale - 14, 68, 24, 3, 'rgba(234,182,83,0.72)', 0);
}

const SPARKS = [[42, 96, 9], [350, 90, 8], [30, 300, 7], [362, 306, 9]];

function drawMemory(c, layout, fur, clock) {
  const { w, h, wide } = layout;
  drawScenery(c, 'night', { w, h, clock });
  c.fillStyle = 'rgba(255,196,120,0.10)';
  c.fillRect(0, 0, w, h);
  if (wide) drawPhoto(c, { x: 224, y: 300, scale: 1.18, fur, clock });
  else {
    drawPhoto(c, { x: w / 2, y: 158 + (h - 660) * 0.3, scale: 1, fur, clock });
    SPARKS.forEach(([sx, sy, r], i) => petal(c, sx + Math.sin(clock / 700 + i) * 8, sy, r, C.honey, clock / 900 + i));
  }
  paperGrain(c, w, h);
}

function stamp(c, layout, t) {
  const k = clamp((t - 450) / 200, 0, 1);
  if (!k) return;
  c.save();
  c.globalAlpha = k;
  c.translate(layout.w / 2, layout.h * 0.72);
  c.rotate(-0.08);
  c.scale(1.5 - 0.5 * k, 1.5 - 0.5 * k);
  box(c, -150, -38, 300, 76, 16, C.cream, 5, C.green);
  text(c, UI.discharged, 0, 1, 34, { fill: C.leaf, family: SERIF, weight: 700 });
  c.restore();
}

function drawDischarge(c, g, layout, clock) {
  drawMemory(c, layout, g.finale.fur, clock);
  stamp(c, layout, g.t);
  const flash = clamp(1 - g.t / 420, 0, 1) * 0.8;
  if (!flash) return;
  c.save();
  c.globalAlpha = flash;
  c.fillStyle = C.cream;
  c.fillRect(0, 0, layout.w, layout.h);
  c.restore();
}
return { drawPhoto, drawMemory, drawDischarge };
})();
modules['view'] = (() => {
const { life } = modules['cat'];
const { drawCover } = modules['cover'];
const { drawMicro } = modules['scenes'];
const { winBurst } = modules['scene-kit'];
const { drawHud, drawOverlay } = modules['hud'];
const { drawAmbient, drawRoom } = modules['room'];
const { drawJourney } = modules['journey-card'];
const { drawDischarge, drawMemory } = modules['photo'];
const { drawDoctor } = modules['sprites'];
const { lightOf } = modules['journey'];

function inField(c, layout, draw) {
  const { ox, oy, k } = layout.field;
  c.save();
  c.translate(ox, oy);
  c.scale(k, k);
  draw();
  c.restore();
}

function paintCover(c, canvas, { layout, clock }) {
  const shown = layout.wide ? { ...layout, field: { ox: 24, oy: 40, k: 1.12 } } : { ...layout, field: { ...layout.field, oy: layout.field.oy - 78 } };
  drawRoom(c, canvas, shown, 'morning', clock, 'cover');
  inField(c, shown, () => drawCover(c));
  drawAmbient(c, shown, 'morning', clock);
}

function paintRound(c, canvas, g, view) {
  const { layout, clock } = view;
  const light = lightOf(g);
  drawRoom(c, canvas, layout, light, clock);
  inField(c, layout, () => {
    drawMicro(c, { micro: g.micro, clock, device: view.device, hint: view.hint, pointer: view.pointer });
    if (g.phase === 'result' && g.micro.outcome === 'win') winBurst(c, clock);
  });
  drawAmbient(c, layout, light, clock);
  if (layout.wide) drawDoctor(c, 0, { x: 206, y: 440, r: 64 });
  drawHud(c, g, view);
  drawOverlay(c, g, layout);
}

function paint(canvas, g, view) {
  const c = canvas.getContext('2d');
  const { layout, clock } = view;
  life.clock = clock;
  c.setTransform(canvas.width / layout.w, 0, 0, canvas.height / layout.h, 0, 0);
  if (!g?.micro) paintCover(c, canvas, view);
  else if (g.phase === 'journey') drawJourney(c, g, layout, clock);
  else if (g.phase === 'discharge') drawDischarge(c, g, layout, clock);
  else if (g.discharged) drawMemory(c, layout, g.finale.fur, clock);
  else paintRound(c, canvas, g, view);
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
const { GAME_ID, accepts, createGame, pauseGame, quitGame, resumeGame, send, skipJourney, tick } = modules['game'];
const { gestureOf, stepsOf } = modules['microgames'];
const { beatsHeard } = modules['micro-frecuencia'];
const { createInput } = modules['input'];
const { createAudio } = modules['audio'];
const { createTracker } = modules['telemetry'];
const { mountFeedback } = modules['feedback'];
const { APP_VERSION } = modules['version'];
const { fieldMap, layoutFor } = modules['layout'];
const { paint } = modules['view'];
const { preloadBackdrops } = modules['backdrop'];
const { preloadSprites } = modules['sprites'];
const { registerWorker } = modules['install'];
const { JOURNEYS, UI } = modules['copy'];
const { journeyOf } = modules['journey'];

const MUTE_KEY = `${GAME_ID}-mute`;
const ENDLESS_KEY = `${GAME_ID}-endless`;
const HINT_BACK_MS = 1500;
const MAX_FRAME_MS = 100;
const WIN_AFTER_BIP_S = 0.2;
const PURR_AFTER_S = 0.4;
const STEP_SOUND = {
  purrito: 'cloth', temperatura: 'bip', pastilla: 'glass', auscultar: 'heartbeat', sutura: 'thread', orejitas: 'cloth', frecuencia: 'good',
};

const $ = (id) => document.getElementById(id);
const stage = $('stage');
const canvas = $('game');

function readFlag(key) {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function saveFlag(key, value) {
  try {
    localStorage.setItem(key, value ? '1' : '0');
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
  muted: readFlag(MUTE_KEY),
  endless: readFlag(ENDLESS_KEY),
};

const audio = createAudio(app.muted);
const tracker = createTracker(GAME_ID, { version: APP_VERSION });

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
    meta: {
      round: g.round, streak: g.bestStreak, slug: g.micro?.id || '',
      journey: journeyOf(g) + 1, mode: g.endless ? 'endless' : 'shift', discharged: g.discharged,
    },
  };
}

function showOver(g) {
  $('res-att').textContent = String(g.wins);
  $('res-streak').textContent = String(g.bestStreak);
  $('res-why').textContent = g.lastWhy;
  $('over-title').textContent = g.discharged ? UI.discharged : UI.endTitle;
  document.body.dataset.discharged = String(g.discharged);
  audio.play(g.discharged ? 'relief' : 'over');
  tracker.track('game_over', runData(g));
  setMode('over', g.discharged ? 'btn-endless-over' : 'btn-retry');
}

function announce(journey) {
  $('live').textContent = `${journey.name}. ${journey.title}. ${journey.goal.join(' ')}`;
}

function paintEndless() {
  $('btn-endless').hidden = !app.endless;
}

const ON_EVENT = {
  round(g) {
    app.gestureAt = -Infinity;
    audio.play('round');
    if (g.micro.silenced === false) audio.play('purr', PURR_AFTER_S);
  },
  go() {
    audio.play('go');
  },
  result(g, event) {
    const measured = event.win && event.id === 'temperatura';
    if (measured) audio.play('bip');
    audio.play(event.win ? 'win' : 'lose', measured ? WIN_AFTER_BIP_S : 0);
    tracker.track('round_end', {
      level: String(g.level),
      score: event.win ? 1 : 0,
      duration_s: Math.round(g.micro.t / 1000),
      meta: { round: g.round, slug: event.id, why: event.why, ms: Math.round(g.micro.t) },
    });
  },
  journey(g, event) {
    audio.play('journey');
    if (event.healed) audio.play('relief', 0.5);
    tracker.track('journey_start', { level: String(event.index + 1), score: g.wins, meta: { lives: g.lives, mode: g.endless ? 'endless' : 'shift' } });
    announce(JOURNEYS[event.index]);
  },
  discharge() {
    audio.play('shutter');
    audio.play('purr', 0.5);
    app.endless = true;
    saveFlag(ENDLESS_KEY, true);
    paintEndless();
  },
  swap() {},
  over: showOver,
};

function handle(events) {
  events.forEach((event) => ON_EVENT[event.type](app.game, event));
}

const snapshot = (micro) => ({ steps: stepsOf(micro), nudge: micro.nudgeAt, wrong: micro.wrongAt });

function stepFeedback(micro, before) {
  const after = stepsOf(micro);
  if (after > before.steps) app.gestureAt = -Infinity;
  else if (gestureOf(micro)) app.gestureAt = app.clock;
  if (micro.outcome) return;
  if (after > before.steps) audio.play(STEP_SOUND[micro.id]);
  else if (micro.nudgeAt !== before.nudge || micro.wrongAt !== before.wrong) audio.play('nudge');
}

function runClock(dt) {
  const { micro } = app.game;
  const before = snapshot(micro);
  const beats = micro.id === 'frecuencia' ? beatsHeard(micro) : 0;
  const events = tick(app.game, dt);
  if (stepsOf(micro) > before.steps) stepFeedback(micro, before);
  if (micro.id === 'frecuencia' && !micro.outcome && beatsHeard(micro) > beats) audio.play('pulse');
  handle(events);
}

function advance(now) {
  const dt = Math.min(MAX_FRAME_MS, Math.max(0, now - app.last));
  app.last = now;
  if (app.mode === 'paused') return;
  app.clock += dt;
  if (app.mode !== 'play') return;
  app.playMs += dt;
  runClock(dt);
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
  if (app.mode !== 'play') return;
  handle(skipJourney(app.game, action));
  if (!accepts(app.game)) return;
  const { micro } = app.game;
  const before = snapshot(micro);
  const events = send(app.game, action);
  stepFeedback(micro, before);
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

function play(endless = false) {
  audio.unlock();
  app.game = createGame(Math.random, { endless, opening: true });
  app.playMs = 0;
  app.pointer = null;
  app.last = performance.now();
  setMode('play');
  tracker.start({ level: '1', meta: { mode: endless ? 'endless' : 'shift' } });
  handle([{ type: 'journey', index: 0, healed: false }]);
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
  saveFlag(MUTE_KEY, app.muted);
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

let pausedByFeedback = false;

mountFeedback({
  game: GAME_ID,
  version: APP_VERSION,
  captureCanvas: () => canvas,
  getContext: () => ({ screen: app.mode, ...(app.game ? { level: app.game.level, round: app.game.round, score: app.game.wins, slug: app.game.micro?.id || '' } : {}) }),
  onOpen: (via) => {
    pausedByFeedback = app.mode === 'play';
    pause();
    tracker.track('feedback_open', { meta: { via } });
  },
  onClose: () => {
    if (pausedByFeedback && app.mode === 'paused') resume();
  },
});

$('btn-play').addEventListener('click', () => play());
$('btn-endless').addEventListener('click', () => play(true));
$('btn-endless-over').addEventListener('click', () => play(true));
$('btn-retry').addEventListener('click', () => play(app.game.endless));
$('btn-resume').addEventListener('click', resume);
$('btn-pause').addEventListener('click', pause);
$('btn-pause-menu').addEventListener('click', home);
$('btn-sound').addEventListener('click', toggleSound);
window.addEventListener('resize', onResize);

paintSound();
paintEndless();
resize();
preloadBackdrops();
preloadSprites();
registerWorker();
requestAnimationFrame(frame);
return {  };
})();
})();
