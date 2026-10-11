import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchChart, searchRow } from '../js/search.js';

const kana = res => res.ids.map(id => id.split(':')[1]);

test('empty search is no search', () => {
  assert.equal(searchChart('', 'h'), null);
  assert.equal(searchChart('   ', 'h'), null);
});

test('romaji finds every accepted spelling', () => {
  assert.deepEqual(kana(searchChart('shi', 'h')), ['し']);
  assert.deepEqual(kana(searchChart('si', 'h')), ['し']);
  assert.deepEqual(kana(searchChart('SHI ', 'h')), ['し']);
});

test('a partial romaji finds what it could grow into, exact first', () => {
  assert.deepEqual(kana(searchChart('sh', 'h')), ['し', 'しゃ', 'しゅ', 'しょ']);
  assert.equal(kana(searchChart('n', 'h'))[0], 'ん');
});

test('ji and zu put じ and ず before ぢ and づ', () => {
  assert.deepEqual(kana(searchChart('ji', 'h')), ['じ', 'ぢ']);
  assert.deepEqual(kana(searchChart('zu', 'h')).slice(0, 2), ['ず', 'づ']);
});

test('o finds お before を', () => {
  assert.deepEqual(kana(searchChart('o', 'h')), ['お', 'を']);
});

test('kana finds itself in its own script', () => {
  assert.deepEqual(searchChart('シ', 'h'), { script: 'k', ids: ['k:シ'] });
  assert.deepEqual(searchChart('き', 'k'), { script: 'h', ids: ['h:き'] });
});

test('nothing matches nonsense', () => {
  assert.deepEqual(searchChart('qq', 'h').ids, []);
});

test('a row key finds the row, its marked forms and its yoon', () => {
  const k = kana(searchRow('k', 'h'));
  for (const c of ['か', 'こ', 'が', 'ご', 'きゃ', 'ぎょ']) assert.ok(k.includes(c), c);
  assert.ok(!k.includes('さ'));
  assert.deepEqual(kana(searchRow('w', 'h')).sort(), ['ゐ', 'ゑ', 'わ', 'を', 'ん'].sort());
});
