const DEAD = 0.15;
const HAT = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
const NONE = { x: 0, y: 0 };

const dead = (v) => (Math.abs(v || 0) < DEAD ? 0 : v);

const hatFromAxis = (v) => {
  if (typeof v !== 'number' || v > 1.1 || v < -1.05 || Math.abs(v) < 0.05) return NONE;
  const [x, y] = HAT[Math.round((v + 1) * 3.5)] || [0, 0];
  return { x, y };
};

const hatFromPair = (a, b) => {
  if (typeof a !== 'number' || typeof b !== 'number') return NONE;
  if (Math.abs(a) > 1.05 || Math.abs(b) > 1.05) return NONE;
  const q = (v) => (Math.abs(v) > 0.5 ? Math.sign(v) : 0);
  return { x: q(a), y: q(b) };
};

const buttonsDir = (b) => ({
  x: (b[15] ? 1 : 0) - (b[14] ? 1 : 0),
  y: (b[13] ? 1 : 0) - (b[12] ? 1 : 0),
});

const mergeDir = (...list) => ({
  x: Math.sign(list.reduce((a, d) => a + d.x, 0)),
  y: Math.sign(list.reduce((a, d) => a + d.y, 0)),
});

const connectedPad = () => {
  const list = navigator.getGamepads ? [...navigator.getGamepads()] : [];
  return list.find((gp) => gp && gp.connected) || null;
};

const rumble = (gp) => {
  const act = gp && gp.vibrationActuator;
  if (!act || !act.playEffect) return false;
  act.playEffect(act.type || 'dual-rumble', { startDelay: 0, duration: 220, weakMagnitude: 0.8, strongMagnitude: 0.8 }).catch(() => {});
  return true;
};

export function createPad() {
  const empty = { connected: false, id: '', buttons: [], axes: [], dir: NONE, left: NONE, right: NONE, standard: false, rumble: false };
  const read = () => {
    const gp = connectedPad();
    if (!gp) return empty;
    const buttons = gp.buttons.map((b) => b.pressed || b.value > 0.5);
    const a = gp.axes;
    const extraDir = gp.mapping === 'standard' ? NONE : mergeDir(hatFromAxis(a[9]), hatFromPair(a[6], a[7]));
    const dir = mergeDir(buttonsDir(buttons), extraDir);
    return {
      connected: true,
      id: gp.id,
      buttons,
      axes: a,
      dir,
      left: { x: dead(a[0]), y: dead(a[1]) },
      right: { x: dead(a[2]), y: dead(a[3]) },
      standard: gp.mapping === 'standard',
      rumble: Boolean(gp.vibrationActuator),
    };
  };
  const api = { label: '', off: '', active: true, error: '', read, rumble: () => rumble(connectedPad()), start: () => {}, stop: () => {} };
  api.meter = () => ({ v: 0, text: '' });
  return api;
}
