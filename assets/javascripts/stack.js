const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const stage = document.querySelector('.stage');
const screen = stage.querySelector('canvas').getContext('2d');
const cards = Array.from(document.querySelectorAll('.cart'));
const slides = document.querySelectorAll('.slide');
const viewer = document.querySelector('.viewer');
const specs = document.querySelector('.specs');
const pages = specs.querySelectorAll('.spec-page');
const specGame = specs.querySelector('.spec-game');
const previewLabel = specs.querySelector('[data-i18n="preview"]');
const layers = document.querySelector('.layers');
const plate = document.querySelector('.plate');
const inks = ['#fd6777', '#50d7c4', '#d6e97b', '#ffa860', '#ffd166', '#c8a6ff'];
const ink = '#192439';
const MODIFIERS = ['ctrlKey', 'shiftKey', 'metaKey', 'altKey'];
const white = '#fff9e7';
let selected = 0;
let open = false;
let gap = 0;
let frame;
let preview = null;

function surface(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

function rect(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function shell(ctx, color, x, y, w, h, r = 2) {
  rect(ctx, color, x + r, y, w - r * 2, h);
  rect(ctx, color, x, y + r, w, h - r * 2);
  if (r > 2) rect(ctx, color, x + 2, y + 2, w - 4, h - 4);
}

function sprite(src, w, h, count, angle, squash) {
  const ctx = surface(96, 96);
  const image = new Image();
  image.onload = () => {
    const cos = Math.cos(angle), sin = Math.sin(angle);
    for (let z = 0; z < count; z++) {
      const y = 48 + (count / 2 - z) * Math.sqrt(1 - squash ** 2);
      ctx.setTransform(cos, sin * squash, -sin, cos * squash, 48, y);
      ctx.drawImage(image, z % 7 * w, Math.floor(z / 7) * h, w, h, -w / 2, -h / 2, w, h);
    }
    printLabels();
    render();
  };
  image.src = src;
  return ctx.canvas;
}

const kitten = sprite('/games/gatitos-navidad/assets/catHatHappy.png', 73, 51, 71, -0.17, 0.26);
const pepper = sprite('/assets/images/rocoto18.png', 49, 49, 53, 0, 0.3);

function christmas(ctx, t) {
  rect(ctx, '#213970', 0, 0, 96, 48);
  shell(ctx, '#ffe0a0', 73, 4, 13, 13, 4);
  shell(ctx, '#213970', 70, 2, 13, 12, 4);
  for (const x of [1, 13, 25, 69, 86]) {
    const height = x % 13 + 10;
    for (let i = 0; i < height; i++) {
      const d = Math.floor(i / 2);
      rect(ctx, i % 6 < 2 ? '#bde6fb' : '#39868c', x - d, 38 - height + i, d * 2 + 1, 1);
    }
  }
  rect(ctx, '#a2c8ec', 0, 37, 96, 11);
  rect(ctx, white, 0, 37, 96, 5);
  for (let i = 0; i < 34; i++) {
    const size = i % 3 ? 1 : 2;
    rect(ctx, white, (i * 37 + t * 5) % 96, (i * 13 + t * (8 + i % 8)) % 37, size, size);
  }
  rect(ctx, '#6380bd', 32, 41, 33, 3);
  ctx.drawImage(kitten, 23, -2, 50, 50);
}

function hills(ctx, t) {
  rect(ctx, '#97e5ff', 0, 0, 96, 48);
  for (const x of [8, 68]) {
    shell(ctx, white, x, 10, 22, 5);
    shell(ctx, white, x + 6, 6, 10, 7);
  }
  for (let x = 0; x < 96; x += 3) {
    const y = 30 + 6 * Math.sin(x * 0.09 - t);
    rect(ctx, '#51b898', x, y, 3, 24);
    rect(ctx, '#b6e967', x, 38 + 3 * Math.sin(x * 0.16), 3, 14);
  }
  const bounce = Math.abs(Math.sin(t * 3.5));
  rect(ctx, '#398369', 36 + bounce * 4, 42, Math.round(24 - bounce * 8), 2);
  const y = Math.round(-2 - bounce * 10);
  ctx.drawImage(pepper, 21, y, 54, 54);
  for (const x of [41, 51]) {
    shell(ctx, white, x, y + 27, 6, 7, 1);
    rect(ctx, ink, x + 2, y + 29, 3, 4);
    rect(ctx, '#ffa093', x - 1, y + 34, 4, 1);
  }
  rect(ctx, '#7d1632', 46, y + 35, 6, 2);
  rect(ctx, '#ff9898', 47, y + 37, 4, 1);
}

function race(ctx, t) {
  const dark = '#24361c';
  rect(ctx, '#b5c497', 0, 0, 96, 48);
  for (let i = 0; i < 48; i++) {
    const lane = 10 + i * 0.28;
    for (const side of [-1, 1]) {
      rect(ctx, dark, 47 + side * lane * 1.5, i, 2, 1);
      if ((i - Math.floor(t * 28) + 200) % 10 < 6) {
        rect(ctx, '#61744e', 48 + side * lane / 2, i, 1, 1);
        rect(ctx, dark, 46 + side * (lane * 1.5 + 5), i, 4, 1);
      }
    }
  }
  function car(x, y, s) {
    rect(ctx, dark, x - 2 * s, y, 4 * s, 6 * s);
    rect(ctx, dark, x - 4 * s, y + s, 8 * s, 2 * s);
    rect(ctx, dark, x - 4 * s, y + 4 * s, 8 * s, 2 * s);
  }
  const y = (t * 20 + 9) % 55 - 7;
  const side = Math.floor((t * 20 + 9) / 55) % 2 ? 1 : -1;
  car(48 + side * (10 + y * 0.28), y, 1);
  car(48 + (y > 18 ? -side * 20 : 0), 32, 2);
  for (let i = 0; i < 5; i++) rect(ctx, i < 3 ? dark : '#879969', 4, 4 + i * 4, 7, 2);
}

function laser(ctx, t) {
  rect(ctx, '#ffebce', 0, 0, 96, 48);
  for (let i = 0; i < 96; i += 10) rect(ctx, '#f6dcb7', i, 0, 5, 48);
  rect(ctx, '#996551', 0, 37, 96, 11);
  rect(ctx, '#d5905d', 0, 37, 96, 3);
  rect(ctx, '#996551', 68, 23, 28, 4);
  const x = Math.round(35 + 16 * Math.sin(t * 2));
  const y = Math.round(36 - Math.abs(Math.sin(t * 5)) * 4);
  const dot = Math.round(65 + 18 * Math.sin(t * 2 + 0.6));
  const h = Math.round(14 + 6 * Math.sin(t * 4));
  shell(ctx, '#ff9284', dot - 4, h - 4, 9, 9);
  shell(ctx, '#f7082c', dot - 2, h - 2, 5, 5, 1);
  rect(ctx, white, dot, h, 1, 1);
  const fur = '#747ca9';
  rect(ctx, ink, x - 19, y - 11, 9, 5);
  rect(ctx, ink, x - 20, y - 15, 5, 8);
  shell(ctx, ink, x - 14, y - 19, 28, 20, 4);
  shell(ctx, fur, x - 12, y - 17, 24, 16, 3);
  for (const d of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      rect(ctx, ink, x + d * 9 - i / 2, y - 24 + i, i + 1, 1);
      if (i > 3) rect(ctx, '#ffabb6', x + d * 9 - 1, y - 24 + i, 3, 1);
    }
    shell(ctx, '#d4f293', x + d * 6 - 3, y - 15, 7, 8, 1);
    rect(ctx, ink, x + d * 6, y - 15, 4, 7);
    rect(ctx, white, x + d * 6 + 1, y - 15, 2, 2);
    rect(ctx, white, x + d * 7 - 2, y - 2, 5, 2);
  }
  shell(ctx, white, x - 4, y - 7, 10, 6);
  rect(ctx, ink, x, y - 8, 3, 2);
}

function shogatsu(ctx, t) {
  rect(ctx, '#fff1cf', 0, 0, 96, 48);
  rect(ctx, '#ffd89c', 0, 26, 96, 22);
  shell(ctx, '#e6482e', 34, 6, 28, 28, 8);
  for (let i = 0; i < 20; i++) {
    const span = 8 + i * 2;
    rect(ctx, i < 7 ? white : '#3d5a8a', 48 - span, 18 + i, span * 2, 1);
  }
  rect(ctx, '#b8323e', 0, 38, 96, 10);
  rect(ctx, '#ffd166', 0, 38, 96, 2);
  const hop = Math.round(Math.abs(Math.sin(t * 3.2)) * 3);
  const y = 24 - hop;
  rect(ctx, '#7a1f2b', 37, 42, 22, 2);
  shell(ctx, ink, 34, y, 28, 17, 5);
  shell(ctx, white, 36, y + 2, 24, 13, 4);
  for (const dx of [35, 43, 51]) shell(ctx, white, dx, y - 1, 9, 6, 2);
  shell(ctx, ink, 50, y + 4, 13, 10, 3);
  shell(ctx, '#38303d', 52, y + 6, 9, 6, 2);
  rect(ctx, white, 54, y + 8, 2, 2);
  rect(ctx, white, 58, y + 8, 2, 2);
  rect(ctx, '#ff9aa2', 56, y + 10, 2, 1);
  for (const lx of [39, 44, 51, 56]) rect(ctx, ink, lx, y + 16, 2, 4);
}

function doctores(ctx, t) {
  rect(ctx, '#f5ecd7', 0, 0, 96, 48);
  rect(ctx, '#cde6d0', 0, 32, 96, 16);
  rect(ctx, '#8ec59a', 0, 32, 96, 2);
  shell(ctx, white, 72, 6, 16, 16, 3);
  rect(ctx, '#e25b5b', 78, 9, 4, 10);
  rect(ctx, '#e25b5b', 75, 12, 10, 4);
  const bob = Math.round(Math.sin(t * 3) * 1.5);
  const y = 16 + bob;
  shell(ctx, ink, 34, y, 26, 22, 5);
  shell(ctx, '#f2b880', 36, y + 2, 22, 18, 4);
  for (const dx of [37, 51]) {
    rect(ctx, ink, dx, y - 4, 6, 5);
    rect(ctx, '#f2b880', dx + 1, y - 3, 4, 4);
    rect(ctx, '#ffabb6', dx + 2, y - 2, 2, 2);
  }
  shell(ctx, white, 36, y + 14, 22, 8, 2);
  rect(ctx, ink, 42, y + 8, 2, 3);
  rect(ctx, ink, 50, y + 8, 2, 3);
  rect(ctx, '#ff9aa2', 46, y + 11, 2, 1);
  rect(ctx, '#5c9ead', 44, y + 15, 6, 2);
  rect(ctx, '#5c9ead', 46, y + 17, 2, 4);
}

const scenes = [christmas, hills, race, laser, shogatsu, doctores];
function printLabels() {
  cards.forEach((card, index) => {
    const ctx = card.querySelector('canvas').getContext('2d');
    ctx.imageSmoothingEnabled = false;
    scenes[index](ctx, index === 2 ? 0.45 : 0);
  });
}

const display = surface(96, 48);
const base = surface(180, 80);
const board = surface(180, 80);
const face = surface(180, 80);
shell(base, ink, 0, 0, 180, 80, 8);
shell(base, '#647490', 2, 2, 176, 76, 7);
shell(base, '#3d4d6d', 4, 4, 172, 70, 7);
for (let x = 12; x < 170; x += 6) rect(base, ink, x, 64, 3, 9);
shell(board, ink, 4, 1, 172, 78, 6);
shell(board, '#126459', 6, 3, 168, 74, 6);
for (let i = 0; i < 16; i++) {
  const x = i * 10 + 12;
  rect(board, '#55b99b', x, 8, 1, 63);
  rect(board, '#55b99b', x, 15 + i % 4 * 4, 6, 1);
  rect(board, '#f9c969', x - 1, 5, 4, 6);
  rect(board, '#f9c969', x - 1, 67, 4, 6);
}
shell(face, ink, 0, 0, 180, 80, 8);
shell(face, '#a3b2cc', 2, 2, 176, 76, 7);
shell(face, '#f8f8ee', 2, 2, 176, 72, 7);
shell(face, '#dbe3ec', 3, 5, 174, 70, 6);
shell(face, '#8596b0', 34, 6, 112, 66, 5);
shell(face, ink, 35, 7, 110, 64, 5);
rect(face, '#536582', 41, 13, 98, 50);
for (const x of [9, 167]) {
  for (const y of [10, 65]) {
    shell(face, '#889bb1', x, y, 5, 5, 1);
    rect(face, ink, x + 1, y + 2, 3, 1);
  }
}
rect(face, ink, 7, 35, 24, 9);
rect(face, ink, 15, 27, 8, 25);
rect(face, '#455777', 8, 35, 22, 6);
rect(face, '#455777', 16, 28, 6, 20);
rect(face, ink, 17, 36, 4, 4);
for (const [x, y, color] of [[150, 40, '#3288ff'], [162, 29, '#ff5369']]) {
  shell(face, ink, x, y, 12, 14, 3);
  shell(face, color, x + 1, y + 1, 10, 10, 3);
  rect(face, white, x + 3, y + 2, 4, 1);
}
for (let x = 150; x < 166; x += 4) rect(face, '#687b95', x, 60, 2, 8);
for (let x = 68; x < 111; x += 5) rect(face, '#7a93ad', x, 65, 3, 2);

function render(time = 0) {
  screen.imageSmoothingEnabled = false;
  screen.clearRect(0, 0, 200, 120);
  shell(screen, '#46618f35', 12, 96, 176, 14, 6);
  const game = preview ?? selected;
  scenes[game](display, time);
  face.drawImage(display.canvas, 42, 14);
  rect(face, inks[game], 43, 65, 6, 2);
  screen.save();
  screen.translate(100, 60);
  const spread = 37 * gap;
  const scale = 0.93 - 0.57 * gap;
  screen.transform(0.99, -0.055 * (1 - gap), 0.1 * (1 - gap), scale, 0, 0);
  const lift = (ctx, y) => screen.drawImage(ctx.canvas, -90, -40 + y / scale);
  for (let i = 7; i >= 0; i--) lift(base, spread + i - 1);
  lift(board, 0);
  const top = (-spread - 6 + 3 * gap) / scale;
  shell(screen, ink, -30, top - 50, 60, 14, 3);
  rect(screen, inks[game], -28, top - 48, 56, 8);
  for (let x = -24; x < 25; x += 4) rect(screen, ink, x, top - 46, 2, 4);
  lift(face, top * scale);
  screen.restore();
}

function nameSpecs() {
  const card = cards[preview ?? selected];
  specGame.textContent = card.querySelector('.serial').firstChild.textContent + ' \u00b7 ' + card.querySelector('.cart-name').textContent;
}

function animate() {
  const game = preview ?? selected;
  nameSpecs();
  previewLabel.hidden = game === selected;
  pages.forEach((page, i) => page.classList.toggle('on', i === game));
  cancelAnimationFrame(frame);
  const started = performance.now();
  const from = gap;
  const to = Number(open);
  function tick(now) {
    const elapsed = Math.max(0, now - started);
    const progress = reduced.matches ? 1 : Math.min(1, elapsed / 340);
    gap = from + (to - from) * (1 - (1 - progress) ** 3);
    render(reduced.matches ? 0 : elapsed / 1000);
    if (!reduced.matches && elapsed < 4500) frame = requestAnimationFrame(tick);
  }
  tick(started);
}

function revealViewer() {
  const box = viewer.getBoundingClientRect();
  if (box.top >= 0 && box.bottom <= window.innerHeight) return;
  viewer.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'nearest' });
}

