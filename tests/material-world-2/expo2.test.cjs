/* 我的物质世界博览会 2.0 (material-world-2/): a new page beside 1.0 that reads 1.0's data and models.
   node --test tests/material-world-2/*.cjs */
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const ROOT = path.resolve(__dirname, '../..');
const M = require(path.join(ROOT, 'material-world/mw/data.js'));
const read = (f) => fs.readFileSync(path.join(ROOT, 'material-world-2', f), 'utf8');

test('the page loads 1.0 data and its own two scripts, and every file it names exists', () => {
  const html = read('index.html');
  for (const m of html.matchAll(/(?:src|href)="([^"?#]+\.(?:js|css))/g)) {
    assert.ok(fs.existsSync(path.resolve(ROOT, 'material-world-2', m[1])), m[1]);
  }
  assert.match(html, /\.\.\/material-world\/mw\/data\.js/);
  assert.match(html, /\.\.\/material-world\/mw\/houses\.js/);   // the 20 buildings are 1.0's own
  for (const id of ['gl', 'quest', 'pause', 'pad', 'knob', 'lens', 'pack', 'talkie', 'sheet', 'bubbles', 'prompt', 'near']) assert.ok(html.includes('id="' + id + '"'), id);
});

test('every thing stands in exactly one hut or stall, so all 500 can be reached', () => {
  const places = M.BRANDS.map((b) => M.THINGS.filter((t) => t.brand === b.id)).concat(M.RACKS.map((r) => M.THINGS.filter((t) => !t.brand && t.rack === r.id)));
  assert.equal(places.length, 44);
  assert.equal(places.reduce((n, p) => n + p.length, 0), M.THINGS.length);
  places.forEach((p) => assert.ok(p.length > 0));
  // the first three stages of life stand on the old island, the rest on the main island; neither is empty
  const stageOf = (things) => { const n = [0, 0, 0, 0, 0, 0]; things.forEach((t) => n[t.stage]++); return n.indexOf(Math.max(...n)); };
  const old = M.RACKS.filter((r) => r.stage <= 2).length + M.BRANDS.filter((b) => stageOf(M.THINGS.filter((t) => t.brand === b.id)) <= 2).length;
  assert.ok(old >= 8 && 44 - old >= 8, 'both islands hold places: ' + old);
  assert.match(read('mw2/world.js'), /p\.stage <= 2/);
});

test('every model a thing shows is a .glb that 1.0 ships', () => {
  for (const t of M.THINGS) assert.ok(fs.existsSync(path.join(ROOT, 'material-world/models', (t.model || t.id) + '.glb')), t.id);
});

test('every quest idea is taught by at least three things', () => {
  for (const n of M.NODES) assert.ok(M.THINGS.filter((t) => t.ideas.includes(n.id)).length >= 3, n.id);
});

test('the scripts parse, and 2.0 is routed', () => {
  for (const f of ['mw2/en.js', 'mw2/world.js', 'mw2/ui.js']) new Function(read(f));
  const v = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  // a redirect, not a rewrite: the page's relative mw2/ paths only resolve under /material-world-2/
  assert.ok(v.redirects.some((r) => r.source === '/material2' && r.destination === '/material-world-2/'));
  assert.ok(!v.rewrites.some((r) => r.source === '/material2'));
});

test('English is complete for ideas, stages and houses; the page opens in English', () => {
  const win = {}; new Function('window', read('mw2/en.js'))(win);
  const EN = win.MW2_EN;
  for (const n of M.NODES) assert.ok(EN.NODES[n.id] && EN.NODES[n.id][0] && EN.NODES[n.id][1], n.id);
  for (const b of M.BRANDS) assert.ok(EN.BRANDS[b.id], b.id);
  assert.equal(EN.STAGES.length, M.STAGES.length);
  for (const id of Object.keys(EN.THINGS)) assert.ok(M.thing(id), id);
  for (const t of M.THINGS) assert.ok(EN.THINGS[t.id] && !/[\u4e00-\u9fff]/.test(EN.THINGS[t.id]), 'English sentence for ' + t.id);
  for (const t of M.THINGS) assert.ok(/[A-Za-z]/.test(t.en), t.id);
  for (const r of M.RACKS) assert.ok(/[A-Za-z]/.test(r.en), r.id);
  assert.match(read('index.html'), /<html lang="en">/);
  assert.match(read('mw2/ui.js'), /lang = 'en'/);
});

test('1.0 has a building for every house 2.0 places', () => {
  const H = require(path.join(ROOT, 'material-world/mw/houses.js'));
  for (const b of M.BRANDS) assert.ok(H.ids.includes(b.id), b.id);
});
