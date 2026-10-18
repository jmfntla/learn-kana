import { ITEMS, BY_ID, BY_KANA, GROUPS, ROW_META, rowCells, rowsForScript, DAKUTEN, HANDAKUTEN, PAD_ROWS, SMALL_KANA, padCells, decompose } from './data.js';
import { isCorrect, guessItem, wordCorrect, wordPrefix, tokenize } from './romaji.js';
import { padReach, padTiles, padSmalls, withPadMark, withPadSmall, padWaits } from './tappad.js';
import { poolFor, readingPool, createSession, grade, summarize, choicesFor, confusionKey, lookalikesOf, MAX_BOX, stageFor, writeAccepts, writeMs, LENGTHS, stepLength } from './engine.js';
import { createSheet, cellStage, traceCount, lineResult } from './sheet.js';
import * as store from './store.js';
import { speak, primeVoices, canSpeak } from './speech.js';
import { SPELL, SPELL_BY_ID, spellDeck, spellAccepts } from './spell-data.js';
import { convert, settle, addMark, toKatakana } from './ime.js';
import { diagnose, TYPES } from './mistakes.js';
import { TOPICS, TOPIC_ORDER, MODES, renderTopic } from './help.js';
import { FEATURES, wordsDeck } from './words-data.js';
import { toHiragana } from './romaji.js';
import { strokeSvg, strokeFrames, strokeList, totalTime, guideSvg } from './stroke-svg.js';
import { createWriter, BOX_SIZES } from './ink.js';
import { curvePath } from './smoothing.js';
import { searchChart, searchRow } from './search.js';

