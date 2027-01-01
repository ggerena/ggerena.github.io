import { RANK_KANJI, t } from './i18n.mjs';

export const SHARE_URL = 'https://ggerena.cl/games/shogatsu-2027/?r=share';
export const GAME_URL = 'https://ggerena.cl/games/shogatsu-2027/';
export const X_URL = 'https://ggerena.cl/games/shogatsu-2027/?r=x&c=share';
const COPIED_MS = 2200;

export function shareText(lang, { rank, score }) {
  const kanji = RANK_KANJI[rank];
  const name = t(lang, rank);
  return t(lang, 'shareText', { title: t(lang, 'title'), rank: kanji === name ? kanji : `${kanji} (${name})`, n: score });
}

export function xShareUrl(lang, result) {
  return `https://x.com/intent/tweet?${new URLSearchParams({ text: shareText(lang, result), url: X_URL })}`;
}

async function tryNativeShare(nav, payload) {
  if (!nav.share) return null;
  if (nav.canShare && !nav.canShare(payload)) return null;
  try {
    await nav.share(payload);
    return 'shared';
  } catch (error) {
    return error.name === 'AbortError' ? 'cancelled' : null;
  }
}

function wrapText(ctx, text, maxW) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (line && ctx.measureText(next).width > maxW) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

export async function shareImage(lang, result, source = typeof document !== 'undefined' ? document.getElementById('game') : null) {
  if (typeof document === 'undefined' || typeof File === 'undefined') return null;
  const c = document.createElement('canvas');
  if (!c || typeof c.getContext !== 'function' || typeof c.toBlob !== 'function') return null;
  c.width = 540;
  c.height = 960;
  const g = c.getContext('2d');
  if (!g) return null;

  g.fillStyle = '#f7efe2';
  g.fillRect(0, 0, 540, 960);
  g.fillStyle = '#c8372d';
  g.fillRect(0, 0, 540, 14);
  g.fillRect(0, 946, 540, 14);
  g.strokeStyle = '#d4a23b';
  g.lineWidth = 4;
  g.strokeRect(18, 24, 504, 912);

  g.textAlign = 'center';
  g.fillStyle = '#c8372d';
  g.font = 'bold 34px system-ui, -apple-system, sans-serif';
  g.fillText(t(lang, 'title'), 270, 92, 460);

  if (result) {
    const kanji = RANK_KANJI[result.rank] || '';
    g.fillStyle = '#2b1d2e';
    g.font = '900 66px system-ui, -apple-system, sans-serif';
    g.fillText(`${kanji}  ${result.score}`, 270, 174, 460);
  }

  const frameX = 42;
  const frameY = result ? 208 : 156;
  const frameW = 456;
  const frameH = 380;
  g.fillStyle = '#fffaf0';
  g.fillRect(frameX - 6, frameY - 6, frameW + 12, frameH + 12);
  g.strokeStyle = '#c8372d';
  g.lineWidth = 4;
  g.strokeRect(frameX - 6, frameY - 6, frameW + 12, frameH + 12);
  if (source && source.width > 0 && source.height > 0) {
    try {
      const scale = Math.min(frameW / source.width, frameH / source.height);
      const dw = Math.round(source.width * scale);
      const dh = Math.round(source.height * scale);
      g.drawImage(source, frameX + Math.round((frameW - dw) / 2), frameY + Math.round((frameH - dh) / 2), dw, dh);
    } catch {}
  }

  const boxY = frameY + frameH + 40;
  g.fillStyle = '#fffaf0';
  g.fillRect(42, boxY, 456, 170);
  g.strokeStyle = '#d4a23b';
  g.lineWidth = 2;
  g.strokeRect(42, boxY, 456, 170);

  const cardText = result ? shareText(lang, result) : t(lang, 'title');
  g.fillStyle = '#2b1d2e';
  g.font = 'bold 23px system-ui, -apple-system, sans-serif';
  const lines = wrapText(g, cardText, 410);
  let ly = boxY + 52 + (3 - lines.length) * 14;
  for (const line of lines) {
    g.fillText(line, 270, ly, 420);
    ly += 34;
  }

  g.fillStyle = '#c8372d';
  g.font = 'bold 22px system-ui, -apple-system, sans-serif';
  g.fillText('ggerena.cl/games/shogatsu-2027/', 270, 892, 460);

  return new Promise((resolve) => {
    try {
      c.toBlob((blob) => {
        if (!blob) return resolve(null);
        try { resolve(new File([blob], 'shogatsu-2027-story.png', { type: 'image/png' })); }
        catch { resolve(null); }
      }, 'image/png');
    } catch {
      resolve(null);
    }
  });
}

