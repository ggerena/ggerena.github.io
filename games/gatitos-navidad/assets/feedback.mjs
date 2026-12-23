// © Gery Gerena — https://ggerena.cl
// Lightweight anonymous feedback modal + SemVer badge for ggerena.cl games.
const FEEDBACK_ENDPOINT = 'https://ggerena-game-telemetry.gery-gerena-ae6.workers.dev/feedback';

const COPY = {
  es: {
    btn: 'Opina',
    title: 'Enviar feedback',
    placeholder: '¿Encontraste un bug o tienes una idea para mejorar el juego?',
    privacy: 'Envío anónimo para mejorar el juego. No incluyas datos personales (nombre, correo o teléfono). Se adjuntan datos técnicos genéricos (navegador, sistema y tamaño de pantalla).',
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
    privacy: 'Anonymous feedback to improve the game. Please do not include personal data (name, email, phone). Generic technical info (browser, OS, screen size) is attached.',
    send: 'Send',
    sending: 'Sending…',
    cancel: 'Close',
    ok: 'Thanks! Your feedback was sent.',
    tooShort: 'Please write at least 3 characters.',
    wait: 'Please wait a few seconds before sending again.',
    err: 'Could not send. Please try again.',
  },
  pt: {
    btn: 'Opinião',
    title: 'Enviar opinião',
    placeholder: 'Encontrou um bug ou tem uma ideia para melhorar o jogo?',
    privacy: 'Envio anônimo para melhorar o jogo. Não inclua dados pessoais (nome, e-mail ou telefone). São anexados dados técnicos genéricos (navegador, sistema e tamanho da tela).',
    send: 'Enviar',
    sending: 'Enviando…',
    cancel: 'Fechar',
    ok: 'Obrigado! Seu comentário foi enviado.',
    tooShort: 'Escreva pelo menos 3 caracteres.',
    wait: 'Aguarde alguns segundos antes de enviar outro.',
    err: 'Não foi possível enviar. Tente novamente.',
  },
  ja: {
    btn: 'ご意見',
    title: 'フィードバック',
    placeholder: 'バグ報告や改善アイデアがあれば教えてください',
    privacy: 'ゲーム改善のための匿名送信です。個人情報（氏名・メール・電話など）は入力しないでください。ブラウザ・OS・画面サイズのみ自動添付されます。',
    send: '送信',
    sending: '送信中…',
    cancel: '閉じる',
    ok: 'ありがとうございます！送信しました。',
    tooShort: '3文字以上入力してください。',
    wait: '少し待ってからもう一度送信してください。',
    err: '送信できませんでした。もう一度お試しください。',
  },
  zh: {
    btn: '反馈',
    title: '发送反馈',
    placeholder: '发现了问题或有改进建议？欢迎告诉我们',
    privacy: '匿名提交，仅用于改进游戏。请勿包含个人信息（姓名、邮箱或电话）。系统会自动附带浏览器、系统和屏幕尺寸信息。',
    send: '发送',
    sending: '发送中…',
    cancel: '关闭',
    ok: '感谢！你的反馈已发送。',
    tooShort: '请至少输入3个字符。',
    wait: '请稍等几秒再发送。',
    err: '发送失败，请重试。',
  },
  ko: {
    btn: '의견',
    title: '의견 보내기',
    placeholder: '버그를 발견했거나 게임을 개선할 아이디어가 있나요?',
    privacy: '게임 개선을 위한 익명 전송입니다. 개인정보(이름, 이메일, 전화번호)는 입력하지 마세요. 일반적인 기술 정보(브라우저, 운영체제, 화면 크기)가 함께 전송됩니다.',
    send: '보내기',
    sending: '보내는 중…',
    cancel: '닫기',
    ok: '감사합니다! 의견이 전송되었어요.',
    tooShort: '3자 이상 입력해 주세요.',
    wait: '잠시 후 다시 보내 주세요.',
    err: '전송하지 못했어요. 다시 시도해 주세요.',
  },
  nl: {
    btn: 'Feedback',
    title: 'Feedback sturen',
    placeholder: 'Een bug gevonden of een idee om het spel te verbeteren?',
    privacy: 'Anonieme feedback om het spel te verbeteren. Vul geen persoonsgegevens in (naam, e-mail, telefoon). Algemene technische info (browser, besturingssysteem, schermgrootte) wordt meegestuurd.',
    send: 'Versturen',
    sending: 'Versturen…',
    cancel: 'Sluiten',
    ok: 'Bedankt! Je feedback is verstuurd.',
    tooShort: 'Schrijf minstens 3 tekens.',
    wait: 'Wacht een paar seconden voordat je opnieuw verstuurt.',
    err: 'Versturen mislukt. Probeer het opnieuw.',
  },
  it: {
    btn: 'Opinione',
    title: 'Invia un’opinione',
    placeholder: 'Hai trovato un bug o hai un’idea per migliorare il gioco?',
    privacy: 'Invio anonimo per migliorare il gioco. Non inserire dati personali (nome, e-mail o telefono). Vengono allegati dati tecnici generici (browser, sistema e dimensioni dello schermo).',
    send: 'Invia',
    sending: 'Invio in corso…',
    cancel: 'Chiudi',
    ok: 'Grazie! Il tuo commento è stato inviato.',
    tooShort: 'Scrivi almeno 3 caratteri.',
    wait: 'Attendi qualche secondo prima di inviarne un altro.',
    err: 'Invio non riuscito. Riprova.',
  },
  fr: {
    btn: 'Avis',
    title: 'Envoyer un avis',
    placeholder: 'Vous avez trouvé un bug ou avez une idée pour améliorer le jeu ?',
    privacy: 'Envoi anonyme pour améliorer le jeu. N’indiquez aucune donnée personnelle (nom, e-mail ou téléphone). Des informations techniques génériques (navigateur, système et taille d’écran) sont jointes.',
    send: 'Envoyer',
    sending: 'Envoi…',
    cancel: 'Fermer',
    ok: 'Merci ! Votre avis a été envoyé.',
    tooShort: 'Écrivez au moins 3 caractères.',
    wait: 'Patientez quelques secondes avant d’en envoyer un autre.',
    err: 'Échec de l’envoi. Réessayez.',
  },
  de: {
    btn: 'Feedback',
    title: 'Feedback senden',
    placeholder: 'Hast du einen Fehler gefunden oder eine Idee, um das Spiel zu verbessern?',
    privacy: 'Anonymes Feedback zur Verbesserung des Spiels. Bitte keine persönlichen Daten angeben (Name, E-Mail, Telefon). Allgemeine technische Angaben (Browser, Betriebssystem, Bildschirmgröße) werden mitgesendet.',
    send: 'Senden',
    sending: 'Wird gesendet…',
    cancel: 'Schließen',
    ok: 'Danke! Dein Feedback wurde gesendet.',
    tooShort: 'Bitte schreibe mindestens 3 Zeichen.',
    wait: 'Bitte warte ein paar Sekunden, bevor du erneut sendest.',
    err: 'Senden fehlgeschlagen. Bitte versuche es erneut.',
  },
};

