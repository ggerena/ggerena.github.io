const SITE_VERSION = '3.05';
const FEEDBACK_ENDPOINT = 'https://ggerena-game-telemetry.gery-gerena-ae6.workers.dev/feedback';
const COPY = {
  en: {
    btn: 'Send feedback',
    title: 'Send feedback',
    placeholder: 'Found a bug, have an idea or want to leave a note about the site or games?',
    privacy: 'Anonymous message to improve the site and games. Please do not include personal data (name, email, phone). Generic technical info (browser, OS, screen size) is attached.',
    send: 'Send',
    sending: 'Sending…',
    cancel: 'Close',
    ok: 'Thanks! Your message was sent.',
    tooShort: 'Please write at least 3 characters.',
    wait: 'Please wait a few seconds before sending again.',
    err: 'Could not send. Please try again.',
  },
  es: {
    btn: 'Enviar comentario',
    title: 'Enviar comentario',
    placeholder: '¿Encontraste un bug, tienes una idea o quieres dejar un comentario sobre el sitio o los juegos?',
    privacy: 'Envío anónimo para mejorar el sitio y los juegos. No incluyas datos personales (nombre, correo o teléfono). Se adjuntan datos técnicos genéricos (navegador, sistema y tamaño de pantalla).',
    send: 'Enviar',
    sending: 'Enviando…',
    cancel: 'Cerrar',
    ok: '¡Gracias! Tu comentario se envió.',
    tooShort: 'Escribe al menos 3 caracteres.',
    wait: 'Espera unos segundos antes de enviar otro.',
    err: 'No se pudo enviar. Intenta de nuevo.',
  },
  pt: {
    btn: 'Enviar comentário',
    title: 'Enviar comentário',
    placeholder: 'Achou um bug, tem uma ideia ou quer deixar um comentário sobre o site ou os jogos?',
    privacy: 'Envio anônimo para melhorar o site e os jogos. Não inclua dados pessoais (nome, e-mail ou telefone). Dados técnicos genéricos (navegador, sistema e tamanho da tela) são anexados.',
    send: 'Enviar',
    sending: 'Enviando…',
    cancel: 'Fechar',
    ok: 'Obrigado! Sua mensagem foi enviada.',
    tooShort: 'Escreva pelo menos 3 caracteres.',
    wait: 'Aguarde alguns segundos antes de enviar de novo.',
    err: 'Não foi possível enviar. Tente novamente.',
  },
  ja: {
    btn: 'かんそうを おくる',
    title: 'かんそうを おくる',
    placeholder: 'バグ報告や改善アイデア、サイトやゲームの感想があれば教えてください',
    privacy: 'サイトとゲーム改善のための匿名送信です。個人情報（氏名・メール・電話など）は入力しないでください。ブラウザ・OS・画面サイズなどの技術情報が添付されます。',
    send: '送信',
    sending: '送信中…',
    cancel: '閉じる',
    ok: 'ありがとうございます！送信しました。',
    tooShort: '3文字以上入力してください。',
    wait: '少し待ってからもう一度送信してください。',
    err: '送信できませんでした。もう一度お試しください。',
  },
};

const OS_PATTERNS = [
  [/iPhone|iPad|iPod/i, 'iOS'],
  [/Android/i, 'Android'],
  [/CrOS/i, 'ChromeOS'],
  [/Windows/i, 'Windows'],
  [/Mac OS X|Macintosh/i, 'macOS'],
  [/Linux/i, 'Linux'],
];

