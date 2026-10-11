// Kana inventory. Every drillable character is one item; hiragana and
// katakana are separate items so their stats are tracked independently.
//
// Row shape: [rowId, group, hiragana[], katakana[], romaji[]]
// A null entry in either script means the sound has no form in that script.
// Romaji is modified Hepburn; alternate spellings live in ALIASES.
//
// Sources (see docs/research/KANA-USAGE.md):
// - 現代仮名遣い (Cabinet notice, 1986): modern hiragana spelling rules.
// - 外来語の表記 (Cabinet notice No. 2, 1991): katakana for loanwords.
//   Table 1 lists the combinations in general use; Table 2 those used only
//   to write closer to the original sound. They are separate groups here.
// Small kana (ぁ ゃ っ ...) have no reading of their own; they only modify
// the kana before them, so they are not drill items. ヵ/ヶ are not kana at
// all (ヶ abbreviates 箇 and reads ka/ga), so they are left out.

export const GROUPS = [
  { id: 'gojuon', label: 'Base' },
  { id: 'dakuten', label: 'Dakuten' },
  { id: 'yoon', label: 'Yoon' },
  { id: 'yoon-d', label: 'Yoon dakuten' },
  { id: 'loan', label: 'Loanword' },
  { id: 'loan2', label: 'Loanword, rare' },
  { id: 'archaic', label: 'Obsolete' },
];

