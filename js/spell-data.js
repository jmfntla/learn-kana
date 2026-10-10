// Spell mode word bank. Native Japanese words are written in hiragana,
// loanwords in katakana; the script of the answer IS the word's origin.
// Entry: [kana, gloss, alternates?]
import { tokenize } from './romaji.js';

const NATIVE = [
  ['きょう', 'today'], ['がっこう', 'school'], ['せんせい', 'teacher'], ['おねえさん', 'older sister'],
  ['おにいさん', 'older brother'], ['ちょっと', 'a little'], ['ありがとう', 'thank you'], ['おはよう', 'good morning'],
  ['すみません', 'excuse me'], ['いただきます', "let's eat"], ['ごちそうさま', 'thanks for the meal'], ['さくら', 'cherry blossom'],
  ['ねこ', 'cat'], ['いぬ', 'dog'], ['とり', 'bird'], ['さかな', 'fish'],
  ['くるま', 'car'], ['でんしゃ', 'train'], ['じてんしゃ', 'bicycle'], ['ひこうき', 'airplane'],
  ['えき', 'station'], ['みせ', 'shop'], ['いえ', 'house'], ['へや', 'room'],
  ['まど', 'window'], ['つくえ', 'desk'], ['いす', 'chair'], ['ほん', 'book'],
  ['えんぴつ', 'pencil'], ['かばん', 'bag'], ['くつ', 'shoes'], ['ぼうし', 'hat'],
  ['とけい', 'clock'], ['めがね', 'glasses'], ['かさ', 'umbrella'], ['みず', 'water'],
  ['おちゃ', 'green tea'], ['ごはん', 'rice, meal'], ['たまご', 'egg'], ['にく', 'meat'],
  ['やさい', 'vegetables'], ['くだもの', 'fruit'], ['りんご', 'apple'], ['みかん', 'mandarin orange'],
  ['ぎゅうにゅう', 'cow milk'], ['あさ', 'morning'], ['よる', 'night'], ['きのう', 'yesterday'],
  ['あした', 'tomorrow'], ['いま', 'now'], ['らいしゅう', 'next week'], ['きょねん', 'last year'],
  ['ともだち', 'friend'], ['かぞく', 'family'], ['おとうさん', 'father'], ['おかあさん', 'mother'],
  ['こども', 'child'], ['ひと', 'person'], ['おとこ', 'man'], ['おんな', 'woman'],
  ['なまえ', 'name'], ['しごと', 'job'], ['べんきょう', 'study'], ['しゅくだい', 'homework'],
  ['じゅぎょう', 'lesson'], ['しけん', 'exam'], ['びょういん', 'hospital'], ['りょこう', 'trip'],
  ['しゃしん', 'photograph'], ['きって', 'postage stamp'], ['きっぷ', 'train ticket'], ['ざっし', 'magazine'],
  ['にっき', 'diary'], ['いっしょ', 'together'], ['みっつ', 'three things'], ['はっぱ', 'leaf'],
  ['しっぽ', 'tail'], ['まっすぐ', 'straight ahead'], ['やま', 'mountain'], ['かわ', 'river'],
  ['うみ', 'sea'], ['そら', 'sky'], ['あめ', 'rain'], ['ゆき', 'snow'],
  ['かぜ', 'wind'], ['はな', 'flower'], ['つき', 'moon'], ['ほし', 'star'],
  ['おおきい', 'big'], ['ちいさい', 'small'], ['たかい', 'tall, pricey'], ['やすい', 'cheap'],
  ['あたらしい', 'new'], ['ふるい', 'old (things)'], ['おいしい', 'delicious'], ['むずかしい', 'difficult'],
  ['たのしい', 'fun'], ['うれしい', 'glad'], ['かわいい', 'cute'], ['きれい', 'pretty, clean'],
  ['げんき', 'well, energetic'], ['ゆっくり', 'slowly'], ['ちゃわん', 'rice bowl'], ['きんぎょ', 'goldfish'],
  ['ひゃく', 'hundred'], ['せんぱい', 'senior'], ['じょうず', 'skilful'], ['びょうき', 'illness'],
  ['しょうがつ', 'New Year'], ['ちゅうい', 'caution'], ['おじいさん', 'grandfather'], ['おばあさん', 'grandmother'],
];

