// Everything persists in one localStorage record. Reads and writes are
// guarded: private windows and blocked storage fall back to memory.
import { ROW_META } from './data.js';
const KEY = 'kuro.v1';

export const DEFAULT_SETTINGS = {
  theme: 'system', // system | light | dark
  scripts: 'h', // which script the row picker drills: h | k | both
  groups: ['gojuon'], // enabled row groups, shared by both scripts
  font: 'textbook', // gothic | mincho | textbook | round
  fontDefault: 'textbook', // the default face this record has been moved to (see migrate)
  mode: 'recall', // recall | reverse | words | spell | write
  input: 'auto', // auto | type | pad | choice
  order: 'shuffle', // shuffle | chart
  timer: 0, // seconds per card, 0 = untimed
  timerOwn: 5, // the Seconds number of your own, kept while untimed
  timerDefault: 'off', // the timer default this record has been moved to
  goal: 100, // cards per day
  speak: true,
  haptics: true,
  strict: false,
  autoAdvance: 650, // ms after a correct answer
  spellScript: 'mix', // h | k | mix
  spellTag: 'shown', // shown | hidden
  spellPrompt: 'romaji', // romaji | meaning | both
  spellExt: 'include', // off | include | only
  spellSource: 'all', // all | misses
  spellInput: 'auto', // auto | type | pad | tiles
  wordsScript: 'both', // h | k | both
  wordsInc: { dakuten: true, yoon: true, 'yoon-d': true, sokuon: true, long: true, loan: false },
  reverseInput: 'auto', // auto | board (full chart) | rows (row, then kana) | pick (4 options)
  chartView: 'font', // font | strokes
  drawOrder: 'strict', // strict | shape: are stroke order and direction slips misses?
  drawCheck: 'normal', // loose | normal | tight: how far a drawing may stray (handwriting.js LEVELS)
  inkSmooth: 'light', // off | light | strong: input smoothing while drawing (smoothing.js)
  boxSize: 'm', // s | m | l | xl: writing box size, for people who write small or large (ink.js BOX_SIZES)
  writeStage: 'smart', // smart | trace | guided | recall
  writePrompt: 'romaji', // romaji | sound | twin (ア for あ)
  sheetReps: 5, // Worksheet: boxes per kana (sheet.js REPEATS)
  sheetGuide: 'fade', // Worksheet: fade | trace | blank, how many boxes show the model
};

const DEFAULT = () => ({
  v: 1,
  settings: { ...DEFAULT_SETTINGS },
  selection: { h: ['a', 'k', 's', 't', 'n'], k: [] },
  stats: {},
  confusions: {},
  days: {},
  runs: [],
  spellMisses: [],
  mistakes: {},
  write: {}, // writing stats per kana, kept apart from reading
  writeMistakes: {},
  tips: {},
});

// Once per record: the textbook face (Klee One) became the default on
// 2026-10-12, so records still on the old default (gothic) move to it. A
// record that has been through this keeps whatever face it picks after.
export function migrate(settings = {}, selection = {}) {
  const { length, lengthOwn, ...next } = settings;
  if (next.fontDefault !== 'textbook') {
    next.font = !next.font || next.font === 'gothic' ? 'textbook' : next.font;
    next.fontDefault = 'textbook';
  }
  // Once per record: runs became untimed by default.
  if (next.timerDefault !== 'off') {
    next.timer = 0;
    next.timerDefault = 'off';
  }
  if (next.order === 'smart') next.order = 'shuffle';
  // Records from before group toggles: turn on every group with a row picked.
  if (!Array.isArray(next.groups)) {
    const rows = [...(selection.h || []), ...(selection.k || [])];
    const groups = [...new Set(rows.map(r => ROW_META.get(r)?.group).filter(Boolean))];
    next.groups = groups.length ? groups : ['gojuon'];
  }
  return next;
}

let memory = null;

export function load() {
  if (memory) return memory;
  let data = DEFAULT();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      data = { ...data, ...parsed, settings: { ...DEFAULT_SETTINGS, ...migrate(parsed.settings, parsed.selection) } };
    }
  } catch (e) {
    // storage unavailable; run from memory
  }
  memory = data;
  return memory;
}

let saveTimer = 0;
export function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 120);
}

export function flush() {
  try {
    localStorage.setItem(KEY, JSON.stringify(memory));
  } catch (e) {
    // quota or blocked: keep running from memory
  }
}

export function dayKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function logDay(correct, ms) {
  const k = dayKey();
  const d = memory.days[k] || { n: 0, right: 0, ms: 0 };
  d.n += 1;
  if (correct) {
    d.right += 1;
    d.ms += ms;
  }
  memory.days[k] = d;
}

export function streak(days = memory.days, today = new Date()) {
  let count = 0;
  const d = new Date(today);
  // Today not practised yet does not break the streak.
  if (!days[dayKey(d)]) d.setDate(d.getDate() - 1);
  while (days[dayKey(d)]) {
    count += 1;
    d.setDate(d.getDate() - 1);
  }
  return count;
}

export function exportJson() {
  return JSON.stringify(memory, null, 1);
}

export function importJson(text) {
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object' || !parsed.stats || !parsed.settings) {
    throw new Error('That file is not a Kuro backup.');
  }
  memory = { ...DEFAULT(), ...parsed, settings: { ...DEFAULT_SETTINGS, ...migrate(parsed.settings, parsed.selection) } };
  flush();
  return memory;
}

export function resetProgress() {
  const keep = memory.settings;
  memory = { ...DEFAULT(), settings: keep };
  flush();
  return memory;
}
