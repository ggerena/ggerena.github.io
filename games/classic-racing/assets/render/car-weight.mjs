// Turns the suspension of the simulation into angles of the drawn car.
import { PUFF_S } from '../road-body.mjs';

const TAIL_ARM = 1.6;
const WHEEL_LOCK = 0.32;

// soft: [largest roll, largest dive] in radians.
export function swayOf({ sim, reducedMotion }, [roll, dive]) {
  if (reducedMotion) return { roll: 0, pitch: 0, tail: 0 };
  const pitch = -(sim.dive || 0) * dive;
  return { roll: (sim.roll || 0) * roll, pitch, tail: -pitch * TAIL_ARM };
}

export const wheelsOf = ({ sim }) => sim.steer * WHEEL_LOCK;

// 1 when the tyres have just let go, 0 once the smoke is gone.
export const puffOf = ({ sim }) => (sim.puff || 0) / PUFF_S;
