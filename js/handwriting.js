// Handwriting checker. Two questions, kept apart (docs/research/STROKES.md):
//   what was written: the drawing against every candidate kana, stroke by
//     stroke but ignoring order and direction;
//   how it was written: the target's strokes, in the order and direction drawn.
// Strokes are point lists [[x, y], ...] in the 109 writing box. No DOM.
import { BOX, STROKE_CHARS, templatesOf, pathLength, SMALL_OF, BIG_OF } from './strokes.js';
import { classifyPair } from './mistakes.js';
import { toHiragana } from './romaji.js';

const N = 20; // points per stroke after resampling

// Every threshold in one place, so scripts/ink-report.mjs can try others
// against recorded handwriting. Distances are in units of the drawing's size.
export const TUNING = {
  live: 15, // Trace/Guided: mean distance (109 box units) a stroke may stray
  backwards: 0.75, // a stroke is backwards when reversed fits this much better (live)
  accept: 0.2, // past this the drawing is not the target, whatever else it is
  unreadable: 0.26, // past this it is not any kana
  tie: 0.008, // the target wins a near-tie by this much
  twin: 1.2, // ...and by this ratio against its script twin (へ/ヘ)
  reversed: 0.7, // recall: reversed fits this much better: direction slip
  small: { size: 0.6, top: 0.4, right: 0.68 }, // small kana: max size, top below, right edge before (box fractions)
};

export function resample(pts, n = N) {
  if (!pts.length) return [];
  const len = pathLength(pts);
  if (pts.length < 2 || len === 0) return Array.from({ length: n }, () => [pts[0][0], pts[0][1]]);
  const step = len / (n - 1);
  const out = [[pts[0][0], pts[0][1]]];
  let acc = 0;
  let prev = pts[0];
  for (let i = 1; i < pts.length && out.length < n; i += 1) {
    const cur = pts[i];
    let seg = Math.hypot(cur[0] - prev[0], cur[1] - prev[1]);
    while (acc + seg >= step && out.length < n) {
      const t = (step - acc) / seg;
      const p = [prev[0] + (cur[0] - prev[0]) * t, prev[1] + (cur[1] - prev[1]) * t];
      out.push(p);
      prev = p;
      seg = Math.hypot(cur[0] - prev[0], cur[1] - prev[1]);
      acc = 0;
    }
    acc += seg;
    prev = cur;
  }
  while (out.length < n) out.push([pts.at(-1)[0], pts.at(-1)[1]]);
  return out;
}

function meanDist(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i += 1) s += Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1]);
  return s / a.length;
}

const reversed = pts => [...pts].reverse();
const isClosed = pts => pts.length > 2 && Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < pathLength(pts) * 0.15;

// ---- One stroke at a time (Trace, Guided) -----------------------------------
// Positions count in the box, the way a learner traces or writes into a grid.
// Returns ok, plus why not: drawn backwards, or a later stroke drawn early.
export function checkStroke(user, strokes, done, { leniency = 1 } = {}) {
  const target = strokes[done];
  if (!target || !user.length) return { ok: false };
  const lenT = pathLength(target);
  const lenU = pathLength(user);
  const u = resample(user);
  const t = resample(target);
  const tol = TUNING.live * leniency;
  const fwd = meanDist(u, t);
  const rev = meanDist(reversed(u), t);
  const dot = lenT < 16;
  const ends = Math.hypot(u[0][0] - t[0][0], u[0][1] - t[0][1]) <= tol * 1.7 && Math.hypot(u.at(-1)[0] - t.at(-1)[0], u.at(-1)[1] - t.at(-1)[1]) <= tol * 1.7;
  const length = dot ? lenU < 34 : lenU >= lenT * 0.45 && lenU <= lenT * 1.9 + 10;
  if (!dot && !isClosed(target) && rev <= tol && rev < fwd * TUNING.backwards) return { ok: false, reversed: true };
  // A later stroke that fits clearly better was probably meant: an order slip.
  for (let j = done + 1; j < strokes.length; j += 1) {
    const d = meanDist(u, resample(strokes[j]));
    if (d <= tol && d < fwd * TUNING.backwards) return { ok: false, early: j };
  }
  const closedOk = isClosed(target) && Math.min(fwd, rev) <= tol; // ゜ either way round
  return { ok: (fwd <= tol || closedOk) && (ends || closedOk || dot) && length, dist: fwd };
}

// ---- Whole character (Recall) ------------------------------------------------

