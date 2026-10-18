import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS, migrate } from '../js/store.js';

test('timer default moves old records to untimed once, independently of font', () => {
  assert.equal(DEFAULT_SETTINGS.timer, 0);
  assert.equal(DEFAULT_SETTINGS.timerOwn, 5);
  for (const settings of [{}, { timer: 8 }, { timer: 3, fontDefault: 'textbook', font: 'gothic' }]) {
    const moved = migrate(settings);
    assert.equal(moved.timer, 0);
    assert.equal(moved.timerDefault, DEFAULT_SETTINGS.timerDefault);
    const picked = { ...moved, timer: 12, timerOwn: 12 };
    assert.deepEqual(migrate(picked), picked);
  }
  assert.equal(migrate({ timer: 8, fontDefault: 'textbook', font: 'gothic' }).font, 'gothic');
});

test('order migrates to random and retired run sizes are discarded', () => {
  assert.equal(DEFAULT_SETTINGS.order, 'shuffle');
  assert.equal(migrate({ order: 'smart' }).order, 'shuffle');
  assert.equal(migrate({ order: 'chart' }).order, 'chart');
  const settings = { length: 30, lengthOwn: 40, timerOwn: 9 };
  const moved = migrate(settings);
  assert.ok(!('length' in moved));
  assert.ok(!('lengthOwn' in moved));
  assert.equal(moved.timerOwn, 9);
  assert.equal(settings.length, 30);
});

test('records without groups turn on the groups of their picked rows', () => {
  assert.deepEqual(DEFAULT_SETTINGS.groups, ['gojuon']);
  assert.deepEqual(migrate({}, { h: ['a', 'g', 'ky'], k: [] }).groups, ['gojuon', 'dakuten', 'yoon']);
  assert.deepEqual(migrate({}, { h: [], k: [] }).groups, ['gojuon']);
  assert.deepEqual(migrate({ groups: ['yoon'] }, { h: ['a'] }).groups, ['yoon']);
});
