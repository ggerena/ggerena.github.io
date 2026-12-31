// Install button, service worker registration and the new-version banner.
const isOwnHost = ({ hostname }) => hostname === 'localhost' || hostname === 'ggerena.cl' || hostname.endsWith('.ggerena.cl');

function makeButton(className, text, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = text;
  button.addEventListener('click', (e) => {
    e.stopPropagation();
    onClick();
  });
  return button;
}

function showUpdateBanner(T, onReload) {
  if (document.getElementById('pwa-upd')) return;
  const bar = document.createElement('div');
  bar.id = 'pwa-upd';
  bar.className = 'pwa-upd';
  bar.setAttribute('role', 'status');
  const label = document.createElement('span');
  label.textContent = T.updateReady;
  const close = makeButton('pwa-upd-x', '✕', () => bar.remove());
  close.setAttribute('aria-label', T.updateClose);
  bar.append(label, makeButton('pwa-upd-act', T.updateNow, onReload), close);
  document.body.appendChild(bar);
}

function registerWorker(text) {
  const sw = navigator.serviceWorker;
  const had = Boolean(sw.controller);
  let waiting = null;
  let reloading = false;
  const reload = () => {
    if (reloading) return;
    reloading = true;
    waiting?.postMessage?.({ type: 'SKIP_WAITING' });
    location.reload();
  };
  const notify = (worker) => {
    if (worker) waiting = worker;
    showUpdateBanner(text(), reload);
  };
  sw.addEventListener?.('controllerchange', () => {
    if (had && !reloading) notify(null);
  });
  sw.register('./sw.js').then((reg) => {
    if (reg?.waiting && had) notify(reg.waiting);
    reg?.addEventListener?.('updatefound', () => {
      const worker = reg.installing;
      worker?.addEventListener?.('statechange', () => {
        if (worker.state === 'installed' && sw.controller) notify(worker);
      });
    });
  }).catch(() => {});
}

function bindInstall({ button, showToast, track, text }) {
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (!standalone) button.hidden = false;
  });
  if (isIOS && !standalone) button.hidden = false;
  button.addEventListener('click', async () => {
    track('install_click', { meta: { ios: !deferredPrompt } });
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      button.hidden = true;
    } else if (isIOS) {
      showToast(text().installIos);
    }
  });
}

export function mountPwa(options) {
  if (window.self !== window.top || !isOwnHost(location)) return;
  bindInstall(options);
  try {
    if ('serviceWorker' in navigator) registerWorker(options.text);
  } catch (_) {}
}
