// © Gery Gerena — https://ggerena.cl
import { FB_CSS } from './feedback-style.mjs';

const POS_CLASS = { 'bottom-left': 'bl', 'bottom-right': 'br', 'top-left': 'tl' };

export function createFeedbackDom({ pos, version, dev, home }) {
  const style = document.createElement('style');
  style.textContent = FB_CSS;
  document.head.appendChild(style);

  const dock = document.createElement('div');
  dock.id = 'gg-fb-dock';
  dock.className = POS_CLASS[pos] || 'bl';
  dock.innerHTML = '<span id="gg-fb-version"></span><button id="gg-fb-btn" type="button"><span aria-hidden="true">💬</span></button>';
  const verTag = dock.querySelector('#gg-fb-version');
  verTag.textContent = `v${version}`;
  verTag.classList.toggle('dev', dev);
  const btn = dock.querySelector('#gg-fb-btn');

  const devBtn = document.createElement('button');
  devBtn.id = 'gg-fb-dev';
  devBtn.type = 'button';
  devBtn.title = 'Dev screenshot feedback';
  devBtn.setAttribute('aria-label', 'Dev screenshot feedback');
  devBtn.textContent = '🐛';
  devBtn.hidden = true;

  const backdrop = document.createElement('div');
  backdrop.id = 'gg-fb-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-labelledby', 'gg-fb-title');
  backdrop.innerHTML = `
    <div id="gg-fb-box">
      <div id="gg-fb-head">
        <h2 id="gg-fb-title"></h2>
        <span id="gg-fb-ver"></span>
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
  `;

  backdrop.querySelector('#gg-fb-ver').textContent = `v${version}`;

  document.body.appendChild(dock);
  document.body.appendChild(devBtn);
  document.body.appendChild(backdrop);
  return { dock, verTag, btn, devBtn, backdrop };
}

