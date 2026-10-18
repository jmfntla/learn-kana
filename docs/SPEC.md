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
* `ji` / `zu` mean じ / ず, the modern spelling (現代仮名遣い); ぢ / づ are kept for rendaku and repeated sounds (はなぢ, つづく). ぢ づ ぢゃ ぢゅ ぢょ are drilled only where the kana is the prompt (Read, Write Twin), never from a reading (Find, Write with romaji or sound). Answering ぢ for "ji" still counts, and a chip shows the usual way: し ゛ = じ.
* `di` / `du` / `dya`... belong to ぢ / づ / ぢゃ only; じ does not take `di`.

## 3. Modes

| Mode | Prompt | Answer inputs |
| --- | --- | --- |
| Recall | kana | Keys, Pad, Pick |
| Reverse | romaji | Full chart (desktop default), Row, then kana (touch default), Pick 4, Draw |
| Words | kana word (base kana always; Dakuten, Yoon, Yoon dakuten, っ, ー, Loanword toggled; script h / k / both) | Keys, Pad |
| Spell | romaji and/or meaning, plus a script tag | Keys (live kana), Kana pad, Tiles, Draw |
| Write | romaji, sound, or the other script's kana (Twin) | Writing box (see 4d) |
| Worksheet | the model kana at the start of each line | Writing box, a row at a time (see 4e) |

Run options: seconds per card (off by default, or your own number), order (Chart, Random). Each run covers the selected deck once; misses follow after the set.

**Kana picker**: Read, Find, Write and Worksheet share the row picker. Group chips toggle any combination of Base, Dakuten, Yoon, Yoon dakuten, Loanword, Loanword rare and Obsolete, with Base enabled by default. The combination persists across scripts; unavailable groups are ignored for that script. Enabled groups show their rows in inventory order under group labels, separately for each active script. Rows toggle individually; All and None affect every enabled group's rows. Enabling a group selects all its rows for each active script with none selected in that group. Disabling a group keeps its row selections but hides and excludes them from drills, counts and chip fractions. Weakest drills use only the current pool.

**Seconds, your own number**: a key beside infinity (drawn `+`). Picking it shows the number and a `−` / `+` stepper below, no phone keyboard needed. Steps of 1, range 1 to 60; holding a key keeps stepping, faster the longer it is held. The number is kept (`timerOwn`, default 5) while infinity is picked. Existing records move to untimed once. Applies to Read, Find, Words, Spell and Write.

**Show the answer**: Space on a keyboard, or the eye in the run's top bar (phones have no Space key, and the key hints are hidden there). Either one gives up the card: it counts as a miss and the answer shows. In a writing box (Write, and Draw in Find and Spell) the model then draws itself once in grey and stays to trace over freely: nothing is checked, a dot marks where the next stroke starts, Undo and Clear work, and the OK key reads **Next**. Next, Enter or Space moves on; nothing advances by itself.

**After a miss**: a right answer moves on by itself (Settings, Advance after correct). A miss or a timeout never does, timed or not: the answer stays up with a **Next** button under it until Next, Enter, Space, or a tap on the card or the input moves on.

## 4. Inputs

### Keys (desktop default)
Type romaji. Auto-submits the moment the text is a correct answer, so no Enter needed; Enter submits a wrong one. Typing anywhere refocuses the field.

### One model for every tap input
Pad, Row, then kana and the Kana pad all build a kana the way it is written: a chart row, a full-size kana in it, then ゛ or ゜, then a small kana.

| Kana | Taps |
| --- | --- |
| し, ち, つ, ふ | s, し; t, ち; t, つ; h, ふ |
| じ | s, し, ゛ |
| しゃ | s, し, small, ゃ |
| じゃ | s, し, ゛, small, ゃ |
| ファ, ティ, ヴァ | h, フ, small, ァ; t, テ, small, ィ; a, ウ, ゛, small, ァ |

* There are no sh / ch / ts / f / j keys, no voiced rows, no yoon or loanword rows.
* Row keys (a k s t n h m y r w) are indigo and show the row's first kana with its consonant (さ s). ん closes the w- row; the obsolete ゐ ゑ join it when in play.
* Under the kana, a bar: ゛ and ゜ (only if a voiced row is in play), small (only if yoon or loanword sounds are), Enter.
* A tapped kana waits only while a mark or small kana in play could still change it; Enter or a second tap sends it plain. Otherwise it goes straight in (every kana, when only Base is drilled).
* A physical keyboard still works with the pads showing.

