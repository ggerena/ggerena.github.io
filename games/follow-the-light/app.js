import { createTracker } from './assets/telemetry.mjs';
import { mountFeedback } from './assets/feedback.mjs';

const APP_VERSION = '0.1.0';
const LANG_KEY = 'siteLang';
const COPY = {
  es: {
    description: 'Laberinto de seis salas en primera persona para Game Boy, jugable en el navegador y sin conexión.',
    language: 'Idioma', palette: 'Paleta', pocket: 'Gris bolsillo', dmg: 'DMG Verde clásico', sound: 'Sonido',
    swapTitle: 'Intercambiar A y B del control', hide: 'Ocultar botones', show: 'Mostrar botones',
    rom: 'Descargar la ROM .gb', home: 'Volver a ggerena.cl', screen: 'Pantalla del juego', dpad: 'Cruceta', pad: 'Control',
    loading: 'Cargando…', loadError: 'No se pudo cargar el juego. Recarga la página.',
    padDetected: 'Control detectado: botones táctiles ocultos.', padSound: ' Para sonido, toca la pantalla.',
    swapOn: 'Control: botón 0 = A, botón 1 = B', swapOff: 'Control: botón 1 = A, botón 0 = B', feedback: 'Feedback',
  },
  en: {
    description: 'A six-room first-person maze for Game Boy, playable in the browser and offline.',
    language: 'Language', palette: 'Palette', pocket: 'Pocket gray', dmg: 'Classic DMG green', sound: 'Sound',
    swapTitle: 'Swap A and B on the controller', hide: 'Hide buttons', show: 'Show buttons',
    rom: 'Download the .gb ROM', home: 'Back to ggerena.cl', screen: 'Game screen', dpad: 'D-pad', pad: 'Controller',
    loading: 'Loading…', loadError: 'The game could not load. Reload the page.',
    padDetected: 'Controller detected: touch buttons hidden.', padSound: ' Tap the screen for sound.',
    swapOn: 'Controller: button 0 = A, button 1 = B', swapOff: 'Controller: button 1 = A, button 0 = B', feedback: 'Feedback',
  },
  ja: {
    description: 'ゲームボーイ向けの一人称視点の迷路ゲーム。全6部屋。ブラウザでオフラインでも遊べます。',
    language: '言語', palette: 'パレット', pocket: 'ポケットグレー', dmg: 'クラシックグリーン', sound: 'サウンド',
    swapTitle: 'コントローラーのAとBを入れ替える', hide: 'ボタンを隠す', show: 'ボタンを表示',
    rom: '.gb ROMをダウンロード', home: 'ggerena.clに戻る', screen: 'ゲーム画面', dpad: '十字キー', pad: 'コントローラー',
    loading: '読み込み中…', loadError: 'ゲームを読み込めませんでした。ページを再読み込みしてください。',
    padDetected: 'コントローラーを検出しました。タッチボタンを隠します。', padSound: ' 音を出すには画面をタップしてください。',
    swapOn: 'コントローラー：ボタン0 = A、ボタン1 = B', swapOff: 'コントローラー：ボタン1 = A、ボタン0 = B', feedback: 'ご意見',
  },
};
const ROM_URL = 'rom/follow-the-light-v0.1.0.gb';
const TICKS_PER_SECOND = 4194304;
const SAMPLE_RATE = 48000;
const AUDIO_FRAMES = 2048;
const EVENT_NEW_FRAME = 1;
const EVENT_AUDIO_BUFFER_FULL = 2;
const EVENT_UNTIL_TICKS = 4;
const MIN_HOLD_FRAMES = 3;
const AXIS_DEAD_ZONE = 0.45;
const BUTTONS = ['up', 'down', 'left', 'right', 'a', 'b', 'start', 'select'];
const PALETTES = {
  pocket: ['#e0e0d6', '#a6a79d', '#5d5f57', '#171815'],
  dmg: ['#e0f8d0', '#88c070', '#346856', '#081820'],
};
const KEYS = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  KeyA: 'a', KeyZ: 'a', KeyJ: 'a',
  KeyS: 'b', KeyX: 'b', KeyK: 'b',
  Enter: 'start', NumpadEnter: 'start',
  Backspace: 'select', ShiftLeft: 'select', ShiftRight: 'select',
};