const $ = sel => document.querySelector(sel);
const $$ = sel => [...document.querySelectorAll(sel)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const data = store.load();
const S = data.settings;
const coarse = window.matchMedia('(pointer: coarse)');

let chartScript = 'h';
let chartRow = null; // row key picked in the chart search strip

// ---- Theme & font ----------------------------------------------------------

function applyTheme() {
  const root = document.documentElement;
  if (S.theme === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', S.theme);
  root.setAttribute('data-font', S.font);
  root.setAttribute('data-box', S.boxSize);
}

function effectiveDark() {
  if (S.theme !== 'system') return S.theme === 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

$('#theme-btn').addEventListener('click', () => {
  S.theme = effectiveDark() ? 'light' : 'dark';
  applyTheme();
  store.save();
});

// ---- Header: streak + daily ring -----------------------------------------

function renderToday() {
  const today = data.days[store.dayKey()] || { n: 0 };
  const frac = Math.min(1, today.n / (S.goal || 100));
  $('#ring-fg').style.strokeDashoffset = String(94.25 * (1 - frac));
  $('#streak-n').textContent = store.streak(data.days);
  $('#today').title = `${today.n} of ${S.goal} cards today`;
}

// ---- Routing ---------------------------------------------------------------

// #drill is the drill chooser, #setup the chosen drill's settings.
const VIEWS = ['drill', 'setup', 'chart', 'stats'];
const VIEW_EL = { drill: '#view-modes', setup: '#view-drill', chart: '#view-chart', stats: '#view-stats' };
function currentView() {
  const h = location.hash.slice(1);
  return VIEWS.includes(h) ? h : 'drill';
}
function route() {
  if (!$('#sheet').hidden) closeSheet();
  const name = currentView();
  for (const v of VIEWS) $(VIEW_EL[v]).hidden = v !== name;
  $$('.tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === (name === 'setup' ? 'drill' : name)));
  if (name === 'drill') renderModes();
  if (name === 'setup') renderDrill();
  if (name === 'chart') renderChart();
  if (name === 'stats') renderStats();
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);

// ---- Drill chooser ----------------------------------------------------------
// The five drills first, each with a short line and a live example. Picking
// one opens how it works (the tutorial); confirming opens its settings.


let chosenMode = null;

// Writing drills: Write and Worksheet answer in the writing box only.
const WRITING = new Set(['write', 'sheet']);

function inputFor(mode) {
  if (WRITING.has(mode)) return 'draw';
  if (mode === 'spell') return S.spellInput === 'auto' ? (coarse.matches ? 'pad' : 'type') : S.spellInput;
  if (mode === 'reverse') return reverseInput();
  const input = S.input === 'auto' ? (coarse.matches ? 'pad' : 'type') : S.input;
  return mode === 'words' && input === 'choice' ? (coarse.matches ? 'pad' : 'type') : input;
}

function renderModes() {
  if (!chosenMode) chosenMode = S.mode;
  $('#mode-cards').innerHTML = MODES.map(m => `
    <button type="button" class="mcard${m.id === chosenMode ? ' on' : ''}" role="radio" aria-checked="${m.id === chosenMode}" data-mode="${m.id}">
      <span class="mc-ex">${m.ex}</span>
      <b>${esc(m.name)}</b>
      <span class="mc-line">${esc(m.line)}</span>
    </button>`).join('');
  const m = MODES.find(x => x.id === chosenMode);
  const input = inputTopic(chosenMode, inputFor(chosenMode));
  $('#mode-detail').innerHTML = `
    <div class="md-head"><b>${esc(m.name)}</b><span>${m.ex}</span></div>
    ${renderTopic(chosenMode)}
    <span class="lbl md-sub">${esc(TOPICS[input].title)}</span>
    ${renderTopic(input, 3)}`;
  $('#mode-go').innerHTML = `<span>Continue with ${esc(m.name)}</span><kbd>Enter</kbd>`;
}

$('#mode-cards').addEventListener('click', e => {
  const b = e.target.closest('[data-mode]');
  if (!b) return;
  chosenMode = b.dataset.mode;
  renderModes();
  if (window.innerWidth <= 900) $('.mode-detail').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

function confirmMode() {
  S.mode = chosenMode || S.mode;
  data.tips[S.mode] = true;
  data.tips[inputTopic(S.mode, inputFor(S.mode))] = true;
  store.save();
  location.hash = '#setup';
}
$('#mode-go').addEventListener('click', confirmMode);

// ---- Drill setup -----------------------------------------------------------

function sel(script) {
  return new Set(data.selection[script]);
}

function selectionSets() {
  return { h: sel('h'), k: sel('k') };
}

// Only the script(s) chosen in the picker are drilled; the other script's
// row selection is kept for when the learner switches back.
function activeScripts() {
  return S.scripts === 'both' ? ['h', 'k'] : [S.scripts === 'k' ? 'k' : 'h'];
}

function currentPool() {
  return poolFor(selectionSets(), S.groups, activeScripts());
}

// Reading and writing levels are kept apart; `src` picks which.
function masteryPct(item, src = data.stats) {
  const st = src[item.id];
  return st ? Math.round((st.box / MAX_BOX) * 100) : 0;
}

function groupRows(script, group) {
  return rowsForScript(script).filter(r => ROW_META.get(r).group === group);
}

function renderPicker() {
  $$('.picker .seg-script button').forEach(b => {
    const on = b.dataset.script === S.scripts;
    b.classList.toggle('on', on);
    b.setAttribute('aria-checked', String(on));
  });
  $('#cnt-h').textContent = poolFor(selectionSets(), S.groups, ['h']).length;
  $('#cnt-k').textContent = poolFor(selectionSets(), S.groups, ['k']).length;

  const scripts = activeScripts();
  const groupsEl = $('#groups');
  groupsEl.innerHTML = '';
  const shown = GROUPS.filter(g => scripts.some(sc => groupRows(sc, g.id).length));
  for (const g of shown) {
    const enabled = S.groups.includes(g.id);
    const total = scripts.reduce((n, sc) => n + groupRows(sc, g.id).length, 0);
    const on = enabled ? scripts.reduce((n, sc) => n + groupRows(sc, g.id).filter(r => sel(sc).has(r)).length, 0) : 0;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip' + (enabled ? ' on' : '');
    b.setAttribute('aria-pressed', String(enabled));
    b.innerHTML = `${esc(g.label)} <span class="frac">${on}/${total}</span>`;
    b.addEventListener('click', () => {
      if (enabled) S.groups = S.groups.filter(id => id !== g.id);
      else {
        S.groups = [...S.groups, g.id];
        for (const script of scripts) {
          const rows = groupRows(script, g.id);
          const set = sel(script);
          if (!rows.some(r => set.has(r))) data.selection[script] = [...set, ...rows];
        }
      }
      store.save();
      renderDrill();
    });
    groupsEl.appendChild(b);
  }

  const rowsEl = $('#rows');
  rowsEl.innerHTML = '';
  for (const script of scripts) {
    const groups = shown.filter(g => S.groups.includes(g.id) && groupRows(script, g.id).length);
    if (!groups.length) continue;
    if (scripts.length > 1) {
      const h = document.createElement('div');
      h.className = 'rows-sec';
      h.textContent = script === 'h' ? 'Hiragana' : 'Katakana';
      rowsEl.appendChild(h);
    }
    const chosen = sel(script);
    for (const g of groups) {
      const h = document.createElement('div');
      h.className = 'rows-sec';
      h.textContent = g.label;
      rowsEl.appendChild(h);
      for (const rowId of groupRows(script, g.id)) {
        const cells = rowCells(rowId, script);
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'row' + (chosen.has(rowId) ? ' on' : '');
        b.setAttribute('aria-pressed', String(chosen.has(rowId)));
        const slots = cells.map(c => c
          ? `<span class="row-c"><b>${c.kana}</b><i style="--m:${masteryPct(c, WRITING.has(S.mode) ? data.write : data.stats)}%"></i></span>`
          : '<span class="row-c gap"><b>.</b><i></i></span>').join('');
        b.innerHTML = `<span class="row-l">${esc(ROW_META.get(rowId).label)}</span><span class="row-k">${slots}</span><span class="box"></span>`;
        b.setAttribute('aria-label', `${ROW_META.get(rowId).label} row: ${cells.filter(Boolean).map(c => c.kana).join(' ')}`);
        b.addEventListener('click', () => {
          const set = sel(script);
          if (set.has(rowId)) set.delete(rowId);
          else set.add(rowId);
          data.selection[script] = [...set];
          store.save();
          renderDrill();
        });
        rowsEl.appendChild(b);
      }
    }
  }
}

function setVisibleRows(on) {
  for (const script of activeScripts()) {
    const set = sel(script);
    for (const g of GROUPS.filter(g => S.groups.includes(g.id))) {
      for (const r of groupRows(script, g.id)) on ? set.add(r) : set.delete(r);
    }
    data.selection[script] = [...set];
  }
  store.save();
  renderDrill();
}
$('#sel-all').addEventListener('click', () => setVisibleRows(true));
$('#sel-none').addEventListener('click', () => setVisibleRows(false));
$$('.picker .seg-script button').forEach(b => b.addEventListener('click', () => {
  S.scripts = b.dataset.script;
  // Switching to a script with nothing picked yet: start from the same rows.
  for (const target of activeScripts()) {
    if (data.selection[target].length) continue;
    const other = target === 'h' ? 'k' : 'h';
    const avail = new Set(rowsForScript(target));
    data.selection[target] = data.selection[other].filter(r => avail.has(r));
  }
  store.save();
  renderDrill();
}));

// Romaji to kana: full chart on desktop, row-then-kana on touch, or Pick 4.
function reverseInput() {
  const v = S.reverseInput;
  if (v === 'pick') return 'choice';
  if (v === 'draw') return 'draw';
  if (v === 'board' || v === 'rows') return v;
  return coarse.matches || window.innerWidth <= 640 ? 'rows' : 'board';
}

function effectiveInput() {
  if (WRITING.has(S.mode)) return 'draw';
  if (S.mode === 'spell') return S.spellInput === 'auto' ? (coarse.matches ? 'pad' : 'type') : S.spellInput;
  if (S.mode === 'reverse') return reverseInput();
  let input = S.input === 'auto' ? (coarse.matches ? 'pad' : 'type') : S.input;
  if (S.mode === 'words' && input === 'choice') input = coarse.matches ? 'pad' : 'type';
  return input;
}

function bindSeg(id, key, parse = v => v) {
  $$(`#${id} button`).forEach(b => b.addEventListener('click', () => {
    if (b.disabled) return;
    if (key === 'input' && S.mode === 'spell') S.spellInput = b.dataset.v === 'choice' ? 'tiles' : b.dataset.v;
    else if (key === 'input' && S.mode === 'reverse') S.reverseInput = { type: 'board', pad: 'rows', choice: 'pick', draw: 'draw' }[b.dataset.v];
    else S[key] = parse(b.dataset.v);
    if (key === 'boxSize') applyTheme();
    store.save();
    if (key === 'mode') renderDrill();
    else renderLaunch();
  }));
}
bindSeg('opt-input', 'input');
bindSeg('opt-timer', 'timer', Number);
bindSeg('opt-reps', 'sheetReps', Number);
bindSeg('opt-guide', 'sheetGuide');

// Cards: the presets, or a number of your own set with − and +.
$$('#opt-length button').forEach(b => b.addEventListener('click', () => {
  S.length = b.dataset.v === 'own' ? S.lengthOwn : Number(b.dataset.v);
  store.save();
  renderLaunch();
}));
// Holding a step key keeps stepping, faster the longer it is held.
let stepHold = 0;
function lengthStep(dir) {
  S.lengthOwn = stepLength(S.lengthOwn, dir);
  S.length = S.lengthOwn;
  $('#len-n').textContent = S.length;
  $('#len-own').textContent = S.length;
  $('#dock-opt').textContent = dockText(effectiveInput());
}
function stopStep() {
  clearTimeout(stepHold);
  store.save();
}
$$('#len-step [data-step]').forEach(b => {
  const dir = Number(b.dataset.step);
  b.addEventListener('pointerdown', e => {
    e.preventDefault();
    lengthStep(dir);
    let wait = 420;
    const again = () => { lengthStep(dir); wait = Math.max(60, wait * 0.8); stepHold = setTimeout(again, wait); };
    stepHold = setTimeout(again, wait);
  });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, stopStep);
  // Keyboard: Enter or Space on a focused key steps once.
  b.addEventListener('click', e => { if (e.detail === 0) { lengthStep(dir); store.save(); } });
});
bindSeg('opt-order', 'order');
bindSeg('opt-stage', 'writeStage');
bindSeg('opt-prompt', 'writePrompt');
bindSeg('opt-draworder', 'drawOrder');
bindSeg('opt-drawcheck', 'drawCheck');
bindSeg('opt-box', 'boxSize');

// Writing box sizes as growing squares, for Settings and the setup.
const BOX_OPTS = BOX_SIZES.map((v, i) => [v, `<i class="bx" style="--s:${12 + i * 3}px"></i>`, '', ['Small', 'Medium', 'Large', 'Extra large'][i]]);

function markSeg(id, value) {
  $$(`#${id} button`).forEach(b => b.classList.toggle('on', b.dataset.v === String(value)));
}

function weakItems(limit = 20) {
  return currentPool()
    .filter(i => data.stats[i.id] && data.stats[i.id].seen && data.stats[i.id].box < 3)
    .sort((a, b) => data.stats[a.id].box - data.stats[b.id].box || data.stats[b.id].ms - data.stats[a.id].ms)
    .slice(0, limit);
}

function topConfusions(n = 6) {
  return Object.entries(data.confusions)
    .map(([k, count]) => ({ pair: [...k], count }))
    .filter(c => c.pair.length === 2 && c.pair.every(ch => BY_KANA.has(ch)))
    .sort((a, b) => b.count - a.count)
    .slice(0, n);
}

function confusionPool(pair) {
  const base = pair.map(k => BY_KANA.get(k));
  const extra = base.flatMap(i => lookalikesOf(i.kana).map(k => BY_KANA.get(k)).filter(x => x && x.script === i.script));
  return [...new Map([...base, ...extra].map(i => [i.id, i])).values()];
}

function renderLaunch() {
  const pool = currentPool();
  markSeg('opt-timer', S.timer);
  const own = !LENGTHS.includes(S.length);
  markSeg('opt-length', own ? 'own' : S.length);
  $('#len-own').innerHTML = own ? String(S.length) : '<i class="plus" aria-hidden="true"></i>';
  $('#len-step').hidden = !own;
  $('#len-n').textContent = S.lengthOwn;
  markSeg('opt-order', S.order);
  const input = effectiveInput();
  const spell = S.mode === 'spell';
  const reverse = S.mode === 'reverse';
  const write = S.mode === 'write';
  const sheet = S.mode === 'sheet';
  $('#field-input').hidden = write || sheet;
  $('#field-stage').hidden = !write;
  $('#field-prompt').hidden = !write;
  $('#field-reps').hidden = !sheet;
  $('#field-guide').hidden = !sheet;
  // A worksheet covers its rows once, in chart order, untimed.
  $('#field-timer').hidden = sheet;
  $('#field-length').hidden = sheet;
  $('#field-order').hidden = sheet;
  markSeg('opt-reps', S.sheetReps);
  markSeg('opt-guide', S.sheetGuide);
  $('#field-draworder').hidden = !write && !sheet && effectiveInput() !== 'draw';
  $('#field-drawcheck').hidden = $('#field-draworder').hidden;
  $('#field-box').hidden = $('#field-draworder').hidden;
  markSeg('opt-box', S.boxSize);
  markSeg('opt-drawcheck', S.drawCheck);
  markSeg('opt-stage', S.writeStage);
  markSeg('opt-prompt', S.writePrompt);
  markSeg('opt-draworder', S.drawOrder);
  // Twin: the other script's kana is the prompt (カ to write か).
  $('#opt-twin').textContent = S.scripts === 'k' ? 'か' : 'カ';
  $('#opt-prompt [data-v="sound"]').disabled = !canSpeak();
  markSeg('opt-input', input === 'tiles' ? 'choice' : input === 'board' ? 'type' : input === 'rows' ? 'pad' : input);
  const inLabels = spell ? { type: 'Keys', pad: 'Kana pad', choice: 'Tiles', draw: 'Draw' }
    : reverse ? { type: 'Full chart', pad: 'Row, then kana', choice: 'Pick 4', draw: 'Draw' }
      : { type: 'Keys', pad: 'Pad', choice: 'Pick' };
  $$('#opt-input button').forEach(b => {
    b.textContent = inLabels[b.dataset.v] || '';
    b.disabled = S.mode === 'words' && b.dataset.v === 'choice';
    // Drawing answers in kana: Find and Spell only.
    b.hidden = b.dataset.v === 'draw' && !spell && !reverse;
  });
  $('#opt-input').classList.toggle('four', spell || reverse);
  $$('#opt-order button').forEach(b => { b.disabled = S.mode === 'words' && b.dataset.v === 'smart'; });

  let count = pool.length;
  let unit = 'kana';
  if (S.mode === 'words') {
    count = currentWordsDeck().length;
    unit = 'words';
  }
  const spellWords = spell ? currentSpellDeck() : [];
  if (spell) {
    count = spellWords.length;
    unit = 'words';
  }
  $('#pool-n').textContent = count;
  $('#dock-n').textContent = count;
  $('.pool-count span').textContent = unit;
  $('.dock-n').lastChild.textContent = ` ${unit}`;

  const prev = $('#pool-preview');
  const src = spell ? spellWords : S.mode === 'words' ? currentWordsDeck() : pool;
  const sample = src.length ? [...src].sort(() => Math.random() - 0.5).slice(0, spell || S.mode === 'words' ? 1 : 3) : [];
  prev.classList.toggle('wordy', spell || S.mode === 'words');
  prev.innerHTML = sample.map(i => `<span>${i.kana}</span>`).join('') || '<span>&middot;</span>';
  $('#dock-opt').textContent = dockText(input);
  $('#start').disabled = !count;
  $('#start-dock').disabled = !count;

  const quick = $('#quick');
  quick.innerHTML = '';
  if (spell || write || sheet) return;
  const weak = weakItems();
  if (weak.length >= 5) {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<span>Weakest ${weak.length}</span><span class="jp">${weak.slice(0, 4).map(i => i.kana).join('')}</span>`;
    b.addEventListener('click', () => startRun({ pool: weak, order: 'smart', mode: 'recall' }));
    quick.appendChild(b);
  }
  const conf = topConfusions(1)[0];
  if (conf && conf.count >= 2) {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<span>Mix-up drill</span><span class="jp">${conf.pair.join(' ')}</span>`;
    b.addEventListener('click', () => startRun({ pool: confusionPool(conf.pair), order: 'shuffle', mode: 'recall', length: 20 }));
    quick.appendChild(b);
  }
}

// The phone dock's one-line summary of the run options.
function dockText(input) {
  const modeTag = { recall: 'Read', reverse: 'Find', words: 'Words', spell: 'Spell', write: 'Write', sheet: 'Worksheet' }[S.mode];
  if (S.mode === 'sheet') return [modeTag, `×${S.sheetReps}`, { fade: 'Fade', trace: 'Trace', blank: 'Blank' }[S.sheetGuide]].join(' · ');
  const inTag = S.mode === 'write' ? STAGES.find(x => x[0] === S.writeStage)?.[1] || 'Smart'
    : { type: 'Keys', pad: S.mode === 'spell' ? 'Kana pad' : 'Pad', choice: S.mode === 'reverse' ? 'Pick 4' : 'Pick', tiles: 'Tiles', board: 'Chart', rows: 'Rows', draw: 'Draw' }[input];
  return [modeTag, inTag, S.timer ? `${S.timer}s` : '∞', S.length || '∞'].join(' · ');
}

function renderDrill() {
  const m = MODES.find(x => x.id === S.mode);
  $('#setup-mode').innerHTML = `<b>${esc(m.name)}</b><span>${m.ex}</span>`;
  const spell = S.mode === 'spell';
  const words = S.mode === 'words';
  $('.picker').hidden = spell || words;
  $('#spell-setup').hidden = !spell;
  $('#words-setup').hidden = !words;
  if (spell) renderSpellSetup();
  else if (words) renderWordsSetup();
  else renderPicker();
  renderLaunch();
}

// ---- Words setup -------------------------------------------------------------
// Base kana are always in; the learner adds feature groups instead of rows.

function currentWordsDeck() {
  return wordsDeck({ script: S.wordsScript, inc: S.wordsInc });
}

// ー and loanword sounds belong to katakana; off for hiragana-only drills.
function featureApplies(id) {
  return S.wordsScript !== 'h' || (id !== 'long' && id !== 'loan');
}

function renderWordsSetup() {
  markSeg('w-script', S.wordsScript);
  $('#w-inc').innerHTML = `<span class="chip on fixed"><span class="jp">あ</span>Base</span>` + FEATURES.map(f => {
    const ok = featureApplies(f.id);
    return `<button type="button" class="chip${ok && S.wordsInc[f.id] ? ' on' : ''}" data-f="${f.id}"${ok ? '' : ' disabled'} aria-pressed="${!!(ok && S.wordsInc[f.id])}"><span class="jp">${f.ex}</span>${esc(f.label)}</button>`;
  }).join('');
  const deck = currentWordsDeck();
  const sample = [...deck].sort(() => Math.random() - 0.5).slice(0, 6);
  $('#w-preview').innerHTML = sample.map(w => `<div class="spc"><span class="spc-p">${esc(w.romaji)}<small>${esc(w.gloss)}</small></span><span class="spc-a jp">${w.kana}</span></div>`).join('')
    || '<div class="spc sample" aria-label="No matching words"><span class="spc-p">&middot;&middot;&middot;</span><span class="spc-a jp">&middot;&middot;&middot;</span></div>';
}

$$('#w-script button').forEach(b => b.addEventListener('click', () => {
  S.wordsScript = b.dataset.v;
  store.save();
  renderDrill();
}));
$('#w-inc').addEventListener('click', e => {
  const b = e.target.closest('button[data-f]');
  if (!b || b.disabled) return;
  S.wordsInc = { ...S.wordsInc, [b.dataset.f]: !S.wordsInc[b.dataset.f] };
  store.save();
  renderDrill();
});

// ---- Spell setup -----------------------------------------------------------

function currentSpellDeck() {
  return spellDeck({ script: S.spellScript, ext: S.spellExt, source: S.spellSource, misses: data.spellMisses });
}

function renderSpellSetup() {
  markSeg('sp-script', S.spellScript);
  markSeg('sp-tag', S.spellTag);
  markSeg('sp-prompt', S.spellPrompt);
  markSeg('sp-ext', S.spellExt);
  markSeg('sp-source', S.spellSource);
  $$('#sp-tag button').forEach(b => { b.disabled = S.spellScript !== 'mix' && b.dataset.v === 'hidden'; });
  $$('#sp-ext button').forEach(b => { b.disabled = S.spellScript === 'h'; });
  $('#sp-miss-n').textContent = data.spellMisses.length;
  $$('#sp-source button')[1].disabled = !data.spellMisses.length;
  if (!data.spellMisses.length && S.spellSource === 'misses') S.spellSource = 'all';

  const deck = currentSpellDeck();
  const sample = [...deck].sort(() => Math.random() - 0.5).slice(0, 6);
  const tagFor = w => (S.spellTag === 'hidden' && S.spellScript === 'mix' ? '?' : w.script === 'h' ? 'ひらがな' : 'カタカナ');
  $('#sp-preview').innerHTML = sample.map(w => {
    const prompt = S.spellPrompt === 'meaning' ? esc(w.gloss) : esc(w.romaji);
    const sub = S.spellPrompt === 'both' ? `<small>${esc(w.gloss)}</small>` : '';
    return `<div class="spc"><span class="spc-tag jp">${tagFor(w)}</span><span class="spc-p">${prompt}${sub}</span><span class="spc-a jp">${w.kana}</span></div>`;
  }).join('') || '<div class="spc sample" aria-label="No matching words"><span class="spc-tag jp">カタカナ</span><span class="spc-p">&middot;&middot;&middot;</span><span class="spc-a jp">&middot;&middot;&middot;</span></div>';
}

function bindSpellSeg(id, key) {
  $$(`#${id} button`).forEach(b => b.addEventListener('click', () => {
    if (b.disabled) return;
    S[key] = b.dataset.v;
    if (key === 'spellScript' && b.dataset.v !== 'mix') S.spellTag = 'shown';
    store.save();
    renderDrill();
  }));
}
bindSpellSeg('sp-script', 'spellScript');
bindSpellSeg('sp-tag', 'spellTag');
bindSpellSeg('sp-prompt', 'spellPrompt');
bindSpellSeg('sp-ext', 'spellExt');
bindSpellSeg('sp-source', 'spellSource');

$('#start').addEventListener('click', () => startRun());
$('#start-dock').addEventListener('click', () => startRun());
$('#dock-opt').addEventListener('click', () => {
  $('.launch').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

// ---- Run -------------------------------------------------------------------

const run = {
  session: null,
  card: null,
  input: 'type',
  mode: 'recall',
  timer: 0,
  shownAt: 0,
  deadline: 0,
  raf: 0,
  locked: false,
  advanceAt: 0,
  advanceId: 0,
  paused: false,
  pausedLeft: 0,
  buffer: '',
  tap: { row: null, staged: '', small: false },
  choices: [],
  reach: null,
  lastCfg: null,
};
let runWriter = null;

function startRun(over = {}) {
  const mode = over.mode || S.mode;
  const cfg = {
    pool: over.pool || (mode === 'spell' || mode === 'words' ? [] : currentPool()),
    mode,
    order: over.order || (mode === 'words' && S.order === 'smart' ? 'shuffle' : S.order),
    length: over.length ?? S.length,
    timer: over.timer ?? S.timer,
    deck: over.deck || (mode === 'spell' ? currentSpellDeck() : mode === 'words' ? currentWordsDeck() : null),
    tag: over.tag || (S.spellScript === 'mix' ? S.spellTag : 'shown'),
    prompt: over.prompt || S.spellPrompt,
    fromMisses: over.fromMisses ?? (mode === 'spell' && S.spellSource === 'misses'),
    stage: over.stage || null, // Write: a fixed stage for this run (mistake drills use recall)
    reps: over.reps ?? S.sheetReps, // Worksheet: boxes per kana
    guide: over.guide ?? S.sheetGuide, // Worksheet: how many boxes show the model
  };
  if (mode === 'sheet') cfg.timer = 0;
  const input = WRITING.has(mode) ? 'draw' : over.input || (mode === 'reverse' ? reverseInput() : effectiveInput());
  if ((mode === 'spell' || mode === 'words') && !cfg.deck.length) {
    toast('No words match those filters.');
    return;
  }
  if (!cfg.pool.length && !cfg.deck) {
    $('#setup-msg').textContent = 'Pick at least one row.';
    toast('Pick at least one row.');
    return;
  }
  // "ji" means じ: ぢ and its kin only come up when the kana is the prompt.
  if (mode === 'reverse' || (mode === 'write' && S.writePrompt !== 'twin')) {
    cfg.pool = readingPool(cfg.pool);
    if (!cfg.pool.length) {
      toast('ぢ and づ rows drill in Read or Twin.');
      return;
    }
  }
  let session;
  try {
    session = mode === 'sheet' ? createSheet(cfg.pool, cfg) : createSession(cfg, { stats: mode === 'write' ? data.write : data.stats });
  } catch (e) {
    toast('No words fit that selection yet. Add more rows.');
    return;
  }
  $('#setup-msg').textContent = '';
  run.session = session;
  run.lastCfg = cfg;
  run.mode = cfg.mode;
  run.timer = cfg.timer;
  run.input = input;
  run.reach = mode === 'spell' || WRITING.has(mode) ? null : buildPadReach(session);
  run.sheetInk = {};
  run.sp = { script: 'h', chunks: [], picked: [], tiles: [], row: 'a', small: false, tag: cfg.tag, prompt: cfg.prompt };
  $('#result').hidden = true;
  $('#run').hidden = false;
  document.body.style.overflow = 'hidden';
  const sp = mode === 'spell';
  $('#typebox').hidden = run.input !== 'type';
  $('#type-in').placeholder = sp ? 'type romaji, get kana' : 'romaji';
  $('#pad').hidden = sp || (run.input !== 'pad' && run.input !== 'rows');
  $('#pad').classList.toggle('find', run.input === 'rows');
  $('#kpad').hidden = !sp || run.input !== 'pad';
  $('#tiles').hidden = !sp || run.input !== 'tiles';
  $('#choices').hidden = run.input !== 'choice';
  $('#board').hidden = run.input !== 'board';
  $('#input-zone').classList.toggle('wide', run.input === 'board');
  $('#foot-choice').hidden = run.input !== 'choice';
  $('#sp-tag-run').hidden = !sp;
  $('#sp-out').hidden = !sp || run.input === 'draw';
  $('#script-tog').hidden = !sp || cfg.tag !== 'hidden' || run.input === 'draw';
  $('#run').classList.toggle('spelling', sp);
  $('#run').classList.toggle('writing', run.input === 'draw');
  $('#run').classList.toggle('sheeting', mode === 'sheet');
  $('#sheet-page').hidden = mode !== 'sheet';
  $('#glyph').hidden = mode === 'sheet';
  $('#wpad').hidden = run.input !== 'draw';
  if (run.input === 'draw' && !runWriter) runWriter = createWriter($('#wpad'), { onDone: drawDone, onLockedTap: () => skipHold(), onNext: () => skipHold() });
  $('.timeline').classList.toggle('off', !run.timer);
  buildSegs();
  nextCard();
}

function inputTopic(mode, input) {
  if (WRITING.has(mode) || input === 'draw') return 'draw';
  if (mode === 'spell') return { type: 'spell-keys', pad: 'spell-pad', tiles: 'tiles' }[input] || 'spell-keys';
  return { type: 'keys', pad: 'pad', choice: 'pick', board: 'board', rows: 'rows' }[input] || 'keys';
}

function buildSegs() {
  const segs = $('#segs');
  const total = run.session.total;
  segs.innerHTML = '';
  segs.classList.toggle('bar', !total || total > 60);
  if (!total || total > 60) {
    segs.innerHTML = '<i></i>';
  } else {
    for (let i = 0; i < total; i += 1) segs.appendChild(document.createElement('i'));
  }
  $('#run-of').textContent = total ? `/${total}` : '';
}

function updateSegs() {
  const total = run.session.total;
  const hist = run.session.history;
  const segs = $('#segs');
  if (!total || total > 60) {
    const p = total ? (hist.length / total) * 100 : (hist.length % 20) * 5;
    segs.firstChild.style.setProperty('--p', `${p}%`);
    return;
  }
  [...segs.children].forEach((el, i) => {
    el.className = i < hist.length ? (hist[i].correct ? 'ok' : 'no') : i === hist.length ? 'cur' : '';
  });
}

function nextCard() {
  clearTimeout(run.advanceId);
  $('#next-btn').hidden = true;
  const card = run.session.next();
  if (!card) return finishRun();
  run.card = card;
  run.locked = false;
  run.practicing = false;
  run.advanceFn = null;
  run.buffer = '';
  resetTap();
  run.drawRes = null;
  $('#run-i').textContent = run.session.index;
  updateSegs();

  if (run.mode === 'spell') return showSpellCard(card);
  if (run.mode === 'write') return showWriteCard(card);
  if (run.mode === 'sheet') return showSheetLine(card);

  // With both scripts in play a romaji prompt is ambiguous; say which one.
  const tag = $('#sp-tag-run');
  const mixed = run.mode === 'reverse' && new Set(run.session.deck.map(c => c.script)).size > 1;
  tag.hidden = !mixed;
  if (mixed) {
    tag.textContent = card.script === 'h' ? 'ひらがな' : 'カタカナ';
    tag.className = 'sp-tag jp';
  }

  const g = $('#glyph');
  g.className = 'glyph';
  if (run.mode === 'reverse') {
    g.textContent = card.romaji;
    g.classList.add('roma');
  } else {
    g.textContent = card.kana;
    if (card.word) g.classList.add('word');
  }
  void g.offsetWidth;
  g.classList.add('enter');
  $('#answer').innerHTML = '';
  $('#answer').className = 'answer';
  $('#gloss').textContent = '';

  if (run.input === 'type') {
    const inp = $('#type-in');
    inp.value = '';
    $('#typebox').classList.remove('bad');
    inp.focus({ preventScroll: true });
  } else if (run.input === 'pad') {
    renderPadKeys();
  } else if (run.input === 'board') {
    renderBoard(card);
  } else if (run.input === 'rows') {
    renderPadKeys();
  } else if (run.input === 'draw') {
    runWriter.load({ text: card.kana, stage: 'recall', strict: S.drawOrder !== 'shape', level: S.drawCheck, smooth: S.inkSmooth, accept: writeAccepts(card, 'romaji') });
  } else {
    renderChoices();
  }
  run.shownAt = performance.now();
  if (run.timer) {
    const drawn = run.input === 'draw' ? Math.max(1.5, strokeList(card.kana).length * 0.6) : 1;
    run.deadline = run.shownAt + run.timer * 1000 * (card.word ? Math.max(1.6, tokenize(card.kana).length * 0.8) : drawn);
    tick();
  }
}

function tick() {
  cancelAnimationFrame(run.raf);
  const loop = () => {
    if (run.locked || run.paused) return;
    const now = performance.now();
    const total = run.deadline - run.shownAt;
    const left = Math.max(0, run.deadline - now);
    const bar = $('#time-bar');
    bar.style.transform = `scaleX(${left / total})`;
    $('.timeline').classList.toggle('warn', left < Math.min(1500, total * 0.35));
    if (left <= 0) return answer(false, null, true);
    run.raf = requestAnimationFrame(loop);
  };
  run.raf = requestAnimationFrame(loop);
}

function answer(correct, given, timedOut = false) {
  // Out of time or given up while drawing: the model draws itself. (After a
  // graded drawing the box is already locked and this does nothing.)
  if (run.input === 'draw' && !run.locked) runWriter.reveal();
  if (run.mode === 'spell') return answerSpell(given || '', timedOut);
  if (run.mode === 'write') return answerWrite({ correct: false, given: '', types: [], results: null }, timedOut);
  if (run.locked) return;
  run.locked = true;
  cancelAnimationFrame(run.raf);
  const card = run.card;
  const ms = Math.round(performance.now() - run.shownAt);
  run.session.record(card, { correct, ms, given: given || '', timedOut });

  if (!card.word) {
    data.stats[card.id] = grade(data.stats[card.id], { correct, ms, timer: run.timer });
    if (!correct && given) {
      const meant = run.mode === 'reverse' ? BY_KANA.get(given) : guessItem(given, card.script);
      if (meant && meant.kana !== card.kana) {
        const k = confusionKey(card.kana, meant.kana);
        data.confusions[k] = (data.confusions[k] || 0) + 1;
      }
    }
  }
  store.logDay(correct, ms);
  store.save();
  updateSegs();

  const g = $('#glyph');
  const ans = $('#answer');
  const reading = card.romaji;
  if (correct) {
    g.classList.add('ok');
    const alt = run.mode === 'reverse' && usualChip(card, given);
    ans.innerHTML = `<span>${esc(run.mode === 'reverse' ? (alt ? given : card.kana) : reading)}</span>${alt || ''}`;
  } else {
    g.classList.remove('enter');
    void g.offsetWidth;
    g.classList.add('shake');
    if (run.mode === 'reverse') {
      g.textContent = card.kana;
      g.classList.remove('roma');
    }
    const you = given && given !== card.kana ? `<span class="you${run.input === 'draw' ? ' jp' : ''}">${esc(given)}</span>` : '';
    ans.innerHTML = `<i class="seal" aria-hidden="true"></i><span>${esc(reading)}</span>${you}<button type="button" class="snd" aria-label="Hear it"><svg><use href="#i-sound"/></svg></button>`;
    // Drawn: name the slips, as Spell and Write do.
    if (run.drawRes && run.drawRes.types.length) {
      ans.className = 'answer sp-ans';
      ans.innerHTML = `<div class="w-line">${ans.innerHTML}</div><div class="mchips">${run.drawRes.types.map(t => `<span class="mchip">${esc(TYPES.find(x => x.id === t).label)}</span>`).join('')}</div>`;
    }
    ans.querySelector('.snd').addEventListener('click', e => { e.stopPropagation(); speak(card.kana); });
    if (S.haptics && navigator.vibrate) try { navigator.vibrate(timedOut ? [20, 40, 20] : 45); } catch (e) { /* unsupported */ }
    if (run.input === 'type') $('#typebox').classList.add('bad');
  }
  if (card.gloss) $('#gloss').textContent = card.gloss;
  if (run.input === 'choice') markChoices(given);
  if (run.input === 'board') markBoard(given);
  if (run.input === 'rows' && !correct) markTap(given);
  if (S.speak) speak(card.kana);

  advance(correct, S.autoAdvance, 250);
}

// ぢ for "ji" counts, and shows how the usual kana is written: し ゛ = じ.
function usualChip(card, given) {
  const alt = given && BY_KANA.get(given);
  if (!alt || alt.usual !== card.kana) return '';
  const d = decompose(card.kana);
  return `<span class="usual jp" aria-label="${esc(card.kana)}">${esc(d.root.kana)}${markSvg(d.mark)}${esc(d.small.join(''))}<i>=</i>${esc(card.kana)}</span>`;
}

function markSvg(mark) {
  return mark ? `<svg><use href="#${mark === DAKUTEN ? 'i-dakuten' : 'i-handakuten'}"/></svg>` : '';
}

// On to the next card after an answer. Right answers move on by themselves;
// a miss or a timeout waits for Next (or Enter, Space, a tap on the card), so
// there is time to take the answer in.
function advance(correct, hold, guard, then = nextCard) {
  run.advanceAt = performance.now() + guard;
  run.advanceFn = then === nextCard ? null : then;
  if (!correct) {
    $('#next-btn').hidden = false;
    return;
  }
  run.advanceId = setTimeout(then, hold);
}
$('#next-btn').addEventListener('click', () => skipHold());

// A tap or key after a miss skips the rest of the reveal hold.
function skipHold() {
  if (run.locked && performance.now() > run.advanceAt) {
    clearTimeout(run.advanceId);
    (run.advanceFn || nextCard)();
    return true;
  }
  return false;
}

// Space, or the eye in the run's top bar: give up and see the answer. In a
// writing box the model then stays in grey to trace, unchecked, until Next.
function giveUp() {
  if ($('#run').hidden || !run.session || run.locked) return;
  if (run.mode === 'sheet') return sheetShow();
  const drawing = run.input === 'draw';
  if (run.mode === 'spell') answerSpell('', false);
  else answer(false, null);
  if (!drawing) return;
  clearTimeout(run.advanceId);
  $('#next-btn').hidden = true; // the writing box has its own Next
  run.practicing = true;
  run.advanceAt = performance.now() + 250;
  runWriter.practice();
}
$('#peek').addEventListener('click', e => { e.currentTarget.blur(); giveUp(); });

// Type input
$('#typebox').addEventListener('submit', e => {
  e.preventDefault();
  if (skipHold() || run.locked) return;
  const v = $('#type-in').value;
  if (run.mode === 'spell') return spellSubmit();
  if (!v.trim()) return;
  answer(checkTyped(v), v.trim().toLowerCase());
});
$('#type-in').addEventListener('input', () => {
  if (run.locked) return;
  if (run.mode === 'spell') return spellChanged();
  const v = $('#type-in').value;
  if (checkTyped(v)) answer(true, v);
});
$('#script-tog').addEventListener('click', () => { toggleScript(); $('#type-in').focus(); });

function checkTyped(v) {
  const card = run.card;
  if (!card) return false;
  if (card.word) return wordCorrect(card.kana, v);
  return isCorrect(card, v, { strict: S.strict });
}

// ---- Tap pad -----------------------------------------------------------------
// Read, Words and Find's Row, then kana share one pad, built the way kana are
// written: a row, a kana in it, then ゛ / ゜, then a small kana. し is s, し;
// しゃ is s, し, small, ゃ. Read and Words keys show the reading (shi), Find's
// show the kana. The rules live in tappad.js.

function buildPadReach(session) {
  const deck = session.deck;
  if (deck[0]?.word) return padReach(deck.flatMap(w => tokenize(w.kana).filter(t => t.item || t.gem).map(t => t.kana)));
  const kana = deck.map(i => i.kana);
  // Find: ぢ for "ji" counts, so it can be tapped out too.
  if (run.mode === 'reverse') {
    const inDeck = new Set(kana);
    kana.push(...ITEMS.filter(i => i.usual && inDeck.has(i.usual)).map(i => i.kana));
  }
  return padReach(kana);
}

const findPad = () => run.input === 'rows';
const wordPad = () => !!run.card?.word;
const scriptOf = s => (/[゠-ヿ]/.test(s) ? 'k' : 'h');
const isSokuon = s => toHiragana(s) === 'っ';

function resetTap() {
  run.tap = { row: null, staged: '', small: false };
}

function tileLabel(item) {
  return findPad() ? item.kana : item.romaji.replace(/^x/, '');
}

function renderPadKeys() {
  const R = run.reach;
  const t = run.tap;
  const script = scriptOf(run.card.kana);
  const words = wordPad();
  const jp = findPad() ? ' jp' : '';
  const root = t.staged && decompose(t.staged).root;
  let html = '<div class="tp-rows">';
  for (const r of R.rows) {
    html += `<button type="button" class="rk${t.row === r ? ' on' : ''}" data-row="${r}" aria-label="${r} row"><b class="jp">${padTiles(R, r, script)[0].kana}</b><span>${r}</span></button>`;
  }
  html += '</div><div class="tp-keys">';
  if (t.small) {
    for (const s of padSmalls(R, script)) {
      const ok = isSokuon(s) ? words : withPadSmall(R, t.staged, s);
      html += `<button type="button" class="pk v sm${jp}" data-k="${s}"${ok ? '' : ' disabled'}>${esc(tileLabel(BY_KANA.get(s)))}</button>`;
    }
  } else if (t.row) {
    for (const c of padTiles(R, t.row, script)) html += `<button type="button" class="pk v${jp}${c === root ? ' sel' : ''}" data-k="${c.kana}">${esc(tileLabel(c))}</button>`;
  } else {
    html += '<span class="pk v gap"></span>'.repeat(5);
  }
  html += '</div><div class="tp-fn">';
  for (const m of [DAKUTEN, HANDAKUTEN]) {
    if (R.marks.has(m)) html += `<button type="button" class="pk fn mk" data-mark="${m}" aria-label="${m}"${withPadMark(R, t.staged, m) ? '' : ' disabled'}>${markSvg(m)}</button>`;
  }
  if (R.smalls.size) {
    const any = t.small || padSmalls(R, script).some(s => (isSokuon(s) ? words : withPadSmall(R, t.staged, s)));
    html += `<button type="button" class="pk fn sm${t.small ? ' on' : ''}" data-small${any ? '' : ' disabled'}>small</button>`;
  }
  if (R.marks.size || R.smalls.size) html += `<button type="button" class="pk fn ent" data-enter${t.staged ? '' : ' disabled'}>Enter</button>`;
  if (words) html += '<button type="button" class="pk fn" data-long aria-label="Long vowel">—</button><button type="button" class="pk fn" data-del aria-label="Delete"><svg><use href="#i-del"/></svg></button>';
  $('#pad-keys').innerHTML = `${html}</div>`;
  renderPadRead();
}

// A kana waits for a mark, a small kana, Enter or a second tap only while
// one of those could still change it; otherwise it goes straight in.
function padStage(str) {
  const t = run.tap;
  t.staged = str;
  t.small = false;
  if (wordPad() && wordCorrect(run.card.kana, run.buffer + BY_KANA.get(str).romaji)) return padSend();
  if (!padWaits(run.reach, str)) return padSend();
  renderPadKeys();
}

function padSend() {
  const item = BY_KANA.get(run.tap.staged);
  run.tap.staged = '';
  run.tap.small = false;
  // ぢ and じ both read "ji": either counts for the prompt "ji".
  if (findPad()) return answer(item.id === run.card.id || item.romaji === run.card.romaji, item.kana);
  if (wordPad()) return padAppend(item.romaji);
  run.buffer = item.romaji;
  renderPadRead();
  answer(isCorrect(run.card, item.romaji, { strict: false }), item.romaji);
}

// Words: a staged kana joins the word once the next one starts.
function padCommit() {
  if (run.tap.staged) padSend();
}

function padAppend(s) {
  run.buffer += s;
  const w = run.card.kana;
  if (wordCorrect(w, run.buffer)) return answer(true, run.buffer);
  if (!wordPrefix(w, run.buffer)) return answer(false, run.buffer);
  renderPadKeys();
}

function padDelete() {
  if (run.locked) return;
  const t = run.tap;
  if (t.staged || t.small) {
    t.staged = '';
    t.small = false;
  } else {
    run.buffer = run.buffer.replace(/(xtsu|[^aeiou-]*[aeiou]|n|-)$/, '');
  }
  renderPadKeys();
}

function renderPadRead() {
  const r = $('#pad-read');
  const staged = run.tap.staged;
  if (findPad()) r.innerHTML = `<span class="jp">${esc(staged)}</span>`;
  else r.innerHTML = `<b>${esc(run.buffer)}</b>${esc(staged ? BY_KANA.get(staged).romaji : '')}`;
}

$('#pad').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  if (skipHold() || run.locked) return;
  const t = run.tap;
  const R = run.reach;
  const d = b.dataset;
  if (d.row) {
    if (wordPad()) padCommit();
    else t.staged = '';
    if (run.locked) return;
    t.row = d.row;
    t.small = false;
    return renderPadKeys();
  }
  if (d.k) {
    if (t.small) {
      if (isSokuon(d.k)) {
        padCommit();
        if (run.locked) return;
        t.small = false;
        return padAppend('xtsu');
      }
      const next = withPadSmall(R, t.staged, d.k);
      if (!next) return;
      t.staged = next;
      return padSend();
    }
    if (d.k === t.staged) return padSend();
    if (wordPad()) padCommit();
    if (run.locked) return;
    return padStage(d.k);
  }
  if (d.mark) {
    const next = withPadMark(R, t.staged, d.mark);
    return next && padStage(next);
  }
  if (d.small !== undefined) {
    t.small = !t.small;
    return renderPadKeys();
  }
  if (d.enter !== undefined) return t.staged && padSend();
  if (d.long !== undefined) {
    padCommit();
    return run.locked || padAppend('-');
  }
  if (d.del !== undefined) return padDelete();
});

// A miss in Find opens the answer's row: its kana, mark and small key filled,
// the ones given outlined.
function markTap(given) {
  const want = decompose(run.card.kana);
  const got = given && BY_KANA.get(given) ? decompose(given) : null;
  run.tap = { row: want.row, staged: '', small: false };
  renderPadKeys();
  const flag = (sel, right, wrong) => $$(sel).forEach(b => {
    if (right(b)) b.classList.add('right');
    else if (got && wrong(b)) b.classList.add('wrong');
  });
  flag('#pad .rk', b => b.dataset.row === want.row, b => b.dataset.row === got.row);
  flag('#pad [data-k]', b => b.dataset.k === want.root.kana, b => b.dataset.k === got.root?.kana);
  flag('#pad [data-mark]', b => b.dataset.mark === want.mark, b => b.dataset.mark === got.mark);
  flag('#pad [data-small]', () => want.small.length > 0, () => got.small.length > 0);
}

// Choices
function renderChoices() {
  const card = run.card;
  const pool = run.session.deck.filter(c => !c.word);
  const opts = choicesFor(card, pool.length >= 4 ? pool : ITEMS.filter(i => i.script === card.script), 4);
  run.choices = opts;
  const el = $('#choices');
  el.innerHTML = '';
  opts.forEach((o, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ch' + (run.mode === 'reverse' ? ' kana' : '');
    b.dataset.id = o.id;
    b.innerHTML = `<kbd>${i + 1}</kbd>${esc(run.mode === 'reverse' ? o.kana : o.romaji)}`;
    b.addEventListener('click', () => pickChoice(i));
    el.appendChild(b);
  });
}

// Full chart: every kana of the card's script in the groups being drilled,
// laid out like the chart (one column per consonant row).
const BOARD_LAYOUT = {
  gojuon: { pos: { y: [0, 2, 4], w: [0, 4], nn: [0] } },
  dakuten: {},
  yoon: { rows3: true },
  'yoon-d': { rows3: true },
};

function boardGroups(card) {
  const inPlay = new Set(run.session.deck.filter(i => i.script === card.script).map(i => i.group));
  return GROUPS.map(g => g.id).filter(g => inPlay.has(g) && rowsForScript(card.script).some(r => ROW_META.get(r).group === g));
}

function boardGroupHtml(script, group) {
  const rows = groupRows(script, group);
  const layout = BOARD_LAYOUT[group];
  if (!layout) {
    // Loanword and obsolete rows: a plain grid in chart order.
    const items = rows.flatMap(r => rowCells(r, script).filter(Boolean));
    return `<div class="bgrid flat">${items.map(i => `<button type="button" class="bk" data-id="${esc(i.id)}">${i.kana}</button>`).join('')}</div>`;
  }
  const depth = layout.rows3 ? 3 : 5;
  let html = `<div class="bgrid" style="--cols:${rows.length};--rows:${depth}">`;
  for (const rowId of rows) {
    const cells = rowCells(rowId, script);
    const pos = (layout.pos && layout.pos[rowId]) || cells.map((_, i) => i);
    for (let v = 0; v < depth; v += 1) {
      const c = cells[pos.indexOf(v)] || null;
      html += c ? `<button type="button" class="bk" data-id="${esc(c.id)}">${c.kana}</button>` : '<span class="bk gap"></span>';
    }
  }
  return `${html}</div>`;
}

function renderBoard(card) {
  const groups = boardGroups(card);
  const el = $('#board');
  const tab = run.boardTab && groups.includes(run.boardTab) && run.boardScript === card.script ? run.boardTab : groups[0];
  run.boardTab = tab;
  run.boardScript = card.script;
  const tabs = groups.length > 1
    ? `<div class="btabs seg">${groups.map(g => `<button type="button" data-g="${g}" class="${g === tab ? 'on' : ''}">${esc(GROUPS.find(x => x.id === g).label)}</button>`).join('')}</div>`
    : '';
  el.innerHTML = `${tabs}${boardGroupHtml(card.script, tab)}`;
}

$('#board').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.g) {
    if (run.locked) return;
    run.boardTab = b.dataset.g;
    return renderBoard(run.card);
  }
  if (skipHold() || run.locked) return;
  if (!b.dataset.id) return;
  const item = BY_ID.get(b.dataset.id);
  // ぢ and じ both read "ji": either counts for the prompt "ji".
  answer(item.id === run.card.id || item.romaji === run.card.romaji, item.kana);
});

function markBoard(given) {
  const card = run.card;
  if (run.boardTab !== card.group) {
    // Show the answer even when it sits on another tab.
    run.boardTab = card.group;
    renderBoard(card);
  }
  $$('#board .bk[data-id]').forEach(b => {
    const it = BY_ID.get(b.dataset.id);
    if (it.id === card.id) b.classList.add('right');
    else if (given && it.kana === given) b.classList.add('wrong');
  });
}

function pickChoice(i) {
  if (skipHold() || run.locked) return;
  const o = run.choices[i];
  if (!o) return;
  const correct = o.id === run.card.id || (run.mode === 'recall' && o.romaji === run.card.romaji);
  answer(correct, run.mode === 'reverse' ? o.kana : o.romaji);
}

function markChoices(given) {
  $$('#choices .ch').forEach(b => {
    const o = BY_ID.get(b.dataset.id);
    if (o.id === run.card.id) b.classList.add('right');
    else if (given && (run.mode === 'reverse' ? o.kana : o.romaji) === given) b.classList.add('wrong');
  });
}

// Keyboard during a run
document.addEventListener('keydown', e => {
  if (!$('#sheet').hidden) {
    if (e.key === 'Escape') closeSheet();
    else if (sheetWriter && e.key === 'Enter') { e.preventDefault(); sheetWriter.submit(); }
    else if (sheetWriter && e.key === 'Backspace') { e.preventDefault(); sheetWriter.undo(); }
    return;
  }
  if (e.key === '?' && !(e.target.matches && e.target.matches('input'))) {
    e.preventDefault();
    return openHelp();
  }
  if (!$('#result').hidden) {
    if (e.key === 'Enter') { e.preventDefault(); $('#again').click(); }
    if (e.key === 'Escape') $('#done').click();
    return;
  }
  if ($('#run').hidden) {
    // Enter starts a run, also right after clicking an option (focus sits on a seg button).
    const onControl = e.target.closest('input') || (e.target.closest('button') && !e.target.closest('.seg'));
    if (e.key === 'Enter' && !onControl) {
      const view = currentView();
      if (view === 'drill') { e.preventDefault(); confirmMode(); }
      else if (view === 'setup') { e.preventDefault(); startRun(); }
    }
    return;
  }
  if (e.key === 'Escape') { e.preventDefault(); return quitRun(); }
  if (run.mode === 'spell') return spellKey(e);
  if (run.mode === 'write' || run.input === 'draw') return writeKey(e);
  if (run.locked) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); skipHold(); }
    return;
  }
  const typing = run.input === 'type';
  if (typing && document.activeElement !== $('#type-in') && /^[a-z]$/i.test(e.key)) $('#type-in').focus();
  if (e.key === ' ' && (!typing || !$('#type-in').value)) {
    e.preventDefault();
    return giveUp();
  }
  if ((run.input === 'rows' || run.input === 'pad') && e.key === 'Enter' && run.tap.staged) {
    e.preventDefault();
    return padSend();
  }
  if (run.input === 'choice' && /^[1-4]$/.test(e.key)) {
    e.preventDefault();
    return pickChoice(Number(e.key) - 1);
  }
  if (run.input === 'pad' && !e.metaKey && !e.ctrlKey) {
    // Physical keys still work with the pad showing.
    if (/^[a-z'-]$/i.test(e.key)) {
      if (run.card.word) padCommit();
      if (run.locked) return;
      resetTap();
      run.buffer += e.key.toLowerCase();
      const ok = run.card.word ? wordCorrect(run.card.kana, run.buffer) : isCorrect(run.card, run.buffer, { strict: S.strict });
      if (ok) return answer(true, run.buffer);
      renderPadRead();
    } else if (e.key === 'Backspace') {
      run.buffer = run.buffer.slice(0, -1);
      renderPadRead();
    } else if (e.key === 'Enter' && run.buffer) {
      answer(false, run.buffer);
    }
  }
});

