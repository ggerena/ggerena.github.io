const BUTTON = { A: 0, B: 1, X: 2, Y: 3, SELECT: 8, START: 9, LEFT: 14, RIGHT: 15 };
const CAMERA = [BUTTON.B, BUTTON.X, BUTTON.Y];
const DEADZONE = 0.4;
const LET_GO = 0.3;

function connectedPads() {
  try {
    return [...(globalThis.navigator?.getGamepads?.() || [])].filter((pad) => pad?.connected);
  } catch (_) {
    return [];
  }
}

const isDown = (pads, button) => pads.some((pad) => !!pad.buttons[button]?.pressed);

function stickDir(pads, previous) {
  for (const { axes } of pads) {
    const x = axes[0] || 0;
    const dir = Math.sign(x);
    if (Math.abs(x) >= (dir === previous ? LET_GO : DEADZONE)) return dir;
  }
  return 0;
}

function readDir(pads, previous) {
  const cross = Number(isDown(pads, BUTTON.RIGHT)) - Number(isDown(pads, BUTTON.LEFT));
  return cross || stickDir(pads, previous);
}

export function createGamepad({ getPhase, isBlocked = () => false, onDir, onStart, onPause, onCamera }) {
  let dir = 0;
  let held = new Set();

  function act(pressed) {
    const waiting = ['attract', 'over'].includes(getPhase());
    if (waiting) {
      if (pressed(BUTTON.A) || pressed(BUTTON.START)) onStart();
    } else if (pressed(BUTTON.START) || pressed(BUTTON.SELECT)) onPause();
    else if (CAMERA.some(pressed)) onCamera?.();
  }

  function poll() {
    const pads = connectedPads();
    const blocked = isBlocked();
    const before = held;
    held = new Set(Object.values(BUTTON).filter((button) => isDown(pads, button)));
    if (!blocked) act((button) => held.has(button) && !before.has(button));
    const next = blocked ? 0 : readDir(pads, dir);
    if (next === dir) return;
    dir = next;
    onDir(dir);
  }
  poll.reset = () => { dir = 0; };
  return poll;
}
