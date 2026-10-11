import { ITEMS, BY_KANA, decompose } from './data.js';
import { clean } from './romaji.js';

// Chart search. Romaji matches every accepted spelling (si finds し), a
// partial one finds everything it could grow into (sh finds し しゃ しゅ ...),
// and kana finds itself in whichever script it was written in.
// Returns { script, ids } with ids best first, or null for an empty query.
export function searchChart(query, script) {
  const raw = String(query || '').trim();
  if (!raw) return null;
  const kana = [...raw].every(ch => /[぀-ヿ]/.test(ch)) && BY_KANA.get(raw.normalize('NFC'));
  if (kana) return { script: kana.script, ids: [kana.id] };
  const q = clean(raw);
  const ranked = [];
  for (const i of ITEMS) {
    if (i.script !== script) continue;
    const exact = i.accept.includes(q);
    if (!exact && !i.accept.some(r => r.startsWith(q))) continue;
    // じ before ぢ, the reading itself before an alias, shorter before longer.
    const rank = (exact ? 0 : 100) + (i.romaji === q ? 0 : 10) + (i.usual ? 5 : 0) + i.romaji.length;
    ranked.push([rank, i.id]);
  }
  ranked.sort((a, b) => a[0] - b[0]);
  return { script, ids: ranked.map(r => r[1]) };
}

// Every kana a pad row key leads to: the row's kana, their ゛ ゜ forms and
// the yoon built on them (k finds か が きゃ ぎゃ ...).
export function searchRow(rowId, script) {
  const ids = ITEMS.filter(i => i.script === script && decompose(i.kana).row === rowId).map(i => i.id);
  return { script, ids };
}
