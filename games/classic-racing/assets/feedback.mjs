// © Gery Gerena — https://ggerena.cl
// Lightweight anonymous feedback modal + SemVer badge for ggerena.cl games.
import { APP_VERSION } from './version.mjs';

const FEEDBACK_ENDPOINT = 'https://ggerena-game-telemetry.gery-gerena-ae6.workers.dev/feedback';

const COPY = {
  es: {
    btn: 'Opina', title: 'Enviar feedback', devTitle: 'Saltar a un nivel', placeholder: '¿Encontraste un bug o tienes una idea para mejorar el juego?',
    privacy: 'Envío anónimo para mejorar el juego. No incluyas datos personales (nombre, correo o teléfono). Se adjuntan datos técnicos genéricos (navegador, sistema y tamaño de pantalla).',
    send: 'Enviar', sending: 'Enviando…', cancel: 'Cerrar', ok: '¡Gracias! Tu comentario se envió.',
    tooShort: 'Escribe al menos 3 caracteres.', wait: 'Espera unos segundos antes de enviar otro.', err: 'No se pudo enviar. Intenta de nuevo.', shot: 'Adjuntar pantallazo',
  },
  en: {
    btn: 'Feedback', title: 'Send feedback', devTitle: 'Jump to a level', placeholder: 'Found a bug or have an idea to improve the game?',
    privacy: 'Anonymous feedback to improve the game. Please do not include personal data (name, email, phone). Generic technical info (browser, OS, screen size) is attached.',
    send: 'Send', sending: 'Sending…', cancel: 'Close', ok: 'Thanks! Your feedback was sent.',
    tooShort: 'Please write at least 3 characters.', wait: 'Please wait a few seconds before sending again.', err: 'Could not send. Please try again.', shot: 'Attach screenshot',
  },
  pt: {
    btn: 'Opinião', title: 'Enviar opinião', devTitle: 'Pular para um nível', placeholder: 'Encontrou um bug ou tem uma ideia para melhorar o jogo?',
    privacy: 'Envio anônimo para melhorar o jogo. Não inclua dados pessoais (nome, e-mail ou telefone). São anexados dados técnicos genéricos (navegador, sistema e tamanho da tela).',
    send: 'Enviar', sending: 'Enviando…', cancel: 'Fechar', ok: 'Obrigado! Seu comentário foi enviado.',
    tooShort: 'Escreva pelo menos 3 caracteres.', wait: 'Aguarde alguns segundos antes de enviar outro.', err: 'Não foi possível enviar. Tente novamente.', shot: 'Anexar captura',
  },
  ja: {
    btn: 'メッセージ', title: 'どうだった？', devTitle: 'レベルを えらぶ', placeholder: 'おかしい ところや、ほしい ものを おしえてください',
    privacy: 'なまえや メール、でんわばんごうは かかないでね。ゲームの きろくや、つかっている ブラウザ、OS、がめんの おおきさも おくります。',
    send: 'おくる', sending: 'おくっています…', cancel: 'とじる', ok: 'ありがとう！ おくりました。',
    tooShort: '3もじ いじょう かいてください。', wait: 'すこし まってから、もういちど おくってください。', err: 'おくれませんでした。もういちど おしてください。', shot: 'ゲームの がめんも おくる',
  },
  zh: {
    btn: '反馈', title: '发送反馈', devTitle: '跳转到关卡', placeholder: '发现了问题或有改进建议？欢迎告诉我们',
    privacy: '匿名提交，仅用于改进游戏。请勿包含个人信息（姓名、邮箱或电话）。系统会自动附带浏览器、系统和屏幕尺寸信息。',
    send: '发送', sending: '发送中…', cancel: '关闭', ok: '感谢！你的反馈已发送。',
    tooShort: '请至少输入3个字符。', wait: '请稍等几秒再发送。', err: '发送失败，请重试。', shot: '附加截图',
  },
  ko: {
    btn: '의견', title: '의견 보내기', devTitle: '레벨로 이동', placeholder: '버그를 발견했거나 게임을 개선할 아이디어가 있나요?',
    privacy: '게임 개선을 위한 익명 전송입니다. 개인정보(이름, 이메일, 전화번호)는 입력하지 마세요. 일반적인 기술 정보(브라우저, 운영체제, 화면 크기)가 함께 전송됩니다.',
    send: '보내기', sending: '보내는 중…', cancel: '닫기', ok: '감사합니다! 의견이 전송되었어요.',
    tooShort: '3자 이상 입력해 주세요.', wait: '잠시 후 다시 보내 주세요.', err: '전송하지 못했어요. 다시 시도해 주세요.', shot: '스크린샷 첨부',
  },
  nl: {
    btn: 'Feedback', title: 'Feedback sturen', devTitle: 'Spring naar een level', placeholder: 'Een bug gevonden of een idee om het spel te verbeteren?',
    privacy: 'Anonieme feedback om het spel te verbeteren. Vul geen persoonsgegevens in (naam, e-mail, telefoon). Algemene technische info (browser, besturingssysteem, schermgrootte) wordt meegestuurd.',
    send: 'Versturen', sending: 'Versturen…', cancel: 'Sluiten', ok: 'Bedankt! Je feedback is verstuurd.',
    tooShort: 'Schrijf minstens 3 tekens.', wait: 'Wacht een paar seconden voordat je opnieuw verstuurt.', err: 'Versturen mislukt. Probeer het opnieuw.', shot: 'Screenshot bijvoegen',
  },
  it: {
    btn: 'Opinione', title: 'Invia un’opinione', devTitle: 'Vai a un livello', placeholder: 'Hai trovato un bug o hai un’idea per migliorare il gioco?',
    privacy: 'Invio anonimo per migliorare il gioco. Non inserire dati personali (nome, e-mail o telefono). Vengono allegati dati tecnici generici (browser, sistema e dimensioni dello schermo).',
    send: 'Invia', sending: 'Invio in corso…', cancel: 'Chiudi', ok: 'Grazie! Il tuo commento è stato inviato.',
    tooShort: 'Scrivi almeno 3 caratteri.', wait: 'Attendi qualche secondo prima di inviarne un altro.', err: 'Invio non riuscito. Riprova.', shot: 'Allega screenshot',
  },
  fr: {
    btn: 'Avis', title: 'Envoyer un avis', devTitle: 'Aller à un niveau', placeholder: 'Vous avez trouvé un bug ou avez une idée pour améliorer le jeu ?',
    privacy: 'Envoi anonyme pour améliorer le jeu. N’indiquez aucune donnée personnelle (nom, e-mail ou téléphone). Des informations techniques génériques (navigateur, système et taille d’écran) sont jointes.',
    send: 'Envoyer', sending: 'Envoi…', cancel: 'Fermer', ok: 'Merci ! Votre avis a été envoyé.',
    tooShort: 'Écrivez au moins 3 caractères.', wait: 'Patientez quelques secondes avant d’en envoyer un autre.', err: 'Échec de l’envoi. Réessayez.', shot: 'Joindre une capture d’écran',
  },
  de: {
    btn: 'Feedback', title: 'Feedback senden', devTitle: 'Zu einem Level springen', placeholder: 'Hast du einen Fehler gefunden oder eine Idee, um das Spiel zu verbessern?',
    privacy: 'Anonymes Feedback zur Verbesserung des Spiels. Bitte keine persönlichen Daten angeben (Name, E-Mail, Telefon). Allgemeine technische Angaben (Browser, Betriebssystem, Bildschirmgröße) werden mitgesendet.',
    send: 'Senden', sending: 'Wird gesendet…', cancel: 'Schließen', ok: 'Danke! Dein Feedback wurde gesendet.',
    tooShort: 'Bitte schreibe mindestens 3 Zeichen.', wait: 'Bitte warte ein paar Sekunden, bevor du erneut sendest.', err: 'Senden fehlgeschlagen. Bitte versuche es erneut.', shot: 'Screenshot anhängen',
  },
};

