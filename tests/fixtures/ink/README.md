# Recorded handwriting

Real writing for tuning the checker (`js/handwriting.js`). Synthetic samples (`tests/ink-synth.js`) only go so far.

## Recording

1. Open the app with `?record` (for example `http://localhost:8080/?record`), on the device you want to test: phone with a finger, tablet with a pen, desktop with a mouse.
2. Pick a label, then write the kana shown, one sample per box. OK (or Enter) saves; Skip moves on.

| Label | Write |
| --- | --- |
| Right | the kana as taught |
| Order | the right strokes, on purpose in the wrong order |
| Direction | the kana with one long stroke on purpose backwards |
| Other kana | a different kana on purpose: a lookalike, the other script, a missing mark |

3. Export, and save the file here (`kuro-ink-<who>-<device>.json`).

## Checking

```
node scripts/ink-report.mjs
```

prints how many samples meet their label, the most common misses, and what other thresholds would do. Change `TUNING` in `js/handwriting.js` to the values that help, then `npm test`: `tests/recorded.test.js` requires 95% of Right samples, and 85-90% of the others, to meet their label.

## Format

```
{ "format": "kuro-ink-1",
  "samples": [ { "k": "あ", "label": "right", "s": [[[x, y], ...], ...], "pointer": "touch", "box": 300, "at": "2026-10-11" } ] }
```

Fixtures may also use the label `shape` (the kana with a stroke missing, extra or split at a corner) and a `note`, for samples relabelled after review: a sample recorded as Right that turns out to hold a real slip is kept, under the label for that slip.

`s` is the strokes in drawing order, in the 109 x 109 box (KanjiVG's), y down. Recordings since ink smoothing carry a time per point, `[x, y, ms]` from the start of the stroke, unsmoothed, so the report can try each smoothing setting. `box` is the box's width on screen in pixels.
