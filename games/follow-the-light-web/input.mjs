const DEAD_ZONE = 6;
const RANGE = 42;
const LEASH = 64;
const MOVE_KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};
const HOLD_KEYS = new Set(['Space', 'Enter', ...Object.keys(MOVE_KEYS)]);

export function createInput(surface) {
  const keys = new Set();
  const drag = { active: false, id: null, ax: 0, ay: 0, px: 0, py: 0 };
  bindPointer(surface, drag);
  bindKeys(keys);
  const reset = () => {
    keys.clear();
    drag.active = false;
  };
  window.addEventListener('blur', reset);
  return {
    drag,
    reset,
    vector: () => keyVector(keys) || dragVector(drag),
    holding: () => drag.active || [...keys].some(k => HOLD_KEYS.has(k)),
    usedKeys: () => keys.size > 0,
  };
}

function bindPointer(surface, drag) {
  surface.addEventListener('pointerdown', e => {
    if (drag.active) return;
    Object.assign(drag, { active: true, id: e.pointerId, ax: e.clientX, ay: e.clientY, px: e.clientX, py: e.clientY });
    surface.setPointerCapture?.(e.pointerId);
    e.preventDefault();
  });
  surface.addEventListener('pointermove', e => {
    if (!drag.active || e.pointerId !== drag.id) return;
    drag.px = e.clientX;
    drag.py = e.clientY;
    leash(drag);
  });
  const end = e => {
    if (e.pointerId === drag.id) drag.active = false;
  };
  surface.addEventListener('pointerup', end);
  surface.addEventListener('pointercancel', end);
  surface.addEventListener('lostpointercapture', end);
}

function leash(drag) {
  const dx = drag.px - drag.ax;
  const dy = drag.py - drag.ay;
  const d = Math.hypot(dx, dy);
  if (d <= LEASH) return;
  drag.ax = drag.px - (dx / d) * LEASH;
  drag.ay = drag.py - (dy / d) * LEASH;
}

function bindKeys(keys) {
  window.addEventListener('keydown', e => {
    if (!HOLD_KEYS.has(e.code)) return;
    if (e.target instanceof HTMLButtonElement && (e.code === 'Space' || e.code === 'Enter')) return;
    keys.add(e.code);
    e.preventDefault();
  });
  window.addEventListener('keyup', e => keys.delete(e.code));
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
  return d > 0 ? { x: x / d, y: y / d, mag: 1 } : null;
}

function dragVector(drag) {
  if (!drag.active) return { x: 0, y: 0, mag: 0 };
  const dx = drag.px - drag.ax;
  const dy = drag.py - drag.ay;
  const d = Math.hypot(dx, dy);
  if (d < DEAD_ZONE) return { x: 0, y: 0, mag: 0 };
  const mag = Math.min(1, (d - DEAD_ZONE) / RANGE);
  return { x: (dx / d) * mag, y: (dy / d) * mag, mag };
}
