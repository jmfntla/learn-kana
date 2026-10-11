// Builds dist/kuro.html: one self-contained file (CSS and JS inlined) for
// hosts that cannot serve ES modules from separate files.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const ORDER = ['data', 'strokes-data', 'strokes', 'stroke-svg', 'romaji', 'engine', 'store', 'speech', 'spell-data', 'words-data', 'ime', 'tappad', 'mistakes', 'handwriting', 'smoothing', 'ink', 'recorder', 'help', 'app'];
const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

const id = name => name.replace(/-/g, '_');

function convert(name, src) {
  const exports = [];
  let body = src
    .replace(/^import \* as (\w+) from '\.\/([\w-]+)\.js';$/gm, (_, alias, mod) => `const ${alias} = __${id(mod)};`)
    .replace(/^import \{([^}]+)\} from '\.\/([\w-]+)\.js';$/gm, (_, names, mod) => `const {${names}} = __${id(mod)};`)
    .replace(/^export (async function|function|const|let) (\w+)/gm, (_, kind, id) => {
      exports.push(id);
      return `${kind} ${id}`;
    });
  return `const __${id(name)} = (() => {\n${body}\nreturn { ${exports.join(', ')} };\n})();\n`;
}

const js = ORDER.map(n => convert(n, read(`js/${n}.js`))).join('\n');
const css = read('css/app.css');
const html = read('index.html');
const head = html.match(/<head>([\s\S]*?)<\/head>/)[1]
  .replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?/g, '')
  .replace(/<link rel="stylesheet" href="css\/app.css">/, `<style>\n${css}\n</style>`)
  .replace(/<meta charset[^>]*>\n?|<meta name="viewport"[^>]*>\n?/g, '');
const body = html.match(/<body>([\s\S]*?)<\/body>/)[1]
  .replace(/<script type="module" src="js\/app.js"><\/script>/, () => `<script>\n${js}\n</script>`);

mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('../dist/kuro.html', import.meta.url), `${head.trim()}\n${body.trim()}\n`);
console.log('dist/kuro.html written');
