# Kuro 黒

Hiragana and katakana reading drills. Tap pad for phones, keys for desktop.

```
npm run dev    # serves the repo on http://localhost:8080
npm test       # unit tests, no dependencies
node scripts/ink-report.mjs   # handwriting checker against recorded samples
```

Record handwriting for that report at `/?record` (dev only, see [tests/fixtures/ink/README.md](tests/fixtures/ink/README.md)).


Static files, no build. Publishing ships only `site/`, never the repo root: it holds only what visitors load (no docs, tests, scripts or notes). `npm run build` writes it and `npm start` builds and serves it on `$PORT`, which is what Railway runs by default.

Made by [justinn](https://github.com/jmfntla). All rights reserved, see [LICENSE](LICENSE). Stroke data from [KanjiVG](https://kanjivg.tagaini.net), CC BY-SA 3.0.

| | |
| --- | --- |
| Rules (UI copy, visual style, phones) | [CLAUDE.md](CLAUDE.md) |
| Spec | [docs/SPEC.md](docs/SPEC.md) |
| Plan | [docs/PLAN.md](docs/PLAN.md) |
| Style research (open in a browser) | [docs/research/styles.html](docs/research/styles.html) |
| Kana usage research |  [docs/research/KANA-USAGE.md](docs/research/KANA-USAGE.md) |
| Writing kana research | [docs/research/STROKES.md](docs/research/STROKES.md) |
| Reference teardown | [docs/research/REFERENCE.md](docs/research/REFERENCE.md) |