// Not while tracing after a give-up: Next or Enter moves on there.
$('#stage').addEventListener('pointerdown', () => { if (!run.practicing) skipHold(); });

function quitRun() {
  clearTimeout(run.advanceId);
  cancelAnimationFrame(run.raf);
  if (run.session && run.session.history.length) return finishRun();
  closeRun();
}
$('#quit').addEventListener('click', quitRun);

function closeRun() {
  $('#run').hidden = true;
  $('#result').hidden = true;
  document.body.style.overflow = '';
  run.session = null;
  renderToday();
  route();
}

function pauseRun() {
  if ($('#run').hidden || !run.timer || run.locked || run.paused) return;
  run.paused = true;
  run.pausedLeft = run.deadline - performance.now();
  cancelAnimationFrame(run.raf);
  $('#run').classList.add('paused');
}

function resumeRun() {
  if (!run.paused) return;
  run.paused = false;
  const total = run.deadline - run.shownAt;
  run.deadline = performance.now() + run.pausedLeft;
  run.shownAt = run.deadline - total;
  $('#run').classList.remove('paused');
  tick();
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseRun();
  else if ($('#sheet').hidden) resumeRun();
});

// ---- Spell run ---------------------------------------------------------------

const TAG = { h: 'ひらがな', k: 'カタカナ' };

