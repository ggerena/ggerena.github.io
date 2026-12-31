import { MICRO_IDS } from './microgames.mjs';

const OPENS = { fukuwarai: 29, koma: 30, daruma: 31 };

export const opensOn = (id) => (OPENS[id] ? `12/${OPENS[id]}` : '');

export const isUnlocked = (id, now, dev = false) => dev || !OPENS[id] || now >= new Date(2026, 11, OPENS[id]);

export const unlockedIds = (now, dev) => MICRO_IDS.filter((id) => isUnlocked(id, now, dev));
