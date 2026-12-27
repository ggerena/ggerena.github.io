import { RANK_KANJI, t } from './i18n.mjs';

export const SHARE_URL = 'https://ggerena.cl/games/shogatsu-2027/?r=share';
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
  if (!nav.share || (nav.canShare && !nav.canShare(payload))) return null;
  try {
    await nav.share(payload);
    return 'shared';
  } catch (error) {
    return error.name === 'AbortError' ? 'cancelled' : null;
  }
}

export async function shareResult(nav, lang, result) {
  const text = shareText(lang, result);
  const native = await tryNativeShare(nav, { title: t(lang, 'title'), text, url: SHARE_URL });
  if (native) return native;
  try {
    await nav.clipboard.writeText(`${text}\n${SHARE_URL}`);
    return 'copied';
  } catch {
    return 'manual';
  }
}

export function mountShare(getResult, onShare) {
  const button = document.getElementById('btn-share');
  const area = document.getElementById('share-text');
  let timer = 0;

  function reset() {
    clearTimeout(timer);
    button.textContent = t(document.documentElement.lang, 'share');
    area.hidden = true;
  }

  const AFTER = {
    copied(lang) {
      button.textContent = t(lang, 'copied');
      timer = setTimeout(reset, COPIED_MS);
    },
    manual(lang, result) {
      area.value = `${shareText(lang, result)}\n${SHARE_URL}`;
      area.hidden = false;
      area.focus({ preventScroll: true });
      area.select();
    },
  };

  button.addEventListener('click', async () => {
    const { lang, ...result } = getResult();
    reset();
    const outcome = await shareResult(navigator, lang, result);
    if (outcome !== 'cancelled') {
      if (typeof onShare === 'function') onShare(outcome, result);
      AFTER[outcome]?.(lang, result);
    }
  });
  document.getElementById('btn-share-x').addEventListener('click', (event) => {
    const { lang, ...result } = getResult();
    event.currentTarget.href = xShareUrl(lang, result);
    if (typeof onShare === 'function') onShare('x', result);
  });
  return { reset };
}