const getLang = () => {
  const l = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
  return COPY[l] ? l : 'en';
};

const OSES = [
  [/iPhone|iPad|iPod/i, 'iOS'],
  [/Android/i, 'Android'],
  [/CrOS/i, 'ChromeOS'],
  [/Windows/i, 'Windows'],
  [/Mac OS X|Macintosh/i, 'macOS'],
  [/Linux/i, 'Linux'],
  [/^/, 'Other'],
];

function detectOS() {
  if (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) return 'iOS';
  const ua = String(navigator.userAgent);
  return OSES.find(([pattern]) => pattern.test(ua))[1];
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
#gg-fb-backdrop{position:fixed;inset:0;height:100dvh;box-sizing:border-box;z-index:9999;display:none;align-items:flex-start;justify-content:center;padding:calc(env(safe-area-inset-top,0px) + 16px) 16px calc(env(safe-area-inset-bottom,0px) + 16px);overflow-y:auto;background:rgba(10,12,18,.68);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}
@media (min-height:700px) and (pointer:fine){#gg-fb-backdrop{align-items:center}} #gg-fb-backdrop.open{display:flex}
#gg-fb-box{box-sizing:border-box;width:min(100%,400px);background:#1b1f2a;color:#f3f5f8;border:1px solid rgba(255,255,255,.16);border-radius:14px;padding:14px 16px;font:400 14px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:0 16px 40px rgba(0,0,0,.45);text-align:left;text-shadow:none} #gg-fb-box *{box-sizing:border-box}
#gg-fb-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px} #gg-fb-title{margin:0;font:700 17px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif;color:#fff;text-shadow:none}
#gg-fb-ver{font:600 12px/1.2 system-ui,-apple-system,sans-serif;color:#b8c0d4;background:rgba(255,255,255,.08);padding:3px 8px;border-radius:999px;cursor:pointer;white-space:nowrap} #gg-fb-text{display:block;width:100%;min-height:96px;max-height:200px;margin:0;padding:10px 12px;background:#11141c;color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:10px;font:400 16px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;resize:vertical}
#gg-fb-text::placeholder{color:rgba(255,255,255,.45);opacity:1} #gg-fb-text:focus{outline:2px solid #f7c948;outline-offset:1px;border-color:transparent}
#gg-fb-meta{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:6px 0;font:500 12.5px/1.2 system-ui,-apple-system,sans-serif;color:#a8b2c8} #gg-fb-home{color:#a8b2c8;text-decoration:none;padding:4px 0} #gg-fb-home:hover,#gg-fb-home:focus-visible{color:#f7c948;text-decoration:underline}
#gg-fb-priv{margin:0 0 8px;font:400 12.5px/1.4 system-ui,-apple-system,sans-serif;color:#aeb7cc} #gg-fb-status{min-height:18px;margin:0 0 8px;font:600 14px/1.35 system-ui,-apple-system,sans-serif}
#gg-fb-status.ok{color:#6ee7b7} #gg-fb-status.err{color:#fca5a5}
#gg-fb-actions{display:flex;justify-content:flex-end;gap:8px} #gg-fb-actions button{min-height:48px;padding:10px 18px;border-radius:10px;border:1px solid rgba(255,255,255,.18);font:600 16px/1.1 system-ui,-apple-system,"Segoe UI",sans-serif;cursor:pointer;box-shadow:none;text-shadow:none;touch-action:manipulation}
#gg-fb-cancel{background:transparent;color:#d6dce8} #gg-fb-send{background:#f7c948;color:#141720;border-color:transparent}
#gg-fb-send:disabled{opacity:.55;cursor:not-allowed} #gg-fb-cancel:focus-visible,#gg-fb-send:focus-visible{outline:2px solid #f7c948;outline-offset:2px}
#gg-fb-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none} #gg-fb-dev{position:fixed;z-index:9991;top:calc(env(safe-area-inset-top,0px) + 8px);right:calc(env(safe-area-inset-right,0px) + 8px);width:34px;height:34px;padding:0;border:1px solid rgba(255,255,255,.3);border-radius:999px;background:rgba(20,22,28,.8);color:#fff;font:600 15px/1 system-ui,sans-serif;cursor:pointer;opacity:.8;box-shadow:0 2px 8px rgba(0,0,0,.3);touch-action:manipulation}
#gg-fb-dev:hover{opacity:1} #gg-fb-shot-wrap{margin:6px 0 8px}
#gg-fb-shot-img{display:block;max-width:100%;max-height:130px;border-radius:8px;border:1px solid rgba(255,255,255,.18);margin-bottom:4px;background:#000} #gg-fb-shot-lbl{display:inline-flex;align-items:center;gap:8px;min-height:40px;font:500 13px/1.2 system-ui,-apple-system,sans-serif;color:#d6dce8;cursor:pointer}
#gg-fb-shot-chk{width:18px;height:18px;margin:0;accent-color:#f7c948}
#gg-fb-backdrop.dev #gg-fb-box{display:none}
#gg-dev-menu{display:none;box-sizing:border-box;width:min(100%,400px);max-height:calc(100dvh - 32px);overflow-y:auto;background:#1b1f2a;color:#f3f5f8;border:1px solid rgba(255,255,255,.16);border-radius:14px;padding:14px 16px;font:400 14px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:0 16px 40px rgba(0,0,0,.45);text-align:left;text-shadow:none}
#gg-fb-backdrop.dev #gg-dev-menu{display:block}
#gg-dev-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px} #gg-dev-title{margin:0;font:700 17px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif;color:#fff;text-shadow:none}
#gg-dev-close{min-height:36px;padding:6px 12px;border-radius:9px;border:1px solid rgba(255,255,255,.18);background:transparent;color:#d6dce8;font:600 13px/1.1 system-ui,-apple-system,"Segoe UI",sans-serif;cursor:pointer;text-shadow:none;touch-action:manipulation}
#gg-dev-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.gg-dev-item{min-height:44px;padding:8px 10px;border-radius:9px;border:1px solid rgba(255,255,255,.18);background:#11141c;color:#f3f5f8;font:600 13px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif;cursor:pointer;text-align:left;text-shadow:none;touch-action:manipulation}
.gg-dev-item:focus-visible,#gg-dev-close:focus-visible{outline:2px solid #f7c948;outline-offset:2px}
`;

function createFeedbackDom(version, devActive, home = true) {
  const style = document.createElement('style');
  style.textContent = FB_CSS;
  document.head.appendChild(style);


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
    <div id="gg-dev-menu">
      <div id="gg-dev-head">
        <h2 id="gg-dev-title"></h2>
        <button id="gg-dev-close" type="button"></button>
      </div>
      <div id="gg-dev-list"></div>
    </div>
  `;

  document.body.appendChild(devBtn);
  document.body.appendChild(backdrop);
  return { devBtn, backdrop };
}
function lockPage(ctx) {
  ctx.inerted = [...document.body.children].filter((el) => el !== ctx.backdrop && !el.inert);
  ctx.inerted.forEach((el) => { el.inert = true; });
}

function unlockPage(ctx) {
  ctx.inerted.forEach((el) => { el.inert = false; });
  ctx.inerted = [];
}

function syncCopy(ctx) {
  const t = COPY[getLang()];
  const { titleEl, textEl, privEl, shotTxt, cancelBtn, sendBtn, devTitleEl, devCloseBtn } = ctx;
  titleEl.textContent = t.title;
  textEl.placeholder = t.placeholder;
  textEl.setAttribute('aria-label', t.title);
  privEl.textContent = t.privacy;
  shotTxt.textContent = t.shot;
  cancelBtn.textContent = t.cancel;
  sendBtn.textContent = ctx.sending ? t.sending : t.send;
  devTitleEl.textContent = t.devTitle;
  devCloseBtn.textContent = t.cancel;
  devCloseBtn.setAttribute('aria-label', t.cancel);
}

function renderDevList(ctx) {
  const list = ctx.devListEl;
  list.innerHTML = '';
  ctx.devEras().forEach((item) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gg-dev-item';
    btn.setAttribute('data-era', item.id);
    btn.textContent = item.label;
    btn.addEventListener('click', () => {
      closeModal(ctx);
      ctx.onJump?.(item.id);
    });
    list.appendChild(btn);
  });
}