const ROWS = [
  ['a', 'gojuon', ['あ', 'い', 'う', 'え', 'お'], ['ア', 'イ', 'ウ', 'エ', 'オ'], ['a', 'i', 'u', 'e', 'o']],
  ['k', 'gojuon', ['か', 'き', 'く', 'け', 'こ'], ['カ', 'キ', 'ク', 'ケ', 'コ'], ['ka', 'ki', 'ku', 'ke', 'ko']],
  ['s', 'gojuon', ['さ', 'し', 'す', 'せ', 'そ'], ['サ', 'シ', 'ス', 'セ', 'ソ'], ['sa', 'shi', 'su', 'se', 'so']],
  ['t', 'gojuon', ['た', 'ち', 'つ', 'て', 'と'], ['タ', 'チ', 'ツ', 'テ', 'ト'], ['ta', 'chi', 'tsu', 'te', 'to']],
  ['n', 'gojuon', ['な', 'に', 'ぬ', 'ね', 'の'], ['ナ', 'ニ', 'ヌ', 'ネ', 'ノ'], ['na', 'ni', 'nu', 'ne', 'no']],
  ['h', 'gojuon', ['は', 'ひ', 'ふ', 'へ', 'ほ'], ['ハ', 'ヒ', 'フ', 'ヘ', 'ホ'], ['ha', 'hi', 'fu', 'he', 'ho']],
  ['m', 'gojuon', ['ま', 'み', 'む', 'め', 'も'], ['マ', 'ミ', 'ム', 'メ', 'モ'], ['ma', 'mi', 'mu', 'me', 'mo']],
  ['y', 'gojuon', ['や', 'ゆ', 'よ'], ['ヤ', 'ユ', 'ヨ'], ['ya', 'yu', 'yo']],
  ['r', 'gojuon', ['ら', 'り', 'る', 'れ', 'ろ'], ['ラ', 'リ', 'ル', 'レ', 'ロ'], ['ra', 'ri', 'ru', 're', 'ro']],
  ['w', 'gojuon', ['わ', 'を'], ['ワ', 'ヲ'], ['wa', 'wo']],
  ['nn', 'gojuon', ['ん'], ['ン'], ['n']],

  ['g', 'dakuten', ['が', 'ぎ', 'ぐ', 'げ', 'ご'], ['ガ', 'ギ', 'グ', 'ゲ', 'ゴ'], ['ga', 'gi', 'gu', 'ge', 'go']],
  ['z', 'dakuten', ['ざ', 'じ', 'ず', 'ぜ', 'ぞ'], ['ザ', 'ジ', 'ズ', 'ゼ', 'ゾ'], ['za', 'ji', 'zu', 'ze', 'zo']],
  ['d', 'dakuten', ['だ', 'ぢ', 'づ', 'で', 'ど'], ['ダ', 'ヂ', 'ヅ', 'デ', 'ド'], ['da', 'ji', 'zu', 'de', 'do']],
  ['b', 'dakuten', ['ば', 'び', 'ぶ', 'べ', 'ぼ'], ['バ', 'ビ', 'ブ', 'ベ', 'ボ'], ['ba', 'bi', 'bu', 'be', 'bo']],
  ['p', 'dakuten', ['ぱ', 'ぴ', 'ぷ', 'ぺ', 'ぽ'], ['パ', 'ピ', 'プ', 'ペ', 'ポ'], ['pa', 'pi', 'pu', 'pe', 'po']],

  ['ky', 'yoon', ['きゃ', 'きゅ', 'きょ'], ['キャ', 'キュ', 'キョ'], ['kya', 'kyu', 'kyo']],
  ['sh', 'yoon', ['しゃ', 'しゅ', 'しょ'], ['シャ', 'シュ', 'ショ'], ['sha', 'shu', 'sho']],
  ['ch', 'yoon', ['ちゃ', 'ちゅ', 'ちょ'], ['チャ', 'チュ', 'チョ'], ['cha', 'chu', 'cho']],
  ['ny', 'yoon', ['にゃ', 'にゅ', 'にょ'], ['ニャ', 'ニュ', 'ニョ'], ['nya', 'nyu', 'nyo']],
  ['hy', 'yoon', ['ひゃ', 'ひゅ', 'ひょ'], ['ヒャ', 'ヒュ', 'ヒョ'], ['hya', 'hyu', 'hyo']],
  ['my', 'yoon', ['みゃ', 'みゅ', 'みょ'], ['ミャ', 'ミュ', 'ミョ'], ['mya', 'myu', 'myo']],
  ['ry', 'yoon', ['りゃ', 'りゅ', 'りょ'], ['リャ', 'リュ', 'リョ'], ['rya', 'ryu', 'ryo']],

  ['gy', 'yoon-d', ['ぎゃ', 'ぎゅ', 'ぎょ'], ['ギャ', 'ギュ', 'ギョ'], ['gya', 'gyu', 'gyo']],
  ['j', 'yoon-d', ['じゃ', 'じゅ', 'じょ'], ['ジャ', 'ジュ', 'ジョ'], ['ja', 'ju', 'jo']],
  ['dy', 'yoon-d', ['ぢゃ', 'ぢゅ', 'ぢょ'], ['ヂャ', 'ヂュ', 'ヂョ'], ['ja', 'ju', 'jo']],
  ['by', 'yoon-d', ['びゃ', 'びゅ', 'びょ'], ['ビャ', 'ビュ', 'ビョ'], ['bya', 'byu', 'byo']],
  ['py', 'yoon-d', ['ぴゃ', 'ぴゅ', 'ぴょ'], ['ピャ', 'ピュ', 'ピョ'], ['pya', 'pyu', 'pyo']],

  // 外来語の表記, Table 1: general use (13).
  ['lf', 'loan', [null, null, null, null], ['ファ', 'フィ', 'フェ', 'フォ'], ['fa', 'fi', 'fe', 'fo']],
  ['lsh', 'loan', [null, null, null], ['シェ', 'ジェ', 'チェ'], ['she', 'je', 'che']],
  ['lts', 'loan', [null, null, null], ['ツァ', 'ツェ', 'ツォ'], ['tsa', 'tse', 'tso']],
  ['ltd', 'loan', [null, null, null], ['ティ', 'ディ', 'デュ'], ['ti', 'di', 'dyu']],

  // 外来語の表記, Table 2: close-to-original spellings (20).
  ['lw', 'loan2', [null, null, null], ['ウィ', 'ウェ', 'ウォ'], ['wi', 'we', 'wo']],
  ['lye', 'loan2', [null], ['イェ'], ['ye']],
  ['lkw', 'loan2', [null, null, null, null], ['クァ', 'クィ', 'クェ', 'クォ'], ['kwa', 'kwi', 'kwe', 'kwo']],
  ['lgw', 'loan2', [null], ['グァ'], ['gwa']],
  ['ltu', 'loan2', [null, null, null], ['ツィ', 'トゥ', 'ドゥ'], ['tsi', 'tu', 'du']],
  ['lv', 'loan2', [null, null, null, null, null], ['ヴァ', 'ヴィ', 'ヴ', 'ヴェ', 'ヴォ'], ['va', 'vi', 'vu', 've', 'vo']],
  ['lvy', 'loan2', [null, null, null], ['テュ', 'フュ', 'ヴュ'], ['tyu', 'fyu', 'vyu']],

  // Dropped by the 1946 reform; read i / e today (ヱビス, ウヰスキー).
  ['old', 'archaic', ['ゐ', 'ゑ'], ['ヰ', 'ヱ'], ['wi', 'we']],
];

