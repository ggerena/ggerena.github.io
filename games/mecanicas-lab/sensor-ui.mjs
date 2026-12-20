import { clamp } from './render25d.mjs';

const REFRESH_MS = 100;

const labelOf = (s) => (s.active && !s.momentary ? s.off : s.label);

const describe = (s) => {
  if (s.error) return { v: 0, text: s.error };
  if (!s.active && !s.momentary) return { v: 0, text: 'Apagado: se activa solo con el botón' };
  return s.meter();
};

const paintButton = (ui) => {
  if (!ui.cur) return;
  ui.btn.textContent = labelOf(ui.cur);
  ui.btn.classList.toggle('on', ui.cur.active && !ui.cur.momentary);
};

const toggle = async (ui) => {
  const s = ui.cur;
  if (!s) return;
  const token = ++ui.gen;
  if (s.active && !s.momentary) s.stop();
  else {
    ui.btn.disabled = true;
    await s.start();
    if (token === ui.gen) ui.btn.disabled = false;
  }
  if (ui.cur !== s && !s.momentary) s.stop();
  if (token === ui.gen) paintButton(ui);
};

const bind = (ui, sensors, key) => {
  ui.gen++;
  ui.cur = key ? sensors[key] : null;
  Object.assign(ui, { text: '', at: 0 });
  ui.btn.disabled = false;
  ui.root.hidden = !ui.cur;
  paintButton(ui);
};

const update = (ui, now) => {
  if (!ui.cur || now - ui.at < REFRESH_MS) return;
  ui.at = now;
  const m = describe(ui.cur);
  ui.fill.style.width = `${Math.round(clamp(m.v, 0, 1) * 100)}%`;
  if (m.text !== ui.text) ui.read.textContent = ui.text = m.text;
  paintButton(ui);
};

export function createSensorUi(sensors) {
  const ui = {
    cur: null,
    gen: 0,
    text: '',
    at: 0,
    root: document.getElementById('sensor'),
    btn: document.getElementById('sbtn'),
    fill: document.getElementById('smeter'),
    read: document.getElementById('sread'),
  };
  ui.btn.addEventListener('click', () => toggle(ui));
  return { bind: (key) => bind(ui, sensors, key), update: (now) => update(ui, now), refresh: () => paintButton(ui) };
}