function openDevMenu(ctx) {
  renderDevList(ctx);
  ctx.backdrop.classList.add('dev');
  ctx.devCloseBtn.focus();
}

function openModal(ctx, via = 'button', shot = '') {
  if (ctx.backdrop.classList.contains('open')) return;
  ctx.pressed = false;
  clearTimeout(ctx.closeTimer);
  const { shotWrap, shotChk, shotImg, sendBtn, statusEl, textEl, backdrop } = ctx;
  ctx.opener = document.activeElement;
  ctx.currentShot = canAttachScreenshot() ? (shot || captureCanvasShot(ctx.captureCanvas)) : '';
  shotWrap.hidden = !ctx.currentShot;
  shotChk.checked = !!ctx.devActive;
  if (ctx.currentShot) shotImg.src = ctx.currentShot;
  ctx.sending = false;
  sendBtn.disabled = false;
  try { ctx.onOpen?.(via); } catch (_) {}
  syncCopy(ctx);
  statusEl.textContent = '';
  statusEl.className = '';
  backdrop.classList.remove('dev');
  backdrop.classList.add('open');
  lockPage(ctx);
  textEl.focus();
}

function closeModal(ctx) {
  clearTimeout(ctx.closeTimer);
  ctx.backdrop.classList.remove('open', 'dev');
  unlockPage(ctx);
  try { ctx.onClose?.(); } catch (_) {}
  if (ctx.opener?.isConnected) ctx.opener.focus();
}

