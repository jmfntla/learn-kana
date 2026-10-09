import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPELL, spellDeck, spellRomaji, spellAccepts } from '../js/spell-data.js';
import { convert, settle, padValid, PAD_ONSETS, PAD_NUCLEI } from '../js/ime.js';
import { diagnose, classifyPair } from '../js/mistakes.js';
import { tokenize, padParts } from '../js/romaji.js';

test('native words are all hiragana, loanwords all katakana', () => {
  for (const w of SPELL) {
    for (const c of w.kana) {
      const code = c.codePointAt(0);
      if (w.script === 'h') assert.ok(code >= 0x3041 && code <= 0x309f, `${w.kana}`);
      else assert.ok((code >= 0x30a0 && code <= 0x30ff), `${w.kana}`);
    }
  }
});

test('no duplicate words', () => {
  assert.equal(new Set(SPELL.map(w => w.kana)).size, SPELL.length);
});

test('every word tokenizes into known kana', () => {
  for (const w of SPELL) assert.ok(tokenize(w.kana).every(t => t.gem || t.long || t.item), w.kana);
});

test('prompt romaji spells long vowels the way each script writes them', () => {
  assert.equal(spellRomaji('せんせい'), 'sensei');
  assert.equal(spellRomaji('コーヒー'), 'koohii');
  assert.equal(spellRomaji('パーティー'), 'paatii');
  assert.equal(spellRomaji('キッチン'), 'kitchin');
  assert.equal(spellRomaji('きんようび'), "kin'youbi");
});

test('typing each word in romaji (with - for ー) writes it exactly', () => {
  for (const w of SPELL) {
    const toks = tokenize(w.kana);
    const typed = toks.map((t, i) => {
      if (t.gem) return toks[i + 1].item.romaji.startsWith('ch') ? 't' : toks[i + 1].item.romaji[0];
      if (t.long) return '-';
      const next = toks[i + 1] && toks[i + 1].item;
      return t.item.romaji === 'n' && next && /^[aeiouy]/.test(next.romaji) ? "n'" : t.item.romaji;
    }).join('');
    assert.equal(settle(typed, w.script), w.kana, `${w.kana} <- ${typed}`);
  }
});

test('extended sounds convert in katakana, native readings in hiragana', () => {
  assert.equal(settle('ti', 'k'), 'ティ');
  assert.equal(settle('ti', 'h'), 'ち');
  assert.equal(settle('wokka', 'k'), 'ウォッカ');
  assert.equal(settle('vaiorin', 'k'), 'ヴァイオリン');
  assert.equal(settle('fyu-jon', 'k'), 'フュージョン');
  assert.equal(settle('onna', 'h'), 'おんな');
  assert.equal(settle('kon\'ya', 'h'), 'こんや');
  assert.equal(settle('xa', 'k'), 'ァ');
});

test('convert keeps an unfinished syllable as rest', () => {
  assert.deepEqual(convert('ky', 'h'), { kana: '', rest: 'ky' });
  assert.deepEqual(convert('kan', 'h'), { kana: 'か', rest: 'n' });
});

test('every spell word can be built on the kana pad', () => {
  for (const w of SPELL) {
    for (const t of tokenize(w.kana)) {
      if (t.gem || t.long) continue;
      if (t.item.romaji === 'n') continue;
      const [o, n] = padParts(t.item.romaji);
      if (o === 'x') continue;
      assert.ok(o === '' || PAD_ONSETS.includes(o), `${w.kana}: onset ${o}`);
      assert.ok(PAD_NUCLEI.includes(n), `${w.kana}: nucleus ${n}`);
      assert.ok(padValid(o, n, w.script), `${w.kana}: ${o}+${n}`);
    }
  }
});

test('alternate spellings are accepted', () => {
  const v = SPELL.find(w => w.kana === 'ヴァイオリン');
  assert.ok(spellAccepts(v, 'バイオリン'));
  assert.ok(!spellAccepts(v, 'ばいおりん'));
});

test('deck filters', () => {
  assert.ok(spellDeck({ script: 'h' }).every(w => w.script === 'h'));
  assert.ok(spellDeck({ script: 'k', ext: 'only' }).every(w => w.ext));
  assert.ok(spellDeck({ script: 'mix', ext: 'off' }).every(w => !w.ext));
  assert.ok(spellDeck({ script: 'k', ext: 'only' }).length >= 40);
  assert.deepEqual(spellDeck({ source: 'misses', misses: ['sp:ねこ'] }).map(w => w.kana), ['ねこ']);
});

test('mistake types', () => {
  const t = (g, w) => diagnose(g, w).types;
  assert.deepEqual(t('コオヒイ', 'コーヒー'), ['long']);
  assert.deepEqual(t('せんせー', 'せんせい'), ['long']);
  assert.deepEqual(t('テイッシュ', 'ティッシュ'), ['small']);
  assert.deepEqual(t('きつて', 'きって'), ['small']);
  assert.deepEqual(t('ハン', 'パン'), ['dakuten']);
  assert.deepEqual(t('ぱん', 'パン'), ['script']);
  assert.deepEqual(t('シャシ', 'シャツ'), ['lookalike']);
  assert.deepEqual(t('ねこ', 'ねこ'), []);
  assert.equal(classifyPair('ゃ', 'ょ'), 'small');
});
