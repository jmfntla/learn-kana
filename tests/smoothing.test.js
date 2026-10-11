import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SMOOTHING, createFilter, smoothStroke, curvePath } from '../js/smoothing.js';
import { evaluate } from '../js/handwriting.js';
import { strokesOf, BIG_OF } from '../js/strokes.js';
import { ITEMS } from '../js/data.js';
import { penStroke, deviation, roughness } from './pen-sim.js';
import { synth, makeRng } from './ink-synth.js';

const PEN = { hz: 120, jitter: 0.35, tremor: 0.4 };
const FINGER = { hz: 60, jitter: 0.8, tremor: 0.8 };
const sample = [...'あきすそなぬふもゆるをんアシツネヲ'].flatMap(c => strokesOf(c));

function measure(level, device) {
  const rng = makeRng(3);
  let rough = 0;
  let max = 0;
  for (const s of sample) {
    const { noisy, clean } = penStroke(s, rng, device);
    const out = smoothStroke(noisy, SMOOTHING[level]);
    rough += roughness(out);
    max = Math.max(max, deviation(out, clean).max);
  }
  return { rough: rough / sample.length, max };
}

test('Off leaves the stroke as drawn', () => {
  const pts = [[1, 2, 0], [3, 4, 8], [5, 7, 16]];
  assert.deepEqual(smoothStroke(pts, SMOOTHING.off), [[1, 2], [3, 4], [5, 7]]);
  // Older recordings have no times: nothing to smooth by.
  assert.deepEqual(smoothStroke([[1, 2], [3, 4], [5, 7]], SMOOTHING.light), [[1, 2], [3, 4], [5, 7]]);
});

test('a stroke starts and ends exactly where the pen did', () => {
  const rng = makeRng(1);
  for (const s of sample.slice(0, 10)) {
    const { noisy } = penStroke(s, rng, FINGER);
    for (const level of ['light', 'strong']) {
      const out = smoothStroke(noisy, SMOOTHING[level]);
      assert.deepEqual(out[0], noisy[0].slice(0, 2));
      assert.deepEqual(out.at(-1), noisy.at(-1).slice(0, 2));
    }
  }
});

test('Light takes out most of the jitter and keeps the shape', () => {
  for (const [device, corner] of [[PEN, 2.5], [FINGER, 3.5]]) {
    const raw = measure('off', device);
    const light = measure('light', device);
    const strong = measure('strong', device);
    assert.ok(light.rough < raw.rough * 0.6, `light ${light.rough} vs raw ${raw.rough}`);
    assert.ok(strong.rough < light.rough, 'Strong is smoother than Light');
    assert.ok(light.max < corner, `light moves the line ${light.max} units at most`);
  }
});

test('uneven and repeated timestamps do not break it', () => {
  const f = createFilter(SMOOTHING.strong);
  const out = [[10, 10, 0], [11, 10, 0], [12, 11, 3], [20, 15, 40], [21, 15, 41]].map(p => f.push(p, p[2]));
  for (const p of out) assert.ok(p.every(Number.isFinite));
});

test('smoothed input grades at least as well as raw', () => {
  const chars = [...new Set(ITEMS.flatMap(i => [...i.kana]))];
  const rate = level => {
    const rng = makeRng(4);
    let ok = 0;
    for (const c of chars) {
      const drawn = synth(c, rng, { quarter: BIG_OF.has(c) }).map(s => smoothStroke(penStroke(s, rng, { hz: 60, jitter: 1.4, tremor: 1.4 }).noisy, SMOOTHING[level]));
      if (evaluate(drawn, c).ok) ok += 1;
    }
    return ok / chars.length;
  };
  assert.ok(rate('light') >= rate('off'));
});

test('ink is drawn as curves through its points', () => {
  const d = curvePath([[0, 0], [10, 0], [10, 10], [20, 10]]);
  assert.ok(d.startsWith('M0,0Q'));
  assert.ok(d.endsWith('L20,10'));
  assert.equal(curvePath([[5, 5]]), 'M5,5l0.1,0');
});
