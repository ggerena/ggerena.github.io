import { qs } from './hud.mjs';
import { t } from './i18n.mjs';

function isStandalone() {
  return (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) || Boolean(navigator.standalone);
}

function isIOSDevice() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
}

export function setupInstall(c) {
  const btn = qs('btn-install');
  const note = qs('install-note');
  if (!btn) return;
  const standalone = isStandalone();
  const isIOS = isIOSDevice();
  let promptEv = null;
  const sync = () => { btn.hidden = standalone || !(promptEv || isIOS); };
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); promptEv = e; sync(); });
  window.addEventListener('appinstalled', () => { promptEv = null; if (note) note.hidden = true; sync(); });
  btn.addEventListener('click', async () => {
    c.tracker.track('install_click', { ios: !promptEv });
    if (promptEv) {
      promptEv.prompt();
      try { await promptEv.userChoice; } catch {}
      promptEv = null;
      sync();
    } else if (isIOS && note) {
      note.textContent = t(c.save.lang, 'installIOS');
      note.hidden = false;
    }
  });
  sync();
}
