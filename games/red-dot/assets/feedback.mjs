// © Gery Gerena — https://ggerena.cl
// Cáscara canónica: botón 💬, versión y modal de feedback anónimo.
import { isDev } from './env.mjs';
import { COPY, getLang } from './feedback-i18n.mjs';
import { createFeedbackDom } from './feedback-dom.mjs';
import { buildFeedbackPayload, captureCanvasShot } from './feedback-data.mjs';

export { isDev };

const FEEDBACK_ENDPOINT = 'https://ggerena-game-telemetry.gery-gerena-ae6.workers.dev/feedback';
const COOLDOWN_MS = 15000;
const CLOSE_AFTER_MS = 2000;
const STOP_EVENTS = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click'];

function safeCall(fn, arg) {
  try { fn?.(arg); } catch (_) {}
}

function draftProblem(message, lastSentAt) {
  if (message.length < 3) return 'tooShort';
  return Date.now() - lastSentAt < COOLDOWN_MS ? 'wait' : '';
}

async function postFeedback(payload) {
  const res = await fetch(FEEDBACK_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

function pageLock(backdrop) {
  let inerted = [];
  return {
    lock() {
      inerted = [...document.body.children].filter((el) => el !== backdrop && !el.inert);
      inerted.forEach((el) => { el.inert = true; });
    },
    unlock() {
      inerted.forEach((el) => { el.inert = false; });
      inerted = [];
    },
  };
}

function onSevenTaps(el, unlock) {
  let taps = 0;
  let timer = 0;
  el.addEventListener('click', () => {
    taps += 1;
    clearTimeout(timer);
    timer = setTimeout(() => { taps = 0; }, 4000);
    if (taps >= 7) {
      taps = 0;
      unlock();
    }
  });
}

function modalParts(backdrop) {
  const q = (id) => backdrop.querySelector(`#gg-fb-${id}`);
  return {
    title: q('title'), text: q('text'), count: q('count'), priv: q('priv'), status: q('status'),
    hp: q('hp'), cancel: q('cancel'), send: q('send'),
    shotWrap: q('shot-wrap'), shotImg: q('shot-img'), shotChk: q('shot-chk'), shotTxt: q('shot-txt'),
  };
}

function setStatus(ui, text, kind = '') {
  ui.status.textContent = text;
  ui.status.className = kind;
}

function paintCopy(ui, btn, version, sending) {
  const t = COPY[getLang()];
  btn.setAttribute('aria-label', `${t.btn} (v${version})`);
  btn.title = t.btn;
  ui.title.textContent = t.title;
  ui.text.placeholder = t.placeholder;
  ui.text.setAttribute('aria-label', t.title);
  ui.priv.textContent = t.privacy;
  ui.shotTxt.textContent = t.shot;
  ui.cancel.textContent = t.cancel;
  ui.send.textContent = sending ? t.sending : t.send;
}

function createModal(dom, opts) {
  const { btn, backdrop } = dom;
  const ui = modalParts(backdrop);
  const page = pageLock(backdrop);
  let lastSentAt = 0;
  let sending = false;
  let opener = null;
  let shot = '';
  let closeTimer = 0;

  const isOpen = () => backdrop.classList.contains('open');
  const sync = () => paintCopy(ui, btn, opts.version, sending);

  function open(via = 'button') {
    if (isOpen()) return;
    clearTimeout(closeTimer);
    opener = document.activeElement;
    shot = captureCanvasShot(opts.captureCanvas);
    ui.shotWrap.hidden = !shot;
    ui.shotChk.checked = via === 'dev';
    if (shot) ui.shotImg.src = shot;
    ui.send.disabled = sending;
    safeCall(opts.onOpen, via);
    sync();
    setStatus(ui, '');
    backdrop.classList.add('open');
    page.lock();
    ui.text.focus();
  }

  function close() {
    if (!isOpen()) return;
    clearTimeout(closeTimer);
    backdrop.classList.remove('open');
    page.unlock();
    safeCall(opts.onClose);
    (opener?.isConnected ? opener : btn).focus();
  }

  async function send() {
    if (sending) return;
    const message = ui.text.value.trim();
    const problem = draftProblem(message, lastSentAt);
    if (problem) {
      setStatus(ui, COPY[getLang()][problem], 'err');
      return;
    }
    sending = true;
    let sent = false;
    ui.send.disabled = true;
    setStatus(ui, '');
    sync();
    try {
      await postFeedback(buildFeedbackPayload({
        ...opts, message, hp: ui.hp.value, dev: isDev(), shot: ui.shotChk.checked ? shot : '',
      }));
      sent = true;
      lastSentAt = Date.now();
      ui.text.value = '';
      ui.count.textContent = '0/500';
      setStatus(ui, COPY[getLang()].ok, 'ok');
      if (isOpen()) closeTimer = setTimeout(close, CLOSE_AFTER_MS);
    } catch {
      setStatus(ui, COPY[getLang()].err, 'err');
    } finally {
      sending = false;
      ui.send.disabled = sent;
      sync();
    }
  }

  ui.cancel.addEventListener('click', close);
  ui.send.addEventListener('click', send);
  ui.text.addEventListener('input', () => { ui.count.textContent = `${ui.text.value.length}/500`; });
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
  window.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    e.stopImmediatePropagation();
    if (e.key === 'Escape') close();
  }, true);

  return { open, close, sync, isOpen };
}

export function mountFeedback({ game, version, pos = 'bottom-left', home = true, getContext, onOpen, onClose, onVersionSecret, captureCanvas } = {}) {
  if (document.getElementById('gg-fb-dock')) return undefined;
  const dev = isDev();
  const dom = createFeedbackDom({ pos, version, dev, home });
  const modal = createModal(dom, { game, version, getContext, onOpen, onClose, captureCanvas });

  dom.btn.addEventListener('click', () => modal.open('button'));
  dom.devBtn.addEventListener('click', () => modal.open('dev'));
  if (dev) {
    onSevenTaps(dom.verTag, () => {
      dom.devBtn.hidden = false;
      safeCall(onVersionSecret);
    });
  }
  for (const el of [dom.dock, dom.devBtn, dom.backdrop]) {
    for (const type of STOP_EVENTS) el.addEventListener(type, (e) => e.stopPropagation());
  }

  modal.sync();
  return modal;
}
