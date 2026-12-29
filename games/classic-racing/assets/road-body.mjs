// Weight of the car: suspension, tyre grip, brakes and the camera that follows it. It changes how the car feels, never the rules.
const SPRING = 13;
const DAMPING = 0.62;
const LOAD = { steer: 0.45, slide: 0.5, curve: 0.45 };
const FULL_BRAKE = 80;
const CONTACT_DIVE = 14;
export const PUFF_S = 0.55;
export const SPARK_S = 0.45;

// roll: 1 leans fully to the outside; dive: 1 is the nose fully down; eyeX: road position followed by the camera; vx: sideways speed.
export const NO_BODY = { roll: 0, rollV: 0, dive: 0, diveV: 0, vx: 0, bite: 0, puff: 0, sparks: 0 };

const follow = (value, target, seconds, h) => (seconds > 0 ? target + (value - target) * Math.exp(-h / seconds) : target);

function spring(road, key, target, h) {
  const speed = `${key}V`;
  road[speed] += ((target - road[key]) * SPRING * SPRING - road[speed] * 2 * DAMPING * SPRING) * h;
  road[key] += road[speed] * h;
}

// gained: change of speed during the step, in km/h.
export function settleBody(road, h, curve, gained) {
  const load = road.steer * LOAD.steer + road.slide * LOAD.slide + curve * LOAD.curve;
  spring(road, 'roll', load, h);
  spring(road, 'dive', Math.max(-0.5, Math.min(1, -gained / (h * FULL_BRAKE))), h);
  road.eyeX = follow(road.eyeX, road.playerX, road.cfg.EYE_S, h);
  road.puff = Math.max(0, road.puff - h);
  road.sparks = Math.max(0, road.sparks - h);
}

// Wet tyres take longer to answer; dry ones follow the wheel at once.
export function gripped(road, wanted, h) {
  road.vx = follow(road.vx, wanted, road.cfg.GRIP_S, h);
  return road.vx;
}

// The pedal builds up: the longer it is held, the harder it bites.
export function brakeForce(road, force, h) {
  const { BITE_S } = road.cfg;
  if (!BITE_S) return force;
  road.bite = Math.min(1, road.bite + h / BITE_S);
  return force * (0.3 + 0.7 * road.bite);
}

export const jolt = (road, keep) => road.diveV + CONTACT_DIVE * (1 - keep);

// Share of the cruise speed kept in the corner that is `LIFT_M` metres ahead.
export const cornerPace = ({ LIFT, LIFT_M, track }, distance) => (LIFT ? 1 - LIFT * Math.abs(track.curveAt(distance + LIFT_M)) : 1);

// Without delay the camera is the car itself.
export const eyeOf = ({ cfg, eyeX, playerX }) => (cfg.EYE_S ? eyeX : playerX);