function showSpellCard(card) {
  const sp = run.sp;
  sp.script = sp.tag === 'hidden' ? 'h' : card.script;
  sp.chunks = [];
  sp.picked = [];
  sp.row = 'a';
  sp.small = false;

  const tagEl = $('#sp-tag-run');
  tagEl.textContent = sp.tag === 'hidden' ? '?' : TAG[card.script];
  tagEl.className = `sp-tag jp${sp.tag === 'hidden' ? ' unknown' : ''}`;

  const g = $('#glyph');
  g.className = 'glyph roma spell';
  if (sp.prompt === 'meaning') {
    g.textContent = card.gloss;
    g.classList.add('mean');
  } else {
    g.textContent = card.romaji;
  }
  void g.offsetWidth;
  g.classList.add('enter');
  $('#gloss').textContent = sp.prompt === 'both' ? card.gloss : '';
  $('#answer').innerHTML = '';
  $('#answer').className = 'answer';

  if (run.input === 'type') {
    const inp = $('#type-in');
    inp.value = '';
    $('#typebox').classList.remove('bad');
    inp.focus({ preventScroll: true });
  } else if (run.input === 'pad') {
    renderKpad();
  } else if (run.input === 'draw') {
    // One box per kana; same-length spellings also count (ピッツァ, ピザ do not share boxes).
    const accept = card.alts.filter(a => [...a].length === [...card.kana].length);
    runWriter.load({ text: card.kana, stage: 'recall', strict: S.drawOrder !== 'shape', level: S.drawCheck, smooth: S.inkSmooth, accept });
  } else {
    buildTiles(card);
    renderTiles();
  }
  renderScriptTog();
  renderSpellOut();
  run.shownAt = performance.now();
  if (run.timer) {
    const per = run.input === 'draw' ? Math.max(2, strokeList(card.kana).length * 0.6) : Math.max(2, [...card.kana].length * 0.9);
    run.deadline = run.shownAt + run.timer * 1000 * per;
    tick();
  }
}

