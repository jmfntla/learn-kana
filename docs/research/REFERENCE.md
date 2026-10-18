# Reference: KanaSprint

Source read: `index.html`, `script.js`, `style.css` from kana-sprint.craftmatrix.org.

## What it does well (kept)
| Pattern | Their code | Kuro |
| --- | --- | --- |
| Data as rows `{name, group, hiragana[], katakana[], romaji[]}` | `rows` array | same shape, plus small, extended, archaic rows |
| Alias table for kunrei spellings | `romajiAliases` | `ALIASES`, scoped so `o` only counts for を |
| Auto-submit when the typed text is correct | `submitIfComplete` on `input` | same, plus word-level matching |
| Deadline from `performance.now()` instead of counting ticks | `questionDeadline` | same, drawn as a shrinking line with rAF |
| Miss review with tap-to-hear | `renderReviewSection` | miss grid + "drill misses" |
| Loop / exam / shuffle toggles | checkboxes | folded into Cards (endless) and Order |

## Gaps it leaves (added)
* Phone input is the system keyboard only. Kuro adds the two-tap pad and pick mode.
* No memory between sessions beyond "rows learned". Kuro keeps per-kana stats and schedules by them.
* No idea which kana you confuse. Kuro records the kana you meant and offers pair drills.
* Every kana is weighted equally. Kuro covers the selected set, then repeats misses.
* One typeface. Kuro shows four, since printed and handwritten kana differ (さ, き, ふ).
* Data bug: `びょ` is entered as katakana `ビョ` in the hiragana BYA row. Kuro's tests check every item's code point range.
