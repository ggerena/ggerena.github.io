import { formatStr } from './i18n.mjs';
import { START_ERA, eraInfo, levelProgress } from './eras.mjs';
import { isTransitioning } from './transition.mjs';

export const GOAL_SHOW_S = 2.5;

export const goalVisible = (state) => state.phase === 'play' && !isTransitioning(state) && state.lapT < GOAL_SHOW_S;

export function goalText(state, T) {
  const { total } = levelProgress(state);
  return formatStr(eraInfo(state.era).flags ? T.goalFlags : T.goalPass, { n: total });
}

const LIFE_NOTICES = ['noLives', 'lastLife', 'livesLeft'];

export function lifeNotice({ phase, noticeT, lives }, T) {
  return phase === 'crash' || (phase === 'play' && noticeT > 0) ? T[LIFE_NOTICES[lives]] || '' : '';
}

export const signText = (state, T) => lifeNotice(state, T) || (goalVisible(state) ? goalText(state, T) : '');

export const canPractice = ({ phase, won, run, era }) => phase === 'over' && !won && run !== 'test' && era !== START_ERA;

const HITS = { car: 'hitCar', chaser: 'hitChaser', rock: 'hitRock', bridge: 'hitWall', sign: 'hitSign' };

export function defeatCause(state, T) {
  return formatStr(T.outOfLives, { cause: T[state.lastHit === 'sign' && state.sim.cfg.GUTTER ? 'hitWall' : HITS[state.lastHit]], era: T[eraInfo(state.era).badge] });
}
