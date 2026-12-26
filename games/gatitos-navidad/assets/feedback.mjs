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
    shot: 'Adjuntar pantallazo',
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
    shot: 'Attach screenshot',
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
    shot: 'Anexar captura',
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
    shot: 'スクリーンショットを添付',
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
    shot: '附加截图',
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
    shot: '스크린샷 첨부',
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
    shot: 'Screenshot bijvoegen',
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
    shot: 'Allega screenshot',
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
    shot: 'Joindre une capture d’écran',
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
    shot: 'Screenshot anhängen',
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

const BROWSERS = [
  [/Edg\//i, 'Edge'],
  [/OPR\/|Opera/i, 'Opera'],
  [/SamsungBrowser/i, 'Samsung'],
  [/Firefox\/|FxiOS/i, 'Firefox'],
  [/Chrome\/|CriOS/i, 'Chrome'],
  [/Safari\//i, 'Safari'],
];

function detectBrowser() {
  if (navigator.brave) return 'Brave';
  const ua = navigator.userAgent || '';
  const match = BROWSERS.find(([pattern]) => pattern.test(ua));
  return match ? match[1] : 'Other';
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

const POS_CLASS = { 'bottom-right': 'br', 'top-left': 'tl' };
const DEV_KEY = 'gg_dev';

function initDevMode() {
  try {
    if (new URLSearchParams(location.search).get('dev') === '1') {
      sessionStorage.setItem(DEV_KEY, '1');
    }
    return sessionStorage.getItem(DEV_KEY) === '1';
  } catch (_) {
    return false;
  }
}

function enableDevMode() {
  try { sessionStorage.setItem(DEV_KEY, '1'); } catch (_) {}
}

function findMainCanvas() {
  let best = null;
  let bestArea = 0;
  for (const c of document.querySelectorAll('canvas')) {
    const area = (c.width || 0) * (c.height || 0);
    if (area > bestArea) { best = c; bestArea = area; }
  }
  return best;
}

function encodeCanvas(src) {
  const maxW = 480;
  const scale = src.width > maxW ? maxW / src.width : 1;
  const tmp = document.createElement('canvas');
  tmp.width = Math.max(1, Math.round(src.width * scale));
  tmp.height = Math.max(1, Math.round(src.height * scale));
  const ctx = tmp.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(src, 0, 0, tmp.width, tmp.height);
  for (const q of [0.72, 0.55]) {
    let data = tmp.toDataURL('image/webp', q);
    if (!data.startsWith('data:image/webp')) data = tmp.toDataURL('image/jpeg', q);
    if (data.length <= 92160) return data;
  }
  return '';
}

export const canAttachScreenshot = () => true;

const STOP_EVENTS = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend'];
function stopPointerEvents(...els) {
  const stop = (e) => e.stopPropagation();
  for (const el of els) for (const ev of STOP_EVENTS) el.addEventListener(ev, stop);
}

function draftProblem(message, lastSentAt) {
  if (message.length < 3) return 'tooShort';
  return Date.now() - lastSentAt < 15000 ? 'wait' : '';
}

async function postFeedback(payload) {
  const res = await fetch(FEEDBACK_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

function captureCanvasShot(captureCanvas) {
  if (!canAttachScreenshot()) return '';
  try {
    if (typeof captureCanvas === 'function') {
      const custom = captureCanvas();
      if (typeof custom === 'string' && custom.startsWith('data:image/')) return custom;
      if (custom && custom.width && custom.height) return encodeCanvas(custom);
    }
    const c = findMainCanvas();
    return c ? encodeCanvas(c) : '';
  } catch (_) {
    return '';
  }
}

function buildFeedbackPayload(game, version, message, hp, getContext, devActive, shot) {
  const ctxData = { dpr: roundedDpr(), ...readContext(getContext) };
  if (devActive) {
    ctxData.dev = true;
    ctxData.screen = `${screen.width}x${screen.height}`;
    ctxData.url = location.pathname + location.search;
  }
  const payload = {
    game,
    message,
    hp,
    ...deviceInfo(),
    app_version: version,
    context: ctxData,
  };
  if (shot) payload.screenshot = shot;
  return payload;
}

function bindVerTapUnlock(verEl, onUnlock) {
  let taps = 0;
  let timer = 0;
  verEl.addEventListener('click', () => {
    taps += 1;
    clearTimeout(timer);
    timer = setTimeout(() => { taps = 0; }, 4000);
    if (taps >= 7) {
      taps = 0;
      onUnlock();
    }
  });
}

const FB_CSS = `
    #gg-fb-pill{position:fixed;z-index:9990;display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border:1px solid rgba(255,255,255,.28);border-radius:999px;background:rgba(20,22,28,.76);color:#f4f4f6;font:600 12px/1.1 system-ui,-apple-system,sans-serif;letter-spacing:.01em;cursor:pointer;opacity:.82;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);touch-action:manipulation;box-shadow:0 2px 8px rgba(0,0,0,.28);min-height:28px}
    #gg-fb-pill:hover,#gg-fb-pill:focus-visible{opacity:1;outline:2px solid #f7c948;outline-offset:2px}
    #gg-fb-pill.bl{left:calc(env(safe-area-inset-left,0px) + 8px);bottom:calc(env(safe-area-inset-bottom,0px) + 8px)}
    #gg-fb-pill.br{right:calc(env(safe-area-inset-right,0px) + 8px);bottom:calc(env(safe-area-inset-bottom,0px) + 8px)}
    #gg-fb-pill.tl{left:calc(env(safe-area-inset-left,0px) + 8px);top:calc(env(safe-area-inset-top,0px) + 8px)}
    #gg-fb-backdrop{position:fixed;inset:0;height:100dvh;box-sizing:border-box;z-index:9999;display:none;padding:calc(env(safe-area-inset-top,0px) + 14px) 14px calc(env(safe-area-inset-bottom,0px) + 14px);overflow-y:auto;background:rgba(24,10,14,.64);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}
    #gg-fb-backdrop.open{display:flex}
    #gg-fb-box{box-sizing:border-box;width:min(100%,420px);margin:auto;background:#fff6d8;color:#2b1420;border:3px solid #c52c36;border-radius:16px;padding:16px;font:400 16px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:0 5px 0 #821d32,0 18px 40px rgba(0,0,0,.4);text-align:left;text-shadow:none}
    #gg-fb-box *{box-sizing:border-box}
    #gg-fb-head{display:flex;align-items:center;gap:10px;margin-bottom:10px}
    #gg-fb-cat{flex:0 0 44px;width:44px;height:44px;display:block}
    #gg-fb-title{flex:1;margin:0;font:800 19px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif;color:#2b1420;text-shadow:none}
    #gg-fb-ver{flex:none;font:700 12px/1 system-ui,-apple-system,sans-serif;color:#821d32;background:#ffe9bd;border:1px solid #e3bd85;padding:5px 9px;border-radius:999px;cursor:pointer;white-space:nowrap}
    #gg-fb-text{display:block;width:100%;min-height:120px;margin:0;padding:10px 12px;background:#fffdf4;color:#2b1420;border:2px solid #d7a56a;border-radius:12px;font:400 16px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;resize:vertical;box-shadow:inset 0 1px 3px rgba(43,20,32,.08)}
    #gg-fb-text::placeholder{color:#7b5d63;opacity:1}
    #gg-fb-text:focus{outline:2px solid #1d6650;outline-offset:1px;border-color:#1d6650}
    #gg-fb-meta{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:7px 2px 0;font:500 13px/1.2 system-ui,-apple-system,sans-serif;color:#6a4a52}
    #gg-fb-home{color:#1d6650;font-weight:700;text-decoration:underline;padding:4px 0}
    #gg-fb-home:hover,#gg-fb-home:focus-visible{color:#0f3b31}
    #gg-fb-priv{margin:8px 0 6px;font:400 12.5px/1.4 system-ui,-apple-system,sans-serif;color:#6a4a52}
    #gg-fb-status{min-height:20px;margin:0 0 8px;font:600 14px/1.35 system-ui,-apple-system,sans-serif}
    #gg-fb-status.ok{color:#1d6650}
    #gg-fb-status.err{color:#b3212c}
    #gg-fb-actions{display:flex;gap:10px;margin-top:2px}
    #gg-fb-actions button{flex:1;min-height:48px;padding:10px 12px;border-radius:12px;font:700 16px/1.1 system-ui,-apple-system,"Segoe UI",sans-serif;cursor:pointer;text-shadow:none;touch-action:manipulation}
    #gg-fb-cancel{background:#ffe9bd;color:#2b1420;border:2px solid #c99a5b}
    #gg-fb-actions #gg-fb-send{flex:1.4;background:#1d6650;color:#fff6d8;border:2px solid #0f3b31;box-shadow:0 3px 0 #0f3b31}
    #gg-fb-cancel:active,#gg-fb-send:active{transform:translateY(1px)}
    #gg-fb-cancel:focus-visible,#gg-fb-send:focus-visible{outline:3px solid #ffb12c;outline-offset:2px}
    #gg-fb-send:disabled{opacity:.6;cursor:not-allowed;transform:none}
    #gg-fb-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none}
    #gg-fb-dev{position:fixed;z-index:9991;top:calc(env(safe-area-inset-top,0px) + 8px);right:calc(env(safe-area-inset-right,0px) + 8px);width:34px;height:34px;padding:0;border:1px solid rgba(255,255,255,.3);border-radius:999px;background:rgba(20,22,28,.8);color:#fff;font:600 15px/1 system-ui,sans-serif;cursor:pointer;opacity:.8;box-shadow:0 2px 8px rgba(0,0,0,.3);touch-action:manipulation}
    #gg-fb-dev:hover{opacity:1}
    #gg-fb-shot-wrap{margin:8px 0 6px}
    #gg-fb-shot-img{display:block;max-width:100%;max-height:120px;border-radius:10px;border:2px solid #d7a56a;margin-bottom:6px;background:#2b1420}
    #gg-fb-shot-lbl{display:flex;align-items:center;gap:8px;min-height:40px;font:600 14px/1.2 system-ui,-apple-system,sans-serif;color:#2b1420;cursor:pointer}
    #gg-fb-shot-chk{width:20px;height:20px;margin:0;accent-color:#1d6650}
`;

function createFeedbackDom(pos, version, devActive, home = true) {
  const style = document.createElement('style');
  style.textContent = FB_CSS;
  document.head.appendChild(style);

  const pill = document.createElement('button');
  pill.id = 'gg-fb-pill';
  pill.type = 'button';
  pill.className = POS_CLASS[pos] || 'bl';
  pill.innerHTML = `<span aria-hidden="true">💬</span><span class="gg-fb-word"></span><span>v${version}</span>`;

  const devBtn = document.createElement('button');
  devBtn.id = 'gg-fb-dev';
  devBtn.type = 'button';
  devBtn.title = 'Dev screenshot feedback';
  devBtn.setAttribute('aria-label', 'Dev screenshot feedback');
  devBtn.textContent = '🐛';
  devBtn.hidden = !devActive;

  const backdrop = document.createElement('div');
  backdrop.id = 'gg-fb-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-labelledby', 'gg-fb-title');
  backdrop.innerHTML = `
    <div id="gg-fb-box">
      <div id="gg-fb-head">
        <svg id="gg-fb-cat" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
          <circle cx="32" cy="32" r="29" fill="#ffe9bd" stroke="#c52c36" stroke-width="3"/>
          <path d="M15 39 12 21 26 30Z" fill="#f3b07a" stroke="#2b1420" stroke-width="2" stroke-linejoin="round"/>
          <path d="M49 39 52 21 38 30Z" fill="#f3b07a" stroke="#2b1420" stroke-width="2" stroke-linejoin="round"/>
          <ellipse cx="32" cy="40" rx="17" ry="14" fill="#fffaf0" stroke="#2b1420" stroke-width="2"/>
          <path d="M19 31Q32 14 45 31Q32 24 19 31Z" fill="#c52c36" stroke="#2b1420" stroke-width="2" stroke-linejoin="round"/>
          <circle cx="45" cy="28" r="4" fill="#fff6d8" stroke="#2b1420" stroke-width="2"/>
          <circle cx="25" cy="39" r="2" fill="#2b1420"/><circle cx="39" cy="39" r="2" fill="#2b1420"/>
          <path d="M30 43 34 43 32 46Z" fill="#c52c36"/>
          <path d="M32 46Q28 50 25 47M32 46Q36 50 39 47" fill="none" stroke="#2b1420" stroke-width="1.6" stroke-linecap="round"/>
        </svg>
        <h2 id="gg-fb-title"></h2>
        <span id="gg-fb-ver">v${version}</span>
      </div>
      <textarea id="gg-fb-text" maxlength="500" rows="4"></textarea>
      <div id="gg-fb-meta">${home ? '<a id="gg-fb-home" href="https://ggerena.cl" target="_blank" rel="noopener noreferrer">ggerena.cl</a>' : '<span></span>'}<span id="gg-fb-count">0/500</span></div>
      <div id="gg-fb-shot-wrap" hidden>
        <img id="gg-fb-shot-img" alt="">
        <label id="gg-fb-shot-lbl"><input id="gg-fb-shot-chk" type="checkbox" checked><span id="gg-fb-shot-txt"></span></label>
      </div>
      <input id="gg-fb-hp" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">
      <p id="gg-fb-priv"></p>
      <p id="gg-fb-status" role="status" aria-live="polite"></p>
      <div id="gg-fb-actions">
        <button id="gg-fb-cancel" type="button"></button>
        <button id="gg-fb-send" type="button"></button>
      </div>
    </div>
  `;

  document.body.appendChild(pill);
  document.body.appendChild(devBtn);
  document.body.appendChild(backdrop);
  return { pill, devBtn, backdrop };
}

export function mountFeedback({ game, version = '0.2.3', pos = 'bottom-left', home = true, getContext, onOpen, onClose, onVersionSecret, captureCanvas } = {}) {
  if (document.getElementById('gg-fb-pill')) return;
  let devActive = initDevMode();
  const { pill, devBtn, backdrop } = createFeedbackDom(pos, version, devActive, home);

  const titleEl = backdrop.querySelector('#gg-fb-title');
  const verEl = backdrop.querySelector('#gg-fb-ver');
  const textEl = backdrop.querySelector('#gg-fb-text');
  const shotWrap = backdrop.querySelector('#gg-fb-shot-wrap');
  const shotImg = backdrop.querySelector('#gg-fb-shot-img');
  const shotChk = backdrop.querySelector('#gg-fb-shot-chk');
  const shotTxt = backdrop.querySelector('#gg-fb-shot-txt');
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
  let currentShot = '';
  let closeTimer = 0;

  function lockPage() {
    inerted = [...document.body.children].filter((el) => el !== backdrop && !el.inert);
    inerted.forEach((el) => { el.inert = true; });
  }

  function unlockPage() {
    inerted.forEach((el) => { el.inert = false; });
    inerted = [];
  }

  function syncCopy() {
    const t = COPY[getLang()];
    pill.setAttribute('aria-label', `${t.btn} (v${version})`);
    pill.title = `${t.btn} · v${version}`;
    pill.querySelector('.gg-fb-word').textContent = `${t.btn} ·`;
    titleEl.textContent = t.title;
    textEl.placeholder = t.placeholder;
    textEl.setAttribute('aria-label', t.title);
    privEl.textContent = t.privacy;
    shotTxt.textContent = t.shot;
    cancelBtn.textContent = t.cancel;
    sendBtn.textContent = sending ? t.sending : t.send;
  }

  function openModal(via = 'pill', shot = '') {
    clearTimeout(closeTimer);
    opener = document.activeElement;
    currentShot = canAttachScreenshot() ? (shot || captureCanvasShot(captureCanvas)) : '';
    shotWrap.hidden = !currentShot;
    shotChk.checked = !!devActive;
    if (currentShot) {
      shotImg.src = currentShot;
    }
    sending = false;
    sendBtn.disabled = false;
    try { onOpen?.(via); } catch (_) {}
    syncCopy();
    statusEl.textContent = '';
    statusEl.className = '';
    backdrop.classList.add('open');
    lockPage();
    textEl.focus();
  }

  function closeModal() {
    clearTimeout(closeTimer);
    backdrop.classList.remove('open');
    unlockPage();
    try { onClose?.(); } catch (_) {}
    (opener?.isConnected ? opener : pill).focus();
  }

  stopPointerEvents(pill, devBtn, backdrop);
  const guardKeys = (e) => {
    if (!backdrop.classList.contains('open')) return;
    e.stopImmediatePropagation();
    if (e.key === 'Escape') closeModal();
  };
  window.addEventListener('keydown', guardKeys, true);

  pill.addEventListener('click', (e) => {
    e.stopPropagation();
    openModal('pill');
  });

  devBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openModal('dev', captureCanvasShot(captureCanvas));
  });

  bindVerTapUnlock(verEl, () => {
    devActive = true;
    enableDevMode();
    devBtn.hidden = false;
    try { onVersionSecret?.(); } catch (_) {}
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
    const problem = draftProblem(message, lastSentAt);
    if (problem) {
      statusEl.textContent = t[problem];
      statusEl.className = 'err';
      return;
    }

    sending = true;
    let sent = false;
    sendBtn.disabled = true;
    sendBtn.textContent = t.sending;
    statusEl.textContent = '';
    statusEl.className = '';

    try {
      const payload = buildFeedbackPayload(
        game, version, message, hpEl.value, getContext, devActive,
        currentShot && shotChk.checked ? currentShot : ''
      );
      await postFeedback(payload);
      sent = true;
      lastSentAt = Date.now();
      textEl.value = '';
      countEl.textContent = '0/500';
      statusEl.textContent = t.ok;
      statusEl.className = 'ok';
      clearTimeout(closeTimer);
      closeTimer = setTimeout(() => {
        if (backdrop.classList.contains('open')) closeModal();
      }, 2000);
    } catch {
      statusEl.textContent = t.err;
      statusEl.className = 'err';
    } finally {
      sending = false;
      sendBtn.disabled = sent;
      sendBtn.textContent = COPY[getLang()].send;
    }
  });

  syncCopy();
  return { open: openModal, sync: syncCopy };
}