const BROWSER_PATTERNS = [
  [/Edg\//i, 'Edge'],
  [/OPR\/|Opera/i, 'Opera'],
  [/SamsungBrowser/i, 'Samsung'],
  [/Firefox\/|FxiOS/i, 'Firefox'],
  [/Chrome\/|CriOS/i, 'Chrome'],
  [/Safari\//i, 'Safari'],
];

function getLang() {
  const code = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
  return Object.hasOwn(COPY, code) ? code : 'en';
}

function matchPattern(ua, patterns) {
  const hit = patterns.find(([re]) => re.test(ua));
  return hit ? hit[1] : 'Other';
}

function detectOS() {
  const ua = navigator.userAgent || '';
  if (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) return 'iOS';
  return matchPattern(ua, OS_PATTERNS);
}

function detectBrowser() {
  if (navigator.brave) return 'Brave';
  return matchPattern(navigator.userAgent || '', BROWSER_PATTERNS);
}

function mediaMatches(query) {
  return typeof matchMedia === 'function' && matchMedia(query).matches;
}

function roundedViewport() {
  const w = Math.max(10, Math.round(window.innerWidth / 10) * 10);
  const h = Math.max(10, Math.round(window.innerHeight / 10) * 10);
  return `${w}x${h}`;
}

function buildPayload(message, hp) {
  return JSON.stringify({
    game: 'site',
    message,
    hp,
    device: mediaMatches('(pointer: coarse)') ? 'mobile' : 'desktop',
    os: detectOS(),
    browser: detectBrowser(),
    viewport: roundedViewport(),
    lang: getLang(),
    pwa: mediaMatches('(display-mode: standalone)') || navigator.standalone === true,
    app_version: SITE_VERSION,
    context: {
      dpr: Math.round((window.devicePixelRatio || 1) * 10) / 10,
      page: location.pathname.slice(0, 48) || '/',
    },
  });
}

function createModal() {
  const pill = document.createElement('button');
  pill.id = 'gg-fb-pill';
  pill.className = 'fb-pill';
  pill.type = 'button';
  pill.innerHTML = `<span aria-hidden="true">💬</span><span>v${SITE_VERSION}</span>`;

  const dialog = document.createElement('dialog');
  dialog.id = 'gg-fb-dialog';
  dialog.className = 'fb-dialog frame';
  dialog.setAttribute('aria-labelledby', 'gg-fb-title');
  dialog.innerHTML =
    '<div class="fb-body">' +
    `<div class="fb-head"><h2 id="gg-fb-title"></h2><span class="fb-ver">v${SITE_VERSION}</span></div>` +
    '<textarea id="gg-fb-text" class="fb-text" maxlength="500" rows="4" aria-describedby="gg-fb-priv"></textarea>' +
    '<input id="gg-fb-hp" class="fb-hp" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">' +
    '<div class="fb-meta"><span>ggerena.cl</span><span id="gg-fb-count">0/500</span></div>' +
    '<p id="gg-fb-priv" class="fb-priv"></p>' +
    '<p id="gg-fb-status" class="fb-status" role="status" aria-live="polite"></p>' +
    '<div class="fb-actions"><button id="gg-fb-cancel" class="btn" type="button"></button><button id="gg-fb-send" class="btn primary" type="button"></button></div>' +
    '</div>';

  document.body.append(pill, dialog);
  return {
    pill,
    dialog,
    titleEl: dialog.querySelector('#gg-fb-title'),
    textEl: dialog.querySelector('#gg-fb-text'),
    hpEl: dialog.querySelector('#gg-fb-hp'),
    countEl: dialog.querySelector('#gg-fb-count'),
    privEl: dialog.querySelector('#gg-fb-priv'),
    statusEl: dialog.querySelector('#gg-fb-status'),
    cancelBtn: dialog.querySelector('#gg-fb-cancel'),
    sendBtn: dialog.querySelector('#gg-fb-send'),
  };
}

function setStatus(el, text, kind) {
  el.textContent = text;
  el.className = kind ? `fb-status ${kind}` : 'fb-status';
}

function syncCopy(ui, sending) {
  const t = COPY[getLang()];
  ui.pill.setAttribute('aria-label', `${t.btn} (v${SITE_VERSION})`);
  ui.pill.title = `${t.btn} · v${SITE_VERSION}`;
  ui.titleEl.textContent = t.title;
  ui.textEl.placeholder = t.placeholder;
  ui.textEl.setAttribute('aria-label', t.title);
  ui.privEl.textContent = t.privacy;
  ui.cancelBtn.textContent = t.cancel;
  ui.sendBtn.textContent = sending ? t.sending : t.send;
}

async function postFeedback(ui, state, closeModal) {
  if (state.sending) return;
  const t = COPY[getLang()];
  const message = ui.textEl.value.trim();
  if (message.length < 3) {
    setStatus(ui.statusEl, t.tooShort, 'err');
    return;
  }
  if (Date.now() - state.lastSentAt < 15000) {
    setStatus(ui.statusEl, t.wait, 'err');
    return;
  }
  const token = state.openToken;
  state.sending = true;
  ui.sendBtn.setAttribute('aria-disabled', 'true');
  ui.sendBtn.textContent = t.sending;
  setStatus(ui.statusEl, '', '');
  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(FEEDBACK_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: buildPayload(message, ui.hpEl.value),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    state.lastSentAt = Date.now();
    if (state.openToken === token) {
      ui.textEl.value = '';
      ui.countEl.textContent = '0/500';
      setStatus(ui.statusEl, t.ok, 'ok');
      state.closeTimer = setTimeout(closeModal, 1300);
    }
  } catch {
    if (state.openToken === token) setStatus(ui.statusEl, t.err, 'err');
  } finally {
    clearTimeout(timeout);
    state.sending = false;
    ui.sendBtn.removeAttribute('aria-disabled');
    ui.sendBtn.textContent = COPY[getLang()].send;
  }
}

function initFeedback() {
  if (document.getElementById('gg-fb-pill')) return;
  document.querySelectorAll('[data-site-version]').forEach(el => {
    el.textContent = `v${SITE_VERSION}`;
  });
  const ui = createModal();
  const state = { lastSentAt: 0, sending: false, opener: null, closeTimer: 0, openToken: 0, backdropDown: false };

  function closeModal() {
    clearTimeout(state.closeTimer);
    if (ui.dialog.open) ui.dialog.close();
  }

  function openModal(via) {
    if (ui.dialog.open) return;
    state.openToken += 1;
    state.opener = document.activeElement;
    clearTimeout(state.closeTimer);
    window.ggTrack?.('feedback_open', { via: via || 'pill' });
    syncCopy(ui, state.sending);
    setStatus(ui.statusEl, '', '');
    ui.dialog.showModal();
    ui.textEl.focus();
  }

  ui.pill.addEventListener('click', () => openModal('pill'));
  document.querySelectorAll('[data-fb-open]').forEach(el => {
    el.addEventListener('click', () => openModal(el.dataset.fbOpen || 'btn'));
  });
  ui.cancelBtn.addEventListener('click', closeModal);
  ui.sendBtn.addEventListener('click', () => postFeedback(ui, state, closeModal));
  ui.dialog.addEventListener('pointerdown', e => {
    state.backdropDown = e.target === ui.dialog;
  });
  ui.dialog.addEventListener('click', e => {
    if (state.backdropDown && e.target === ui.dialog) closeModal();
    state.backdropDown = false;
  });
  ui.dialog.addEventListener('close', () => {
    clearTimeout(state.closeTimer);
    (state.opener?.isConnected ? state.opener : ui.pill).focus();
  });
  ui.textEl.addEventListener('input', () => {
    ui.countEl.textContent = `${ui.textEl.value.length}/500`;
  });
  window.addEventListener('gg:lang', () => syncCopy(ui, state.sending));
  syncCopy(ui, false);
}

initFeedback();
