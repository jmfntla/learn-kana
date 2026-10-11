import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS } from '../js/data.js';
import { evaluate, grade, checkStroke, drawnSmall, normalize } from '../js/handwriting.js';
import { strokesOf, templatesOf, BIG_OF } from '../js/strokes.js';
import { synth, swap, flip, makeRng } from './ink-synth.js';

const drill = [...new Set(ITEMS.flatMap(i => [...i.kana]))];
const draw = (c, rng, opts = {}) => synth(c, rng, { quarter: BIG_OF.has(c), ...opts });

test('reads every drill kana written the right way', () => {
  const rng = makeRng(1);
  let ok = 0;
  const slips = [];
  for (const c of drill) {
    for (let k = 0; k < 3; k += 1) {
      const r = evaluate(draw(c, rng), c);
      if (r.ok) ok += 1;
      else slips.push(`${c}:${r.got}:${r.types}`);
    }
  }
  const rate = ok / (drill.length * 3);
  assert.ok(rate >= 0.98, `${(rate * 100).toFixed(1)}% ${slips.join(' ')}`);
});

test('stroke order: two strokes swapped is an order slip', () => {
  const rng = makeRng(2);
  for (const [c, a, b] of [['あ', 0, 1], ['も', 0, 1], ['や', 0, 1], ['ふ', 2, 3], ['か', 0, 1], ['ヒ', 0, 1], ['チ', 0, 1], ['メ', 0, 1], ['ヲ', 1, 2], ['ネ', 1, 2], ['き', 1, 2], ['た', 2, 3]]) {
    const r = evaluate(synth(swap(strokesOf(c), a, b), rng), c);
    assert.equal(r.got, c, c);
    assert.ok(r.types.includes('order'), `${c}: ${r.types}`);
    assert.ok(!r.ok);
  }
});

test('direction: a long stroke drawn backwards is a direction slip', () => {
  const rng = makeRng(3);
  for (const [c, k] of [['し', 0], ['く', 0], ['ノ', 0], ['シ', 2], ['ツ', 2], ['ン', 1], ['ソ', 1], ['も', 0], ['へ', 0], ['い', 1]]) {
    const r = evaluate(synth(flip(strokesOf(c), k), rng), c);
    assert.ok(r.types.includes('direction'), `${c}${k}: ${r.got} ${r.types}`);
  }
});

test('not graded: which way ゜ goes round, which ゛ tick comes first', () => {
  const rng = makeRng(4);
  const pa = strokesOf('ぱ');
  assert.ok(evaluate(synth(flip(pa, pa.length - 1), rng), 'ぱ').ok);
  const ga = strokesOf('が');
  assert.ok(evaluate(synth(swap(ga, 3, 4), rng), 'が').ok);
});

test('variant forms count as correct', () => {
  const rng = makeRng(5);
  for (const c of ['き', 'さ', 'こ', 'り', 'そ', 'ぎ', 'ざ', 'ぞ']) {
    for (let k = 0; k < 3; k += 1) {
      const r = evaluate(synth(templatesOf(c)[1].strokes, rng), c);
      assert.ok(r.ok, `${c}: ${r.got} ${r.types}`);
    }
  }
});

test('a lookalike is read as what it is', () => {
  const rng = makeRng(6);
  for (const [drawn, want] of [['ぬ', 'め'], ['め', 'ぬ'], ['シ', 'ツ'], ['ツ', 'シ'], ['ソ', 'ン'], ['ン', 'ソ'], ['は', 'ほ'], ['ほ', 'は'], ['る', 'ろ'], ['ク', 'タ'], ['チ', 'テ'], ['ね', 'れ'], ['さ', 'ち'], ['き', 'さ']]) {
    for (let k = 0; k < 3; k += 1) {
      const r = evaluate(synth(drawn, rng), want);
      assert.equal(r.got, drawn, `${drawn} for ${want}`);
      assert.deepEqual(r.types, ['lookalike'], `${drawn} for ${want}`);
    }
  }
});

test('marks, size and script are named', () => {
  const rng = makeRng(7);
  const one = (drawn, want, opts) => evaluate(synth(drawn, rng, opts), want);
  assert.deepEqual(one('か', 'が').types, ['dakuten']);
  assert.deepEqual(one('が', 'か').types, ['dakuten']);
  assert.deepEqual(one('ぱ', 'ば').types, ['dakuten']);
  assert.deepEqual(one('あ', 'ア').types, ['script']);
  // Small kana are written small, low in the box; size alone tells ゃ from や.
  assert.ok(one('ゃ', 'ゃ', { quarter: true }).ok);
  const big = one('や', 'ゃ');
  assert.equal(big.got, 'や');
  assert.deepEqual(big.types, ['small']);
  const small = one('ゃ', 'や', { quarter: true });
  assert.equal(small.got, 'ゃ');
  assert.deepEqual(small.types, ['small']);
});

test('small means low, left and little', () => {
  const box = s => normalize(s).box;
  const rng = makeRng(8);
  for (const c of ['ツ', 'エ', 'よ', 'ニ', 'つ']) assert.ok(!drawnSmall(box(synth(c, rng))), c);
  for (const c of ['っ', 'ャ', 'ょ', 'ェ']) assert.ok(drawnSmall(box(synth(c, rng, { quarter: true }))), c);
});

