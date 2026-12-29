const MODIFIERS = ['ctrlKey', 'shiftKey', 'metaKey', 'altKey'];

function createPlayer(link) {
  const lang = document.documentElement.lang;
  return Object.assign(document.createElement('iframe'), {
    className: 'player',
    title: `YouTube: ${link.querySelector('.trailer-name').textContent}`,
    allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen',
    referrerPolicy: 'strict-origin-when-cross-origin',
    src: `https://www.youtube-nocookie.com/embed/${link.dataset.video}?autoplay=1&playsinline=1&rel=0&hl=${lang}`,
  });
}

function play(event) {
  if (MODIFIERS.some(key => event[key])) return;
  event.preventDefault();
  const link = event.currentTarget;
  const player = createPlayer(link);
  link.replaceWith(player);
  player.focus();
}

document.querySelectorAll('.trailer').forEach(link => link.addEventListener('click', play));
