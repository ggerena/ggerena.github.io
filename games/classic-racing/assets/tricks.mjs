import { formatStr } from './i18n.mjs';

const TEACH_S = [2.4, 9];

const done = (text) => ({ text, done: true });
const teach = (text, { sim, blinkPhase }) => (!sim.tricks && sim.time > TEACH_S[0] && sim.time < TEACH_S[1] && !blinkPhase ? { text, done: false } : null);

function nitroCue({ sim }, T) {
  if (sim.boost > 0) return done(T[sim.cfg.NITRO.bonus]);
  return sim.nearShow > 0 ? done(T.nearBonus) : null;
}

// What the special move of each level says on screen: the reward when it lands or, at the start, how to do it.
export function trickCue(state, T) {
  const { sim, phase } = state;
  if (phase !== 'play' || sim.calming) return null;
  if (sim.closed) return { text: formatStr(T.wallCue || '{arrow}', { arrow: sim.closed < 0 ? '►' : '◄' }), warning: true };
  if (sim.cfg.LINE) return sim.boost > 0 ? done(T.lineBonus) : teach(T.lineCue, state);
  if (sim.cfg.DRAFT) return sim.boost > 0 ? done(T.draftBonus) : teach(T.draftCue, state);
  if (sim.cfg.NITRO) return nitroCue(state, T) || teach(T.nearCue, state);
  if (sim.cfg.CHARGES) return sim.boost > 0 ? done(T.nitroBonus) : teach(T.nitroCue, state);
  return null;
}
