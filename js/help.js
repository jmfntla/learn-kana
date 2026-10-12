import { strokeSvg, guideSvg } from './stroke-svg.js';

// Help topics. Each step pairs a small animated demo with one short line:
// the demo carries the explanation, the line only names what to do.
const k = s => `<kbd class="dk">${s}</kbd>`;
const p = s => `<span class="dp">${s}</span>`; // pad key
const on = s => `<span class="dp on">${s}</span>`;
const out = s => `<span class="dout jp">${s}</span>`;
// ゛ and ゜, drawn as the picker draws them.
const markSvg = s => `<svg class="dmk" role="img" aria-label="${s}"><use href="#${s === '゛' ? 'i-dakuten' : 'i-handakuten'}"/></svg>`;
const mark = s => `<span class="dp on dmark">${markSvg(s)}</span>`;
const mk = markSvg;
const ro = s => `<span class="dro">${s}</span>`;
// A row key: indigo, with the row's first kana and its consonant.
const rk = (kana, c) => `<span class="drk"><b class="jp">${kana}</b>${c}</span>`;
const kt = (s, cls = '') => `<span class="dtile jp${cls}">${s}</span>`;
const tag = s => `<span class="dtag jp">${s}</span>`;
// Prompt-to-answer connector: a drawn line and chevron, never an arrow character.
const ar = '<i class="to" role="img" aria-label="to"></i>';
export const TO = ar;
const bad = s => `<span class="dbad">${s}</span>`;
// A kana drawing itself, stroke by stroke.
const draw = (s, opts = {}) => `<span class="dsv">${strokeSvg(s, { kind: 'anim', ...opts })}</span>`;
const still = (s, opts = {}) => `<span class="dsv">${strokeSvg(s, { guide: true, ...opts })}</span>`;
const emptyBox = `<span class="dsv"><svg class="sv" viewBox="0 0 109 109" aria-hidden="true">${guideSvg(1)}</svg></span>`;
const row = (...parts) => `<div class="demo">${parts.map((x, i) => `<span class="ds" style="--d:${i}">${x}</span>`).join('')}</div>`;

