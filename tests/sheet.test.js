import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPool, stepLength, LENGTH_MIN, LENGTH_MAX } from '../js/engine.js';
import { createSheet, sheetPages, traceCount, cellStage, lineResult } from '../js/sheet.js';

const pool = buildPool({ h: new Set(['a', 'k']), k: new Set(['a']) });

test('sheet: one page per row, kana in chart order', () => {
  const pages = sheetPages(pool);
  assert.deepEqual(pages.map(p => p.key), ['h:a', 'h:k', 'k:a']);
  assert.equal(pages[1].items.map(i => i.kana).join(''), 'かきくけこ');
});

test('sheet: every kana once, misses do not come back', () => {
  const sheet = createSheet(pool, { reps: 5 });
  const seen = [];
  for (let c = sheet.next(); c; c = sheet.next()) {
    seen.push(c.kana);
    sheet.record(c, { correct: false, ms: 1000 });
  }
  assert.equal(seen.length, 15);
  assert.equal(new Set(seen).size, 15);
  assert.equal(sheet.total, 15);
  assert.equal(sheet.pageOf(sheet.deck[6]).key, 'h:k');
});

test('sheet: guide decides how many boxes are traced', () => {
  assert.equal(traceCount(3, 'fade'), 1);
  assert.equal(traceCount(5, 'fade'), 2);
  assert.equal(traceCount(8, 'trace'), 8);
  assert.equal(traceCount(8, 'blank'), 0);
  assert.deepEqual([0, 1, 2, 3, 4].map(i => cellStage(i, 5, 'fade')), ['trace', 'trace', 'recall', 'recall', 'recall']);
});

test('sheet: a line is right only if every box is', () => {
  assert.equal(lineResult([{ ok: true }, { ok: true }]).correct, true);
  const r = lineResult([{ ok: true }, { ok: false, types: ['order'] }, { ok: false, types: ['order', 'shape'] }]);
  assert.equal(r.correct, false);
  assert.equal(r.missed, 2);
  assert.deepEqual(r.types, ['order', 'shape']);
  assert.equal(lineResult([]).correct, false);
});

test('cards stepper: fine steps when short, round numbers when long', () => {
  assert.equal(stepLength(1, -1), LENGTH_MIN);
  assert.equal(stepLength(7, 1), 8);
  assert.equal(stepLength(19, 1), 20);
  assert.equal(stepLength(20, 1), 25);
  assert.equal(stepLength(20, -1), 19);
  assert.equal(stepLength(23, 1), 25);
  assert.equal(stepLength(23, -1), 20);
  assert.equal(stepLength(100, 1), 110);
  assert.equal(stepLength(100, -1), 95);
  assert.equal(stepLength(LENGTH_MAX, 1), LENGTH_MAX);
});

test('font default: records on the old gothic default move to textbook once', async () => {
  const { migrate, DEFAULT_SETTINGS } = await import('../js/store.js');
  assert.equal(DEFAULT_SETTINGS.font, 'textbook');
  assert.equal(migrate({ font: 'gothic' }).font, 'textbook');
  assert.equal(migrate({ font: 'mincho' }).font, 'mincho');
  assert.equal(migrate({}).font, 'textbook');
  // After the move, gothic picked again is kept.
  assert.equal(migrate({ font: 'gothic', fontDefault: 'textbook' }).font, 'gothic');
});