const $ = (id) => document.getElementById(id);
const canvas = $('screen');
const context = canvas.getContext('2d', { alpha: false });
const image = context.createImageData(160, 144);

function initialLang() {
  let saved = null;
  try { saved = localStorage.getItem(LANG_KEY); } catch {}
  const wanted = saved || (navigator.language || '').slice(0, 2).toLowerCase();
  return Object.hasOwn(COPY, wanted) ? wanted : 'es';
}

let lang = initialLang();
document.documentElement.lang = lang;
const t = (key) => COPY[lang][key];
const tracker = createTracker('follow-the-light', { version: APP_VERSION });
let started = false;
let statusKey = 'loading';
let toastKeys = [];

const store = {
  get(key, fallback) {
    try { return localStorage.getItem('ftl-gb-' + key) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem('ftl-gb-' + key, value); } catch {}
  },
};

let wasm = null;
let emulator = 0;
let paletteName = store.get('palette', 'pocket');
if (!PALETTES[paletteName]) paletteName = 'pocket';
let swapped = store.get('swap', '0') === '1';
let muted = store.get('muted', '0') === '1';
let touchHidden = false;
let hiddenByPad = false;
let padConnected = false;

const heldKeys = new Set();
const pointers = new Map();
let padState = new Set();
const previous = new Set();
const hold = Object.fromEntries(BUTTONS.map((name) => [name, 0]));

let audioContext = null;
let audioTime = 0;

function unlockAudio() {
  if (muted) return;
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioContext = new AudioContextClass();
    audioContext.onstatechange = updateSoundButton;
  }
  if (audioContext.state !== 'running') audioContext.resume().then(updateSoundButton, () => {});
}

function playAudio() {
  if (muted || !audioContext || audioContext.state !== 'running') return;
  const ptr = wasm._get_audio_buffer_ptr(emulator);
  const samples = wasm.HEAPU8.subarray(ptr, ptr + AUDIO_FRAMES * 2);
  const buffer = audioContext.createBuffer(2, AUDIO_FRAMES, SAMPLE_RATE);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  for (let i = 0; i < AUDIO_FRAMES; i++) {
    left[i] = samples[i * 2] / 512;
    right[i] = samples[i * 2 + 1] / 512;
  }
  const now = audioContext.currentTime;
  if (audioTime > now + 0.25) return;
  if (audioTime < now + 0.01) audioTime = now + 0.06;
  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  source.connect(audioContext.destination);
  source.start(audioTime);
  audioTime += buffer.duration;
}

function updateSoundButton() {
  const playing = !muted && audioContext?.state === 'running';
  $('sound').textContent = `${playing ? '🔊' : '🔇'} ${t('sound')}`;
  $('sound').setAttribute('aria-pressed', String(playing));
}

function paintToast() {
  $('toast').textContent = toastKeys.map(t).join('');
}

function toast(...keys) {
  const element = $('toast');
  toastKeys = keys;
  paintToast();
  element.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => element.classList.remove('show'), 4000);
}

function applyPalette() {
  $('palette').value = paletteName;
  if (!emulator) return;
  const colors = PALETTES[paletteName].map((hex) => {
    const rgb = parseInt(hex.slice(1), 16);
    return (0xff000000 | ((rgb & 0xff) << 16) | (rgb & 0xff00) | (rgb >> 16)) >>> 0;
  });
  for (let type = 0; type < 3; type++) wasm._emulator_set_bw_palette_simple(emulator, type, ...colors);
}

function setTouchHidden(hidden) {
  touchHidden = hidden;
  document.body.classList.toggle('no-touch', hidden);
  $('toggle-touch').textContent = t(hidden ? 'show' : 'hide');
  if (hidden) {
    pointers.clear();
    paintTouch();
  }
  fitScreen();
}