// Scale a drawing to a unit square by its larger side, centred. `box` keeps
// where it sat in the writing box, which tells small kana from full size.
export function normalize(strokes) {
  const all = strokes.flat();
  if (!all.length) return { strokes: [], box: null };
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  for (const [x, y] of all) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const size = Math.max(x1 - x0, y1 - y0, 1);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const scaled = strokes.map(s => resample(s).map(([x, y]) => [(x - cx) / size + 0.5, (y - cy) / size + 0.5]));
  return { strokes: scaled, lens: scaled.map(pathLength), box: { x0, y0, x1, y1, size, cx, cy } };
}

const MISS = 0.5; // cost per unit weight of a stroke left unmatched
const MIN_W = 0.15; // dots and ticks still weigh something

// Best pairing of drawn strokes with template strokes, any order, either
// direction. Returns the cost and, per drawn stroke, the template stroke it
// took (-1 for none). Bitmask DP: templates have at most 7 strokes.
function assign(user, tmpl) {
  const U = user.strokes.length;
  const T = tmpl.strokes.length;
  const total = tmpl.lens.reduce((a, l) => a + Math.max(l, MIN_W), 0);
  const wT = tmpl.lens.map(l => Math.max(l, MIN_W) / total);
  const wU = user.lens.map(l => Math.max(l, MIN_W) / total);
  const pairs = user.strokes.map(u => tmpl.strokes.map(t => {
    const fwd = meanDist(u, t);
    const rev = meanDist(reversed(u), t);
    return { c: Math.min(fwd, rev), fwd, rev };
  }));
  const full = 1 << T;
  let dp = new Float64Array(full).fill(Infinity);
  dp[0] = 0;
  const took = []; // per drawn stroke: for each mask, the template stroke taken (-1: none)
  const prev = [];
  for (let i = 0; i < U; i += 1) {
    const next = new Float64Array(full).fill(Infinity);
    const tk = new Int8Array(full).fill(-1);
    const pv = new Int32Array(full).fill(-1);
    for (let m = 0; m < full; m += 1) {
      if (dp[m] === Infinity) continue;
      const skip = dp[m] + wU[i] * MISS;
      if (skip < next[m]) { next[m] = skip; tk[m] = -1; pv[m] = m; }
      for (let j = 0; j < T; j += 1) {
        if (m & (1 << j)) continue;
        const nm = m | (1 << j);
        // Weighed by the longer of the two: a long scrawl cannot hide in a dot.
        const v = dp[m] + Math.max(wT[j], wU[i]) * pairs[i][j].c;
        if (v < next[nm]) { next[nm] = v; tk[nm] = j; pv[nm] = m; }
      }
    }
    took.push(tk);
    prev.push(pv);
    dp = next;
  }
  let cost = Infinity;
  let m = 0;
  for (let k = 0; k < full; k += 1) {
    if (dp[k] === Infinity) continue;
    let v = dp[k];
    for (let j = 0; j < T; j += 1) if (!(k & (1 << j))) v += wT[j] * MISS;
    if (v < cost) { cost = v; m = k; }
  }
  const map = Array(U).fill(-1);
  for (let i = U - 1; i >= 0; i -= 1) {
    map[i] = took[i][m];
    m = prev[i][m];
  }
  return { cost, map, pairs };
}

const tmplCache = new Map();
function prepared(ch) {
  if (!tmplCache.has(ch)) {
    tmplCache.set(ch, templatesOf(ch).map(t => ({ ...normalize(t.strokes), variant: t.variant, raw: t.strokes })));
  }
  return tmplCache.get(ch);
}

// Distance from a drawing to one character, over its accepted variants.
export function distanceTo(user, ch) {
  let best = null;
  for (const t of prepared(ch)) {
    if (Math.abs(t.strokes.length - user.strokes.length) > 3) continue;
    const r = assign(user, t);
    if (!best || r.cost < best.cost) best = { ...r, tmpl: t };
  }
  return best;
}

// Characters a drawing is compared with: every kana with strokes, minus the
// bare marks.
export const CANDIDATES = STROKE_CHARS.filter(c => c !== '゛' && c !== '゜');

// Small kana go in the lower-left quarter of the box (the 十字 guides): no
// bigger than 60% of the box, starting below its top 40% and ending left of
// its right third. Full-size kana reach the top or the right side, however
// compact (ツ) or flat (エ) they are.
export function drawnSmall(box) {
  const { size, top, right } = TUNING.small;
  return !!box && box.size <= BOX * size && box.y0 >= BOX * top && box.x1 <= BOX * right;
}


