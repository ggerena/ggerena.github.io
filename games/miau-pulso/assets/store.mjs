export const store = {
  get(key, fallback) { try { return localStorage.getItem(`miau-pulso:${key}`) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(`miau-pulso:${key}`, value); } catch {} },
};
