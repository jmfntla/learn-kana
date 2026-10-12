// The writing surface: one practice-paper box per kana, drawn with a finger,
// pen or mouse. Three stages:
//   trace   the model in grey underneath; each stroke is checked as it lands
//   guided  an empty box; each stroke is checked as it lands, a hint after two misses
//   recall  an empty box; the whole answer is graded on OK
//   record  an empty box; OK hands back the strokes, ungraded (?record)
//   free    after giving up: the model in grey to trace freely, unchecked;
//           the OK key reads Next
// Ink lives in the 109 box KanjiVG uses, so it compares with the model as is.
import { BOX, strokesOf, templatesOf } from './strokes.js';
import { strokeSvg, guideSvg, strokeList, timing } from './stroke-svg.js';
import { checkStroke, grade, evaluate } from './handwriting.js';
import { SMOOTHING, createFilter, smoothStroke, curvePath } from './smoothing.js';

const r1 = n => Math.round(n * 10) / 10;
const dOf = curvePath; // ink is drawn as gentle curves through its points

// Points closer than this add nothing but weight.
function thin(pts, gap = 0.6) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i += 1) {
    const q = out.at(-1);
    if (Math.hypot(pts[i][0] - q[0], pts[i][1] - q[1]) >= gap) out.push(pts[i]);
  }
  if (pts.length > 1) out.push(pts.at(-1));
  return out;
}
const NS = 'http://www.w3.org/2000/svg';


// Writing box sizes, smallest first (Settings and the setup of drills that
// write). The scale itself lives in CSS (:root[data-box]).
export const BOX_SIZES = ['s', 'm', 'l', 'xl'];
const LENIENCY = { trace: 1, guided: 1.3 };
// Stages where strokes go down freely and any box can be picked.
const FREE_HAND = new Set(['recall', 'record', 'free']);

