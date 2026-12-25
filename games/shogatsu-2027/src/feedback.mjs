import { FEEDBACK_MORE } from './feedback-copy.mjs';

const FEEDBACK_ENDPOINT = 'https://ggerena-game-telemetry.gery-gerena-ae6.workers.dev/feedback';
const COOLDOWN_MS = 15000;

const COPY = {
  es: {
    btn: 'Feedback',
    title: 'Enviar feedback',
    placeholder: '¿Encontraste un bug o tienes una idea para mejorar el juego?',
    privacy: 'Envío anónimo. No incluyas datos personales. Solo se adjuntan sistema, idioma, tamaño de pantalla y datos de la partida.',
    send: 'Enviar',
    sending: 'Enviando…',
    cancel: 'Cerrar',
    ok: '¡Gracias! Tu comentario se envió.',
    tooShort: 'Escribe al menos 3 caracteres.',
    wait: 'Espera unos segundos antes de enviar otro.',
    err: 'No se pudo enviar. Intenta de nuevo.',
  },
  en: {
    btn: 'Feedback',
    title: 'Send feedback',
    placeholder: 'Found a bug or have an idea to improve the game?',
    privacy: 'Anonymous feedback. Do not include personal data. Only OS, language, screen size and game stats are attached.',
    send: 'Send',
    sending: 'Sending…',
    cancel: 'Close',
    ok: 'Thanks! Your feedback was sent.',
    tooShort: 'Please write at least 3 characters.',
    wait: 'Please wait a few seconds before sending again.',
    err: 'Could not send. Please try again.',
  },
  ja: {
    btn: 'ごいけん',
    title: 'ごいけん',
    placeholder: 'バグや アイデアを おしえてください',
    privacy: 'なまえは おくりません。こじんの じょうほうは かかないでください。OS・ことば・がめんの サイズ・ゲームの きろくだけ おくります。',
    send: 'おくる',
    sending: 'おくっています…',
    cancel: 'とじる',
    ok: 'ありがとう！ おくりました。',
    tooShort: '3もじ いじょう かいてください。',
    wait: 'すこし まってから おくってください。',
    err: 'おくれませんでした。もういちど おねがいします。',
  },
  ...FEEDBACK_MORE,
};

const SYSTEMS = [
  [/iPhone|iPad|iPod/i, 'iOS'],
  [/Android/i, 'Android'],
  [/Windows/i, 'Windows'],
  [/Mac OS X|Macintosh/i, 'macOS'],
  [/Linux/i, 'Linux'],
];
const POINTER_EVENTS = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend'];

function getLang() {
  const lang = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
  return COPY[lang] ? lang : 'en';
}

function detectOS() {
  const found = SYSTEMS.find(([pattern]) => pattern.test(navigator.userAgent || ''));
  return found ? found[1] : 'Other';
}

const roundTen = (value) => Math.max(10, Math.round(value / 10) * 10);
const viewport = () => `${roundTen(window.innerWidth)}x${roundTen(window.innerHeight)}`;

const boxHtml = (version) => `
  <div class="fb-box">
    <div class="fb-head"><h2 id="gg-fb-title"></h2><span id="gg-fb-ver" class="fb-ver">v${version}</span></div>
    <textarea id="gg-fb-text" maxlength="500" rows="4" aria-labelledby="gg-fb-title"></textarea>
    <div class="fb-meta"><a href="https://ggerena.cl/" target="_blank" rel="noopener">ggerena.cl</a><span id="gg-fb-count">0/500</span></div>
    <p id="gg-fb-priv" class="fb-priv"></p>
    <p id="gg-fb-status" class="fb-status" role="status" aria-live="polite"></p>
    <div class="fb-actions">
      <button id="gg-fb-cancel" type="button"></button>
      <button id="gg-fb-send" type="button"></button>
    </div>
  </div>`;

