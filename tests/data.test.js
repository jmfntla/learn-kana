import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, WORDS, BY_KANA, rowsForScript, MARKED_ROWS, markRoot, withMark } from '../js/data.js';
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

test('loanword combinations match 外来語の表記: 13 in Table 1, 20 in Table 2, katakana only', () => {
  const t1 = ITEMS.filter(i => i.group === 'loan');
  const t2 = ITEMS.filter(i => i.group === 'loan2');
  assert.deepEqual(t1.map(i => i.kana).sort(), ['シェ', 'ジェ', 'チェ', 'ツァ', 'ツェ', 'ツォ', 'ティ', 'ディ', 'ファ', 'フィ', 'フェ', 'フォ', 'デュ'].sort());
  assert.deepEqual(t2.map(i => i.kana).sort(), ['イェ', 'ウィ', 'ウェ', 'ウォ', 'クァ', 'クィ', 'クェ', 'クォ', 'グァ', 'ツィ', 'トゥ', 'ドゥ', 'ヴァ', 'ヴィ', 'ヴ', 'ヴェ', 'ヴォ', 'テュ', 'フュ', 'ヴュ'].sort());
  assert.ok([...t1, ...t2].every(i => i.script === 'k'));
});

test('small kana are not drill items, and ヵ/ヶ are not kana', () => {
  const small = 'ぁぃぅぇぉゃゅょっゎァィゥェォャュョッヮ';
  assert.ok(!ITEMS.some(i => small.includes(i.kana)));
  assert.ok(!ITEMS.some(i => i.kana === 'ヵ' || i.kana === 'ヶ'));
  assert.ok(!ITEMS.some(i => i.kana === 'ゔ'), 'hiragana ゔ is too rare to drill');
});

test('obsolete kana accept their modern readings', () => {
  assert.ok(BY_KANA.get('ゐ').accept.includes('i'));
  assert.ok(BY_KANA.get('ヱ').accept.includes('e'));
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

test('voiced kana are their root kana plus a mark', () => {
  const cases = [['べ', 'へ', '゛'], ['ぺ', 'へ', '゜'], ['ガ', 'カ', '゛'], ['ぢ', 'ち', '゛'], ['じょ', 'しょ', '゛'], ['ピャ', 'ヒャ', '゜']];
  for (const [kana, root, mark] of cases) {
    const got = markRoot(BY_KANA.get(kana));
    assert.equal(got.root.kana, root, kana);
    assert.equal(got.mark, mark, kana);
    assert.equal(withMark(BY_KANA.get(root), mark).kana, kana);
  }
  assert.equal(markRoot(BY_KANA.get('な')).mark, null);
  assert.equal(withMark(BY_KANA.get('か'), '゜'), null);
  assert.equal(withMark(BY_KANA.get('な'), '゛'), null);
});

test('every voiced row maps back to a root with the same shape', () => {
  for (const i of ITEMS.filter(x => MARKED_ROWS[x.row])) {
    const { root, mark } = markRoot(i);
    assert.ok(root, `${i.kana} has no root`);
    assert.equal(withMark(root, mark).id, i.id);
  }
});
