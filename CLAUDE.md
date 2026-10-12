# Kuro

Hiragana and katakana drills. Static site, ES modules, no build step.
`npm test` runs the unit tests (`node --test`). `npm run bundle` writes the
single-file preview to `dist/kuro.html`. `npm run site` writes `site/`, the
only folder that gets deployed: files ship only if they are in the `SHELL`
list in `sw.js`, so a new runtime file goes there.

## Rule 1: Show, don't tell

The app explains itself with examples, demos and its own state, never with
prose. Before adding any text to the UI, ask: would the user get it without
this? If yes, don't add it.

**Not allowed**

- Subtitles, captions or subheaders that restate what a heading, control or
  screen already makes obvious ("Choose your rows below", "Here you can...").
- Walls of text. No paragraphs anywhere in the app.
- Helper text under inputs. Errors are the only exception.
- Empty states written as sentences. Show a dimmed sample of what will
  appear instead.

**Do this instead**

- An example beats a description: show か beside ka, not "Type the reading
  of the kana".
- No arrow characters (→ ← ⇄ or ASCII ->) in the UI, help, or docs. To link
  a prompt to its answer use the drawn connector (`.to`, a short line with an
  open chevron head, drawn in CSS), or words ("Row, then kana").
- Labels are nouns or short verbs: `Cards`, `Seconds`, `Start`.
- A help or tutorial step is one demo plus one line.

**Hard limits** (checked by `tests/copy.test.js`)

| Text | Max |
| --- | --- |
| Help / tutorial step line | 7 words |
| Drill card description | 6 words |
| Empty state text | 0 words (dimmed sample instead) |
| Error or toast | 1 sentence |
| Arrow characters | 0 |

Docs under `docs/` are exempt from the word limits, not from the arrow rule.

## Rule 2: Visual style

Sleek, minimal, mostly monochrome (black and white with gradients). Two
accents, each with one job: the red seal (a tilted hanko with a cross cut
out), used only for misses, and indigo,
used only for the row keys of the tap pads.

Avoid:

- Purple-to-blue gradients, gradient hero text in colour
- Low-contrast dark mode
- Glassmorphism cards, left-border accent cards
- Heavy grain or noise textures
- Emojis in headings; badges above main headlines
- Serif italics used only to accent words
- Overused em dashes; generic buzzwords
- Stock "three icon boxes in a row" feature grids
- Default icon sets used as-is (icons here are custom SVG symbols)
- Untouched component-library defaults
- Dashboard previews scattered around

Fonts: Schibsted Grotesk (UI), Martian Mono (romaji, numbers), Klee One (kana,
the textbook face; Zen Kaku Gothic New, Mincho, Zen Maru as options). Every
kana follows the chosen face; only the 黒 mark stays Zen Kaku Gothic New. No generic system-only
stacks.

## Rule 3: Phones are first-class

Every input must work without the phone keyboard (pads, row pickers, tiles).
Check every change at 390 px wide, light and dark, with no horizontal scroll.
