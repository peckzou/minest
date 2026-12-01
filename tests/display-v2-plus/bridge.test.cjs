/* display-v2-plus: the Visual Engine's flat views joined to the 3D studio (display-v2/) without changing it.
   Checked against display-v2's own modules as they are: what the studio writes, the flat engines read; what they
   write back, the studio's importV2Config takes — and an Item not changed on the way comes back as it left.
   Run from the repo root. */
const fs = require('fs'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process');
const read = f => fs.readFileSync(f, 'utf8'), plain = x => JSON.parse(JSON.stringify(x));
const VE = require('../../visual-engine/engine/core.js'), DS = require('../../visual-engine-2/engine/space.js'), BR = require('../../visual-engine/bridge/display-v2.js');

(async () => {
  const S = await import('../../display-v2/core/schema.js'), G = await import('../../display-v2/core/item-generator.js'), A = await import('../../display-v2/core/adapters.js');

  /* every word of the studio has a word here, and every word sent back is one the studio knows */
  for (const c of G.UNIVERSAL_CARRIERS) assert(DS.find(DS.carriers, BR.CARRIER_IN[c.id]), 'carrier ' + c.id);
  for (const m of G.UNIVERSAL_MATERIALS) { assert(BR.MATERIAL_IN[m.id], 'material ' + m.id); assert(VE.find('material', BR.materialIn(m.id)), m.id); if (m.alias) assert(G.resolveMaterialSpec(m.alias).id === m.id); }
  for (const t of S.DISPLAY_TYPES) assert(DS.find(DS.displays, BR.DISPLAY_IN[t]), 'display ' + t);
  for (const d of DS.displays) assert.equal(BR.CAPACITY[d.id], d.capacity, d.id + ': the bridge and the flat engine agree on capacity');
  for (const l of S.LIGHTING_PRESETS) assert(DS.find(DS.lights, BR.LIGHT_IN[l]), 'light ' + l);
  const ids = new Set(G.UNIVERSAL_MATERIALS.map(m => m.id)), effects = new Set(G.UNIVERSAL_TEXT_EFFECTS.map(e => e.id));
  for (const [k, v] of Object.entries(BR.MATERIAL_OUT)) { assert(ids.has(v[0]), k + ' → ' + v[0]); assert(effects.has(v[1]), k + ' → ' + v[1]); }
  for (const c of Object.values(BR.CARRIER_OUT)) assert(S.CARRIER_TYPES.includes(c), c);
  for (const d of Object.values(BR.DISPLAY_OUT)) assert(S.DISPLAY_TYPES.includes(d), d);
  for (const l of Object.values(BR.LIGHT_OUT)) assert(S.LIGHTING_PRESETS.includes(l), l);
  /* each of the studio's seven carriers has its own in the flat hall and comes back as itself; the 0.1 engine has all but the sphere */
  for (const c of G.UNIVERSAL_CARRIERS) assert.equal(BR.CARRIER_OUT[BR.CARRIER_IN[c.id]], c.id, c.id + ' there and back');
  assert.equal(new Set(G.UNIVERSAL_CARRIERS.map(c => BR.CARRIER_IN[c.id])).size, 7);
  for (const c of ['frameless', 'ribbon', 'stele', 'capsule', 'wood-plaque', 'material-card']) {
    const one = { id: 'l', title: 'L', items: [{ id: 'a', text: 'Alpha' }, { id: 'b', text: 'Beta' }] }, st = { appearances: { a: { type: c, material: 'oak' }, b: { type: c, material: 'oak' } }, displays: [{ id: 'd', type: 'modular-shelf', itemIds: ['a', 'b'] }] };
    const sc = BR.fromStudio(one, st);
    assert.equal(sc.config.look.carrier, BR.CARRIER_IN[c]); assert.equal(sc.preset.carrier, BR.CARRIER_IN[c]); assert.deepEqual(VE.resolvePreset(sc.preset).notes, [], c + ': a 0.1 preset the engine allows');
    assert.equal(BR.toStudio(sc.items, DS.normalizeConfig(sc.config, sc.items).config, { listId: 'l' }).appearances.a.type, c);
  }
  assert.equal(BR.fromStudio({ items: [{ id: 'a', text: 'A' }] }, { appearances: { a: { type: 'crystal-sphere', material: 'clear-glass' } } }).preset.carrier, 'capsule');
  /* with Minest's card styles loaded (as in the page) the nearer material is taken, and each still goes back to a studio id */
  const fresh = () => { for (const k of Object.keys(require.cache)) if (/visual-engine\/(engine\/core|bridge\/display-v2)\.js$/.test(k)) delete require.cache[k]; return [require('../../visual-engine/engine/core.js'), require('../../visual-engine/bridge/display-v2.js')]; };
  const [VE2, BR2] = fresh();
  VE2.addLibraryMaterials(['lacquer', 'liquid-glass', 'porcelain', 'chrome', 'noir-gold', 'kintsugi-jade', 'mother-of-pearl', 'terrazzo', 'acrylic', 'leather-foil', 'velvet-theatre', 'stained-glass', 'aurora', 'swiss'].map(id => ({ id, zh: id, name: id, cat: 'light' })));
  assert.deepEqual(['crimson-lacquer', 'clear-glass', 'porcelain', 'liquid-mercury'].map(BR2.materialIn), ['lacquer', 'liquid-glass', 'porcelain', 'chrome']);
  assert.deepEqual(['crimson-lacquer', 'clear-glass', 'porcelain'].map(BR.materialIn), ['wood', 'metal', 'paper'], 'without the card styles: the base material');
  for (const m of VE2.materials) assert(ids.has(BR2.materialOut(m.id)[0]), m.id);

  /* the studio's three built-in lists, each with its default scene */
  const lists = [S.createAcceptance30List(), G.createMvp100WordsList(), S.createBlueprintExampleList()];
  for (const list of lists) {
    const state = S.createDefaultSceneState(list, { showcaseMode: list.items.length >= 6 ? 'gallery-trio' : 'single-display', paradigm: 'holo-console' });
    const frozen = JSON.stringify([list, state]);
    const scene = BR.fromStudio(plain(list), plain(state));
    /* content: the same ids in the same order, valid Items, nothing dropped */
    assert.deepEqual(scene.items.map(i => i.id), list.items.map(i => i.id), list.id); assert.deepEqual(scene.issues, []);
    for (const it of scene.items) assert.deepEqual(VE.validateItem(it), []);
    assert.deepEqual(scene.items.map(i => i.title), list.items.map(i => i.text));
    /* the scene as a flat config: every Item in the display it was in */
    const norm = DS.normalizeConfig(scene.config, scene.items);
    /* a studio display larger than a flat one holds is shown as parts (id, id~2 …); joined, the parts are that display */
    assert.deepEqual(norm.notes, [], list.id + ': nothing had to be moved to fit');
    for (const d of state.displays) {
      const parts = norm.config.displays.filter(x => x.id === d.id || x.id.startsWith(d.id + '~'));
      assert.deepEqual(parts.flatMap(x => x.itemIds), d.itemIds, list.id + ' ' + d.id + ': the same Items in the same order');
      for (const x of parts) { assert.equal(x.type, BR.DISPLAY_IN[d.type]); assert(x.itemIds.length <= DS.find(DS.displays, x.type).capacity); }
    }
    scene.items.forEach((it, i) => { const l = DS.lookOf(norm.config, it, i), a = BR.lookIn(state.appearances[it.id]); if (!l.fallback) assert.deepEqual([l.carrier, l.material], [a.carrier, a.material], it.id); });
    assert.deepEqual(VE.resolvePreset(scene.preset).notes, [], 'the 0.1 preset is one the engine allows');

    /* back, nothing changed: what the studio's own export → import gives, and Item for Item the appearance it had */
    const opts = { origin: scene.origin, displays: state.displays, exhibition: state.exhibition, listId: list.id };
    const out = BR.toStudio(scene.items, norm.config, opts), viaFlat = S.importV2Config(plain(out), [list]);
    const own = S.importV2Config(plain(S.exportV2Config(state, list, A.getItemAdapterSpec)), [list]);
    assert.equal(viaFlat.list, list, 'the studio finds its own list again'); assert.deepEqual(viaFlat.state, own.state, list.id + ': unchanged there and back');
    assert.deepEqual(out.appearances, plain(state.appearances));

    /* one Item changed in the flat hall: only that Item differs in the studio */
    const changed = plain(norm.config), first = scene.items[0].id, other = BR.lookIn(state.appearances[first]).carrier === 'card' ? 'sphere' : 'card';
    changed.looks[first] = Object.assign({}, changed.looks[first], { carrier: other });
    const out2 = S.importV2Config(plain(BR.toStudio(scene.items, changed, opts)), [list]).state;
    assert.equal(out2.appearances[first].type, BR.CARRIER_OUT[other]);
    for (const it of scene.items.slice(1)) assert.deepEqual(out2.appearances[it.id], own.state.appearances[it.id], it.id + ' untouched');
    /* an Item moved to another display, a display retyped: the studio gets the move and the type, keeps the rest */
    if (norm.config.displays.length > 1) {
      const target = norm.config.displays.find(x => x.id === state.displays[1].id).id, moved = DS.moveItem(norm.config, first, target).config;
      const st3 = S.importV2Config(plain(BR.toStudio(scene.items, moved, opts)), [list]).state;
      assert(st3.displays[1].itemIds.includes(first) && !st3.displays[0].itemIds.includes(first));
      assert.deepEqual(st3.displays.flatMap(d => d.itemIds).sort(), list.items.map(i => i.id).sort());
      assert.deepEqual(st3.displays[2], own.state.displays[2], 'a display not touched stays as it was');
      const retyped = plain(norm.config); retyped.displays[0].type = 'shelf';
      const st4 = S.importV2Config(plain(BR.toStudio(scene.items, retyped, opts)), [list]).state;
      assert.equal(st4.displays[0].type, 'modular-shelf'); assert.equal(st4.displays[0].id, state.displays[0].id);
    }
    /* light: kept when it reads the same here, written when it was changed */
    const lit = plain(norm.config); lit.space.lighting = 'daylight';
    assert.equal(S.importV2Config(plain(BR.toStudio(scene.items, lit, opts)), [list]).state.exhibition.environment.lighting, 'daylight-atrium');
    assert.equal(viaFlat.state.exhibition.paradigm, own.state.exhibition.paradigm);

    /* the 0.1 engine's one look on every Item; the displays and the hall stay */
    const p = BR.presetToStudio(scene.items, { carrier: 'card', material: 'metal', layout: 'grid', motion: 'none' }, { listId: list.id, displays: state.displays, exhibition: state.exhibition });
    const st5 = S.importV2Config(plain(p), [list]).state;
    for (const it of list.items) assert.deepEqual([st5.appearances[it.id].type, st5.appearances[it.id].material], ['material-card', 'titanium-silver']);
    assert.deepEqual(st5.displays, own.state.displays);
    assert.equal(S.importV2Config(plain(BR.presetToStudio(scene.items, { carrier: 'text', material: 'paper', layout: 'list', motion: 'none' }, { listId: list.id })), [list]).state.appearances[first].type, 'frameless');

    /* the studio's files: its V2 JSON and its offline bundle are read */
    const v2json = S.exportV2Config(state, list, A.getItemAdapterSpec), fromFile = BR.read(plain(v2json));
    assert.deepEqual(BR.fromStudio(fromFile.list, fromFile.state).config, scene.config, 'from the V2 JSON: the same arrangement');
    const bundle = G.buildOfflineBundle(list, { id: 'x' }, v2json), fromBundle = BR.read(plain(bundle));
    assert(fromBundle, 'the offline bundle is recognised'); assert.deepEqual(BR.fromStudio(fromBundle.list, fromBundle.state).items.map(i => i.id), list.items.map(i => i.id));
    assert.equal(JSON.stringify([list, state]), frozen, 'nothing of the studio\'s was changed');
  }
  assert.equal(BR.read({ format: 'minest.visual-pack', items: [] }), null); assert.equal(BR.read([{ id: 'a', title: 'A' }]), null); assert.equal(BR.read(null), null);
  /* a flat arrangement made here, with no studio behind it: the studio takes it as a new list */
  const words = VE.normalize(require('../../visual-engine/data/words100.js').items).items, hall = DS.autoArrange(words, DS.templates[0]);
  const fresh2 = S.importV2Config(plain(BR.toStudio(words, hall, { listId: 've-words' })), lists);
  assert.equal(fresh2.list.id, 've-words'); assert.deepEqual(fresh2.list.items.map(i => [i.id, i.text]), words.map(w => [w.id, w.title]));
  assert.deepEqual(fresh2.state.displays.map(d => d.type + d.itemIds.length), ['holo-wall20', 'modular-shelf20', 'orbital-carousel20', 'holo-wall20', 'modular-shelf20']);
  assert.deepEqual([...new Set(Object.values(fresh2.state.appearances).map(a => a.type))].sort(), ['crystal-sphere', 'material-card', 'wood-plaque']);

  /* display-v2/ is as it is on main: this branch adds beside it and changes none of its files */
  let diff = null;
  try { diff = execFileSync('git', ['diff', '--name-only', 'origin/main', '--', 'display-v2', 'tests/display-v2', 'v2-bridge'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) {}   /* no git, or no origin/main, here */
  if (diff !== null) assert.equal(diff, '', 'display-v2/ differs from origin/main');
  /* what the wrapper and the addition lean on is still in the studio */
  const app = read('display-v2/studio/app.js'), page = read('display-v2/index.html');
  for (const k of ['window.MinestDisplayStudioV2 = this', 'openNativeHostPod(url)', 'closeNativeHostPod()', 'mutateState(label, mutator', 'this.nativePodOpen', 'this.availableLists', 'this.selectedItemId']) assert(app.includes(k), 'studio/app.js: ' + k);
  for (const k of ['id="native-host-iframe"', 'v2-island v2-island-tr', 'id="v2-app"']) assert(page.includes(k), 'display-v2/index.html: ' + k);
  const wrap = read('display-v2-plus/index.html'), addon = read('display-v2-plus/addon.js');
  assert(wrap.includes('src="../display-v2/index.html"') && wrap.includes("getElementById('v2-app')") && wrap.includes('addon.js'));
  assert(addon.includes("from '../display-v2/core/schema.js'"));
  for (const f of ['../visual-engine-2/index.html', '../visual-engine/index.html']) { assert(addon.includes(f)); assert(fs.existsSync(path.join('display-v2-plus', f))); }
  assert(!read('.vercelignore').split('\n').some(l => /^\/?(display-v2-plus|visual-engine)/.test(l)), 'the new folders are deployed');
  assert(!/https?:\/\//.test(wrap + addon + read('visual-engine/bridge/embed.js') + read('visual-engine/bridge/display-v2.js')), 'nothing from another site');
  console.log('PASS: display-v2-plus — 3 studio lists there and back unchanged, one change changes one thing, studio files read, display-v2 untouched');
})().catch(e => { console.error(e); process.exit(1); });
