import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BY_KANA, ITEMS } from '../js/data.js';
import { isCorrect, isPrefix, guessItem, padParts, padLayout, wordCorrect, wordPrefix, tokenize, toHiragana } from '../js/romaji.js';

const k = c => BY_KANA.get(c);

test('Hepburn and common alternates are accepted', () => {
  assert.ok(isCorrect(k('し'), 'shi'));
  assert.ok(isCorrect(k('し'), 'si'));
  assert.ok(isCorrect(k('つ'), 'TU '));
  assert.ok(isCorrect(k('ふ'), 'hu'));
  assert.ok(isCorrect(k('を'), 'o'));
  assert.ok(isCorrect(k('ん'), 'nn'));
  assert.ok(!isCorrect(k('さ'), 'shi'));
});

test('di and du belong to ぢ and づ, not じ and ず', () => {
  assert.ok(isCorrect(k('ぢ'), 'di'));
  assert.ok(isCorrect(k('ぢ'), 'ji'));
  assert.ok(isCorrect(k('づ'), 'du'));
  assert.ok(isCorrect(k('ぢゃ'), 'dya'));
  assert.ok(!isCorrect(k('じ'), 'di'));
  assert.ok(!isCorrect(k('ず'), 'du'));
  assert.ok(!isCorrect(k('ジ'), 'di'));
  assert.ok(!isCorrect(k('じゃ'), 'dya'));
  assert.ok(isCorrect(k('じ'), 'zi'));
});

test('strict mode only takes Hepburn', () => {
  assert.ok(!isCorrect(k('し'), 'si', { strict: true }));
  assert.ok(isCorrect(k('し'), 'shi', { strict: true }));
});

test('the "o" shortcut belongs to を only', () => {
  assert.ok(!isCorrect(k('ウォ'), 'o'));
  assert.ok(isCorrect(k('ヲ'), 'o'));
});

test('prefix check allows partial input', () => {
  assert.ok(isPrefix(k('し'), 'sh'));
  assert.ok(!isPrefix(k('し'), 'k'));
});

test('guessItem maps a typed reading back to kana in the same script', () => {
  assert.equal(guessItem('tsu', 'k').kana, 'ツ');
  assert.equal(guessItem('shi', 'h').kana, 'し');
  assert.equal(guessItem('qq', 'h'), null);
});

test('pad parts use real Hepburn onsets', () => {
  assert.deepEqual(padParts('shi'), ['sh', 'i']);
  assert.deepEqual(padParts('chi'), ['ch', 'i']);
  assert.deepEqual(padParts('tsu'), ['ts', 'u']);
  assert.deepEqual(padParts('kya'), ['k', 'ya']);
  assert.deepEqual(padParts('ya'), ['', 'ya']);
  assert.deepEqual(padParts('n'), ['', 'n']);
  assert.deepEqual(padParts('xtsu'), ['x', 'tsu']);
  assert.deepEqual(padParts('ye'), ['y', 'e']);
});

test('every item can be entered on the pad', () => {
  const L = padLayout(ITEMS);
  for (const i of ITEMS) {
    const [o, n] = padParts(i.romaji);
    assert.ok(L.valid.get(o)?.has(n), `${i.kana} ${i.romaji}`);
    assert.ok(isCorrect(i, o + n), `${i.kana} via pad`);
  }
});

test('words: long vowels, sokuon, and n', () => {
  assert.ok(wordCorrect('コーヒー', 'koohii'));
  assert.ok(wordCorrect('コーヒー', 'ko-hi-'));
  assert.ok(wordCorrect('がっこう', 'gakkou'));
  assert.ok(wordCorrect('がっこう', 'gaxtsukou'));
  assert.ok(wordCorrect('キッチン', 'kitchin'));
  assert.ok(wordCorrect('キッチン', 'kicchin'));
  assert.ok(wordCorrect('しゃしん', 'syasinn'));
  assert.ok(!wordCorrect('ねこ', 'neka'));
  assert.ok(wordPrefix('ねこ', 'ne'));
  assert.ok(!wordPrefix('ねこ', 'na'));
});

test('tokenize keeps digraphs together', () => {
  assert.deepEqual(tokenize('でんしゃ').map(t => t.kana), ['で', 'ん', 'しゃ']);
  assert.deepEqual(tokenize('フォーク').map(t => t.kana), ['フォ', 'ー', 'ク']);
});

test('toHiragana folds katakana', () => {
  assert.equal(toHiragana('カタカナ'), 'かたかな');
});