### Pad (touch default)
The tap model above with readings on the keys: s gives sa shi su se so, small gives a i u e o ya yu yo. Words mode adds a long-mark key and delete; a kana joins the word when the next one starts, and the first impossible syllable counts as a miss.

### Full chart (romaji to kana)
Every kana of the card's script in the groups being drilled, laid out like the chart (one column per consonant row). Only groups in the session deck appear as tabs, so the learner has to find the group too. A miss lights up the right kana and the wrong pick, switching tabs if needed. ぢ also counts for "ji", with the し ゛ = じ chip.

### Row, then kana (romaji to kana on phones)
The tap model above with kana on the keys, rows and kana on one screen. A miss fills the right row, kana, mark and small key, and outlines the ones given.

### Draw (Find, Spell, Write)
The writing box from Write (see 4d), always in Recall: write the answer, one box per kana, graded on OK or by itself once every box reads right. Stroke order is graded as set (Strict or Shape only, shown under Answer with). Spell gives as many boxes as the word has kana; a same-length alternate spelling also counts. Slips also land in each kana's writing record and the Writing mistakes bar; writing levels change only in Write.

### Pick
Four options (optional easier setting for romaji to kana). Distractors in order: known lookalikes (シ/ツ, ぬ/め), same vowel column, same row, anything. Never two options with the same romaji. Keys 1-4.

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

**Kana pad**: the tap model (see 4) with kana only on the keys, written as tapped: row keys, then the row's kana. A voiced kana is its root kana plus a mark, as on a Japanese phone keyboard: べ is h, へ, ゛. Yoon and extended katakana take `small`: しゃ is s, し, small, ゃ; ティ is t, テ, small, ィ; ヴァ is a, ウ, ゛, small, ァ. A mark goes on the last full-size kana written; the same mark again takes it off, the other mark swaps it (ば, ぱ), and a mark that would not make a kana is disabled. Extra keys: ー, っ, ゛, ゜, small, script switch (hidden tag), delete, OK.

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

