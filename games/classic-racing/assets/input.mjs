// Input wiring for Classic Racing: big on-screen pads, canvas tap/swipe, keyboard and gamepad.
import { createGamepad } from './gamepad.mjs';
import { KEY_HEADINGS, bindVertical, headingOf, releaseHeading } from './stick.mjs';

// Works for both eras and while the evolution arch is on screen.

// Ordered held sources: the latest press wins and releasing it restores the previous one, which is not a new press.
export function createHeld(onHold = () => {}) {
  const sources = new Map();
  const emit = (pressed = false) => onHold([...sources.values()].pop() || 0, pressed);
  return {
    press(key, dir) {
      sources.delete(key);
      sources.set(key, dir);
      emit(true);
    },
    release(key) {
      if (sources.delete(key)) emit();
    },
    clear() {
      sources.clear();
      emit();
    },
  };
}

const KEY_DIRS = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };

export function bindInput({ canvas, btnLeft, btnRight, btnUp, btnDown, getPhase, isRoad, isMaze = () => false, onAim, onMove, onHold, onStart, onPause, onCamera, onLeave, isBlocked }) {
  const held = createHeld(onHold);
  const SWIPE_MIN = 34;
  let swipeId = null;
  let startX = null;
  let startY = null;
  let startPhase = null;
  let swiped = false;

  function pulse(btn) {
    if (!btn) return;
    btn.classList.add('down');
    setTimeout(() => btn.classList.remove('down'), 90);
  }

  function fire(dir, btn) {
    pulse(btn);
    onMove(dir);
  }

  function inRun() {
    const p = getPhase();
    return p === 'play' || p === 'crash';
  }

  function tapDir(clientX) {
    const rect = canvas.getBoundingClientRect();
    return (clientX - rect.left) / Math.max(1, rect.width) < 0.5 ? -1 : 1;
  }

  function clearAll() {
    held.clear();
    swipeId = null;
    startX = null;
    startY = null;
    startPhase = null;
    swiped = false;
  }

  const padOf = () => [btnUp, btnRight, btnDown, btnLeft];
  const inMaze = () => isMaze() && inRun();

  function aim(heading) {
    pulse(padOf()[heading]);
    onAim(heading);
  }

  function hold(el, e, dir) {
    held.press(`p${e.pointerId}`, dir);
    try { el.setPointerCapture(e.pointerId); } catch (_) {}
  }

  for (const el of [btnLeft, btnRight, canvas]) {
    el.addEventListener('lostpointercapture', (e) => {
      held.release(`p${e.pointerId}`);
      if (el === canvas) endSwipe(e, true);
    });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  window.addEventListener('pointerup', (e) => {
    held.release(`p${e.pointerId}`);
    endSwipe(e, false);
  }, true);
  window.addEventListener('pointercancel', (e) => {
    held.release(`p${e.pointerId}`);
    endSwipe(e, true);
  }, true);

  for (const [btn, dir] of [[btnLeft, -1], [btnRight, 1]]) {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (inMaze()) return aim(dir < 0 ? 3 : 1);
      hold(btn, e, dir);
      fire(dir, btn);
    });
  }

  bindVertical(btnUp, btnDown, (heading) => inMaze() && aim(heading));

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (inMaze()) {
      swipeId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      swiped = false;
      return;
    }
    if (isRoad() && inRun()) {
      hold(canvas, e, tapDir(e.clientX));
      return;
    }
    if (swipeId !== null) return;
    swipeId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    startPhase = getPhase();
    swiped = false;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  });

  canvas.addEventListener('pointermove', (e) => {
    if (swipeId !== e.pointerId || startX === null) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (inMaze()) {
      if (Math.hypot(dx, dy) < SWIPE_MIN) return;
      swiped = true;
      startX = e.clientX;
      startY = e.clientY;
      aim(headingOf(dx, dy));
    } else if (Math.abs(dx) >= SWIPE_MIN && Math.abs(dx) >= Math.abs(dy)) {
      swiped = true;
      startX = e.clientX;
      startY = e.clientY;
      if (inRun()) fire(dx < 0 ? -1 : 1, dx < 0 ? btnLeft : btnRight);
    }
  });

  function endSwipe(e, cancelled) {
    if (swipeId !== e.pointerId) return;
    swipeId = null;
    const sx = startX;
    const sy = startY;
    const phase0 = startPhase;
    startX = null;
    startY = null;
    startPhase = null;
    if (cancelled || sx === null) return;
    if (inMaze()) {
      if (!swiped) aim(releaseHeading(canvas, e, e.clientX - sx, e.clientY - sy));
      return;
    }
    const phase = getPhase();
    const dx = e.clientX - sx;
    const dy = e.clientY - sy;
    const swipedNow = Math.abs(dx) >= SWIPE_MIN && Math.abs(dx) >= Math.abs(dy);
    if (swipedNow && inRun()) {
      fire(dx < 0 ? -1 : 1, dx < 0 ? btnLeft : btnRight);
      return;
    }
    if ((phase === 'attract' || phase === 'over') && phase0 === phase) {
      onStart();
    } else if (!swiped && !swipedNow && inRun()) {
      const dir = tapDir(sx);
      fire(dir, dir < 0 ? btnLeft : btnRight);
    }
  }

  function steerPad(dir) {
    if (!dir) {
      held.release('pad');
      return;
    }
    held.press('pad', dir);
    fire(dir, dir < 0 ? btnLeft : btnRight);
  }

  function pressArrow(e) {
    const dir = KEY_DIRS[e.code];
    e.preventDefault();
    if (inMaze()) return aim(KEY_HEADINGS[e.code]);
    held.press(e.code, dir);
    fire(dir, dir < 0 ? btnLeft : btnRight);
  }

  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = e.target && e.target.tagName;
    if (tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (Object.hasOwn(KEY_HEADINGS, e.code) && (inMaze() || Object.hasOwn(KEY_DIRS, e.code))) {
      pressArrow(e);
    } else if (e.code === 'Space' || e.code === 'Enter') {
      if (tag === 'BUTTON') return;
      e.preventDefault();
      onStart();
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
      e.preventDefault();
      onPause();
    } else if (e.code === 'KeyC' || e.code === 'KeyV') {
      e.preventDefault();
      onCamera?.();
    }
  });

  const poll = createGamepad({ getPhase, isBlocked, isMaze, onAim: aim, onDir: steerPad, onStart, onPause, onCamera });
  const releaseAll = () => {
    clearAll();
    poll.reset();
  };

  window.addEventListener('keyup', (e) => held.release(e.code));
  const leave = () => {
    releaseAll();
    onLeave?.();
  };
  window.addEventListener('blur', leave);
  window.addEventListener('pagehide', leave);
  document.addEventListener('visibilitychange', () => (document.visibilityState === 'hidden' ? leave : releaseAll)());

  return { release: releaseAll, poll };
}
