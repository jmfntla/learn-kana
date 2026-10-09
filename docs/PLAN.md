# Build plan

## Phase 0 - Research (done)
* Took apart KanaSprint (reference): row data, alias table, per-card timer, review of misses. Notes: `docs/research/REFERENCE.md`.
* Style atlas: same drill screen in nine learning-tool idioms, rendered: `docs/research/styles.html`.

## Phase 1 - Core (done)
| Step | Output |
| --- | --- |
| Kana inventory, all variations, word list | `js/data.js` |
| Romaji matching, pad decomposition, word spellings | `js/romaji.js` |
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
| Stroke-order playback (KanjiVG data, CC BY-SA) | Writing practice, not just reading |
| Draw-to-answer on the pad (canvas + simple template match) | Production recall on phones |
| Audio mode: hear it, pick the kana | Listening |
| Spaced review queue across days ("due today") | Long-term retention |
| Optional sync (export to a gist or a small KV) | Multiple devices |
| Real recorded audio instead of browser TTS | Voice quality varies by OS |

## Acceptance checks
* `npm test` green.
* Every kana can be answered by Keys, Pad, and Pick (covered by tests).
* Phone: full run without opening the system keyboard.
* No horizontal scroll at 390 px. No console errors on any screen.
