// Enforces Rule 1 in CLAUDE.md: show, don't tell.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TOPICS, MODES } from '../js/help.js';

const words = html => html.replace(/<[^>]+>/g, ' ').replace(/&\w+;/g, ' ').trim().split(/\s+/).filter(Boolean).length;

test('help and tutorial lines are 7 words or fewer', () => {
  for (const [id, t] of Object.entries(TOPICS)) {
    for (const [, line] of t.steps) assert.ok(words(line) <= 7, `${id}: "${line}" (${words(line)} words)`);
  }
});

test('drill card descriptions are 6 words or fewer', () => {
  for (const m of MODES) assert.ok(words(m.line) <= 6, `${m.name}: "${m.line}"`);
});

test('no sentence-style empty states in the app', () => {
  const src = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8') + readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(!src.includes('empty-note'), 'use a dimmed sample (.sample) instead of an empty-note sentence');
});

test('no paragraphs in the app markup', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const paras = [...html.matchAll(/<p[\s>][\s\S]*?<\/p>/g)].map(m => m[0]).filter(p => words(p) > 7);
  assert.deepEqual(paras, []);
});

test('empty-state dimming never lands on buttons', () => {
  // .sample disables pointer events; it must not share a name with a button class.
  const css = readFileSync(new URL('../css/app.css', import.meta.url), 'utf8');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8') + readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.ok(/\.sample\s*\{[^}]*pointer-events:\s*none/.test(css));
  assert.ok(!/<button[^>]*class="[^"]*\bsample\b/.test(html), 'a button carries the .sample class');
});

test('no arrow characters anywhere users or readers see', () => {
  // Arrows are banned (CLAUDE.md, rule 1). CLAUDE.md itself names them to define the rule.
  const files = ['index.html', 'js/app.js', 'js/help.js', 'js/data.js', 'js/spell-data.js', 'js/words-data.js', 'js/romaji.js', 'js/ime.js', 'js/tappad.js', 'js/engine.js', 'js/mistakes.js', 'js/strokes.js', 'js/stroke-svg.js', 'js/handwriting.js', 'js/smoothing.js', 'js/ink.js', 'js/recorder.js', 'js/search.js', 'js/sheet.js', 'css/app.css', 'README.md', 'docs/SPEC.md', 'docs/PLAN.md', 'docs/research/KANA-USAGE.md', 'docs/research/STROKES.md', 'docs/research/REFERENCE.md', 'docs/research/styles.html'];
  const banned = /→|←|⇄|⇒|&rarr;|&larr;|&harr;|&#8592;|&#8594;|\\u2192|\\u2190|[^<!-]->(?!\s*$)/;
  for (const f of files) {
    const src = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
    src.split('\n').forEach((line, i) => {
      // JS arrow functions (=>) are code, not arrows shown to anyone.
      const visible = line.replace(/=>/g, '');
      assert.ok(!banned.test(visible), `${f}:${i + 1}: ${line.trim().slice(0, 80)}`);
    });
  }
  for (const [id, t] of Object.entries(TOPICS)) {
    assert.ok(!/→|←|&rarr;|&#8592;/.test(t.title + t.steps.flat().join(' ')), id);
  }
});
