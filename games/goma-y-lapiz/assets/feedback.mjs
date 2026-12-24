const FEEDBACK_ENDPOINT = 'https://ggerena-game-telemetry.gery-gerena-ae6.workers.dev/feedback';

const COPY = {
  es: {
    btn: 'Feedback',
    title: 'Enviar feedback',
    placeholder: '¿Encontraste un bug o tienes una idea para mejorar el juego?',
    privacy: 'Envío anónimo. No incluyas datos personales. Solo se adjuntan navegador, sistema y tamaño de pantalla.',
    send: 'Enviar',
    sending: 'Enviando…',
    cancel: 'Cerrar',
    ok: '¡Gracias! Tu comentario se envió.',
    tooShort: 'Escribe al menos 3 caracteres.',
    wait: 'Espera unos segundos antes de enviar otro.',
    offline: 'Comentarios desactivados en esta copia local.',
    err: 'No se pudo enviar. Intenta de nuevo.',
  },
  en: {
    btn: 'Feedback',
    title: 'Send feedback',
    placeholder: 'Found a bug or have an idea to improve the game?',
    privacy: 'Anonymous feedback. Do not include personal data. Only browser, OS and screen size are attached.',
    send: 'Send',
    sending: 'Sending…',
    cancel: 'Close',
    ok: 'Thanks! Your feedback was sent.',
    tooShort: 'Please write at least 3 characters.',
    wait: 'Please wait a few seconds before sending again.',
    offline: 'Feedback sending is disabled in this local build.',
    err: 'Could not send. Please try again.',
  },
  pt: {
    btn: 'Opinião',
    title: 'Enviar opinião',
    placeholder: 'Encontrou um bug ou tem uma ideia para melhorar o jogo?',
    privacy: 'Envio anônimo. Não inclua dados pessoais. Só são anexados navegador, sistema e tamanho da tela.',
    send: 'Enviar',
    sending: 'Enviando…',
    cancel: 'Fechar',
    ok: 'Obrigado! Seu comentário foi enviado.',
    tooShort: 'Escreva pelo menos 3 caracteres.',
    wait: 'Aguarde alguns segundos antes de enviar outro.',
    offline: 'Envio de opiniões desativado nesta cópia local.',
    err: 'Não foi possível enviar. Tente novamente.',
  },
  ja: {
    btn: 'ご意見',
    title: 'フィードバック',
    placeholder: 'バグ報告や改善アイデアがあれば教えてください',
    privacy: '匿名送信です。個人情報は入力しないでください。ブラウザ・OS・画面サイズのみ添付されます。',
    send: '送信',
    sending: '送信中…',
    cancel: '閉じる',
    ok: 'ありがとうございます！送信しました。',
    tooShort: '3文字以上入力してください。',
    wait: '少し待ってからもう一度送信してください。',
    offline: 'このローカル版では送信は無効です。',
    err: '送信できませんでした。もう一度お試しください。',
  },
};

function getLang() {
  const l = (document.documentElement.lang || 'es').slice(0, 2).toLowerCase();
  return COPY[l] ? l : 'es';
}

function detectOS() {
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS';
  if (/Android/i.test(ua)) return 'Android';
  if (/Windows/i.test(ua)) return 'Windows';
  if (/Mac OS X|Macintosh/i.test(ua)) return 'macOS';
  if (/Linux/i.test(ua)) return 'Linux';
  return 'Other';
}

function roundedViewport() {
  const w = Math.max(10, Math.round(window.innerWidth / 10) * 10);
  const h = Math.max(10, Math.round(window.innerHeight / 10) * 10);
  return `${w}x${h}`;
}