Rows, seconds and order work as in Read and Find. Every selected kana appears once, then misses repeat until correct. Seconds stretch with the stroke count.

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
* Accepted: joined き さ こ り, two-stroke そ; ぢ for "ji" (with the し ゛ = じ chip); お for を when the prompt is Sound.
* Not graded: stroke endings (とめ, はね, はらい), which way ゜ goes round, which ゛ tick comes first.
* Shape only: order and direction slips still show and are counted, but the card is right.
* Shape check sets how far a drawing may stray before it is not the kana (also in Settings; it applies to Draw in Find and Spell too). Loose is for writers who find Normal harsh: on very messy synthetic writing it accepts 96% against Normal's 88%, and still tells lookalikes apart (ぬ/め, シ/ツ, ソ/ン); only the closest pairs (わ/れ) blur. Tight asks for writing close to the model. Small kana are judged the same at every level.
* Box size (Settings, Writing box; and Box in the setup of Write, Worksheet, and Find or Spell answered with Draw): S, M, L, XL, M by default, remembered on the device. It scales every writing box (runs and the chart's practice) for people who write small or large; small kana are still judged against the box, so the size that fits your writing keeps that fair. The box never grows past the screen's width, so on a phone L and XL sit close. There is no size key in the box itself: it was too easy to hit mid-run.
* Ink smoothing (Settings: Off, Light, Strong; Light by default) steadies the line as it is drawn with a speed-adaptive filter (the 1€ filter): a slow pen is smoothed, a fast one hardly, and the ink always reaches the pen tip. Strokes start and end exactly where the pen did. Grading sees the smoothed strokes; the recorder keeps them raw, with times.

A miss shows your strokes, slips in seal red and numbered in the order drawn, a red dot where a backwards stroke should start, then the model draws itself. Results show the run's slips by type, each with a drill (Recall, the kana that slipped most). Stats has a Writing mistakes bar.

Phones: the box takes no keyboard; touch-action is off inside it, a pen locks out the palm. Keys: Enter OK, Backspace undo, Space reveal (or the eye in the top bar; see 3).

## 4e. Worksheet

Practice paper on screen: every kana of the picked rows, one line each, written again and again. The page is one row (か き く け こ); the line being written is lit, the big writing box below fills its next box. Hiragana pages come first, then katakana, each in chart order.

| Setting | Options | Default |
| --- | --- | --- |
| Repeats | 3, 5, 8, 10 boxes per kana | 5 |
| Guide | Fade (first one or two boxes traced, 1 when Repeats is 3), Trace (every box), Blank (none) | Fade |
| Stroke order, Shape check | as in Write | Strict, Normal |

* Traced boxes are checked stroke by stroke, as in Trace; blank boxes are graded as in Recall (on OK, or by themselves once they read right).
* A missed box keeps the ink in seal red with its mistake chips, the model replays, and Next goes on to the next box. Misses do not come back: the line already repeats the kana.
* The eye on a blank box turns it into a traced one; it counts as a miss.
* Each line is one card: right only if every box is. It grades the kana's writing level once; a sheet with every box traced lifts it to level 1 at most.
* No timer or Order: the sheet covers its rows once. Tap a line's model kana to hear it.

## 5. Scheduling

Leitner boxes 0-5 per item.

| Event | Box |
| --- | --- |
| Correct within 2.5 s (or 60% of the timer) | +1 |
| Correct but slow | holds (min 1) |
| Miss or timeout | -2 |

Chart order walks the deck once in chart order; Random shuffles it once. Words and Spell cover their entire prepared decks too. Each miss, including a timeout, adds a repeat to the total. Repeats follow the whole original set in random order; a repeat missed again is queued again until correct. Consecutive duplicates are avoided when another repeat is available. Focused drills may use up to 10 passes, each shuffled, targeting roughly 20 cards; misses still follow all passes. Misses re-runs cover only the missed deck once. Progress shows the current card and the growing total. Stored Smart order moves to Random.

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
| Four typefaces (handwritten by default, gothic, mincho, rounded) to learn shape variation | Chart, Settings |
| Writing box size S, M, L, XL | Settings, setup of drills that write |
| Read-aloud (ja-JP speech) on every answer, tap to replay | Run, Results, Chart |
| Daily goal ring + streak in the header | Everywhere |
| Search: romaji (si finds し, sh finds し しゃ しゅ しょ), kana in either script, or a row key on touch. Matches stay in place, the rest dims; Enter opens the top match | Chart |
| 22-week activity calendar, mastery heatmaps, slowest kana | Stats |
| Per-card speed strip and miss grid after each run, drill-misses button | Results |
| Pause on tab switch, no lost time | Run |
| Vibrate on miss (phones) | Run |
| Keyboard: Enter start/again, Esc end, Space reveal, 1-4 pick | Desktop |
| Show answer: the eye in the run's top bar; writing boxes then trace the model | Run |
| Worksheet: a row at a time, each kana repeated, traced boxes fading to blank | Drill |
| Light / dark / auto theme | Settings |
| Export / import / reset progress | Settings |
| Installable PWA, works offline | Browser |
| Spell mode: tag, prompt, extended sounds, deck, input all configurable | Drill |
| Mistake typing on every Spell miss, drill per type | Run, Results, Stats |
| My misses deck | Results, Drill |
| Context help + first-run tutorials | Everywhere |

## 6b. Flow

1. **Choose a drill** (Drill tab, `#drill`): only the six drills, Read, Find, Words, Spell, Write and Worksheet, each with an example and one line. Selecting one shows how it works: that drill's tutorial steps and the steps for its default input on this device. **Continue with ...** (or Enter) confirms.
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
| row (tap-pad row keys only) | #2b3a86 | #34459c |

* Gradients: graphite radial light at the top of the page, vertical ink-to-grey fill on large glyphs and the Start button.
* Type: Schibsted Grotesk (UI), Martian Mono (romaji, numbers), Klee One for kana (the textbook face, the default since 2026-10-12; gothic, mincho and rounded in Settings). Every kana follows the chosen face; the 黒 mark stays Zen Kaku Gothic New. Records on the old default (gothic) moved to textbook once (`fontDefault`).
* Correct answers stay monochrome; red appears only for a miss. The miss mark is a hanko: a red square, tilted, with a cross cut out.
* A prompt and its answer are joined by a drawn line with a chevron head (`.to`), never an arrow character.
* Indigo marks the row keys of the tap pads and nothing else, so a row never reads as a kana.
* No emoji, no icon library: the icons are hand-drawn SVG symbols.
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

* Static files only. Deploy `site/` (`npm run build`; `npm start` builds and serves it on `$PORT`, as Railway runs it), never the repo root: only the files in the `sw.js` SHELL ship, so docs, tests and notes stay private.
* No build step; ES modules. Logic modules (`data`, `romaji`, `engine`) have no DOM access and are unit tested with `node --test`.
* Layout tested at 390 px and 1360 px, light and dark.
* `prefers-reduced-motion` disables animation. Focus rings visible. Dialogs close on Esc.
* Handwriting thresholds live in `TUNING` (`js/handwriting.js`). `?record` opens a dev-only recorder; `node scripts/ink-report.mjs` scores recorded samples and tries other thresholds (see `tests/fixtures/ink/README.md`).