function createPill(version) {
  const pill = document.createElement('button');
  pill.id = 'gg-fb-pill';
  pill.type = 'button';
  pill.className = 'fb-pill';
  pill.innerHTML = `<span aria-hidden="true">💬</span><span>v${version}</span>`;
  return pill;
}

function createBackdrop(version) {
  const backdrop = document.createElement('div');
  backdrop.id = 'gg-fb-backdrop';
  backdrop.className = 'fb-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-labelledby', 'gg-fb-title');
  backdrop.innerHTML = boxHtml(version);
  return backdrop;
}

function setStatus(f, text, kind = '') {
  f.status.textContent = text;
  f.status.className = `fb-status ${kind}`;
}

function syncCopy(f) {
  const copy = COPY[getLang()];
  f.pill.setAttribute('aria-label', `${copy.btn} (v${f.options.version})`);
  f.title.textContent = copy.title;
  f.text.placeholder = copy.placeholder;
  f.priv.textContent = copy.privacy;
  f.cancel.textContent = copy.cancel;
  f.send.textContent = f.sending ? copy.sending : copy.send;
}

const syncCount = (f) => {
  f.count.textContent = `${f.text.value.length}/500`;
};

function openModal(f) {
  f.options.onOpen?.();
  syncCopy(f);
  setStatus(f, '');
  f.backdrop.classList.add('open');
  f.text.focus();
}

function closeModal(f) {
  f.backdrop.classList.remove('open');
  f.pill.focus();
  f.options.onClose?.();
}

function buildPayload(f, message) {
  return JSON.stringify({
    game: f.options.game,
    message,
    os: detectOS(),
    viewport: viewport(),
    lang: getLang(),
    app_version: f.options.version,
    context: f.options.getContext?.() || {},
  });
}

async function post(f, message) {
  const response = await fetch(FEEDBACK_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: buildPayload(f, message),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
}

function setSending(f, value) {
  f.sending = value;
  f.send.disabled = value;
  syncCopy(f);
}

async function submit(f) {
  const copy = COPY[getLang()];
  const message = f.text.value.trim();
  if (message.length < 3) return setStatus(f, copy.tooShort, 'err');
  if (Date.now() - f.lastSentAt < COOLDOWN_MS) return setStatus(f, copy.wait, 'err');
  setSending(f, true);
  try {
    await post(f, message);
    f.lastSentAt = Date.now();
    f.text.value = '';
    syncCount(f);
    setStatus(f, copy.ok, 'ok');
  } catch {
    setStatus(f, copy.err, 'err');
  }
  return setSending(f, false);
}

function onKeydown(f, event) {
  event.stopPropagation();
  if (event.key === 'Escape') closeModal(f);
}

function bind(f) {
  const stop = (event) => event.stopPropagation();
  POINTER_EVENTS.forEach((name) => {
    f.pill.addEventListener(name, stop);
    f.backdrop.addEventListener(name, stop);
  });
  f.backdrop.addEventListener('keyup', stop);
  f.backdrop.addEventListener('keydown', (event) => onKeydown(f, event));
  f.backdrop.addEventListener('click', (event) => {
    if (event.target === f.backdrop) closeModal(f);
  });
  f.pill.addEventListener('click', () => openModal(f));
  f.cancel.addEventListener('click', () => closeModal(f));
  f.send.addEventListener('click', () => submit(f));
  f.text.addEventListener('input', () => syncCount(f));
}

export function mountFeedback(options) {
  const pill = createPill(options.version);
  const backdrop = createBackdrop(options.version);
  document.body.append(pill, backdrop);
  const find = (name) => backdrop.querySelector(`#gg-fb-${name}`);
  const f = {
    options,
    pill,
    backdrop,
    title: find('title'),
    text: find('text'),
    count: find('count'),
    priv: find('priv'),
    status: find('status'),
    cancel: find('cancel'),
    send: find('send'),
    lastSentAt: 0,
    sending: false,
  };
  bind(f);
  syncCopy(f);
  return { syncCopy: () => syncCopy(f), isOpen: () => backdrop.classList.contains('open') };
}
