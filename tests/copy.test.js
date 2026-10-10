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
