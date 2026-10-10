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

// Kana pad: a row key, then a vowel key, laid out like the chart. Special
// spellings stay in their own row: し is s + i, ち and つ are t + i and t + u,
// ふ is h + u. No voiced rows (べ is h + e, then ゛; see addMark) and no
// extended rows (ティ is t + e, then small + i).
const CHART = {
  '': 'あいうえお', k: 'かきくけこ', s: 'さしすせそ', t: 'たちつてと', n: 'なにぬねの',
  h: 'はひふへほ', m: 'まみむめも', y: 'や ゆ よ', r: 'らりるれろ', w: 'わ   を',
};
const YOON = 'ゃゅょ';
const SMALL_VOWELS = 'ぁぃぅぇぉ';
export const PAD_ONSETS = Object.keys(CHART).filter(Boolean);
export const PAD_NUCLEI = ['a', 'i', 'u', 'e', 'o', 'ya', 'yu', 'yo'];

// The hiragana a row key plus a vowel key writes, or null when the chart has
// a gap there. With `small`, the vowel keys write ぁぃぅぇぉ ゃゅょ.
export function padKana(onset, nucleus, small = false) {
  const col = PAD_NUCLEI.indexOf(nucleus);
  if (col < 0) return null;
  if (small) return onset ? null : (SMALL_VOWELS + YOON)[col];
  const row = CHART[onset];
  if (row === undefined) return null;
  if (col < 5) return row[col] === ' ' ? null : row[col];
  if (!onset) return row === CHART[''] ? CHART.y[(col - 5) * 2] : null; // や ゆ よ
  if (onset === 'y' || onset === 'w') return null;
  return row[1] + YOON[col - 5]; // きゃ: the i-column kana plus small ゃ
}

// ゛ and ゜ go on the last full-size kana, the way a Japanese phone keyboard
// adds them after the kana: へ then ゛ is べ, しゃ then ゛ is じゃ, ウ then ゛
// is ヴ. The same mark again takes it off; the other mark swaps it (ば, ぱ).
// Returns null when the result is not a kana.
const COMBINING = { '゛': '\u3099', '゜': '\u309a' };
const SMALL_TAIL = /[ぁぃぅぇぉゃゅょァィゥェォャュョ]/;
const KANA = new Set(ALL_ITEMS.map(i => i.kana));

export function addMark(text, mark) {
  const chars = [...text];
  let i = chars.length - 1;
  while (i > 0 && SMALL_TAIL.test(chars[i])) i -= 1;
  if (i < 0 || !COMBINING[mark]) return null;
  const parts = chars[i].normalize('NFD');
  const base = parts.replace(/[\u3099\u309a]/g, '');
  const next = parts.includes(COMBINING[mark]) ? base : (base + COMBINING[mark]).normalize('NFC');
  if (next === chars[i] || !KANA.has(next)) return null;
  chars[i] = next;
  return chars.join('');
}
