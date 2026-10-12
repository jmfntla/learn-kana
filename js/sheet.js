// Worksheet: every kana of the picked rows in chart order, one line each,
// written again and again like a practice-paper copybook. The first boxes
// of a line show the model to trace; the rest are blank. Pure logic, no DOM.

export const REPEATS = [3, 5, 8, 10];
export const GUIDES = ['fade', 'trace', 'blank'];

// How many boxes of a line are traced over the model.
//   fade   the first one or two, then from memory
//   trace  every box
//   blank  none
export function traceCount(reps, guide = 'fade') {
  if (guide === 'trace') return reps;
  if (guide === 'blank') return 0;
  return reps >= 5 ? 2 : 1;
}

export function cellStage(i, reps, guide = 'fade') {
  return i < traceCount(reps, guide) ? 'trace' : 'recall';
}

// The kana grouped by row, one page per row: hiragana first, then
// katakana, each in chart order.
export function sheetPages(pool) {
  const pages = new Map();
  for (const item of pool) {
    const key = `${item.script}:${item.row}`;
    if (!pages.has(key)) pages.set(key, { key, script: item.script, row: item.row, items: [] });
    pages.get(key).items.push(item);
  }
  const byScript = s => (s === 'h' ? 0 : 1);
  return [...pages.values()].sort((a, b) => byScript(a.script) - byScript(b.script));
}

// A run over the sheet: each kana is one card (one line); a miss does not
// bring it back, since the line already repeats it.
export function createSheet(pool, { reps = 5, guide = 'fade' } = {}) {
  const pages = sheetPages(pool);
  const deck = pages.flatMap(p => p.items);
  if (!deck.length) throw new Error('empty pool');
  const history = [];
  let index = 0;
  return {
    cfg: { reps, guide },
    pages,
    deck,
    reps,
    guide,
    next() {
      if (index >= deck.length) return null;
      index += 1;
      return deck[index - 1];
    },
    record(card, result) {
      history.push({ id: card.id, kana: card.kana, romaji: card.romaji, ...result });
    },
    pageOf(card) {
      return pages.find(p => p.items.includes(card)) || null;
    },
    history,
    get index() { return index; },
    get total() { return deck.length; },
  };
}

// A line is right when every box in it is.
export function lineResult(cells) {
  const types = [...new Set(cells.flatMap(c => c.types || []))];
  return { correct: cells.length > 0 && cells.every(c => c.ok), types, missed: cells.filter(c => !c.ok).length };
}
