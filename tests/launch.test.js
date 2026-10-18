import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createSession } from '../js/engine.js';

const src = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const section = (start, end) => src.slice(src.indexOf(start), src.indexOf(end));

test('seconds keys keep the own value, clamp, and repeat without text entry', () => {
  const key = dataset => ({ dataset, events: {}, addEventListener(name, fn) { this.events[name] = fn; } });
  const off = key({ v: '0' });
  const own = key({ v: 'own' });
  const minus = key({ step: '-1' });
  const plus = key({ step: '1' });
  const S = { timer: 0, timerOwn: 5 };
  const nodes = new Map();
  const $ = id => { if (!nodes.has(id)) nodes.set(id, {}); return nodes.get(id); };
  const pending = new Map();
  let tick = 0;
  let saves = 0;
  runInNewContext(section('// Seconds: untimed', "bindSeg('opt-order'"), {
    S, $, $$: sel => sel === '#opt-timer button' ? [off, own] : [minus, plus],
    store: { save() { saves += 1; } }, renderLaunch() {},
    effectiveInput: () => 'pad', dockText: () => S.timer ? `${S.timer}s` : '∞',
    setTimeout(fn, wait) { pending.set(++tick, { fn, wait }); return tick; },
    clearTimeout(id) { pending.delete(id); },
  });
  own.events.click();
  assert.equal(S.timer, 5);
  plus.events.pointerdown({ preventDefault() {} });
  assert.equal(S.timer, 6);
  const first = pending.values().next().value;
  assert.equal(first.wait, 420);
  pending.clear();
  first.fn();
  assert.equal(S.timer, 7);
  assert.ok(pending.values().next().value.wait < 420);
  plus.events.pointerup();
  assert.equal(pending.size, 0);
  off.events.click();
  assert.equal(S.timer, 0);
  assert.equal(S.timerOwn, 7);
  own.events.click();
  assert.equal(S.timer, 7);
  for (let i = 0; i < 70; i += 1) plus.events.click({ detail: 0 });
  assert.equal(S.timer, 60);
  for (let i = 0; i < 70; i += 1) minus.events.click({ detail: 0 });
  assert.equal(S.timer, 1);
  assert.equal($('#timer-n').textContent, 1);
  assert.equal($('#dock-opt').textContent, '1s');
  assert.ok(saves > 0);
});

test('progress grows with misses and switches from segments to a bar', () => {
  const element = () => ({
    dataset: {}, children: [], className: '',
    classList: { toggle() {} },
    style: { setProperty(name, value) { this[name] = value; } },
    appendChild(child) { this.children.push(child); },
    set innerHTML(html) { this.children = html ? [element()] : []; },
    get firstChild() { return this.children[0]; },
  });
  const nodes = { '#segs': element(), '#run-of': element() };
  const pool = Array.from({ length: 60 }, (_, i) => ({ id: String(i) }));
  const run = { session: createSession({ pool, order: 'chart' }) };
  const context = { run, $: id => nodes[id], document: { createElement: element } };
  runInNewContext(section('function buildSegs()', 'function nextCard()'), context);
  context.buildSegs();
  assert.equal(nodes['#run-of'].textContent, '/60');
  assert.equal(nodes['#segs'].children.length, 60);
  run.session.record(run.session.next(), { correct: false });
  context.updateSegs();
  assert.equal(nodes['#run-of'].textContent, '/61');
  assert.equal(nodes['#segs'].children.length, 1);
  assert.equal(nodes['#segs'].firstChild.style['--p'], `${100 / 61}%`);
  while (run.session.index < run.session.total) run.session.record(run.session.next(), { correct: true });
  context.updateSegs();
  assert.equal(nodes['#segs'].firstChild.style['--p'], '100%');
  assert.equal(run.session.next(), null);
  run.session = createSession({ pool: pool.slice(0, 2) });
  context.buildSegs();
  run.session.record(run.session.next(), { correct: false });
  context.updateSegs();
  assert.equal(nodes['#run-of'].textContent, '/3');
  assert.equal(nodes['#segs'].children.length, 3);
  assert.equal(nodes['#segs'].children[0].className, 'no');
  assert.equal(nodes['#segs'].children[1].className, 'cur');
});
