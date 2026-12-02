'use strict';
// The 150 x 150 map and its 8-bit cell keys (little-city/src/core/grid.ts), and the save codes that go with it.
// Runs the built modules (build first).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const repo = path.resolve(__dirname, '..', '..');
const built = (p) => import(pathToFileURL(path.join(repo, 'school-city', p)).href);

test('the map is 150 x 150 columns, over three times the 84 x 84 map, with 8-bit axis keys', async () => {
  const g = await built('src/core/grid.js');
  assert.strictEqual(g.SIZE_X, 150);
  assert.strictEqual(g.SIZE_Z, 150);
  assert.ok(g.SIZE_X * g.SIZE_Z >= 3 * 84 * 84, 'at least three times the 84 x 84 area');
  assert.strictEqual(g.KEY_AXIS_BITS, 8);
  assert.strictEqual(g.KEY_AXIS_MASK, 255);
  assert.strictEqual(g.KEY_LEVEL_SHIFT, 16);
  assert.strictEqual(g.KEY_LEVEL, 1 << 16);
  assert.strictEqual(g.KEY_COLUMN_MASK, (1 << 16) - 1);
  // every column and every level has a key of its own, and a key stays a positive 31-bit integer
  assert.ok(g.SIZE_X <= 1 << g.KEY_AXIS_BITS && g.SIZE_Z <= 1 << g.KEY_AXIS_BITS, 'a column index fits an axis of the key');
  assert.ok(g.SIZE_Y <= 1 << 15, 'the levels fit above the level shift in 31 bits');
  assert.ok(g.key(g.SIZE_X - 1, g.SIZE_Y - 1, g.SIZE_Z - 1) < 2 ** 31);
  assert.ok(g.columnIndex(g.SIZE_X - 1, g.SIZE_Z - 1) <= 0xffff, 'a column index fits 16 bits');
});

test('key() and unkey() round trip at the corners, and the key order is level, then z, then x', async () => {
  const g = await built('src/core/grid.js');
  for (const [x, y, z] of [[0, 0, 0], [149, 149 - 149, 149], [149, 63, 149], [0, 63, 149], [149, 63, 0], [1, 0, 0], [0, 0, 1], [0, 1, 0], [75, 31, 74]]) {
    const k = g.key(x, y, z);
    assert.deepStrictEqual(g.unkey(k), { x, y, z });
    assert.strictEqual(g.keyX(k), x);
    assert.strictEqual(g.keyY(k), y);
    assert.strictEqual(g.keyZ(k), z);
  }
  assert.ok(g.key(149, 0, 149) < g.key(0, 1, 0));
  assert.ok(g.key(149, 0, 0) < g.key(0, 0, 1));
  assert.strictEqual(g.key(3, 2, 5) + g.KEY_LEVEL, g.key(3, 3, 5));
  assert.strictEqual(g.above(g.key(3, 2, 5)), g.key(3, 3, 5));
  assert.strictEqual(g.below(g.key(3, 2, 5)), g.key(3, 1, 5));
  assert.strictEqual(g.neighbor(g.key(149, 4, 7), g.E), g.NO_CELL);
  assert.strictEqual(g.neighbor(g.key(7, 4, 149), g.S), g.NO_CELL);
  assert.strictEqual(g.neighbor(g.key(149, 4, 7), g.W), g.key(148, 4, 7));
  assert.strictEqual(g.inBounds(149, 63, 149), true);
  assert.strictEqual(g.inBounds(150, 0, 0), false);
  assert.strictEqual(g.inBounds(0, 0, 150), false);
  // an edge on the south side of the last row belongs to a cell inside the map
  const [a, b] = g.edgeCells(g.edgeKey(149, 2, 148, 'S'));
  assert.strictEqual(a, g.key(149, 2, 148));
  assert.strictEqual(b, g.key(149, 2, 149));
  // all 22500 columns are distinct
  const seen = new Set();
  for (let z = 0; z < g.SIZE_Z; z++) for (let x = 0; x < g.SIZE_X; x++) seen.add(g.key(x, 0, z));
  assert.strictEqual(seen.size, 22500);
});

test('a town on the far corner of the map saves and opens again; codes begin "S3"', async () => {
  const { emptyWorld, applyEdit } = await built('src/world/world.js');
  const { flatTerrain } = await built('src/scenario/scenario.js');
  const { encodeTown, decodeTown } = await built('src/world/save.js');
  const { key } = await built('src/core/grid.js');
  const { fromBase64Url } = await built('src/world/deflate.js');
  const t = flatTerrain(9);
  let w = emptyWorld(9, 1);
  for (const [x, z] of [[5, 5], [100, 20], [144, 144], [144, 5], [5, 144]]) {
    w = applyEdit(w, t, { type: 'placeBlock', cell: key(x, 1, z), kind: 'house', color: 2, from: null });
    w = applyEdit(w, t, { type: 'placeFloor', cell: key(x + 1, 1, z), floor: 'path' });
  }
  w = applyEdit(w, t, { type: 'placeEdge', edge: (await built('src/core/grid.js')).edgeKey(144, 1, 144, 'S'), kind: 'fence' });
  const code = encodeTown(w);
  const bytes = fromBase64Url(code);
  assert.strictEqual(String.fromCharCode(bytes[0], bytes[1]), 'S3');
  const r = decodeTown(code);
  assert.ok(r.ok, r.reason);
  assert.strictEqual(r.world.blocks.size, 5);
  assert.ok(r.world.blocks.has(key(144, 1, 144)));
  assert.ok(r.world.floors.has(key(145, 1, 5)));
  assert.strictEqual(r.world.edges.size, 1);
});