export const TOPICS = {
  setup: {
    title: 'Set up a drill',
    steps: [
      [row(`<span class="dchip">Read</span>`, `<span class="dchip">Find</span>`, `<span class="dchip">Words</span>`, `<span class="dchip">Spell</span>`), 'Choose a drill first; Drills goes back'],
      [row(`<span class="drow">k- &nbsp;<span class="jp">か き く け こ</span></span>`, `<span class="dbox"></span>`), 'Tap rows to add them'],
      [row(`<span class="dchip">Base</span>`, `<span class="dchip">Dakuten</span>`, `<span class="dchip">Yoon</span>`), 'Groups switch the list'],
      [row(`<span class="dbar"><i style="width:70%"></i></span>`), 'Bars fill as you learn'],
      [row(k('Enter')), 'Start'],
    ],
  },
  recall: {
    title: 'Read',
    steps: [
      [row(out('き'), ar, ro('ki')), 'Give the romaji'],
      [row(ro('shi'), '<span class="dor">or</span>', ro('si')), 'Hepburn and common spellings both count'],
      [row(out('き'), `<span class="dseal"></span>`, ro('ki')), 'Misses come back soon'],
    ],
  },
  reverse: {
    title: 'Find',
    steps: [
      [row(ro('nu'), ar, out('ぬ')), 'Find the kana for the romaji'],
      [row(`<span class="dchip">Full chart</span>`, '<span class="dor">or</span>', `<span class="dchip">Pick 4</span>`), 'Chart, rows, Pick 4, or draw'],
    ],
  },
  words: {
    title: 'Words',
    steps: [
      [row(out('ねこ'), ar, ro('neko')), 'Read the whole word'],
      [row(out('コーヒー'), ar, ro('koohii'), '<span class="dor">or</span>', ro('ko-hi-')), 'ー: repeat the vowel, or -'],
      [row(out('がっこう'), ar, ro('gakkou')), 'っ doubles the next consonant'],
    ],
  },
  spell: {
    title: 'Spell',
    steps: [
      [row(tag('ひらがな'), ro('sensei'), ar, out('せんせい')), 'Native words: hiragana'],
      [row(tag('カタカナ'), ro('paatii'), ar, out('パーティー')), 'Loanwords: katakana'],
      [row(out('せんせい'), '<span class="dvs">vs</span>', out('パーティー')), 'Long vowel: written out vs ー'],
      [row(out('ティ'), out('ファ'), out('ウォ'), out('ヴァ')), 'Extended sounds use a small kana'],
      [row(tag('?'), ro('kicchin'), ar, out('キッチン')), 'Hidden tag: you pick the script'],
    ],
  },
  write: {
    title: 'Write',
    steps: [
      [row(ro('ka'), ar, draw('か', { guide: true })), 'Write the kana, stroke by stroke'],
      [row(still('あ', { kind: 'ghost' }), still('あ', { kind: 'frame', upto: 1 }), emptyBox), 'Trace, then guided, then from memory'],
      [row(draw('シ'), '<span class="dvs">vs</span>', draw('ツ')), 'シ rises, ツ falls'],
      [row(`<span class="mchip">Stroke order</span>`, `<span class="mchip">Direction</span>`), 'Wrong order or direction is a miss'],
      [row(`<span class="dchip">Loose</span>`, `<span class="dchip">Normal</span>`, `<span class="dchip">Tight</span>`), 'Too strict? Loosen the shape check'],
    ],
  },
  sheet: {
    title: 'Worksheet',
    steps: [
      [row(still('か'), still('か', { kind: 'ghost' }), still('か', { kind: 'ghost' }), emptyBox, emptyBox), 'Every kana in the row, repeated'],
      [row(`<span class="dgb"><i class="m"></i><i class="m"></i><i></i><i></i></span>`, `<span class="dgb"><i class="m"></i><i class="m"></i><i class="m"></i><i class="m"></i></span>`, `<span class="dgb"><i></i><i></i><i></i><i></i></span>`), 'Guide: how many boxes show the model'],
      [row(`<span class="dpeek"><svg><use href="#i-peek"/></svg></span>`, ar, still('か', { kind: 'ghost' })), 'Stuck? Show it and trace'],
    ],
  },
  draw: {
    title: 'Writing box',
    steps: [
      [row(p('Undo'), p('Clear'), on('OK')), 'Undo takes back a stroke'],
      [row(still('ゃ', { kind: 'order' })), 'Small kana sit low and left'],
      [row(still('き', { kind: 'order' }), still('ゃ', { kind: 'order' })), 'One box per kana'],
      [row(k('Enter')), 'Submit, or wait a moment'],
      [row(`<span class="dpeek"><svg><use href="#i-peek"/></svg></span>`, '<span class="dor">or</span>', k('Space'), ar, still('か', { kind: 'ghost' })), 'Show the answer, then trace it'],
    ],
  },
  keys: {
    title: 'Typing',
    steps: [
      [row(k('s'), k('h'), k('i'), `<span class="dok">&#10003;</span>`), 'Right answers submit themselves'],
      [row(k('Enter')), 'Submit a guess'],
      [row(k('Space'), '<span class="dor">or</span>', `<span class="dpeek"><svg><use href="#i-peek"/></svg></span>`), 'Show the answer'],
      [row(k('Esc')), 'End the run'],
    ],
  },
  pad: {
    title: 'Tap pad',
    steps: [
      [row(rk('さ', 's'), ar, p('sa'), on('shi'), p('su'), p('se'), p('so')), 'Tap a row, then the kana'],
      [row(rk('た', 't'), p('ta'), on('chi'), on('tsu'), p('te'), p('to')), 'chi and tsu are t- row kana'],
      [row(rk('さ', 's'), on('shi'), mark('゛'), ar, ro('ji')), `Voiced: kana, then ${mk('゛')}`],
      [row(rk('さ', 's'), on('shi'), p('small'), p('ya'), ar, ro('sha')), 'Yoon: small ya after shi'],
      [row(on('shi'), p('Enter')), 'Plain: Enter, or tap it again'],
    ],
  },
  board: {
    title: 'Full chart',
    steps: [
      [row(ro('nu'), ar, `<span class="dtile jp">な</span>`, `<span class="dtile jp">に</span>`, `<span class="dtile jp on">ぬ</span>`, `<span class="dtile jp">ね</span>`, `<span class="dtile jp">の</span>`), 'Find the kana anywhere on the chart'],
      [row(`<span class="dchip">Base</span>`, `<span class="dchip">Dakuten</span>`, `<span class="dchip">Yoon</span>`), 'More groups, more tabs'],
      [row(`<span class="dtile jp on">ぬ</span>`, `<span class="dtile jp dwrong">め</span>`), 'Miss: answer fills, yours outlined'],
    ],
  },
  rows: {
    title: 'Row, then kana',
    steps: [
      [row(ro('ke'), ar, rk('か', 'k'), kt('か'), kt('き'), kt('く'), kt('け', ' on'), kt('こ')), 'Tap the row, then the kana'],
      [row(ro('be'), ar, rk('は', 'h'), kt('へ', ' on'), mark('゛')), `Voiced: root kana, then ${mk('゛')}`],
      [row(ro('pe'), ar, rk('は', 'h'), kt('へ', ' on'), mark('゜')), `Or ${mk('゜')} for p-`],
      [row(ro('sha'), ar, rk('さ', 's'), kt('し', ' on'), p('small'), kt('ゃ')), 'Yoon: small ゃ after し'],
      [row(kt('け', ' on'), p('Enter')), 'Plain: Enter, or tap it again'],
    ],
  },
  pick: {
    title: 'Pick',
    steps: [
      [row(out('シ'), ar, `<span class="dtile">tsu</span>`, `<span class="dtile on">shi</span>`, `<span class="dtile">so</span>`, `<span class="dtile">n</span>`), 'Wrong options are lookalikes on purpose'],
      [row(k('1'), k('2'), k('3'), k('4')), 'Number keys pick'],
    ],
  },
  'spell-keys': {
    title: 'Typing kana',
    steps: [
      [row(k('k'), k('a'), ar, out('か')), 'Romaji turns into kana as you type'],
      [row(k('-'), ar, out('ー')), 'Dash writes the long mark'],
      [row(k('t'), k('t'), k('e'), ar, out('って')), 'Double a consonant for っ'],
      [row(k('n'), k('n'), ar, out('ん')), 'nn or n\' for ん'],
      [row(k('x'), k('a'), ar, out('ぁ'), '<span class="dor">or</span>', k('l'), k('a')), 'x or l for a small kana'],
      [row(k('t'), k('i'), ar, out('ティ'), '<span class="dor">in</span>', tag('カタカナ')), 'ti, di, wo, fa: loanword sounds'],
      [row(k('Tab'), ar, tag('ひ'), '<span class="dor">/</span>', tag('カ')), 'Switch script when the tag is hidden'],
    ],
  },
  'spell-pad': {
    title: 'Kana pad',
    steps: [
      [row(rk('た', 't'), kt('ち', ' on'), ar, out('ち')), 'Row, then kana'],
      [row(rk('は', 'h'), kt('へ'), mark('゛'), ar, out('べ')), `Voiced: add ${mk('゛')} or ${mk('゜')} after`],
      [row(rk('さ', 's'), kt('し'), p('small'), kt('ゃ'), ar, out('しゃ')), 'Yoon: small ゃ after し'],
      [row(p('ー'), p('っ'), p('small')), 'Long mark, small tsu, small next kana'],
      [row(rk('た', 't'), kt('テ'), on('small'), kt('ィ'), ar, out('ティ')), 'Loanwords: small kana after'],
      [row(p('<svg><use href="#i-del"/></svg>')), 'Delete the last kana'],
      [row(p('OK')), 'Submit'],
    ],
  },
  tiles: {
    title: 'Tiles',
    steps: [
      [row(`<span class="dtile jp">ッ</span>`, `<span class="dtile jp">ツ</span>`, `<span class="dtile jp">キ</span>`, `<span class="dtile jp">チ</span>`, `<span class="dtile jp">ン</span>`), 'The word\'s kana, shuffled with decoys'],
      [row(out('キッチン')), 'Tap them in order'],
      [row(out('キ<u>ツ</u>'), ar, p('<svg><use href="#i-del"/></svg>')), 'Tap your answer to undo'],
    ],
  },
  chart: {
    title: 'Chart',
    steps: [
      [row(`<span class="dtile jp">ぬ</span>`, ar, `<span class="dsnd">&#9834;</span>`), 'Tap to hear and see details'],
      [row(`<span class="jp f-gothic dfont">さ</span>`, `<span class="jp f-mincho dfont">さ</span>`, `<span class="jp f-textbook dfont">さ</span>`, `<span class="jp f-round dfont">さ</span>`), 'Compare typefaces: handwriting differs from print'],
      [row(draw('あ', { numbers: true, guide: true })), 'Strokes: order, and where each starts'],
      [row(p('Write'), ar, still('あ', { kind: 'ghost' })), 'Write: trace, guided, from memory'],
    ],
  },
  stats: {
    title: 'Stats',
    steps: [
      [row(`<span class="dlv l1"></span><span class="dlv l3"></span><span class="dlv l5"></span>`), 'Darker squares are better known'],
      [row(out('シツ'), `<span class="dn">&times;4</span>`, p('Drill')), 'Mix-ups, each with a drill'],
      [row(`<span class="dmix"><i style="width:45%"></i><i style="width:30%"></i><i style="width:25%"></i></span>`), 'Spelling mistakes by type'],
    ],
  },
  levels: {
    title: 'Smart order',
    steps: [
      [row(`<span class="dlv l0"></span>`, ar, `<span class="dlv l1"></span>`, ar, `<span class="dlv l3"></span>`, ar, `<span class="dlv l5"></span>`), 'Fast right answers raise a kana\'s level'],
      [row(`<span class="dlv l5"></span>`, ar, bad('miss'), ar, `<span class="dlv l3"></span>`), 'A miss drops it two levels'],
      [row(`<span class="dlv l0"></span><span class="dlv l0"></span>`, '<span class="dor">&gt;</span>', `<span class="dlv l5"></span>`), 'Smart order shows weak kana more often'],
    ],
  },
};

