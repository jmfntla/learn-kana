// Simulated pen and finger input for the smoothing tests: a model stroke
// travelled at a human pace (slow at the ends, quick in the middle), sampled
// like pointer events, with sensor jitter and hand tremor added. Returns the
// noisy points [x, y, t] and the clean ones, so a filter can be scored.
import { pathLength } from '../js/strokes.js';

function gauss(rng) {
  const u = Math.max(rng(), 1e-9);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
}

// Position along the stroke at distance s.
function at(pts, s) {
  let acc = 0;
  for (let i = 1; i < pts.length; i += 1) {
    const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc + seg >= s && seg > 0) {
      const t = (s - acc) / seg;
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
    }
    acc += seg;
  }
  return pts.at(-1);
}

// jitter: sensor noise per sample (box units); tremor: slow hand wobble.
export function penStroke(pts, rng, { hz = 120, speed = 220, jitter = 0.5, tremor = 0.6 } = {}) {
  const len = pathLength(pts) || 1;
  const duration = Math.max(0.12, (len / speed) * 1.5); // seconds; the bell shape below averages 2/3 speed
  const n = Math.max(3, Math.round(duration * hz));
  const ph = rng() * 6.28;
  const f = 2 + rng() * 3; // tremor, Hz
  const noisy = [];
  const clean = [];
  for (let k = 0; k <= n; k += 1) {
    const u = k / n;
    const s = len * (u - Math.sin(2 * Math.PI * u) / (2 * Math.PI)); // slow, fast, slow
    const p = at(pts, s);
    const t = u * duration;
    const w = tremor * Math.sin(2 * Math.PI * f * t + ph);
    clean.push(p);
    noisy.push([p[0] + w + gauss(rng) * jitter, p[1] - w + gauss(rng) * jitter, Math.round(t * 1000)]);
  }
  return { noisy, clean };
}

// Mean and worst distance from points to the clean stroke's line.
export function deviation(points, clean) {
  const toLine = p => {
    let best = Infinity;
    for (let i = 1; i < clean.length; i += 1) {
      const [a, b] = [clean[i - 1], clean[i]];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const l2 = dx * dx + dy * dy || 1e-9;
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
      best = Math.min(best, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy));
    }
    return best;
  };
  const d = points.map(toLine);
  return { mean: d.reduce((a, b) => a + b, 0) / d.length, max: Math.max(...d) };
}

// How jagged a line looks: mean bend between neighbouring 1-unit steps.
export function roughness(points) {
  const out = [points[0]];
  let acc = 0;
  for (let i = 1; i < points.length; i += 1) {
    acc += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    if (acc >= 1) { out.push(points[i]); acc = 0; }
  }
  let s = 0;
  for (let i = 1; i < out.length - 1; i += 1) s += Math.hypot(out[i - 1][0] - 2 * out[i][0] + out[i + 1][0], out[i - 1][1] - 2 * out[i][1] + out[i + 1][1]);
  return out.length > 2 ? s / (out.length - 2) : 0;
}
