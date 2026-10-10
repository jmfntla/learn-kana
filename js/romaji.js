import { BY_KANA, ITEMS } from './data.js';

export function clean(input) {
  return String(input || '').trim().toLowerCase().replace(/\s+/g, '').replace(/ー/g, '-');
}

export function isCorrect(item, input, { strict = false } = {}) {
  const a = clean(input);
  if (!a) return false;
  return strict ? a === item.romaji : item.accept.includes(a);
}

// True when `input` could still grow into a correct answer. Lets the type
// field auto-submit at "shi" and not at "s" or "sh", without firing on "s".
export function isPrefix(item, input) {
  const a = clean(input);
  return item.accept.some(r => r.startsWith(a));
}

// What the learner seems to have meant: the kana in the same script whose
// reading matches what they typed. Feeds the confusion tracker.
export function guessItem(input, script) {
  const a = clean(input);
  if (!a) return null;
  return ITEMS.find(i => i.script === script && i.romaji === a)
    || ITEMS.find(i => i.script === script && i.accept.includes(a))
    || null;
}

// ---- Pad decomposition -------------------------------------------------
// The tap pad builds a syllable as onset + nucleus ("sh" + "i"). Onsets
// are the real Hepburn spellings, so the pad teaches the romanisation.

export function padParts(romaji) {
  if (romaji === 'n') return ['', 'n'];
  if (romaji.startsWith('x')) {
    const rest = romaji.slice(1);
    return ['x', rest];
  }
  for (let cut = 0; cut < romaji.length; cut += 1) {
    const onset = romaji.slice(0, cut);
    const nucleus = romaji.slice(cut);
    // Shortest onset wins, so "ya" stays a bare syllable instead of y + a.
    if (['a', 'i', 'u', 'e', 'o', 'ya', 'yu', 'yo'].includes(nucleus)) return [onset, nucleus];
  }
  return [romaji, ''];
}

export const ONSET_ORDER = ['', 'k', 's', 'sh', 't', 'ch', 'ts', 'n', 'h', 'f', 'm', 'y', 'r', 'w', 'g', 'z', 'j', 'd', 'b', 'p', 'v', 'kw', 'gw', 'x'];
export const NUCLEUS_ORDER = ['a', 'i', 'u', 'e', 'o', 'ya', 'yu', 'yo', 'n', 'tsu', 'wa', 'ka', 'ke'];

// Build the pad layout for a pool of items: which onsets exist and which
// nuclei each onset can take.
export function padLayout(items) {
  const map = new Map();
  for (const item of items) {
    const [onset, nucleus] = padParts(item.romaji);
    if (!map.has(onset)) map.set(onset, new Set());
    map.get(onset).add(nucleus);
  }
  map.set('', map.get('') || new Set(['a', 'i', 'u', 'e', 'o']));
  const onsets = ONSET_ORDER.filter(o => map.has(o)).concat([...map.keys()].filter(o => !ONSET_ORDER.includes(o)));
  const nuclei = NUCLEUS_ORDER.filter(n => [...map.values()].some(s => s.has(n)));
  return { onsets, nuclei, valid: map };
}

// ---- Words ---------------------------------------------------------------

const SMALL_Y = 'ゃゅょャュョ';
const SMALL_V = 'ぁぃぅぇぉァィゥェォ';

// Split a word into readable units: yoon and extended katakana pairs stay
// together, っ and ー become markers resolved against their neighbours.
export function tokenize(word) {
  const chars = [...word];
  const out = [];
  for (let i = 0; i < chars.length; i += 1) {
    const c = chars[i];
    const next = chars[i + 1];
    if (next && (SMALL_Y.includes(next) || SMALL_V.includes(next)) && BY_KANA.has(c + next)) {
      out.push({ kana: c + next, item: BY_KANA.get(c + next) });
      i += 1;
    } else if (c === 'っ' || c === 'ッ') {
      out.push({ kana: c, gem: true });
    } else if (c === 'ー') {
      out.push({ kana: c, long: true });
    } else {
      out.push({ kana: c, item: BY_KANA.get(c) || null });
    }
  }
  return out;
}

function lastVowel(s) {
  const m = s.match(/[aeiou](?!.*[aeiou])/);
  return m ? m[0] : '';
}

// Every spelling a word may be typed as, capped so long words stay cheap.
export function wordSpellings(word, cap = 400) {
  const tokens = tokenize(word);
  let acc = [''];
  for (let i = 0; i < tokens.length; i += 1) {
    const t = tokens[i];
    let options;
    if (t.gem) {
      const nextItem = tokens[i + 1] && tokens[i + 1].item;
      const doubled = new Set(['xtsu', 'ltsu']);
      if (nextItem) for (const r of nextItem.accept) {
        doubled.add(r[0]);
        if (r.startsWith('ch')) doubled.add('t'); // matcha as well as maccha
      }
      options = [...doubled];
      acc = acc.flatMap(p => options.map(o => p + o));
      continue;
    }
    if (t.long) {
      acc = acc.flatMap(p => [p + '-', p + lastVowel(p)]);
      continue;
    }
    options = t.item ? t.item.accept : [t.kana];
    acc = acc.flatMap(p => options.map(o => p + o));
    if (acc.length > cap) acc = acc.slice(0, cap);
  }
  return [...new Set(acc)];
}

export function wordCorrect(word, input) {
  return wordSpellings(word).includes(clean(input));
}

export function wordPrefix(word, input) {
  const a = clean(input);
  return wordSpellings(word).some(s => s.startsWith(a));
}

// Fold katakana to hiragana so pad-built kana compares across scripts.
export function toHiragana(s) {
  return [...s].map(c => {
    const code = c.charCodeAt(0);
    return code >= 0x30a1 && code <= 0x30f6 ? String.fromCharCode(code - 0x60) : c;
  }).join('');
}