const LOAN = [
  // extended sounds
  ['パーティー', 'party'], ['ファン', 'fan (supporter)'], ['フィルム', 'film'], ['カフェ', 'cafe'],
  ['フォーク', 'fork'], ['ソファ', 'sofa', ['ソファー']], ['ファイル', 'file'], ['フェリー', 'ferry'],
  ['ディナー', 'dinner'], ['ディズニー', 'Disney'], ['ティッシュ', 'tissue'], ['タトゥー', 'tattoo'],
  ['ハロウィン', 'Halloween', ['ハロウィーン']], ['ウィキ', 'wiki'], ['ウェブ', 'web'], ['ウェイター', 'waiter'],
  ['ウォッカ', 'vodka'], ['ウォーター', 'water (in names)'], ['シェフ', 'chef'], ['シェア', 'share'],
  ['ジェット', 'jet'], ['ジェル', 'gel'], ['チェック', 'check'], ['チェス', 'chess'],
  ['チェロ', 'cello'], ['ヴァイオリン', 'violin', ['バイオリン']], ['ヴィーナス', 'Venus', ['ビーナス']], ['ピッツァ', 'pizza (Italian style)', ['ピザ']],
  ['デュエット', 'duet'], ['フュージョン', 'fusion'], ['ファッション', 'fashion'], ['フォト', 'photo'],
  ['パーフェクト', 'perfect'], ['ボディー', 'body', ['ボディ']], ['メロディー', 'melody', ['メロディ']], ['キャンディー', 'candy', ['キャンディ']],
  ['スパゲッティ', 'spaghetti', ['スパゲティ']], ['エンジェル', 'angel'], ['ジェスチャー', 'gesture'], ['フェスティバル', 'festival'],
  ['ファミリー', 'family'], ['フィギュア', 'figure'], ['ソフトウェア', 'software'], ['ウィンター', 'winter'],
  ['チェア', 'chair'], ['シェイク', 'shake'], ['ティーシャツ', 'T-shirt', ['Tシャツ']], ['ミルクティー', 'milk tea'],
  // regular katakana
  ['コーヒー', 'coffee'], ['ラーメン', 'ramen'], ['テレビ', 'TV'], ['カメラ', 'camera'],
  ['ホテル', 'hotel'], ['タクシー', 'taxi'], ['バス', 'bus'], ['ノート', 'notebook'],
  ['ペン', 'pen'], ['ケーキ', 'cake'], ['ゲーム', 'game'], ['メール', 'email'],
  ['ニュース', 'news'], ['シャツ', 'shirt'], ['ジュース', 'juice'], ['チーズ', 'cheese'],
  ['トマト', 'tomato'], ['バナナ', 'banana'], ['レモン', 'lemon'], ['スマホ', 'smartphone'],
  ['パソコン', 'PC'], ['コンビニ', 'convenience store'], ['エレベーター', 'elevator'], ['ロボット', 'robot'],
  ['ベッド', 'bed'], ['チケット', 'ticket'], ['サッカー', 'soccer'], ['キッチン', 'kitchen'],
  ['メニュー', 'menu'], ['ギター', 'guitar'], ['シャワー', 'shower'], ['ショップ', 'shop'],
  ['パン', 'bread'], ['ピアノ', 'piano'], ['ドア', 'door'], ['テーブル', 'table'],
  ['スプーン', 'spoon'], ['ナイフ', 'knife'], ['コップ', 'cup'], ['ビール', 'beer'],
  ['ワイン', 'wine'], ['ハンバーガー', 'hamburger'], ['サラダ', 'salad'], ['スープ', 'soup'],
  ['チョコレート', 'chocolate'], ['クッキー', 'cookie'], ['レストラン', 'restaurant'], ['デパート', 'department store'],
  ['スーパー', 'supermarket'], ['プール', 'swimming pool'], ['スポーツ', 'sports'], ['テニス', 'tennis'],
  ['ゴルフ', 'golf'], ['スキー', 'skiing'], ['インターネット', 'internet'], ['コンピューター', 'computer'],
  ['キーボード', 'keyboard'], ['マウス', 'mouse (computer)'], ['アプリ', 'app'], ['メッセージ', 'message'],
  ['パスワード', 'password'], ['カレンダー', 'calendar'], ['カード', 'card'], ['ペット', 'pet'],
  ['セーター', 'sweater'], ['コート', 'coat'], ['スカート', 'skirt'], ['ネクタイ', 'necktie'],
  ['バッグ', 'bag (fashion)'], ['ポケット', 'pocket'], ['アメリカ', 'America'], ['フランス', 'France'],
  ['ドイツ', 'Germany'], ['イギリス', 'United Kingdom'], ['カナダ', 'Canada'], ['オーストラリア', 'Australia'],
  ['ジャケット', 'jacket'], ['エアコン', 'air conditioner'], ['ストレス', 'stress'], ['ビデオ', 'video'],
  ['ラジオ', 'radio'], ['ドラマ', 'TV drama'], ['アニメ', 'anime'], ['ニューヨーク', 'New York'],
];

