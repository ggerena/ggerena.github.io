import { COPY } from './copy.mjs';

export const LANGS = ['ja', 'es', 'en', 'pt', 'ko', 'zh'];

export const LANG_NAMES = { ja: '日本語', es: 'Español', en: 'English', pt: 'Português', ko: '한국어', zh: '中文' };

export const RANK_KANJI = { sho: '小吉', chu: '中吉', dai: '大吉', cho: '超大吉' };

export function t(lang, key, values = {}) {
  return COPY[lang][key].replace(/\{(\w+)\}/g, (_, name) => values[name]);
}

export function pickLang(saved, browserLang = '') {
  if (LANGS.includes(saved)) return saved;
  const code = browserLang.slice(0, 2).toLowerCase();
  if (LANGS.includes(code)) return code;
  return 'en';
}

export const copyKeys = (lang) => Object.keys(COPY[lang]).sort();