// Grades one box of writing against `want`. `accept` lists other characters
// that also count (ぢ for the prompt "ji" accepts じ).
export function evaluate(strokes, want, { accept = [], candidates = CANDIDATES } = {}) {
  const user = normalize(strokes.filter(s => s.length));
  const out = { want, got: '', ok: false, types: [], order: [], reversed: [], extra: [], missing: [], map: [], dist: Infinity };
  if (!user.strokes.length) { out.types = ['shape']; return out; }
  const small = drawnSmall(user.box);
  const sized = c => (small ? SMALL_OF.get(c) || c : BIG_OF.get(c) || c);

  const wanted = [want, ...accept];
  const scores = new Map();
  for (const c of new Set([...candidates, ...wanted])) {
    const r = distanceTo(user, c);
    if (r) scores.set(c, r);
  }
  const ranked = [...scores.entries()].sort((a, b) => a[1].cost - b[1].cost);
  const [bestChar, best] = ranked[0] || ['', { cost: Infinity }];

  // The target wins near-ties only by a hair: わ and れ differ in one curl.
  // Script twins that draw the same (へ/ヘ) get more room.
  let target = null;
  for (const c of wanted) {
    const r = scores.get(c);
    if (!r || r.cost > TUNING.accept) continue;
    const twin = toHiragana(bestChar) === toHiragana(c);
    const near = r.cost <= best.cost + TUNING.tie || (twin && r.cost <= best.cost * TUNING.twin + 0.01);
    if (near && (!target || r.cost < target[1].cost)) target = [c, r];
  }

  if (!target) {
    out.got = best.cost <= TUNING.unreadable ? sized(bestChar) : '';
    out.dist = best.cost;
    // Too rough to accept, even when the target is the nearest thing to it.
    const t = out.got && !wanted.includes(out.got) ? classifyPair(out.got, want) : 'other';
    out.types = [t === 'other' ? 'shape' : t];
    return out;
  }

  const [ch, r] = target;
  out.dist = r.cost;
  out.map = r.map;
  out.variant = r.tmpl.variant;
  out.tmpl = r.tmpl.raw;
  // Size decides small versus full size; the shape cannot.
  const got = sized(ch);
  out.got = got;
  if (got !== ch && !wanted.includes(got)) {
    out.types = [classifyPair(got, want)];
    return out;
  }

  out.extra = r.map.map((j, i) => (j < 0 ? i : -1)).filter(i => i >= 0);
  const used = new Set(r.map.filter(j => j >= 0));
  out.missing = r.tmpl.strokes.map((_, j) => j).filter(j => !used.has(j));
  // Order: drawn strokes must take template strokes in rising order. Two
  // ticks side by side (゛) are too alike to tell which came first.
  const ticks = (a, b) => {
    const [sa, sb] = [r.tmpl.strokes[a], r.tmpl.strokes[b]];
    return r.tmpl.lens[a] < 0.16 && r.tmpl.lens[b] < 0.16 && Math.hypot(sa[0][0] - sb[0][0], sa[0][1] - sb[0][1]) < 0.15;
  };
  let hi = -1;
  r.map.forEach((j, i) => {
    if (j < 0) return;
    if (j < hi && !ticks(j, hi)) out.order.push(i);
    hi = Math.max(hi, j);
  });
  // Direction, on strokes long enough to tell and not closed loops.
  r.map.forEach((j, i) => {
    if (j < 0) return;
    const t = r.tmpl.strokes[j];
    if (r.tmpl.lens[j] < 0.25 || isClosed(t)) return;
    const { fwd, rev } = r.pairs[i][j];
    if (rev < fwd * TUNING.reversed) out.reversed.push(i);
  });
  const types = [];
  if (out.extra.length || out.missing.length) types.push('shape');
  if (out.order.length) types.push('order');
  if (out.reversed.length) types.push('direction');
  out.types = types;
  out.ok = !types.length;
  return out;
}

// Grades a whole answer, one box per character. `strict` false lets order
// and direction slips through (they are still reported).
export function grade(cells, want, { strict = true, accept = [] } = {}) {
  const chars = [...want];
  const results = chars.map((c, i) => evaluate(cells[i] || [], c, { accept: accept.map(a => [...a][i]).filter(a => a && a !== c) }));
  const given = results.map(r => r.got || '?').join('');
  const types = [...new Set(results.flatMap(r => r.types))];
  const soft = new Set(['order', 'direction']);
  const correct = types.every(t => !strict && soft.has(t));
  return { correct, given, types, results };
}
