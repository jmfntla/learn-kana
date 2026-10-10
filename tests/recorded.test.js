// Real handwriting, recorded with ?record and saved under tests/fixtures/ink/.
// Skipped until there are samples.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSamples, score, BAR } from '../scripts/ink-score.mjs';

const samples = loadSamples();

test('recorded handwriting meets its labels', { skip: !samples.length && 'no recorded samples yet' }, () => {
  const { by, misses } = score(samples);
  for (const [label, b] of Object.entries(by)) {
    const rate = b.met / b.n;
    const shown = misses.filter(m => m.label === label).slice(0, 8).map(m => `${m.k}:${m.got}:${m.types}`).join(' ');
    assert.ok(rate >= (BAR[label] ?? BAR.right), `${label}: ${(rate * 100).toFixed(1)}% of ${b.n}. ${shown}`);
  }
});
