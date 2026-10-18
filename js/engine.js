// Pure drill logic: pools, scheduling, scoring. No DOM, no storage, so it
// runs under `node --test` unchanged.
import { ITEMS, LOOKALIKES, WORDS, BY_KANA } from './data.js';
import { tokenize } from './romaji.js';

export const MAX_BOX = 5;

export function makeRng(seed = Date.now()) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export function shuffle(list, rng = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// selection: { h: Set(rowIds), k: Set(rowIds) }
export function buildPool(selection) {
  return ITEMS.filter(i => selection[i.script] && selection[i.script].has(i.row));
}

export function poolFor(selection, groups, scripts) {
  return buildPool(selection).filter(i => groups.includes(i.group) && scripts.includes(i.script));
}

// A reading as the prompt ("ji", or heard) means the usual kana: じ, not ぢ.
// Kana with a usual twin are left to drills that show the kana itself.
export function readingPool(pool) {
  return pool.filter(i => !i.usual);
}

// ---- Mastery ---------------------------------------------------------------
// Leitner-style boxes 0..5. A fast correct answer promotes, a slow one holds,
// a miss drops two boxes so one slip does not wipe out a well-known kana.

export function fastLimit(timer) {
  return timer ? Math.min(timer * 1000 * 0.6, 2500) : 2500;
}

export function grade(prev, { correct, ms, timer = 0, now = Date.now() }) {
  const s = { seen: 0, right: 0, box: 0, ms: 0, last: 0, streak: 0, ...prev };
  s.seen += 1;
  s.last = now;
  if (correct) {
    s.right += 1;
    s.streak += 1;
    s.ms = s.ms ? Math.round(s.ms * 0.7 + ms * 0.3) : Math.round(ms);
    if (ms <= fastLimit(timer)) s.box = Math.min(MAX_BOX, s.box + 1);
    else s.box = Math.max(s.box, 1);
  } else {
    s.streak = 0;
    s.box = Math.max(0, s.box - 2);
  }
  return s;
}

export function mastery(stat) {
  return stat ? stat.box / MAX_BOX : 0;
}

// ---- Choices ---------------------------------------------------------------

const LOOK = new Map();
for (const pair of LOOKALIKES) {
  const [a, b] = [...pair];
  if (!LOOK.has(a)) LOOK.set(a, new Set());
  if (!LOOK.has(b)) LOOK.set(b, new Set());
  LOOK.get(a).add(b);
  LOOK.get(b).add(a);
}

export function lookalikesOf(kana) {
  return [...(LOOK.get(kana) || [])];
}

// Distractors, hardest first: lookalikes, then same column (same vowel),
// then same row, then anything. Never two options with the same reading.
export function choicesFor(item, pool, n = 4, rng = Math.random) {
  const same = pool.filter(i => i.script === item.script && i.id !== item.id);
  const others = same.length >= n - 1 ? same : ITEMS.filter(i => i.script === item.script && i.id !== item.id);
  const look = new Set(lookalikesOf(item.kana));
  const tier = i => (look.has(i.kana) ? 0 : i.col === item.col && i.group === item.group ? 1 : i.row === item.row ? 2 : 3);
  const ranked = shuffle(others, rng).sort((a, b) => tier(a) - tier(b));
  const picked = [];
  const readings = new Set([item.romaji]);
  for (const cand of ranked) {
    if (picked.length >= n - 1) break;
    if (readings.has(cand.romaji)) continue;
    // Keep one easy option in the mix so it is not all traps.
    if (picked.length === n - 2 && tier(cand) === 0 && ranked.some(r => tier(r) > 0 && !readings.has(r.romaji))) continue;
    readings.add(cand.romaji);
    picked.push(cand);
  }
  return shuffle([item, ...picked], rng);
}

// ---- Words -----------------------------------------------------------------

export function wordsFor(pool) {
  const kana = new Set(pool.map(i => i.kana));
  const scripts = new Set(pool.map(i => i.script));
  const fits = WORDS.filter(([w]) => tokenize(w).every(t => t.gem || t.long || (t.item && kana.has(t.item.kana))));
  if (fits.length >= 6) return { words: fits, exact: true };
  const loose = WORDS.filter(([w]) => tokenize(w).every(t => t.gem || t.long || (t.item && scripts.has(t.item.script))));
  return { words: loose, exact: false };
}

// ---- Session ---------------------------------------------------------------

export function createSession(cfg, { rng = Math.random } = {}) {
  const { pool = [], mode = 'recall', order = 'shuffle' } = cfg;
  const passes = Math.min(10, Math.max(1, Math.floor(Number(cfg.passes)) || 1));
  const isWords = mode === 'words';
  // A prepared deck (spell words, a misses re-run) skips pool building.
  const deck = cfg.deck ? [...cfg.deck]
    : isWords ? wordsFor(pool).words.map(([kana, romaji, gloss]) => ({ id: `w:${kana}`, kana, romaji, gloss, word: true }))
      : [...pool];
  if (!deck.length) throw new Error('empty pool');

  let cycle = [];
  let pass = 0;
  let last = null;
  const retry = [];
  const history = [];
  let index = 0;
  let total = deck.length * passes;

  function next() {
    let card;
    if (!cycle.length && pass < passes) {
      cycle = order === 'chart' ? [...deck] : shuffle(deck, rng);
      pass += 1;
      if (order !== 'chart' && cycle[0].id === last) {
        const other = cycle.findIndex(c => c.id !== last);
        if (other > 0) [cycle[0], cycle[other]] = [cycle[other], cycle[0]];
      }
    }
    if (cycle.length) card = cycle.shift();
    else {
      if (!retry.length) return null;
      // Draw repeats at random, avoiding the last card when possible.
      const choices = retry.map((c, i) => i).filter(i => retry[i].id !== last);
      const i = choices.length ? choices[Math.floor(rng() * choices.length)] : 0;
      card = retry.splice(i, 1)[0];
    }
    last = card.id;
    index += 1;
    return card;
  }

  function record(card, result) {
    history.push({ id: card.id, kana: card.kana, romaji: card.romaji, ...result });
    if (!result.correct) {
      retry.push(card);
      total += 1;
    }
  }

  return {
    cfg,
    deck,
    next,
    record,
    history,
    get index() { return index; },
    get total() { return total; },
  };
}

export function summarize(history) {
  const n = history.length;
  const right = history.filter(h => h.correct).length;
  const times = history.filter(h => h.correct).map(h => h.ms);
  const avg = times.length ? times.reduce((a, b) => a + b, 0) / times.length : 0;
  let best = 0;
  let run = 0;
  for (const h of history) {
    run = h.correct ? run + 1 : 0;
    best = Math.max(best, run);
  }
  const missed = [];
  const seen = new Set();
  for (const h of history) {
    if (!h.correct && !seen.has(h.id)) {
      seen.add(h.id);
      missed.push(h);
    }
  }
  return { n, right, acc: n ? right / n : 0, avg, best, missed };
}

// Confusion key is order-independent so ぬ/め and め/ぬ add up.
export function confusionKey(a, b) {
  return [a, b].sort().join('');
}

export function kanaItem(kana) {
  return BY_KANA.get(kana) || null;
}

// ---- Write -----------------------------------------------------------------
// Each kana is practised at the stage its writing level calls for: traced
// while new, then stroke by stroke, then from memory.

export function stageFor(stat) {
  const box = stat ? stat.box : 0;
  return box === 0 ? 'trace' : box <= 2 ? 'guided' : 'recall';
}

// Other kana that answer the same prompt: ぢ and じ both read "ji"; heard
// rather than read, を is お. A twin prompt (ア for あ) has one answer.
export function writeAccepts(item, prompt) {
  if (prompt === 'twin') return [];
  const same = ITEMS.filter(i => i.script === item.script && i.id !== item.id && [...i.kana].length === [...item.kana].length);
  const fits = prompt === 'sound' ? i => i.accept.some(a => item.accept.includes(a)) : i => i.romaji === item.romaji;
  return same.filter(fits).map(i => i.kana);
}

// Writing time scaled to a two-second card: more strokes, more time.
export function writeMs(ms, strokes) {
  return Math.round((ms * 2500) / (1500 + 900 * strokes));
}
