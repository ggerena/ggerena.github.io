import { t } from './i18n.mjs';
import { PENCIL_STUB_LEN, getPercent } from './rules.mjs';
import { drawSacapuntas } from './sacapuntas-render.mjs';

export const qs = (id) => document.getElementById(id);

function formatClock(ticksLeft) {
  const secs = Math.max(0, Math.ceil(ticksLeft / 120));
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
}

export function starsString(count) {
  const n = Math.max(0, Math.min(3, Math.floor(Number(count) || 0)));
  return '★'.repeat(n) + '☆'.repeat(3 - n);
}

export function applyLangTexts(lang) {
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;
  document.title = t(lang, 'title');
  const pairs = [
    ['ui-title', 'title'], ['ui-tagline', 'tagline'], ['btn-play', 'play'], ['btn-levels', 'levels'],
    ['btn-story', 'story'], ['btn-install', 'install'], ['btn-skip-intro', 'skip'], ['btn-levels-back', 'back'], ['levels-heading', 'levels'],
    ['pause-heading', 'pause'], ['btn-resume', 'resume'], ['btn-pause-retry', 'retry'], ['btn-pause-menu', 'menu'],
    ['hud-eraser-label', 'eraserLabel'], ['hud-pencil-label', 'pencilLabel'], ['win-ko', 'koStamp'], ['btn-win-retry', 'retry'],
    ['btn-win-next', 'next'], ['btn-loss-retry', 'retry'], ['btn-loss-menu', 'menu'],
    ['ending-heading', 'endingTitle'], ['ending-sub', 'endingSub'], ['btn-ending-replay', 'replayAll'],
    ['btn-ending-levels', 'levels'],
  ];
  for (const [id, key] of pairs) qs(id).textContent = t(lang, key);
  qs('btn-retry').setAttribute('aria-label', t(lang, 'retry'));
  qs('btn-pause').setAttribute('aria-label', t(lang, 'pause'));
  qs('btn-ff').setAttribute('aria-label', t(lang, 'fastForward'));
  qs('btn-dog').setAttribute('aria-label', t(lang, 'dogButton'));
  qs('btn-dog').title = t(lang, 'dogButton');
  qs('lang-select').value = lang;
}

export function updateHudDom(world, levelId) {
  const pct = getPercent(world.remaining, world.budget);
  const ratio = world.budget > 0 ? world.remaining / world.budget : 0;
  qs('hud-level').textContent = `${levelId}/6`;
  qs('hud-pct').textContent = `${pct}%`;
  const fillPink = Math.min(0.55, ratio * 0.55);
  qs('hud-bar-pink').style.width = `${fillPink * 100}%`;
  qs('hud-bar-blue').style.width = `${Math.max(0, ratio - fillPink) * 100}%`;

  const pen = world.pencil;
  const penRatio = Math.max(0, (pen.length - PENCIL_STUB_LEN) / Math.max(1, pen.startLength - PENCIL_STUB_LEN));
  qs('hud-pencil-fill').style.width = `${penRatio * 100}%`;
  qs('hud-pencil-wrap').classList.toggle('ko', pen.ko);
  qs('hud-pencil-wrap').classList.toggle('busy', pen.state === 'draw');

  const ticksLeft = Math.max(0, world.limitTicks - world.tick);
  const secsLeft = ticksLeft / 120;
  const tText = qs('hud-time-text');
  tText.classList.toggle('warn', secsLeft <= 10 && secsLeft > 5);
  tText.classList.toggle('urgent', secsLeft <= 5);
  tText.textContent = formatClock(ticksLeft);
  updateDogButton(world);
}

function updateDogButton(world) {
  const btn = qs('btn-dog');
  const dog = world.dog;
  btn.hidden = !dog;
  if (!dog) return;
  const usable = dog.state === 'home' && dog.charges > 0 && !world.pencil.ko && world.status === 'playing';
  btn.disabled = !usable;
  btn.classList.toggle('ready', usable && world.pencil.state === 'draw');
  qs('dog-charges').textContent = '●'.repeat(dog.charges) + '○'.repeat(dog.maxCharges - dog.charges);
}

export function drawDogIcon() {
  const cv = qs('dog-icon');
  const ctx = cv?.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, cv.width, cv.height);
  drawSacapuntas(ctx, 17, 26, { phase: 'sit', time: 0, scale: 0.8 });
}

export function syncMuteButtons(c) {
  const label = c.save.muted ? t(c.save.lang, 'soundOff') : t(c.save.lang, 'soundOn');
  const icon = c.save.muted ? '🔇' : '🔊';
  for (const id of ['btn-mute', 'btn-title-mute']) {
    const btn = qs(id);
    if (!btn) continue;
    btn.textContent = icon;
    btn.setAttribute('aria-label', label);
    btn.setAttribute('aria-pressed', c.save.muted ? 'true' : 'false');
  }
}

export function appendWorldHeading(grid, lang, theme) {
  const heading = document.createElement('h3');
  heading.className = 'world-heading';
  heading.dataset.world = theme.key;
  heading.textContent = `${theme.id} · ${t(lang, theme.titleKey)}`;
  grid.appendChild(heading);
}
