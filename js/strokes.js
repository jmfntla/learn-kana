// Stroke geometry for every kana: KanjiVG paths turned into point lists, the
// stroke-count variants handwriting really uses, and small/large pairs.
// No DOM, so it runs under `node --test`.
import { STROKES } from './strokes-data.js';

export const BOX = 109; // KanjiVG's square, y down

export const STROKE_CHARS = Object.keys(STROKES);

export function hasStrokes(text) {
  return [...String(text)].every(c => STROKES[c]);
}

export function pathsOf(ch) {
  if (BIG_OF.has(ch)) return strokesOf(ch).map(pts => `M${pts.map(([x, y]) => `${Math.round(x * 10) / 10},${Math.round(y * 10) / 10}`).join('L')}`);
  return STROKES[ch] || [];
}

export function strokeCount(ch) {
  return pathsOf(ch).length;
}

// SVG path data to points. Curves are flattened into short chords; KanjiVG
// only uses M and c, the rest is here so hand-made paths work too.
export function parsePath(d, steps = 8) {
  const pts = [];
  const toks = String(d).match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/gi) || [];
  let i = 0;
  let cmd = '';
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  let cx = 0; // last control point, for S
  let cy = 0;
  const num = () => Number(toks[i++]);
  const cubic = (x1, y1, x2, y2, ex, ey) => {
    for (let k = 1; k <= steps; k += 1) {
      const t = k / steps;
      const u = 1 - t;
      pts.push([
        u * u * u * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * ex,
        u * u * u * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * ey,
      ]);
    }
    cx = x2; cy = y2; x = ex; y = ey;
  };
  while (i < toks.length) {
    if (/[a-zA-Z]/.test(toks[i])) cmd = toks[i++];
    const rel = cmd === cmd.toLowerCase();
    const ox = rel ? x : 0;
    const oy = rel ? y : 0;
    switch (cmd.toUpperCase()) {
      case 'M':
        x = ox + num(); y = oy + num(); sx = x; sy = y;
        pts.push([x, y]);
        cmd = rel ? 'l' : 'L'; // extra pairs after M are lines
        cx = x; cy = y;
        break;
      case 'L': x = ox + num(); y = oy + num(); pts.push([x, y]); cx = x; cy = y; break;
      case 'H': x = ox + num(); pts.push([x, y]); cx = x; cy = y; break;
      case 'V': y = oy + num(); pts.push([x, y]); cx = x; cy = y; break;
      case 'C': {
        const a = [num(), num(), num(), num(), num(), num()];
        cubic(ox + a[0], oy + a[1], ox + a[2], oy + a[3], ox + a[4], oy + a[5]);
        break;
      }
      case 'S': {
        const a = [num(), num(), num(), num()];
        cubic(2 * x - cx, 2 * y - cy, ox + a[0], oy + a[1], ox + a[2], oy + a[3]);
        break;
      }
      case 'Z': x = sx; y = sy; pts.push([x, y]); break;
      default: i += 1; // unsupported command: skip a token rather than loop forever
    }
  }
  return pts;
}

const cache = new Map();
// Strokes of one character as point lists in the 109 box.
export function strokesOf(ch) {
  if (!cache.has(ch)) cache.set(ch, BIG_OF.has(ch) ? smallStrokes(BIG_OF.get(ch)) : pathsOf(ch).map(d => parsePath(d)));
  return cache.get(ch);
}

// Small kana are written in the lower-left quarter of the box, as horizontal
// writing places them: the full-size kana's strokes, scaled into that
// quarter. (KanjiVG puts them low and centred; the checker and every model
// drawing use this placement instead, so what is shown is what is graded.)
const SMALL_AT = { scale: 0.46, x: 4, y: 54 };
function smallStrokes(big) {
  return strokesOf(big).map(s => s.map(([x, y]) => [x * SMALL_AT.scale + SMALL_AT.x, y * SMALL_AT.scale + SMALL_AT.y]));
}

export function pathLength(pts) {
  let n = 0;
  for (let i = 1; i < pts.length; i += 1) n += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return n;
}

// ---- Variants --------------------------------------------------------------
// Fonts join some strokes that textbooks keep apart, and learners copy the
// fonts: き with its last two strokes as one, さ likewise, こ and り in one
// stroke. About half of native writers draw そ in two strokes. These count as
// correct; the stroke guide still teaches the textbook form.
// (docs/research/STROKES.md)
const JOINS = { き: [2, 3], さ: [1, 2], こ: [0, 1], り: [0, 1] };
const SPLITS = { そ: 0 };

const strip = c => c.normalize('NFD').replace(/[゙゚]/g, '').normalize('NFC');

// Where a stroke first turns sharply: the end of そ's short top stroke.
// Directions are compared a few units either side along the path, so dense
// points on a rounded corner still add up to the turn.
export function firstCorner(pts, minAngle = 1.6, reach = 7) {
  const at = [0];
  for (let i = 1; i < pts.length; i += 1) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const back = i => { let j = i; while (j > 0 && at[i] - at[j] < reach) j -= 1; return j; };
  const fwd = i => { let j = i; while (j < pts.length - 1 && at[j] - at[i] < reach) j += 1; return j; };
  let best = -1;
  let bestTurn = 0;
  for (let i = 1; i < pts.length - 1; i += 1) {
    if (at[i] < reach || at.at(-1) - at[i] < reach) continue;
    const p = pts[back(i)];
    const q = pts[fwd(i)];
    const a = [pts[i][0] - p[0], pts[i][1] - p[1]];
    const b = [q[0] - pts[i][0], q[1] - pts[i][1]];
    const turn = Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b) || 1))));
    if (turn >= minAngle && turn > bestTurn) { best = i; bestTurn = turn; }
    else if (best >= 0 && turn < minAngle) return best; // first sharp turn is over
  }
  return best;
}

// Every accepted way to write `ch`: the textbook strokes first, then variants.
// Voiced kana inherit their root's variants (ぎ is き plus ゛).
export function templatesOf(ch) {
  const base = strokesOf(ch);
  if (!base.length) return [];
  const out = [{ strokes: base, variant: null }];
  const root = strip(ch);
  if (JOINS[root]) {
    const [a, b] = JOINS[root];
    const joined = [...base.slice(0, a), [...base[a], ...base[b]], ...base.slice(b + 1)];
    out.push({ strokes: joined, variant: 'joined' });
  }
  if (SPLITS[root] !== undefined) {
    const s = SPLITS[root];
    const at = firstCorner(base[s]);
    if (at > 0) out.push({ strokes: [...base.slice(0, s), base[s].slice(0, at + 1), base[s].slice(at), ...base.slice(s + 1)], variant: 'split' });
  }
  return out;
}

// ---- Small kana ------------------------------------------------------------
// Small kana have the same strokes as the full-size ones; only size and
// place in the box tell them apart.
const SMALL = 'ぁぃぅぇぉっゃゅょゎゕゖァィゥェォッャュョヮヵヶ';
const BIG = 'あいうえおつやゆよわかけアイウエオツヤユヨワカケ';
export const SMALL_OF = new Map([...BIG].map((c, i) => [c, SMALL[i]]));
export const BIG_OF = new Map([...SMALL].map((c, i) => [c, BIG[i]]));
export const isSmall = c => BIG_OF.has(c);
