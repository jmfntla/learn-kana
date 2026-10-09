# Kuro spec sheet

Kana reading trainer. Static site, no backend, no account. Works offline once loaded.

## 1. Scope

| In | Out (for now) |
| --- | --- |
| Hiragana + katakana, every variation (see 2) | Kanji |
| Recall (kana to romaji), reverse (romaji to kana), word reading | Stroke-order animation |
| Keyboard, tap pad, multiple choice | Handwriting recognition |
| Local progress, export/import | Accounts, sync, leaderboards |
| PWA install + offline | Native apps |

## 2. Character inventory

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
| Reverse | romaji | Pick (kana tiles) |
| Words | kana word | Keys, Pad |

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
[ya ][yu ][yo ][ n ]            k -> ka ki ku ke ko
```

* Bare vowels and ん need one tap.
* Nuclei that cannot follow the chosen onset are disabled.
* Words mode adds a long-mark key and delete; syllables append until the word is complete, and the first impossible syllable counts as a miss.
* A physical keyboard still works with the pad showing.

### Pick
Four options. Distractors in order: known lookalikes (シ/ツ, ぬ/め), same vowel column, same row, anything. Never two options with the same reading. Keys 1-4.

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

## 7. Screens

| Screen | Desktop | Phone |
| --- | --- | --- |
| Drill (setup) | rows left, sticky launch card right | rows full width, sticky Start dock + options summary |
| Run | full-screen, glyph centre, input bottom | same; pad sits in thumb reach |
| Results | accuracy, 4 stats, speed strip, misses, actions | same, stacked |
| Chart | kana tables per group, detail dialog | detail as bottom sheet |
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
  confusions: { "ぬめ": 3 }, days: { "2026-10-09": {n,right,ms} }, runs: [...] }
```

Storage failures fall back to memory. Export writes the same JSON; import validates `stats` and `settings`.

## 10. Non-functional

* Static files only; deploy anywhere (GitHub Pages, Netlify, Cloudflare Pages).
* No build step; ES modules. Logic modules (`data`, `romaji`, `engine`) have no DOM access and are unit tested with `node --test`.
* Layout tested at 390 px and 1360 px, light and dark.
* `prefers-reduced-motion` disables animation. Focus rings visible. Dialogs close on Esc.
