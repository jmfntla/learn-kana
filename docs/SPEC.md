# Kuro spec sheet

Kana reading trainer. Static site, no backend, no account. Works offline once loaded.

## 1. Scope

| In | Out (for now) |
| --- | --- |
| Hiragana + katakana, every variation (see 2) | Kanji |
| Recall (kana to romaji), reverse (romaji to kana), word reading, writing | Kanji stroke order |
| Keyboard, tap pad, multiple choice, handwriting | Handwriting outside kana (romaji, kanji) |
| Local progress, export/import | Accounts, sync, leaderboards |
| PWA install + offline | Native apps |

## 2. Character inventory

> Revised to follow 現代仮名遣い and 外来語の表記; see [research/KANA-USAGE.md](research/KANA-USAGE.md). Small kana and ヵ/ヶ are no longer drill items; loanword combinations are split into Table 1 (Loanword) and Table 2 (Loanword, rare). The table below predates that change.


270 drillable items (120 hiragana, 150 katakana). Each script is tracked separately.

| Group | Hiragana | Katakana | Contents |
| --- | --- | --- | --- |
| Base (gojuon) | 46 | 46 | a-row to n |
| Dakuten | 25 | 25 | g z d b + p (handakuten) |
| Yoon | 21 | 21 | kya sha cha nya hya mya rya |
| Yoon dakuten | 15 | 15 | gya ja (ji-ya) bya pya, plus di-ya forms |
| Small | 10 | 12 | small vowels, small ya yu yo, sokuon, small wa, ka/ke (katakana) |
| Extended | 1 | 29 | fa fi fe fo, va-vo, ti tu di du, wi we wo, she je che ye, tsa-tso, tyu dyu fyu, kwa gwa |
| Archaic | 2 | 2 | wi we (ゐ ゑ / ヰ ヱ) |

Plus 120 words (hiragana natives and katakana loanwords) for reading practice.

### Romaji rules

* Canonical: modified Hepburn (`shi chi tsu fu ji`).
* Accepted alternates: kunrei / nihon-shiki and IME spellings (`si ti tu hu zi`, `sya`, `jya`, `nn`, `xtsu`/`ltsu`, `la`...).
* `o` counts for を only; it does not leak into ウォ.
* Strict mode (setting) accepts Hepburn only.
* Words accept every legal combination: long mark as `-` or the doubled vowel, sokuon as a doubled consonant (`kitchin` and `kicchin`) or `xtsu`.

## 3. Modes

| Mode | Prompt | Answer inputs |
| --- | --- | --- |
| Recall | kana | Keys, Pad, Pick |
| Reverse | romaji | Full chart (desktop default), Row, then kana (touch default), Pick 4, Draw |
| Words | kana word (base kana always; Dakuten, Yoon, Yoon dakuten, っ, ー, Loanword toggled; script h / k / both) | Keys, Pad |
| Spell | romaji and/or meaning, plus a script tag | Keys (live kana), Kana pad, Tiles, Draw |
| Write | romaji, sound, or the other script's kana (Twin) | Writing box (see 4d) |

Run options: seconds per card (off, 2, 3, 5, 8), cards per run (20, 30, 50, 100, endless), order (Smart, Shuffle, Chart).

## 4. Inputs

### Keys (desktop default)
Type romaji. Auto-submits the moment the text is a correct answer, so no Enter needed; Enter submits a wrong one. Typing anywhere refocuses the field.

### Pad (touch default)
Two taps per syllable, no phone keyboard.

```
[ k ][ s ][ sh ][ t ][ ch ]     onset row: real Hepburn spellings,
[ ts][ n ][ h  ][ f ][ m  ]     built only from the kana in play
[ a ][ i ][ u ][ e ][ o ]       nucleus row relabels after an onset:
[ya ][yu ][yo ][ n ]            k gives ka ki ku ke ko
```

* Bare vowels and ん need one tap.
* Nuclei that cannot follow the chosen onset are disabled.
* Words mode adds a long-mark key and delete; syllables append until the word is complete, and the first impossible syllable counts as a miss.
* A physical keyboard still works with the pad showing.

### Full chart (romaji to kana)
Every kana of the card's script, laid out like the chart (one column per consonant row). The base 46 are always there; Dakuten, Yoon, Small, Extended and Archaic appear as tabs when those rows are in play, so the learner has to find the group too. A miss lights up the right kana and the wrong pick, switching tabs if needed. `ぢ`/`じ` both count for "ji".

