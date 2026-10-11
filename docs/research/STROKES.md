# Writing kana: stroke order, counts and what to grade

Research behind the stroke guide, the Write drill and the handwriting checker.

## Is there an official stroke order?

Not for kana. The Ministry of Education's 筆順指導の手びき (1958) fixed stroke order for the 881 education kanji only, and says itself that orders it does not list are not wrong. No ministry document sets kana stroke order; school textbooks do, and they agree with each other on order (they differ on some shapes: publishers draw the loop in な differently).

The 2016 guideline 常用漢字表の字体・字形に関する指針 (Agency for Cultural Affairs) says handwriting and print follow different habits, and that details such as how a stroke ends (とめ, はね, はらい) do not make a character wrong when its skeleton is right. It is written for kanji; Kuro applies the same rule to kana.

So Kuro teaches the textbook order and grades it, and does not grade stroke endings.

## Data

[KanjiVG](https://kanjivg.tagaini.net) has every kana from U+3041 to U+30FE, small kana, voiced kana, ヴ, ー, ゛ and ゜. Each stroke is one SVG centreline path, in stroke order, in a 109 x 109 box. `scripts/strokes.mjs` turns release `r20260714` into `js/strokes-data.js`.

Licence: CC BY-SA 3.0 (Ulrich Apel). The data file keeps that licence and its credit; the app credits KanjiVG in Settings.

AnimCJK also has kana, but as outlines, with less clear licensing.

## Stroke counts

From KanjiVG, matching the textbook counts (also typed into `tests/strokes.test.js` as a cross-check).

| | Hiragana | Katakana |
| --- | --- | --- |
| a | あ3 い2 う2 え2 お3 | ア2 イ2 ウ3 エ3 オ3 |
| k | か3 き4 く1 け3 こ2 | カ2 キ3 ク2 ケ3 コ2 |
| s | さ3 し1 す2 せ3 そ1 | サ3 シ3 ス2 セ2 ソ2 |
| t | た4 ち2 つ1 て1 と2 | タ3 チ3 ツ3 テ3 ト2 |
| n | な4 に3 ぬ2 ね2 の1 | ナ2 ニ2 ヌ2 ネ4 ノ1 |
| h | は3 ひ1 ふ4 へ1 ほ4 | ハ2 ヒ2 フ1 ヘ1 ホ4 |
| m | ま3 み2 む3 め2 も3 | マ2 ミ3 ム2 メ2 モ3 |
| y | や3 ゆ2 よ2 | ヤ2 ユ2 ヨ3 |
| r | ら2 り2 る1 れ2 ろ1 | ラ2 リ2 ル2 レ1 ロ3 |
| w | わ2 を3 ん1 ゐ1 ゑ1 | ワ2 ヲ3 ン2 ヰ4 ヱ3 |

Marks: ゛ is two short ticks, left first, after the kana, top right. ゜ is one small circle. ー is one stroke.

## Where order and direction decide the character

* シ and ツ: シ's last stroke rises from the bottom left; ツ's falls from the top right. The dots sit stacked on the left in シ, side by side on top in ツ.
* ソ and ン: ソ's second stroke falls from the top right; ン's rises from the bottom left.

These are why the checker grades direction, not just the finished shape.

Orders learners often get wrong: も (hooked vertical first, then the two horizontals), や (hooked horizontal, dot, long diagonal), ふ (top, middle curve, left dot, right dot), か (hooked stroke before the diagonal), ヒ and セ (horizontal first), チ (short top stroke first), メ (long diagonal first), ヲ (two horizontals, then the long stroke from the top right), ネ (four strokes).

## Variants that count as correct

A study of native writers (Ikeya, Shoin University) found eight hiragana whose handwritten stroke count differs from the textbook typeface. The joined forms of き, こ, さ and り exist in fonts but almost no native writer uses them; learners who study from fonts do. そ split about half and half between one and two strokes.

Kuro accepts:

| Kana | Textbook | Also accepted |
| --- | --- | --- |
| き | 4 | 3, last two joined |
| さ | 3 | 2, last two joined |
| こ | 2 | 1, joined |
| り | 2 | 1, joined |
| そ | 1 | 2, short top stroke apart |

Voiced forms (ぎ, ざ, ぞ) inherit these.

## Not graded

* How a stroke ends (とめ, はね, はらい): see the 2016 guideline above.
* The direction of ゜: no rule exists, and writers report both. KanjiVG draws it clockwise from the bottom.
* Direction of dots and ゛ ticks: too short to judge from a finger on glass.

## Recognition approach

Two separate questions:

1. **What was written.** The drawing is compared with every candidate kana stroke by stroke, ignoring order and direction (like the $P point-cloud recognisers, Vatavu, Anthony and Wobbrock 2012). This catches ぬ written for め and feeds the mix-up tracker.
2. **How it was written.** Strokes are matched to the target's strokes; the order they were drawn in and whether each ran backwards are checked against the textbook.

Hanzi Writer's quiz (MIT) checks each stroke as it is drawn with distance, start and end points, direction and a Fréchet shape fit, and flags a stroke that fits better reversed. The Trace and Guided stages work the same way.

## Sources

* KanjiVG: https://kanjivg.tagaini.net, repository https://github.com/KanjiVG/kanjivg
* 筆順指導の手びき (1958) summary: https://www.weblio.jp/content/%E7%AD%86%E9%A0%86
* Nichibun, stroke order: https://www.nichibun-g.co.jp/library/abc-series/shosha_abc_hitsujyun.pdf
* 常用漢字表の字体・字形に関する指針 (2016) summary: https://allabout.co.jp/gm/gc/488357/
* Agency for Cultural Affairs talk on standards: https://moji.or.jp/wp-content/uploads/2026/02/
* Ikeya, handwritten hiragana forms: https://shoin.repo.nii.ac.jp/record/2000072/files/4_talks27_Ikeya.pdf
* Handakuten direction: https://ja.wiktionary.org/wiki/%E5%8D%8A%E6%BF%81%E7%82%B9, https://forum.skritter.com/t/drawing-handakuten/2949
* $P recogniser: https://depts.washington.edu/acelab/proj/dollar/pdollar.html
* Hanzi Writer stroke matching: https://github.com/chanind/hanzi-writer/blob/master/src/strokeMatches.ts
* AnimCJK: https://github.com/parsimonhi/animCJK

## Ink smoothing

Finger and pen input jitters, and a jittery line both looks rough and grades a little worse. Tablet drivers deal with this with filters such as those in [OpenTabletDriver's TabletDriverFilters](https://github.com/OpenTabletDriver/TabletDriverFilters): Hawku's smoothing (a time-based moving average), Hawku's noise reduction (a geometric median of recent points that lets go when the pen moves fast) and Devocub's antichatter (smoothing that weakens as the pen speeds up). That repository is GPL-3.0, so none of its code is used here; Kuro implements the published technique behind the antichatter idea instead, the 1€ filter (Casiez, Roussel and Vogel, "1€ Filter: A Simple Speed-based Low-pass Filter for Noisy Input in Interactive Systems", CHI 2012).

`js/smoothing.js`: the cutoff frequency rises with the pen's (smoothed) speed, so a slow pen is smoothed hard and a fast one hardly at all. Strokes start and end exactly where the pen touched down and lifted, and while drawing the line runs on to the pen tip, so the smoothing never shows as lag. The ink is drawn as curves through its points (drawing only).

Tuned on simulated input (`tests/pen-sim.js`: a model stroke travelled slow-fast-slow, sampled like pointer events, plus sensor jitter and hand tremor):

| Setting | minCutoff | beta | Jaggedness removed | Corners moved (pen / finger) |
| --- | --- | --- | --- | --- |
| Light (default) | 5 Hz | 0.03 | about 60% | under 2 / about 3 units of 109 |
| Strong | 3 Hz | 0.01 | about two thirds | 3-4 units |

On shaky finger input, smoothed strokes grade slightly better (98.7% to 99.7% of synthetic kana read correctly).