function fitScreen() {
  const stage = $('stage');
  const style = getComputedStyle($('bezel'));
  const extra = (parseFloat(style.paddingLeft) + parseFloat(style.borderLeftWidth)) * 2;
  const ratio = window.devicePixelRatio || 1;
  const fit = Math.max(0, Math.min((stage.clientWidth - extra) / 160, (stage.clientHeight - extra) / 144));
  const whole = Math.floor(fit * ratio);
  const scale = whole >= 1 ? whole / ratio : fit;
  canvas.style.width = `${160 * scale}px`;
  canvas.style.height = `${144 * scale}px`;
}

function press(name) {
  hold[name] = MIN_HOLD_FRAMES;
  if (name === 'start' && emulator && !started) {
    started = true;
    tracker.start();
  }
}

function modalOpen() {
  return Boolean($('gg-fb-backdrop')?.classList.contains('open'));
}

function readGamepads() {
  const pads = Array.from(navigator.getGamepads?.() ?? []).filter((pad) => pad && pad.connected);
  const state = new Set();
  let anyButton = false;
  for (const pad of pads) {
    const down = (index) => Boolean(pad.buttons[index]?.pressed);
    const [x = 0, y = 0] = pad.axes;
    let hx = 0, hy = 0;
    if (pad.mapping !== 'standard') {
      if (pad.axes.length >= 10 && Math.abs(pad.axes[9]) <= 1.01) {
        const hat = pad.axes[9];
        if (hat < -0.75 || hat > 0.75) hy = -1;
        else if (hat > -0.25 && hat < 0.25) hy = 1;
        if (hat > -0.85 && hat < -0.15) hx = 1;
        else if (hat > 0.15 && hat < 0.85) hx = -1;
      } else if (pad.axes.length >= 8) {
        hx = pad.axes[6] || 0;
        hy = pad.axes[7] || 0;
      }
    }
    if (down(12) || y < -AXIS_DEAD_ZONE || hy < -AXIS_DEAD_ZONE) state.add('up');
    if (down(13) || y > AXIS_DEAD_ZONE || hy > AXIS_DEAD_ZONE) state.add('down');
    if (down(14) || x < -AXIS_DEAD_ZONE || hx < -AXIS_DEAD_ZONE) state.add('left');
    if (down(15) || x > AXIS_DEAD_ZONE || hx > AXIS_DEAD_ZONE) state.add('right');
    if (down(swapped ? 0 : 1) || down(swapped ? 2 : 3)) state.add('a');
    if (down(swapped ? 1 : 0) || down(swapped ? 3 : 2)) state.add('b');
    if (down(9)) state.add('start');
    if (down(8)) state.add('select');
    anyButton = anyButton || pad.buttons.some((button) => button.pressed);
  }
  padState = state;
  if (anyButton) unlockAudio();

  const connected = pads.length > 0;
  if (connected === padConnected) return;
  padConnected = connected;
  $('pad-badge').hidden = !connected;
  if (connected && !touchHidden) {
    hiddenByPad = true;
    setTouchHidden(true);
    const needsTap = !muted && audioContext?.state !== 'running';
    toast('padDetected', ...(needsTap ? ['padSound'] : []));
  } else if (!connected && hiddenByPad) {
    hiddenByPad = false;
    setTouchHidden(false);
  } else {
    fitScreen();
  }
}

function applyInput() {
  const raw = new Set([...heldKeys].map((code) => KEYS[code]));
  for (const pointer of pointers.values()) pointer.buttons.forEach((name) => raw.add(name));
  padState.forEach((name) => raw.add(name));
  for (const name of BUTTONS) {
    if (raw.has(name) && !previous.has(name)) press(name);
    if (raw.has(name)) previous.add(name);
    else previous.delete(name);
    const set = raw.has(name) || hold[name] > 0;
    const setter = name.length === 1 ? name.toUpperCase() : name;
    wasm[`_set_joyp_${setter}`](emulator, set);
  }
}