### Row, then kana (romaji to kana on phones)
Two taps. First a grid of rows, each key showing the row's first kana and its consonant (か k-, さ s-, た t-...), with a divider between groups. Then that row's kana alone, as large keys, plus a back key.

Voiced rows have no keys of their own; they are written the way they are in Japanese, as the root kana plus a mark. べ is the h- row, then へ, then ゛; ぺ ends with ゜ instead; ぎゃ is the ky- row, きゃ, ゛. When voiced rows are in play, the root rows (k s t h, ky sh ch hy) show a mark bar under the kana: ゛ (and ゜ on h- and hy-) plus Enter. Tapping a kana in those rows selects it; a mark sends the voiced kana, Enter or a second tap sends it plain. Rows that take no mark, and every row when only Base is drilled, send on the first kana tap as before.

A miss opens the correct root row with the root kana and the right mark filled in, and outlines the wrong kana or wrong mark that was given.

### Draw (Find, Spell, Write)
The writing box from Write (see 4d), always in Recall: write the answer, one box per kana, graded on OK or by itself once every box reads right. Stroke order is graded as set (Strict or Shape only, shown under Answer with). Spell gives as many boxes as the word has kana; a same-length alternate spelling also counts. Slips also land in each kana's writing record and the Writing mistakes bar; writing levels change only in Write.

### Pick
Four options (optional easier setting for romaji to kana). Distractors in order: known lookalikes (シ/ツ, ぬ/め), same vowel column, same row, anything. Never two options with the same reading. Keys 1-4.

## 4b. Spell mode

Write the word in kana. The tag says which script; native words take hiragana, loanwords katakana.