const SMALL_V = 'ァィゥェォ';

function isExtended(kana) {
  if (kana.includes('ヴ')) return true;
  return tokenize(kana).some(t => t.item && ((t.item.group === 'loan' || t.item.group === 'loan2') || [...t.item.kana].some(c => SMALL_V.includes(c))));
}

// Prompt romaji, spelled the way the script writes it: hiragana long vowels
// stay literal (せんせい -> sensei), the katakana long mark doubles the vowel
// (コーヒー -> koohii), sokuon doubles the next consonant, and ん before a
// vowel or y gets an apostrophe so "kin'en" is not misread.
export function spellRomaji(kana) {
  const toks = tokenize(kana);
  let out = '';
  for (let i = 0; i < toks.length; i += 1) {
    const t = toks[i];
    if (t.gem) {
      const next = toks[i + 1] && toks[i + 1].item;
      if (next) out += next.romaji.startsWith('ch') ? 't' : next.romaji[0];
      continue;
    }
    if (t.long) {
      const m = out.match(/[aeiou](?!.*[aeiou])/);
      out += m ? m[0] : '-';
      continue;
    }
    if (!t.item) continue;
    let r = t.item.romaji;
    if (r === 'n') {
      const next = toks[i + 1] && toks[i + 1].item;
      if (next && /^[aeiouy]/.test(next.romaji)) r = "n'";
    }
    out += r;
  }
  return out;
}

function entry([kana, gloss, alts = []], script) {
  return {
    id: `sp:${kana}`,
    kana,
    gloss,
    alts,
    script,
    romaji: spellRomaji(kana),
    ext: script === 'k' && isExtended(kana),
    spell: true,
  };
}

export const SPELL = [...NATIVE.map(w => entry(w, 'h')), ...LOAN.map(w => entry(w, 'k'))];
export const SPELL_BY_ID = new Map(SPELL.map(w => [w.id, w]));

// opts: { script: 'h'|'k'|'mix', ext: 'off'|'include'|'only', source: 'all'|'misses', misses: [ids] }
export function spellDeck({ script = 'mix', ext = 'include', source = 'all', misses = [] } = {}) {
  let deck = source === 'misses' ? misses.map(id => SPELL_BY_ID.get(id)).filter(Boolean) : SPELL;
  if (script !== 'mix') deck = deck.filter(w => w.script === script);
  if (ext === 'off') deck = deck.filter(w => !w.ext);
  // "Only" applies to loanwords: every katakana card carries an extended sound.
  if (ext === 'only') deck = deck.filter(w => w.script === 'h' || w.ext);
  return deck;
}

export function spellAccepts(word, answer) {
  return answer === word.kana || word.alts.includes(answer);
}
