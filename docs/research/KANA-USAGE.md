# How kana are actually used

What the app teaches is based on the two Cabinet notices that define modern
Japanese spelling, plus reference sources for the odd characters.

| Source | Covers |
| --- | --- |
| 現代仮名遣い, Cabinet notice 1986 ([本文 第1](https://www.bunka.go.jp/kokugo_nihongo/sisaku/joho/joho/kijun/naikaku/gendaikana/honbun_dai1.html), [本文 第2](https://www.bunka.go.jp/kokugo_nihongo/sisaku/joho/joho/kijun/naikaku/gendaikana/honbun_dai2.html)) | How native words are spelled in kana |
| 外来語の表記, Cabinet notice No. 2, 1991 ([index](https://www.bunka.go.jp/kokugo_nihongo/sisaku/joho/joho/kijun/naikaku/gairai/index.html), [Table 1 notes](https://www.bunka.go.jp/kokugo_nihongo/sisaku/joho/joho/kijun/naikaku/gairai/honbun04.html), [Table 2 notes](https://www.bunka.go.jp/kokugo_nihongo/sisaku/joho/joho/kijun/naikaku/gairai/honbun05.html), [long vowels etc.](https://www.bunka.go.jp/kokugo_nihongo/sisaku/joho/joho/kijun/naikaku/gairai/honbun06.html)) | How loanwords are written in katakana |
| [Small ke (Wikipedia)](https://en.wikipedia.org/wiki/Small_ke), [jisho: ヶ](https://jisho.org/word/ヶ) | ヶ / ヵ |
| [Small kana (Japanese with Anime)](https://www.japanesewithanime.com/2017/12/small-kana.html), [Wiktionary: ぁ](https://www.wiktionary.com/wiki/%E3%81%81) | Small vowel kana |

## Hiragana (native words)

| Rule | Example | In the app |
| --- | --- | --- |
| Yoon: ゃゅょ written small after an i-row kana | しゃかい, きょう | Yoon / Yoon dakuten rows; Words "Yoon" |
| Sokuon: small っ doubles the next consonant | がっこう, はしって | Words "Small tsu"; Spell |
| Long vowels are written with a vowel kana, not ー | おかあさん, おじいさん, くうき, ねえさん | Spell marks ー in hiragana as a long-vowel mistake |
| O-row long vowel takes う | おとうさん, きょう, おはよう | Spell words |
| ...except words that historically had ほ/を: お | おおきい, とおい, こおり, おおかみ | Spell words |
| E-row long vowel is usually い | せんせい, とけい, えいが (ねえさん, ええ take え) | Spell words; prompt romaji `sensei` |
| Particles keep old spellings: は (wa), へ (e), を (o) | こんにちは, 本を読む | を accepts `o` and `wo` |
| ぢ / づ only in rendaku and repeated sounds | はなぢ, みかづき, ちぢむ, つづく | Dakuten rows; drilled only with the kana as the prompt. "ji" / "zu" mean じ / ず; ぢ for "ji" counts, with a し ゛ = じ chip |
| ゐ / ゑ dropped in the 1946 reform | (names only: ヱビス) | "Obsolete" group, off by default, reads i / e |

**Small hiragana vowels** (ぁぃぅぇぉ) exist but are not standard spelling. They
appear in casual and expressive writing (ねぇ, はぁ, manga screams) to stretch
or color a sound. They have no reading on their own.

**Hiragana ゔ** exists in Unicode but is very rare. Not drilled.

## Katakana (loanwords)

Long vowels use ー (コーヒー, パーティー). Sokuon is small ッ. Some words keep a
vowel kana by convention (バレエ, ボウリング).

The loanword notice lists the extra combinations in two tables:

| Table | Use | Combinations |
| --- | --- | --- |
| 1 | General use | シェ ジェ チェ ツァ ツェ ツォ ティ ディ ファ フィ フェ フォ デュ (13) |
| 2 | Only to write closer to the original sound | イェ ウィ ウェ ウォ クァ クィ クェ クォ グァ ツィ トゥ ドゥ ヴァ ヴィ ヴ ヴェ ヴォ テュ フュ ヴュ (20) |

Table 2 spellings have everyday alternatives (ヴァイオリン / バイオリン,
ウイスキー / ウィスキー). Spell accepts both where a word has both.

In the app: Table 1 is the "Loanword" group, Table 2 is "Loanword, rare".
Both are katakana only.

## Characters that are not kana

**ヶ / ヵ** look like small ケ / カ but are an abbreviation of the kanji 箇,
read *ka* or *ga* depending on the word, never "ke": 一ヶ月 (ikkagetsu), 霞ヶ関
(Kasumigaseki). Not drilled.

## What changed in the app

| Before | Now |
| --- | --- |
| Standalone small kana as drill items (ぁ = xa) | Removed. Small kana only appear inside combinations and words |
| ヵ ヶ drilled as xka / xke | Removed |
| One "Extended" group, missing クィ クェ クォ ヴュ | Two groups that match Tables 1 and 2 exactly (33 combinations) |
| Hiragana ゔ in the extended group | Removed |
| ゐ ゑ ヰ ヱ read only as wi / we | Also accept i / e |
| Words drill filtered by chart rows | Base kana always in; Dakuten, Yoon, Yoon dakuten, っ, ー and Loanword toggled on their own |
