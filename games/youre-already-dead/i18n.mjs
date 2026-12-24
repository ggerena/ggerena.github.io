const STRINGS = {
  en: {
    'title.room': 'Room 1 · Playable prototype',
    'title.sub': "You're Already Dead",
    'title.tagline': 'One room. One portal of light. Hands in the dark.',
    'title.play': 'Play',
    'title.controls': 'Drag anywhere to float · WASD / arrow keys',
    'hud.energy': 'Soul',
    'hud.attempt': 'Attempt {n}',
    'hint.intro': 'Your soul is leaving the body…',
    'hint.move': 'Drag anywhere to float · follow the golden pulse',
    'hint.grab': 'The hands are pulling you down — get away!',
    'hint.portal': 'The portal of light is right there',
    'dead.title': 'Swallowed by the dark',
    'dead.body': 'Your fallen soul stays behind in the crypt.',
    'dead.retry': 'Try again',
    'win.title': 'You reached the light',
    'win.time': 'Time',
    'win.attempts': 'Attempts',
    'win.fallen': 'Fallen souls left behind: {n}',
    'win.again': 'Play again',
    'a11y.canvas': 'Play area: guide the soul to the portal of light',
    'a11y.langs': 'Language',
    'a11y.mute': 'Mute',
    'a11y.unmute': 'Unmute',
  },
  es: {
    'title.room': 'Sala 1 · Prototipo jugable',
    'title.sub': 'Ya estás muerto',
    'title.tagline': 'Una sala. Un portal de luz. Manos en la oscuridad.',
    'title.play': 'Jugar',
    'title.controls': 'Arrastra en cualquier parte para flotar · WASD / flechas',
    'hud.energy': 'Alma',
    'hud.attempt': 'Intento {n}',
    'hint.intro': 'Tu alma deja el cuerpo…',
    'hint.move': 'Arrastra para flotar · sigue el pulso dorado',
    'hint.grab': '¡Las manos te hunden, escapa!',
    'hint.portal': 'El portal de luz está ahí mismo',
    'dead.title': 'Te hundiste en la oscuridad',
    'dead.body': 'Tu alma caída se queda en la cripta.',
    'dead.retry': 'Reintentar',
    'win.title': 'Llegaste a la luz',
    'win.time': 'Tiempo',
    'win.attempts': 'Intentos',
    'win.fallen': 'Almas caídas que quedaron atrás: {n}',
    'win.again': 'Jugar de nuevo',
    'a11y.canvas': 'Zona de juego: guía el alma hasta el portal de luz',
    'a11y.langs': 'Idioma',
    'a11y.mute': 'Silenciar',
    'a11y.unmute': 'Activar sonido',
  },
  ja: {
    'title.room': '部屋1 · プレイアブル試作',
    'title.sub': 'お前はもう死んでいる',
    'title.tagline': '一つの部屋。一つの光の門。闇の中の手。',
    'title.play': 'プレイ',
    'title.controls': 'ドラッグで浮遊 · WASD / 矢印キー',
    'hud.energy': '魂',
    'hud.attempt': '挑戦 {n}',
    'hint.intro': '魂が体を離れていく…',
    'hint.move': 'ドラッグで浮遊 · 金色の鼓動を追え',
    'hint.grab': '手に引きずり込まれる、逃げろ！',
    'hint.portal': '光の門はすぐそこ',
    'dead.title': '闇に飲まれた',
    'dead.body': '倒れた魂は地下墓地に残る。',
    'dead.retry': 'もう一度',
    'win.title': '光にたどり着いた',
    'win.time': '時間',
    'win.attempts': '挑戦回数',
    'win.fallen': '残された倒れた魂：{n}',
    'win.again': 'もう一度プレイ',
    'a11y.canvas': 'プレイエリア：魂を導いて光の門へ',
    'a11y.langs': '言語',
    'a11y.mute': '消音',
    'a11y.unmute': '音を出す',
  },
};

const STORAGE_KEY = 'yad.lang';
export const LANGS = Object.keys(STRINGS);

function detectLang() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && STRINGS[saved]) return saved;
  } catch (_) { /* storage unavailable */ }
  const code = String(navigator.language || 'en').slice(0, 2).toLowerCase();
  return STRINGS[code] ? code : 'en';
}

function saveLang(lang) {
  try { localStorage.setItem(STORAGE_KEY, lang); } catch (_) { /* storage unavailable */ }
}

export function createI18n(root = document) {
  let lang = detectLang();

  function t(key, vars) {
    const raw = STRINGS[lang][key] ?? STRINGS.en[key] ?? key;
    if (!vars) return raw;
    return raw.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match));
  }

  function apply() {
    root.documentElement.lang = lang;
    root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    root.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
    root.querySelectorAll('[data-lang]').forEach((el) => { el.setAttribute('aria-pressed', String(el.dataset.lang === lang)); });
  }

  function setLang(next) {
    if (!STRINGS[next] || next === lang) return;
    lang = next;
    saveLang(next);
    apply();
  }

  return {
    t,
    apply,
    setLang,
    get lang() { return lang; },
  };
}
