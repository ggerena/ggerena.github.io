import { clamp } from './render25d.mjs';
import { askPermission, errorText, makeApi } from './sensor-util.mjs';

const EV_GAP = 400;
const SHAKE_GAP = 700;
const STRIKE = 9;

const vec = (a) => ({ x: a.x || 0, y: a.y || 0, z: a.z || 0 });
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const norm = (a) => Math.hypot(a.x, a.y, a.z);

const gravityStep = (p, raw) => {
  if (!p.g) p.g = { ...raw };
  for (const k of ['x', 'y', 'z']) p.g[k] += (raw[k] - p.g[k]) * 0.04;
};

const linearOf = (p, e, raw) => {
  if (e.acceleration && e.acceleration.x != null) return vec(e.acceleration);
  return { x: raw.x - p.g.x, y: raw.y - p.g.y, z: raw.z - p.g.z };
};

const pushEvent = (p, type, power) => {
  p.events.push({ type, power: clamp(power, 0.2, 1) });
  if (p.events.length > 8) p.events.shift();
};

const detectStrike = (p, lin, mag, t) => {
  const vert = dot(lin, p.g) / (norm(p.g) || 1);
  if (Math.abs(vert) < STRIKE || Math.abs(vert) < mag * 0.75 || t - p.evAt < EV_GAP) return;
  p.evAt = t;
  pushEvent(p, vert > 0 ? 'up' : 'down', Math.abs(vert) / 22);
};

const detectShake = (p, lin, mag, t) => {
  if (p.prev && mag > 6 && dot(lin, p.prev) < 0) p.flips++;
  p.flips *= 0.97;
  p.prev = lin;
  if (p.flips < 4 || t - p.shakeAt < SHAKE_GAP) return;
  p.flips = 0;
  p.shakeAt = t;
  pushEvent(p, 'shake', mag / 18);
};

const onMotion = (p, e) => {
  const a = e.accelerationIncludingGravity;
  if (!a || a.x == null) return;
  const raw = vec(a);
  gravityStep(p, raw);
  const lin = linearOf(p, e, raw);
  const mag = norm(lin);
  p.raw = raw;
  p.mag += (mag - p.mag) * 0.3;
  p.has = true;
  detectStrike(p, lin, mag, e.timeStamp);
  detectShake(p, lin, mag, e.timeStamp);
};

const onOrient = (p, e) => {
  if (typeof e.beta !== 'number') return;
  if (p.base === null) p.base = e.beta;
  p.beta = e.beta;
  p.gamma = e.gamma || 0;
  p.tilt = { x: clamp(p.gamma / 40, -1, 1), y: clamp((p.beta - p.base) / 40, -1, 1) };
  p.hasTilt = true;
};

const fresh = () => ({
  g: null,
  raw: { x: 0, y: 0, z: 0 },
  mag: 0,
  prev: null,
  flips: 0,
  evAt: 0,
  shakeAt: 0,
  events: [],
  has: false,
  hasTilt: false,
  base: null,
  beta: 0,
  gamma: 0,
  tilt: { x: 0, y: 0 },
});

const fmt = (v) => (v >= 0 ? '+' : '') + v.toFixed(1);

export function createMotion() {
  let p = fresh();
  let timer = 0;
  let gen = 0;
  const onM = (e) => onMotion(p, e);
  const onO = (e) => onOrient(p, e);
  const api = makeApi('Activar movimiento', 'Detener movimiento', {});
  api.stop = () => {
    gen++;
    window.removeEventListener('devicemotion', onM);
    window.removeEventListener('deviceorientation', onO);
    clearTimeout(timer);
    p = fresh();
    api.active = false;
  };
  api.start = async () => {
    const token = ++gen;
    api.error = '';
    try {
      await askPermission();
    } catch (e) {
      if (token === gen) api.error = errorText(e);
      return;
    }
    if (token !== gen || document.hidden) return;
    window.addEventListener('devicemotion', onM);
    window.addEventListener('deviceorientation', onO);
    api.active = true;
    timer = setTimeout(() => {
      if (token === gen && !p.has && !p.hasTilt) api.error = 'Sin datos de movimiento';
    }, 1800);
  };
  api.read = () => p;
  api.take = () => p.events.splice(0);
  api.calibrate = () => {
    p.base = null;
  };
  api.meter = () => ({
    v: clamp(p.mag / 14, 0, 1),
    text: `X${fmt(p.raw.x)} Y${fmt(p.raw.y)} Z${fmt(p.raw.z)} · β${Math.round(p.beta)}° γ${Math.round(p.gamma)}°`,
  });
  return api;
}

const POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];

const headingOf = (e) => {
  if (typeof e.webkitCompassHeading === 'number') return e.webkitCompassHeading;
  return typeof e.alpha === 'number' ? (360 - e.alpha) % 360 : null;
};

export function createCompass() {
  const p = { sx: 0, sy: 0, heading: 0, ready: false, absolute: true };
  let name = 'deviceorientation';
  let timer = 0;
  let gen = 0;
  const onO = (e) => {
    const h = headingOf(e);
    if (h === null) return;
    const r = (h * Math.PI) / 180;
    const k = p.ready ? 0.2 : 1;
    p.sx += (Math.sin(r) - p.sx) * k;
    p.sy += (Math.cos(r) - p.sy) * k;
    p.heading = (((Math.atan2(p.sx, p.sy) * 180) / Math.PI) + 360) % 360;
    p.absolute = e.absolute === true || typeof e.webkitCompassHeading === 'number';
    p.ready = true;
  };
  const api = makeApi('Activar brújula', 'Detener brújula', {});
  api.stop = () => {
    gen++;
    window.removeEventListener(name, onO);
    clearTimeout(timer);
    Object.assign(p, { sx: 0, sy: 0, heading: 0, ready: false });
    api.active = false;
  };
  api.start = async () => {
    const token = ++gen;
    api.error = '';
    try {
      await askPermission();
    } catch (e) {
      if (token === gen) api.error = errorText(e);
      return;
    }
    if (token !== gen || document.hidden) return;
    name = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
    window.addEventListener(name, onO);
    api.active = true;
    timer = setTimeout(() => {
      if (token === gen && !p.ready) api.error = 'Sin datos de brújula';
    }, 1800);
  };
  api.read = () => p;
  api.meter = () => {
    const dir = POINTS[Math.round(p.heading / 45) % 8];
    const rel = p.ready && !p.absolute ? ' (relativo)' : '';
    return { v: p.heading / 360, text: `Rumbo ${Math.round(p.heading)}° ${dir}${rel}` };
  };
  return api;
}