function spellText() {
  const sp = run.sp;
  if (run.input === 'tiles') return { kana: sp.picked.map(i => sp.tiles[i]).join(''), rest: '' };
  const raw = run.input === 'type' ? $('#type-in').value : sp.chunks.join('');
  return convert(raw, sp.script);
}

function spellSettled() {
  const sp = run.sp;
  if (run.input === 'tiles') return spellText().kana;
  const raw = run.input === 'type' ? $('#type-in').value : sp.chunks.join('');
  return settle(raw, sp.script);
}

function renderSpellOut() {
  const { kana, rest } = spellText();
  const el = $('#sp-out');
  el.innerHTML = `${esc(kana)}<span class="rest">${esc(rest)}</span><i class="caret"></i>`;
  el.classList.toggle('empty', !kana && !rest);
}

function renderScriptTog() {
  const t = $('#script-tog');
  t.textContent = run.sp.script === 'h' ? 'ひ' : 'カ';
  t.classList.toggle('kata', run.sp.script === 'k');
}

function toggleScript() {
  if (run.locked || run.sp.tag !== 'hidden') return;
  run.sp.script = run.sp.script === 'h' ? 'k' : 'h';
  renderScriptTog();
  if (run.input === 'pad') renderKpad();
  spellChanged();
}

function spellChanged() {
  if (run.locked) return;
  renderSpellOut();
  const written = spellSettled();
  if (written && spellAccepts(run.card, written)) answerSpell(written);
}

function spellSubmit() {
  if (skipHold() || run.locked) return;
  const written = spellSettled();
  if (!written) return;
  answerSpell(written);
}

function spellKey(e) {
  if (run.input === 'draw') return writeKey(e);
  if (run.locked) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); skipHold(); }
    return;
  }
  if (e.key === 'Tab') {
    e.preventDefault();
    toggleScript();
    return;
  }
  if (run.input === 'type') {
    if (document.activeElement !== $('#type-in') && /^[a-z'-]$/i.test(e.key)) $('#type-in').focus();
    if (e.key === ' ' && !$('#type-in').value) { e.preventDefault(); giveUp(); }
    return;
  }
  if (e.metaKey || e.ctrlKey) return;
  if (e.key === ' ') { e.preventDefault(); return giveUp(); }
  if (e.key === 'Enter') { e.preventDefault(); return spellSubmit(); }
  if (e.key === 'Backspace') { e.preventDefault(); return spellDelete(); }
  if (run.input === 'pad' && /^[a-z'-]$/i.test(e.key)) {
    run.sp.chunks.push(e.key.toLowerCase());
    renderKpad();
    spellChanged();
  }
}

function spellDelete() {
  if (run.locked) return;
  const sp = run.sp;
  if (run.input === 'tiles') sp.picked.pop();
  else if (sp.small) sp.small = false;
  else {
    // Drop whole kana, not single letters: remove chunks until the kana shrinks.
    const before = convert(sp.chunks.join(''), sp.script).kana;
    do sp.chunks.pop(); while (sp.chunks.length && convert(sp.chunks.join(''), sp.script).kana === before);
  }
  if (run.input === 'tiles') renderTiles();
  else renderKpad();
  renderSpellOut();
}

// ゛ / ゜ rewrite the last kana written, so the word is kept as kana from then on.
function spellMark(mark) {
  const next = addMark(spellSettled(), mark);
  if (!next) return;
  run.sp.chunks = [...toHiragana(next)];
  run.sp.small = false;
  renderKpad();
  spellChanged();
}

// Kana pad: a row, then its kana, as the chart has them. Voiced kana take ゛ or
// ゜ after the root kana, yoon and loanword sounds a small kana: じゃ is s, し,
// ゛, small, ゃ.
function renderKpad() {
  const sp = run.sp;
  const el = $('#kpad');
  let html = '<div class="tp-rows">';
  for (const r of PAD_ROWS) html += `<button type="button" class="rk${sp.row === r ? ' on' : ''}" data-row="${r}" aria-label="${r} row"><b class="jp">${padCells(r, sp.script)[0].kana}</b><span>${r}</span></button>`;
  html += '</div><div class="tp-keys">';
  const keys = sp.small ? SMALL_KANA[sp.script].filter(s => toHiragana(s) !== 'っ') : padCells(sp.row, sp.script).map(i => i.kana);
  for (const k of keys) html += `<button type="button" class="pk v jp${sp.small ? ' sm' : ''}" data-r="${toHiragana(k)}">${k}</button>`;
  html += '</div><div class="kp-fn">';
  html += '<button type="button" class="pk fn jp" data-r="-">ー</button>';
  html += `<button type="button" class="pk fn jp" data-r="xtsu">${sp.script === 'k' ? 'ッ' : 'っ'}</button>`;
  const written = spellSettled();
  for (const m of [DAKUTEN, HANDAKUTEN]) {
    html += `<button type="button" class="pk fn mk" data-mark="${m}" aria-label="${m}"${addMark(written, m) ? '' : ' disabled'}>${markSvg(m)}</button>`;
  }
  html += `<button type="button" class="pk fn sm${sp.small ? ' on' : ''}" data-small>small</button>`;
  if (sp.tag === 'hidden') html += `<button type="button" class="pk fn jp tog" data-tog aria-label="Switch script">${sp.script === 'h' ? '<b>ひ</b>/カ' : 'ひ/<b>カ</b>'}</button>`;
  html += '<button type="button" class="pk fn" data-del aria-label="Delete"><svg><use href="#i-del"/></svg></button>';
  html += '<button type="button" class="pk fn ok" data-ok>OK</button></div>';
  el.innerHTML = html;
}

$('#kpad').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  if (skipHold() || run.locked) return;
  const sp = run.sp;
  if (b.dataset.row) { sp.row = b.dataset.row; sp.small = false; return renderKpad(); }
  if (b.dataset.small !== undefined) { sp.small = !sp.small; return renderKpad(); }
  if (b.dataset.tog !== undefined) return toggleScript();
  if (b.dataset.mark) return spellMark(b.dataset.mark);
  if (b.dataset.del !== undefined) return spellDelete();
  if (b.dataset.ok !== undefined) return spellSubmit();
  if (b.dataset.r) {
    sp.chunks.push(b.dataset.r);
    sp.small = false;
    renderKpad();
    spellChanged();
  }
});

// Tiles: the word's kana plus decoys built from the mistakes people make.
const SMALL_BIG = { っ: 'つ', ゃ: 'や', ゅ: 'ゆ', ょ: 'よ', ぁ: 'あ', ぃ: 'い', ぅ: 'う', ぇ: 'え', ぉ: 'お' };

function decoysFor(c, script) {
  const h = toHiragana(c);
  const out = [];
  if (SMALL_BIG[h]) out.push(SMALL_BIG[h]);
  const small = Object.keys(SMALL_BIG).find(k => SMALL_BIG[k] === h);
  if (small) out.push(small);
  if (c === 'ー') out.push('あ', 'い', 'う', 'お');
  const base = h.normalize('NFD').replace(/[゙゚]/g, '').normalize('NFC');
  if (base !== h) out.push(base);
  else if ('かきくけこさしすせそたちつてとはひふへほ'.includes(h)) out.push((h + '゙').normalize('NFC'));
  for (const l of lookalikesOf(c)) out.push(toHiragana(l));
  return out.map(x => (script === 'k' ? toKatakana(x) : x));
}

function buildTiles(card) {
  const chars = [...card.kana];
  const pool = new Set();
  for (const c of chars) for (const d of decoysFor(c, card.script)) pool.add(d);
  // Hiragana writes long vowels out; offer ー as the tempting wrong choice.
  if (card.script === 'h' && /(おう|えい|おお|いい|うう|ああ|ええ|う$)/.test(card.kana)) pool.add('ー');
  if (run.sp.tag === 'hidden') for (const c of chars) if (c !== 'ー') pool.add(card.script === 'k' ? toHiragana(c) : toKatakana(c));
  const want = Math.max(4, Math.min(8, Math.ceil(chars.length * 0.8)));
  let extra = shuffleList([...pool].filter(d => !chars.includes(d))).slice(0, want);
  // Short words have few natural decoys; top up with kana from the same vowel column.
  if (extra.length < want) {
    const cols = new Set(chars.map(c => BY_KANA.get(c)?.col).filter(x => x !== undefined));
    const filler = ITEMS.filter(i => i.script === card.script && i.group === 'gojuon' && cols.has(i.col) && !chars.includes(i.kana) && !extra.includes(i.kana));
    extra = extra.concat(shuffleList(filler).slice(0, want - extra.length).map(i => i.kana));
  }
  run.sp.tiles = shuffleList([...chars, ...extra]);
  run.sp.picked = [];
}

function shuffleList(a) {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
}

function renderTiles() {
  const sp = run.sp;
  const used = new Set(sp.picked);
  $('#tiles').innerHTML = sp.tiles.map((t, i) => `<button type="button" class="tile jp" data-i="${i}"${used.has(i) ? ' disabled' : ''}>${t}</button>`).join('')
    + '<button type="button" class="tile fn" data-del aria-label="Delete"><svg><use href="#i-del"/></svg></button>';
}

$('#tiles').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  if (skipHold() || run.locked) return;
  if (b.dataset.del !== undefined) return spellDelete();
  run.sp.picked.push(Number(b.dataset.i));
  renderTiles();
  renderSpellOut();
  const written = spellText().kana;
  if (spellAccepts(run.card, written)) return answerSpell(written);
  if ([...written].length >= [...run.card.kana].length) answerSpell(written);
});

$('#sp-out').addEventListener('click', () => { if (!run.locked && run.input !== 'type') spellDelete(); });

// `drawn`: the writing box's grade when the word was written by hand. Its
// types already name slips per box (small kana, dakuten...) plus stroke slips.
function answerSpell(given, timedOut = false, drawn = null) {
  if (run.locked) return;
  run.locked = true;
  cancelAnimationFrame(run.raf);
  const card = run.card;
  const ms = Math.round(performance.now() - run.shownAt);
  const correct = drawn ? drawn.correct : !!given && spellAccepts(card, given);
  const report = given ? diagnose(given, card.kana) : { ops: [...card.kana].map(c => ({ got: null, want: c, bad: true })), types: [] };
  const types = drawn ? drawn.types : report.types;
  run.session.record(card, { correct, ms, given, timedOut, types: correct ? [] : types });

  const per = drawn ? 1500 + 900 * strokeList(card.kana).length : 2500 * Math.max(1, [...card.kana].length / 2);
  data.stats[card.id] = grade(data.stats[card.id], { correct, ms: (ms * 2500) / per, timer: run.timer });
  if (!correct) for (const t of types) data.mistakes[t] = (data.mistakes[t] || 0) + 1;
  if (correct && run.lastCfg.fromMisses) data.spellMisses = data.spellMisses.filter(id => id !== card.id);
  store.logDay(correct, ms);
  store.save();
  updateSegs();

  const g = $('#glyph');
  const ans = $('#answer');
  ans.className = 'answer sp-ans';
  renderSpellOut();
  $('#sp-out .caret')?.remove();
  if (correct) {
    g.classList.add('ok');
    ans.innerHTML = `<button type="button" class="sp-key jp">${esc(given)}</button>`;
  } else {
    g.classList.remove('enter');
    void g.offsetWidth;
    g.classList.add('shake');
    // Mark the slips inside the learner's own answer line.
    if (drawn) { /* the writing box shows the slips */ } else if (given) $('#sp-out').innerHTML = report.ops.map(o => (o.got ? `<span class="${o.bad ? 'x' : ''}">${esc(o.got)}</span>` : '<span class="gap"></span>')).join('');
    else $('#sp-out').innerHTML = '<span class="none">&middot;&middot;&middot;</span>';
    const key = `<button type="button" class="sp-key jp" aria-label="Hear ${esc(card.kana)}"><i class="seal" aria-hidden="true"></i>${report.ops.map(o => o.want ? `<span class="${o.bad ? 'k' : ''}">${esc(o.want)}</span>` : '').join('')}<svg><use href="#i-sound"/></svg></button>`;
    const chips = types.map(t => `<span class="mchip">${esc(TYPES.find(x => x.id === t).label)}</span>`).join('');
    ans.innerHTML = `${key}${chips ? `<div class="mchips">${chips}</div>` : ''}`;
    if (S.haptics && navigator.vibrate) try { navigator.vibrate(timedOut ? [20, 40, 20] : 45); } catch (e) { /* unsupported */ }
    if (run.input === 'type') $('#typebox').classList.add('bad');
  }
  ans.querySelector('.sp-key').addEventListener('click', e => { e.stopPropagation(); speak(card.kana); });
  if (run.sp.prompt !== 'both') $('#gloss').textContent = run.sp.prompt === 'meaning' ? card.romaji : card.gloss;
  if (S.speak) speak(card.kana);

  advance(correct, S.autoAdvance + 250, 300);
}

// Words that exercise one mistake type, for the "drill this" buttons.
const LOOK_CHARS = new Set(ITEMS.filter(i => lookalikesOf(i.kana).length).map(i => i.kana));
function featureDeck(type) {
  const base = spellDeck({ script: 'mix', ext: 'include' });
  const has = {
    long: w => w.kana.includes('ー') || /(おう|えい|おお|いい|うう|ああ|ええ)/.test(w.kana),
    small: w => /[っッゃゅょャュョァィゥェォ]/.test(w.kana),
    dakuten: w => w.kana.normalize('NFD') !== w.kana,
    lookalike: w => [...w.kana].some(c => LOOK_CHARS.has(c)),
    script: () => true,
    other: () => true,
  }[type] || (() => true);
  return base.filter(has);
}

// ---- Write run ---------------------------------------------------------------

function writePrompt(card) {
  if (S.writePrompt === 'twin') {
    const t = twinOf(card);
    if (t) return { kind: 'twin', text: t.kana };
  }
  if (S.writePrompt === 'sound' && canSpeak()) return { kind: 'sound' };
  return { kind: 'romaji', text: card.romaji };
}

