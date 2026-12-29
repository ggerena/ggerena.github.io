(function () {
  function loadThumbs(entries, observer) {
    entries.filter(entry => entry.isIntersecting).forEach(({ target }) => {
      target.src = target.dataset.src;
      observer.unobserve(target);
    });
  }

  function play(event) {
    if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    const link = event.currentTarget;
    const player = document.createElement('iframe');
    player.className = 'player';
    player.title = `YouTube: ${link.querySelector('.trailer-name').textContent}`;
    player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    player.referrerPolicy = 'strict-origin-when-cross-origin';
    player.src = `https://www.youtube-nocookie.com/embed/${link.dataset.video}?autoplay=1&playsinline=1&rel=0&hl=${document.documentElement.lang}`;
    link.replaceWith(player);
    player.focus();
  }

  const thumbs = new IntersectionObserver(loadThumbs, { rootMargin: '300px' });
  document.querySelectorAll('.trailer').forEach(link => {
    thumbs.observe(link.querySelector('img'));
    link.addEventListener('click', play);
  });
})();
