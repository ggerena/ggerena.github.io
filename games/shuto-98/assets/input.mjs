const TOUCH_KEYS = { L: 'tL', R: 'tR', B: 'tB', A: 'tA' };
const press = (pad, trigger, button) => (pad.buttons[trigger]?.value > 0.1 || pad.buttons[button]?.pressed ? pad.buttons[trigger]?.value || 1 : 0);

function readPad(pad) {
  if (!pad) return { gas: 0, brake: 0, axis: null, left: false, right: false };
  const axis = pad.axes[0] || 0;
  return {
    gas: press(pad, 7, 0), brake: press(pad, 6, 1), axis: Math.abs(axis) > 0.15 ? axis : null,
    left: !!pad.buttons[14]?.pressed, right: !!pad.buttons[15]?.pressed,
  };
}

export function createInput({ button = () => null } = {}) {
  const keys = new Set();
  const touch = { L: false, R: false, B: false, A: false };
  const pointers = { L: new Set(), R: new Set(), B: new Set(), A: new Set() };
  const held = (...codes) => codes.some(c => keys.has(c));
  let steer = 0;

  function setTouch(k, on) {
    touch[k] = on;
    button(TOUCH_KEYS[k])?.classList.toggle('on', on);
  }

  function steerTo(target, dt) {
    const rate = target === 0 ? 12 : (Math.sign(target) !== Math.sign(steer) && steer !== 0 ? 15 : 9);
    steer += Math.max(-rate * dt, Math.min(rate * dt, target - steer));
  }

  return {
    keys, touch,
    down(k, id) { pointers[k].add(id); setTouch(k, true); },
    up(k, id) { pointers[k].delete(id); if (!pointers[k].size) setTouch(k, false); },
    reset() {
      keys.clear();
      for (const k in touch) { pointers[k].clear(); setTouch(k, false); }
      steer = 0;
    },
    read(dt, { auto = false, pad = null } = {}) {
      const p = readPad(pad);
      const brake = Math.max(held('ArrowDown', 'KeyS', 'Space') || touch.B ? 1 : 0, p.brake);
      const gasTouch = auto ? !touch.A : touch.A;
      let throttle = Math.max(held('ArrowUp', 'KeyW') || gasTouch ? 1 : 0, p.gas);
      if (brake > 0.1) throttle = 0;
      const left = held('ArrowLeft', 'KeyA') || touch.L || p.left;
      const right = held('ArrowRight', 'KeyD') || touch.R || p.right;
      if (p.axis !== null) steer = p.axis;
      else steerTo((right ? 1 : 0) - (left ? 1 : 0), dt);
      return { throttle, brake, steer };
    },
  };
}
