import test from 'node:test';
import assert from 'node:assert/strict';
import { BOSS_ID, MICRO_IDS } from '../src/microgames.mjs';
import { LANGS, LANG_NAMES, copyKeys, pickLang, t } from '../src/i18n.mjs';
import { GAME_URL, SHARE_URL, shareResult, shareText } from '../src/share.mjs';

const ALL_IDS = [...MICRO_IDS, BOSS_ID];

test('6 idiomas completos, detección y órdenes pedidas', () => {
  assert.deepEqual(LANGS, ['ja', 'es', 'en', 'pt', 'ko', 'zh']);
  LANGS.forEach((lang) => {
    assert.deepEqual(copyKeys(lang), copyKeys('es'));
    assert.ok(LANG_NAMES[lang]);
    ALL_IDS.forEach((id) => assert.ok(t(lang, `order_${id}`) && t(lang, `why_${id}`) && t(lang, `hint_${id}`)));
    assert.match(t(lang, 'catalog'), /12/);
  });
  const browsers = ['ja-JP', 'es-CL', 'pt-BR', 'ko-KR', 'zh-CN', 'fr'];
  assert.deepEqual(browsers.map((code) => pickLang(null, code)), ['ja', 'es', 'pt', 'ko', 'zh', 'en']);
  assert.equal(pickLang('en', 'ja'), 'en');
  const orders = (lang) => ALL_IDS.map((id) => t(lang, `order_${id}`));
  assert.deepEqual(orders('ja'), ['まるで つけ！', 'よけろ！', 'きんで はなせ！', 'うえに のせて！', 'リボンを さがせ！', 'きんを キープ！', 'あかを タップ！', 'うえに すすれ！', 'ひかったら うて！', 'かおを つくれ！', 'ぐるぐる まわせ！', 'めを こすれ！', 'みっつ かえせ！']);
  assert.deepEqual(orders('es'), ['¡Golpea en ○!', '¡Esquiva!', '¡Suelta en oro!', '¡Ponla arriba!', '¡Busca el lazo!', '¡Mantén en oro!', '¡Toca los rojos!', '¡Desliza arriba!', '¡Golpea al brillar!', '¡Arma la cara!', '¡Dibuja círculos!', '¡Frota el ojo!', '¡Devuelve tres!']);
  assert.deepEqual(orders('en'), ['Pound on ○!', 'Dodge!', 'Release in gold!', 'Place on top!', 'Find the bow!', 'Stay in gold!', 'Tap the reds!', 'Swipe up!', 'Hit when glowing!', 'Build the face!', 'Draw circles!', 'Rub the eye!', 'Return three!']);
  LANGS.forEach((lang) => orders(lang).forEach((order) => assert.ok(order.split(' ').length <= 3, `${lang}: ${order}`)));
  copyKeys('ja').forEach((key) => assert.doesNotMatch(t('ja', key), /\p{Script=Han}/u));
});

test('compartir: rango, puntaje y enlace en los 6 idiomas', () => {
  assert.equal(SHARE_URL, 'https://ggerena.cl/games/shogatsu-2027/?r=share');
  assert.equal(shareText('es', { rank: 'dai', score: 2300 }), 'El Año Nuevo de la Oveja: 大吉 (Gran fortuna), ¡2300 puntos!');
  LANGS.forEach((lang) => {
    const text = shareText(lang, { rank: 'dai', score: 2300 });
    assert.match(text, /大吉/);
    assert.match(text, /2300/);
    assert.doesNotMatch(text, /[{}]|undefined/);
  });
});

test('compartir: hoja nativa, luego portapapeles y al final texto a mano', async () => {
  const result = { rank: 'chu', score: 900 };
  const fail = (name) => async () => { throw Object.assign(new Error(name), { name }); };
  const copied = [];
  const clipboard = { writeText: async (text) => { copied.push(text); } };
  const shared = [];
  assert.equal(await shareResult({ share: async (data) => { shared.push(data); }, canShare: () => true, clipboard }, 'ja', result), 'shared');
  assert.equal(shared[0].url, SHARE_URL);
  assert.equal(await shareResult({ share: async () => { throw new Error('unexpected'); }, canShare: () => false, clipboard }, 'ja', result), 'copied');
  assert.equal(await shareResult({ share: fail('AbortError'), clipboard }, 'ja', result), 'cancelled');
  assert.equal(copied.length, 1);
  assert.equal(await shareResult({ share: fail('NotAllowedError'), clipboard }, 'ja', result), 'copied');
  assert.equal(await shareResult({ clipboard }, 'ja', result), 'copied');
  assert.ok(copied.every((text) => text.endsWith(SHARE_URL)));
  assert.equal(await shareResult({ clipboard: { writeText: fail('NotAllowedError') } }, 'ja', result), 'manual');
  assert.equal(await shareResult({}, 'ja', result), 'manual');
});

test('compartir enlace del menú: hoja nativa, portapapeles o manual', async () => {
  const shared = [];
  const copied = [];
  const clipboard = { writeText: async (text) => { copied.push(text); } };
  assert.equal(await shareResult({ share: async (data) => { shared.push(data); }, canShare: () => true, clipboard }, 'ja'), 'shared');
  assert.equal(shared[0].url, GAME_URL);
  assert.equal(await shareResult({ clipboard }, 'es'), 'copied');
  assert.equal(copied[0], GAME_URL);
  assert.equal(await shareResult({ share: async () => { throw Object.assign(new Error('x'), { name: 'AbortError' }); } }, 'en'), 'cancelled');
  assert.equal(await shareResult({ clipboard: { writeText: async () => { throw new Error('x'); } } }, 'ja'), 'manual');
  assert.equal(await shareResult({}, 'ja'), 'manual');
});
