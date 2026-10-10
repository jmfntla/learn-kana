// Synthetic handwriting for tests: a kana's model strokes, bent the way a
// finger on glass bends them (whole-drawing scale, tilt and shear, each stroke
// nudged, wobble, ends trimmed, uneven point spacing). Seeded, so runs repeat.
import { strokesOf, pathLength, BIG_OF } from '../js/strokes.js';
import { makeRng } from '../js/engine.js';

export { makeRng };

const between = (rng, a, b) => a + (b - a) * rng();

function along(pts, rng) {
  // Re-walk the stroke at uneven spacing, as pointer events arrive.
  const out = [pts[0]];
  const len = pathLength(pts);
  let want = between(rng, 1.5, 4);
  let acc = 0;
  for (let i = 1; i < pts.length; i += 1) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const seg = Math.hypot(bx - ax, by - ay);
    let t = 0;
    while (acc + seg * (1 - t) >= want) {
      t += (want - acc) / seg;
      out.push([ax + (bx - ax) * t, ay + (by - ay) * t]);
      acc = 0;
      want = between(rng, 1.5, 4);
    }
    acc += seg * (1 - t);
  }
  out.push(pts.at(-1));
  return len ? out : pts;
}

function trim(pts, a, b) {
  const len = pathLength(pts);
  if (len < 8) return pts;
  const out = [];
  let at = 0;
  for (let i = 0; i < pts.length; i += 1) {
    if (i) at += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (at >= len * a && at <= len * (1 - b)) out.push(pts[i]);
  }
  return out.length >= 2 ? out : pts;
}

// quarter: written small, in the lower-left quarter of the box, as small
// kana are taught (from the full-size kana's strokes).
export function synth(source, rng, { mess = 1, quarter = false } = {}) {
  const ch = Array.isArray(source) ? null : source;
  const strokes = ch ? strokesOf(quarter ? BIG_OF.get(ch) || ch : ch) : source;
  const s = quarter ? between(rng, 0.4, 0.5) : between(rng, 0.78, 0.96);
  const qx = quarter ? -24 : 0;
  const qy = quarter ? 24 : 0;
  const ax = 1 + between(rng, -0.08, 0.08) * mess;
  const rot = between(rng, -5, 5) * mess * Math.PI / 180;
  const sh = between(rng, -0.06, 0.06) * mess;
  const ox = between(rng, -5, 5) * mess;
  const oy = between(rng, -5, 5) * mess;
  const g = ([x, y]) => {
    let u = (x - 54.5) * s * ax;
    let v = (y - 54.5) * s / ax;
    u += sh * v;
    return [54.5 + qx + ox * (quarter ? 0.4 : 1) + u * Math.cos(rot) - v * Math.sin(rot), 54.5 + qy + oy * (quarter ? 0.4 : 1) + u * Math.sin(rot) + v * Math.cos(rot)];
  };
  return strokes.map(st => {
    const cx = st.reduce((a, p) => a + p[0], 0) / st.length;
    const cy = st.reduce((a, p) => a + p[1], 0) / st.length;
    const dx = between(rng, -3, 3) * mess;
    const dy = between(rng, -3, 3) * mess;
    const sr = between(rng, -5, 5) * mess * Math.PI / 180;
    const ss = 1 + between(rng, -0.08, 0.08) * mess;
    const amp = 1.2 * mess;
    const f = between(rng, 2, 5);
    const ph = between(rng, 0, 6.28);
    const len = pathLength(st) || 1;
    let at = 0;
    const bent = st.map((p, i) => {
      if (i) at += Math.hypot(p[0] - st[i - 1][0], p[1] - st[i - 1][1]);
      const u = (p[0] - cx) * ss;
      const v = (p[1] - cy) * ss;
      const w = amp * Math.sin(f * (at / len) * 6.28 + ph);
      return g([cx + dx + u * Math.cos(sr) - v * Math.sin(sr) + w, cy + dy + u * Math.sin(sr) + v * Math.cos(sr) + w]);
    });
    return along(trim(bent, between(rng, 0, 0.06) * mess, between(rng, 0, 0.06) * mess), rng);
  });
}

// The same character drawn with two strokes swapped, or one drawn backwards.
export const swap = (strokes, a, b) => strokes.map((s, i) => (i === a ? strokes[b] : i === b ? strokes[a] : s));
export const flip = (strokes, k) => strokes.map((s, i) => (i === k ? [...s].reverse() : s));
