import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, BY_KANA } from '../js/data.js';
import { buildPool, poolFor, readingPool, grade, createSession, choicesFor, makeRng, summarize, wordsFor, confusionKey, MAX_BOX, stageFor, writeAccepts, writeMs } from '../js/engine.js';

const pool = buildPool({ h: new Set(['a', 'k']), k: new Set() });

test('buildPool picks the chosen rows only', () => {
  assert.equal(pool.length, 10);
  assert.ok(pool.every(i => i.script === 'h'));
});

test('poolFor combines enabled groups and scripts without hidden selections', () => {
  const selection = { h: new Set(['a', 'g', 'ky', 'old', 'lf']), k: new Set(['k', 'z', 'sh', 'lf']) };
  const groups = ['gojuon', 'dakuten', 'yoon'];
  const both = poolFor(selection, groups, ['h', 'k']);
  assert.equal(both.length, 26);
  assert.deepEqual(new Set(both.map(i => i.group)), new Set(groups));
  assert.deepEqual(new Set(both.map(i => i.row)), new Set(['a', 'g', 'ky', 'k', 'z', 'sh']));
  assert.equal(poolFor(selection, groups, ['h']).length, 13);
  assert.equal(poolFor(selection, groups, ['k']).length, 13);
  assert.deepEqual(poolFor(selection, [], ['h', 'k']), []);
  assert.deepEqual(poolFor(selection, groups, []), []);
  assert.deepEqual(poolFor(selection, ['loan'], ['h']), []);
  assert.equal(poolFor(selection, ['loan'], ['h', 'k']).length, 4);
  const withoutDakuten = poolFor(selection, ['gojuon', 'yoon'], ['h', 'k']);
  assert.equal(withoutDakuten.length, 16);
  assert.ok(withoutDakuten.every(i => i.group !== 'dakuten'));
  assert.deepEqual(poolFor({ h: new Set(), k: new Set() }, groups, ['h', 'k']), []);
  assert.ok(selection.h.has('old'), 'disabled groups keep their row selections');
});

test('grade: fast right answers climb, misses drop two boxes', () => {
  let s;
  for (let i = 0; i < 7; i += 1) s = grade(s, { correct: true, ms: 800 });
  assert.equal(s.box, MAX_BOX);
  s = grade(s, { correct: false, ms: 900 });
  assert.equal(s.box, MAX_BOX - 2);
  s = grade(s, { correct: true, ms: 9000 });
  assert.equal(s.box, MAX_BOX - 2, 'slow answer holds the box');
  assert.equal(s.seen, 9);
});

test('chart session covers the original set exactly once', () => {
  const cfg = { pool, order: 'chart' };
  const sess = createSession(cfg);
  assert.equal(sess.cfg, cfg);
  assert.equal(sess.total, pool.length);
  assert.equal(sess.index, 0);
  for (const expected of pool) {
    const card = sess.next();
    assert.equal(card, expected);
    sess.record(card, { correct: true, ms: 900 });
  }
  assert.equal(sess.next(), null);
  assert.equal(sess.index, pool.length);
  assert.equal(sess.history.length, pool.length);
  assert.deepEqual(sess.deck, pool);
});

test('random session shuffles the original set without duplicates', () => {
  const sess = createSession({ pool, order: 'shuffle' }, { rng: makeRng(4) });
  const got = [];
  for (let c = sess.next(); c; c = sess.next()) got.push(c.id);
  assert.deepEqual([...got].sort(), pool.map(c => c.id).sort());
  assert.notDeepEqual(got, pool.map(c => c.id));
  assert.deepEqual(sess.deck, pool, 'shuffling leaves the source deck in chart order');
});

test('misses and timeouts follow the whole set in random order', () => {
  const sess = createSession({ pool, order: 'chart' }, { rng: () => 0.8 });
  const missed = pool.slice(0, 3);
  for (const expected of pool) {
    const card = sess.next();
    assert.equal(card, expected);
    sess.record(card, { correct: !missed.includes(card), timedOut: card === pool[1], ms: 1000 });
  }
  assert.equal(sess.total, pool.length + missed.length);
  const repeats = [];
  for (let c = sess.next(); c; c = sess.next()) {
    repeats.push(c);
    sess.record(c, { correct: true, ms: 900 });
  }
  assert.deepEqual(repeats, [...missed].reverse());
  assert.equal(sess.index, sess.total);
});

test('a missed repeat requeues and grows the total until correct', () => {
  const sess = createSession({ pool: [pool[0]] });
  assert.equal(sess.total, 1);
  for (let i = 1; i <= 3; i += 1) {
    const card = sess.next();
    assert.equal(card, pool[0]);
    sess.record(card, { correct: false, ms: 1000 });
    assert.equal(sess.total, i + 1);
  }
  sess.record(sess.next(), { correct: true, ms: 900 });
  assert.equal(sess.next(), null);
  assert.equal(sess.total, 4);
  assert.equal(sess.history.length, 4);
});

test('repeats avoid consecutive duplicates when another card is queued', () => {
  const sess = createSession({ pool: pool.slice(0, 3), order: 'chart' }, { rng: () => 0.99 });
  for (let i = 0; i < 3; i += 1) sess.record(sess.next(), { correct: false });
  let last = pool[2];
  for (let i = 0; i < 6; i += 1) {
    const card = sess.next();
    assert.notEqual(card.id, last.id);
    sess.record(card, { correct: i >= 3 });
    last = card;
  }
  assert.equal(sess.next(), null);
});