function downloadFile(file) {
  if (!file || typeof document === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return;
  try {
    const a = document.createElement('a');
    const href = URL.createObjectURL(file);
    a.href = href;
    a.download = file.name || 'shogatsu-2027-story.png';
    document.body?.appendChild?.(a);
    a.click?.();
    a.remove?.();
    setTimeout(() => URL.revokeObjectURL(href), 1500);
  } catch {}
}

export async function shareResult(nav, lang, result, file = null) {
  const text = result ? `${shareText(lang, result)}\n${SHARE_URL}` : GAME_URL;
  if (file && nav.share && nav.canShare?.({ files: [file] })) {
    const filePayload = nav.canShare({ files: [file], text }) ? { files: [file], text } : { files: [file] };
    const nativeImg = await tryNativeShare(nav, filePayload);
    if (nativeImg) return nativeImg;
  }
  const payload = result
    ? { title: t(lang, 'title'), text, url: SHARE_URL }
    : { title: t(lang, 'title'), url: GAME_URL };
  const native = await tryNativeShare(nav, payload);
  if (native) return native;
  try {
    await nav.clipboard.writeText(text);
    if (file) downloadFile(file);
    return 'copied';
  } catch {
    return 'manual';
  }
}

export function mountShare(getResult, onShare) {
  const button = document.getElementById('btn-share');
  const area = document.getElementById('share-text');
  const menuButton = document.getElementById('btn-share-menu');
  const menuArea = document.getElementById('menu-share-text');
  let timer = 0;

  function reset() {
    clearTimeout(timer);
    button.textContent = t(document.documentElement.lang, 'share');
    menuButton.textContent = t(document.documentElement.lang, 'share');
    area.hidden = true;
    menuArea.hidden = true;
  }

  function notify(method, result) {
    if (typeof onShare === 'function') onShare(method, result);
  }

  function reveal(targetArea, value) {
    targetArea.value = value;
    targetArea.hidden = false;
    targetArea.focus({ preventScroll: true });
    targetArea.select();
  }

  function after(targetButton, targetArea, lang, outcome, result, text) {
    if (outcome === 'cancelled') return;
    notify(outcome, result);
    if (outcome === 'copied') {
      targetButton.textContent = t(lang, 'copied');
      timer = setTimeout(reset, COPIED_MS);
    }
    if (outcome === 'manual') reveal(targetArea, text);
  }

  button.addEventListener('click', async () => {
    const { lang, ...result } = getResult();
    reset();
    const file = await shareImage(lang, result);
    const outcome = await shareResult(navigator, lang, result, file);
    after(button, area, lang, outcome, result, `${shareText(lang, result)}\n${SHARE_URL}`);
  });
  document.getElementById('btn-share-x').addEventListener('click', (event) => {
    const { lang, ...result } = getResult();
    event.currentTarget.href = xShareUrl(lang, result);
    notify('x', result);
  });
  menuButton.addEventListener('click', async () => {
    const lang = document.documentElement.lang;
    reset();
    const file = await shareImage(lang, null);
    const outcome = await shareResult(navigator, lang, undefined, file);
    after(menuButton, menuArea, lang, outcome, { menu: true }, GAME_URL);
  });
  return { reset };
}
