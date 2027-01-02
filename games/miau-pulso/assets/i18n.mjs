const TEXT = {
  es: {
    tag: 'Arma la banda sin perder el pulso', dedication: 'Para Mango y Canela 🐾', tutorial: 'Tutorial', patitas: 'Patitas', bigotes: 'Bigotes eléctricos', medianoche: 'Gatos de medianoche',
    peak: 'Saltar', tunnel: 'Aplastarse', diamond: 'Girar', watch: 'Mira', you: '¡Tú!', perfect: '¡Perfecto!', good: 'Bien',
    wrong: 'Era {s}', late: 'Tarde: {s}', half: 'Van los dos: ◇', extra: 'Toque de más', join: '¡Se suma a la banda!',
    pause: 'Pausa', resume: 'Seguir', retry: 'Otra vez', menu: 'Canciones', win: '¡Qué banda!', over: 'Se cortó la línea', low: 'Faltó pulso',
    rFails: '4 fallos seguidos', rLow: '{p} % de aciertos (meta: 70 %)', rWin: '{p} % de aciertos', worst: 'Lo que más costó: {s}',
    streak: 'Mejor racha: {n}', strays: 'Toques de más: {n}', next: 'Siguiente', pad: 'El mando se desconectó', sound: 'Toca la pantalla o una tecla para activar el sonido',
    swap: 'Mando: ∩ en {b}', mute: 'Sonido', best: 'Récord {p} %', lang: 'Idioma', update: 'Nueva versión · Actualizar',
  },
  en: {
    tag: 'Build the band, keep the beat', dedication: 'For Mango & Canela 🐾', tutorial: 'Tutorial', patitas: 'Little Paws', bigotes: 'Electric Whiskers', medianoche: 'Midnight Cats',
    peak: 'Jump', tunnel: 'Squash', diamond: 'Spin', watch: 'Watch', you: 'You!', perfect: 'Perfect!', good: 'Good',
    wrong: 'It was {s}', late: 'Late: {s}', half: 'Press both: ◇', extra: 'Extra tap', join: 'A new bandmate!',
    pause: 'Paused', resume: 'Resume', retry: 'Again', menu: 'Songs', win: 'What a band!', over: 'The line broke', low: 'Off the beat',
    rFails: '4 misses in a row', rLow: '{p}% hit (goal: 70%)', rWin: '{p}% hit', worst: 'Hardest one: {s}',
    streak: 'Best streak: {n}', strays: 'Extra taps: {n}', next: 'Next', pad: 'Controller disconnected', sound: 'Tap the screen or press a key to turn on sound',
    swap: 'Pad: ∩ on {b}', mute: 'Sound', best: 'Best {p}%', lang: 'Language', update: 'New version · Update',
  },
  ja: {
    tag: 'リズムで バンドを つくろう', dedication: 'マンゴーとカネラへ 🐾', tutorial: 'れんしゅう', patitas: 'ちいさな あし', bigotes: 'でんき ひげ', medianoche: 'まよなかの ねこ',
    peak: 'ジャンプ', tunnel: 'ぺたんこ', diamond: 'まわる', watch: 'みて', you: 'どうぞ！', perfect: 'ぴったり！', good: 'いいね',
    wrong: '{s} でした', late: 'おそい：{s}', half: 'ふたつ おす：◇', extra: 'おしすぎ', join: 'なかまが きた！',
    pause: 'おやすみ', resume: 'つづける', retry: 'もういちど', menu: 'きょく', win: 'すてきな バンド！', over: 'せんが きれた', low: 'もう すこし',
    rFails: '4かい つづけて ミス', rLow: '{p}％（もくひょう 70％）', rWin: '{p}％', worst: 'むずかしかった：{s}',
    streak: 'れんぞく：{n}', strays: 'おしすぎ：{n}', next: 'つぎ', pad: 'コントローラーが はずれました', sound: 'タップか キーで おとが でます',
    swap: 'コントローラー ∩：{b}', mute: 'おと', best: 'ベスト {p}％', lang: 'ことば', update: 'あたらしい バージョン',
  },
};

export const LANGS = ['es', 'en', 'ja'];
let lang = 'es';

export function setLang(l) {
  lang = TEXT[l] ? l : 'en';
  document.documentElement.lang = lang;
}

export const getLang = () => lang;

export function tr(key, vars = {}) {
  return Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, v), TEXT[lang][key] || key);
}