function runEmulator(seconds) {
  const until = wasm._emulator_get_ticks_f64(emulator) + seconds * TICKS_PER_SECOND;
  let drawn = false;
  let event;
  do {
    event = wasm._emulator_run_until_f64(emulator, until);
    if (event & EVENT_NEW_FRAME) {
      const pointer = wasm._get_frame_buffer_ptr(emulator);
      image.data.set(wasm.HEAPU8.subarray(pointer, pointer + image.data.length));
      drawn = true;
      for (const name of BUTTONS) if (hold[name] > 0) hold[name]--;
    }
    if (event & EVENT_AUDIO_BUFFER_FULL) playAudio();
  } while (!(event & EVENT_UNTIL_TICKS));
  if (drawn) context.putImageData(image, 0, 0);
}

let lastTime = 0;
function frame(time) {
  const seconds = lastTime ? Math.min((time - lastTime) / 1000, 0.1) : 0;
  lastTime = time;
  readGamepads();
  if (emulator && seconds > 0 && !modalOpen()) {
    applyInput();
    runEmulator(seconds);
  }
  requestAnimationFrame(frame);
}

function paintTouch() {
  const active = new Set();
  for (const pointer of pointers.values()) pointer.buttons.forEach((name) => active.add(name));
  document.querySelectorAll('[data-btn]').forEach((element) => element.classList.toggle('on', active.has(element.dataset.btn)));
  document.querySelectorAll('[data-dir]').forEach((element) => element.classList.toggle('on', active.has(element.dataset.dir)));
}

function dpadDirections(x, y) {
  const box = document.querySelector('.cross').getBoundingClientRect();
  const dx = x - (box.left + box.width / 2);
  const dy = y - (box.top + box.height / 2);
  if (Math.hypot(dx, dy) < box.width * 0.1) return [];
  const directions = [];
  if (Math.abs(dx) > Math.abs(dy) * 0.45) directions.push(dx < 0 ? 'left' : 'right');
  if (Math.abs(dy) > Math.abs(dx) * 0.45) directions.push(dy < 0 ? 'up' : 'down');
  return directions;
}

function touchButtons(event, zone) {
  if (zone === 'dpad') return dpadDirections(event.clientX, event.clientY);
  const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-btn]');
  return target && target.closest(`#${zone}`) ? [target.dataset.btn] : [];
}

function updatePointer(event, zone) {
  const before = pointers.get(event.pointerId)?.buttons ?? [];
  const buttons = touchButtons(event, zone);
  pointers.set(event.pointerId, { zone, buttons });
  const added = buttons.filter((name) => !before.includes(name));
  if (added.length) {
    added.forEach(press);
    if (event.pointerType === 'touch') navigator.vibrate?.(10);
  }
  paintTouch();
}

function releasePointer(event) {
  if (pointers.delete(event.pointerId)) paintTouch();
}

function releaseAll() {
  heldKeys.clear();
  pointers.clear();
  paintTouch();
}

