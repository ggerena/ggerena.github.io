const hasManifest = () => Boolean(document.querySelector('link[rel="manifest"]'));

export function registerWorker() {
  if (!('serviceWorker' in navigator) || !hasManifest() || !location.protocol.startsWith('http')) return;
  navigator.serviceWorker.register('./sw.js').catch(() => {});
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
