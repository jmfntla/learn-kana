// Help topics. Each step pairs a small animated demo with one short line:
// the demo carries the explanation, the line only names what to do.
const k = s => `<kbd class="dk">${s}</kbd>`;
const p = s => `<span class="dp">${s}</span>`; // pad key
const on = s => `<span class="dp on">${s}</span>`;
const out = s => `<span class="dout jp">${s}</span>`;
const ro = s => `<span class="dro">${s}</span>`;
const tag = s => `<span class="dtag jp">${s}</span>`;
const ar = '<span class="dar">&rarr;</span>';
const bad = s => `<span class="dbad">${s}</span>`;
const row = (...parts) => `<div class="demo">${parts.map((x, i) => `<span class="ds" style="--d:${i}">${x}</span>`).join('')}</div>`;

export const TOPICS = {
  setup: {
    title: 'Set up a drill',
    steps: [
      [row(`<span class="dchip">Read</span>`, `<span class="dchip">Find</span>`, `<span class="dchip">Words</span>`, `<span class="dchip">Spell</span>`), 'Choose a drill first; Drills goes back'],
      [row(`<span class="drow">k- &nbsp;<span class="jp">か き く け こ</span></span>`, `<span class="dbox"></span>`), 'Tap rows to add them'],
      [row(`<span class="dchip">Base</span>`, `<span class="dchip">Dakuten</span>`, `<span class="dchip">Yoon</span>`), 'Groups switch the list'],
      [row(`<span class="dbar"><i style="width:70%"></i></span>`), 'Bars under each kana fill as you learn it'],
      [row(k('Enter')), 'Start'],
    ],
  },
  recall: {
    title: 'Read (あ → a)',
    steps: [
      [row(out('き'), ar, ro('ki')), 'Give the reading'],
      [row(ro('shi'), '<span class="dor">or</span>', ro('si')), 'Hepburn and common spellings both count'],
      [row(out('き'), `<span class="dseal"></span>`, ro('ki')), 'A miss shows the answer and comes back a few cards later'],
    ],
  },
  reverse: {
    title: 'Find (a → あ)',
    steps: [
      [row(ro('nu'), ar, out('ぬ')), 'Find the kana for the reading'],
      [row(`<span class="dchip">Full chart</span>`, '<span class="dor">or</span>', `<span class="dchip">Pick 4</span>`), 'Full chart on desktop, row then kana on phones; Pick 4 is easier'],
    ],
  },
  words: {
    title: 'Words',
    steps: [
      [row(out('ねこ'), ar, ro('neko')), 'Read the whole word'],
      [row(out('コーヒー'), ar, ro('koohii'), '<span class="dor">or</span>', ro('ko-hi-')), 'ー is the vowel again, or a dash'],
      [row(out('がっこう'), ar, ro('gakkou')), 'っ doubles the next consonant'],
    ],
  },
  spell: {
    title: 'Spell',
    steps: [
      [row(tag('ひらがな'), ro('sensei'), ar, out('せんせい')), 'Native words: hiragana'],
      [row(tag('カタカナ'), ro('paatii'), ar, out('パーティー')), 'Loanwords: katakana'],
      [row(out('せんせい'), '<span class="dvs">vs</span>', out('パーティー')), 'Hiragana writes the long vowel out. Katakana uses ー'],
      [row(out('ティ'), out('ファ'), out('ウォ'), out('ヴァ')), 'Extended sounds use a small kana'],
      [row(tag('?'), ro('kicchin'), ar, out('キッチン')), 'Hidden tag: decide the script from the word'],
    ],
  },
  keys: {
    title: 'Typing',
    steps: [
      [row(k('s'), k('h'), k('i'), `<span class="dok">&#10003;</span>`), 'Right answers submit themselves'],
      [row(k('Enter')), 'Submit a guess'],
      [row(k('Space')), 'Show the answer'],
      [row(k('Esc')), 'End the run'],
    ],
  },
  pad: {
    title: 'Tap pad',
    steps: [
      [row(on('k'), ar, p('ka'), p('ki'), p('ku'), p('ke'), p('ko')), 'Tap a consonant, the row relabels'],
      [row(p('ki'), ar, ro('ki')), 'Tap the syllable to answer'],
      [row(p('a'), p('i'), p('u'), p('e'), p('o'), p('n')), 'Vowels and ん are one tap'],
      [row(on('sh'), p('i'), ar, ro('shi')), 'Keys use real spellings: sh, ch, ts, f'],
    ],
  },
  board: {
    title: 'Full chart',
    steps: [
      [row(ro('nu'), ar, `<span class="dtile jp">な</span>`, `<span class="dtile jp">に</span>`, `<span class="dtile jp on">ぬ</span>`, `<span class="dtile jp">ね</span>`, `<span class="dtile jp">の</span>`), 'Find the kana anywhere on the chart'],
      [row(`<span class="dchip">Base</span>`, `<span class="dchip">Dakuten</span>`, `<span class="dchip">Yoon</span>`), 'Tabs switch groups when more than the base is in play'],
      [row(`<span class="dtile jp on">ぬ</span>`, `<span class="dtile jp dwrong">め</span>`), 'A miss lights up the right kana and your pick'],
    ],
  },
  rows: {
    title: 'Row → kana',
    steps: [
      [row(ro('ke'), ar, on('か<small> k</small>'), p('さ'), p('た')), 'Tap the row'],
      [row(`<span class="dtile jp">か</span>`, `<span class="dtile jp">き</span>`, `<span class="dtile jp">く</span>`, `<span class="dtile jp on">け</span>`, `<span class="dtile jp">こ</span>`), 'Then the kana in it'],
      [row(p('&#8592; k- row')), 'Wrong row? Go back'],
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
      [row(k('n'), k('n'), ar, out('ん')), 'nn or n\' for ん before a vowel'],
      [row(k('x'), k('a'), ar, out('ぁ'), '<span class="dor">or</span>', k('l'), k('a')), 'x or l for a small kana'],
      [row(k('t'), k('i'), ar, out('ティ'), '<span class="dor">in</span>', tag('カタカナ')), 'ti, di, wo, fa become loanword sounds in katakana'],
      [row(k('Tab'), ar, tag('ひ'), '<span class="dor">/</span>', tag('カ')), 'Switch script when the tag is hidden'],
    ],
  },
  'spell-pad': {
    title: 'Kana pad',
    steps: [
      [row(on('t'), p('i'), ar, out('ティ')), 'Tap consonant, then vowel'],
      [row(p('ー'), p('っ'), p('small')), 'Long mark, small tsu, small next kana'],
      [row(on('small'), p('a'), ar, out('ァ')), 'small + vowel writes ァ'],
      [row(p('&#8592;')), 'Delete the last kana'],
      [row(p('OK')), 'Submit'],
    ],
  },
  tiles: {
    title: 'Tiles',
    steps: [
      [row(`<span class="dtile jp">ッ</span>`, `<span class="dtile jp">ツ</span>`, `<span class="dtile jp">キ</span>`, `<span class="dtile jp">チ</span>`, `<span class="dtile jp">ン</span>`), 'The word\'s kana, shuffled with decoys'],
      [row(out('キッチン')), 'Tap them in order'],
      [row(out('キ<u>ツ</u>'), ar, p('&#8592;')), 'Tap the answer to take the last one back'],
    ],
  },
  chart: {
    title: 'Chart',
    steps: [
      [row(`<span class="dtile jp">ぬ</span>`, ar, `<span class="dsnd">&#9834;</span>`), 'Tap a kana to hear it and see its details'],
      [row(`<span class="jp f-gothic dfont">さ</span>`, `<span class="jp f-mincho dfont">さ</span>`, `<span class="jp f-textbook dfont">さ</span>`, `<span class="jp f-round dfont">さ</span>`), 'Compare typefaces: handwriting differs from print'],
    ],
  },
  stats: {
    title: 'Stats',
    steps: [
      [row(`<span class="dlv l1"></span><span class="dlv l3"></span><span class="dlv l5"></span>`), 'Darker squares are better known'],
      [row(out('シツ'), `<span class="dn">&times;4</span>`, p('Drill')), 'Kana you mix up, with a drill for each pair'],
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

export const TOPIC_ORDER = ['setup', 'recall', 'reverse', 'words', 'spell', 'keys', 'pad', 'board', 'rows', 'pick', 'spell-keys', 'spell-pad', 'tiles', 'levels', 'chart', 'stats'];

export function renderTopic(id, max = Infinity) {
  const t = TOPICS[id];
  if (!t) return '';
  return `<ol class="steps">${t.steps.slice(0, max).map(([demo, line], i) => `<li style="--i:${i}">${demo}<span class="sline">${line}</span></li>`).join('')}</ol>`;
}
