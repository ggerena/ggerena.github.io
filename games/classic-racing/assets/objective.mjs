import { formatStr } from './i18n.mjs';
import { ERA_ORDER, awaitsDriver, eraInfo, levelProgress } from './eras.mjs';
import { isTransitioning } from './transition.mjs';

export const GOAL_SHOW_S = 2.5;

export const goalVisible = (state) => state.phase === 'play' && !isTransitioning(state) && state.lapT < GOAL_SHOW_S;

export function goalText(state, T) {
  if (awaitsDriver(state)) return T.goalSteer;
  const { total, timed } = levelProgress(state);
  const count = eraInfo(state.era).flags ? T.goalFlags : T.goalPass;
  const goal = formatStr(timed ? T.goalSurvive : count, { n: total });
  if (state.mode !== 'era-run') return goal;
  return `${formatStr(state.run === 'race' ? T.goalLap : T.goalStage, { lap: state.lap, laps: ERA_ORDER.length })} · ${goal}`;
}

const HITS = { car: 'hitCar', chaser: 'hitChaser', rock: 'hitRock', bridge: 'hitWall', sign: 'hitSign' };

export function defeatCause(state, T) {
  return formatStr(T.outOfLives, { cause: T[state.lastHit === 'sign' && state.sim.cfg.GUTTER ? 'hitWall' : HITS[state.lastHit]], era: T[eraInfo(state.era).badge] });
}