test('codes of the smaller maps are refused by name, never read as a town: "SC" (84 x 84) and "LC" (48 x 48)', async () => {
  const { emptyWorld, applyEdit } = await built('src/world/world.js');
  const { flatTerrain } = await built('src/scenario/scenario.js');
  const { encodeTown, decodeTown, readTownFile, loadTown } = await built('src/world/save.js');
  const { key } = await built('src/core/grid.js');
  const { fromBase64Url, toBase64Url } = await built('src/world/deflate.js');
  const t = flatTerrain(9);
  const w = applyEdit(emptyWorld(9, 1), t, { type: 'placeBlock', cell: key(20, 1, 20), kind: 'house', color: 2, from: null });
  const code = encodeTown(w);
  const withMagic = (a, b) => {
    const bytes = fromBase64Url(code).slice();
    bytes[0] = a.charCodeAt(0);
    bytes[1] = a.length > 1 ? a.charCodeAt(1) : b;
    return toBase64Url(bytes);
  };
  const sc = decodeTown(withMagic('SC'));
  assert.strictEqual(sc.ok, false);
  assert.match(sc.reason, /84 × 84 map and cannot be opened/);
  const lc = decodeTown(withMagic('LC'));
  assert.strictEqual(lc.ok, false);
  assert.match(lc.reason, /48 × 48 map and cannot be opened/);
  // the town file, the pasted link and the autosave say the same
  assert.strictEqual(readTownFile(JSON.stringify({ town: withMagic('SC') })).ok, false);
  assert.match(readTownFile('https://example.org/#town=' + withMagic('SC')).reason, /84 × 84/);
  const store = new Map([['little-city.town.v1', withMagic('SC')]]);
  assert.strictEqual(loadTown({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }), null, 'an old autosave is ignored, not read');
  assert.strictEqual(store.get('little-city.town.v1'), withMagic('SC'), 'and left untouched');
  // a code that is not a town stays "not a town"
  assert.strictEqual(decodeTown('hello').ok, false);
  assert.ok(decodeTown(code).ok);
});

test('no source file still steps a level, or a row, by the 6 or 7 bit key layouts', () => {
  // scans the TypeScript source in little-city/ (not the built copy): the key layout is written out as literals in many files
  const walk = (d) => fs.readdirSync(path.join(repo, d), { withFileTypes: true }).flatMap((e) => (e.name === 'node_modules' ? [] : e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
  const files = ['little-city/src', 'little-city/scenarios', 'little-city/gallery', 'tools/little-city'].flatMap(walk).filter((f) => /\.(ts|tsx|mjs|cjs|js)$/.test(f));
  assert.ok(files.length > 1000, 'found the sources');
  // frozen or unrelated: the old 6-bit codec, the old encoders, and bit work that is not a cell key (base64, texture atlas, varints, pattern bits)
  const allow = new Set([
    'little-city/src/world/legacy-codec5.ts', 'little-city/src/world/legacy-codec.ts', 'little-city/src/world/deflate.ts', 'little-city/src/world/short-links.test.ts',
    'little-city/src/world/save.ts', 'little-city/src/render/pool.ts', 'little-city/src/render/shaders/ground.ts', 'little-city/src/render/shaders/surface.ts',
  ]);
  const old = /(?<![<>])(?:<<|>>) ?(?:6|7|12|14)\b|\b(?:4095|16383|0xfff|0x3fff)\b|& (?:63|127)\b|\bcell [-+] (?:4096|16384)\b/;
  const bad = [];
  for (const f of files) {
    if (allow.has(f)) continue;
    fs.readFileSync(path.join(repo, f), 'utf8').split('\n').forEach((line, i) => { if (old.test(line)) bad.push(`${f}:${i + 1}: ${line.trim().slice(0, 100)}`); });
  }
  assert.deepStrictEqual(bad, []);
  // and the one place the layout is declared
  const grid = fs.readFileSync(path.join(repo, 'little-city/src/core/grid.ts'), 'utf8');
  assert.match(grid, /KEY_AXIS_BITS = 8;/);
  assert.match(grid, /KEY_AXIS_MASK = 255;/);
  assert.match(grid, /KEY_LEVEL_SHIFT = 16;/);
});
