// Kana inventory. Every drillable character is one item; hiragana and
// katakana are separate items so their stats are tracked independently.
//
// Row shape: [rowId, group, hiragana[], katakana[], romaji[]]
// A null entry in either script means the sound has no form in that script.
// Romaji is modified Hepburn; alternate spellings live in ALIASES.

export const GROUPS = [
  { id: 'gojuon', label: 'Base' },
  { id: 'dakuten', label: 'Dakuten' },
  { id: 'yoon', label: 'Yoon' },
  { id: 'yoon-d', label: 'Yoon dakuten' },
  { id: 'small', label: 'Small' },
  { id: 'extended', label: 'Extended' },
  { id: 'archaic', label: 'Archaic' },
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

  ['xv', 'small', ['ぁ', 'ぃ', 'ぅ', 'ぇ', 'ぉ'], ['ァ', 'ィ', 'ゥ', 'ェ', 'ォ'], ['xa', 'xi', 'xu', 'xe', 'xo']],
  ['xy', 'small', ['ゃ', 'ゅ', 'ょ'], ['ャ', 'ュ', 'ョ'], ['xya', 'xyu', 'xyo']],
  ['xt', 'small', ['っ', 'ゎ'], ['ッ', 'ヮ'], ['xtsu', 'xwa']],
  ['xk', 'small', [null, null], ['ヵ', 'ヶ'], ['xka', 'xke']],

  ['f', 'extended', [null, null, null, null], ['ファ', 'フィ', 'フェ', 'フォ'], ['fa', 'fi', 'fe', 'fo']],
  ['v', 'extended', [null, null, 'ゔ', null, null], ['ヴァ', 'ヴィ', 'ヴ', 'ヴェ', 'ヴォ'], ['va', 'vi', 'vu', 've', 'vo']],
  ['te', 'extended', [null, null, null, null], ['ティ', 'トゥ', 'ディ', 'ドゥ'], ['ti', 'tu', 'di', 'du']],
  ['we', 'extended', [null, null, null], ['ウィ', 'ウェ', 'ウォ'], ['wi', 'we', 'wo']],
  ['se', 'extended', [null, null, null, null], ['シェ', 'ジェ', 'チェ', 'イェ'], ['she', 'je', 'che', 'ye']],
  ['ts', 'extended', [null, null, null, null], ['ツァ', 'ツィ', 'ツェ', 'ツォ'], ['tsa', 'tsi', 'tse', 'tso']],
  ['yu', 'extended', [null, null, null], ['テュ', 'デュ', 'フュ'], ['tyu', 'dyu', 'fyu']],
  ['kw', 'extended', [null, null], ['クァ', 'グァ'], ['kwa', 'gwa']],

  ['wi', 'archaic', ['ゐ', 'ゑ'], ['ヰ', 'ヱ'], ['wi', 'we']],
];

// Alternate spellings accepted as correct. Keyed by the Hepburn reading.
// Nihon-shiki / kunrei forms plus the IME spellings people actually type.
export const ALIASES = {
  shi: ['si'], chi: ['ti'], tsu: ['tu'], fu: ['hu'], ji: ['zi', 'di'], zu: ['du'],
  wo: ['o'], n: ['nn', "n'"],
  sha: ['sya'], shu: ['syu'], sho: ['syo'],
  cha: ['tya', 'cya'], chu: ['tyu', 'cyu'], cho: ['tyo', 'cyo'],
  ja: ['jya', 'zya', 'dya'], ju: ['jyu', 'zyu', 'dyu'], jo: ['jyo', 'zyo', 'dyo'],
  xa: ['la'], xi: ['li'], xu: ['lu'], xe: ['le'], xo: ['lo'],
  xya: ['lya'], xyu: ['lyu'], xyo: ['lyo'], xtsu: ['ltsu', 'xtu', 'ltu'], xwa: ['lwa'],
  xka: ['lka'], xke: ['lke'],
  vu: ['bu'], wi: ['uxi'], we: ['uxe'], she: ['sye'], che: ['tye'], je: ['jye', 'zye'],
};

// Aliases that only make sense for the base row they were written for.
// ウォ is "wo" but must not take "o"; that shortcut belongs to を alone.
const ROW_ONLY_ALIASES = { wo: 'w', wi: 'wi', we: 'wi' };

// Visually confusable pairs. Used to pick distractors and to label mix-ups.
export const LOOKALIKES = [
  'シツ', 'ソン', 'ソリ', 'ンリ', 'ノメ', 'クタ', 'ケク', 'コユ', 'フワ', 'ワウ', 'ヲヨ', 'チテ', 'マム', 'アマ', 'セヤ', 'ナメ', 'ラフ', 'ルレ', 'ロコ', 'スヌ', 'ヌメ', 'エユ', 'ハル', 'ホネ', 'ミシ',
  'ぬめ', 'わね', 'ねれ', 'われ', 'るろ', 'はほ', 'はけ', 'きさ', 'さち', 'あお', 'あめ', 'いり', 'こい', 'たな', 'うら', 'つし', 'しも', 'まも', 'くへ', 'のめ', 'ゆぬ', 'すお', 'ちら', 'ふう', 'えそ',
  'へヘ', 'りリ', 'かカ', 'もモ', 'せセ',
];

function slug(script, kana) {
  return `${script}:${kana}`;
}

function build() {
  const items = [];
  for (const [row, group, hira, kata, romaji] of ROWS) {
    romaji.forEach((r, col) => {
      for (const [script, list] of [['h', hira], ['k', kata]]) {
        const kana = list[col];
        if (!kana) continue;
        const scoped = ROW_ONLY_ALIASES[r];
        const aliases = scoped && scoped !== row ? [] : ALIASES[r] || [];
        const accept = new Set([r, ...aliases]);
        items.push({ id: slug(script, kana), script, kana, romaji: r, accept: [...accept], row, group, col });
      }
    });
  }
  return items;
}

export const ITEMS = build();
export const BY_ID = new Map(ITEMS.map(i => [i.id, i]));
export const BY_KANA = new Map(ITEMS.map(i => [i.kana, i]));

export const ROW_ORDER = ROWS.map(r => r[0]);
export const ROW_META = new Map(ROWS.map(([id, group, , , romaji]) => [id, { id, group, label: rowLabel(id, romaji) }]));

function rowLabel(id, romaji) {
  if (id === 'a') return 'vowels';
  if (id === 'nn') return 'n';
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
