// Input smoothing for the writing box: a speed-adaptive low-pass filter, the
// 1€ filter (Casiez, Roussel and Vogel, CHI 2012). A slow pen, where jitter
// shows, is smoothed hard; a fast one barely, so the line keeps up. It is the
// idea behind tablet drivers' smoothing and antichatter filters (see
// OpenTabletDriver's TabletDriverFilters, GPL), written here from the
// published formula rather than from that code.
//
// True to the input: a stroke starts exactly where the pen touched down and
// ends exactly where it lifted, and while drawing, the ink always reaches the
// pen tip. Points are [x, y] in the 109 box; times in milliseconds. No DOM.

// minCutoff (Hz): smoothing for a still pen; lower is smoother.
// beta: how fast smoothing lets go as the pen speeds up (per box unit/s).
// Tuned on simulated pen (120 Hz) and finger (60 Hz) input with jitter and
// tremor: Light takes out about 60% of the jaggedness and moves corners under
// 2 units with a pen (about 3 with a finger); Strong takes out about two
// thirds and moves corners 3-4 units. (tests/smoothing.test.js)
export const SMOOTHING = {
  off: null,
  light: { minCutoff: 5, beta: 0.03, dCutoff: 1 },
  strong: { minCutoff: 3, beta: 0.01, dCutoff: 1 },
};

const alpha = (cutoff, dt) => 1 / (1 + 1 / (2 * Math.PI * cutoff * dt));

// One stroke's filter. push() takes each raw point as it arrives.
export function createFilter(opts) {
  let prev = null;
  return {
    push(p, t) {
      if (!opts) return [p[0], p[1]];
      if (!prev) {
        prev = { x: p[0], y: p[1], dx: 0, dy: 0, t };
        return [p[0], p[1]];
      }
      const dt = Math.max((t - prev.t) / 1000, 0.001);
      // Speed, itself smoothed, sets how much to smooth the position.
      const ad = alpha(opts.dCutoff, dt);
      const dx = prev.dx + ad * ((p[0] - prev.x) / dt - prev.dx);
      const dy = prev.dy + ad * ((p[1] - prev.y) / dt - prev.dy);
      const a = alpha(opts.minCutoff + opts.beta * Math.hypot(dx, dy), dt);
      prev = { x: prev.x + a * (p[0] - prev.x), y: prev.y + a * (p[1] - prev.y), dx, dy, t };
      return [prev.x, prev.y];
    },
  };
}

// A whole stroke at once, from points [x, y, t]: what the writing box keeps
// when the pen lifts. The last point is where the pen actually lifted.
export function smoothStroke(pts, opts) {
  // Without times (older recordings) there is nothing to go on: as drawn.
  if (!opts || pts.length < 3 || pts[0][2] === undefined) return pts.map(p => [p[0], p[1]]);
  const f = createFilter(opts);
  const out = pts.map(p => f.push(p, p[2]));
  const end = pts.at(-1);
  const last = out.at(-1);
  if (Math.hypot(end[0] - last[0], end[1] - last[1]) > 0.2) out.push([end[0], end[1]]);
  else out[out.length - 1] = [end[0], end[1]];
  return out;
}

// SVG path through the points as gentle curves (midpoint quadratics): a
// cleaner line for the same points. Drawing only; grading uses the points.
export function curvePath(pts) {
  const r = n => Math.round(n * 10) / 10;
  if (!pts.length) return '';
  if (pts.length < 3) return `M${pts.map(p => `${r(p[0])},${r(p[1])}`).join('L')}${pts.length === 1 ? 'l0.1,0' : ''}`;
  let d = `M${r(pts[0][0])},${r(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i += 1) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2;
    const my = (pts[i][1] + pts[i + 1][1]) / 2;
    d += `Q${r(pts[i][0])},${r(pts[i][1])} ${r(mx)},${r(my)}`;
  }
  return `${d}L${r(pts.at(-1)[0])},${r(pts.at(-1)[1])}`;
}