for (const zone of document.querySelectorAll('.pad')) {
  zone.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    zone.setPointerCapture(event.pointerId);
    updatePointer(event, zone.id);
  });
  zone.addEventListener('pointermove', (event) => {
    if (pointers.has(event.pointerId)) updatePointer(event, zone.id);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(type, releasePointer);
}

document.addEventListener('keydown', (event) => {
  if (modalOpen()) return;
  unlockAudio();
  const name = KEYS[event.code];
  if (!name || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.target.closest?.('select') || (name === 'start' && event.target.closest?.('button, a'))) return;
  event.preventDefault();
  if (event.repeat) return;
  heldKeys.add(event.code);
  press(name);
});
document.addEventListener('keyup', (event) => heldKeys.delete(event.code));

for (const type of ['pointerdown', 'pointerup', 'touchend', 'click']) {
  document.addEventListener(type, (event) => {
    if (!event.target.closest?.('#sound')) unlockAudio();
  }, true);
}
document.addEventListener('contextmenu', (event) => {
  if (!event.target.closest?.('#gg-fb-backdrop')) event.preventDefault();
});
document.addEventListener('gesturestart', (event) => event.preventDefault());
document.addEventListener('dblclick', (event) => event.preventDefault());
window.addEventListener('blur', releaseAll);
document.addEventListener('visibilitychange', () => {
  releaseAll();
  lastTime = 0;
  if (document.hidden) audioContext?.suspend();
  else unlockAudio();
});

$('sound').addEventListener('click', () => {
  muted = audioContext?.state === 'running' ? !muted : false;
  store.set('muted', muted ? '1' : '0');
  unlockAudio();
  updateSoundButton();
});
$('swap').addEventListener('click', () => {
  swapped = !swapped;
  store.set('swap', swapped ? '1' : '0');
  $('swap').setAttribute('aria-pressed', String(swapped));
  toast(swapped ? 'swapOn' : 'swapOff');
});
$('toggle-touch').addEventListener('click', () => {
  hiddenByPad = false;
  setTouchHidden(!touchHidden);
});
$('palette').addEventListener('change', (event) => {
  paletteName = event.target.value;
  store.set('palette', paletteName);
  applyPalette();
  event.target.blur();
});
function applyLang() {
  document.documentElement.lang = lang;
  $('lang').value = lang;
  document.querySelector('meta[name="description"]').content = t('description');
  document.querySelectorAll('[data-i18n]').forEach((element) => { element.textContent = t(element.dataset.i18n); });
  document.querySelectorAll('[data-i18n-title]').forEach((element) => { element.title = t(element.dataset.i18nTitle); });
  document.querySelectorAll('[data-i18n-label]').forEach((element) => element.setAttribute('aria-label', t(element.dataset.i18nLabel)));
  $('toggle-touch').textContent = t(touchHidden ? 'show' : 'hide');
  $('status').textContent = statusKey ? t(statusKey) : '';
  updateSoundButton();
  paintToast();
  const pill = $('gg-fb-pill');
  pill.title = `${t('feedback')} · v${APP_VERSION}`;
  pill.setAttribute('aria-label', `${t('feedback')} (v${APP_VERSION})`);
  fitScreen();
}

$('lang').addEventListener('change', (event) => {
  lang = event.target.value;
  try { localStorage.setItem(LANG_KEY, lang); } catch {}
  applyLang();
  event.target.blur();
});

mountFeedback({
  game: 'follow-the-light',
  version: APP_VERSION,
  onOpen: () => {
    releaseAll();
    tracker.track('feedback_open');
  },
});
$('tools').insertBefore($('gg-fb-pill'), $('home'));
for (const id of ['gg-fb-cancel', 'gg-fb-backdrop']) {
  $(id).addEventListener('click', (event) => {
    if (event.detail > 0 && event.target.id === id) document.activeElement?.blur();
  });
}

document.querySelectorAll('button, #rom').forEach((element) => {
  element.addEventListener('click', (event) => {
    if (event.detail > 0) element.blur();
  });
});

new ResizeObserver(fitScreen).observe($('stage'));
window.addEventListener('resize', fitScreen);
$('swap').setAttribute('aria-pressed', String(swapped));
applyPalette();
applyLang();

async function start() {
  const [module, response] = await Promise.all([Binjgb(), fetch(ROM_URL)]);
  if (!response.ok) throw new Error(`ROM ${response.status}`);
  const rom = new Uint8Array(await response.arrayBuffer());
  const romPointer = module._malloc(rom.length);
  module.HEAPU8.set(rom, romPointer);
  const instance = module._emulator_new_simple(romPointer, rom.length, SAMPLE_RATE, AUDIO_FRAMES, 0);
  if (!instance) throw new Error('ROM no válida');
  module._emulator_set_default_joypad_callback(instance, module._joypad_new());
  wasm = module;
  emulator = instance;
  applyPalette();
  statusKey = '';
  $('status').textContent = '';
  requestAnimationFrame(frame);
}

start().catch((error) => {
  console.error(error);
  statusKey = 'loadError';
  $('status').textContent = t(statusKey);
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch((error) => console.warn(error));
}
