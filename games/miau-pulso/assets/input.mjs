const KEYS = {
  KeyF: 'L', ArrowUp: 'L', ArrowLeft: 'L',
  KeyJ: 'R', ArrowDown: 'R', ArrowRight: 'R',
  Space: 'C',
};
const HAT = [-1, -5 / 7, -3 / 7, -1 / 7, 1 / 7, 3 / 7, 5 / 7, 1];

const down = (gp, i) => !!gp.buttons[i]?.pressed;
const anyDown = (gp, list) => list.some((i) => down(gp, i));

function hatActive(v) {
  return typeof v === 'number' && HAT.some((h) => Math.abs(h - v) < 0.05);
}

function crossDown(gp) {
  const a = gp.axes;
  if (anyDown(gp, [12, 13, 14, 15])) return true;
  if ([a[0], a[1], a[6], a[7]].some((v) => Math.abs(v || 0) > 0.6 && Math.abs(v) <= 1.01)) return true;
  return gp.mapping !== 'standard' && hatActive(a[9]);
}

export function readPad(gp, swapped) {
  return {
    L: crossDown(gp) || down(gp, 4),
    R: down(gp, swapped ? 1 : 0) || down(gp, 5),
    back: down(gp, swapped ? 0 : 1),
    start: down(gp, 9),
    vertical: down(gp, 12) || (gp.axes[1] || 0) < -0.6 ? -1 : 1,
  };
}

export function createInput({ pads, onPress, onCommand, onPadLost, isPlaying, isSwapped }) {
  const pointers = new Map();
  const padState = new Map();

  const stamp = (ts) => {
    const now = performance.now();
    return ts > now - 100 && ts <= now ? ts : now;
  };

  function paint() {
    const held = new Set(pointers.values());
    for (const [side, el] of Object.entries(pads)) el.classList.toggle('held', held.has(side));
  }

  function release(e) {
    if (pointers.delete(e.pointerId)) paint();
  }

  function clear() {
    pointers.clear();
    paint();
  }

  for (const [side, el] of Object.entries(pads)) {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (pointers.has(e.pointerId)) return;
      try { el.setPointerCapture(e.pointerId); } catch {}
      pointers.set(e.pointerId, side);
      paint();
      onPress(side, stamp(e.timeStamp));
    });
    el.addEventListener('lostpointercapture', release);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  window.addEventListener('pointerup', release, { capture: true });
  window.addEventListener('pointercancel', release, { capture: true });
  window.addEventListener('blur', clear);
  window.addEventListener('pagehide', clear);
  document.addEventListener('visibilitychange', clear);

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (!e.repeat) onCommand('start');
      return;
    }
    const side = KEYS[e.code];
    if (!side) return;
    if (isPlaying()) {
      e.preventDefault();
      if (!e.repeat) onPress(side, stamp(e.timeStamp));
    } else if (e.code.startsWith('Arrow')) {
      e.preventDefault();
      onCommand(e.code === 'ArrowUp' || e.code === 'ArrowLeft' ? 'prev' : 'next');
    }
  });

  window.addEventListener('gamepadconnected', () => document.body.classList.add('has-pad'));
  window.addEventListener('gamepaddisconnected', (e) => {
    padState.delete(e.gamepad.index);
    document.body.classList.toggle('has-pad', padState.size > 0);
    onPadLost();
  });

  function pressFromPad(now, was) {
    const ts = performance.now();
    for (const side of ['L', 'R']) if (now[side] && !was[side]) onPress(side, ts);
  }

  function menuFromPad(now, was) {
    if (now.L && !was.L) onCommand(now.vertical < 0 ? 'prev' : 'next');
    if (now.R && !was.R) onCommand('ok');
    if (now.back && !was.back) onCommand('back');
  }

  function poll() {
    if (!navigator.getGamepads) return;
    for (const gp of navigator.getGamepads()) {
      if (!gp?.connected) continue;
      const now = readPad(gp, isSwapped());
      const was = padState.get(gp.index) || now;
      padState.set(gp.index, now);
      if (now.start && !was.start) onCommand('start');
      else if (isPlaying()) pressFromPad(now, was);
      else menuFromPad(now, was);
    }
  }

  return { poll, clear };
}