const getLang = () => {
  const l = (document.documentElement.lang || 'es').slice(0, 2).toLowerCase();
  return COPY[l] ? l : 'es';
};

function detectOS() {
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'iOS';
  if (/Android/i.test(ua)) return 'Android';
  if (/CrOS/i.test(ua)) return 'ChromeOS';
  if (/Windows/i.test(ua)) return 'Windows';
  if (/Mac OS X|Macintosh/i.test(ua)) return 'macOS';
  if (/Linux/i.test(ua)) return 'Linux';
  return 'Other';
}

function detectBrowser() {
  const ua = navigator.userAgent || '';
  if (navigator.brave) return 'Brave';
  if (/Edg\//i.test(ua)) return 'Edge';
  if (/OPR\/|Opera/i.test(ua)) return 'Opera';
  if (/SamsungBrowser/i.test(ua)) return 'Samsung';
  if (/Firefox\/|FxiOS/i.test(ua)) return 'Firefox';
  if (/Chrome\/|CriOS/i.test(ua)) return 'Chrome';
  if (/Safari\//i.test(ua)) return 'Safari';
  return 'Other';
}

function mediaMatches(query) {
  return typeof matchMedia === 'function' && matchMedia(query).matches;
}

function deviceInfo() {
  return {
    device: mediaMatches('(pointer: coarse)') ? 'mobile' : 'desktop',
    os: detectOS(),
    browser: detectBrowser(),
    viewport: roundedViewport(),
    lang: getLang(),
    pwa: mediaMatches('(display-mode: standalone)') || navigator.standalone === true,
  };
}

function roundedDpr() {
  return Math.round((window.devicePixelRatio || 1) * 10) / 10;
}

function readContext(getContext) {
  if (typeof getContext !== 'function') return {};
  try { return getContext() || {}; } catch (_) { return {}; }
}

function roundedViewport() {
  const w = Math.max(10, Math.round(window.innerWidth / 10) * 10);
  const h = Math.max(10, Math.round(window.innerHeight / 10) * 10);
  return `${w}x${h}`;
}

export function mountFeedback({ game, version = '0.2.3', pos = 'bottom-left', home = true, getContext, onOpen, onVersionSecret } = {}) {
  if (document.getElementById('gg-fb-pill')) return;

  const style = document.createElement('style');
  style.textContent = `
    #gg-fb-pill{position:fixed;z-index:9990;display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border:1px solid rgba(255,255,255,.28);border-radius:999px;background:rgba(20,22,28,.76);color:#f4f4f6;font:600 12px/1.1 system-ui,-apple-system,sans-serif;letter-spacing:.01em;cursor:pointer;opacity:.82;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);touch-action:manipulation;box-shadow:0 2px 8px rgba(0,0,0,.28);min-height:28px}
    #gg-fb-pill:hover,#gg-fb-pill:focus-visible{opacity:1;outline:2px solid #f7c948;outline-offset:2px}
    #gg-fb-pill.bl{left:calc(env(safe-area-inset-left,0px) + 8px);bottom:calc(env(safe-area-inset-bottom,0px) + 8px)}
    #gg-fb-pill.br{right:calc(env(safe-area-inset-right,0px) + 8px);bottom:calc(env(safe-area-inset-bottom,0px) + 8px)}
    #gg-fb-pill.tl{left:calc(env(safe-area-inset-left,0px) + 8px);top:calc(env(safe-area-inset-top,0px) + 8px)}
    #gg-fb-backdrop{position:fixed;inset:0;height:100dvh;box-sizing:border-box;z-index:9999;display:none;align-items:flex-start;justify-content:center;padding:calc(env(safe-area-inset-top,0px) + 16px) 16px 16px;overflow-y:auto;background:rgba(10,12,18,.68);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}
    @media (min-height:700px) and (pointer:fine){#gg-fb-backdrop{align-items:center}}
    #gg-fb-backdrop.open{display:flex}
    #gg-fb-box{width:min(100%,400px);background:#1b1f2a;color:#f3f5f8;border:1px solid rgba(255,255,255,.16);border-radius:14px;padding:14px 16px;font:400 14px/1.45 system-ui,-apple-system,sans-serif;box-shadow:0 16px 40px rgba(0,0,0,.45);text-align:left;text-shadow:none}
    #gg-fb-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
    #gg-fb-title{margin:0;font-size:16px;font-weight:700;color:#fff;text-shadow:none;line-height:1.2}
    #gg-fb-ver{font-size:12px;font-weight:600;color:#b8c0d4;background:rgba(255,255,255,.08);padding:2px 8px;border-radius:999px}
    #gg-fb-text{width:100%;box-sizing:border-box;min-height:76px;max-height:160px;resize:vertical;padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:#11141c;color:#fff;font:inherit}
    #gg-fb-text:focus{outline:2px solid #f7c948;border-color:transparent}
    #gg-fb-meta{display:flex;justify-content:space-between;align-items:center;margin:4px 0 6px;font-size:12px;color:#a8b2c8}
    #gg-fb-home{color:#a8b2c8;text-decoration:none}#gg-fb-home:hover,#gg-fb-home:focus-visible{color:#f7c948;text-decoration:underline}
    #gg-fb-priv{margin:0 0 8px;font-size:12px;line-height:1.35;color:#aeb7cc}
    #gg-fb-status{min-height:16px;margin:0 0 8px;font-size:13px;font-weight:600}
    #gg-fb-status.ok{color:#6ee7b7}
    #gg-fb-status.err{color:#fca5a5}
    #gg-fb-actions{display:flex;justify-content:flex-end;gap:8px}
    #gg-fb-actions button{min-height:38px;padding:6px 14px;border-radius:9px;border:1px solid rgba(255,255,255,.18);font:600 14px/1 system-ui,-apple-system,sans-serif;cursor:pointer;box-shadow:none;text-shadow:none}
    #gg-fb-cancel{background:transparent;color:#d6dce8}
    #gg-fb-send{background:#f7c948;color:#141720;border-color:transparent}
    #gg-fb-send:disabled{opacity:.55;cursor:not-allowed}
    #gg-fb-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none}
  `;
  document.head.appendChild(style);

  const posClass = pos === 'bottom-right' ? 'br' : pos === 'top-left' ? 'tl' : 'bl';
  const pill = document.createElement('button');
  pill.id = 'gg-fb-pill';
  pill.type = 'button';
  pill.className = posClass;
  pill.innerHTML = `<span aria-hidden="true">💬</span><span class="gg-fb-word"></span><span>v${version}</span>`;

  const backdrop = document.createElement('div');
  backdrop.id = 'gg-fb-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-labelledby', 'gg-fb-title');
  backdrop.innerHTML = `
    <div id="gg-fb-box">
      <div id="gg-fb-head">
        <h2 id="gg-fb-title"></h2>
        <span id="gg-fb-ver">v${version}</span>
      </div>
      <textarea id="gg-fb-text" maxlength="500" rows="4"></textarea>
      <input id="gg-fb-hp" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">
      <div id="gg-fb-meta">${home ? '<a id="gg-fb-home" href="https://ggerena.cl" target="_blank" rel="noopener noreferrer">ggerena.cl</a>' : '<span></span>'}<span id="gg-fb-count">0/500</span></div>
      <p id="gg-fb-priv"></p>
      <p id="gg-fb-status" role="status" aria-live="polite"></p>
      <div id="gg-fb-actions">
        <button id="gg-fb-cancel" type="button"></button>
        <button id="gg-fb-send" type="button"></button>
      </div>
    </div>
  `;

  document.body.appendChild(pill);
  document.body.appendChild(backdrop);

  const titleEl = backdrop.querySelector('#gg-fb-title');
  const verEl = backdrop.querySelector('#gg-fb-ver');
  const textEl = backdrop.querySelector('#gg-fb-text');
  const hpEl = backdrop.querySelector('#gg-fb-hp');
  const countEl = backdrop.querySelector('#gg-fb-count');
  const privEl = backdrop.querySelector('#gg-fb-priv');
  const statusEl = backdrop.querySelector('#gg-fb-status');
  const cancelBtn = backdrop.querySelector('#gg-fb-cancel');
  const sendBtn = backdrop.querySelector('#gg-fb-send');

  let lastSentAt = 0;
  let sending = false;
  let opener = null;
  let inerted = [];

  function lockPage() {
    inerted = [...document.body.children].filter((el) => el !== backdrop && !el.inert);
    inerted.forEach((el) => { el.inert = true; });
  }

  function unlockPage() {
    inerted.forEach((el) => { el.inert = false; });
    inerted = [];
  }
  let verTaps = 0;
  let verTapAt = 0;

  function syncCopy() {
    const t = COPY[getLang()];
    pill.setAttribute('aria-label', `${t.btn} (v${version})`);
    pill.title = `${t.btn} · v${version}`;
    pill.querySelector('.gg-fb-word').textContent = `${t.btn} ·`;
    titleEl.textContent = t.title;
    textEl.placeholder = t.placeholder;
    privEl.textContent = t.privacy;
    cancelBtn.textContent = t.cancel;
    sendBtn.textContent = sending ? t.sending : t.send;
  }

  function openModal(via = 'pill') {
    opener = document.activeElement;
    verTaps = 0;
    try { onOpen?.(via); } catch (_) {}
    syncCopy();
    statusEl.textContent = '';
    statusEl.className = '';
    backdrop.classList.add('open');
    lockPage();
    textEl.focus();
  }

  function closeModal() {
    verTaps = 0;
    backdrop.classList.remove('open');
    unlockPage();
    (opener?.isConnected ? opener : pill).focus();
  }

  const stop = (e) => e.stopPropagation();
  ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend'].forEach((ev) => {
    pill.addEventListener(ev, stop);
    backdrop.addEventListener(ev, stop);
  });
  const guardKeys = (e) => {
    if (!backdrop.classList.contains('open')) return;
    e.stopImmediatePropagation();
    if (e.key === 'Escape') closeModal();
  };
  window.addEventListener('keydown', guardKeys, true);

  pill.addEventListener('click', (e) => {
    e.stopPropagation();
    openModal();
  });

  backdrop.addEventListener('click', (e) => {
    e.stopPropagation();
    if (e.target === backdrop) closeModal();
  });

  cancelBtn.addEventListener('click', closeModal);

  if (onVersionSecret && verEl) {
    verEl.addEventListener('click', (e) => {
      e.stopPropagation();
      verTaps = e.timeStamp - verTapAt < 2000 ? verTaps + 1 : 1;
      verTapAt = e.timeStamp;
      if (verTaps < 7) return;
      verTaps = 0;
      unlockPage();
      let done = false;
      try { done = onVersionSecret() !== false; } catch (_) {}
      if (done) backdrop.classList.remove('open');
      else lockPage();
    });
  }

  textEl.addEventListener('input', () => {
    countEl.textContent = `${textEl.value.length}/500`;
  });

  sendBtn.addEventListener('click', async () => {
    const t = COPY[getLang()];
    const message = textEl.value.trim();
    if (message.length < 3) {
      statusEl.textContent = t.tooShort;
      statusEl.className = 'err';
      return;
    }
    if (Date.now() - lastSentAt < 15000) {
      statusEl.textContent = t.wait;
      statusEl.className = 'err';
      return;
    }

    sending = true;
    sendBtn.disabled = true;
    sendBtn.textContent = t.sending;
    statusEl.textContent = '';
    statusEl.className = '';

    try {
      const res = await fetch(FEEDBACK_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({
          game,
          message,
          hp: hpEl.value,
          ...deviceInfo(),
          app_version: version,
          context: { dpr: roundedDpr(), ...readContext(getContext) },
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      lastSentAt = Date.now();
      textEl.value = '';
      countEl.textContent = '0/500';
      statusEl.textContent = t.ok;
      statusEl.className = 'ok';
      setTimeout(() => {
        if (backdrop.classList.contains('open')) closeModal();
      }, 1300);
    } catch {
      statusEl.textContent = t.err;
      statusEl.className = 'err';
    } finally {
      sending = false;
      sendBtn.disabled = false;
      sendBtn.textContent = COPY[getLang()].send;
    }
  });

  syncCopy();
  return { open: openModal, sync: syncCopy };
}
