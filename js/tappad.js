// The tap pads (Read and Words, Find's Row, then kana) build a kana the way
// it is written: a row, a full-size kana in it, then ゛ or ゜, then a small
// kana. しゃ is s, し, small ゃ; じゃ adds ゛ after し. No DOM, so it runs
// under `node --test`.
import { PAD_ROWS, SMALL_KANA, decompose, padCells } from './data.js';
import { addMark } from './ime.js';
import { toHiragana } from './romaji.js';

const MARKS = ['゛', '゜'];

// What a run's answers use: their rows, marks and small kana, and every
// string a kana passes through while it is built (し, じ, じゃ). Marks and
// small kana outside it stay off, so a pad never offers more than is drilled.
export function padReach(kanaList) {
  const rows = new Set();
  const marks = new Set();
  const smalls = new Set();
  const steps = new Set();
  let old = false;
  for (const kana of kanaList) {
    const d = decompose(kana);
    if (d.row) rows.add(d.row);
    if (d.root && d.root.row === 'old') old = true;
    if (d.mark) marks.add(d.mark);
    for (const s of d.small) smalls.add(toHiragana(s));
    const chars = [...kana];
    for (let i = 1; i <= chars.length; i += 1) steps.add(chars.slice(0, i).join(''));
  }
  return { rows: PAD_ROWS.filter(r => rows.has(r)), marks, smalls, steps, old };
}

export function padTiles(reach, row, script) {
  return padCells(row, script, { old: reach.old });
}

export function padSmalls(reach, script) {
  return SMALL_KANA[script].filter(s => reach.smalls.has(toHiragana(s)));
}

// The kana `staged` becomes with `mark`, or null when the pad has no such
// kana. Marks go on before any small kana; the same mark again takes it off.
export function withPadMark(reach, staged, mark) {
  if (!staged || [...staged].length > 1) return null;
  const next = addMark(staged, mark);
  if (!next) return null;
  return decompose(next).mark === mark ? (reach.steps.has(next) ? next : null) : next;
}

// `staged` plus a small kana, or null. っ stands alone: it never joins a kana.
export function withPadSmall(reach, staged, small) {
  if (toHiragana(small) === 'っ') return !staged && reach.steps.has(small) ? small : null;
  if (!staged) return null;
  return reach.steps.has(staged + small) ? staged + small : null;
}

export function canMark(reach, staged) {
  return MARKS.some(m => {
    const next = withPadMark(reach, staged, m);
    return next && decompose(next).mark;
  });
}

export function canSmall(reach, staged) {
  if (!staged) return false;
  const script = /[゠-ヿ]/.test(staged) ? 'k' : 'h';
  return SMALL_KANA[script].some(s => withPadSmall(reach, staged, s));
}

// A staged kana waits for Enter, a second tap or a mark only while one of
// those could still change it.
export function padWaits(reach, staged) {
  return !decompose(staged).mark && canMark(reach, staged) || canSmall(reach, staged);
}
