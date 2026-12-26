const UPDATE_COPY = {
  ja: ['しんバージョン', 'こうしん', 'とじる'],
  es: ['Nueva versión', 'Actualizar', 'Cerrar'],
  en: ['New version', 'Update', 'Close'],
  pt: ['Nova versão', 'Atualizar', 'Fechar'],
  ko: ['새 버전', '업데이트', '닫기'],
  zh: ['新版本', '更新', '关闭'],
};

const hasManifest = () => Boolean(document.querySelector('link[rel="manifest"]'));

function makeBtn(cls, text, onClick, aria) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = cls;
  btn.textContent = text;
  if (aria) btn.setAttribute('aria-label', aria);
  btn.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
  return btn;
}

function showUpdateBanner(onReload) {
  if (document.getElementById('pwa-update-banner')) return;
  const [msg, act, close] = UPDATE_COPY[(document.documentElement.lang || 'ja').slice(0, 2).toLowerCase()] || UPDATE_COPY.ja;
  const bar = document.createElement('div');
  bar.id = 'pwa-update-banner';
  bar.className = 'pwa-update';
  const label = document.createElement('span');
  label.className = 'pwa-update-label';
  label.setAttribute('role', 'status');
  label.textContent = msg;
  bar.append(label, makeBtn('pwa-update-btn', act, onReload), makeBtn('pwa-update-close', '✕', () => bar.remove(), close));
  document.body.appendChild(bar);
}

function watchInstalling(nw, notify) {
  if (!nw) return;
  nw.addEventListener('statechange', () => {
    if (nw.state === 'installed' && navigator.serviceWorker.controller) notify(nw);
  });
}

export function registerWorker() {
  if (!('serviceWorker' in navigator) || !hasManifest() || !location.protocol.startsWith('http')) return;
  const hadController = Boolean(navigator.serviceWorker.controller);
  let waiting = null;
  let reloading = false;
  const reload = () => {
    if (reloading) return;
    reloading = true;
    waiting?.postMessage({ type: 'SKIP_WAITING' });
    location.reload();
  };
  const notify = (w) => { if (w) waiting = w; showUpdateBanner(reload); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloading) notify(null); });
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    if (reg.waiting && hadController) notify(reg.waiting);
    reg.addEventListener('updatefound', () => watchInstalling(reg.installing, notify));
  }).catch(() => {});
}

export function mountInstall() {
  const button = document.getElementById('btn-install');
  let offer = null;

  function show(event) {
    offer = event;
    button.hidden = !event;
  }

  addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    show(event);
  });
  addEventListener('appinstalled', () => show(null));
  button.addEventListener('click', () => {
    offer?.prompt();
    show(null);
  });
}