test('nothing drawn, or a scribble, is a shape miss', () => {
  assert.deepEqual(evaluate([], 'あ').types, ['shape']);
  const scribble = [[[10, 10], [100, 100], [10, 100], [100, 10], [50, 5], [50, 105]]];
  const r = evaluate(scribble, 'の');
  assert.ok(!r.ok);
  assert.deepEqual(r.types.length, 1);
});

test('an extra or missing stroke is a shape miss', () => {
  const rng = makeRng(9);
  const extra = [...strokesOf('け'), [[20, 95], [40, 96]]];
  assert.ok(evaluate(synth(extra, rng), 'け').types.includes('shape'));
});

test('grade: one box per kana; Shape only lets order slips pass', () => {
  const rng = makeRng(10);
  const kya = [synth('き', rng), synth('ゃ', rng, { quarter: true })];
  const g = grade(kya, 'きゃ');
  assert.ok(g.correct, g.types.join());
  assert.equal(g.given, 'きゃ');
  const slip = [synth(swap(strokesOf('き'), 0, 1), rng), synth('ゃ', rng, { quarter: true })];
  assert.deepEqual(grade(slip, 'きゃ').types, ['order']);
  assert.ok(!grade(slip, 'きゃ').correct);
  assert.ok(grade(slip, 'きゃ', { strict: false }).correct);
  // ぢ for "ji": じ also counts when the prompt allows it.
  assert.ok(grade([synth('じ', rng)], 'ぢ', { accept: ['じ'] }).correct);
});

test('live check: stroke by stroke, backwards and early strokes refused', () => {
  const rng = makeRng(11);
  let ok = 0;
  let n = 0;
  for (const c of drill) {
    const S = strokesOf(c);
    synth(c, rng).forEach((u, i) => { n += 1; if (checkStroke(u, S, i, { leniency: 1.25 }).ok) ok += 1; });
  }
  assert.ok(ok / n >= 0.98, `${ok}/${n}`);
  const shi = strokesOf('し');
  assert.deepEqual(checkStroke([...shi[0]].reverse(), shi, 0), { ok: false, reversed: true });
  const ka = strokesOf('か');
  assert.equal(checkStroke(ka[1], ka, 0).early, 1);
  const pa = strokesOf('ぱ');
  assert.ok(checkStroke([...pa.at(-1)].reverse(), pa, pa.length - 1).ok);
});

test('fast enough to grade on a phone', () => {
  const rng = makeRng(12);
  const samples = ['あ', 'ほ', 'ぼ', 'ネ', 'ヴ'].map(c => [c, synth(c, rng)]);
  const t = performance.now();
  for (let k = 0; k < 4; k += 1) for (const [c, s] of samples) evaluate(s, c);
  assert.ok((performance.now() - t) / 20 < 15, 'over 15 ms per box');
});

test('a stroke lifted at its corner is read as the kana, with a shape slip', () => {
  const rng = makeRng(13);
  // ア's first stroke, drawn as two: across, then down to the left.
  const [first, second] = strokesOf('ア');
  const corner = first.reduce((best, p, i) => (p[0] > first[best][0] ? i : best), 0);
  const split = [first.slice(0, corner + 1), first.slice(corner), second];
  const r = evaluate(synth(split, rng), 'ア');
  assert.equal(r.got, 'ア');
  assert.ok(r.types.includes('shape'));
  assert.deepEqual(r.split, [0, 1]);
});

test('marks are judged by kind, not by exactly where they sit', () => {
  const rng = makeRng(14);
  // ゛ drawn well up and out to the right of the kana.
  const ba = strokesOf('バ').map((s, i) => (i >= 2 ? s.map(([x, y]) => [x + 6, y - 14]) : s));
  assert.ok(evaluate(synth(ba, rng), 'バ').ok);
  // The right body with the wrong mark is still a dakuten slip.
  const pa = strokesOf('パ');
  assert.deepEqual(evaluate(synth(pa, rng), 'バ').types, ['dakuten']);
  // お ends in a short stroke up and to the right; it is not a mark.
  assert.ok(evaluate(synth('お', rng), 'お').ok);
  assert.ok(evaluate(synth('む', rng), 'む').ok);
});

test('Shape check: Loose forgives more, Tight less, lookalikes still caught', async () => {
  const { checkStroke: check } = await import('../js/handwriting.js');
  const chars = [...new Set(ITEMS.flatMap(i => [...i.kana]))];
  const rate = level => {
    const rng = makeRng(15);
    let ok = 0;
    for (const c of chars) if (evaluate(synth(c, rng, { mess: 2.2, quarter: BIG_OF.has(c) }), c, { level }).ok) ok += 1;
    return ok / chars.length;
  };
  const [tight, normal, loose] = ['tight', 'normal', 'loose'].map(rate);
  assert.ok(tight < normal && normal < loose, `${tight} ${normal} ${loose}`);
  const rng = makeRng(16);
  for (const [drawn, want] of [['ぬ', 'め'], ['シ', 'ツ'], ['ソ', 'ン'], ['は', 'ほ'], ['る', 'ろ'], ['か', 'が']]) {
    assert.ok(!evaluate(synth(drawn, rng), want, { level: 'loose' }).ok, `${drawn} for ${want}`);
  }
  // Trace and Guided: Loose lets a stroke stray further.
  const [first] = strokesOf('く');
  const off = first.map(([x, y]) => [x + 17, y]);
  assert.ok(!check(off, strokesOf('く'), 0).ok);
  assert.ok(check(off, strokesOf('く'), 0, { level: 'loose' }).ok);
});
