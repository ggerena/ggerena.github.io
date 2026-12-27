import { distance } from './micro-core.mjs';
import { TRAY, darumaCover, komaTurned } from './microgames-final.mjs';

const hitOnce = (s) => s.hits > 0;

const LEARNED = {
  snow: (s) => Math.abs(s.x) > 40,
  mikan: (s) => Boolean(s.grab) && distance(s.grab, s.touch) > 30,
  kite: (s) => s.good > 200,
  otoshidama: (s) => s.combo > 0,
  soba: (s) => s.pulled > 30,
  hanetsuki: hitOnce,
  boss: hitOnce,
  fukuwarai: (s) => s.pieces.some((one) => one.placed || one.y < TRAY.y - 30),
  koma: (s) => komaTurned(s) > Math.PI / 4,
  daruma: (s) => darumaCover(s) > 0.08,
};

export const hasLearned = (s) => Boolean(LEARNED[s.id]?.(s));
