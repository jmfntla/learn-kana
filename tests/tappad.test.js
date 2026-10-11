import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, PAD_ROWS, decompose } from '../js/data.js';
import { padReach, padTiles, padSmalls, withPadMark, withPadSmall, padWaits } from '../js/tappad.js';

const kana = list => list.map(i => i.kana);

// Taps a kana out the way the pads take it: row, kana, mark, small kana.
function tap(reach, k, script) {
  const d = decompose(k);
  assert.ok(reach.rows.includes(d.row), `${k}: no ${d.row} row`);
  assert.ok(padTiles(reach, d.row, script).includes(d.root), `${k}: ${d.root.kana} not in its row`);
  let staged = d.root.kana;
  if (d.mark) staged = withPadMark(reach, staged, d.mark);
  for (const s of d.small) {
    assert.ok(padSmalls(reach, script).includes(s), `${k}: no small ${s}`);
    staged = withPadSmall(reach, staged, s);
  }
  return staged;
}

test('every drillable kana can be tapped out: row, kana, mark, small', () => {
  for (const script of ['h', 'k']) {
    const items = ITEMS.filter(i => i.script === script);
    const reach = padReach(kana(items));
    for (const i of items) assert.equal(tap(reach, i.kana, script), i.kana);
  }
});

test('pads only have chart rows: no sh, ch, ts, f, j, or yoon rows', () => {
  const reach = padReach(kana(ITEMS));
  assert.deepEqual(reach.rows, PAD_ROWS);
  assert.equal(decompose('し').row, 's');
  assert.equal(decompose('ち').row, 't');
  assert.equal(decompose('つ').row, 't');
  assert.equal(decompose('ふ').row, 'h');
  assert.equal(decompose('しゃ').row, 's');
  assert.equal(decompose('じゃ').row, 's');
  assert.equal(decompose('ん').row, 'w');
});

test('a kana waits only while a mark or small kana could follow', () => {
  const base = padReach(['か', 'し', 'す']);
  assert.equal(padWaits(base, 'し'), false);
  assert.equal(withPadMark(base, 'し', '゛'), null);

  const voiced = padReach(['し', 'じ']);
  assert.equal(padWaits(voiced, 'し'), true);
  assert.equal(withPadMark(voiced, 'し', '゛'), 'じ');
  assert.equal(padWaits(voiced, 'じ'), false);
  assert.equal(withPadMark(voiced, 'じ', '゛'), 'し');

  const yoon = padReach(['し', 'じゃ']);
  assert.equal(padWaits(yoon, 'じ'), true);
  assert.equal(withPadSmall(yoon, 'じ', 'ゃ'), 'じゃ');
  assert.equal(withPadSmall(yoon, 'し', 'ゃ'), null);
});

test('marks go on before the small kana', () => {
  const reach = padReach(['じゃ']);
  assert.equal(withPadMark(reach, 'しゃ', '゛'), null);
});

test('small tsu stands alone', () => {
  const reach = padReach(['き', 'っ']);
  assert.equal(withPadSmall(reach, '', 'っ'), 'っ');
  assert.equal(withPadSmall(reach, 'き', 'っ'), null);
  assert.deepEqual(padSmalls(reach, 'h'), ['っ']);
});

test('ん and the obsolete kana sit in the w- row', () => {
  assert.deepEqual(kana(padTiles(padReach(['わ']), 'w', 'h')), ['わ', 'を', 'ん']);
  assert.deepEqual(kana(padTiles(padReach(['ゐ']), 'w', 'h')), ['わ', 'ゐ', 'ゑ', 'を', 'ん']);
});

test('loanword sounds start from their first kana', () => {
  const reach = padReach(kana(ITEMS.filter(i => i.script === 'k')));
  assert.equal(tap(reach, 'ファ', 'k'), 'ファ');
  assert.equal(decompose('ティ').root.kana, 'テ');
  assert.equal(decompose('ヴァ').root.kana, 'ウ');
  assert.equal(decompose('ヴァ').mark, '゛');
});
