'use strict';
// Students in Minest Live (2026-12-01): the first level cannot freeze, they can get back to the level map, a refresh
// brings them back to their game, the 3D card / dynamic levels open the newest pages, and the drive steers by keyboard.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

for (const page of ['iphone.html', 'ios/Minest/Minest/iphone18.0.html']) {
  test(page + ': Card Flinger cannot freeze on a card sliced in mid-air, and sets down a card stuck flying in', () => {
    const s = read(page);
    assert.ok(s.includes("c.phase = 'front'; c.shownAt = c.shownAt || performance.now();   /* sliced in mid-air"));
    assert.ok(s.includes("c.phase === 'flying_in' && c.inAt && now - c.inAt > 2500"));
    assert.ok(!s.includes("c.el.style.filter = blur > 0.2 ? ('blur(' + blur.toFixed(1) + 'px)') : '';"), 'no blur changed every frame');
  });
  test(page + ': a level has a key back to the level map, and a refresh goes back to the game', () => {
    const s = read(page);
    assert.ok(s.includes('data-tomap'));
    assert.ok(s.includes("正在回到你的关卡…"));
  });
}

test('Live levels: 3D 动态卡片 opens 动态卡片 2.0, 动态呈现 opens 动态呈现 2.0, both on the game\'s words only', () => {
  const t = read('tools/vocab3d/teacher.js');
  assert.match(t, /k: 'v3-cards'[^\n]*page: 'cards-2\/index\.html'/);
  assert.match(t, /k: 'v3-drive', name: '动态呈现[^\n]*page: 'dynamic-2\/index\.html'/);
  assert.ok(t.includes("m.op === 'hello'") && t.includes('boards: [mb]'));
  assert.ok(read('cards-2/v2.js').includes('return !STUDENT && !!(B && B.live && B.live());'));
  assert.ok(read('cards-2/v2-data.js').includes('EC6S = [];   /* a student sees only the game\'s words'));
  const dyn = read('dynamic-2/index.html');
  for (const m of ['knowledge-drive/drive.js', 'knowledge-rail/train.js', 'knowledge-rail/metro.js', 'knowledge-rail/tower.js', 'knowledge-rail/rack.js',
    'knowledge-rail/library.js', 'knowledge-rail/museum.js', 'knowledge-rail/city.js', 'knowledge-rail/galaxy.js', 'knowledge-balloon/balloon.js']) assert.ok(dyn.includes(m), m);
});

test('Knowledge Drive steers with the keyboard and a trackpad', () => {
  const d = read('tools/knowledge-drive/drive.js');
  assert.ok(d.includes("if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault(); st.kL = true; return; }"));
  assert.ok(d.includes('var ks = (st.kR ? 1 : 0) - (st.kL ? 1 : 0);'));
  assert.ok(d.includes("root.addEventListener('wheel', onWheel, { passive: false });"));
  assert.ok(read('vocab-drive.html').includes('st.kL = true'), 'the assignment page carries it too');
});
