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

// The Shape check setting: how far a drawing may stray before it is not the
// kana. Normal is TUNING as is. Loose forgives wobblier writing (some found
// Normal harsh) at the price of telling close lookalikes apart less sharply;
// Tight asks for writing close to the model. Small kana are judged the same
// at every level: size is about which kana, not how neat.
export const LEVELS = {
  loose: { live: 20, accept: 0.27, unreadable: 0.34, tie: 0.02, twin: 1.3, reversed: 0.6, backwards: 0.7 },
  normal: {},
  tight: { live: 12.5, accept: 0.16, unreadable: 0.24, tie: 0.004, twin: 1.15, reversed: 0.75, backwards: 0.8 },
};
export const thresholds = level => ({ ...TUNING, ...(LEVELS[level] || {}) });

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
export function checkStroke(user, strokes, done, { leniency = 1, level = 'normal' } = {}) {
  const T = thresholds(level);
  const target = strokes[done];
  if (!target || !user.length) return { ok: false };
  const lenT = pathLength(target);
  const lenU = pathLength(user);
  const u = resample(user);
  const t = resample(target);
  const tol = T.live * leniency;
  const fwd = meanDist(u, t);
  const rev = meanDist(reversed(u), t);
  const dot = lenT < 16;
  const ends = Math.hypot(u[0][0] - t[0][0], u[0][1] - t[0][1]) <= tol * 1.7 && Math.hypot(u.at(-1)[0] - t.at(-1)[0], u.at(-1)[1] - t.at(-1)[1]) <= tol * 1.7;
  const length = dot ? lenU < 34 : lenU >= lenT * 0.45 && lenU <= lenT * 1.9 + 10;
  if (!dot && !isClosed(target) && rev <= tol && rev < fwd * T.backwards) return { ok: false, reversed: true };
  // A later stroke that fits clearly better was probably meant: an order slip.
  for (let j = done + 1; j < strokes.length; j += 1) {
    const d = meanDist(u, resample(strokes[j]));
    if (d <= tol && d < fwd * T.backwards) return { ok: false, early: j };
  }
  const closedOk = isClosed(target) && Math.min(fwd, rev) <= tol; // ゜ either way round
  return { ok: (fwd <= tol || closedOk) && (ends || closedOk || dot) && length, dist: fwd };
}

// ---- Whole character (Recall) ------------------------------------------------

function bounds(strokes) {
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  for (const [x, y] of strokes.flat()) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x0, y0, x1, y1, size: Math.max(x1 - x0, y1 - y0, 1), cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}

// Scale a drawing to a unit square by its larger side, centred. `box` keeps
// where it sat in the writing box, which tells small kana from full size.
export function normalize(strokes) {
  if (!strokes.flat().length) return { strokes: [], box: null };
  const box = bounds(strokes);
  const scaled = strokes.map(s => resample(s).map(([x, y]) => [(x - box.cx) / box.size + 0.5, (y - box.cy) / box.size + 0.5]));
  return { strokes: scaled, lens: scaled.map(pathLength), box };
}

// ゛ (2 strokes) or ゜ (1), always drawn last.
const markOf = ch => { const d = ch.normalize('NFD'); return /゙/.test(d) ? 'daku' : /゚/.test(d) ? 'handa' : null; };
const MARK_N = { daku: 2, handa: 1 };

// Trailing strokes that look like a mark: short (or a small loop), up and to
// the right of the rest. Returns how many, and which mark they make.
function drawnMark(strokes) {
  const box = bounds(strokes);
  let n = 0;
  for (let i = strokes.length - 1; i > 0 && n < 2; i -= 1) {
    const s = strokes[i];
    const len = pathLength(s);
    const cx = s.reduce((a, p) => a + p[0], 0) / s.length;
    const cy = s.reduce((a, p) => a + p[1], 0) / s.length;
    const small = len <= box.size * 0.35 || (isClosed(s) && len <= box.size * 0.6);
    if (!small || cx < box.cx || cy > box.cy) break;
    n += 1;
  }
  if (!n) return null;
  const last = strokes.at(-1);
  const kind = n === 2 ? 'daku' : isClosed(last) ? 'handa' : 'tick';
  return { n, kind, body: normalize(strokes.slice(0, strokes.length - n)) };
}

// A drawing scaled whole, plus its body alone when it seems to end in a mark.
function prepare(strokes) {
  const full = normalize(strokes);
  full.mark = drawnMark(strokes);
  return full;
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
    const n = MARK_N[markOf(ch)] || 0;
    tmplCache.set(ch, templatesOf(ch).map(t => ({
      ...normalize(t.strokes), variant: t.variant, raw: t.strokes,
      body: n ? normalize(t.strokes.slice(0, t.strokes.length - n)) : null,
    })));
  }
  return tmplCache.get(ch);
}

// Where writers put ゛ and ゜ varies a lot, so when a drawing ends in a mark
// the body is also compared on its own and the mark only has to be the right
// kind: a missing, extra or wrong mark costs MARK. The cheaper reading wins.
const MARK = 0.06;

