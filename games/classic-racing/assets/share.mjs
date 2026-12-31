import { formatStr } from './i18n.mjs';
import { eraInfo, levelProgress } from './eras.mjs';

export const SHARE_URL = 'https://ggerena.cl/games/classic-racing/?r=share';
const OWN_HOST = /^(localhost|(.+\.)?ggerena\.cl)$/;

export function shortfall(state, T) {
  const { left } = levelProgress(state);
  const { next, flags } = eraInfo(state.era);
  if (flags) return formatStr(T.shortFlags, { n: left });
  return formatStr(next ? T.shortPasses : T.shortGoalPasses, { n: left });
}

export function shareUrl({ hostname = '', origin = '', pathname = '' } = {}) {
  return !origin || origin === 'null' || OWN_HOST.test(hostname) ? SHARE_URL : origin + pathname;
}

export function shareText(state, T, url) {
  return `${formatStr(T.shareText, { year: eraInfo(state.era).year })}\n${url}`;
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

export async function shareImage({ source, year, title = 'Classic Racing', text = '', url = SHARE_URL } = {}) {
  if (typeof document === 'undefined' || typeof File === 'undefined') return null;
  const c = document.createElement('canvas');
  if (!c || typeof c.getContext !== 'function' || typeof c.toBlob !== 'function') return null;
  c.width = 540;
  c.height = 960;
  const g = c.getContext('2d');
  if (!g) return null;

  const bg = g.createLinearGradient(0, 0, 0, 960);
  bg.addColorStop(0, '#0f1628');
  bg.addColorStop(0.55, '#19223c');
  bg.addColorStop(1, '#0b101d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 540, 960);

  g.fillStyle = '#e63946';
  g.fillRect(0, 0, 540, 12);
  g.fillStyle = '#f7c948';
  g.fillRect(0, 12, 540, 6);
  g.fillStyle = '#22a8d0';
  g.fillRect(0, 948, 540, 12);

  g.textAlign = 'center';
  g.fillStyle = '#f7c948';
  g.font = 'bold 34px system-ui, -apple-system, sans-serif';
  g.fillText(String(title).toUpperCase(), 270, 92, 480);

  if (year) {
    g.fillStyle = '#ffffff';
    g.font = '900 84px system-ui, -apple-system, sans-serif';
    g.fillText(String(year), 270, 186);
  }

  const frameX = 36;
  const frameY = year ? 224 : 170;
  const frameW = 468;
  const frameH = 340;
  g.fillStyle = '#070a12';
  g.fillRect(frameX - 6, frameY - 6, frameW + 12, frameH + 12);
  g.strokeStyle = '#f7c948';
  g.lineWidth = 4;
  g.strokeRect(frameX - 6, frameY - 6, frameW + 12, frameH + 12);
  if (source && source.width > 0 && source.height > 0) {
    try {
      g.imageSmoothingEnabled = false;
      g.drawImage(source, frameX, frameY, frameW, frameH);
    } catch (_) {}
  }

  const boxY = frameY + frameH + 44;
  g.fillStyle = 'rgba(255,255,255,0.08)';
  g.fillRect(36, boxY, 468, 176);
  g.fillStyle = '#f1f5f9';
  g.font = 'bold 24px system-ui, -apple-system, sans-serif';
  const lines = wrapText(g, text, 420);
  let ly = boxY + 54 + (3 - lines.length) * 14;
  for (const line of lines) {
    g.fillText(line, 270, ly, 430);
    ly += 34;
  }

  g.fillStyle = '#7dedff';
  g.font = 'bold 22px system-ui, -apple-system, sans-serif';
  g.fillText(String(url).replace(/^https?:\/\//, '').replace(/\?.*$/, ''), 270, 886, 468);

  return new Promise((resolve) => {
    try {
      c.toBlob((blob) => {
        if (!blob) return resolve(null);
        try { resolve(new File([blob], 'classic-racing-story.png', { type: 'image/png' })); }
        catch (_) { resolve(null); }
      }, 'image/png');
    } catch (_) {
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
    a.download = file.name || 'classic-racing-story.png';
    document.body?.appendChild?.(a);
    a.click?.();
    a.remove?.();
    setTimeout(() => URL.revokeObjectURL(href), 1500);
  } catch (_) {}
}

export async function shareResult(text, nav = navigator, file = null) {
  try {
    if (nav.share) {
      if (file && nav.canShare?.({ files: [file] })) {
        const payload = nav.canShare({ files: [file], text }) ? { files: [file], text } : { files: [file] };
        await nav.share(payload);
      } else {
        await nav.share({ text });
      }
      return 'shared';
    }
  } catch (err) {
    if (err?.name === 'AbortError') return 'cancelled';
  }
  try {
    await nav.clipboard.writeText(text);
    if (file) downloadFile(file);
    return 'copied';
  } catch (_) {
    return 'failed';
  }
}
