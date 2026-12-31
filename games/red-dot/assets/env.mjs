// © Gery Gerena — https://ggerena.cl
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

export const isDev = () => {
  try { return location.protocol === 'file:' || LOCAL_HOSTS.has(location.hostname); } catch (_) { return false; }
};
