// Builds site/: only what a visitor's browser loads, copied as is. Docs,
// tests, scripts, CLAUDE.md, the README and the handwriting recorder never
// ship. The list is the service worker's SHELL (the app's own inventory) plus
// sw.js and the manifest icons, so a file has to be cached offline to ship.
import { readFileSync, cpSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, ROOT), 'utf8');

export function siteFiles() {
  const shell = read('sw.js').match(/const SHELL = \[([\s\S]*?)\];/)[1]
    .match(/'([^']+)'/g).map(s => s.slice(1, -1)).filter(f => f !== './');
  const icons = JSON.parse(read('manifest.webmanifest')).icons.map(i => i.src);
  const files = [...new Set(['sw.js', ...shell, ...icons])].sort();

  // Everything the page and its modules load must ship too.
  const missing = [];
  for (const [, ref] of read('index.html').matchAll(/(?:href|src)="([^"#:]+)"/g)) {
    if (!files.includes(ref)) missing.push(`index.html loads ${ref}`);
  }
  for (const f of files.filter(f => /^js\/.*\.js$/.test(f))) {
    for (const [, dep] of read(f).matchAll(/^import [^;]*? from '\.\/([\w-]+\.js)';$/gm)) {
      if (!files.includes(`js/${dep}`)) missing.push(`${f} imports js/${dep}`);
    }
  }
  if (missing.length) throw new Error(`Not in the sw.js SHELL:\n${missing.join('\n')}`);
  for (const f of files) if (!existsSync(new URL(f, ROOT))) throw new Error(`${f} is listed but does not exist`);
  return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = new URL('site/', ROOT);
  rmSync(out, { recursive: true, force: true });
  const files = siteFiles();
  for (const f of files) {
    const to = new URL(f, out);
    mkdirSync(dirname(fileURLToPath(to)), { recursive: true });
    cpSync(new URL(f, ROOT), to);
  }
  console.log(`site/ written: ${files.length} files`);
}
