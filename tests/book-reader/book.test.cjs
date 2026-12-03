'use strict';
// 哲学小岛 · 📖 书本阅读 (library/book.js, 2026-12-03): the reader is wired in and keeps its promises in code.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

test('book.js parses and defines window.PIBook.open', () => {
  const ctx = { window: {}, document: { getElementById: () => null } }; ctx.window = ctx;
  vm.runInNewContext(read('philosophers-island/library/book.js'), ctx);
  assert.strictEqual(typeof ctx.PIBook.open, 'function');
});

test('the reader opens the book with it, and leaving the mode tears it down', () => {
  const r = read('philosophers-island/library/read.html');
  assert.match(r, /<script src="book\.js\?v=\d+"><\/script>/);
  assert.match(r, /window\.PIBook\.open\(main, \{ paras: paras, secs: secs/);
  assert.match(r, /if \(window\.__bookOff\) \{ window\.__bookOff\(\); window\.__bookOff = null; \}/);
  assert.match(r, /window\.__escFirst && window\.__escFirst\(\)/);
});

test('a real page curl, measured pages, and the reading tools', () => {
  const b = read('philosophers-island/library/book.js');
  for (const s of ['function drawCurl(', 'function clipPoly(', 'function shadeCurl(', "matrix(", 'columnWidth', 'CSS.highlights',
    "function search(", "function toggleMark(", "var tts =", "function mkSound(", "addEventListener('wheel'", 'function boxHL(']) assert.ok(b.includes(s), s);
});
