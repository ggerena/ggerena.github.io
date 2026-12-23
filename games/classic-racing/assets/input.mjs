// Input wiring for Classic Racing: big on-screen pads, canvas tap/swipe and keyboard.
// Works for both eras and while the evolution arch is on screen.

export function bindInput({ canvas, btnLeft, btnRight, getPhase, onMove, onStart, onPause }) {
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

  for (const [btn, dir] of [[btnLeft, -1], [btnRight, 1]]) {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      fire(dir, btn);
    });
  }

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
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
    if (Math.abs(dx) >= SWIPE_MIN && Math.abs(dx) >= Math.abs(dy)) {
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

  canvas.addEventListener('pointerup', (e) => endSwipe(e, false));
  canvas.addEventListener('pointercancel', (e) => endSwipe(e, true));

  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = e.target && e.target.tagName;
    if (tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      e.preventDefault();
      fire(-1, btnLeft);
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      e.preventDefault();
      fire(1, btnRight);
    } else if (e.code === 'Space' || e.code === 'Enter') {
      if (e.target && e.target.tagName === 'BUTTON') return;
      e.preventDefault();
      onStart();
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
      e.preventDefault();
      onPause();
    }
  });

  return () => {};
}
