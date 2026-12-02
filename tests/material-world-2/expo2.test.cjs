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
  for (const id of ['gl', 'quest', 'pause', 'pad', 'knob', 'lens', 'pack', 'talkie', 'sheet', 'bubbles', 'prompt', 'near']) assert.ok(html.includes('id="' + id + '"'), id);
});

test('every thing stands in exactly one hut or stall, so all 500 can be reached', () => {
  const places = M.BRANDS.map((b) => M.THINGS.filter((t) => t.brand === b.id)).concat(M.RACKS.map((r) => M.THINGS.filter((t) => !t.brand && t.rack === r.id)));
  assert.equal(places.length, 44);
  assert.equal(places.reduce((n, p) => n + p.length, 0), M.THINGS.length);
  places.forEach((p) => assert.ok(p.length > 0));
  assert.match(read('mw2/world.js'), /NO = 26, NI = 18/);
});

test('every model a thing shows is a .glb that 1.0 ships', () => {
  for (const t of M.THINGS) assert.ok(fs.existsSync(path.join(ROOT, 'material-world/models', (t.model || t.id) + '.glb')), t.id);
});

test('every quest idea is taught by at least three things', () => {
  for (const n of M.NODES) assert.ok(M.THINGS.filter((t) => t.ideas.includes(n.id)).length >= 3, n.id);
});

test('the scripts parse, and 2.0 is routed', () => {
  for (const f of ['mw2/world.js', 'mw2/ui.js']) new Function(read(f));
  const v = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  assert.ok(JSON.stringify(v).includes('/material-world-2/index.html'));
});
