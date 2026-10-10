// Romaji to kana, the way a Japanese keyboard converts as you type.
// The target script decides the output, and also a handful of spellings:
// in katakana "ti" is ティ (loanword sound), in hiragana it is ち.
import { ALL_ITEMS } from './data.js';
import { toHiragana } from './romaji.js';

const BASE_GROUPS = new Set(['gojuon', 'dakuten', 'yoon', 'yoon-d', 'small']);

function buildTables() {
  const base = new Map();
  const hira = ALL_ITEMS.filter(i => i.script === 'h' && BASE_GROUPS.has(i.group));
  // Primary spellings first so an alias never steals a real reading ("o" stays お).
  for (const i of hira) if (!base.has(i.romaji)) base.set(i.romaji, i.kana);
  for (const i of hira) for (const a of i.accept) if (!base.has(a) && /^[a-z']+$/.test(a)) base.set(a, i.kana);
  base.delete("n'");
  base.delete('nn');
  base.delete('n');
  Object.entries({ di: 'ぢ', du: 'づ', dya: 'ぢゃ', dyu: 'ぢゅ', dyo: 'ぢょ', thi: 'てぃ', dhi: 'でぃ', twu: 'とぅ', dwu: 'どぅ', xwa: 'ゎ', xka: 'ゕ', xke: 'ゖ' })
    .forEach(([k, v]) => base.set(k, v));

  const ext = ALL_ITEMS.filter(i => i.script === 'k' && (i.group === 'loan' || i.group === 'loan2')).map(i => [i.romaji, toHiragana(i.kana)]);
  const h = new Map(base);
  for (const [r, k] of ext) if (!h.has(r)) h.set(r, k);
  const k = new Map(base);
  for (const [r, kk] of ext) k.set(r, kk); // loanword spellings win in katakana
  return { h, k };
}

const TABLES = buildTables();
const MAXLEN = Math.max(...[...TABLES.k.keys()].map(s => s.length));
const VOWEL = /[aeiou]/;

export function toKatakana(s) {
  return [...s].map(c => {
    const code = c.charCodeAt(0);
    return code >= 0x3041 && code <= 0x3096 ? String.fromCharCode(code + 0x60) : c;
  }).join('');
}

export function table(script) {
  return TABLES[script === 'k' ? 'k' : 'h'];
}

// Returns { kana, rest }: rest is the unconverted tail still being typed.
export function convert(input, script = 'h') {
  const t = table(script);
  const s = String(input || '').toLowerCase().replace(/\s+/g, '');
  let out = '';
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    const next = s[i + 1];
    if (c === '-' || c === 'ー') { out += 'ー'; i += 1; continue; }
    if (c === "'") { i += 1; continue; }
    if (c === 'n') {
      if (next === "'") { out += 'ん'; i += 2; continue; }
      if (next === 'n') {
        // "onna": the second n starts the next syllable; "nn" alone is ん.
        const after = s[i + 2];
        out += 'ん';
        i += after && (VOWEL.test(after) || after === 'y') ? 1 : 2;
        continue;
      }
      if (next === undefined) return { kana: finish(out, script), rest: 'n' };
      if (!VOWEL.test(next) && next !== 'y') { out += 'ん'; i += 1; continue; }
    }
    if (next === c && /[bcdfghjkmpqrstvwxyz]/.test(c)) { out += 'っ'; i += 1; continue; }
    if (c === 't' && s.startsWith('tch', i)) { out += 'っ'; i += 1; continue; }
    let hit = null;
    for (let len = Math.min(MAXLEN, s.length - i); len > 0; len -= 1) {
      const key = s.slice(i, i + len);
      if (t.has(key)) { hit = key; break; }
    }
    if (hit) { out += t.get(hit); i += hit.length; continue; }
    const tail = s.slice(i);
    if ([...t.keys()].some(k => k.startsWith(tail))) return { kana: finish(out, script), rest: tail };
    out += c; // not convertible: left visible so the learner sees it
    i += 1;
  }
  return { kana: finish(out, script), rest: '' };
}

function finish(hira, script) {
  return script === 'k' ? toKatakana(hira) : hira;
}

// Every way convert() could end once the learner stops typing: a trailing
// "n" becomes ん.
export function settle(input, script) {
  const { kana, rest } = convert(input, script);
  if (rest === 'n') return kana + finish('ん', script);
  return kana + rest;
}

// Syllables the kana pad can build, as a map of onset to Set(nucleus).
export const PAD_ONSETS = ['k', 's', 'sh', 't', 'ch', 'ts', 'n', 'h', 'f', 'm', 'y', 'r', 'w', 'g', 'z', 'j', 'd', 'b', 'p', 'v'];
export const PAD_NUCLEI = ['a', 'i', 'u', 'e', 'o', 'ya', 'yu', 'yo'];

export function padValid(onset, nucleus, script) {
  return table(script).has(onset + nucleus);
}
