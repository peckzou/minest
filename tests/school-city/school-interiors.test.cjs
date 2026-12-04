'use strict';
// School City interiors (school-interiors/): the engine's data contract (plan.js), its words (words.js), the page's
// own rules (index.html, engine.js) and every scene the School City may open. Pure Node: no browser, no three.js.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const repo = path.resolve(__dirname, '../..'), dir = path.join(repo, 'school-interiors');
const P = require('../../school-interiors/plan.js'), W = require('../../school-interiors/words.js');
const read = (f) => fs.readFileSync(path.join(repo, f), 'utf8');
const sceneOf = (id) => { const f = P.sceneFile(id); const p = f && path.join(dir, f); if (!p || !fs.existsSync(p)) return null; delete require.cache[p]; return require(p); };
const demo = sceneOf('demo');
const CJK = /[㐀-鿿]/;
const clone = (o) => JSON.parse(JSON.stringify(o));

test('the schools with an inside: only Mather for now, each with its own scene file; demo is never a school', () => {
  assert.deepStrictEqual(P.INTERIORS, ['mather']);
  assert.ok(!P.INTERIORS.includes('demo'));
  for (const id of P.INTERIORS) assert.match(P.sceneFile(id), /^scenes\/[a-z0-9-]+\.js$/, id);
  assert.strictEqual(P.sceneFile('demo'), 'scenes/demo.js');
  assert.strictEqual(P.sceneFile('harvard'), null, 'not built yet, so not listed');
  assert.strictEqual(P.sceneFile('constructor'), null, 'only its own keys');
  assert.strictEqual(P.sceneFile('__proto__'), null);
});

test('the demo scene keeps every rule (and is plainly a test, not a school)', () => {
  assert.ok(demo, 'scenes/demo.js');
  assert.strictEqual(demo.id, 'demo');
  assert.deepStrictEqual(P.validate(demo, { strict: true }), []);
  assert.ok(demo.spaces.every((s) => s.representative), 'every space of the test scene is made up');
});

