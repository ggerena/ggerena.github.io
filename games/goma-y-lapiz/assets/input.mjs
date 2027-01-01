import { LOGICAL_H, LOGICAL_W, POINTER_OFFSET_CSS_PX } from './rules.mjs';

const safeCapture = (el, id) => { try { el.setPointerCapture?.(id); } catch (_) {} };
const bindListeners = (list, on) => {
  for (const [t, ev, fn, cap] of list) t[on ? 'addEventListener' : 'removeEventListener'](ev, fn, cap);
};

const KEY_ACTIONS = { r: 'onRetry', escape: 'onPause', m: 'onMute' };
const isSecondaryClick = (e) => e.button !== 0 && e.pointerType === 'mouse';

function toLogical(rect, e) {
  const scaleX = rect.width > 0 ? rect.width / LOGICAL_W : 1;
  const scaleY = rect.height > 0 ? rect.height / LOGICAL_H : scaleX;
  const isTouch = e.pointerType === 'touch';
  const offsetCss = isTouch ? POINTER_OFFSET_CSS_PX : 0;
  const x = (e.clientX - rect.left) / scaleX;
  const rawY = (e.clientY - rect.top) / scaleY;
  const y = (e.clientY - rect.top - offsetCss) / scaleY;
  const inRange = x >= -24 && x <= LOGICAL_W + 24 && rawY >= -24 && rawY <= LOGICAL_H + POINTER_OFFSET_CSS_PX / scaleY + 16;
  return { x, y, rawY, isTouch, scale: scaleX, inRange };
}

function onPlayKey(callbacks, e, k) {
  const isSpace = k === ' ' || e.code === 'Space';
  if (isSpace) e.preventDefault();
  if ((isSpace || k === 'd') && !e.repeat) callbacks.onDog?.();
  if (k === 'f') callbacks.onFastForward?.(true);
}

function onKeyDown(callbacks, e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (callbacks.isModalOpen?.()) return;
  const k = e.key.toLowerCase();
  const action = KEY_ACTIONS[k];
  if (action) {
    if (callbacks[action]?.()) e.preventDefault();
  } else if (!callbacks.isBlocked?.()) {
    if (k === 'arrowup' || k === 'arrowdown') e.preventDefault();
    onPlayKey(callbacks, e, k);
  }
}

function onKeyUp(callbacks, e) {
  if (e.key.toLowerCase() === 'f') callbacks.onFastForward?.(false);
  if (e.code === 'Space' && !callbacks.isModalOpen?.() && !callbacks.isBlocked?.()) e.preventDefault();
}

export function attachInput(hitZone, canvas, callbacks) {
  let activeId = null;
  let lastScale = 1;
  const queue = [];
  const state = {
    active: false,
    hover: false,
    isTouch: false,
    x: 0,
    y: 0,
    rawY: 0,
    everTouched: false,
  };

  function trackPointer(e) {
    const pt = toLogical(canvas.getBoundingClientRect(), e);
    lastScale = pt.scale;
    return pt;
  }

  function moveStateTo(pt) {
    state.x = pt.x;
    state.y = pt.y;
    state.rawY = pt.rawY;
    state.isTouch = pt.isTouch;
  }

  function cancelActive() {
    if (activeId !== null) {
      queue.push({ type: 'cancel' });
      activeId = null;
    }
    state.active = false;
  }

  function onPointerDown(e) {
    if (callbacks.isBlocked?.() || isSecondaryClick(e) || activeId !== null) return;
    const pt = trackPointer(e);
    if (!pt.inRange) return;
    activeId = e.pointerId;
    safeCapture(hitZone, e.pointerId);
    state.active = true;
    state.hover = true;
    moveStateTo(pt);
    state.everTouched = true;
    callbacks.onFirstInteract?.();
    queue.push({ type: 'down', x: pt.x, y: pt.y });
    e.preventDefault();
  }

  function onPointerMove(e) {
    const pt = trackPointer(e);
    moveStateTo(pt);
    state.hover = !pt.isTouch && pt.inRange;
    if (activeId !== e.pointerId) return;
    queue.push({ type: 'move', x: pt.x, y: pt.y });
    e.preventDefault();
  }

  function onPointerEnd(e) {
    if (activeId !== e.pointerId) return;
    const type = e.type === 'pointercancel' ? 'cancel' : 'up';
    activeId = null;
    state.active = false;
    queue.push({ type });
  }

  function onPointerLeave() {
    if (!state.active) state.hover = false;
  }

  const listeners = [
    [hitZone, 'pointerdown', onPointerDown, false],
    [hitZone, 'pointermove', onPointerMove, false],
    [hitZone, 'lostpointercapture', onPointerEnd, false],
    [hitZone, 'pointerleave', onPointerLeave, false],
    [window, 'pointerup', onPointerEnd, true],
    [window, 'pointercancel', onPointerEnd, true],
    [window, 'keydown', (e) => onKeyDown(callbacks, e), false],
    [window, 'keyup', (e) => onKeyUp(callbacks, e), false],
    [window, 'resize', cancelActive, false],
    [window, 'blur', cancelActive, false],
    [window, 'pagehide', cancelActive, false],
    [document, 'visibilitychange', cancelActive, false],
  ];
  bindListeners(listeners, true);

  return {
    state,
    drain: () => queue.splice(0),
    cancel: cancelActive,
    getScale: () => lastScale,
    destroy: () => bindListeners(listeners, false),
  };
}
