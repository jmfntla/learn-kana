import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, WORDS, BY_KANA, rowsForScript } from '../js/data.js';
import { wordSpellings } from '../js/romaji.js';

test('every kana appears once per script', () => {
  const seen = new Set();
  for (const i of ITEMS) {
    assert.ok(!seen.has(i.id), `duplicate ${i.id}`);
    seen.add(i.id);
  }
});

test('base sets have 46 kana each', () => {
  for (const s of ['h', 'k']) {
    assert.equal(ITEMS.filter(i => i.script === s && i.group === 'gojuon').length, 46);
  }
});

test('dakuten and handakuten cover 25 kana per script', () => {
  for (const s of ['h', 'k']) {
    assert.equal(ITEMS.filter(i => i.script === s && i.group === 'dakuten').length, 25);
  }
});

test('hiragana and katakana yoon match row for row', () => {
  for (const g of ['yoon', 'yoon-d']) {
    const h = ITEMS.filter(i => i.script === 'h' && i.group === g).map(i => i.romaji);
    const k = ITEMS.filter(i => i.script === 'k' && i.group === g).map(i => i.romaji);
    assert.deepEqual(h, k);
  }
});

test('script field matches the actual code points', () => {
  for (const i of ITEMS) {
    const c = i.kana.codePointAt(0);
    if (i.script === 'h') assert.ok(c >= 0x3041 && c <= 0x309f, i.kana);
    else assert.ok(c >= 0x30a0 && c <= 0x30ff, i.kana);
  }
});

test('extended rows exist only where the script has them', () => {
  assert.ok(rowsForScript('k').includes('f'));
  assert.ok(!rowsForScript('h').includes('f'));
  assert.ok(rowsForScript('h').includes('v')); // ゔ
});

test('every word tokenizes into known kana and reads as its own romaji', () => {
  for (const [w, r] of WORDS) {
    assert.ok(wordSpellings(w).includes(r), `${w} should accept ${r}`);
  }
});

test('lookup by kana works for digraphs', () => {
  assert.equal(BY_KANA.get('きゃ').romaji, 'kya');
  assert.equal(BY_KANA.get('ティ').romaji, 'ti');
});
