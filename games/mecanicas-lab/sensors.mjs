import { clamp } from './render25d.mjs';
import { createMic } from './sensor-mic.mjs';
import { createCamera } from './sensor-camera.mjs';
import { createMotion, createCompass } from './sensor-motion.mjs';
import { createPad } from './sensor-pad.mjs';
import { makeApi } from './sensor-util.mjs';

const COOLDOWN = 30;

const canVibrate = () => typeof navigator.vibrate === 'function' && (!navigator.userActivation || navigator.userActivation.hasBeenActive);

const createHaptic = () => {
  const p = { until: 0, last: 0 };
  const api = makeApi('Probar vibración', 'Probar vibración', { momentary: true });
  api.supported = typeof navigator.vibrate === 'function';
  api.pulse = (ms = 20) => {
    const now = performance.now();
    if (!canVibrate() || now < p.until) return false;
    p.until = now + ms + COOLDOWN;
    p.last = now;
    return navigator.vibrate(ms);
  };
  api.stop = () => {
    p.until = 0;
    if (canVibrate()) navigator.vibrate(0);
  };
  api.start = () => api.pulse(80);
  api.meter = () => ({
    v: clamp(1 - (performance.now() - p.last) / 400, 0, 1),
    text: api.supported ? 'Vibración disponible' : 'Sin vibración (PC/iOS): pulso visual',
  });
  return api;
};

export function createSensors() {
  const sensors = {
    mic: createMic(),
    motion: createMotion(),
    compass: createCompass(),
    camera: createCamera(),
    haptic: createHaptic(),
    pad: createPad(),
  };
  const guarded = [sensors.mic, sensors.motion, sensors.compass, sensors.camera, sensors.haptic];
  sensors.stopAll = () => guarded.forEach((s) => s.stop());
  return sensors;
}