| Setting | Options | Default |
| --- | --- | --- |
| Words | ひらがな only, カタカナ only, Mixed | Mixed |
| Script tag | Shown, Hidden (Mixed only: decide from the word's origin) | Shown |
| Prompt | Romaji, Meaning, Both | Romaji |
| Extended sounds | Off, Mix in, Only (every loanword has one) | Mix in |
| Deck | All words, My misses | All |
| Answer with | Keys, Kana pad, Tiles | Keys on desktop, Kana pad on touch |

Word bank: 244 words (112 native, 132 loanwords, 48 with extended sounds: ファ ティ ディ ウィ ウェ ウォ シェ ジェ チェ ヴァ ツァ デュ フュ...). Alternate spellings (バイオリン, ピザ, ボディ) also count.

Prompt romaji follows each script: hiragana long vowels written out (`sensei` = せんせい), katakana long mark as a doubled vowel (`koohii` = コーヒー), `n'` before a vowel.

**Keys** convert romaji live, like a Japanese keyboard: `-` = ー, doubled consonant = っ, `nn`/`n'` = ん, `x`/`l` prefix = small kana. In katakana `ti di tu du wo wi we` give the loanword sounds (ティ, ウォ...). Tab switches script when the tag is hidden. Correct answers submit themselves.

**Kana pad**: one key per chart row (k s t n h m y r w) plus `small`; vowel keys write that row's kana and show it with its reading. Special spellings stay in their row: し is s + i, ち and つ are t + i and t + u, ふ is h + u; ya/yu/yo after a row write its yoon (しゃ is s + ya). There are no voiced or extended keys. A voiced kana is its root kana plus a mark, as on a Japanese phone keyboard: べ is h, e, then ゛; ぺ ends with ゜; じゃ is s, ya, ゛. Extended katakana use `small`: ティ is t, e, small, i; ファ is h, u, small, a; ヴァ is u, ゛, small, a. A mark goes on the last full-size kana written; the same mark again takes it off, the other mark swaps it (ば, ぱ), and a mark that would not make a kana is disabled. Extra keys: ー, っ, ゛, ゜, script switch (hidden tag), delete, OK.

**Tiles**: the word's kana shuffled with decoys built from real slips: small/large (ッ/ツ), voiced/unvoiced (ハ/パ), ー vs a vowel, lookalikes (シ/ツ), the other script when the tag is hidden.

**Marking**: kana against kana. A miss shows your answer with the wrong characters struck through, the key with the fixed spots underlined (tap to hear it), and the mistake type:

| Type | Example |
| --- | --- |
| Wrong script | ぱん for パン |
| Long vowel | コオヒイ for コーヒー, せんせー for せんせい |
| Small kana | テイ for ティ, きつて for きって |
| Dakuten | ハン for パン |
| Lookalike | シャシ for シャツ |
| Other | anything else |

Results show the run's mistake types with a drill for each, plus **Save misses** into the "My misses" deck. Words answered right in a My-misses run leave the deck. Stats keep an all-time mistake-type bar.

## 4c. Help

* A `?` button in the header, the run screen and the results screen opens help for whatever is on screen, with every other topic one tap away. `?` on the keyboard does the same.
* The first run of each mode and each input opens a short tutorial before the first card.
* Help pauses the timer.
* Each step is a small animated demo plus one line.

## 4d. Write mode

Write the kana by hand, one practice-paper box per kana (きゃ is two boxes). Stroke data: KanjiVG, see [research/STROKES.md](research/STROKES.md).

| Setting | Options | Default |
| --- | --- | --- |
| Stage | Smart, Trace, Guided, Recall | Smart |
| Prompt | Romaji (`ka`), Sound, Twin (カ to write か) | Romaji |
| Stroke order | Strict, Shape only | Strict |
| Shape check | Loose, Normal, Tight | Normal |

Rows, seconds, cards and order work as in Read and Find. Seconds stretch with the stroke count.

| Stage | Box shows | Checked |
| --- | --- | --- |
| Trace | the model in grey, a dot where the next stroke starts | each stroke as it lands; a wrong one flashes red and fades |
| Guided | nothing | each stroke as it lands; after two misses the stroke draws itself as a hint, and the card is a miss |
| Recall | nothing | the whole answer on OK, or by itself once the box reads right |

**Smart** picks the stage from the kana's writing level: 0 Trace, 1-2 Guided, 3 and up Recall. Trace can lift a kana to level 1 at most, Guided to 3. Writing levels are kept apart from reading levels.

**Grading** (recall; trace and guided catch the same slips stroke by stroke):

| Type | Example |
| --- | --- |
| Stroke order | あ with its second stroke first |
| Direction | シ with its last stroke falling |
| Shape | a stroke missing or extra, or not a kana |
| Lookalike | ぬ for め |
| Dakuten | か for が, ぱ for ば |
| Small kana | や in the box for ゃ |
| Wrong script | あ for ア |

* Small kana are told by size and place: written in the lower-left quarter of the box (the 十字 guides), no bigger than 60% of it.
* Accepted: joined き さ こ り, two-stroke そ; ぢ or じ for "ji"; お for を when the prompt is Sound.
* Not graded: stroke endings (とめ, はね, はらい), which way ゜ goes round, which ゛ tick comes first.
* Shape only: order and direction slips still show and are counted, but the card is right.
* Shape check sets how far a drawing may stray before it is not the kana (also in Settings; it applies to Draw in Find and Spell too). Loose is for writers who find Normal harsh: on very messy synthetic writing it accepts 96% against Normal's 88%, and still tells lookalikes apart (ぬ/め, シ/ツ, ソ/ン); only the closest pairs (わ/れ) blur. Tight asks for writing close to the model. Small kana are judged the same at every level.
* Ink smoothing (Settings: Off, Light, Strong; Light by default) steadies the line as it is drawn with a speed-adaptive filter (the 1€ filter): a slow pen is smoothed, a fast one hardly, and the ink always reaches the pen tip. Strokes start and end exactly where the pen did. Grading sees the smoothed strokes; the recorder keeps them raw, with times.

A miss shows your strokes, slips in seal red and numbered in the order drawn, a red dot where a backwards stroke should start, then the model draws itself. Results show the run's slips by type, each with a drill (Recall, the kana that slipped most). Stats has a Writing mistakes bar.

Phones: the box takes no keyboard; touch-action is off inside it, a pen locks out the palm. Keys: Enter OK, Backspace undo, Space reveal.

## 5. Scheduling

Leitner boxes 0-5 per item.

| Event | Box |
| --- | --- |
| Correct within 2.5 s (or 60% of the timer) | +1 |
| Correct but slow | holds (min 1) |
| Miss or timeout | -2 |

Smart order samples by weight `(6 - box)^2 + idle hours / 4 + slow bonus`, unseen items weigh most, the last 3 cards are excluded. Any miss comes back 3-5 cards later once.

## 6. Quality-of-life features

| Feature | Where |
| --- | --- |
| Mastery bars under every kana in the row picker and chart | Drill, Chart |
| Weakest-20 quick drill | Drill |
| Mix-up tracker: records which kana you answered instead, offers a pair drill | Drill, Stats |
| Lookalike drill from any kana's detail sheet | Chart |
| Stroke order: the kana draws itself, numbered, plus a frame per stroke; tap to replay | Chart (detail) |
| Strokes view: every kana from its strokes, first stroke darkest, a dot where each starts | Chart |
| Write practice in the detail sheet: Trace, Guided, Recall, a clean pass moves up | Chart (detail) |
| Four typefaces (gothic, mincho, handwritten, rounded) to learn shape variation | Chart, Settings |
| Read-aloud (ja-JP speech) on every answer, tap to replay | Run, Results, Chart |
| Daily goal ring + streak in the header | Everywhere |
| 22-week activity calendar, mastery heatmaps, slowest kana | Stats |
| Per-card speed strip and miss grid after each run, drill-misses button | Results |
| Pause on tab switch, no lost time | Run |
| Vibrate on miss (phones) | Run |
| Keyboard: Enter start/again, Esc end, Space reveal, 1-4 pick | Desktop |
| Light / dark / auto theme | Settings |
| Export / import / reset progress | Settings |
| Installable PWA, works offline | Browser |
| Spell mode: tag, prompt, extended sounds, deck, input all configurable | Drill |
| Mistake typing on every Spell miss, drill per type | Run, Results, Stats |
| My misses deck | Results, Drill |
| Context help + first-run tutorials | Everywhere |

## 6b. Flow

1. **Choose a drill** (Drill tab, `#drill`): only the five drills, Read, Find, Words, Spell and Write, each with an example and one line. Selecting one shows how it works: that drill's tutorial steps and the steps for its default input on this device. **Continue with ...** (or Enter) confirms.
2. **Set up** (`#setup`): the chosen drill's settings and Start. **Drills** goes back.
3. Run, then results.

Tutorials live in step 1; nothing pops up when a run starts. `?` still opens help anywhere.

## 7. Screens

| Screen | Desktop | Phone |
| --- | --- | --- |
| Drill (setup) — script choice Hiragana / Katakana / Both decides what is drilled | rows left, sticky launch card right | rows full width, sticky Start dock + options summary |
| Run | full-screen, glyph centre, input bottom | same; pad sits in thumb reach |
| Results | accuracy, 4 stats, speed strip, misses, actions | same, stacked |
| Chart | kana tables per group (Font or Strokes view), detail dialog with stroke order and Write | detail as bottom sheet |
| Stats | KPI strip, calendar, heatmaps, mix-ups, slowest | single column |
| Settings | dialog | bottom sheet; tab in bottom nav |

## 8. Visual system

Chosen in the style atlas (`docs/research/styles.html`, plate 10).

| Token | Light | Dark |
| --- | --- | --- |
| bg | #f5f5f4 | #050505 |
| surface | #ffffff | #111112 |
| ink | #0a0a0a | #f4f4f2 |
| muted | #6d6d70 | #9d9da1 |
| seal (misses only) | #cf3a22 | #ff5236 |

* Gradients: graphite radial light at the top of the page, vertical ink-to-grey fill on large glyphs and the Start button.
* Type: Schibsted Grotesk (UI), Martian Mono (romaji, numbers), Zen Kaku Gothic New (kana; swappable).
* Correct answers stay monochrome; red appears only for a miss.
* No emoji, no icon library: the eight icons are hand-drawn SVG symbols.
* Copy: labels only. No captions explaining what a control obviously does.

## 9. Data

One `localStorage` record, `kuro.v1`:

```
{ settings, selection: {h:[rowIds], k:[rowIds]},
  stats: { "h:か": {seen,right,box,ms,last,streak} },
  write: { "h:か": {seen,right,box,ms,last,streak,slips:{order:1}} }, writeMistakes: { order: 1 },
  confusions: { "ぬめ": 3 }, days: { "2026-10-09": {n,right,ms} }, runs: [...] }
```

Storage failures fall back to memory. Export writes the same JSON; import validates `stats` and `settings`.

## 10. Non-functional

* Static files only; deploy anywhere (GitHub Pages, Netlify, Cloudflare Pages).
* No build step; ES modules. Logic modules (`data`, `romaji`, `engine`) have no DOM access and are unit tested with `node --test`.
* Layout tested at 390 px and 1360 px, light and dark.
* `prefers-reduced-motion` disables animation. Focus rings visible. Dialogs close on Esc.
* Handwriting thresholds live in `TUNING` (`js/handwriting.js`). `?record` opens a dev-only recorder; `node scripts/ink-report.mjs` scores recorded samples and tries other thresholds (see `tests/fixtures/ink/README.md`).