function select(index, scroll = false) {
  selected = index;
  preview = null;
  cards.forEach((card, i) => {
    if (i === index) card.setAttribute('aria-current', 'true');
    else card.removeAttribute('aria-current');
    slides[i].classList.toggle('on', i === index);
  });
  animate();
  if (scroll) revealViewer();
}

cards.forEach((card, index) => {
  card.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') select(index);
  });
  card.addEventListener('focus', () => select(index));
  card.addEventListener('click', event => {
    if (event.detail !== 1 || MODIFIERS.some(key => event[key])) return;
    event.preventDefault();
    select(index, true);
  });
  card.addEventListener('keydown', event => {
    if (event.key === ' ') {
      event.preventDefault();
      select(index, true);
    }
  });
});
window.addEventListener('gg:lang', nameSpecs);
layers.addEventListener('click', () => {
  open = !open;
  layers.setAttribute('aria-expanded', String(open));
  layers.querySelector('[data-i18n="layers"]').hidden = open;
  layers.querySelector('[data-i18n="close"]').hidden = !open;
  plate.hidden = !open;
  animate();
});
reduced.addEventListener('change', animate);
document.querySelectorAll('[data-until]').forEach(tag => {
  tag.hidden = Date.now() > Date.parse(tag.dataset.until);
});
printLabels();
select(0);
stage.hidden = layers.hidden = viewer.hidden = specs.hidden = false;
