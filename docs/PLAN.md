# Build plan

## Phase 0 - Research (done)
* Took apart KanaSprint (reference): row data, alias table, per-card timer, review of misses. Notes: `docs/research/REFERENCE.md`.
* Style atlas: same drill screen in nine learning-tool idioms, rendered: `docs/research/styles.html`.

## Phase 1 - Core (done)
| Step | Output |
| --- | --- |
| Kana inventory, all variations, word list | `js/data.js` |
| Romaji matching, word spellings | `js/romaji.js` |
| Scheduler, sessions, distractors, summaries | `js/engine.js` |
| Persistence, streaks, export/import | `js/store.js` |
| Unit tests (27) | `tests/` |

## Phase 2 - Interface (done)
Drill setup, run screen with three inputs, results, chart with detail sheet, stats, settings. Phone and desktop layouts, light and dark.

## Phase 3 - Ship (done)
PWA manifest, service worker, icons, CI running the tests, private GitHub repo.

## Phase 4 - Spell mode and help (done)
| Step | Output |
| --- | --- |
| 244-word bank by origin, prompt romaji per script | `js/spell-data.js` |
| Live romaji-to-kana conversion, script-aware | `js/ime.js` |
| Answer alignment and mistake typing | `js/mistakes.js` |
| Keys / kana pad / tiles inputs, results, stats bar, My misses | `js/app.js` |
| Help topics and first-run tutorials | `js/help.js` |
| Tests (38 total) | `tests/spell.test.js` |

## Phase 5 - Next
| Item | Why |
| --- | --- |
| Record handwriting from several people and devices, tune `TUNING` | The checker is tuned on synthetic samples only |
| Audio mode: hear it, pick the kana | Listening |
| Spaced review queue across days ("due today") | Long-term retention |
| Optional sync (export to a gist or a small KV) | Multiple devices |
| Real recorded audio instead of browser TTS | Voice quality varies by OS |

## Phase 6 - Writing (done)
Research: [research/STROKES.md](research/STROKES.md).

| Step | Output |
| --- | --- |
| KanjiVG stroke data, pinned release, generator | `scripts/strokes.mjs`, `js/strokes-data.js` |
| Path parsing, variant forms, small/large pairs | `js/strokes.js` |
| Stroke drawings: animated, order-shaded, frames | `js/stroke-svg.js` |
| Chart: stroke order in the detail sheet, Strokes view | `js/app.js` |
| Handwriting checker: what was written, how it was written | `js/handwriting.js` |
| Writing box: Trace, Guided, Recall | `js/ink.js` |
| Write drill, writing stats, mistakes, help | `js/app.js`, `js/help.js` |
| Tests on seeded synthetic handwriting | `tests/strokes.test.js`, `tests/handwriting.test.js` |
| Draw as an answer input in Find and Spell | `js/app.js` |
| Handwriting recorder (`?record`), tuning report, recorded-sample test | `js/recorder.js`, `scripts/ink-report.mjs`, `tests/recorded.test.js` |
| QA at 390 x 844 and 375 x 667, light and dark: no horizontal scroll, box and keys on screen | browser pane |

## Phase 7 - One tap model (done)
| Step | Output |
| --- | --- |
| "ji" / "zu" mean じ / ず; ぢ / づ only with the kana as the prompt; し ゛ = じ chip | `js/data.js`, `js/engine.js`, `js/app.js` |
| Row, kana, ゛ / ゜, small kana in every tap input; indigo row keys | `js/tappad.js`, `js/app.js`, `css/app.css` |
| Tests: every drillable kana taps out | `tests/tappad.test.js` |
| QA at 390 x 844, light and dark: Read, Find, Words, Spell | browser pane |

## Phase 8 - Search, credits, publishing (done)
| Step | Output |
| --- | --- |
| Chart search: romaji (any accepted spelling, partial), kana in either script, row keys on touch; matches stay in place, the rest dims | `js/search.js`, `js/app.js` |
| Credits: Made by card in Settings, footer in Help, author meta, LICENSE (all rights reserved; KanjiVG data stays CC BY-SA 3.0) | `js/app.js`, `LICENSE` |
| "Romaji", not "reading", wherever the UI means the romaji | `js/help.js` |
| Miss mark is a tilted hanko with a cross; the connector is a line with a chevron head | `css/app.css`, [research/marks.html](research/marks.html) |
| Publish only `site/` (the files in the `sw.js` SHELL); dev files never ship; recorder loads on demand | `scripts/site.mjs`, `package.json` |
| Tests | `tests/search.test.js`, `tests/site.test.js` |

## Acceptance checks
* `npm test` green.
* Every kana can be answered by Keys, Pad, and Pick (covered by tests).
* Phone: full run without opening the system keyboard.
* No horizontal scroll at 390 px. No console errors on any screen.
