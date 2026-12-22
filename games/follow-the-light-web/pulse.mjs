let period = 3;
const WAVE_SPEED = 13;

export function setPulsePeriod(p) {
  period = p;
}

function pulsePhase(t, dist) {
  const raw = (t - dist / WAVE_SPEED) % period;
  return raw < 0 ? raw + period : raw;
}

export function tileGlow(t, dist, guided) {
  if (dist < 0) return 0;
  const phase = pulsePhase(t, dist);
  const decay = guided ? 1.7 : 0.5;
  if (phase > decay) return 0;
  const peak = guided ? 1 : 0.38;
  const fall = 1 - phase / decay;
  return peak * fall * fall;
}

export function frontPassed(prevT, t, dist) {
  if (dist < 0 || t <= prevT) return false;
  return pulsePhase(t, dist) < pulsePhase(prevT, dist);
}

export function sourceFlash(t) {
  const phase = pulsePhase(t, 0);
  return Math.max(0, 1 - phase / 0.6);
}
