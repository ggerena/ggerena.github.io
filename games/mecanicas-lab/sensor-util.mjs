export const mediaReady = () => Boolean(navigator.mediaDevices?.getUserMedia);

export const stopStream = (stream) => {
  if (stream) stream.getTracks().forEach((t) => t.stop());
};

export const openMedia = async (constraints, stale) => {
  if (!mediaReady()) throw new Error('Requiere HTTPS o localhost');
  const stream = await navigator.mediaDevices.getUserMedia(constraints);
  if (stale()) {
    stopStream(stream);
    throw new Error('cancelado');
  }
  return stream;
};

export const errorText = (e) => {
  if (e.name === 'NotAllowedError') return 'Permiso denegado';
  if (e.name === 'NotFoundError') return 'Dispositivo no encontrado';
  return e.message || 'No disponible';
};

export const askPermission = async () => {
  const Ctor = [window.DeviceMotionEvent, window.DeviceOrientationEvent].find((c) => typeof c?.requestPermission === 'function');
  if (!Ctor) return;
  if ((await Ctor.requestPermission()) !== 'granted') throw new Error('Permiso denegado');
};

export const makeApi = (label, off, extra) => ({ label, off, active: false, error: '', ...extra });

export const pct = (v) => `${Math.round(v * 100)}%`;