for (const id of P.INTERIORS) {
  const sc = sceneOf(id);
  test(`${id}: the scene keeps every rule of the engine`, { skip: !sc && `scenes/${id}.js is not written yet` }, () => {
    assert.strictEqual(sc.id, id);
    assert.deepStrictEqual(P.validate(sc, { strict: true }), []);
  });
  test(`${id}: reachable from the spawn — every space, door and point of interest, by clean paths`, { skip: !sc && 'no scene yet' }, () => {
    const seen = new Set([sc.spawn.space]), q = [[sc.spawn.space, { x: sc.spawn.x, z: sc.spawn.z }]], entry = { [sc.spawn.space]: { x: sc.spawn.x, z: sc.spawn.z } };
    while (q.length) {
      const [sid, from] = q.shift(), s = P.space(sc, sid), g = P.grid(s);
      for (const d of s.doors || []) {
        if (d.blocked) continue;
        const spot = P.doorSpot(s, d), way = P.path(g, from, spot); assert.ok(way.length, `${sid}:${d.id} reached`);
        for (let i = 1; i < way.length; i++) assert.ok(P.clear(g, way[i - 1], way[i]), `${sid}:${d.id} clean`);
        const o = P.linkOf(sc, sid + ':' + d.id), t = o && P.door(sc, o);
        if (t && !seen.has(t.space.id)) { seen.add(t.space.id); entry[t.space.id] = P.doorSpot(t.space, t.door); q.push([t.space.id, entry[t.space.id]]); }
      }
    }
    assert.deepStrictEqual([...seen].sort(), sc.spaces.map((s) => s.id).sort());
    for (const p of sc.pois) { const s = P.space(sc, p.space), g = P.grid(s), st = P.standOf(g, p), way = P.path(g, entry[s.id], st); assert.ok(way.length, p.id); }
    assert.ok(sc.spaces.some((s) => (s.doors || []).some((d) => d.exit)), 'a way out');
  });
  test(`${id}: an operating school — representative spaces only, no room numbers or security words`, { skip: !sc && 'no scene yet' }, () => {
    for (const s of sc.spaces) assert.strictEqual(s.representative, true, s.id);
    const text = JSON.stringify(sc); assert.ok(!P.SAFETY.test(text), String(text.match(P.SAFETY)));
  });
  test(`${id}: every source a caption cites is written down in DOCS/school-interiors-sources.md`, { skip: !sc && 'no scene yet' }, () => {
    const doc = read('DOCS/school-interiors-sources.md');
    for (const p of sc.pois) for (const s of p.src) {
      const line = doc.split('\n').find((l) => l.includes('**' + s + '**')); assert.ok(line, p.id + ' cites ' + s);
      assert.ok(!/to be filled/.test(line) && /https?:\/\//.test(line), s + ' has a real source with a link');
    }
  });
}

test('captions: every point of interest, space and door label is in both languages, within the limits', () => {
  for (const sc of [demo, ...P.INTERIORS.map(sceneOf).filter(Boolean)]) {
    const both = (o, what, lz, le) => { assert.ok(o && CJK.test(o.zh) && o.en && !CJK.test(o.en), what); if (lz) assert.ok([...o.zh].length <= lz && o.en.length <= le, what + ' length'); };
    both(sc.name, sc.id + ' name');
    for (const s of sc.spaces) { both(s.name, s.id); for (const d of s.doors || []) if (d.label) both(d.label, s.id + ':' + d.id); }
    for (const p of sc.pois) { both(p.title, p.id, P.LIMITS.titleZh, P.LIMITS.titleEn); both(p.text, p.id, P.LIMITS.textZh, P.LIMITS.textEn); assert.ok(p.src.length, p.id + ' sources'); }
  }
});

test('the rules catch a broken scene', () => {
  const bad = (edit, re) => { const s = clone(demo); s.reactors = demo.reactors; edit(s); const v = P.validate(s, { strict: true }); assert.ok(v.some((m) => re.test(m)), re + ' in ' + JSON.stringify(v)); };
  bad((s) => { s.links.pop(); }, /leads nowhere/);
  bad((s) => { s.links.push(['hall:front', 'class:door']); }, /linked twice/);
  bad((s) => { s.pois[0].x = 99; }, /poi statue: x, z, y/);
  bad((s) => { s.pois[0].text.en = ''; }, /needs zh and en/);
  bad((s) => { s.pois[0].text.en = '中文'; }, /en has Chinese/);
  bad((s) => { s.pois[0].src = []; }, /no sources/);
  bad((s) => { s.pois[0].skills = ['nope']; }, /skill nope has no name/);
  bad((s) => { s.spaces[2].items.push({ k: 'spaceship', x: 0, z: 0 }); }, /not in the kit/);
  bad((s) => { s.spaces[2].items.push({ k: 'bookshelf', x: 3.75, z: 2.2 }); }, /approach is blocked/);
  bad((s) => { s.spaces[1].doors.push({ id: 'x', wall: 'N', at: -4.6 }); }, /overlap/);
  bad((s) => { s.spaces[0].doors = s.spaces[0].doors.filter((d) => !d.exit); }, /no exit/);
  bad((s) => { s.spawn = { space: 'yard', x: 0, z: 2.4 }; }, /spawn is not free/);
  bad((s) => { s.spaces[2].items.push({ k: 'cubbies', x: 3.4, z: 0, w: 1.6, face: 'W' }, { k: 'cubbies', x: 3.4, z: 0.9, face: 'W' }, { k: 'cubbies', x: 2.6, z: 1.3 }); s.spaces[2].items.push({ k: 'bookstack', x: 1.4, z: 2.4, w: 3.6 }); s.spaces[2].items.push({ k: 'bookstack', x: 0.2, z: 1, w: 0.6, d: 3 }); }, /cannot be reached|approach is blocked/);
  bad((s) => { s.spaces[2].items.push({ k: 'plant', x: 0, z: 0, react: 'dance' }); }, /react dance/);
  bad((s) => { s.spaces[2].items.push({ k: 'plant', x: 0, z: 0, react: { kind: 'custom', fn: 'missing' } }); }, /custom react needs/);
  bad((s) => { for (let i = 0; i < 9; i++) s.spaces[0].items.push({ k: 'plant', x: -12 + i, z: -12, react: 'bob' }); }, /more than 8 reactive/);
  bad((s) => { s.spaces[2].items[0].react = { kind: 'bob', say: { zh: 'x', en: 'y' } }; }, /react say: zh has no Chinese/);
});

test('walking: A* goes round things and its legs are clear; sliding keeps to free ground; steps up to 0.45 m', () => {
  const room = { id: 'r', w: 8, d: 6, height: 3, floor: 'wood', ceiling: 'flat', theme: 'paper', representative: true, doors: [],
    items: [{ k: 'bookstack', x: 0, z: 0.6, w: 1, d: 4.4 }, { k: 'platform', x: 3, z: 0, w: 1.6, d: 1.6, h: 0.3 }, { k: 'platform', x: -3, z: -1.8, w: 1.4, d: 1.4, h: 0.8 }] };
  const g = P.grid(room), a = { x: -3, z: 1.5 }, b = { x: 3, z: -2 }, way = P.path(g, a, b);
  assert.ok(way.length >= 3, 'round the stack');
  for (let i = 1; i < way.length; i++) assert.ok(P.clear(g, way[i - 1], way[i]));
  assert.ok(Math.hypot(way.at(-1).x - b.x, way.at(-1).z - b.z) < 1e-6);
  assert.ok(P.path(g, a, { x: 3, z: 0 }).length, 'onto a 0.3 m platform');
  assert.ok(Math.abs(P.heightAt(g, { x: 3, z: 0 }) - 0.3) < 1e-6);
  const top = P.path(g, a, { x: -3, z: -1.8 }), end = top.at(-1);
  assert.ok(!top.length || Math.abs(P.heightAt(g, end)) < 1e-6, 'never up 0.8 m in one step');
  let p = { x: -1, z: 0 }; for (let i = 0; i < 40; i++) p = P.slide(g, p, 0.05, 0.02); assert.ok(P.freeAt(g, p) && p.x < 0, 'stopped by the stack, slid along it');
  const h = new P.Heap(); [5, 1, 4, 2, 3].forEach((k) => h.push(k, 'v' + k)); assert.deepStrictEqual([1, 2, 3, 4, 5].map(() => h.pop()), ['v1', 'v2', 'v3', 'v4', 'v5']);
});

test('the camera: tall things between the eye and the hero pull it in; low ones and buildings do not', () => {
  const yard = { id: 'y', outdoor: true, w: 20, d: 20, items: [{ k: 'gate', x: 0, z: 5, w: 5 }, { k: 'bench', x: 0, z: -5 }, { k: 'building', style: 'modern', x: 6, z: -6, w: 6, d: 4, h: 5 }, { k: 'tree', x: -5, z: 0 }] };
  const occ = P.occluders(yard); assert.strictEqual(occ.length, 2, 'the gate and the tree');
  const t = P.firstHit(occ, { x: 0, y: 0.8, z: 0 }, { x: 0, y: 4, z: 9 }); assert.ok(t > 0.4 && t < 0.6, 'stops at the gate: ' + t);
  assert.strictEqual(P.firstHit(occ, { x: 0, y: 0.8, z: 0 }, { x: 0, y: 4, z: -9 }), 1, 'over the bench');
  assert.ok(P.firstHit(occ, { x: 0, y: 0.8, z: 0 }, { x: -9, y: 3.5, z: 0 }) < 1, 'into the crown of the tree');
});

test('reactive props: a word or an object, spelled out with defaults', () => {
  assert.deepStrictEqual(P.reactOf({ react: 'spin' }), { kind: 'spin', r: 2.2, amount: 1, speed: 1, say: null, fn: null });
  assert.deepStrictEqual(P.reactOf({ react: { kind: 'custom', fn: 'sway', r: 3 } }), { kind: 'custom', r: 3, amount: 1, speed: 1, say: null, fn: 'sway' });
  assert.strictEqual(P.reactOf({}), null);
  for (const k of P.REACTS) assert.match(read('school-interiors/engine.js'), new RegExp(`case '${k}'`), k + ' is moved by the engine');
});

test('the kit: every name in plan.js is drawn by kit.js and nothing else', () => {
  const src = read('school-interiors/kit.js'), body = src.slice(src.indexOf('/* KIT:BEGIN */'), src.indexOf('/* KIT:END */'));
  const drawn = [...body.matchAll(/^\s*'([a-z-]+)':\s*\(/gm)].map((m) => m[1]).sort();
  assert.deepStrictEqual(drawn, [...P.KIT_NAMES].sort());
});

test('words: zh and en for every line; the language comes from ?lang=, then School City, then the browser', () => {
  for (const [k, v] of Object.entries(W.UI)) { assert.ok(CJK.test(v.zh), k); assert.ok(v.en && !CJK.test(v.en), k); }
  assert.strictEqual(W.pickLang({ param: 'zh', chosen: 'en' }), 'zh');
  assert.strictEqual(W.pickLang({ param: 'fr', chosen: 'en', browser: ['zh-CN'] }), 'en');
  assert.strictEqual(W.pickLang({ browser: ['zh-TW', 'en'] }), 'zh');
  assert.strictEqual(W.pickLang({ browser: ['de-DE', 'zh'] }), 'en');
  assert.strictEqual(W.pickLang({}), 'en');
  assert.strictEqual(W.LANG_KEY, (read('little-city/src/i18n/index.ts').match(/LANG_KEY = '([^']+)'/) || [])[1]);
  assert.strictEqual(W.t('en', 'found', { n: 2, all: 9 }), 'Found 2/9');
});

test('the look: a copy of character.ts, kept in step, and anything odd falls back', () => {
  const ts = read('little-city/src/school/character.ts'), list = (name) => JSON.parse((ts.match(new RegExp(`export const ${name} = (\\[[^\\]]*\\])`)) || [])[1].replace(/'/g, '"'));
  for (const n of ['SKINS', 'HAIRS', 'TOPS', 'BOTTOMS', 'HAT_COLORS']) assert.deepStrictEqual(W[n], list(n), n);
  const ids = (name) => [...ts.slice(ts.indexOf(`export const ${name}`)).split('];')[0].matchAll(/id: '([a-z]+)'/g)].map((m) => m[1]);
  assert.deepStrictEqual(W.HAIR_STYLES, ids('HAIR_STYLES')); assert.deepStrictEqual(W.HATS, ids('HATS'));
  assert.match(ts, new RegExp(`CHARACTER_KEY = '${W.CHARACTER_KEY.replace(/[.:]/g, '\\$&')}'`));
  assert.match(ts, new RegExp(`NAME_MAX = ${W.NAME_MAX}\\b`));
  const def = ts.slice(ts.indexOf('DEFAULT_CHARACTER: Character = {')).split('};')[0];
  for (const [k, v] of Object.entries(W.DEFAULT_CHARACTER)) assert.ok(def.includes(`${k}: ${typeof v === 'string' ? `'${v}'` : v}`), 'default ' + k);
  const store = (v) => ({ getItem: () => v });
  assert.deepStrictEqual(W.readCharacter(store(null)), W.DEFAULT_CHARACTER);
  assert.deepStrictEqual(W.readCharacter(store('{nope')), W.DEFAULT_CHARACTER);
  const c = W.readCharacter(store(JSON.stringify({ name: ' <b>Ana\u0007</b> 123456789 ', skin: '#5f3b27', hat: 'crown', hairStyle: 'bun', dress: 'yes' })));
  assert.strictEqual(c.name, 'bAna/b 12345'); assert.strictEqual(c.skin, '#5f3b27'); assert.strictEqual(c.hat, 'none'); assert.strictEqual(c.hairStyle, 'bun'); assert.strictEqual(c.dress, false);
});

test('the page: three.js from School City through an importmap, no display-layer translator, messages only to its own origin', () => {
  const html = read('school-interiors/index.html'), eng = read('school-interiors/engine.js');
  const map = JSON.parse(html.match(/<script type="importmap">([^<]+)<\/script>/)[1]);
  assert.strictEqual(map.imports.three, '../school-city/vendor/three/three.module.js');
  assert.ok(fs.existsSync(path.join(dir, map.imports.three)), 'the vendored three.js is there');
  assert.ok(!/minest-lang\.js/.test(html + eng), 'no minest-lang.js');
  assert.ok(html.indexOf('plan.js') < html.indexOf('words.js') && html.indexOf('words.js') < html.indexOf('engine.js'));
  assert.ok(!/postMessage\([^)]*['"]\*['"]/.test(eng), "never posts to '*'");
  assert.match(eng, /postMessage\([^;]*location\.origin\)/);
  assert.match(eng, /e\.source !== host \|\| e\.origin !== location\.origin/);
  assert.match(eng, /type: 'minest-interior'/);
  for (const op of ['hello', 'ready', 'skill', 'leave', 'poi']) assert.match(eng, new RegExp(`send\\('${op}'`), op);
  assert.match(eng, /location\.href = '\.\.\/school-city\/'/, 'on its own, ✕ goes back to School City');
  assert.match(eng, /k === 'escape'/);
  assert.match(eng, /prefers-reduced-motion/);
  assert.match(eng, /setPixelRatio\(Math\.min\(coarse \? 1\.5 : 2/);
  for (const f of Object.values(P.SCENE_FILES)) assert.ok(!html.includes(f), f + ' is loaded on demand, not by a tag');
  assert.ok(!/fetch\(|XMLHttpRequest|import\(['"]https?:/.test(eng), 'nothing from the network but the page’s own files');
});