function handleKeydown(ctx, e) {
  if (!ctx.backdrop.classList.contains('open')) return;
  e.stopImmediatePropagation();
  if (e.key === 'Escape') closeModal(ctx);
}


function handleDevClick(ctx, e) {
  e.stopPropagation();
  openModal(ctx, 'dev', captureCanvasShot(ctx.captureCanvas));
}

function handleBackdropClick(ctx, e) {
  e.stopPropagation();
  const shouldClose = e.target === ctx.backdrop && ctx.pressed;
  ctx.pressed = false;
  if (shouldClose) closeModal(ctx);
}

function handleInput(ctx) {
  ctx.countEl.textContent = `${ctx.textEl.value.length}/500`;
}

async function handleSend(ctx) {
  const t = COPY[getLang()];
  const { textEl, hpEl, sendBtn, statusEl, countEl, shotChk } = ctx;
  const message = textEl.value.trim();
  const problem = draftProblem(message, ctx.lastSentAt);
  if (problem) {
    statusEl.textContent = t[problem];
    statusEl.className = 'err';
    return;
  }
  ctx.sending = true;
  let sent = false;
  sendBtn.disabled = true;
  sendBtn.textContent = t.sending;
  statusEl.textContent = '';
  statusEl.className = '';
  try {
    const payload = buildFeedbackPayload(
      ctx.game, ctx.version, message, hpEl.value, ctx.getContext, ctx.devActive,
      ctx.currentShot && shotChk.checked ? ctx.currentShot : ''
    );
    await postFeedback(payload);
    sent = true;
    ctx.lastSentAt = Date.now();
    textEl.value = '';
    countEl.textContent = '0/500';
    statusEl.textContent = t.ok;
    statusEl.className = 'ok';
    clearTimeout(ctx.closeTimer);
    ctx.closeTimer = setTimeout(() => closeModal(ctx), 2000);
  } catch {
    statusEl.textContent = t.err;
    statusEl.className = 'err';
  } finally {
    ctx.sending = false;
    sendBtn.disabled = sent;
    sendBtn.textContent = COPY[getLang()].send;
  }
}

