// Tuning report: runs the checker over recorded handwriting and tries other
// thresholds (js/handwriting.js TUNING), one at a time.
//
//   node scripts/ink-report.mjs                 every file in tests/fixtures/ink/
//   node scripts/ink-report.mjs a.json b.json   exported recorder files
import { TUNING } from '../js/handwriting.js';
import { loadSamples, score } from './ink-score.mjs';

const samples = loadSamples(process.argv.slice(2));
if (!samples.length) {
  console.log('No samples. Record some: open the app with ?record, Export, save under tests/fixtures/ink/.');
  process.exit(0);
}

const pct = x => `${(x * 100).toFixed(1)}%`;
const base = score(samples);
console.log(`${base.n} samples, ${pct(base.rate)} meet their label\n`);
for (const [label, b] of Object.entries(base.by)) {
  console.log(`  ${label.padEnd(10)} ${String(b.met).padStart(5)}/${b.n}  ${pct(b.met / b.n)}`);
}
const right = base.by.right;
if (right && right.dist.length) {
  const d = [...right.dist].sort((a, b) => a - b);
  const at = q => d[Math.min(d.length - 1, Math.floor(d.length * q))].toFixed(3);
  console.log(`\nDistance of "right" samples: p50 ${at(0.5)}  p90 ${at(0.9)}  p99 ${at(0.99)}  (accept ${TUNING.accept})`);
}
const misread = {};
for (const m of base.misses) {
  const key = `${m.label}: ${m.k} read as ${m.got || '?'} [${m.types.join(',')}]`;
  misread[key] = (misread[key] || 0) + 1;
}
console.log('\nMost common misses:');
for (const [k, n] of Object.entries(misread).sort((a, b) => b[1] - a[1]).slice(0, 20)) console.log(`  ${String(n).padStart(3)}  ${k}`);

// The settings learners can change: Shape check, and ink smoothing (needs
// samples recorded with times).
const timed = samples.some(s => s.s[0] && s.s[0][0] && s.s[0][0][2] !== undefined);
console.log(`\nShape check x ink smoothing${timed ? '' : ' (no times recorded: smoothing has no effect)'}:`);
for (const level of ['tight', 'normal', 'loose']) {
  const row = ['off', 'light', 'strong'].map(smooth => `${smooth}: ${pct(score(samples, { level, smooth }).rate)}`);
  console.log(`  ${level.padEnd(7)} ${row.join('   ')}`);
}

// One threshold at a time; the rest stay as they are.
const SWEEP = {
  accept: [0.16, 0.18, 0.2, 0.22, 0.25, 0.28],
  tie: [0, 0.004, 0.008, 0.015, 0.025],
  reversed: [0.6, 0.65, 0.7, 0.75, 0.8],
  'small.size': [0.5, 0.55, 0.6, 0.65, 0.7],
  'small.top': [0.3, 0.35, 0.4, 0.45],
};
const set = (path, v) => {
  const [a, b] = path.split('.');
  const old = b ? TUNING[a][b] : TUNING[a];
  if (b) TUNING[a][b] = v; else TUNING[a] = v;
  return old;
};
console.log('\nSweep (share meeting labels):');
for (const [path, values] of Object.entries(SWEEP)) {
  const row = values.map(v => {
    const old = set(path, v);
    const r = score(samples).rate;
    set(path, old);
    return `${v}: ${pct(r)}`;
  });
  console.log(`  ${path.padEnd(11)} ${row.join('   ')}`);
}
