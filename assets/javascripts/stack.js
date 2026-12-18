(function () {
  const TAU = Math.PI * 2;
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  function makeCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return ctx;
  }

  class Stack {
    constructor(canvas, options) {
      this.ctx = canvas.getContext('2d');
      this.ctx.imageSmoothingEnabled = false;
      this.width = canvas.width;
      this.height = canvas.height;
      this.sprite = makeCanvas(this.width, this.height);
      this.outline = makeCanvas(this.width, this.height);
      this.squash = options.squash;
      this.rise = options.rise;
      this.slab = options.slab || Infinity;
      this.turn = options.turn;
      this.gap = 0;
      this.layers = [];
      this.frames = {};
      this.goals = {};
    }

    draw() {
      const { ctx, sprite, outline, width, height, layers } = this;
      if (!layers.length) return;
      const step = Math.round(this.turn / TAU * 72) / 72 * TAU;
      const cos = Math.cos(step), sin = Math.sin(step);
      const gaps = Math.floor((layers.length - 1) / this.slab);
      const tall = layers.length * this.rise + gaps * this.gap;
      const half = layers[0].width / 2;

      sprite.setTransform(1, 0, 0, 1, 0, 0);
      sprite.clearRect(0, 0, width, height);
      layers.forEach((layer, z) => {
        const lift = z * this.rise + Math.floor(z / this.slab) * this.gap;
        const y = Math.round((height + tall) / 2 - lift);
        sprite.setTransform(cos, sin * this.squash, -sin, cos * this.squash, width / 2, y);
        sprite.drawImage(layer, -half, -layer.height / 2);
      });

      outline.globalCompositeOperation = 'copy';
      outline.drawImage(sprite.canvas, 0, 0);
      outline.globalCompositeOperation = 'source-in';
      outline.fillStyle = '#232039';
      outline.fillRect(0, 0, width, height);

      ctx.clearRect(0, 0, width, height);
      [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([x, y]) => ctx.drawImage(outline.canvas, x, y));
      ctx.drawImage(sprite.canvas, 0, 0);
    }

    stop(key) {
      cancelAnimationFrame(this.frames[key]);
      this.frames[key] = 0;
      this.goals[key] = this[key];
    }

    tween(key, goal, duration) {
      this.stop(key);
      this.goals[key] = goal;
      if (still.matches) {
        this[key] = goal;
        this.draw();
        return;
      }
      const from = this[key], start = performance.now();
      const tick = now => {
        const t = Math.min(1, Math.max(0, (now - start) / duration));
        this[key] = from + (goal - from) * (1 - Math.pow(1 - t, 3));
        this.draw();
        this.frames[key] = t < 1 ? requestAnimationFrame(tick) : 0;
      };
      this.frames[key] = requestAnimationFrame(tick);
    }

    turnBy(angle, duration) {
      const from = this.frames.turn ? this.goals.turn : this.turn;
      this.tween('turn', from + angle, duration);
    }

    spin() {
      if (!still.matches && !this.frames.turn) this.turnBy(TAU, 2600);
    }
  }

  function iconCells(id) {
    const path = document.querySelector('#i-' + id + ' path').getAttribute('d');
    return Array.from(path.matchAll(/M(\d+) (\d+)h(\d+)/g), match => match.slice(1).map(Number));
  }

  function buildComputer(icon) {
    const css = getComputedStyle(document.documentElement);
    const plate = [css.getPropertyValue('--border'), css.getPropertyValue('--border-soft')];
    const light = '#e6edf3', front = '#c9d1d9', side = '#8b949e', dark = '#484f58';
    const ink = '#0d1117', blue = '#58a6ff', navy = '#0969da';
    const layers = Array.from({ length: 26 }, () => makeCanvas(34, 34));
    const put = (z, color, x, y, w, h) => {
      layers[z].fillStyle = color;
      layers[z].fillRect(x + 1, y + 1, w, h);
    };
    const box = (from, to, x, y, w, h) => {
      for (let z = from; z <= to; z++) {
        put(z, side, x, y, w, h);
        put(z, front, x + 2, y + h - 3, w - 4, 3);
        if (z === to) put(z, light, x, y, w, h);
      }
    };

    for (let x = 0; x < 32; x += 4) {
      for (let y = 0; y < 32; y += 4) put(0, plate[(x + y) / 4 % 2], x, y, 4, 4);
    }

    box(1, 4, 4, 3, 24, 17);
    put(2, dark, 15, 17, 10, 3);
    put(3, blue, 7, 17, 2, 3);
    for (let z = 5; z < 7; z++) put(z, dark, 10, 6, 12, 10);

    box(8, 22, 7, 2, 18, 12);
    for (let z = 10; z < 21; z += 2) put(z, dark, 10, 2, 12, 2);
    box(7, 25, 4, 10, 24, 10);
    for (let z = 9; z < 24; z++) put(z, ink, 7, 17, 18, 3);
    iconCells(icon).forEach(([x, y, run]) => put(22 - y, blue, 10 + x, 17, run, 3));

    box(1, 2, 5, 23, 19, 7);
    for (let x = 6; x < 23; x += 2) {
      for (let y = 24; y < 27; y += 2) put(2, side, x, y, 1, 1);
    }
    put(2, side, 9, 28, 9, 1);
    put(2, blue, 20, 28, 3, 1);

    for (let z = 1; z < 6; z++) {
      put(z, navy, 26, 23, 5, 5);
      put(z, blue, 27, 25, 3, 3);
    }
    put(5, ink, 27, 24, 3, 3);
    return layers.map(layer => layer.canvas);
  }

  function setupStage() {
    const stage = document.querySelector('.stage');
    const canvas = stage.querySelector('canvas');
    const stack = new Stack(canvas, { squash: 0.5, rise: 1, slab: 7, turn: -0.35 });
    let section = 'prompt', smiling = false, grab = null;

    const paint = () => {
      stack.layers = buildComputer(smiling ? 'smile' : section);
      stack.draw();
    };
    const smile = on => {
      smiling = on;
      paint();
    };
    paint();
    stage.hidden = false;
    stack.spin();
    matchMedia('(prefers-color-scheme: light)').addEventListener('change', paint);

    stage.querySelectorAll('[data-turn]').forEach(button => {
      button.addEventListener('click', () => stack.turnBy(Number(button.dataset.turn) * TAU / 8, 400));
    });
    const layers = stage.querySelector('[data-layers]');
    layers.addEventListener('click', () => {
      const open = layers.getAttribute('aria-pressed') !== 'true';
      layers.setAttribute('aria-pressed', String(open));
      stack.tween('gap', open ? 3 : 0, 400);
    });

    canvas.addEventListener('pointerenter', () => smile(true));
    canvas.addEventListener('pointerleave', () => smile(false));
    canvas.addEventListener('pointerdown', event => {
      stack.stop('turn');
      canvas.setPointerCapture(event.pointerId);
      grab = { x: event.clientX, turn: stack.turn };
    });
    canvas.addEventListener('pointermove', event => {
      if (!grab) return;
      stack.turn = grab.turn - (event.clientX - grab.x) * 0.015;
      stack.draw();
    });
    ['pointerup', 'pointercancel'].forEach(type => {
      canvas.addEventListener(type, () => { grab = null; });
    });

    const links = document.querySelectorAll('.menu a');
    const visible = new Map();
    const watcher = new IntersectionObserver(entries => {
      entries.forEach(entry => visible.set(entry.target, entry.isIntersecting));
      const current = Array.from(visible.keys()).find(target => visible.get(target));
      links.forEach(link => {
        if (current && link.hash === '#' + current.id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
      section = current ? current.dataset.icon : 'prompt';
      if (!smiling) paint();
    }, { rootMargin: '-30% 0px -60%' });
    document.querySelectorAll('section[data-icon]').forEach(target => watcher.observe(target));
  }

  function setupGame(card) {
    const canvas = card.querySelector('canvas');
    if (!canvas) return;
    const { src, w, h, count, cols, squash, turn } = canvas.dataset;
    const width = Number(w), height = Number(h);
    const stack = new Stack(canvas, {
      squash: Number(squash),
      rise: Math.sqrt(1 - squash * squash),
      turn: Number(turn)
    });
    const image = new Image();
    image.onload = () => {
      stack.layers = Array.from({ length: Number(count) }, (_, z) => {
        const layer = makeCanvas(width + 2, height + 2);
        layer.drawImage(image, z % cols * width, Math.floor(z / cols) * height, width, height, 1, 1, width, height);
        return layer.canvas;
      });
      stack.draw();
      card.addEventListener('pointerenter', () => stack.spin());
      card.addEventListener('focusin', () => stack.spin());
      const watcher = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        watcher.disconnect();
        stack.spin();
      }, { threshold: 0.6 });
      watcher.observe(card);
    };
    image.src = src;
  }

  setupStage();
  document.querySelectorAll('.game').forEach(setupGame);
})();
