import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORD_BANK, wordsDeck, features } from '../js/words-data.js';
import { wordSpellings } from '../js/romaji.js';

const ALL = { dakuten: true, yoon: true, 'yoon-d': true, sokuon: true, long: true, loan: true };

test('features are read from the kana', () => {
  assert.deepEqual([...features('ねこ')], []);
  assert.deepEqual([...features('ごはん')].sort(), ['dakuten']);
  assert.deepEqual([...features('がっこう')].sort(), ['dakuten', 'sokuon']);
  assert.deepEqual([...features('コーヒー')].sort(), ['long']);
  assert.deepEqual([...features('パーティー')].sort(), ['dakuten', 'loan', 'long']);
  assert.deepEqual([...features('きょう')].sort(), ['yoon']);
  assert.deepEqual([...features('ぎゅうにゅう')].sort(), ['yoon', 'yoon-d']);
});

test('base only means base only', () => {
  for (const w of wordsDeck({ script: 'both', inc: {} })) assert.equal(w.feats.size, 0, w.kana);
});

test('base-only decks have enough words in each script', () => {
  assert.ok(wordsDeck({ script: 'h' }).length >= 30);
  assert.ok(wordsDeck({ script: 'k' }).length >= 30);
});

test('script filter holds', () => {
  assert.ok(wordsDeck({ script: 'k', inc: ALL }).every(w => w.script === 'k'));
  assert.ok(wordsDeck({ script: 'h', inc: ALL }).every(w => w.script === 'h'));
});

test('every word reads as its own romaji', () => {
  for (const w of WORD_BANK) assert.ok(wordSpellings(w.kana).includes(w.romaji), `${w.kana} ${w.romaji}`);
});
