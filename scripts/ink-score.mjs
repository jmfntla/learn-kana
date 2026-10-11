// Scores recorded handwriting against its labels (see js/recorder.js).
// Shared by scripts/ink-report.mjs and tests/recorded.test.js.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { evaluate } from '../js/handwriting.js';
import { SMOOTHING, smoothStroke } from '../js/smoothing.js';

export const FIXTURES = new URL('../tests/fixtures/ink/', import.meta.url);

export function loadSamples(files) {
  const list = files && files.length ? files
    : existsSync(FIXTURES) ? readdirSync(FIXTURES).filter(f => f.endsWith('.json')).map(f => join(FIXTURES.pathname, f)) : [];
  return list.flatMap(f => {
    const data = JSON.parse(readFileSync(f, 'utf8'));
    return (data.samples || []).map(s => ({ ...s, file: f }));
  });
}

// What each label promises about the checker's verdict.
export const MEETS = {
  right: r => r.ok,
  order: r => r.types.includes('order'),
  direction: r => r.types.includes('direction'),
  other: (r, s) => !r.ok && r.got !== s.k,
  shape: r => !r.ok && r.types.includes('shape'), // the kana, with a stroke missing, extra or split
};

// Required share of samples meeting their label, per label.
export const BAR = { right: 0.95, order: 0.85, direction: 0.85, other: 0.9, shape: 0.85 };

// level: Shape check (loose | normal | tight); smooth: ink smoothing applied
// to the raw strokes first (only samples recorded with times).
export function score(samples, { level = 'normal', smooth = 'off' } = {}) {
  const by = {};
  const misses = [];
  for (const s of samples) {
    const strokes = s.s.map(st => smoothStroke(st, SMOOTHING[smooth]));
    const r = evaluate(strokes, s.k, { level });
    const ok = (MEETS[s.label] || MEETS.right)(r, s);
    const b = by[s.label] || (by[s.label] = { n: 0, met: 0, dist: [] });
    b.n += 1;
    if (ok) b.met += 1;
    if (s.label === 'right') b.dist.push(r.dist);
    if (!ok) misses.push({ k: s.k, label: s.label, got: r.got, types: r.types, dist: r.dist });
  }
  const n = samples.length;
  const met = Object.values(by).reduce((a, b) => a + b.met, 0);
  return { n, met, rate: n ? met / n : 0, by, misses };
}