function showWriteCard(card) {
  const p = writePrompt(card);
  run.wprompt = p.kind;
  run.wstage = run.lastCfg.stage || (S.writeStage === 'smart' ? stageFor(data.write[card.id]) : S.writeStage);
  // Romaji and sound do not say which script; with both in play, the tag does.
  const tag = $('#sp-tag-run');
  tag.hidden = p.kind === 'twin' || new Set(run.session.deck.map(c => c.script)).size < 2;
  if (!tag.hidden) {
    tag.textContent = TAG[card.script];
    tag.className = 'sp-tag jp';
  }
  const g = $('#glyph');
  g.className = 'glyph';
  if (p.kind === 'sound') {
    g.innerHTML = '<button type="button" class="say" aria-label="Hear it again"><svg><use href="#i-sound"/></svg></button>';
    g.classList.add('heard');
    g.querySelector('.say').addEventListener('click', e => { e.stopPropagation(); speak(card.kana); });
    speak(card.kana);
  } else {
    g.textContent = p.text;
    g.classList.add(p.kind === 'twin' ? 'twin' : 'roma');
  }
  void g.offsetWidth;
  g.classList.add('enter');
  $('#answer').innerHTML = '';
  $('#answer').className = 'answer';
  $('#gloss').textContent = '';
  runWriter.load({ text: card.kana, stage: run.wstage, strict: S.drawOrder !== 'shape', level: S.drawCheck, smooth: S.inkSmooth, accept: writeAccepts(card, p.kind) });
  run.shownAt = performance.now();
  if (run.timer) {
    run.deadline = run.shownAt + run.timer * 1000 * Math.max(1.5, strokeList(card.kana).length * 0.6);
    tick();
  }
}

// How far one stage can lift a kana: tracing proves less than writing from memory.
const STAGE_CAP = { trace: 1, guided: 3, recall: MAX_BOX };
const DRILLABLE = new Set(ITEMS.map(i => i.kana));

function answerWrite(res, timedOut = false) {
  if (run.locked) return;
  run.locked = true;
  cancelAnimationFrame(run.raf);
  const card = run.card;
  const ms = Math.round(performance.now() - run.shownAt);
  const correct = !!res.correct;
  const types = res.types || [];
  // Right shape, wrong order: nothing different was written, so no "you wrote".
  const given = (res.given || '').replace(/\?/g, '');
  run.session.record(card, { correct, ms, given: correct || given === card.kana ? '' : given, timedOut, types: correct ? [] : types, slips: types });

  const prev = data.write[card.id];
  const stat = grade(prev, { correct, ms: writeMs(ms, strokeList(card.kana).length), timer: run.timer });
  stat.box = Math.min(stat.box, Math.max(prev ? prev.box : 0, STAGE_CAP[run.wstage]));
  stat.slips = { ...(prev && prev.slips) };
  for (const t of types) stat.slips[t] = (stat.slips[t] || 0) + 1;
  data.write[card.id] = stat;
  if (!correct) for (const t of types) data.writeMistakes[t] = (data.writeMistakes[t] || 0) + 1;
  noteMixups(res.results);
  store.logDay(correct, ms);
  store.save();
  updateSegs();

  const g = $('#glyph');
  const ans = $('#answer');
  ans.className = 'answer sp-ans';
  if (correct) {
    g.classList.add('ok');
    const alt = usualChip(card, res.given);
    ans.innerHTML = `<div class="w-line"><span class="w-key jp">${esc(alt ? res.given : card.kana)}</span><span>${esc(card.romaji)}</span>${alt || ''}</div>`;
  } else {
    g.classList.remove('enter');
    void g.offsetWidth;
    g.classList.add('shake');
    const given = (res.given || '').includes('?') ? '' : res.given;
    const you = given && given !== card.kana ? `<span class="you jp">${esc(given)}</span>` : '';
    const chips = types.map(t => `<span class="mchip">${esc(TYPES.find(x => x.id === t).label)}</span>`).join('');
    ans.innerHTML = `<div class="w-line"><i class="seal" aria-hidden="true"></i><button type="button" class="w-key jp" aria-label="Hear ${esc(card.kana)}">${esc(card.kana)}</button><span>${esc(card.romaji)}</span>${you}</div>${chips ? `<div class="mchips">${chips}</div>` : ''}`;
    ans.querySelector('.w-key').addEventListener('click', e => { e.stopPropagation(); speak(card.kana); });
    if (S.haptics && navigator.vibrate) try { navigator.vibrate(timedOut ? [20, 40, 20] : 45); } catch (e) { /* unsupported */ }
  }
  if (S.speak) speak(card.kana);
  advance(correct, S.autoAdvance + 350, 300);
}

// A different kana written in the same script is a mix-up, as in reading.
function noteMixups(results) {
  for (const r of results || []) {
    if (r.got && r.got !== r.want && DRILLABLE.has(r.got) && DRILLABLE.has(r.want) && toHiragana(r.got) !== toHiragana(r.want)) {
      const k = confusionKey(r.want, r.got);
      data.confusions[k] = (data.confusions[k] || 0) + 1;
    }
  }
}

// ---- Worksheet run -----------------------------------------------------------
// One line per kana, as on practice paper: the model, then a box for each
// repeat, the first ones traced. The page is the kana's row; the big box
// below writes the line's next box.

function showSheetLine(card) {
  run.line = { cells: [], at: 0, t0: performance.now(), shown: false, cellAt: 0 };
  $('#sp-tag-run').hidden = true;
  $('#gloss').textContent = '';
  loadSheetCell();
  if (S.speak) speak(card.kana);
}

function loadSheetCell() {
  const { reps, guide } = run.session;
  const stage = run.line.shown ? 'trace' : cellStage(run.line.at, reps, guide);
  run.locked = false;
  $('#next-btn').hidden = true;
  run.line.cellAt = performance.now();
  $('#answer').innerHTML = '';
  $('#answer').className = 'answer';
  runWriter.load({ text: run.card.kana, stage, strict: S.drawOrder !== 'shape', level: S.drawCheck, smooth: S.inkSmooth, accept: [] });
  renderSheetPage();
}

function sheetBox(kana, body, cls = '') {
  const n = [...kana].length;
  return `<span class="sh-cell${cls}"><svg class="sv" viewBox="0 0 ${109 * n} 109" aria-hidden="true">${guideSvg(n)}${body}</svg></span>`;
}

function sheetInk(cell) {
  return `<g class="w-ink">${cell.ink.map((strokes, i) => `<g${i ? ` transform="translate(${i * 109} 0)"` : ''}>${strokes.map(s => `<path d="${curvePath(s)}"/>`).join('')}</g>`).join('')}</g>`;
}

function renderSheetPage() {
  const sess = run.session;
  const page = sess.pageOf(run.card);
  const traced = traceCount(sess.reps, sess.guide);
  const el = $('#sheet-page');
  el.style.setProperty('--reps', sess.reps);
  el.classList.toggle('yoon', [...run.card.kana].length > 1);
  el.innerHTML = page.items.map(item => {
    const cur = item === run.card;
    const cells = cur ? run.line.cells : run.sheetInk[item.id] || [];
    const ghost = strokeSvg(item.kana, { kind: 'ghost' }).replace(/^<svg[^>]*>|<\/svg>$/g, '');
    let boxes = '';
    for (let i = 0; i < sess.reps; i += 1) {
      const c = cells[i];
      const cls = `${c ? (c.ok ? ' done' : ' miss') : ''}${cur && i === run.line.at ? ' on' : ''}`;
      boxes += sheetBox(item.kana, c ? sheetInk(c) : i < traced ? ghost : '', cls);
    }
    return `<div class="sh-line${cur ? ' cur' : ''}"><button type="button" class="sh-model jp" data-kana="${esc(item.kana)}" aria-label="Hear ${esc(item.kana)}">${esc(item.kana)}<small>${esc(item.romaji)}</small></button><div class="sh-boxes">${boxes}</div></div>`;
  }).join('');
}

$('#sheet-page').addEventListener('click', e => {
  const b = e.target.closest('[data-kana]');
  if (b) speak(b.dataset.kana);
});

// Given up on a blank box: it turns into a traced one and counts as a miss.
function sheetShow() {
  const { reps, guide } = run.session;
  if (run.line.shown || cellStage(run.line.at, reps, guide) === 'trace') return;
  run.line.shown = true;
  loadSheetCell();
}

function sheetCellDone(res) {
  const line = run.line;
  const card = run.card;
  const ok = !!res.correct && !line.shown;
  const types = res.types || [];
  line.cells.push({ ok, types, ink: runWriter.state.cells.map(c => [...c]), ms: performance.now() - line.cellAt });
  noteMixups(res.results);
  line.at += 1;
  line.shown = false;
  run.locked = true;
  renderSheetPage();
  if (!res.correct) {
    const chips = types.map(t => `<span class="mchip">${esc(TYPES.find(x => x.id === t).label)}</span>`).join('');
    $('#answer').className = 'answer sp-ans';
    $('#answer').innerHTML = `<div class="w-line"><i class="seal" aria-hidden="true"></i></div>${chips ? `<div class="mchips">${chips}</div>` : ''}`;
    if (S.haptics && navigator.vibrate) try { navigator.vibrate(45); } catch (e) { /* unsupported */ }
  }
  // A missed box waits for Next, like a missed card.
  advance(res.correct, 380, 250, line.at >= run.session.reps ? finishSheetLine : loadSheetCell);
}

// The line is one card: right only if every box was.
function finishSheetLine() {
  const card = run.card;
  const line = run.line;
  const r = lineResult(line.cells);
  const ms = Math.round(performance.now() - line.t0);
  run.session.record(card, { correct: r.correct, ms, given: '', types: r.correct ? [] : r.types, slips: r.types });
  run.sheetInk[card.id] = line.cells;
  // Writing level: one grade per line, capped when every box was traced.
  const prev = data.write[card.id];
  const avg = line.cells.reduce((a, c) => a + c.ms, 0) / line.cells.length;
  const stat = grade(prev, { correct: r.correct, ms: writeMs(avg, strokeList(card.kana).length) });
  const cap = traceCount(run.session.reps, run.session.guide) < run.session.reps ? MAX_BOX : STAGE_CAP.trace;
  stat.box = Math.min(stat.box, Math.max(prev ? prev.box : 0, cap));
  stat.slips = { ...(prev && prev.slips) };
  for (const t of r.types) stat.slips[t] = (stat.slips[t] || 0) + 1;
  data.write[card.id] = stat;
  if (!r.correct) for (const t of r.types) data.writeMistakes[t] = (data.writeMistakes[t] || 0) + 1;
  store.logDay(r.correct, ms);
  store.save();
  nextCard();
}

// The writing box finished an answer: route it to the drill in play.
function drawDone(res) {
  if (run.mode === 'write') return answerWrite(res);
  if (run.mode === 'sheet') return sheetCellDone(res);
  noteWriting(res);
  const given = (res.given || '').replace(/\?/g, '');
  if (run.mode === 'spell') return answerSpell(given, false, res);
  run.drawRes = res;
  answer(res.correct, res.correct && !usualChip(run.card, given) ? run.card.kana : given);
}

// Drawing in Find and Spell: slips also land in each kana's writing record
// (levels are left to the Write drill).
function noteWriting(res) {
  for (const r of res.results || []) {
    const item = DRILLABLE.has(r.want) ? BY_KANA.get(r.want) : null;
    if (!item || !r.types.length) continue;
    const w = data.write[item.id] || { seen: 0, right: 0, box: 0, ms: 0, last: 0, streak: 0 };
    w.slips = { ...w.slips };
    for (const t of r.types) w.slips[t] = (w.slips[t] || 0) + 1;
    data.write[item.id] = w;
    if (!res.correct) for (const t of r.types) data.writeMistakes[t] = (data.writeMistakes[t] || 0) + 1;
  }
}

function writeKey(e) {
  if (run.practicing) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); skipHold(); }
    else if (e.key === 'Backspace' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z')) { e.preventDefault(); runWriter.undo(); }
    return;
  }
  if (run.locked) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); skipHold(); }
    return;
  }
  if (e.metaKey || e.ctrlKey) {
    if (e.key.toLowerCase() === 'z') { e.preventDefault(); runWriter.undo(); }
    return;
  }
  if (e.key === 'Enter') { e.preventDefault(); runWriter.submit(); }
  else if (e.key === 'Backspace') { e.preventDefault(); runWriter.undo(); }
  else if (e.key === ' ') { e.preventDefault(); giveUp(); }
}

// The kana that most often had this slip, written from memory.
function drillWrite(type) {
  const pool = ITEMS.filter(i => data.write[i.id]?.slips?.[type])
    .sort((a, b) => data.write[b.id].slips[type] - data.write[a.id].slips[type])
    .slice(0, 20);
  if (!pool.length) return;
  closeSheet();
  startRun({ mode: 'write', pool, order: 'shuffle', length: 20, stage: 'recall' });
}

// ---- Results ---------------------------------------------------------------

function finishRun() {
  clearTimeout(run.advanceId);
  cancelAnimationFrame(run.raf);
  const hist = run.session.history;
  const sum = summarize(hist);
  data.runs.push({ t: Date.now(), n: sum.n, right: sum.right, avg: Math.round(sum.avg), mode: run.mode });
  if (data.runs.length > 300) data.runs.splice(0, data.runs.length - 300);
  store.save();

  $('#run').hidden = true;
  $('#result').hidden = false;
  $('#res-acc').textContent = Math.round(sum.acc * 100);
  $('#res-row').innerHTML = [
    [sum.n, 'cards'],
    [sum.avg ? `${(sum.avg / 1000).toFixed(2)}s` : '-', 'avg time'],
    [sum.best, 'best run'],
    [sum.n - sum.right, 'missed'],
  ].map(([v, l]) => `<div><b>${esc(v)}</b><span>${l}</span></div>`).join('');

  const slow = Math.max(4000, ...hist.filter(h => h.correct).map(h => h.ms));
  $('#strip').innerHTML = hist.map(h => {
    if (!h.correct) return `<i class="no" title="${esc(h.kana)} ${esc(h.romaji)}"></i>`;
    const pct = Math.max(12, Math.round(100 - (h.ms / slow) * 85));
    return `<i style="--h:${pct}%" title="${esc(h.kana)} ${(h.ms / 1000).toFixed(1)}s"></i>`;
  }).join('');

  const missed = $('#missed');
  missed.innerHTML = '';
  for (const m of sum.missed) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'miss' + (m.id.startsWith('w:') || m.id.startsWith('sp:') ? ' word' : '');
    b.innerHTML = `<b>${esc(m.kana)}</b><span>${esc(m.romaji)}</span>${m.given ? `<small>${esc(m.given)}</small>` : ''}`;
    b.addEventListener('click', () => speak(m.kana));
    missed.appendChild(b);
  }
  $('#drill-missed').hidden = !sum.missed.length;
  renderRunMistakes(hist, sum);
  $('#again').focus({ preventScroll: true });
}

