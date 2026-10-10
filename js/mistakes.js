// Compare a written answer with the key, character by character, and name
// the kind of mistake at each difference.
import { LOOKALIKES } from './data.js';
import { toHiragana } from './romaji.js';

export const TYPES = [
  { id: 'script', label: 'Wrong script', eg: 'ぱん for パン' },
  { id: 'long', label: 'Long vowel', eg: 'コオヒイ for コーヒー' },
  { id: 'small', label: 'Small kana', eg: 'テイ for ティ, きつて for きって' },
  { id: 'dakuten', label: 'Dakuten', eg: 'ハン for パン' },
  { id: 'lookalike', label: 'Lookalike', eg: 'シ for ツ' },
  { id: 'order', label: 'Stroke order', eg: 'あ, second stroke first' },
  { id: 'direction', label: 'Direction', eg: 'シ, last stroke falling' },
  { id: 'shape', label: 'Shape', eg: 'a stroke missing' },
  { id: 'other', label: 'Other', eg: '' },
];

const SMALL = 'ぁぃぅぇぉゃゅょっゎゕゖァィゥェォャュョッヮヵヶ';
const BIG = 'あいうえおやゆよつわかけアイウエオヤユヨツワカケ';
const VOWELS = 'あいうえおアイウエオ';
const LOOK = new Set(LOOKALIKES.flatMap(p => [p, [...p].reverse().join('')]));

const strip = c => c.normalize('NFD').replace(/[゙゚]/g, '').normalize('NFC');

export function classifyPair(got, want) {
  if (!got || !want) {
    const c = got || want;
    if (c === 'ー' || VOWELS.includes(c)) return 'long';
    if (SMALL.includes(c)) return 'small';
    return 'other';
  }
  if (got !== want && toHiragana(got) === toHiragana(want)) return 'script';
  if ((got === 'ー' && VOWELS.includes(want)) || (want === 'ー' && VOWELS.includes(got))) return 'long';
  const si = SMALL.indexOf(got);
  const wi = SMALL.indexOf(want);
  if ((si >= 0 && BIG[si] === want) || (wi >= 0 && BIG[wi] === got)) return 'small';
  if (si >= 0 && wi >= 0) return 'small'; // wrong small kana: ゃ for ょ
  if (strip(got) === strip(want)) return 'dakuten';
  if (LOOK.has(got + want)) return 'lookalike';
  return 'other';
}

// Related characters (same sound, small/large, voiced/unvoiced) are cheaper
// to substitute, so the alignment pairs ゃ with ょ instead of deleting one.
const SMALLS = new Set(SMALL);
function cost(x, y) {
  if (x === y) return 0;
  if (classifyPair(x, y) !== 'other') return 0.5;
  if (SMALLS.has(x) && SMALLS.has(y)) return 0.6;
  return 1;
}

// Edit-distance alignment. Returns ops: { got, want } per aligned column;
// a missing side is null.
export function align(gotStr, wantStr) {
  const a = [...gotStr];
  const b = [...wantStr];
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j += 1) d[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const sub = cost(a[i - 1], b[j - 1]);
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + sub);
    }
  }
  const ops = [];
  let i = a.length;
  let j = b.length;
  while (i > 0 || j > 0) {
    const sub = i && j ? cost(a[i - 1], b[j - 1]) : Infinity;
    if (i && j && d[i][j] === d[i - 1][j - 1] + sub) { ops.push({ got: a[i - 1], want: b[j - 1] }); i -= 1; j -= 1; }
    else if (i && d[i][j] === d[i - 1][j] + 1) { ops.push({ got: a[i - 1], want: null }); i -= 1; }
    else { ops.push({ got: null, want: b[j - 1] }); j -= 1; }
  }
  return ops.reverse();
}

// Full report for one answer. The whole answer in the other script counts
// as one script mistake, not one per character.
export function diagnose(got, want) {
  if (got === want) return { ops: align(got, want), types: [] };
  const ops = align(got, want);
  if (toHiragana(got) === toHiragana(want)) {
    return { ops: ops.map(o => ({ ...o, bad: o.got !== o.want })), types: ['script'] };
  }
  const types = [];
  const marked = ops.map(o => {
    if (o.got === o.want) return o;
    const type = classifyPair(o.got, o.want);
    types.push(type);
    return { ...o, bad: true, type };
  });
  return { ops: marked, types: [...new Set(types)] };
}
