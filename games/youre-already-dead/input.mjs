const DEAD_ZONE = 6;
const RANGE = 44;
const KNOB_MAX = 42;

const MOVE_KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

const NONE = Object.freeze({ x: 0, y: 0 });

function clampOffset(dx, dy, max) {
  const d = Math.hypot(dx, dy);
  if (d <= max || d === 0) return [dx, dy];
  return [(dx / d) * max, (dy / d) * max];
}

function keyVector(keys) {
  let x = 0;
  let y = 0;
  for (const code of keys) {
    const dir = MOVE_KEYS[code];
    if (!dir) continue;
    x += dir[0];
    y += dir[1];
  }
  const d = Math.hypot(x, y);
  return d > 0 ? { x: x / d, y: y / d } : null;
}

function dragVector(drag) {
  if (!drag.active) return NONE;
  const d = Math.hypot(drag.dx, drag.dy);
  if (d < DEAD_ZONE) return NONE;
  const mag = Math.min(1, d / RANGE);
  return { x: (drag.dx / d) * mag, y: (drag.dy / d) * mag };
}

function bindKeys(keys) {
  const ignored = (e) => e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  window.addEventListener('keydown', (e) => {
    if (!MOVE_KEYS[e.code] || ignored(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    keys.add(e.code);
    e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
  });
}

function bindPointer(surface, drag, base, knob) {
  const moveKnob = (x, y) => {
    knob.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  };
  const show = (x, y) => {
    base.style.left = `${x}px`;
    base.style.top = `${y}px`;
    base.classList.add('on');
    moveKnob(0, 0);
  };
  const hide = () => {
    base.classList.remove('on');
    moveKnob(0, 0);
  };
  const matches = (e) => drag.active && e.pointerId === drag.id;
  const finish = (e) => {
    if (!matches(e)) return;
    drag.active = false;
    drag.id = -1;
    drag.dx = 0;
    drag.dy = 0;
    hide();
  };

  surface.addEventListener('pointerdown', (e) => {
    if (drag.active || (e.pointerType === 'mouse' && e.button !== 0)) return;
    Object.assign(drag, { active: true, id: e.pointerId, ax: e.clientX, ay: e.clientY, dx: 0, dy: 0 });
    show(e.clientX, e.clientY);
    try { surface.setPointerCapture(e.pointerId); } catch (_) { /* capture unsupported */ }
    e.preventDefault();
  });

  surface.addEventListener('pointermove', (e) => {
    if (!matches(e)) return;
    drag.dx = e.clientX - drag.ax;
    drag.dy = e.clientY - drag.ay;
    const [kx, ky] = clampOffset(drag.dx, drag.dy, KNOB_MAX);
    moveKnob(kx, ky);
  });

  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    surface.addEventListener(type, finish);
  }
}

export function createInput(surface, { base, knob }) {
  const keys = new Set();
  const drag = { active: false, id: -1, ax: 0, ay: 0, dx: 0, dy: 0 };
  bindPointer(surface, drag, base, knob);
  bindKeys(keys);

  function reset() {
    keys.clear();
    drag.active = false;
    drag.id = -1;
    drag.dx = 0;
    drag.dy = 0;
    base.classList.remove('on');
    knob.style.transform = 'translate(0px, 0px)';
  }

  window.addEventListener('blur', reset);

  return {
    reset,
    vector() {
      return keyVector(keys) || dragVector(drag);
    },
  };
}