export function createWriter(root, { onDone = () => {}, onLockedTap = () => {}, onChange = () => {}, onNext = () => {} } = {}) {
  root.classList.add('writer');
  root.innerHTML = `
    <div class="w-cells" hidden></div>
    <div class="w-box">
      <svg class="sv w-pad" viewBox="0 0 ${BOX} ${BOX}" role="img" aria-label="Writing box">
        ${guideSvg(1)}<g class="w-model"></g><g class="w-ink"></g><g class="w-mark"></g>
      </svg>
    </div>
    <div class="w-keys">
      <button type="button" class="pk fn" data-undo>Undo</button>
      <button type="button" class="pk fn" data-clear>Clear</button>
      <button type="button" class="pk fn ok" data-ok>OK</button>
    </div>`;
  const pad = root.querySelector('.w-pad');
  const model = root.querySelector('.w-model');
  const inkG = root.querySelector('.w-ink');
  const markG = root.querySelector('.w-mark');
  const cellsEl = root.querySelector('.w-cells');

  let st = null; // the current answer: text, stage, cells, progress
  let live = null; // the stroke being drawn
  let penSeen = false;
  let idle = 0;

  // smooth: 'off' | 'light' | 'strong' (smoothing.js). Grading sees the
  // smoothed strokes, as drawn; the recorder hands back the raw ones.
  function load({ text, stage = 'recall', strict = true, accept = [], level = 'normal', smooth = 'light' }) {
    clearTimeout(idle);
    st = {
      text, stage, strict, accept, level,
      chars: [...text],
      cells: [...text].map(() => []),
      raw: [...text].map(() => []), // the same strokes unsmoothed, [x, y, ms]
      smooth: SMOOTHING[smooth] || null,
      at: 0, // current cell
      next: 0, // live stages: next stroke expected in the current cell
      misses: 0, // live stages: rejected tries on the current stroke
      hinted: false,
      slips: new Set(),
      locked: false,
      pointer: '',
    };
    root.dataset.stage = stage;
    root.classList.remove('done');
    render();
  }

  function strokes() { return strokesOf(st.chars[st.at]); }

  function render() {
    inkG.innerHTML = st.cells[st.at].map(s => `<path d="${dOf(s)}"/>`).join('');
    markG.innerHTML = '';
    inkG.classList.remove('dim');
    model.classList.remove('sv-anim');
    renderModel();
    renderCells();
    const ok = root.querySelector('[data-ok]');
    ok.hidden = st.stage !== 'recall' && st.stage !== 'record' && st.stage !== 'free';
    ok.textContent = st.stage === 'free' ? 'Next' : 'OK';
    onChange();
  }

  // Trace shows the model; both live stages mark where the next stroke starts
  // once a hint has been needed.
  function renderModel() {
    const ch = st.chars[st.at];
    let html = '';
    if (st.stage === 'trace' || st.stage === 'free') html += strokeSvg(ch, { kind: 'ghost' }).replace(/^<svg[^>]*>|<\/svg>$/g, '');
    if (st.stage === 'free') {
      // Unchecked, so the dot just follows the number of strokes drawn.
      const s = strokes()[st.cells[st.at].length];
      if (s) html += `<circle class="w-start" cx="${r1(s[0][0])}" cy="${r1(s[0][1])}" r="4.2"/>`;
    }
    if (st.stage === 'trace' || st.stage === 'guided') {
      const s = strokes()[st.next];
      if (s && (st.stage === 'trace' || st.misses >= 2)) html += `<circle class="w-start" cx="${r1(s[0][0])}" cy="${r1(s[0][1])}" r="4.2"/>`;
    }
    model.innerHTML = html;
  }

  function renderCells() {
    cellsEl.hidden = st.chars.length < 2;
    if (cellsEl.hidden) return;
    cellsEl.innerHTML = st.chars.map((c, i) => `<button type="button" class="w-cell${i === st.at ? ' on' : ''}" data-i="${i}" aria-label="Box ${i + 1}">
      <svg class="sv" viewBox="0 0 ${BOX} ${BOX}" aria-hidden="true">${guideSvg(1)}<g class="w-ink">${st.cells[i].map(s => `<path d="${dOf(s)}"/>`).join('')}</g></svg></button>`).join('');
  }

  // ---- Pointer input ---------------------------------------------------------
  const toBox = e => {
    const r = pad.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * BOX, ((e.clientY - r.top) / r.height) * BOX];
  };

  pad.addEventListener('pointerdown', e => {
    if (!st) return;
    if (st.locked) { onLockedTap(); return; }
    if (live) return; // one finger at a time
    if (e.pointerType === 'pen') penSeen = true;
    else if (e.pointerType === 'touch' && penSeen) return; // palm under a pen
    e.preventDefault();
    clearTimeout(idle);
    try { pad.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    const el = document.createElementNS(NS, 'path');
    inkG.appendChild(el);
    const p = toBox(e);
    const filter = createFilter(st.smooth);
    filter.push(p, 0);
    live = { id: e.pointerId, t0: e.timeStamp, raw: [[p[0], p[1], 0]], pts: [p], filter, el };
    st.pointer = e.pointerType;
    el.setAttribute('d', dOf(live.pts));
  });

  pad.addEventListener('pointermove', e => {
    if (!live || e.pointerId !== live.id) return;
    const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    let p = null;
    for (const ev of events.length ? events : [e]) {
      p = toBox(ev);
      const t = Math.max(0, ev.timeStamp - live.t0);
      live.raw.push([p[0], p[1], t]);
      const f = live.filter.push(p, t);
      const q = live.pts.at(-1);
      if (Math.hypot(f[0] - q[0], f[1] - q[1]) >= 0.6) live.pts.push(f);
    }
    // The smoothed line, then on to the pen tip: no gap behind the pen.
    live.el.setAttribute('d', dOf(p ? [...live.pts, p] : live.pts));
  });

  const end = e => {
    if (!live || e.pointerId !== live.id) return;
    const { raw, el } = live;
    live = null;
    if (st.locked) { el.remove(); return; }
    // The whole stroke smoothed once more, ending where the pen lifted.
    const pts = thin(smoothStroke(raw, st.smooth));
    el.setAttribute('d', dOf(pts));
    if (st.stage === 'recall' || st.stage === 'record' || st.stage === 'free') {
      st.cells[st.at].push(pts);
      st.raw[st.at].push(raw);
      renderCells();
      if (st.stage === 'free') renderModel();
      onChange();
      if (st.stage === 'recall') idle = setTimeout(autoNext, 650);
      return;
    }
    liveCheck(pts, el, raw);
  };
  pad.addEventListener('pointerup', end);
  pad.addEventListener('pointercancel', end);

  // ---- Trace and Guided: one stroke at a time --------------------------------
  function liveCheck(pts, el, raw) {
    const r = checkStroke(pts, strokes(), st.next, { leniency: LENIENCY[st.stage], level: st.level });
    if (r.ok) {
      st.cells[st.at].push(pts);
      st.raw[st.at].push(raw);
      st.next += 1;
      st.misses = 0;
      markG.innerHTML = '';
      if (st.next >= strokes().length) return cellDone();
      renderModel();
      renderCells();
      return;
    }
    if (r.reversed) st.slips.add('direction');
    if (r.early !== undefined) st.slips.add('order');
    el.classList.add('bad');
    setTimeout(() => el.classList.add('gone'), 260);
    setTimeout(() => el.remove(), 700);
    st.misses += 1;
    if (st.misses === 2) hint();
    renderModel();
  }

  // The stroke draws itself once, then stays faint to trace over.
  function hint() {
    st.hinted = true;
    const s = strokeList(st.chars[st.at])[st.next];
    const [t] = timing([s]);
    markG.innerHTML = `<g class="sv-anim w-hint"><path class="st" pathLength="1" d="${s.d}" style="--del:0s;--dur:${t.dur.toFixed(2)}s"/></g>`;
  }

  function cellDone() {
    markG.innerHTML = '';
    renderCells();
    if (st.at < st.chars.length - 1) {
      st.locked = true;
      setTimeout(() => {
        st.locked = false;
        st.at += 1;
        st.next = 0;
        st.misses = 0;
        render();
      }, 280);
      return;
    }
    const types = [...st.slips];
    if (st.hinted && !types.length) types.push('shape');
    const soft = types.every(t => t === 'order' || t === 'direction');
    finish({ correct: !st.hinted && (!types.length || (!st.strict && soft)), given: st.hinted ? '' : st.text, types, results: null });
  }

  // ---- Recall: write freely, grade on OK ------------------------------------
  // A box that already reads as the right kana moves on by itself.
  function autoNext() {
    if (!st || st.locked || st.stage !== 'recall') return;
    const cell = st.cells[st.at];
    const fewest = Math.min(...templatesOf(st.chars[st.at]).map(t => t.strokes.length));
    if (cell.length < fewest) return;
    const r = evaluate(cell, st.chars[st.at], { level: st.level, accept: st.accept.map(a => [...a][st.at]).filter(Boolean) });
    if (!r.ok) return;
    if (st.at < st.chars.length - 1) select(st.at + 1);
    else submit();
  }

  function submit() {
    if (!st || st.locked) return;
    clearTimeout(idle);
    if (st.stage !== 'recall' && st.stage !== 'record') return;
    if (!st.cells.some(c => c.length)) return;
    if (st.at < st.chars.length - 1 && !st.cells[st.at + 1].length) { select(st.at + 1); return; }
    if (st.stage === 'record') {
      st.locked = true;
      // Raw strokes with times, so the tuning report can try any smoothing.
      onDone({ cells: st.raw.map(c => c.map(s => s.map(([x, y, t]) => [r1(x), r1(y), Math.round(t)]))), pointer: st.pointer });
      return;
    }
    const g = grade(st.cells, st.text, { strict: st.strict, accept: st.accept, level: st.level });
    finish({ ...g });
  }

  function finish(result) {
    st.locked = true;
    root.classList.add('done');
    const res = { ...result, stage: st.stage, hinted: st.hinted };
    show(res);
    onDone(res);
  }

  // ---- Feedback ---------------------------------------------------------------
  // Recall: the slips in seal red, numbered in the order they were drawn; a
  // backwards stroke gets a dot where it should have started. A miss then
  // replays the model over the dimmed ink.
  function show(res) {
    if (st.stage === 'recall' && res.results) {
      const r = res.results[st.at];
      if (st.chars.length > 1) {
        // Land on the first box with a slip, else stay put.
        const first = res.results.findIndex(x => !x.ok);
        if (first >= 0 && first !== st.at) { st.at = first; render(); return show(res); }
      }
      markSlips(r);
    }
    if (!res.correct) setTimeout(() => replay(), 450);
  }

  function markSlips(r) {
    // A stroke split at its corner: only the two halves are wrong.
    const bad = new Set([...r.order, ...r.reversed, ...r.extra, ...(r.split || [])]);
    const wrongShape = !(r.split || []).length && r.types.some(t => t !== 'order' && t !== 'direction');
    [...inkG.children].forEach((p, i) => { if (bad.has(i) || wrongShape) p.classList.add('bad'); });
    let marks = '';
    if (r.order.length) {
      st.cells[st.at].forEach((s, i) => {
        if (!s.length) return;
        marks += `<text class="w-n${bad.has(i) ? ' bad' : ''}" x="${r1(Math.max(5, s[0][0] - 6))}" y="${r1(Math.max(9, s[0][1] - 4))}">${i + 1}</text>`;
      });
    }
    if (r.tmpl) {
      for (const i of r.reversed) {
        const t = r.tmpl[r.map[i]];
        if (t) marks += `<circle class="w-should" cx="${r1(t[0][0])}" cy="${r1(t[0][1])}" r="4"/>`;
      }
    }
    markG.innerHTML = marks;
  }

  function replay() {
    if (!st) return;
    inkG.classList.add('dim');
    const ch = st.chars[st.at];
    // Your order is already numbered on the ink; the model's drawing shows its own.
    const numbered = !!markG.querySelector('.w-n');
    model.innerHTML = strokeSvg(ch, { kind: 'anim', ghost: true, numbers: !numbered }).replace(/^<svg[^>]*>|<\/svg>$/g, '');
    model.classList.add('sv-anim');
  }

  // ---- Keys -------------------------------------------------------------------
  function select(i) {
    if (!st || st.locked || !FREE_HAND.has(st.stage) || i === st.at) return;
    clearTimeout(idle);
    st.at = i;
    render();
  }

  function undo() {
    if (!st || st.locked) return;
    clearTimeout(idle);
    if (FREE_HAND.has(st.stage)) {
      if (!st.cells[st.at].length && st.at > 0) { select(st.at - 1); return; }
      st.cells[st.at].pop();
      st.raw[st.at].pop();
    } else if (st.next > 0) {
      st.cells[st.at].pop();
      st.raw[st.at].pop();
      st.next -= 1;
      st.misses = 0;
    }
    render();
  }

  function clear() {
    if (!st || st.locked) return;
    clearTimeout(idle);
    st.cells[st.at] = [];
    st.raw[st.at] = [];
    if (st.stage === 'trace' || st.stage === 'guided') { st.next = 0; st.misses = 0; }
    render();
  }

  root.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || !st) return;
    if (st.locked && b.closest('.w-keys')) { onLockedTap(); return; }
    if (b.dataset.undo !== undefined) undo();
    else if (b.dataset.clear !== undefined) clear();
    else if (b.dataset.ok !== undefined) (st.stage === 'free' ? onNext() : submit());
    else if (b.dataset.i !== undefined) select(Number(b.dataset.i));
  });

  // Out of time, or given up: lock and show the model.
  function reveal() {
    if (!st || st.locked) return;
    clearTimeout(idle);
    st.locked = true;
    root.classList.add('done');
    replay();
  }

  // Given up: the model draws itself once in grey, then stays to trace over
  // as often as you like. Nothing is checked; Next moves on.
  function practice() {
    if (!st) return;
    clearTimeout(idle);
    st.stage = 'free';
    st.locked = false;
    st.at = 0;
    st.cells = st.chars.map(() => []);
    st.raw = st.chars.map(() => []);
    root.dataset.stage = 'free';
    root.classList.remove('done');
    render();
    model.innerHTML = strokeSvg(st.chars[st.at], { kind: 'anim' }).replace(/^<svg[^>]*>|<\/svg>$/g, '');
    model.classList.add('sv-anim');
  }

  return {
    load,
    submit,
    reveal,
    practice,
    undo,
    clear,
    replay,
    get state() { return st; },
    get empty() { return !st || !st.cells.some(c => c.length); },
    destroy() { clearTimeout(idle); root.innerHTML = ''; root.classList.remove('writer', 'done'); },
  };
}