// Alternate spellings accepted as correct. Keyed by the Hepburn reading.
// Nihon-shiki / kunrei forms plus the IME spellings people actually type.
export const ALIASES = {
  shi: ['si'], chi: ['ti'], tsu: ['tu'], fu: ['hu'], ji: ['zi'],
  wo: ['o'], n: ['nn', "n'"],
  sha: ['sya'], shu: ['syu'], sho: ['syo'],
  cha: ['tya', 'cya'], chu: ['tyu', 'cyu'], cho: ['tyo', 'cyo'],
  ja: ['jya', 'zya'], ju: ['jyu', 'zyu'], jo: ['jyo', 'zyo'],
  xa: ['la'], xi: ['li'], xu: ['lu'], xe: ['le'], xo: ['lo'],
  xya: ['lya'], xyu: ['lyu'], xyo: ['lyo'], xtsu: ['ltsu', 'xtu', 'ltu'], xwa: ['lwa'],
  xka: ['lka'], xke: ['lke'],
  vu: ['bu'], wi: ['uxi'], we: ['uxe'], she: ['sye'], che: ['tye'], je: ['jye', 'zye'],
};

// Small kana: not drillable, but the keyboard converter and the word
// tokenizer need them.
const SMALL_ROWS = [
  ['xv', 'small', ['ぁ', 'ぃ', 'ぅ', 'ぇ', 'ぉ'], ['ァ', 'ィ', 'ゥ', 'ェ', 'ォ'], ['xa', 'xi', 'xu', 'xe', 'xo']],
  ['xy', 'small', ['ゃ', 'ゅ', 'ょ'], ['ャ', 'ュ', 'ョ'], ['xya', 'xyu', 'xyo']],
  ['xt', 'small', ['っ', 'ゎ'], ['ッ', 'ヮ'], ['xtsu', 'xwa']],
];

// Aliases that only make sense for the row they were written for.
// ウォ is "wo" but must not take "o"; that shortcut belongs to を alone.
const ROW_ONLY_ALIASES = { wo: 'w', wi: 'lw', we: 'lw' };

// Extra readings for one row only: the obsolete kana read i / e today, and
// the nihon-shiki spellings di / du belong to ぢ / づ, never to じ / ず.
const ROW_EXTRA = {
  old: { wi: ['i'], we: ['e'] },
  d: { ji: ['di'], zu: ['du'] },
  dy: { ja: ['dya'], ju: ['dyu'], jo: ['dyo'] },
};

// Visually confusable pairs. Used to pick distractors and to label mix-ups.
export const LOOKALIKES = [
  'シツ', 'ソン', 'ソリ', 'ンリ', 'ノメ', 'クタ', 'ケク', 'コユ', 'フワ', 'ワウ', 'ヲヨ', 'チテ', 'マム', 'アマ', 'セヤ', 'ナメ', 'ラフ', 'ルレ', 'ロコ', 'スヌ', 'ヌメ', 'エユ', 'ハル', 'ホネ', 'ミシ',
  'ぬめ', 'わね', 'ねれ', 'われ', 'るろ', 'はほ', 'はけ', 'きさ', 'さち', 'あお', 'あめ', 'いり', 'こい', 'たな', 'うら', 'つし', 'しも', 'まも', 'くへ', 'のめ', 'ゆぬ', 'すお', 'ちら', 'ふう', 'えそ',
  'へヘ', 'りリ', 'かカ', 'もモ', 'せセ',
];