// Distance from a drawing to one character, over its accepted variants.
export function distanceTo(drawing, ch) {
  const want = markOf(ch);
  const dm = drawing.mark;
  let best = null;
  for (const t of prepared(ch)) {
    if (Math.abs(t.strokes.length - drawing.strokes.length) <= 3) {
      const r = assign(drawing, t);
      if (!best || r.cost < best.cost) best = { ...r, tmpl: t, user: drawing };
    }
    if (!dm) continue;
    // Body against body; the drawn mark strokes map onto the model's marks.
    const body = t.body || t;
    if (Math.abs(body.strokes.length - dm.body.strokes.length) > 3) continue;
    const r = assign(dm.body, body);
    const same = dm.kind === want;
    const cost = r.cost + (same ? 0 : MARK);
    if (best && cost >= best.cost) continue;
    const nb = body.strokes.length;
    const marks = Array.from({ length: dm.n }, (_, k) => (same ? nb + k : -1));
    best = { cost, map: [...r.map, ...marks], pairs: r.pairs, tmpl: t, user: drawing };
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


// Order, direction and stroke count of a drawing matched to `want`'s strokes.
function analyse(r, out, T) {
  out.dist = r.cost;
  out.map = r.map;
  out.variant = r.tmpl.variant;
  out.tmpl = r.tmpl.raw;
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
  // Direction, on strokes long enough to tell (drawn and model) and not
  // closed loops: a dot's direction is not graded.
  r.map.forEach((j, i) => {
    if (j < 0) return;
    if (r.tmpl.lens[j] < 0.25 || r.user.lens[i] < 0.25 || isClosed(r.tmpl.strokes[j])) return;
    const { fwd, rev } = r.pairs[i][j];
    if (rev < fwd * T.reversed) out.reversed.push(i);
  });
  const types = [];
  if (out.extra.length || out.missing.length) types.push('shape');
  if (out.order.length) types.push('order');
  if (out.reversed.length) types.push('direction');
  out.types = types;
  out.ok = !types.length;
  return out;
}

// A turning stroke lifted at its corner (ア's first, ウ's last) is two
// strokes where one is due. Joining each pair that meets end to start, does
// the drawing become the target? Returns the joined drawing's match and
// which drawn strokes were joined.
function splitStroke(strokes, wanted, T) {
  const size = bounds(strokes).size;
  let best = null;
  for (let i = 0; i < strokes.length - 1; i += 1) {
    const a = strokes[i].at(-1);
    const b = strokes[i + 1][0];
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) > size * 0.1) continue;
    const joined = [...strokes.slice(0, i), [...strokes[i], ...strokes[i + 1]], ...strokes.slice(i + 2)];
    const drawing = prepare(joined);
    for (const c of wanted) {
      const r = distanceTo(drawing, c);
      if (r && r.cost <= T.accept && !r.map.includes(-1) && (!best || r.cost < best.r.cost)) best = { c, r, at: i };
    }
  }
  return best;
}

// Grades one box of writing against `want`. `accept` lists other characters
// that also count (ぢ for the prompt "ji" accepts じ).
export function evaluate(strokes, want, { accept = [], candidates = CANDIDATES, level = 'normal' } = {}) {
  const T = thresholds(level);
  strokes = strokes.filter(s => s.length);
  const out = { want, got: '', ok: false, types: [], order: [], reversed: [], extra: [], missing: [], split: [], map: [], dist: Infinity };
  if (!strokes.length) { out.types = ['shape']; return out; }
  const user = prepare(strokes);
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
    if (!r || r.cost > T.accept) continue;
    const twin = toHiragana(bestChar) === toHiragana(c);
    const near = r.cost <= best.cost + T.tie || (twin && r.cost <= best.cost * T.twin + 0.01);
    if (near && (!target || r.cost < target[1].cost)) target = [c, r];
  }

  // Not the target as drawn, or the target with a stroke too many: maybe a
  // stroke was split at its corner.
  if (!target || target[1].map.includes(-1)) {
    const split = splitStroke(strokes, wanted, T);
    if (split && (!target || split.r.cost < target[1].cost)) {
      const res = analyse(split.r, out, T);
      // Back to the drawn strokes' numbering: joined stroke `at` was two.
      const back = k => (k <= split.at ? k : k + 1);
      res.order = res.order.map(back);
      res.reversed = res.reversed.map(back);
      res.map = [...split.r.map.slice(0, split.at + 1), split.r.map[split.at], ...split.r.map.slice(split.at + 1)];
      res.split = [split.at, split.at + 1];
      res.got = sized(split.c);
      res.types = [...new Set(['shape', ...res.types])];
      res.ok = false;
      return res;
    }
  }

  if (!target) {
    out.got = best.cost <= T.unreadable ? sized(bestChar) : '';
    out.dist = best.cost;
    // Too rough to accept, even when the target is the nearest thing to it.
    const t = out.got && !wanted.includes(out.got) ? classifyPair(out.got, want) : 'other';
    out.types = [t === 'other' ? 'shape' : t];
    return out;
  }

  const [ch, r] = target;
  // Size decides small versus full size; the shape cannot.
  const got = sized(ch);
  out.got = got;
  if (got !== ch && !wanted.includes(got)) {
    out.dist = r.cost;
    out.types = [classifyPair(got, want)];
    return out;
  }
  return analyse(r, out, T);
}

// Grades a whole answer, one box per character. `strict` false lets order
// and direction slips through (they are still reported).
export function grade(cells, want, { strict = true, accept = [], level = 'normal' } = {}) {
  const chars = [...want];
  const results = chars.map((c, i) => evaluate(cells[i] || [], c, { level, accept: accept.map(a => [...a][i]).filter(a => a && a !== c) }));
  const given = results.map(r => r.got || '?').join('');
  const types = [...new Set(results.flatMap(r => r.types))];
  const soft = new Set(['order', 'direction']);
  const correct = types.every(t => !strict && soft.has(t));
  return { correct, given, types, results };
}