function mistakeBars(counts, { drill = false } = {}) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  if (!total) return '';
  const rows = TYPES.filter(t => counts[t.id]).sort((a, b) => counts[b.id] - counts[a.id]);
  const max = counts[rows[0].id];
  return `<div class="mbars">${rows.map(t => `
    <div class="mbar"><span class="mlabel">${esc(t.label)}</span><span class="mtrack"><i style="width:${Math.round((counts[t.id] / max) * 100)}%"></i></span><b>${counts[t.id]}</b>${drill && t.id !== 'other' ? `<button type="button" data-type="${t.id}">Drill</button>` : ''}</div>`).join('')}</div>`;
}

function renderRunMistakes(hist, sum) {
  const box = $('#res-mist');
  const isSpell = run.mode === 'spell';
  const isWrite = WRITING.has(run.mode);
  $('#save-misses').hidden = !isSpell || !sum.missed.length;
  $('#save-misses').disabled = false;
  $('#save-misses').textContent = 'Save misses';
  box.hidden = !isSpell && !isWrite;
  if (box.hidden) return;
  // Write counts slips too, so Shape only still shows what slipped.
  const counts = {};
  for (const h of hist) for (const t of (isWrite ? h.slips : h.types) || []) counts[t] = (counts[t] || 0) + 1;
  box.innerHTML = mistakeBars(counts, { drill: true });
  box.hidden = !box.innerHTML;
  box.querySelectorAll('button[data-type]').forEach(b => b.addEventListener('click', () => (isWrite ? drillWrite : drillType)(b.dataset.type)));
}

function drillType(type) {
  const deck = featureDeck(type);
  closeSheet();
  startRun({ mode: 'spell', deck, order: 'shuffle', length: 20, tag: type === 'script' ? 'hidden' : 'shown', input: run.input && run.mode === 'spell' ? run.input : undefined });
}

$('#save-misses').addEventListener('click', () => {
  const ids = summarize(run.session.history).missed.map(m => m.id);
  data.spellMisses = [...new Set([...data.spellMisses, ...ids])].slice(-200);
  store.save();
  $('#save-misses').textContent = `Saved ${ids.length}`;
  $('#save-misses').disabled = true;
});

$('#again').addEventListener('click', () => {
  const cfg = run.lastCfg;
  startRun({ ...cfg, input: run.input });
});
$('#drill-missed').addEventListener('click', () => {
  const sum = summarize(run.session.history);
  const ids = sum.missed.map(m => m.id);
  if (run.mode === 'words' || run.mode === 'spell') {
    const deck = run.session.deck.filter(c => ids.includes(c.id));
    return startRun({ ...run.lastCfg, deck, length: Math.max(10, deck.length * 3), order: 'shuffle', input: run.input });
  }
  const pool = ids.map(id => BY_ID.get(id)).filter(Boolean);
  startRun({ ...run.lastCfg, pool, deck: null, length: Math.max(10, pool.length * 3), order: 'smart', input: run.input });
});
$('#done').addEventListener('click', closeRun);

// ---- Chart -----------------------------------------------------------------

const POSITIONS = { y: [0, 2, 4], w: [0, 4], nn: [0] };

function renderChart() {
  $$('#chart-script button').forEach(b => b.classList.toggle('on', b.dataset.script === chartScript));
  $$('#chart-font button').forEach(b => {
    b.classList.toggle('on', b.dataset.v === S.font);
    b.disabled = S.chartView === 'strokes';
  });
  markSeg('chart-view', S.chartView);
  const el = $('#chart');
  el.classList.toggle('strokes', S.chartView === 'strokes');
  el.innerHTML = '';
  for (const g of GROUPS) {
    const rows = groupRows(chartScript, g.id);
    if (!rows.length) continue;
    const sec = document.createElement('section');
    sec.className = 'chart-sec';
    const cols = g.id === 'yoon' || g.id === 'yoon-d' ? 3 : g.id === 'loan' || g.id === 'loan2' ? 4 : 5;
    let html = `<h2>${esc(g.label)}</h2><div class="ktable cols${cols}">`;
    for (const rowId of rows) {
      const cells = rowCells(rowId, chartScript);
      if (g.id === 'gojuon') {
        const slots = Array(5).fill(null);
        const pos = POSITIONS[rowId] || [0, 1, 2, 3, 4];
        cells.forEach((c, i) => { slots[pos[i]] = c; });
        html += slots.map(cellHtml).join('');
      } else if (g.id === 'loan' || g.id === 'loan2' || g.id === 'archaic') {
        html += cells.filter(Boolean).map(cellHtml).join('');
      } else {
        html += cells.map(cellHtml).join('');
      }
    }
    html += '</div>';
    sec.innerHTML = html;
    el.appendChild(sec);
  }
  $$('#chart .kcell[data-id]').forEach(b => b.addEventListener('click', () => {
    const item = BY_ID.get(b.dataset.id);
    speak(item.kana);
    openDetail(item);
  }));
  renderChartRows();
  paintChartFind(chartFind());
}

// ---- Chart search ----------------------------------------------------------
// Matches stay where they sit on the chart; everything else dims and groups
// with no match fold to their heading. Row keys do the same without a keyboard.

function chartFind() {
  return chartRow ? searchRow(chartRow, chartScript) : searchChart($('#chart-q').value, chartScript);
}

function renderChartRows() {
  const el = $('#chart-rows');
  el.innerHTML = PAD_ROWS.map(r => `<button type="button" class="rk${chartRow === r ? ' on' : ''}" data-row="${r}" aria-label="${r} row"><b class="jp">${padCells(r, chartScript)[0].kana}</b><span>${r}</span></button>`).join('');
  el.querySelectorAll('.rk').forEach(b => b.addEventListener('click', () => {
    chartRow = chartRow === b.dataset.row ? null : b.dataset.row;
    $('#chart-q').value = '';
    renderChartRows();
    findInChart();
  }));
}

function paintChartFind(res) {
  const hits = new Set(res ? res.ids : []);
  $('#chart').classList.toggle('finding', !!res);
  $$('#chart .kcell[data-id]').forEach(c => {
    c.classList.toggle('hit', hits.has(c.dataset.id));
    c.classList.toggle('top', !chartRow && !!res && c.dataset.id === res.ids[0]);
  });
  $$('#chart .chart-sec').forEach(sec => sec.classList.toggle('none', !!res && !sec.querySelector('.hit')));
  $('#chart-q-x').hidden = !$('#chart-q').value && !chartRow;
}

