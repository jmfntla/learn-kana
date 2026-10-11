// Handwriting recorder, for tuning the checker on real writing. Dev only:
// open the app with ?record. Each sample is one kana written in the box,
// labelled with what the writer meant to do:
//   right      written as taught
//   order      the right strokes, on purpose in the wrong order
//   direction  one stroke on purpose backwards
//   other      a different kana on purpose (a lookalike, the other script...)
// Samples stay in this browser until exported as JSON for tests/fixtures/ink/
// (format: tests/fixtures/ink/README.md).
import { ITEMS } from './data.js';
import { createWriter } from './ink.js';
import { strokeSvg } from './stroke-svg.js';
import { BIG_OF } from './strokes.js';

const KEY = 'kuro.ink';
const LABELS = [['right', 'Right'], ['order', 'Order'], ['direction', 'Direction'], ['other', 'Other kana']];
const CHARS = [...new Set(ITEMS.flatMap(i => [...i.kana]))];
const ROMAJI = new Map(ITEMS.filter(i => [...i.kana].length === 1).map(i => [i.kana, i.romaji]));

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
}
function save(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* storage full or blocked */ }
}

const script = c => (c.codePointAt(0) >= 0x30a0 ? 'k' : 'h');

export function startRecorder() {
  let samples = load();
  let label = 'right';
  let scripts = 'both';
  let kana = '';

  const el = document.createElement('div');
  el.className = 'rec';
  el.innerHTML = `
    <div class="rec-top">
      <a class="icon-btn" href="./" aria-label="Close"><svg><use href="#i-x"/></svg></a>
      <span class="rec-n"><b id="rec-n">0</b> saved</span>
      <button type="button" class="ghost" id="rec-export">Export</button>
    </div>
    <div class="seg" id="rec-label">${LABELS.map(([v, l]) => `<button type="button" data-v="${v}">${l}</button>`).join('')}</div>
    <div class="seg" id="rec-script"><button type="button" data-v="h" class="jp">ひ</button><button type="button" data-v="k" class="jp">カ</button><button type="button" data-v="both">Both</button></div>
    <div class="rec-prompt"><span class="rec-cell" id="rec-kana"></span><span class="sp-tag" id="rec-small" hidden>small</span><span id="rec-rom"></span></div>
    <div id="rec-writer"></div>
    <button type="button" class="pk fn rec-skip" id="rec-skip">Skip</button>`;
  document.body.appendChild(el);
  document.body.style.overflow = 'hidden';

  const writer = createWriter(el.querySelector('#rec-writer'), {
    onDone: ({ cells, pointer }) => {
      const box = Math.round(el.querySelector('.w-pad').getBoundingClientRect().width);
      samples.push({ k: kana, label, s: cells[0], pointer, box, at: new Date().toISOString().slice(0, 10) });
      save(samples);
      next();
    },
  });

  // The kana with the fewest samples under the current label comes next.
  function next() {
    const pool = CHARS.filter(c => scripts === 'both' || script(c) === scripts);
    const count = c => samples.filter(x => x.k === c && x.label === label).length;
    const least = Math.min(...pool.map(count));
    const choices = pool.filter(c => count(c) === least);
    kana = choices[Math.floor(Math.random() * choices.length)];
    // Drawn in a box at its size and place, so a small kana shows as small.
    el.querySelector('#rec-kana').innerHTML = strokeSvg(kana, { guide: true, label: kana });
    el.querySelector('#rec-small').hidden = !BIG_OF.has(kana);
    el.querySelector('#rec-rom').textContent = ROMAJI.get(kana) || ROMAJI.get(BIG_OF.get(kana)) || '';
    el.querySelector('#rec-n').textContent = samples.length;
    el.querySelectorAll('#rec-label button').forEach(b => b.classList.toggle('on', b.dataset.v === label));
    el.querySelectorAll('#rec-script button').forEach(b => b.classList.toggle('on', b.dataset.v === scripts));
    writer.load({ text: kana, stage: 'record' });
  }

  el.querySelectorAll('#rec-label button').forEach(b => b.addEventListener('click', () => { label = b.dataset.v; next(); }));
  el.querySelectorAll('#rec-script button').forEach(b => b.addEventListener('click', () => { scripts = b.dataset.v; next(); }));
  el.querySelector('#rec-skip').addEventListener('click', next);
  el.querySelector('#rec-export').addEventListener('click', () => {
    const json = JSON.stringify({ format: 'kuro-ink-1', samples }, null, 1);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    a.download = `kuro-ink-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    navigator.clipboard?.writeText(json).catch(() => {});
  });
  // Ahead of the app's own keys, which would start a drill on Enter.
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter') writer.submit();
    else if (e.key === 'Backspace') writer.undo();
    else return;
    e.preventDefault();
    e.stopPropagation();
  }, true);
  next();
}
