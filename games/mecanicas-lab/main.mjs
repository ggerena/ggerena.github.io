import { createAudio } from './audio.mjs';
import { bindInput } from './input.mjs';
import { createCamera, createParticles, drawFloor } from './render25d.mjs';
import { createOrbita } from './m1-orbita.mjs';
import { createSurf } from './m2-surf.mjs';
import { createSombra } from './m3-sombra.mjs';
import { createEco } from './m4-eco.mjs';
import { createCostura } from './m5-costura.mjs';
import { createGelatina } from './m6-gelatina.mjs';

const FACTORIES = [createOrbita, createSurf, createSombra, createEco, createCostura, createGelatina];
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
const tabs = [...document.querySelectorAll('.tab')];

const size = { w: 0, h: 0, dpr: 1 };
const audio = createAudio();
const fx = createParticles();
const cam = createCamera();
const env = { size, audio, fx, cam };
const mechs = [];
let current = null;
let index = 0;
let raf = 0;
let last = 0;
let clock = 0;
let lastStat = null;
let laidOut = { w: 0, h: 0 };

const getMech = (i) => {
  if (!mechs[i]) {
    mechs[i] = FACTORIES[i](env);
    mechs[i].reset();
  }
  return mechs[i];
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
  if (current && moved) mechs.forEach((m) => m && m.relayout());
  if (moved || !current) laidOut = { w: size.w, h: size.h };
};

const select = (i) => {
  input.cancel();
  index = i;
  current = getMech(i);
  tabs.forEach((btn, k) => {
    btn.classList.toggle('on', k === i);
    btn.setAttribute('aria-pressed', String(k === i));
  });
  hintEl.textContent = current.hint;
  fx.clear();
  lastStat = null;
  store.write({ tab: i });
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
    stopLoop();
    audio.pause();
    return;
  }
  audio.resume();
  startLoop();
};

const onKey = (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k >= '1' && k <= '6') select(Number(k) - 1);
  else if (k === 'r') restart();
  else if (k === 'm') toggleSound();
};

const bindUi = () => {
  tabs.forEach((btn, k) =>
    btn.addEventListener('click', () => {
      audio.unlock();
      select(k);
      btn.blur();
    }),
  );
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
  document.addEventListener('visibilitychange', onVisibility);
  new ResizeObserver(resize).observe(canvas);
};

const start = () => {
  const saved = store.read();
  audio.setMuted(Boolean(saved.muted));
  paintSound();
  resize();
  bindUi();
  select(Number.isInteger(saved.tab) && saved.tab >= 0 && saved.tab < FACTORIES.length ? saved.tab : 0);
  startLoop();
};

start();
