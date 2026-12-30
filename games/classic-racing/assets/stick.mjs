// Four-way stick of the maze: 0 up, 1 right, 2 down, 3 left.
export const KEY_HEADINGS = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };

const CROSS = [12, 15, 13, 14];

export function headingOf(dx, dy) {
  if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? 3 : 1;
  return dy < 0 ? 0 : 2;
}

function tilted([x = 0, y = 0], previous, grip, release) {
  const heading = headingOf(x, y);
  const push = Math.max(Math.abs(x), Math.abs(y));
  return push >= (heading === previous ? release : grip) ? heading : null;
}

// The cross of the pad first, then the stronger axis of a stick.
export function readHeading(pads, previous, grip, release) {
  const cross = CROSS.findIndex((button) => pads.some((pad) => pad.buttons[button]?.pressed));
  if (cross >= 0) return cross;
  return pads.map((pad) => tilted(pad.axes, previous, grip, release)).find((heading) => heading !== null) ?? null;
}

// A long release is a swipe; a tap points from the car, which the maze keeps at its centre.
export function releaseHeading(canvas, { clientX, clientY }, dx, dy, swipe = 34) {
  if (Math.hypot(dx, dy) >= swipe) return headingOf(dx, dy);
  const { left, top, width, height } = canvas.getBoundingClientRect();
  return headingOf(clientX - left - width / 2, clientY - top - height / 2);
}

export function bindVertical(btnUp, btnDown, onPress) {
  for (const [button, heading] of [[btnUp, 0], [btnDown, 2]]) {
    button?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      onPress(heading);
    });
    button?.addEventListener('contextmenu', (e) => e.preventDefault());
  }
}
