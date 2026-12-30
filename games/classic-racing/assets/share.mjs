import { formatStr } from './i18n.mjs';
import { eraInfo, levelProgress } from './eras.mjs';

export const SHARE_URL = 'https://ggerena.cl/games/classic-racing/?r=share';
const OWN_HOST = /^(localhost|(.+\.)?ggerena\.cl)$/;

export function shortfall(state, T) {
  const { left, timed } = levelProgress(state);
  const { next, flags } = eraInfo(state.era);
  if (flags && !timed) return formatStr(T.shortFlags, { n: left });
  const [byPasses, byTime] = next ? [T.shortPasses, T.shortSeconds] : [T.shortGoalPasses, T.shortGoalSeconds];
  return formatStr(timed ? byTime : byPasses, { n: left });
}

export function shareUrl({ hostname = '', origin = '', pathname = '' } = {}) {
  return !origin || origin === 'null' || OWN_HOST.test(hostname) ? SHARE_URL : origin + pathname;
}

export function shareText(state, T, url) {
  return `${formatStr(T.shareText, { year: eraInfo(state.era).year })}\n${url}`;
}

export async function shareResult(text, nav = navigator) {
  try {
    if (nav.share) {
      await nav.share({ text });
      return 'shared';
    }
  } catch (err) {
    if (err?.name === 'AbortError') return 'cancelled';
  }
  try {
    await nav.clipboard.writeText(text);
    return 'copied';
  } catch (_) {
    return 'failed';
  }
}