test('passes cover each deck before repeats and shuffle each pass', () => {
  const deck = pool.slice(0, 2);
  const sess = createSession({ deck, passes: 4 }, { rng: makeRng(9) });
  assert.equal(sess.total, 8);
  let last = null;
  for (let pass = 0; pass < 4; pass += 1) {
    const got = [];
    for (let i = 0; i < deck.length; i += 1) {
      const card = sess.next();
      assert.notEqual(card.id, last);
      got.push(card.id);
      sess.record(card, { correct: pass !== 0 });
      last = card.id;
    }
    assert.deepEqual(got.sort(), deck.map(c => c.id).sort());
  }
  assert.equal(sess.total, 10);
  for (let c = sess.next(); c; c = sess.next()) sess.record(c, { correct: true });
  assert.equal(sess.index, 10);
  assert.equal(createSession({ deck, passes: 100 }).total, 20);
  assert.equal(createSession({ deck, passes: 0 }).total, 2);
});

test('prepared Words and Spell decks and Write pools cover the whole set', () => {
  for (const mode of ['words', 'spell', 'write']) {
    const cfg = mode === 'write' ? { mode, pool } : { mode, deck: pool };
    const sess = createSession(cfg, { rng: makeRng(4) });
    const got = [];
    for (let c = sess.next(); c; c = sess.next()) {
      got.push(c.id);
      sess.record(c, { correct: true });
    }
    assert.deepEqual(got.sort(), pool.map(c => c.id).sort());
  }
  assert.throws(() => createSession({ pool: [] }), /empty pool/);
});

test('choices: four unique readings including the answer, lookalikes first', () => {
  const all = ITEMS.filter(i => i.script === 'k' && i.group === 'gojuon');
  const shi = BY_KANA.get('シ');
  for (let s = 1; s < 30; s += 1) {
    const ch = choicesFor(shi, all, 4, makeRng(s));
    assert.equal(ch.length, 4);
    assert.ok(ch.includes(shi));
    assert.equal(new Set(ch.map(c => c.romaji)).size, 4);
  }
  const hits = Array.from({ length: 30 }, (_, s) => choicesFor(shi, all, 4, makeRng(s + 1))).filter(c => c.some(x => x.kana === 'ツ')).length;
  assert.ok(hits > 25, 'ツ should almost always be offered against シ');
});

test('words session only uses words made of selected kana when enough exist', () => {
  const big = buildPool({ h: new Set(['a', 'k', 's', 't', 'n', 'h', 'm', 'y', 'r', 'w', 'nn']), k: new Set() });
  const { words, exact } = wordsFor(big);
  assert.ok(exact);
  assert.ok(words.length >= 6);
});

test('summarize counts accuracy, best streak and unique misses', () => {
  const h = [
    { id: 'a', correct: true, ms: 500 }, { id: 'b', correct: true, ms: 700 },
    { id: 'c', correct: false, ms: 900 }, { id: 'c', correct: false, ms: 900 }, { id: 'd', correct: true, ms: 600 },
  ];
  const s = summarize(h);
  assert.equal(s.right, 3);
  assert.equal(s.best, 2);
  assert.equal(s.missed.length, 1);
  assert.equal(Math.round(s.avg), 600);
});

test('confusion key ignores order', () => {
  assert.equal(confusionKey('ぬ', 'め'), confusionKey('め', 'ぬ'));
});

test('write stage follows the writing level', () => {
  assert.equal(stageFor(undefined), 'trace');
  assert.equal(stageFor({ box: 0 }), 'trace');
  assert.equal(stageFor({ box: 1 }), 'guided');
  assert.equal(stageFor({ box: 2 }), 'guided');
  assert.equal(stageFor({ box: 3 }), 'recall');
  assert.equal(stageFor({ box: MAX_BOX }), 'recall');
});

test('write: kana that answer the same prompt', () => {
  const by = k => BY_KANA.get(k);
  assert.deepEqual(writeAccepts(by('ぢ'), 'romaji'), ['じ']);
  assert.deepEqual(writeAccepts(by('ず'), 'romaji'), ['づ']);
  assert.deepEqual(writeAccepts(by('か'), 'romaji'), []);
  assert.ok(writeAccepts(by('を'), 'sound').includes('お'));
  assert.ok(!writeAccepts(by('を'), 'romaji').includes('お'));
  assert.deepEqual(writeAccepts(by('ぢ'), 'twin'), []);
});

test('a reading prompt means the usual kana: ぢ and づ sit out', () => {
  const by = k => BY_KANA.get(k);
  const pool = ['じ', 'ぢ', 'ず', 'づ', 'だ', 'ぢゃ', 'じゃ', 'ヂ', 'ジ'].map(by);
  assert.deepEqual(readingPool(pool).map(i => i.kana), ['じ', 'ず', 'だ', 'じゃ', 'ジ']);
  assert.equal(by('ぢ').usual, 'じ');
  assert.equal(by('ヅ').usual, 'ズ');
  assert.equal(by('ぢょ').usual, 'じょ');
  assert.equal(by('で').usual, undefined);
});

test('write time is judged per stroke', () => {
  assert.ok(writeMs(4000, 4) < writeMs(4000, 1));
  assert.equal(writeMs(2400, 1), 2500);
});
