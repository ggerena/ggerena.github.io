import { mouthAhead } from './road-gutter.mjs';

const TEACH_S = [2.4, 9];

const done = (text) => ({ text, done: true });
const teach = (text, { sim, blinkPhase }) => (!sim.tricks && sim.time > TEACH_S[0] && sim.time < TEACH_S[1] && !blinkPhase ? { text, done: false } : null);

const arrowOf = (side) => (side < 0 ? '◄' : '►');

function gutterCue({ sim }, T) {
  if (sim.gutterShow > 0) return done(T.gutterDone);
  if (sim.gutter === 'touch') return { text: T.gutterRelease, done: false };
  const mouth = !sim.gutterWins && !sim.gutter && mouthAhead(sim);
  if (!mouth || mouth.shut) return null;
  return { text: `${arrowOf(mouth.side)} ${T.gutterCue} · ${T.gutterRelease}`, done: false };
}

function nitroCue({ sim }, T) {
  if (sim.boost > 0) return done(T[sim.cfg.NITRO.bonus]);
  return sim.nearShow > 0 ? done(T.nearBonus) : null;
}

// What the special move of each level says on screen: the reward when it lands or, at the start, how to do it.
export function trickCue(state, T) {
  const { sim, phase } = state;
  if (phase !== 'play' || sim.calming) return null;
  if (sim.cfg.GUTTER) return gutterCue(state, T);
  if (sim.cfg.LINE) return sim.boost > 0 ? done(T.lineBonus) : teach(T.lineCue, state);
  if (sim.cfg.DRAFT) return sim.boost > 0 ? done(T.draftBonus) : teach(T.draftCue, state);
  if (sim.cfg.NITRO) return nitroCue(state, T) || teach(T.nearCue, state);
  if (sim.cfg.CHARGES) return sim.boost > 0 ? done(T.nitroBonus) : teach(T.nitroCue, state);
  return null;
}
