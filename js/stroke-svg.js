// Kana drawn from their strokes, as SVG markup. Pure strings, no DOM, so help
// demos and tests can use it too. Several characters sit side by side, one
// 109 box each (きゃ is two boxes, the small ゃ already low in its own).
//
// kind:
//   'order'  every stroke, later strokes lighter, a dot where each starts
//   'anim'   strokes draw themselves in order (CSS), numbered, over a ghost
//   'frame'  strokes up to `upto`: earlier ones grey, the newest in ink
//   'ghost'  every stroke, faint: the model to trace over
import { BOX, pathsOf, strokesOf, pathLength } from './strokes.js';

const r1 = n => Math.round(n * 10) / 10;
const sec = n => `${Number(n.toFixed(2))}s`;

// Every stroke of the text in writing order, with its box offset.
export function strokeList(text) {
  const out = [];
  [...String(text)].forEach((ch, cell) => {
    const paths = pathsOf(ch);
    strokesOf(ch).forEach((pts, i) => out.push({ ch, cell, i, d: paths[i], pts, len: pathLength(pts) }));
  });
  return out;
}

// Seconds each stroke takes to draw, and when it starts: longer strokes take
// longer, with a short lift of the pen between strokes.
export function timing(list, { speed = 1 } = {}) {
  let t = 0;
  return list.map(s => {
    const dur = (0.22 + (s.len / BOX) * 0.45) / speed;
    const at = { delay: t, dur };
    t += dur + 0.14 / speed;
    return at;
  });
}

export function totalTime(text, opts) {
  const list = strokeList(text);
  const t = timing(list, opts);
  return t.length ? t.at(-1).delay + t.at(-1).dur : 0;
}

// Where a stroke number goes: a little behind the stroke's start, so it
// never sits on the line itself.
function numberAt(pts) {
  const [x, y] = pts[0];
  const q = pts[Math.min(pts.length - 1, 3)];
  const dx = q[0] - x;
  const dy = q[1] - y;
  const n = Math.hypot(dx, dy) || 1;
  const nx = Math.min(BOX - 5, Math.max(5, x - (dx / n) * 8 - (dy / n) * 4));
  const ny = Math.min(BOX - 4, Math.max(8, y - (dy / n) * 8 + (dx / n) * 4 + 3.5));
  return [r1(nx), r1(ny)];
}

// Practice-paper box: a frame and a dashed cross (十字), one per character.
export function guideSvg(cells = 1) {
  const h = BOX / 2;
  let g = '<g class="sv-guide">';
  for (let c = 0; c < cells; c += 1) {
    const x = c * BOX;
    g += `<rect x="${x + 0.5}" y="0.5" width="${BOX - 1}" height="${BOX - 1}" rx="4"/><line x1="${x + h}" y1="3" x2="${x + h}" y2="${BOX - 3}"/><line x1="${x + 3}" y1="${h}" x2="${x + BOX - 3}" y2="${h}"/>`;
  }
  return `${g}</g>`;
}

export function strokeSvg(text, { kind = 'order', upto = Infinity, numbers = false, ghost = false, guide = false, cls = '', label = '', speed = 1 } = {}) {
  const list = strokeList(text);
  const cells = Math.max(1, [...String(text)].length);
  const times = timing(list, { speed });
  const shift = s => (s.cell ? ` transform="translate(${s.cell * BOX} 0)"` : '');
  let body = guide ? guideSvg(cells) : '';
  if (ghost || kind === 'ghost') body += `<g class="sv-ghost">${list.map(s => `<path d="${s.d}"${shift(s)}/>`).join('')}</g>`;
  if (kind !== 'ghost') {
    const shown = kind === 'frame' ? list.slice(0, upto) : list;
    const last = shown.length - 1;
    body += '<g class="sv-ink">';
    shown.forEach((s, k) => {
      const [x, y] = s.pts[0];
      let attrs = '';
      let dot = '';
      if (kind === 'anim') {
        attrs = ` class="st" pathLength="1" style="--del:${sec(times[k].delay)};--dur:${sec(times[k].dur)}"`;
        dot = `<circle class="sd" cx="${r1(x)}" cy="${r1(y)}" r="3.6" style="--del:${sec(times[k].delay)}"/>`;
      } else if (kind === 'frame') {
        attrs = k === last ? ' class="cur"' : ' class="past"';
        if (k === last) dot = `<circle class="sd" cx="${r1(x)}" cy="${r1(y)}" r="4.5"/>`;
      } else {
        // order: each character's first stroke darkest
        const n = strokesOf(s.ch).length;
        const o = (n > 1 ? 1 - (s.i / (n - 1)) * 0.62 : 1).toFixed(2);
        attrs = ` style="opacity:${o}"`;
        dot = `<circle class="sd" cx="${r1(x)}" cy="${r1(y)}" r="4.2" style="opacity:${o}"/>`;
      }
      const num = numbers ? `<text class="sn"${kind === 'anim' ? ` style="--del:${sec(times[k].delay)}"` : ''} x="${numberAt(s.pts)[0]}" y="${numberAt(s.pts)[1]}">${k + 1}</text>` : '';
      body += `<g${shift(s)}><path d="${s.d}"${attrs}/>${dot}${num}</g>`;
    });
    body += '</g>';
  }
  const aria = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg class="sv sv-${kind}${cls ? ` ${cls}` : ''}" viewBox="0 0 ${BOX * cells} ${BOX}" ${aria}>${body}</svg>`;
}

// The classic stroke-order strip: one small frame per stroke.
export function strokeFrames(text, { cls = '' } = {}) {
  const n = strokeList(text).length;
  return Array.from({ length: n }, (_, k) => strokeSvg(text, { kind: 'frame', upto: k + 1, cls })).join('');
}
