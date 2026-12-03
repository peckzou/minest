'use strict';
// 哲学小岛 · 📰 晨报 (library/read.html, 2026-12-03): the folded morning paper is one of the reading modes and keeps its promises.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const r = fs.readFileSync(path.resolve(__dirname, '..', '..', 'philosophers-island/library/read.html'), 'utf8');

test('the morning paper is the last tab, so the older mode numbers keep their meaning', () => {
  assert.match(r, /\['🔮 问书', mAsk\], \['📰 晨报', mNews\]\], cur = -1;/);
  assert.match(r, /function mNews\(\) \{/);
});

test('it is a folded paper that opens along its crease, and it cleans up after itself', () => {
  for (const s of ['.np-fold.closed .np-pan.p1 { transform: translateZ(-1px) rotateX(-180deg); }', "pan('p0', 0, pp)", "pan('p1', H / 2, p2)",
    "p2.setAttribute('aria-hidden', 'true')", "removeEventListener('resize', onR)", 'prefers-reduced-motion: reduce', "go(0, +t.getAttribute('data-p'))"]) assert.ok(r.includes(s), s);
});

test('the mode body parses', () => {
  const m = r.match(/function mNews\(\) \{[\s\S]*?\n  var MODES/);
  assert.ok(m); assert.doesNotThrow(() => new Function(m[0].replace(/\n  var MODES$/, '')));
});