function slug(script, kana) {
  return `${script}:${kana}`;
}

function build(rows) {
  const items = [];
  for (const [row, group, hira, kata, romaji] of rows) {
    romaji.forEach((r, col) => {
      for (const [script, list] of [['h', hira], ['k', kata]]) {
        const kana = list[col];
        if (!kana) continue;
        const scoped = ROW_ONLY_ALIASES[r];
        const aliases = scoped && scoped !== row ? [] : ALIASES[r] || [];
        const accept = new Set([r, ...aliases, ...((ROW_EXTRA[row] || {})[r] || [])]);
        items.push({ id: slug(script, kana), script, kana, romaji: r, accept: [...accept], row, group, col });
      }
    });
  }
  return items;
}

export const ITEMS = build(ROWS); // drillable
export const ALL_ITEMS = [...ITEMS, ...build(SMALL_ROWS)];
export const BY_ID = new Map(ALL_ITEMS.map(i => [i.id, i]));
export const BY_KANA = new Map(ALL_ITEMS.map(i => [i.kana, i]));

// ぢ づ ぢゃ ぢゅ ぢょ read the same as じ ず じゃ じゅ じょ. Modern spelling
// (現代仮名遣い) writes ji / zu as じ / ず, keeping ぢ / づ for rendaku and
// repeated sounds (はなぢ, つづく). `usual` names the kana a romaji prompt
// means; items that have one are only drilled with the kana in sight.
const USUAL_ROW = { d: 'z', dy: 'j' };
for (const i of ITEMS) {
  const twin = USUAL_ROW[i.row] && rowCells(USUAL_ROW[i.row], i.script)[i.col];
  if (twin && twin.romaji === i.romaji) i.usual = twin.kana;
}

const LABELS = { a: 'vowels', nn: 'n', lsh: 'sh/j/ch', ltd: 't/d', ltu: 'ts/t/d', lvy: 'ty/fy/vy', old: 'w-' };

export const ROW_ORDER = ROWS.map(r => r[0]);
export const ROW_META = new Map(ROWS.map(([id, group, , , romaji]) => [id, { id, group, label: rowLabel(id, romaji) }]));

function rowLabel(id, romaji) {
  if (LABELS[id]) return LABELS[id];
  return romaji[0].replace(/(a|i|u|e|o)$/, '') + '-';
}

// Kana for `script` in the given row, in column order (nulls kept so the
// chart can show gaps where a sound has no form in that script).
export function rowCells(rowId, script) {
  const row = ROWS.find(r => r[0] === rowId);
  if (!row) return [];
  const list = script === 'h' ? row[2] : row[3];
  return list.map((kana, col) => (kana ? BY_ID.get(slug(script, kana)) : null));
}

// Voiced rows are written as their root row plus a mark: が is か with ゛,
// ぱ is は with ゜, ぎゃ is きゃ with ゛. Columns line up with the root row.
export const DAKUTEN = '゛';
export const HANDAKUTEN = '゜';
export const MARKED_ROWS = {
  g: ['k', DAKUTEN], z: ['s', DAKUTEN], d: ['t', DAKUTEN], b: ['h', DAKUTEN], p: ['h', HANDAKUTEN],
  gy: ['ky', DAKUTEN], j: ['sh', DAKUTEN], dy: ['ch', DAKUTEN], by: ['hy', DAKUTEN], py: ['hy', HANDAKUTEN],
};

// The root kana and mark an item is written with (mark is null for plain kana).
export function markRoot(item) {
  const m = MARKED_ROWS[item.row];
  if (!m) return { root: item, mark: null };
  return { root: rowCells(m[0], item.script)[item.col], mark: m[1] };
}

// The kana written as `item` plus `mark`, or null when that combination is not a kana.
export function withMark(item, mark) {
  const row = Object.keys(MARKED_ROWS).find(r => MARKED_ROWS[r][0] === item.row && MARKED_ROWS[r][1] === mark);
  return row ? rowCells(row, item.script)[item.col] || null : null;
}