export function mountFeedback({ game, version = '0.1.0', getContext, onOpen, onClose } = {}) {
  if (document.getElementById('gg-fb-pill')) return { syncCopy: () => {}, isOpen: () => false };

  const pill = document.createElement('button');
  pill.id = 'gg-fb-pill';
  pill.type = 'button';
  pill.className = 'fb-pill';
  pill.innerHTML = `<span aria-hidden="true">💬</span><span>v${version}</span>`;

  const backdrop = document.createElement('div');
  backdrop.id = 'gg-fb-backdrop';
  backdrop.className = 'fb-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-labelledby', 'gg-fb-title');
  backdrop.innerHTML = `
    <div class="fb-box">
      <div class="fb-head">
        <h2 id="gg-fb-title"></h2>
        <span class="fb-ver">v${version}</span>
      </div>
      <textarea id="gg-fb-text" maxlength="500" rows="4"></textarea>
      <div class="fb-meta"><span>ggerena.cl</span><span id="gg-fb-count">0/500</span></div>
      <p id="gg-fb-priv" class="fb-priv"></p>
      <p id="gg-fb-status" class="fb-status" role="status" aria-live="polite"></p>
      <div class="fb-actions">
        <button id="gg-fb-cancel" type="button"></button>
        <button id="gg-fb-send" type="button"></button>
      </div>
    </div>
  `;

  document.body.appendChild(pill);
  document.body.appendChild(backdrop);

  const titleEl = backdrop.querySelector('#gg-fb-title');
  const textEl = backdrop.querySelector('#gg-fb-text');
  const countEl = backdrop.querySelector('#gg-fb-count');
  const privEl = backdrop.querySelector('#gg-fb-priv');
  const statusEl = backdrop.querySelector('#gg-fb-status');
  const cancelBtn = backdrop.querySelector('#gg-fb-cancel');
  const sendBtn = backdrop.querySelector('#gg-fb-send');

  let lastSentAt = 0;
  let sending = false;

  function syncCopy() {
    const t = COPY[getLang()];
    pill.setAttribute('aria-label', `${t.btn} (v${version})`);
    pill.title = `${t.btn} · v${version}`;
    titleEl.textContent = t.title;
    textEl.placeholder = t.placeholder;
    privEl.textContent = t.privacy;
    cancelBtn.textContent = t.cancel;
    sendBtn.textContent = sending ? t.sending : t.send;
  }

  function openModal() {
    onOpen?.();
    syncCopy();
    statusEl.textContent = '';
    statusEl.className = 'fb-status';
    backdrop.classList.add('open');
    textEl.focus();
  }

  function closeModal() {
    backdrop.classList.remove('open');
    onClose?.();
    pill.focus();
  }

  const stop = (e) => e.stopPropagation();
  ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend'].forEach((ev) => {
    pill.addEventListener(ev, stop);
    backdrop.addEventListener(ev, stop);
  });
  ['keydown', 'keyup'].forEach((ev) => {
    backdrop.addEventListener(ev, (e) => {
      e.stopPropagation();
      if (ev === 'keydown' && e.key === 'Escape') closeModal();
    });
  });

  pill.addEventListener('click', (e) => {
    e.stopPropagation();
    openModal();
  });
  backdrop.addEventListener('click', (e) => {
    e.stopPropagation();
    if (e.target === backdrop) closeModal();
  });
  cancelBtn.addEventListener('click', closeModal);
  textEl.addEventListener('input', () => {
    countEl.textContent = `${textEl.value.length}/500`;
  });

  sendBtn.addEventListener('click', async () => {
    const t = COPY[getLang()];
    const message = textEl.value.trim();
    if (message.length < 3) {
      statusEl.textContent = t.tooShort;
      statusEl.className = 'fb-status err';
      return;
    }
    if (!FEEDBACK_ENDPOINT) {
      statusEl.textContent = t.offline;
      statusEl.className = 'fb-status err';
      return;
    }
    if (Date.now() - lastSentAt < 15000) {
      statusEl.textContent = t.wait;
      statusEl.className = 'fb-status err';
      return;
    }
    sending = true;
    sendBtn.disabled = true;
    try {
      const extra = getContext ? getContext() : {};
      const res = await fetch(FEEDBACK_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({
          game,
          message,
          os: detectOS(),
          viewport: roundedViewport(),
          lang: getLang(),
          app_version: version,
          context: extra,
        }),
      });
      if (!res.ok) throw new Error('HTTP');
      lastSentAt = Date.now();
      textEl.value = '';
      countEl.textContent = '0/500';
      statusEl.textContent = t.ok;
      statusEl.className = 'fb-status ok';
    } catch {
      statusEl.textContent = t.err;
      statusEl.className = 'fb-status err';
    } finally {
      sending = false;
      sendBtn.disabled = false;
      syncCopy();
    }
  });

  syncCopy();
  return {
    syncCopy,
    isOpen: () => backdrop.classList.contains('open'),
  };
}
