import { createAudio } from './audio.mjs';
import { bindInput } from './input.mjs';
import { createCamera, createParticles, drawFloor } from './render25d.mjs';
import { createSensors } from './sensors.mjs';
import { createSensorUi } from './sensor-ui.mjs';
import { CATEGORIES } from './registry.mjs';
import { APP_VERSION, initFeedback } from './assets/feedback.mjs';
import { createTracker } from './assets/telemetry.mjs';

const STORE_KEY = 'mecanicas-lab-v1';

const store = {
  read() {
    try {
      return JSON.parse(localStorage.getItem(STORE_KEY)) || {};
    } catch {
      return {};
    }
  },
  write(patch) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ ...store.read(), ...patch }));
    } catch {
      return;
    }
  },
};

const canvas = document.getElementById('c');
const g = canvas.getContext('2d');
const hintEl = document.getElementById('hint');
const statEl = document.getElementById('stat');
const soundBtn = document.getElementById('sound');
const tabsEl = document.getElementById('tabs');
const catsEl = document.getElementById('cats');

const size = { w: 0, h: 0, dpr: 1 };
const audio = createAudio();
const fx = createParticles();
const cam = createCamera();
const sensors = createSensors();
const sensorUi = createSensorUi(sensors);
const env = { size, audio, fx, cam, sensors, touches: () => input.touches() };
const mechs = new Map();
let current = null;
let catIndex = -1;
let raf = 0;
let feedbackOpen = false;
let last = 0;
let clock = 0;
let lastStat = null;
let laidOut = { w: 0, h: 0 };

const getMech = (c, i) => {
  const key = `${c}:${i}`;
  if (!mechs.has(key)) {
    const mech = CATEGORIES[c].items[i][1](env);
    mech.reset();
    mechs.set(key, mech);
  }
  return mechs.get(key);
};

const input = bindInput(
  canvas,
  {
    down: (p) => current.down(p),
    move: (p) => current.move(p),
    up: (p) => current.up(p),
    cancel: () => current.cancel(),
  },
  () => audio.unlock(),
);

const resize = () => {
  const r = canvas.getBoundingClientRect();
  size.dpr = Math.min(window.devicePixelRatio || 1, 2);
  size.w = r.width;
  size.h = r.height;
  canvas.width = Math.max(1, Math.round(r.width * size.dpr));
  canvas.height = Math.max(1, Math.round(r.height * size.dpr));
  const moved = Math.abs(size.w - laidOut.w) > 80 || Math.abs(size.h - laidOut.h) > 150;
  if (current && moved) mechs.forEach((mech) => mech.relayout());
  if (moved || !current) laidOut = { w: size.w, h: size.h };
};

const mark = (list, on) => {
  list.forEach((btn, k) => {
    btn.classList.toggle('on', k === on);
    btn.setAttribute('aria-pressed', String(k === on));
  });
};

const makeButton = (text, onClick) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'tab';
  btn.textContent = text;
  btn.addEventListener('click', () => {
    audio.unlock();
    onClick();
    btn.blur();
  });
  return btn;
};

const enterCategory = (c) => {
  sensors.stopAll();
  catIndex = c;
  sensorUi.bind(CATEGORIES[c].sensor);
  tabsEl.replaceChildren(...CATEGORIES[c].items.map(([name], i) => makeButton(`${i + 1} ${name}`, () => select(c, i))));
  mark([...catsEl.children], c);
  resize();
  laidOut = { w: size.w, h: size.h };
  mechs.forEach((mech) => mech.relayout());
};

const select = (c, i) => {
  input.cancel();
  if (c !== catIndex) enterCategory(c);
  current = getMech(c, i);
  mark([...tabsEl.children], i);
  hintEl.textContent = current.hint;
  fx.clear();
  lastStat = null;
  store.write({ cat: c, tab: i });
};

const restart = () => {
  input.cancel();
  current.reset();
  fx.clear();
};

const paintSound = () => {
  soundBtn.textContent = audio.isMuted() ? '🔇' : '🔊';
};

const toggleSound = () => {
  audio.unlock();
  audio.setMuted(!audio.isMuted());
  store.write({ muted: audio.isMuted() });
  paintSound();
};

const drawCursor = () => {
  const c = input.cursor;
  if (!c.show) return;
  g.strokeStyle = 'rgba(255,255,255,0.8)';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(c.x, c.y, 9, 0, Math.PI * 2);
  g.moveTo(c.x - 14, c.y);
  g.lineTo(c.x + 14, c.y);
  g.moveTo(c.x, c.y - 14);
  g.lineTo(c.x, c.y + 14);
  g.stroke();
};

const render = () => {
  g.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
  g.save();
  cam.apply(g);
  drawFloor(g, size.w, size.h, clock);
  current.draw(g);
  fx.draw(g);
  drawCursor();
  g.restore();
};

const refreshStatus = () => {
  const text = current.status();
  if (text === lastStat) return;
  lastStat = text;
  statEl.textContent = text;
};

const frame = (now) => {
  raf = requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0));
  last = now;
  clock += dt;
  input.update(dt);
  cam.update(dt);
  current.update(dt);
  fx.update(dt);
  render();
  refreshStatus();
  sensorUi.update(now);
};

const startLoop = () => {
  if (raf) return;
  last = performance.now();
  raf = requestAnimationFrame(frame);
};

const stopLoop = () => {
  cancelAnimationFrame(raf);
  raf = 0;
};

const onVisibility = () => {
  if (document.hidden) {
    input.cancel();
    sensors.stopAll();
    sensorUi.refresh();
    stopLoop();
    audio.pause();
    return;
  }
  if (feedbackOpen) return;
  audio.resume();
  startLoop();
};

const onKey = (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k >= '1' && k <= '6' && Number(k) <= CATEGORIES[catIndex].items.length) select(catIndex, Number(k) - 1);
  else if (k === 'r') restart();
  else if (k === 'm') toggleSound();
};

const bindUi = () => {
  catsEl.replaceChildren(...CATEGORIES.map((cat, c) => makeButton(cat.label, () => select(c, 0))));
  document.getElementById('reset').addEventListener('click', (e) => {
    audio.unlock();
    restart();
    e.currentTarget.blur();
  });
  soundBtn.addEventListener('click', (e) => {
    toggleSound();
    e.currentTarget.blur();
  });
  window.addEventListener('keydown', onKey);
  window.addEventListener('pagehide', () => sensors.stopAll());
  document.addEventListener('visibilitychange', onVisibility);
  new ResizeObserver(resize).observe(canvas);
};

const savedPick = (saved) => {
  const c = Number.isInteger(saved.cat) && saved.cat >= 0 && saved.cat < CATEGORIES.length ? saved.cat : 0;
  const n = CATEGORIES[c].items.length;
  return [c, Number.isInteger(saved.tab) && saved.tab >= 0 && saved.tab < n ? saved.tab : 0];
};

const start = () => {
  const saved = store.read();
  audio.setMuted(Boolean(saved.muted));
  paintSound();
  resize();
  bindUi();
  select(...savedPick(saved));
  createTracker('mecanicas-lab', { version: APP_VERSION });
  initFeedback({
    onOpen: () => {
      feedbackOpen = true;
      input.cancel();
      stopLoop();
      audio.pause();
    },
    onClose: () => {
      feedbackOpen = false;
      audio.resume();
      startLoop();
    },
  });
  startLoop();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
};

start();
