// Word bank for the Words drill: the reading list plus the Spell words,
// each tagged with the kana features it uses so the drill can be set up
// by feature (dakuten, yoon, っ, ー...) instead of by chart row.
import { WORDS } from './data.js';
import { SPELL, spellRomaji } from './spell-data.js';
import { tokenize } from './romaji.js';

export const FEATURES = [
  { id: 'dakuten', label: 'Dakuten', ex: 'が' },
  { id: 'yoon', label: 'Yoon', ex: 'きゃ' },
  { id: 'yoon-d', label: 'Yoon dakuten', ex: 'ぎゃ' },
  { id: 'sokuon', label: 'Small tsu', ex: 'っ' },
  { id: 'long', label: 'Long mark', ex: 'ー' },
  { id: 'loan', label: 'Loanword', ex: 'ファ' },
];

export function features(kana) {
  const out = new Set();
  for (const t of tokenize(kana)) {
    if (t.gem) out.add('sokuon');
    else if (t.long) out.add('long');
    else if (!t.item) out.add('unknown');
    else if (t.item.group === 'dakuten') out.add('dakuten');
    else if (t.item.group === 'yoon') out.add('yoon');
    else if (t.item.group === 'yoon-d') out.add('yoon-d');
    else if (t.item.group === 'loan' || t.item.group === 'loan2') out.add('loan');
    else if (t.item.group !== 'gojuon') out.add('unknown');
  }
  return out;
}

// Everyday katakana words that use only base kana, so a base-only katakana
// drill still has variety.
const EXTRA = [
  ['トイレ', 'toilet'], ['ハム', 'ham'], ['ミルク', 'milk'], ['メモ', 'memo'], ['インク', 'ink'],
  ['オイル', 'oil'], ['アイロン', 'clothes iron'], ['ココア', 'cocoa'], ['マスク', 'mask'], ['テント', 'tent'],
  ['タオル', 'towel'], ['サイン', 'signature'], ['リスト', 'list'], ['メロン', 'melon'], ['キウイ', 'kiwi'],
  ['ハンカチ', 'handkerchief'], ['チキン', 'chicken'], ['テキスト', 'textbook'], ['マラソン', 'marathon'], ['スイス', 'Switzerland'],
  ['イタリア', 'Italy'], ['アフリカ', 'Africa'], ['トランク', 'suitcase'], ['セット', 'set'], ['ヒント', 'hint'],
];

function scriptOf(kana) {
  return /[ァ-ヺ]/.test(kana) ? 'k' : 'h';
}

function build() {
  const seen = new Map();
  for (const [kana, romaji, gloss] of WORDS) seen.set(kana, { kana, romaji, gloss });
  for (const w of SPELL) if (!seen.has(w.kana)) seen.set(w.kana, { kana: w.kana, romaji: w.romaji, gloss: w.gloss });
  for (const [kana, gloss] of EXTRA) if (!seen.has(kana)) seen.set(kana, { kana, romaji: spellRomaji(kana), gloss });
  return [...seen.values()]
    .map(w => ({ ...w, id: `w:${w.kana}`, word: true, script: scriptOf(w.kana), feats: features(w.kana) }))
    .filter(w => !w.feats.has('unknown'));
}

export const WORD_BANK = build();

// script: 'h' | 'k' | 'both'; inc: { featureId: boolean }. Base kana are
// always in; a word is included only when every feature it uses is on.
export function wordsDeck({ script = 'both', inc = {} } = {}) {
  return WORD_BANK.filter(w => (script === 'both' || w.script === script) && [...w.feats].every(f => inc[f]));
}