function bindFeedbackEvents(ctx) {
  stopPointerEvents(ctx.devBtn, ctx.backdrop);
  window.addEventListener('keydown', (e) => handleKeydown(ctx, e), true);
  ctx.devBtn.addEventListener('click', (e) => handleDevClick(ctx, e));
  bindVerTapUnlock(ctx.verEl, () => {
    ctx.devActive = true;
    enableDevMode();
    ctx.devBtn.hidden = false;
    try { ctx.onVersionSecret?.(); } catch (_) {}
    openDevMenu(ctx);
  });
  ctx.backdrop.addEventListener('pointerdown', (e) => { ctx.pressed = e.target === ctx.backdrop; });
  ctx.backdrop.addEventListener('click', (e) => handleBackdropClick(ctx, e));
  ctx.cancelBtn.addEventListener('click', () => closeModal(ctx));
  ctx.devCloseBtn.addEventListener('click', () => closeModal(ctx));
  ctx.textEl.addEventListener('input', () => handleInput(ctx));
  ctx.sendBtn.addEventListener('click', () => handleSend(ctx));
}

export function mountFeedback({
  game, version = APP_VERSION, getContext, onOpen, onClose, onVersionSecret,
  devEras = () => [], onJump, captureCanvas, home = true,
} = {}) {
  if (document.getElementById('gg-fb-backdrop')) return;
  const devActive = initDevMode();
  const dom = createFeedbackDom(version, devActive, home);
  const q = (id) => dom.backdrop.querySelector(`#gg-fb-${id}`);
  const dj = (id) => dom.backdrop.querySelector(`#gg-dev-${id}`);
  const ctx = {
    game, version, getContext, onOpen, onClose, onVersionSecret, devEras, onJump, captureCanvas, devActive, ...dom,
    titleEl: q('title'), verEl: q('ver'), textEl: q('text'), shotWrap: q('shot-wrap'),
    shotImg: q('shot-img'), shotChk: q('shot-chk'), shotTxt: q('shot-txt'),
    hpEl: q('hp'), countEl: q('count'), privEl: q('priv'), statusEl: q('status'),
    cancelBtn: q('cancel'), sendBtn: q('send'),
    devTitleEl: dj('title'), devCloseBtn: dj('close'), devListEl: dj('list'),
    lastSentAt: 0, sending: false, opener: null, inerted: [], currentShot: '', closeTimer: 0, pressed: false,
  };
  bindFeedbackEvents(ctx);
  syncCopy(ctx);
  return { open: (via, shot) => openModal(ctx, via, shot), sync: () => syncCopy(ctx) };
}