// Kana typed in the other script switches the chart to it.
function findInChart() {
  const res = chartFind();
  if (res && res.script !== chartScript) {
    chartScript = res.script;
    renderChart();
  } else paintChartFind(res);
  const first = res && res.ids[0] && $(`#chart .kcell[data-id="${CSS.escape(res.ids[0])}"]`);
  if (first) first.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

function clearChartFind() {
  $('#chart-q').value = '';
  chartRow = null;
  renderChartRows();
  paintChartFind(null);
}

$('#chart-q').addEventListener('input', () => {
  if (chartRow) { chartRow = null; renderChartRows(); }
  findInChart();
});
$('#chart-q').addEventListener('keydown', e => {
  if (e.key === 'Escape') { clearChartFind(); return; }
  if (e.key !== 'Enter') return;
  const res = chartFind();
  if (!res || !res.ids.length) return;
  e.target.blur();
  const item = BY_ID.get(res.ids[0]);
  speak(item.kana);
  openDetail(item);
});
$('#chart-q-x').addEventListener('click', () => {
  clearChartFind();
  if (!coarse.matches) $('#chart-q').focus();
});

// Strokes view: each kana drawn from its strokes, the first darkest, with a
// dot where each stroke starts.
function cellHtml(c) {
  if (!c) return '<span class="kcell gap" aria-hidden="true"></span>';
  const strokes = S.chartView === 'strokes';
  const face = strokes ? strokeSvg(c.kana, { label: c.kana }) : `<b>${c.kana}</b>`;
  return `<button type="button" class="kcell" data-id="${esc(c.id)}" style="--m:${masteryPct(c, strokes ? data.write : data.stats)}%">${face}<span>${esc(c.romaji)}</span></button>`;
}

$$('#chart-script button').forEach(b => b.addEventListener('click', () => { chartScript = b.dataset.script; renderChart(); }));
$$('#chart-view button').forEach(b => b.addEventListener('click', () => {
  S.chartView = b.dataset.v;
  store.save();
  renderChart();
}));
$$('#chart-font button').forEach(b => b.addEventListener('click', () => {
  if (b.disabled) return;
  S.font = b.dataset.v;
  applyTheme();
  store.save();
  renderChart();
}));

// ---- Detail sheet ----------------------------------------------------------

function twinOf(item) {
  const other = item.script === 'h' ? 'k' : 'h';
  return ITEMS.find(i => i.script === other && i.row === item.row && i.col === item.col) || null;
}

function openDetail(item) {
  const st = data.stats[item.id] || { seen: 0, right: 0, box: 0, ms: 0 };
  const twin = twinOf(item);
  const alts = item.accept.filter(a => a !== item.romaji);
  const looks = lookalikesOf(item.kana).map(k => BY_KANA.get(k)).filter(Boolean);
  const body = $('#sheet-body');
  body.innerHTML = `
    <h2 id="sheet-title" class="sr">${esc(item.kana)}</h2>
    <div class="detail-top">
      <div class="detail-glyph">${item.kana}</div>
      <div class="detail-r">
        <div class="rom">${esc(item.romaji)}<button type="button" class="icon-btn" id="d-say" aria-label="Hear it"><svg><use href="#i-sound"/></svg></button></div>
        ${alts.length ? `<div class="alt">also ${alts.map(esc).join(' / ')}</div>` : ''}
        ${twin ? `<div class="twin">${item.script === 'h' ? 'Katakana' : 'Hiragana'}<b>${twin.kana}</b></div>` : ''}
      </div>
    </div>
    <div class="strokes-blk${[...item.kana].length > 1 ? ' multi' : ''}">
      <button type="button" class="sv-stage" id="d-play" aria-label="Play the stroke order">${strokeSvg(item.kana, { kind: 'anim', ghost: true, guide: true, numbers: true })}<svg class="sv-replay" aria-hidden="true"><use href="#i-replay"/></svg></button>
      <div class="strokes-r">
        <div class="frames" aria-hidden="true">${strokeFrames(item.kana)}</div>
        <button type="button" class="ghost d-write" id="d-write">Write</button>
      </div>
    </div>
    <div class="fonts4">
      <div><b class="f-gothic">${item.kana}</b><span>Gothic</span></div>
      <div><b class="f-mincho">${item.kana}</b><span>Mincho</span></div>
      <div><b class="f-textbook">${item.kana}</b><span>Hand</span></div>
      <div><b class="f-round">${item.kana}</b><span>Round</span></div>
    </div>
    <div class="dstats">
      <div><b>${st.seen}</b><span>seen</span></div>
      <div><b>${st.seen ? Math.round((st.right / st.seen) * 100) + '%' : '-'}</b><span>accuracy</span></div>
      <div><b>${st.ms ? (st.ms / 1000).toFixed(2) + 's' : '-'}</b><span>avg time</span></div>
      <div><b>${st.box}/${MAX_BOX}</b><span>level</span></div>
    </div>
    ${looks.length ? `<div class="look"><span class="lbl">Looks like</span>${looks.map(l => `<button type="button" data-id="${esc(l.id)}">${l.kana}</button>`).join('')}</div>` : ''}
    <div class="detail-actions">
      <button type="button" class="go" id="d-row">Drill row</button>
      <button type="button" class="ghost" id="d-look" ${looks.length ? '' : 'disabled'}>Drill lookalikes</button>
    </div>`;
  body.querySelector('#d-say').addEventListener('click', () => speak(item.kana));
  body.querySelector('#d-write').addEventListener('click', () => openPractice(item));
  body.querySelector('#d-play').addEventListener('click', e => {
    // A fresh copy restarts the drawing.
    const old = e.currentTarget.querySelector('.sv-anim');
    old.replaceWith(old.cloneNode(true));
  });
  body.querySelectorAll('.look button').forEach(b => b.addEventListener('click', () => {
    const it = BY_ID.get(b.dataset.id);
    speak(it.kana);
    openDetail(it);
  }));
  body.querySelector('#d-row').addEventListener('click', () => {
    closeSheet();
    startRun({ pool: ITEMS.filter(i => i.script === item.script && i.row === item.row), order: 'shuffle', mode: 'recall', length: 20 });
  });
  body.querySelector('#d-look').addEventListener('click', () => {
    closeSheet();
    startRun({ pool: [item, ...looks], order: 'shuffle', mode: 'recall', length: 20 });
  });
  openSheet();
}

// ---- Write practice (detail sheet) -----------------------------------------
// Trace, then Guided, then Recall: a clean pass moves up a stage. Nothing here
// counts towards stats.

const STAGES = [['trace', 'Trace'], ['guided', 'Guided'], ['recall', 'Recall']];
let sheetWriter = null;

function openPractice(item, stage = 'trace') {
  const body = $('#sheet-body');
  sheetWriter?.destroy();
  body.innerHTML = `
    <h2 id="sheet-title" class="sr">${esc(item.kana)}</h2>
    <div class="practice-head">
      <button type="button" class="back-modes" id="p-back"><svg><use href="#i-back"/></svg><span class="jp">${item.kana}</span></button>
      ${segHtml('p-stage', STAGES, stage)}
    </div>
    <div class="practice-prompt"><span>${esc(item.romaji)}</span></div>
    <div id="p-writer"></div>`;
  const again = () => sheetWriter.load({ text: item.kana, stage, strict: S.drawOrder !== 'shape', level: S.drawCheck, smooth: S.inkSmooth });
  sheetWriter = createWriter(body.querySelector('#p-writer'), {
    onLockedTap: again,
    onDone: res => {
      if (res.correct && stage !== 'recall') {
        const nextStage = STAGES[STAGES.findIndex(x => x[0] === stage) + 1][0];
        setTimeout(() => { if (sheetWriter && $('#p-writer')) openPractice(item, nextStage); }, 900);
      }
    },
  });
  again();
  body.querySelector('#p-back').addEventListener('click', () => { sheetWriter?.destroy(); sheetWriter = null; openDetail(item); });
  body.querySelectorAll('#p-stage button').forEach(b => b.addEventListener('click', () => openPractice(item, b.dataset.v)));
  if ($('#sheet').hidden) openSheet();
}

let sheetReturn = null;
function openSheet() {
  sheetReturn = document.activeElement;
  $('#sheet').hidden = false;
  $('.sheet-x').focus({ preventScroll: true });
}
function closeSheet() {
  if ($('#sheet').hidden) return;
  $('#sheet').hidden = true;
  $('#sheet').classList.remove('help');
  sheetWriter?.destroy();
  sheetWriter = null;
  if (sheetReturn && sheetReturn.focus) sheetReturn.focus({ preventScroll: true });
  if (!$('#run').hidden) {
    resumeRun();
    if (run.input === 'type' && !run.locked) $('#type-in').focus({ preventScroll: true });
  }
}
$$('#sheet [data-close]').forEach(el => el.addEventListener('click', closeSheet));

// ---- Settings --------------------------------------------------------------

function segHtml(id, opts, value) {
  return `<div class="seg" id="${id}">${opts.map(([v, l, cls, aria]) => `<button type="button" data-v="${v}" class="${String(v) === String(value) ? 'on' : ''} ${cls || ''}"${aria ? ` aria-label="${aria}"` : ''}>${l}</button>`).join('')}</div>`;
}
function switchHtml(id, on) {
  return `<button type="button" class="switch" id="${id}" role="switch" aria-checked="${on}"></button>`;
}

// ---- Credits ---------------------------------------------------------------

const AUTHOR = { name: 'justinn', url: 'https://github.com/jmfntla', handle: 'github.com/jmfntla' };

function colophonHtml() {
  return `<footer class="colophon">
      <a class="colo-by" href="${AUTHOR.url}" target="_blank" rel="noopener">
        <span class="colo-k" aria-hidden="true">黒</span>
        <span class="colo-who"><small>Made by</small><b>${AUTHOR.name}</b><span>${AUTHOR.handle}</span></span>
      </a>
      <div class="colo-src"><small>Stroke data</small><a class="credit" href="https://kanjivg.tagaini.net" target="_blank" rel="noopener">KanjiVG, CC BY-SA 3.0</a></div>
    </footer>`;
}

function openSettings() {
  const body = $('#sheet-body');
  body.innerHTML = `
    <h2 id="sheet-title">Settings</h2>
    <div class="set-list">
      <div class="set-row"><span>Theme</span>${segHtml('s-theme', [['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], S.theme)}</div>
      <div class="set-row"><span>Kana face</span>${segHtml('s-font', [['gothic', 'あ', 'f-gothic'], ['mincho', 'あ', 'f-mincho'], ['textbook', 'あ', 'f-textbook'], ['round', 'あ', 'f-round']], S.font)}</div>
      <div class="set-row"><span>Advance after correct</span>${segHtml('s-adv', [[350, 'Fast'], [650, 'Normal'], [1100, 'Slow']], S.autoAdvance)}</div>
      <div class="set-row"><span>Daily goal</span>${segHtml('s-goal', [[50, '50'], [100, '100'], [200, '200'], [400, '400']], S.goal)}</div>
      <div class="set-row"><span>Read aloud</span>${switchHtml('s-speak', S.speak)}</div>
      <div class="set-row"><span>Vibrate on miss</span>${switchHtml('s-hap', S.haptics)}</div>
      <div class="set-row"><span>Hepburn only <small class="lbl">no si, tu, hu</small></span>${switchHtml('s-strict', S.strict)}</div>
      <div class="set-row"><span>Stroke order</span>${segHtml('s-order', [['strict', 'Strict'], ['shape', 'Shape only']], S.drawOrder)}</div>
      <div class="set-row"><span>Shape check</span>${segHtml('s-check', [['loose', 'Loose'], ['normal', 'Normal'], ['tight', 'Tight']], S.drawCheck)}</div>
      <div class="set-row"><span>Writing box</span>${segHtml('s-box', BOX_OPTS, S.boxSize)}</div>
      <div class="set-row"><span>Ink smoothing</span>${segHtml('s-smooth', [['off', 'Off'], ['light', 'Light'], ['strong', 'Strong']], S.inkSmooth)}</div>
      <div class="set-row"><span>Progress</span>
        <div class="data-btns">
          <button type="button" id="s-export">Export</button>
          <label for="s-import-file">Import<input type="file" id="s-import-file" accept="application/json,.json" hidden></label>
          <button type="button" class="danger" id="s-reset">Reset</button>
        </div>
      </div>
    </div>
    ${colophonHtml()}`;
  const bindS = (id, key, parse, after) => body.querySelectorAll(`#${id} button`).forEach(b => b.addEventListener('click', () => {
    S[key] = parse(b.dataset.v);
    body.querySelectorAll(`#${id} button`).forEach(x => x.classList.toggle('on', x === b));
    store.save();
    if (after) after();
  }));
  bindS('s-theme', 'theme', String, applyTheme);
  bindS('s-font', 'font', String, () => { applyTheme(); route(); });
  bindS('s-adv', 'autoAdvance', Number);
  bindS('s-goal', 'goal', Number, renderToday);
  bindS('s-order', 'drawOrder', String);
  bindS('s-check', 'drawCheck', String);
  bindS('s-smooth', 'inkSmooth', String);
  bindS('s-box', 'boxSize', String, () => { applyTheme(); markSeg('opt-box', S.boxSize); });
  const bindSwitch = (id, key) => {
    const el = body.querySelector(`#${id}`);
    el.addEventListener('click', () => {
      S[key] = !S[key];
      el.setAttribute('aria-checked', String(S[key]));
      store.save();
    });
  };
  bindSwitch('s-speak', 'speak');
  bindSwitch('s-hap', 'haptics');
  bindSwitch('s-strict', 'strict');

  body.querySelector('#s-export').addEventListener('click', () => {
    const blob = new Blob([store.exportJson()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `kuro-progress-${store.dayKey()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    // Some embedded viewers block downloads; the clipboard copy is the fallback.
    navigator.clipboard?.writeText(store.exportJson())
      .then(() => toast('Exported and copied to clipboard'), () => toast('Progress exported'));
  });
  body.querySelector('#s-import-file').addEventListener('change', async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const fresh = store.importJson(await file.text());
      Object.assign(data, fresh);
      Object.assign(S, fresh.settings);
      applyTheme();
      renderToday();
      route();
      closeSheet();
      toast('Progress imported');
    } catch (err) {
      toast(err.message || 'Could not read that file.');
    }
  });
  const reset = body.querySelector('#s-reset');
  reset.addEventListener('click', () => {
    if (!reset.classList.contains('arm')) {
      reset.classList.add('arm');
      reset.textContent = 'Tap again to erase';
      setTimeout(() => { reset.classList.remove('arm'); reset.textContent = 'Reset'; }, 3000);
      return;
    }
    const fresh = store.resetProgress();
    Object.keys(data).forEach(k => delete data[k]);
    Object.assign(data, fresh);
    renderToday();
    route();
    closeSheet();
    toast('Progress erased');
  });
  openSheet();
}
$$('[data-open="settings"]').forEach(b => b.addEventListener('click', openSettings));

// ---- Stats -----------------------------------------------------------------

function renderStats() {
  const days = Object.values(data.days);
  const total = days.reduce((a, d) => a + d.n, 0);
  const right = days.reduce((a, d) => a + d.right, 0);
  const today = data.days[store.dayKey()] || { n: 0 };
  const seenItems = ITEMS.filter(i => data.stats[i.id] && data.stats[i.id].seen);
  const mastered = seenItems.filter(i => data.stats[i.id].box >= 4).length;
  const kpis = [
    [store.streak(data.days), 'day streak'],
    [`${today.n}<small style="font-size:.5em;color:var(--muted)">/${S.goal}</small>`, 'today'],
    [total.toLocaleString(), 'cards all time'],
    [total ? `${Math.round((right / total) * 100)}%` : '-', 'accuracy'],
    [`${mastered}<small style="font-size:.5em;color:var(--muted)">/${ITEMS.length}</small>`, 'mastered'],
  ];
  $('#kpis').innerHTML = kpis.map(([v, l]) => `<div class="kpi"><b>${v}</b><span>${l}</span></div>`).join('');

  // Activity: last 22 weeks, columns are weeks (Sunday first).
  const cal = $('#cal');
  const end = new Date();
  const start = new Date(end);
  start.setDate(start.getDate() - (21 * 7 + end.getDay()));
  let html = '';
  const todayKey = store.dayKey();
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const k = store.dayKey(d);
    const n = data.days[k] ? data.days[k].n : 0;
    const lvl = !n ? 0 : n < S.goal * 0.25 ? 1 : n < S.goal * 0.5 ? 2 : n < S.goal ? 3 : 4;
    html += `<i data-l="${lvl}" class="${k === todayKey ? 'today' : ''}" title="${k}: ${n} cards"></i>`;
  }
  cal.innerHTML = html;

  // Mastery maps: base 46, one column per consonant row.
  const maps = $('#maps');
  maps.innerHTML = '';
  for (const script of ['h', 'k']) {
    const wrap = document.createElement('div');
    wrap.className = 'map';
    let cells = '';
    const rows = groupRows(script, 'gojuon');
    for (let v = 0; v < 5; v += 1) {
      for (const rowId of rows) {
        const list = rowCells(rowId, script);
        const pos = POSITIONS[rowId] || [0, 1, 2, 3, 4];
        const idx = pos.indexOf(v);
        const c = idx >= 0 ? list[idx] : null;
        if (!c) { cells += '<button type="button" class="empty" tabindex="-1" aria-hidden="true"></button>'; continue; }
        const st = data.stats[c.id];
        cells += `<button type="button" data-id="${esc(c.id)}" data-l="${st && st.seen ? Math.max(1, st.box) : 0}" title="${esc(c.romaji)}">${c.kana}</button>`;
      }
    }
    const key = [0, 1, 2, 3, 4, 5].map(l => `<i style="background:${l ? `color-mix(in srgb, var(--ink) ${[0, 18, 36, 56, 76, 100][l]}%, var(--raise))` : 'var(--raise)'}"></i>`).join('');
    wrap.innerHTML = `<h3>${script === 'h' ? 'Hiragana' : 'Katakana'}</h3><div class="map-grid">${cells}</div><div class="map-key">new ${key} known</div>`;
    maps.appendChild(wrap);
  }
  $$('#maps .map-grid button[data-id]').forEach(b => b.addEventListener('click', () => openDetail(BY_ID.get(b.dataset.id))));

  const mist = $('#mist');
  mist.innerHTML = mistakeBars(data.mistakes, { drill: true })
    || `<div class="sample" aria-label="No spelling mistakes yet">${mistakeBars({ long: 3, small: 2, script: 1 })}</div>`;
  mist.querySelectorAll('button[data-type]').forEach(b => b.addEventListener('click', () => drillType(b.dataset.type)));

  const wmist = $('#wmist');
  wmist.innerHTML = mistakeBars(data.writeMistakes, { drill: true })
    || `<div class="sample" aria-label="No writing mistakes yet">${mistakeBars({ order: 3, direction: 2, shape: 1 })}</div>`;
  wmist.querySelectorAll('button[data-type]').forEach(b => b.addEventListener('click', () => drillWrite(b.dataset.type)));

  const mix = $('#mixups');
  const conf = topConfusions(6);
  mix.innerHTML = conf.length ? '' : '<div class="mix sample" aria-label="No mix-ups yet"><span class="pair jp">シツ<small>shi / tsu</small></span><span class="n">&times;0</span><span></span></div>';
  for (const c of conf) {
    const row = document.createElement('div');
    row.className = 'mix';
    const [a, b] = c.pair.map(k => BY_KANA.get(k));
    row.innerHTML = `<span class="pair">${a.kana}${b.kana}<small>${esc(a.romaji)} / ${esc(b.romaji)}</small></span><span class="n">&times;${c.count}</span><button type="button">Drill</button>`;
    row.querySelector('button').addEventListener('click', () => startRun({ pool: confusionPool(c.pair), order: 'shuffle', mode: 'recall', length: 20 }));
    mix.appendChild(row);
  }

  const slow = $('#slowest');
  const slowest = seenItems.filter(i => data.stats[i.id].seen >= 3 && data.stats[i.id].ms)
    .sort((a, b) => data.stats[b.id].ms - data.stats[a.id].ms).slice(0, 8);
  const max = slowest.length ? data.stats[slowest[0].id].ms : 1;
  slow.innerHTML = slowest.length ? slowest.map(i => `<div class="slow"><b>${i.kana}</b><div class="bar"><i style="width:${Math.round((data.stats[i.id].ms / max) * 100)}%"></i></div><span>${(data.stats[i.id].ms / 1000).toFixed(2)}s</span></div>`).join('')
    : `<div class="sample" aria-label="No timings yet">${['ぬ', 'め', 'ね'].map((k, i) => `<div class="slow"><b>${k}</b><div class="bar"><i style="width:${90 - i * 25}%"></i></div><span>-</span></div>`).join('')}</div>`;
}

// ---- Help --------------------------------------------------------------------

function helpContext() {
  if (!$('#run').hidden && run.session) return [inputTopic(run.mode, run.input), run.mode];
  if (!$('#result').hidden) return [run.mode, 'levels'];
  const view = currentView();
  if (view === 'drill') return [chosenMode || S.mode, 'setup'];
  if (view === 'chart') return ['chart'];
  if (view === 'stats') return ['stats', 'levels'];
  return S.mode === 'spell' ? ['spell', 'setup'] : ['setup', S.mode];
}

function openHelp(topic) {
  pauseRun();
  const ctx = helpContext();
  const current = topic || ctx[0];
  const order = [...new Set([...ctx, ...TOPIC_ORDER])];
  const body = $('#sheet-body');
  body.innerHTML = `
    <h2 id="sheet-title">${esc(TOPICS[current].title)}</h2>
    <div class="help-topics" role="tablist">${order.map(id => `<button type="button" role="tab" data-t="${id}" class="${id === current ? 'on' : ''}">${esc(TOPICS[id].title)}</button>`).join('')}</div>
    ${renderTopic(current)}
    <a class="help-by" href="${AUTHOR.url}" target="_blank" rel="noopener"><span class="colo-k" aria-hidden="true">黒</span>Made by <b>${AUTHOR.name}</b></a>`;
  body.querySelectorAll('.help-topics button').forEach(b => b.addEventListener('click', () => openHelp(b.dataset.t)));
  $('#sheet').classList.add('help');
  if ($('#sheet').hidden) openSheet();
  body.querySelector('.help-topics .on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-help]');
  if (b) openHelp();
});

// ---- Toast -----------------------------------------------------------------

let toastId = 0;
function toast(text) {
  const t = $('#toast');
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toastId);
  toastId = setTimeout(() => { t.hidden = true; }, 2200);
}

// ---- Boot ------------------------------------------------------------------

applyTheme();
renderToday();
route();
// Dev only: record handwriting samples for tuning (js/recorder.js). Loaded on
// demand so the published site can leave it out.
if (new URLSearchParams(location.search).has('record')) import('./recorder.js').then(m => m.startRecorder());
primeVoices();
coarse.addEventListener?.('change', () => renderLaunch());
window.addEventListener('pagehide', store.flush);

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
