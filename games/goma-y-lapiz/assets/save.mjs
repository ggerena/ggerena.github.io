import { detectLang } from './i18n.mjs';
import { LEVELS } from './levels.mjs';
import { STORAGE_KEY } from './rules.mjs';

const defaultSave = () => ({ results: {}, lang: detectLang(), muted: false, introSeen: false });

function sanitizeResults(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const clean = {};
  for (const lvl of LEVELS) {
    const rec = raw[String(lvl.id)];
    if (!rec || typeof rec !== 'object') continue;
    clean[String(lvl.id)] = {
      done: Boolean(rec.done),
      remaining: Math.max(0, Math.min(lvl.budget, Math.floor(Number(rec.remaining) || 0))),
      stars: Math.max(0, Math.min(3, Math.floor(Number(rec.stars) || 0))),
      ko: Boolean(rec.ko),
    };
  }
  return clean;
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaultSave();
    return {
      results: sanitizeResults(parsed.results),
      lang: ['en', 'pt', 'ja'].includes(parsed.lang) ? parsed.lang : 'es',
      muted: Boolean(parsed.muted),
      introSeen: Boolean(parsed.introSeen),
    };
  } catch {
    return defaultSave();
  }
}

export function persistSave(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    return;
  }
}

export function nextPlayableLevel(save) {
  const found = LEVELS.find((lvl) => !save.results[String(lvl.id)]?.done);
  return found ? found.id : 1;
}