export const TOPIC_ORDER = ['setup', 'recall', 'reverse', 'words', 'spell', 'write', 'sheet', 'draw', 'keys', 'pad', 'board', 'rows', 'pick', 'spell-keys', 'spell-pad', 'tiles', 'levels', 'chart', 'stats'];

export function renderTopic(id, max = Infinity) {
  const t = TOPICS[id];
  if (!t) return '';
  return `<ol class="steps">${t.steps.slice(0, max).map(([demo, line], i) => `<li style="--i:${i}">${demo}<span class="sline">${line}</span></li>`).join('')}</ol>`;
}

// The six drills on the chooser. Lines stay at 6 words or fewer; the
// example carries the explanation.
const TO_EX = '<i class="to" role="img" aria-label="to"></i>';
export const MODES = [
  { id: 'recall', name: 'Read', line: 'Kana to romaji.', ex: `<i class="jp">か</i>${TO_EX}ka` },
  { id: 'reverse', name: 'Find', line: 'Romaji to kana.', ex: `ka${TO_EX}<i class="jp">か</i>` },
  { id: 'words', name: 'Words', line: 'Read whole words.', ex: `<i class="jp">ねこ</i>${TO_EX}neko` },
  { id: 'spell', name: 'Spell', line: 'Write the word in kana.', ex: `koohii${TO_EX}<i class="jp">コーヒー</i>` },
  { id: 'write', name: 'Write', line: 'Write it, stroke by stroke.', ex: `ka${TO_EX}<i class="mc-sv">${strokeSvg('か', { kind: 'anim', speed: 0.8 })}</i>` },
  { id: 'sheet', name: 'Worksheet', line: 'A row, again and again.', ex: `<i class="mc-sv">${strokeSvg('あ', { guide: true })}</i><i class="mc-sv">${strokeSvg('あ', { kind: 'ghost', guide: true })}</i><i class="mc-sv">${strokeSvg('あ', { kind: 'ghost', guide: true, cls: 'faint' })}</i>` },
];