// ---- Pads ------------------------------------------------------------------
// Every tap input writes a kana the way it is written by hand: a full-size
// kana from its chart row, then ゛ or ゜, then any small kana. し is the s-
// row; じゃ is し, ゛, small ゃ; ファ is フ, small ァ; ヴァ is ウ, ゛, small ァ.

export const PAD_ROWS = ['a', 'k', 's', 't', 'n', 'h', 'm', 'y', 'r', 'w'];
export const SMALL_KANA = { h: [...'ぁぃぅぇぉゃゅょっ'], k: [...'ァィゥェォャュョッ'] };
const COMBINING = { '\u3099': DAKUTEN, '\u309a': HANDAKUTEN };

// ん closes the w- row, and the obsolete ゐ ゑ sit in it where the old chart
// had them (わ ゐ ゑ を).
function padRowOf(item) {
  return item.row === 'nn' || item.row === 'old' ? 'w' : item.row;
}

// The full-size kana a pad row offers, in chart order with no gaps.
export function padCells(rowId, script, { old = false } = {}) {
  if (rowId !== 'w') return rowCells(rowId, script).filter(Boolean);
  const [wa, wo] = rowCells('w', script);
  return [wa, ...(old ? rowCells('old', script) : []), wo, ...rowCells('nn', script)];
}

// How `kana` is built on a pad: { root, mark, small, row }. っ alone has no
// root; it is only ever a small kana.
export function decompose(kana) {
  const [first, ...rest] = [...kana];
  const nfd = first.normalize('NFD');
  const root = BY_KANA.get(nfd[0]);
  if (!root || root.group === 'small') return { root: null, mark: null, small: [...kana], row: null };
  return { root, mark: COMBINING[nfd[1]] || null, small: rest, row: padRowOf(root) };
}

export function rowsForScript(script) {
  return ROWS.filter(r => (script === 'h' ? r[2] : r[3]).some(Boolean)).map(r => r[0]);
}

