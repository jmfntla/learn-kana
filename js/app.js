import { ITEMS, BY_ID, BY_KANA, GROUPS, ROW_META, rowCells, rowsForScript } from './data.js';
import { isCorrect, guessItem, padLayout, wordCorrect, wordPrefix, tokenize } from './romaji.js';
import { buildPool, createSession, grade, summarize, choicesFor, confusionKey, lookalikesOf, wordsFor, MAX_BOX } from './engine.js';
import * as store from './store.js';
import { speak, primeVoices } from './speech.js';

const $ = sel => document.querySelector(sel);
const $$ = sel => [...document.querySelectorAll(sel)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const data = store.load();
const S = data.settings;
const coarse = window.matchMedia('(pointer: coarse)');

let pickerScript = data.selection.h.length || !data.selection.k.length ? 'h' : 'k';
let pickerGroup = 'gojuon';
let chartScript = 'h';

// ---- Theme & font ----------------------------------------------------------

function applyTheme() {
  const root = document.documentElement;
  if (S.theme === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', S.theme);
  root.setAttribute('data-font', S.font);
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

const VIEWS = ['drill', 'chart', 'stats'];
function route() {
  if (!$('#sheet').hidden) closeSheet();
  const name = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'drill';
  for (const v of VIEWS) $(`#view-${v}`).hidden = v !== name;
  $$('.tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === name));
  if (name === 'drill') renderDrill();
  if (name === 'chart') renderChart();
  if (name === 'stats') renderStats();
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);

// ---- Drill setup -----------------------------------------------------------

function sel(script) {
  return new Set(data.selection[script]);
}

function selectionSets() {
  return { h: sel('h'), k: sel('k') };
}

function currentPool() {
  return buildPool(selectionSets());
}

function masteryPct(item) {
  const st = data.stats[item.id];
  return st ? Math.round((st.box / MAX_BOX) * 100) : 0;
}

function groupRows(script, group) {
  return rowsForScript(script).filter(r => ROW_META.get(r).group === group);
}

function renderPicker() {
  $$('.picker .seg-script button').forEach(b => b.classList.toggle('on', b.dataset.script === pickerScript));
  $('#cnt-h').textContent = buildPool({ h: sel('h'), k: new Set() }).length;
  $('#cnt-k').textContent = buildPool({ h: new Set(), k: sel('k') }).length;

  const chosen = sel(pickerScript);
  const groupsEl = $('#groups');
  groupsEl.innerHTML = '';
  for (const g of GROUPS) {
    const rows = groupRows(pickerScript, g.id);
    if (!rows.length) continue;
    const on = rows.filter(r => chosen.has(r)).length;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip' + (g.id === pickerGroup ? ' on' : '');
    b.innerHTML = `${esc(g.label)} <span class="frac">${on}/${rows.length}</span>`;
    b.addEventListener('click', () => {
      pickerGroup = g.id;
      renderPicker();
    });
    groupsEl.appendChild(b);
  }
  if (!groupRows(pickerScript, pickerGroup).length) {
    pickerGroup = 'gojuon';
    return renderPicker();
  }

  const rowsEl = $('#rows');
  rowsEl.innerHTML = '';
  for (const rowId of groupRows(pickerScript, pickerGroup)) {
    const cells = rowCells(rowId, pickerScript);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'row' + (chosen.has(rowId) ? ' on' : '');
    b.setAttribute('aria-pressed', String(chosen.has(rowId)));
    const slots = cells.map(c => c
      ? `<span class="row-c"><b>${c.kana}</b><i style="--m:${masteryPct(c)}%"></i></span>`
      : '<span class="row-c gap"><b>.</b><i></i></span>').join('');
    b.innerHTML = `<span class="row-l">${esc(ROW_META.get(rowId).label)}</span><span class="row-k">${slots}</span><span class="box"></span>`;
    b.setAttribute('aria-label', `${ROW_META.get(rowId).label} row: ${cells.filter(Boolean).map(c => c.kana).join(' ')}`);
    b.addEventListener('click', () => {
      const set = sel(pickerScript);
      if (set.has(rowId)) set.delete(rowId);
      else set.add(rowId);
      data.selection[pickerScript] = [...set];
      store.save();
      renderDrill();
    });
    rowsEl.appendChild(b);
  }
}

function setVisibleRows(on) {
  const set = sel(pickerScript);
  for (const r of groupRows(pickerScript, pickerGroup)) on ? set.add(r) : set.delete(r);
  data.selection[pickerScript] = [...set];
  store.save();
  renderDrill();
}
$('#sel-all').addEventListener('click', () => setVisibleRows(true));
$('#sel-none').addEventListener('click', () => setVisibleRows(false));
$$('.picker .seg-script button').forEach(b => b.addEventListener('click', () => {
  pickerScript = b.dataset.script;
  renderPicker();
}));

function effectiveInput() {
  if (S.mode === 'reverse') return 'choice';
  let input = S.input === 'auto' ? (coarse.matches ? 'pad' : 'type') : S.input;
  if (S.mode === 'words' && input === 'choice') input = coarse.matches ? 'pad' : 'type';
  return input;
}

function bindSeg(id, key, parse = v => v) {
  $$(`#${id} button`).forEach(b => b.addEventListener('click', () => {
    if (b.disabled) return;
    S[key] = parse(b.dataset.v);
    store.save();
    renderLaunch();
  }));
}
bindSeg('opt-mode', 'mode');
bindSeg('opt-input', 'input');
bindSeg('opt-timer', 'timer', Number);
bindSeg('opt-length', 'length', Number);
bindSeg('opt-order', 'order');

function markSeg(id, value) {
  $$(`#${id} button`).forEach(b => b.classList.toggle('on', b.dataset.v === String(value)));
}

function weakItems(limit = 20) {
  return ITEMS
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
  markSeg('opt-mode', S.mode);
  markSeg('opt-timer', S.timer);
  markSeg('opt-length', S.length);
  markSeg('opt-order', S.order);
  const input = effectiveInput();
  markSeg('opt-input', input);
  $$('#opt-input button').forEach(b => {
    b.disabled = (S.mode === 'reverse' && b.dataset.v !== 'choice') || (S.mode === 'words' && b.dataset.v === 'choice');
  });
  $$('#opt-order button').forEach(b => { b.disabled = S.mode === 'words' && b.dataset.v === 'smart'; });

  let count = pool.length;
  let unit = 'kana';
  if (S.mode === 'words') {
    count = pool.length ? wordsFor(pool).words.length : 0;
    unit = 'words';
  }
  $('#pool-n').textContent = count;
  $('#dock-n').textContent = count;
  $('.pool-count span').textContent = unit;
  $('.dock-n').lastChild.textContent = ` ${unit}`;

  const prev = $('#pool-preview');
  const sample = pool.length ? [...pool].sort(() => Math.random() - 0.5).slice(0, 3) : [];
  prev.innerHTML = sample.map(i => `<span>${i.kana}</span>`).join('') || '<span>&middot;</span>';
  const modeTag = { recall: 'あ→a', reverse: 'a→あ', words: 'ねこ' }[S.mode];
  const inTag = { type: 'Keys', pad: 'Pad', choice: 'Pick' }[input];
  $('#dock-opt').textContent = [modeTag, inTag, S.timer ? `${S.timer}s` : '∞', S.length || '∞'].join(' · ');
  $('#start').disabled = !pool.length;
  $('#start-dock').disabled = !pool.length;

  const quick = $('#quick');
  quick.innerHTML = '';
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

function renderDrill() {
  renderPicker();
  renderLaunch();
}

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
  onset: '',
  choices: [],
  layout: null,
  lastCfg: null,
};

function startRun(over = {}) {
  const cfg = {
    pool: over.pool || currentPool(),
    mode: over.mode || S.mode,
    order: over.order || (S.mode === 'words' && S.order === 'smart' ? 'shuffle' : S.order),
    length: over.length ?? S.length,
    timer: over.timer ?? S.timer,
    deck: over.deck || null,
  };
  if (!cfg.pool.length && !cfg.deck) {
    $('#setup-msg').textContent = 'Pick at least one row.';
    toast('Pick at least one row.');
    return;
  }
  let session;
  try {
    session = createSession(cfg, { stats: data.stats });
  } catch (e) {
    toast('No words fit that selection yet. Add more rows.');
    return;
  }
  if (cfg.deck) session.deck.splice(0, session.deck.length, ...cfg.deck);
  $('#setup-msg').textContent = '';
  run.session = session;
  run.lastCfg = cfg;
  run.mode = cfg.mode;
  run.timer = cfg.timer;
  run.input = cfg.mode === 'reverse' ? 'choice' : (over.input || effectiveInput());
  run.layout = buildPadLayout(session);
  $('#result').hidden = true;
  $('#run').hidden = false;
  document.body.style.overflow = 'hidden';
  $('#typebox').hidden = run.input !== 'type';
  $('#pad').hidden = run.input !== 'pad';
  $('#choices').hidden = run.input !== 'choice';
  $('#foot-choice').hidden = run.input !== 'choice';
  $('.timeline').classList.toggle('off', !run.timer);
  buildSegs();
  if (run.input === 'pad') renderPadKeys();
  nextCard();
}

function buildPadLayout(session) {
  if (run.mode === 'words' || session.deck[0]?.word) {
    const items = new Map();
    for (const w of session.deck) {
      for (const t of tokenize(w.kana)) if (t.item) items.set(t.item.id, t.item);
    }
    const layout = padLayout([...items.values(), BY_KANA.get('っ')]);
    return { ...layout, words: true };
  }
  return { ...padLayout(session.deck), words: false };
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
  const card = run.session.next();
  if (!card) return finishRun();
  run.card = card;
  run.locked = false;
  run.buffer = '';
  run.onset = '';
  $('#run-i').textContent = run.session.index;
  updateSegs();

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
  $('#gloss').textContent = '';

  if (run.input === 'type') {
    const inp = $('#type-in');
    inp.value = '';
    $('#typebox').classList.remove('bad');
    inp.focus({ preventScroll: true });
  } else if (run.input === 'pad') {
    renderPadKeys();
  } else {
    renderChoices();
  }
  run.shownAt = performance.now();
  if (run.timer) {
    run.deadline = run.shownAt + run.timer * 1000 * (card.word ? Math.max(1.6, tokenize(card.kana).length * 0.8) : 1);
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
    ans.innerHTML = `<span>${esc(run.mode === 'reverse' ? card.kana : reading)}</span>`;
  } else {
    g.classList.remove('enter');
    void g.offsetWidth;
    g.classList.add('shake');
    if (run.mode === 'reverse') {
      g.textContent = card.kana;
      g.classList.remove('roma');
    }
    const you = given ? `<span class="you">${esc(given)}</span>` : '';
    ans.innerHTML = `<i class="seal" aria-hidden="true"></i><span>${esc(reading)}</span>${you}<button type="button" class="snd" aria-label="Hear it"><svg><use href="#i-sound"/></svg></button>`;
    ans.querySelector('.snd').addEventListener('click', e => { e.stopPropagation(); speak(card.kana); });
    if (S.haptics && navigator.vibrate) try { navigator.vibrate(timedOut ? [20, 40, 20] : 45); } catch (e) { /* unsupported */ }
    if (run.input === 'type') $('#typebox').classList.add('bad');
  }
  if (card.gloss) $('#gloss').textContent = card.gloss;
  if (run.input === 'choice') markChoices(given);
  if (S.speak) speak(card.kana);

  const hold = correct ? S.autoAdvance : S.revealHold + (card.word ? 600 : 0);
  run.advanceAt = performance.now() + 250;
  run.advanceId = setTimeout(nextCard, hold);
}

// A tap or key after a miss skips the rest of the reveal hold.
function skipHold() {
  if (run.locked && performance.now() > run.advanceAt) {
    clearTimeout(run.advanceId);
    nextCard();
    return true;
  }
  return false;
}

// Type input
$('#typebox').addEventListener('submit', e => {
  e.preventDefault();
  if (skipHold() || run.locked) return;
  const v = $('#type-in').value;
  if (!v.trim()) return;
  answer(checkTyped(v), v.trim().toLowerCase());
});
$('#type-in').addEventListener('input', () => {
  if (run.locked) return;
  const v = $('#type-in').value;
  if (checkTyped(v)) answer(true, v);
});

function checkTyped(v) {
  const card = run.card;
  if (!card) return false;
  if (card.word) return wordCorrect(card.kana, v);
  return isCorrect(card, v, { strict: S.strict });
}

// Pad input
function renderPadKeys() {
  const L = run.layout;
  const onsetsEl = $('#pad-onsets');
  const nucEl = $('#pad-nuclei');
  onsetsEl.innerHTML = '';
  nucEl.innerHTML = '';
  for (const o of L.onsets) {
    if (o === '') continue; // bare vowels need no onset key
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pk' + (run.onset === o ? ' on' : '');
    b.textContent = o === '' ? '·' : o === 'x' ? 'small' : o;
    if (o === 'x') b.style.fontSize = '12px';
    b.dataset.o = o;
    b.addEventListener('click', () => padOnset(o));
    onsetsEl.appendChild(b);
  }
  const valid = L.valid.get(run.onset) || new Set();
  const nuclei = L.nuclei;
  const extras = L.words ? ['-', 'del'] : [];
  nucEl.style.setProperty('--n', Math.min(nuclei.length + extras.length, coarse.matches ? 5 : 10));
  for (const n of nuclei) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pk v';
    b.disabled = !valid.has(n);
    b.textContent = b.disabled ? n : syllable(run.onset, n);
    b.addEventListener('click', () => padNucleus(n));
    nucEl.appendChild(b);
  }
  for (const x of extras) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pk v fn';
    b.innerHTML = x === 'del' ? '<svg><use href="#i-del"/></svg>' : '—';
    b.setAttribute('aria-label', x === 'del' ? 'Delete' : 'Long vowel');
    b.addEventListener('click', () => {
      if (x === 'del') padDelete();
      else if (!skipHold() && !run.locked) padAppend('-');
    });
    nucEl.appendChild(b);
  }
  renderPadRead();
}

function syllable(onset, nucleus) {
  return onset + nucleus;
}

function padOnset(o) {
  if (skipHold() || run.locked) return;
  run.onset = run.onset === o ? '' : o;
  renderPadKeys();
}

function padNucleus(n) {
  if (skipHold() || run.locked) return;
  const s = syllable(run.onset, n);
  run.onset = '';
  if (run.card.word) return padAppend(s);
  run.buffer = s;
  renderPadRead();
  answer(isCorrect(run.card, s, { strict: false }), s);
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
  if (run.onset) run.onset = '';
  else run.buffer = run.buffer.replace(/(xtsu|[^aeiou-]*[aeiou]|n|-)$/, '');
  renderPadKeys();
}

function renderPadRead() {
  const r = $('#pad-read');
  if (!r) return;
  r.innerHTML = `<b>${esc(run.buffer)}</b>${esc(run.onset)}`;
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
    return;
  }
  if (!$('#result').hidden) {
    if (e.key === 'Enter') { e.preventDefault(); $('#again').click(); }
    if (e.key === 'Escape') $('#done').click();
    return;
  }
  if ($('#run').hidden) {
    if (e.key === 'Enter' && location.hash !== '#chart' && location.hash !== '#stats' && !e.target.closest('button, input')) {
      e.preventDefault();
      startRun();
    }
    return;
  }
  if (e.key === 'Escape') { e.preventDefault(); return quitRun(); }
  if (run.locked) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); skipHold(); }
    return;
  }
  const typing = run.input === 'type';
  if (typing && document.activeElement !== $('#type-in') && /^[a-z]$/i.test(e.key)) $('#type-in').focus();
  if (e.key === ' ' && (!typing || !$('#type-in').value)) {
    e.preventDefault();
    return answer(false, null);
  }
  if (run.input === 'choice' && /^[1-4]$/.test(e.key)) {
    e.preventDefault();
    return pickChoice(Number(e.key) - 1);
  }
  if (run.input === 'pad' && !e.metaKey && !e.ctrlKey) {
    // Physical keys still work with the pad showing.
    if (/^[a-z'-]$/i.test(e.key)) {
      run.buffer += e.key.toLowerCase();
      run.onset = '';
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

$('#stage').addEventListener('pointerdown', () => skipHold());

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

document.addEventListener('visibilitychange', () => {
  if ($('#run').hidden || !run.timer) return;
  if (document.hidden && !run.locked) {
    run.paused = true;
    run.pausedLeft = run.deadline - performance.now();
    cancelAnimationFrame(run.raf);
    $('#run').classList.add('paused');
  } else if (!document.hidden && run.paused) {
    run.paused = false;
    const total = run.deadline - run.shownAt;
    run.deadline = performance.now() + run.pausedLeft;
    run.shownAt = run.deadline - total;
    $('#run').classList.remove('paused');
    tick();
  }
});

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
    b.className = 'miss' + (m.id.startsWith('w:') ? ' word' : '');
    b.innerHTML = `<b>${esc(m.kana)}</b><span>${esc(m.romaji)}</span>${m.given ? `<small>${esc(m.given)}</small>` : ''}`;
    b.addEventListener('click', () => speak(m.kana));
    missed.appendChild(b);
  }
  $('#drill-missed').hidden = !sum.missed.length;
  $('#again').focus({ preventScroll: true });
}

$('#again').addEventListener('click', () => {
  const cfg = run.lastCfg;
  startRun({ ...cfg, input: run.input });
});
$('#drill-missed').addEventListener('click', () => {
  const sum = summarize(run.session.history);
  const ids = sum.missed.map(m => m.id);
  if (run.mode === 'words') {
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
  $$('#chart-font button').forEach(b => b.classList.toggle('on', b.dataset.v === S.font));
  const el = $('#chart');
  el.innerHTML = '';
  for (const g of GROUPS) {
    const rows = groupRows(chartScript, g.id);
    if (!rows.length) continue;
    const sec = document.createElement('section');
    sec.className = 'chart-sec';
    const cols = g.id === 'yoon' || g.id === 'yoon-d' ? 3 : g.id === 'extended' ? 4 : 5;
    let html = `<h2>${esc(g.label)}</h2><div class="ktable cols${cols}">`;
    for (const rowId of rows) {
      const cells = rowCells(rowId, chartScript);
      if (g.id === 'gojuon') {
        const slots = Array(5).fill(null);
        const pos = POSITIONS[rowId] || [0, 1, 2, 3, 4];
        cells.forEach((c, i) => { slots[pos[i]] = c; });
        html += slots.map(cellHtml).join('');
      } else if (g.id === 'small' || g.id === 'extended' || g.id === 'archaic') {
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
}

function cellHtml(c) {
  if (!c) return '<span class="kcell gap" aria-hidden="true"></span>';
  return `<button type="button" class="kcell" data-id="${esc(c.id)}" style="--m:${masteryPct(c)}%"><b>${c.kana}</b><span>${esc(c.romaji)}</span></button>`;
}

$$('#chart-script button').forEach(b => b.addEventListener('click', () => { chartScript = b.dataset.script; renderChart(); }));
$$('#chart-font button').forEach(b => b.addEventListener('click', () => {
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

let sheetReturn = null;
function openSheet() {
  sheetReturn = document.activeElement;
  $('#sheet').hidden = false;
  $('.sheet-x').focus({ preventScroll: true });
}
function closeSheet() {
  $('#sheet').hidden = true;
  if (sheetReturn && sheetReturn.focus) sheetReturn.focus({ preventScroll: true });
}
$$('#sheet [data-close]').forEach(el => el.addEventListener('click', closeSheet));

// ---- Settings --------------------------------------------------------------

function segHtml(id, opts, value) {
  return `<div class="seg" id="${id}">${opts.map(([v, l, cls]) => `<button type="button" data-v="${v}" class="${String(v) === String(value) ? 'on' : ''} ${cls || ''}">${l}</button>`).join('')}</div>`;
}
function switchHtml(id, on) {
  return `<button type="button" class="switch" id="${id}" role="switch" aria-checked="${on}"></button>`;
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
      <div class="set-row"><span>Progress</span>
        <div class="data-btns">
          <button type="button" id="s-export">Export</button>
          <label for="s-import-file">Import<input type="file" id="s-import-file" accept="application/json,.json" hidden></label>
          <button type="button" class="danger" id="s-reset">Reset</button>
        </div>
      </div>
    </div>`;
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

  const mix = $('#mixups');
  const conf = topConfusions(6);
  mix.innerHTML = conf.length ? '' : '<p class="empty-note">Misses you make between similar kana land here.</p>';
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
    : '<p class="empty-note">Average answer times show after three sightings.</p>';
}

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
primeVoices();
coarse.addEventListener?.('change', () => renderLaunch());
window.addEventListener('pagehide', store.flush);

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
