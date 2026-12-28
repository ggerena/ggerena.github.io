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

export async function shareResult(nav, lang, result) {
  const text = result ? `${shareText(lang, result)}\n${SHARE_URL}` : GAME_URL;
  const payload = result
    ? { title: t(lang, 'title'), text, url: SHARE_URL }
    : { title: t(lang, 'title'), url: GAME_URL };
  const native = await tryNativeShare(nav, payload);
  if (native) return native;
  try {
    await nav.clipboard.writeText(text);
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
    const outcome = await shareResult(navigator, lang, result);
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
    const outcome = await shareResult(navigator, lang);
    after(menuButton, menuArea, lang, outcome, { menu: true }, GAME_URL);
  });
  return { reset };
}