// Words for reading practice: [kana, romaji, gloss]. Romaji uses the
// spelling learners type: long vowels written out (ou, ei), "-" for the
// katakana long mark doubled as the vowel.
export const WORDS = [
  ['さくら', 'sakura', 'cherry blossom'], ['ねこ', 'neko', 'cat'], ['いぬ', 'inu', 'dog'], ['すし', 'sushi', 'sushi'],
  ['みず', 'mizu', 'water'], ['やま', 'yama', 'mountain'], ['かわ', 'kawa', 'river'], ['うみ', 'umi', 'sea'],
  ['そら', 'sora', 'sky'], ['あめ', 'ame', 'rain'], ['ゆき', 'yuki', 'snow'], ['はな', 'hana', 'flower'],
  ['ほし', 'hoshi', 'star'], ['つき', 'tsuki', 'moon'], ['ひと', 'hito', 'person'], ['て', 'te', 'hand'],
  ['あし', 'ashi', 'foot'], ['くち', 'kuchi', 'mouth'], ['みみ', 'mimi', 'ear'], ['め', 'me', 'eye'],
  ['あさ', 'asa', 'morning'], ['よる', 'yoru', 'night'], ['なつ', 'natsu', 'summer'], ['ふゆ', 'fuyu', 'winter'],
  ['はる', 'haru', 'spring'], ['あき', 'aki', 'autumn'], ['いえ', 'ie', 'house'], ['まち', 'machi', 'town'],
  ['えき', 'eki', 'station'], ['みち', 'michi', 'road'], ['くるま', 'kuruma', 'car'], ['ふね', 'fune', 'boat'],
  ['さかな', 'sakana', 'fish'], ['とり', 'tori', 'bird'], ['うし', 'ushi', 'cow'], ['うま', 'uma', 'horse'],
  ['たまご', 'tamago', 'egg'], ['ごはん', 'gohan', 'rice, meal'], ['おちゃ', 'ocha', 'tea'], ['にく', 'niku', 'meat'],
  ['やさい', 'yasai', 'vegetables'], ['りんご', 'ringo', 'apple'], ['みかん', 'mikan', 'mandarin'], ['からだ', 'karada', 'body'],
  ['あたま', 'atama', 'head'], ['かぜ', 'kaze', 'wind'], ['ひかり', 'hikari', 'light'], ['こころ', 'kokoro', 'heart'],
  ['ことば', 'kotoba', 'word'], ['なまえ', 'namae', 'name'], ['ともだち', 'tomodachi', 'friend'], ['せんせい', 'sensei', 'teacher'],
  ['がっこう', 'gakkou', 'school'], ['きって', 'kitte', 'stamp'], ['きっぷ', 'kippu', 'ticket'], ['ざっし', 'zasshi', 'magazine'],
  ['しゃしん', 'shashin', 'photo'], ['でんしゃ', 'densha', 'train'], ['きょう', 'kyou', 'today'], ['りょこう', 'ryokou', 'trip'],
  ['びょういん', 'byouin', 'hospital'], ['じゅぎょう', 'jugyou', 'class'], ['ひゃく', 'hyaku', 'hundred'], ['ちゃわん', 'chawan', 'rice bowl'],
  ['にんじゃ', 'ninja', 'ninja'], ['きんぎょ', 'kingyo', 'goldfish'], ['べんきょう', 'benkyou', 'study'], ['ぎゅうにゅう', 'gyuunyuu', 'milk'],
  ['おかね', 'okane', 'money'], ['ひらがな', 'hiragana', 'hiragana'], ['かたかな', 'katakana', 'katakana'], ['ありがとう', 'arigatou', 'thank you'],
  ['おはよう', 'ohayou', 'good morning'], ['おやすみ', 'oyasumi', 'good night'], ['すみません', 'sumimasen', 'excuse me'], ['だいじょうぶ', 'daijoubu', "it's fine"],
  ['パン', 'pan', 'bread'], ['テレビ', 'terebi', 'TV'], ['カメラ', 'kamera', 'camera'], ['ホテル', 'hoteru', 'hotel'],
  ['タクシー', 'takushii', 'taxi'], ['バス', 'basu', 'bus'], ['ノート', 'nooto', 'notebook'], ['ペン', 'pen', 'pen'],
  ['コーヒー', 'koohii', 'coffee'], ['ケーキ', 'keeki', 'cake'], ['アイス', 'aisu', 'ice cream'], ['ピザ', 'piza', 'pizza'],
  ['ゲーム', 'geemu', 'game'], ['メール', 'meeru', 'email'], ['ニュース', 'nyuusu', 'news'], ['シャツ', 'shatsu', 'shirt'],
  ['ジュース', 'juusu', 'juice'], ['チーズ', 'chiizu', 'cheese'], ['トマト', 'tomato', 'tomato'], ['バナナ', 'banana', 'banana'],
  ['レモン', 'remon', 'lemon'], ['ラーメン', 'raamen', 'ramen'], ['スマホ', 'sumaho', 'smartphone'], ['パソコン', 'pasokon', 'PC'],
  ['コンビニ', 'konbini', 'convenience store'], ['エレベーター', 'erebeetaa', 'elevator'], ['アメリカ', 'amerika', 'America'], ['ロボット', 'robotto', 'robot'],
  ['ベッド', 'beddo', 'bed'], ['チケット', 'chiketto', 'ticket'], ['サッカー', 'sakkaa', 'soccer'], ['キッチン', 'kicchin', 'kitchen'],
  ['フォーク', 'fooku', 'fork'], ['パーティー', 'paatii', 'party'], ['ソファ', 'sofa', 'sofa'], ['カフェ', 'kafe', 'cafe'],
  ['ヴァイオリン', 'vaiorin', 'violin'], ['チェック', 'chekku', 'check'], ['ウェブ', 'webu', 'web'], ['ディナー', 'dinaa', 'dinner'],
  ['メニュー', 'menyuu', 'menu'], ['ギター', 'gitaa', 'guitar'], ['シャワー', 'shawaa', 'shower'], ['ショップ', 'shoppu', 'shop'],
];
