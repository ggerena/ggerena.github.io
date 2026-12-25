import { RANK_KANJI, t } from './i18n.mjs';

export const SHARE_URL = 'https://ggerena.cl/games/shogatsu-2027/';
const COPIED_MS = 2200;

export function shareText(lang, { rank, score }) {
  const kanji = RANK_KANJI[rank];
  const name = t(lang, rank);
  return t(lang, 'shareText', { title: t(lang, 'title'), rank: kanji === name ? kanji : `${kanji} (${name})`, n: score });
}

export async function shareResult(nav, lang, result) {
  const text = shareText(lang, result);
  if (nav.share) {
    try {
      await nav.share({ title: t(lang, 'title'), text, url: SHARE_URL });
      return 'shared';
    } catch (error) {
      if (error.name === 'AbortError') return 'cancelled';
    }
  }
  try {
    await nav.clipboard.writeText(`${text}\n${SHARE_URL}`);
    return 'copied';
  } catch {
    return 'manual';
  }
}

export function mountShare(getResult) {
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
    AFTER[await shareResult(navigator, lang, result)]?.(lang, result);
  });
  return { reset };
}
