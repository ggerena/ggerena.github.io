const KEY_DIRS = {
  arrowleft: [-1, 0],
  arrowright: [1, 0],
  arrowup: [0, -1],
  arrowdown: [0, 1],
  a: [-1, 0],
  d: [1, 0],
  w: [0, -1],
  s: [0, 1],
};
const CURSOR_SPEED = 340;

const makeState = (canvas, handlers, onGesture) => ({
  canvas,
  handlers,
  onGesture,
  pt: { x: 0, y: 0, vx: 0, vy: 0, sx: 0, sy: 0, down: false },
  cursor: { x: 0, y: 0, show: false },
  held: new Set(),
  touches: new Map(),
  id: null,
  space: false,
  lastT: 0,
});

const place = (st, x, y, t) => {
  const { pt } = st;
  const dt = Math.max(1, t - st.lastT) / 1000;
  pt.vx += ((x - pt.x) / dt - pt.vx) * 0.4;
  pt.vy += ((y - pt.y) / dt - pt.vy) * 0.4;
  pt.x = x;
  pt.y = y;
  st.lastT = t;
};

const begin = (st, x, y, t) => {
  Object.assign(st.pt, { x, y, sx: x, sy: y, vx: 0, vy: 0, down: true });
  st.lastT = t;
  st.onGesture();
  st.handlers.down(st.pt);
};

const end = (st, aborted = false) => {
  if (!st.pt.down) return;
  st.pt.down = false;
  if (aborted) st.handlers.cancel?.(st.pt);
  else st.handlers.up(st.pt);
};

const local = (st, e) => {
  const r = st.canvas.getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
};

const trackTouch = (st, e) => {
  const t = st.touches.get(e.pointerId);
  if (!t) return;
  [t.x, t.y] = local(st, e);
};

const onPointerDown = (st, e) => {
  const [x, y] = local(st, e);
  st.touches.set(e.pointerId, { x, y });
  if (st.id !== null || st.pt.down) return;
  e.preventDefault();
  st.id = e.pointerId;
  try {
    st.canvas.setPointerCapture(st.id);
  } catch {
    st.cursor.show = false;
  }
  st.cursor.show = false;
  begin(st, ...local(st, e), e.timeStamp);
};

const onPointerMove = (st, e) => {
  trackTouch(st, e);
  if (e.pointerId !== st.id) return;
  place(st, ...local(st, e), e.timeStamp);
  st.handlers.move(st.pt);
};

const onPointerUp = (st, e) => {
  st.touches.delete(e.pointerId);
  if (e.pointerId !== st.id) return;
  place(st, ...local(st, e), e.timeStamp);
  st.id = null;
  end(st, false);
};

const onPointerCancel = (st, e) => {
  st.touches.delete(e.pointerId);
  if (e.pointerId !== st.id) return;
  st.id = null;
  end(st, true);
};

const showCursor = (st) => {
  if (st.cursor.show) return;
  const r = st.canvas.getBoundingClientRect();
  Object.assign(st.cursor, { x: r.width / 2, y: r.height / 2, show: true });
};

const pressKey = (st) => {
  showCursor(st);
  if (st.space || st.pt.down) return;
  st.space = true;
  begin(st, st.cursor.x, st.cursor.y, performance.now());
};

const isPress = (k) => k === ' ' || k === 'enter';

const onKeyDown = (st, e) => {
  const k = e.key.toLowerCase();
  if (isPress(k)) {
    if (e.target instanceof HTMLElement && e.target.closest('button, a, input, select, textarea')) return;
    e.preventDefault();
    if (!e.repeat) pressKey(st);
  } else if (KEY_DIRS[k]) {
    e.preventDefault();
    st.held.add(k);
    showCursor(st);
  }
};

const onKeyUp = (st, e) => {
  const k = e.key.toLowerCase();
  st.held.delete(k);
  if (st.space && isPress(k)) {
    st.space = false;
    end(st);
  }
};

const cancel = (st) => {
  st.touches.clear();
  st.id = null;
  st.space = false;
  st.held.clear();
  end(st, true);
};

const update = (st, dt) => {
  const { cursor } = st;
  if (!cursor.show) return;
  const r = st.canvas.getBoundingClientRect();
  for (const k of st.held) {
    cursor.x += KEY_DIRS[k][0] * CURSOR_SPEED * dt;
    cursor.y += KEY_DIRS[k][1] * CURSOR_SPEED * dt;
  }
  cursor.x = Math.max(0, Math.min(r.width, cursor.x));
  cursor.y = Math.max(0, Math.min(r.height, cursor.y));
  if (!st.space) return;
  place(st, cursor.x, cursor.y, performance.now());
  st.handlers.move(st.pt);
};

export function bindInput(canvas, handlers, onGesture) {
  const st = makeState(canvas, handlers, onGesture);
  canvas.addEventListener('pointerdown', (e) => onPointerDown(st, e));
  canvas.addEventListener('pointermove', (e) => onPointerMove(st, e));
  canvas.addEventListener('pointerup', (e) => onPointerUp(st, e));
  canvas.addEventListener('pointercancel', (e) => onPointerCancel(st, e));
  canvas.addEventListener('lostpointercapture', (e) => onPointerCancel(st, e));
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => onKeyDown(st, e));
  window.addEventListener('keyup', (e) => onKeyUp(st, e));
  window.addEventListener('blur', () => cancel(st));
  return { cancel: () => cancel(st), update: (dt) => update(st, dt), cursor: st.cursor, touches: () => [...st.touches.values()] };
}
