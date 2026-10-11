// The published site holds only what visitors load (scripts/site.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { siteFiles } from '../scripts/site.mjs';

test('the site ships the app and everything it loads', () => {
  const files = siteFiles();
  for (const f of ['index.html', 'sw.js', 'manifest.webmanifest', 'css/app.css', 'js/app.js', 'icons/icon-512.png']) {
    assert.ok(files.includes(f), f);
  }
});

test('no dev files on the site', () => {
  const dev = /^(docs|tests|scripts|dist|node_modules|\.github|\.claude)\/|\.md$|^package(-lock)?\.json$|^LICENSE$|^js\/recorder\.js$/;
  assert.deepEqual(siteFiles().filter(f => dev.test(f)), []);
});
