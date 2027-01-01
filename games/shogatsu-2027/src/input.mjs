import { toScene } from './draw.mjs';

const ARROWS = { ArrowLeft: -1, ArrowRight: 1 };
const TAPS = new Set(['Space', 'ArrowUp']);

export function mountInput({ canvas, getLayout, isPlaying, act, steer, pause }) {
  const held = new Set();

  function pointOf(event) {
    const box = canvas.getBoundingClientRect();
    const layout = getLayout();
    const scale = layout.w / box.width;
    return toScene(layout, { x: (event.clientX - box.left) * scale, y: (event.clientY - box.top) * scale });
  }

  function onArrow(code, down) {
    if (down) held.add(code);
    else held.delete(code);
    steer([...held].reduce((sum, key) => sum + ARROWS[key], 0));
  }

  function onKey(event) {
    if (!isPlaying()) return;
    const { code, type, repeat } = event;
    const down = type === 'keydown';
    if (code === 'Escape' && down) pause();
    if (code === 'ArrowDown') event.preventDefault();
    if (!TAPS.has(code) && !ARROWS[code]) return;
    event.preventDefault();
    if (repeat) return;
    if (ARROWS[code]) onArrow(code, down);
    else act(down ? 'press' : 'release');
  }

  const onPointer = (type) => (event) => {
    if (event.isPrimary) act(type, pointOf(event));
  };

  addEventListener('pointerdown', (event) => {
    if (event.button === 0 && !event.target.closest('button')) onPointer('press')(event);
  });
  addEventListener('pointermove', onPointer('move'));
  addEventListener('pointerup', onPointer('release'));
  addEventListener('pointercancel', onPointer('cancel'));
  addEventListener('keydown', onKey);
  addEventListener('keyup', onKey);
  addEventListener('contextmenu', (event) => event.preventDefault());

  return { clear: () => held.clear() };
}
