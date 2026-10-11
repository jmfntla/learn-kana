import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS } from '../js/data.js';
import { SPELL } from '../js/spell-data.js';
import { STROKES } from '../js/strokes-data.js';
import { hasStrokes, strokeCount, strokesOf, parsePath, templatesOf, pathLength, SMALL_OF, BIG_OF } from '../js/strokes.js';

// Textbook stroke counts, typed in separately from the KanjiVG data so a bad
// regeneration shows up here (docs/research/STROKES.md).
const COUNTS = {
  あ: 3, い: 2, う: 2, え: 2, お: 3, か: 3, き: 4, く: 1, け: 3, こ: 2,
  さ: 3, し: 1, す: 2, せ: 3, そ: 1, た: 4, ち: 2, つ: 1, て: 1, と: 2,
  な: 4, に: 3, ぬ: 2, ね: 2, の: 1, は: 3, ひ: 1, ふ: 4, へ: 1, ほ: 4,
  ま: 3, み: 2, む: 3, め: 2, も: 3, や: 3, ゆ: 2, よ: 2,
  ら: 2, り: 2, る: 1, れ: 2, ろ: 1, わ: 2, を: 3, ん: 1, ゐ: 1, ゑ: 1,
  ア: 2, イ: 2, ウ: 3, エ: 3, オ: 3, カ: 2, キ: 3, ク: 2, ケ: 3, コ: 2,
  サ: 3, シ: 3, ス: 2, セ: 2, ソ: 2, タ: 3, チ: 3, ツ: 3, テ: 3, ト: 2,
  ナ: 2, ニ: 2, ヌ: 2, ネ: 4, ノ: 1, ハ: 2, ヒ: 2, フ: 1, ヘ: 1, ホ: 4,
  マ: 2, ミ: 3, ム: 2, メ: 2, モ: 3, ヤ: 2, ユ: 2, ヨ: 3,
  ラ: 2, リ: 2, ル: 2, レ: 1, ロ: 3, ワ: 2, ヲ: 3, ン: 2, ヰ: 4, ヱ: 3,
  '゛': 2, '゜': 1, ー: 1,
};

test('stroke counts match the textbook table', () => {
  for (const [c, n] of Object.entries(COUNTS)) assert.equal(strokeCount(c), n, c);
});

test('every drill kana and every Spell word can be drawn', () => {
  for (const i of ITEMS) assert.ok(hasStrokes(i.kana), i.kana);
  for (const w of SPELL) assert.ok(hasStrokes(w.kana), w.kana);
});

test('voiced kana are the root kana plus the mark, drawn last', () => {
  for (const c of Object.keys(STROKES)) {
    const parts = c.normalize('NFD');
    if (parts.length < 2) continue;
    const root = parts[0];
    const mark = parts[1] === '゙' ? 2 : 1;
    assert.equal(strokeCount(c), strokeCount(root) + mark, c);
  }
});

test('small kana have the strokes of their full-size kana', () => {
  for (const [big, small] of SMALL_OF) {
    assert.equal(strokeCount(small), strokeCount(big), small);
    assert.equal(BIG_OF.get(small), big);
  }
});

test('paths parse to points that start where the path starts', () => {
  const [d] = STROKES['く'];
  const pts = parsePath(d);
  const [, x, y] = d.match(/^M(-?[\d.]+),(-?[\d.]+)/);
  assert.deepEqual(pts[0], [Number(x), Number(y)]);
  assert.ok(pts.length > 8);
  for (const s of Object.values(STROKES).flat()) {
    for (const p of parsePath(s)) assert.ok(p.every(Number.isFinite) && p[0] > -10 && p[0] < 120 && p[1] > -10 && p[1] < 120, s);
  }
});

test('parser handles the commands KanjiVG might use', () => {
  const pts = parsePath('M10,10L20,10l0,10H40V40h-5v-5S50,50 60,60s10,10 20,20Z');
  assert.deepEqual(pts[0], [10, 10]);
  assert.deepEqual(pts[1], [20, 10]);
  assert.deepEqual(pts[2], [20, 20]);
  assert.deepEqual(pts.at(-1), [10, 10]);
});

test('direction of the strokes that tell lookalikes apart', () => {
  // シ's last stroke rises to the right; ツ's falls from the top right.
  const rise = c => { const s = strokesOf(c).at(-1); return s[0][1] - s.at(-1)[1]; };
  assert.ok(rise('シ') > 20);
  assert.ok(rise('ツ') < -20);
  assert.ok(rise('ン') > 20);
  assert.ok(rise('ソ') < -20);
  // も starts with the hooked vertical, not a horizontal.
  const [m] = strokesOf('も');
  assert.ok(Math.abs(m.at(-1)[1] - m[0][1]) > 30);
});

test('variant forms: joined き さ こ り, two-stroke そ', () => {
  const counts = c => templatesOf(c).map(t => t.strokes.length);
  assert.deepEqual(counts('き'), [4, 3]);
  assert.deepEqual(counts('ぎ'), [6, 5]);
  assert.deepEqual(counts('さ'), [3, 2]);
  assert.deepEqual(counts('こ'), [2, 1]);
  assert.deepEqual(counts('り'), [2, 1]);
  assert.deepEqual(counts('そ'), [1, 2]);
  assert.deepEqual(counts('ぞ'), [3, 4]);
  // そ splits after its short top stroke.
  const [top, rest] = templatesOf('そ')[1].strokes;
  assert.ok(pathLength(top) < 45 && pathLength(rest) > 150);
  assert.deepEqual(counts('あ'), [3]);
});

test('small kana are drawn where the checker wants them: low and left', async () => {
  const { drawnSmall, normalize } = await import('../js/handwriting.js');
  for (const [big, small] of SMALL_OF) {
    assert.ok(drawnSmall(normalize(strokesOf(small)).box), small);
    assert.ok(!drawnSmall(normalize(strokesOf(big)).box), big);
  }
});
