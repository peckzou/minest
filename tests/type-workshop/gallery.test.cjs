/* The Type Workshop's gallery line (type3d/gallery.js, gallery-bay.js, and the hooks in type3d/workshop.html):
   boxed words → a display → the gallery, and the gallery as the Visual Studio (display-v2) reads it.
   Run from the repo root. */
const fs = require('fs'), assert = require('assert/strict');
const read = f => fs.readFileSync(f, 'utf8'), plain = x => JSON.parse(JSON.stringify(x));

(async () => {
  const G = await import('../../type3d/gallery.js'), S = await import('../../display-v2/core/schema.js'), IG = await import('../../display-v2/core/item-generator.js');
  const page = read('type3d/workshop.html');

  /* the workshop's own pure block (between its PURE markers), run here with its glyph table stubbed */
  const pure = page.slice(page.indexOf('/* ==== PURE:BEGIN'), page.indexOf('/* ==== PURE:END'));
  const W = new Function('strokeGlyph', 'strokeAdvance', 'STROKE_CHARS', pure + '\nreturn { normalizeItems, allocSlot, makeItem, SHELVES, sanitizeItem, deriveProgress };')(() => ({ w: 0.6 }), () => 0.4, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789');

  const WORDS = ['DREAM', 'OCEAN', 'LIGHT', 'MAGIC', 'HOPE', 'WONDER', 'CREATE', 'EXPLORE', 'DISCOVER', 'IMAGINE', 'ELEVEN', 'TWELVE', 'THIRTEEN'];
  const list = { id: 'L', title: 'Sample · ten words', entries: WORDS.map((w, i) => ({ id: 'e' + i, text: w })) };
  const modes = Object.keys(G.CRAFT_LOOK);
  const fresh = () => WORDS.map((w, i) => Object.assign(W.makeItem({ word: w, listId: 'L', entryId: 'e' + i, mode: modes[i % modes.length], now: 1000 + i }), { id: 'it' + i, pack: 'boxed', use: 'stored', loc: { kind: 'shelf', shelf: 'main', slot: i } }));

  /* every craft the workshop has stands for a carrier, a material and a text effect the Visual Studio knows */
  const crafts = ['neon', ...page.match(/for \(const \[id, label\] of \[(.*?)\]\) MODES\[id\]/s)[1].match(/\['(\w+)'/g).map(x => x.slice(2, -1))];
  assert.equal(crafts.length, 14); assert.deepEqual(Object.keys(G.CRAFT_LOOK).sort(), crafts.slice().sort(), 'a look for every craft, and no other');
  const mats = new Set(IG.UNIVERSAL_MATERIALS.map(m => m.id)), fx = new Set(IG.UNIVERSAL_TEXT_EFFECTS.map(e => e.id));
  for (const [m, l] of Object.entries(G.CRAFT_LOOK)) { assert(S.CARRIER_TYPES.includes(l.type), m + ' carrier'); assert(mats.has(l.material), m + ' material'); assert(fx.has(l.textEffect), m + ' text effect'); }
  for (const k of G.DISPLAY_KINDS) assert(S.DISPLAY_TYPES.includes(k.studio), k.id);

  /* slots: as many as the display holds, each with room for a word of its slot width */
  for (const k of G.DISPLAY_KINDS) {
    const P = [...Array(k.cap)].map((_, i) => G.slotPose(k.id, i));
    for (let i = 0; i < k.cap; i++) for (let j = i + 1; j < k.cap; j++) {
      const a = P[i], b = P[j], sameRow = Math.abs(a.y - b.y) < 0.01, d = Math.hypot(a.x - b.x, a.z - b.z);
      if (sameRow) assert(d >= k.slotW - 1e-9, `${k.id}: slots ${i} and ${j} are ${d.toFixed(3)} m apart`); else assert(Math.abs(a.y - b.y) >= 0.3, k.id + ': rows apart');
    }
    for (const p of P) assert(Math.abs(p.x) <= 0.6 && p.y > 0.3 && p.y < 1.3, k.id + ' inside its frame');
  }
  /* the orbit turns: a slot keeps its ring and its distance from the column; the two rings go opposite ways */
  for (const t of [0, 0.7, 3]) for (let i = 0; i < 10; i++) { const p = G.slotPose('orbit', i, t); assert(Math.abs(Math.hypot(p.x, p.z) - G.ORBIT.r) < 1e-9); assert.equal(p.y, G.slotPose('orbit', i, 0).y); }
  assert(G.slotPose('orbit', 0, 0.3).angle > G.slotPose('orbit', 0, 0).angle && G.slotPose('orbit', 5, 0.3).angle < G.slotPose('orbit', 5, 0).angle);

  /* MOUNT: the boxed words of the list, in the list's order, as many as fit; the rest are counted */
  let items = fresh();
  const order = list.entries.map(e => e.id);
  const plan = G.mountPlan(items, { listId: 'L', type: 'shelf', displayId: 'd1', entryOrder: order });
  assert.deepEqual(plan.mount.map(m => m.id), items.slice(0, 10).map(it => it.id)); assert.deepEqual(plan.mount.map(m => m.slot), [...Array(10).keys()]); assert.equal(plan.left, 3);
  assert.equal(G.mountPlan(items, { listId: null, type: 'shelf', displayId: 'd1' }).mount.length, 0, 'another list\'s words are not taken');
  assert.equal(G.mountPlan(items, { listId: 'L', type: 'holo', displayId: 'd1', entryOrder: order, busy: new Set(['it0']) }).mount[0].id, 'it1', 'a word that is moving is left out');
  const before = JSON.stringify(items.map(it => [it.id, it.word, it.mode, it.listId, it.entryId, it.look, it.made]));
  for (const m of plan.mount) G.applyMount(items.find(it => it.id === m.id), 'd1', 'shelf', m.slot, 2000);
  assert.equal(JSON.stringify(items.map(it => [it.id, it.word, it.mode, it.listId, it.entryId, it.look, it.made])), before, 'mounting changes where a word is, not the word');
  let d = G.galleryDisplays(items);
  assert.deepEqual(d.map(x => [x.id, x.type, x.listId, x.shipped, x.items.length]), [['d1', 'shelf', 'L', false, 10]]);
  assert.deepEqual(d[0].items.map(it => it.loc.slot), [...Array(10).keys()]); assert.equal(G.bayDisplay(items).id, 'd1');
  assert.deepEqual(G.freeSlots(items, 'd1', 'shelf'), []); assert.equal(G.mountPlan(items, { listId: 'L', type: 'shelf', displayId: 'd1', entryOrder: order }).mount.length, 0, 'a full display takes no more');
  assert.deepEqual(G.studioScenes([list], items), [], 'what stands in the bay is not in the gallery yet');
  /* the workshop's own repair pass leaves mounted words alone, and their shelf slots are free again */
  assert.deepEqual(W.normalizeItems(items).map(it => it.id), []);
  assert.deepEqual(W.allocSlot(items, W.SHELVES), { kind: 'shelf', shelf: 'main', slot: 0 });
  assert.deepEqual(W.deriveProgress(items).L.e0, 'it0', 'a mounted word still counts as made');

  /* ROLL OUT, and the rest onto a second display */
  for (const it of d[0].items) G.applyShip(it, true, 3000);
  assert.equal(G.bayDisplay(items), null);
  const plan2 = G.mountPlan(items, { listId: 'L', type: 'orbit', displayId: 'd2', entryOrder: order });
  assert.deepEqual(plan2.mount.map(m => m.id), ['it10', 'it11', 'it12']);
  for (const m of plan2.mount) G.applyMount(items.find(it => it.id === m.id), 'd2', 'orbit', m.slot, 4000);
  assert.deepEqual(G.galleryDisplays(items).map(x => [x.id, x.shipped]), [['d2', false], ['d1', true]], 'newest first'); assert.equal(G.bayDisplay(items).id, 'd2');

  /* the gallery as the Visual Studio reads it: only what was rolled out, each word once, in its display, in its craft's look */
  let scenes = G.studioScenes([list], items);
  assert.equal(scenes.length, 1); assert.equal(scenes[0].listId, 'Workshop · Sample · ten words');
  let got = S.importV2Config(plain(scenes[0]), []);
  assert.deepEqual(got.list.items.map(i => [i.id, i.text]), items.slice(0, 10).map(it => [it.id, it.word]));
  assert.deepEqual(got.state.displays.map(x => [x.id, x.type, x.itemIds]), [['d1', 'modular-shelf', items.slice(0, 10).map(it => it.id)]]);
  assert.equal(got.state.exhibition.paradigm, 'curated-museum');
  for (const it of items.slice(0, 10)) { const a = got.state.appearances[it.id], l = G.CRAFT_LOOK[it.mode]; assert.deepEqual([a.type, a.material, a.textEffect], [l.type, l.material, l.textEffect], it.word + ' made by ' + it.mode); }
  for (const it of G.galleryDisplays(items)[0].items) G.applyShip(it, true, 5000);
  scenes = G.studioScenes([list], items); got = S.importV2Config(plain(scenes[0]), []);
  assert.deepEqual(got.state.displays.map(x => x.type + x.itemIds.length), ['modular-shelf10', 'orbital-carousel3']);
  assert.equal(new Set(got.state.displays.flatMap(x => x.itemIds)).size, 13);
  /* two lists out there are two scenes, the one touched last comes last (it is the one shown) */
  const free = Object.assign(W.makeItem({ word: 'SOLO', mode: 'orb', now: 9 }), { id: 'f1' }); G.applyMount(free, 'd3', 'holo', 0, 6000); G.applyShip(free, true, 6000);
  scenes = G.studioScenes([list], items.concat(free));
  assert.deepEqual(scenes.map(s => s.listId), ['Workshop · Sample · ten words', 'Workshop · Free typing']);
  /* BRING BACK: the display is in the bay again and out of the gallery */
  for (const it of items.filter(it => it.loc.display === 'd1')) G.applyShip(it, false, 7000);
  assert.equal(G.bayDisplay(items).id, 'd1'); assert.deepEqual(S.importV2Config(plain(G.studioScenes([list], items)[0]), []).state.displays.map(x => x.id), ['d2']);
  /* a record without the gallery fields is read as it always was */
  assert.equal(W.sanitizeItem({ id: 'x', word: 'X', loc: { kind: 'gallery', display: 'd9', type: 'holo', slot: 2, shipped: true } }).loc.display, 'd9');

  /* the hooks in the workshop page, and what the bay leans on from display-v2-plus */
  for (const k of ["import { installGallery } from './gallery-bay.js'", 'const gallery = installGallery({', 'gallery.sync();', 'gallery.update(dt, time)', 'gallery.render()', "id=\"tabGal\"", "id=\"pGal\"", "kind === 'gallery'", "flow.phase = 'gallery'", 'targets.push(...gallery.pickables())'])
    assert(page.includes(k), 'workshop.html: ' + k);
  const bay = read('type3d/gallery-bay.js'), wrap = read('display-v2-plus/index.html'), addon = read('display-v2-plus/addon.js');
  assert(bay.includes("'../display-v2-plus/index.html?from=workshop'") && bay.includes("op: 'open-scenes'") && bay.includes("m.op === 'studio-ready'"));
  assert(wrap.includes("m.op === 'open-scenes'") && wrap.includes("'studio-ready'")); assert(addon.includes("m.op === 'open-scenes'") && addon.includes("op: 'studio-ready'"));
  /* the tool wall: every craft has its own set of four tools the wall can draw, and no two sets are the same */
  const TK = await import('../../type3d/toolkits.js');
  assert.deepEqual(Object.keys(TK.KITS).sort(), crafts.slice().sort());
  for (const [c, k] of Object.entries(TK.KITS)) { assert.equal(k.length, 4, c); assert.equal(new Set(k).size, 4, c); for (const t of k) assert(TK.TOOL_NAMES.includes(t), c + ': ' + t); }
  assert.equal(new Set(Object.values(TK.KITS).map(k => k.slice().sort().join())).size, 14);
  const tkSrc = read('type3d/toolkits.js'); for (const t of TK.TOOL_NAMES) assert(new RegExp('\\n    ' + t + ': g =>').test(tkSrc), 'a drawing for ' + t);
  for (const k of ["import { installToolkits } from './toolkits.js'", 'toolkits.update(dt)', 'id="hudKey"', 'id="hintKey"', 'const HALL = {', 'wallSeg(DL, DR, GDOOR.h, 3.6)', 'function walkTo(', 'function navPath(', 'panel.rotation.x = 0.6;']) assert(page.includes(k), 'workshop.html: ' + k);
  for (const f of ['type3d/gallery.js', 'type3d/gallery-bay.js', 'type3d/toolkits.js', 'type3d/diorama-sfx.js', 'type3d/diorama-machines.js', 'type3d/card-workshop.js']) assert(!/https?:\/\//.test(read(f)), f + ': nothing from another site');
  assert(!read('.vercelignore').split('\n').some(l => /^\/?type3d/.test(l)), 'type3d/ is deployed');

  /* Pop-Up Diorama mechanical spring dynamics & rig mapping */
  const DM = await import('../../type3d/diorama-machines.js');
  for (const c of crafts) assert(DM.RIG_SPECS[DM.rigKindForMode(c)], 'every craft maps to a 3D fabrication rig: ' + c);
  assert.equal(DM.rigKindForMode('print'), 'print');
  assert.equal(DM.rigKindForMode('carve'), 'carve');
  assert.equal(DM.rigKindForMode('card'), 'card');
  assert.equal(DM.rigKindForMode('trophy'), 'laser');
  {
    let x = -1.76, v = 0, maxOvershoot = -99;
    for (let i = 0; i < 120; i++) {
      [x, v] = DM.stepSpring(x, v, 0, 138, 12.6, 1 / 60);
      if (x > maxOvershoot) maxOvershoot = x;
    }
    assert(maxOvershoot > 0.04, 'underdamped spring exhibits weighty mechanical inertia overshoot');
    assert(Math.abs(x) < 0.005 && Math.abs(v) < 0.05, 'spring settles cleanly into locked detent');
  }

  /* Integrated Gallery Card & Artifact Forge: 14 styles × 6 carriers + 4-step pipeline round-trip cleanly into Display V2 studioScenes */
  const CW = await import('../../type3d/card-workshop.js');
  assert.equal(CW.GALLERY_CARD_STYLES.length, 14);
  assert.equal(CW.GALLERY_CARD_CARRIERS.length, 6);
  assert.equal(CW.CRAFT_STEPS.length, 4);
  for (const st of CW.GALLERY_CARD_STYLES) {
    for (const cr of CW.GALLERY_CARD_CARRIERS) {
      const look = CW.cardStudioLook({ style: st.id, carrier: cr.id });
      assert(S.CARRIER_TYPES.includes(look.type), `card carrier ${cr.id} -> ${look.type}`);
      assert(mats.has(look.material), `card style ${st.id} -> ${look.material}`);
      assert(fx.has(look.textEffect), `card effect ${st.id} -> ${look.textEffect}`);
    }
  }
  {
    const ribbonItem = Object.assign(
      W.makeItem({ word: 'AURORA', listId: 'L', entryId: 'e0', mode: 'card', cardSpec: { style: 'silk-ribbon', carrier: 'ribbon', subtitle: '极光 · 丝带锦缎横幅', tag: 'SILK', depth: 1.4 }, now: 8000 }),
      { id: 'card_1' }
    );
    const metalItem = Object.assign(
      W.makeItem({ word: 'FORGE', listId: 'L', entryId: 'e1', mode: 'card', cardSpec: { style: 'brass-metal', carrier: 'card', subtitle: '锻造 · 巴洛克黄铜卡', tag: 'METAL', depth: 1.6 }, now: 8010 }),
      { id: 'card_2' }
    );
    G.applyMount(ribbonItem, 'dc1', 'holo', 0, 8100);
    G.applyMount(metalItem, 'dc1', 'holo', 1, 8110);
    G.applyShip(ribbonItem, true, 8200);
    G.applyShip(metalItem, true, 8210);
    const sc = G.studioScenes([list], [ribbonItem, metalItem]);
    assert.equal(sc.length, 1);
    const imp = S.importV2Config(plain(sc[0]), []);
    assert.equal(imp.list.items[0].subtitle, '极光 · 丝带锦缎横幅');
    assert.equal(imp.state.appearances.card_1.type, 'ribbon');
    assert.equal(imp.state.appearances.card_1.material, 'crimson-lacquer');
    assert.equal(imp.state.appearances.card_2.type, 'material-card');
    assert.equal(imp.state.appearances.card_2.material, 'brushed-brass');

    /* 3D Geneva Mode Console, Sub-Option Pipe Sync, 3D Sample Swatch Fan & Interactive Card Bench invariants */
    assert(!page.includes('id="rigStrip"'), '2D floating emoji rigStrip removed in favor of 3D console');
    for (const k of ['const modeConsole = (() => {', 'const deskPalette = (() => {', 'function applyPaletteColor(', 'PALETTE_SWATCHES', 'subValves', 'diorama.triggerSubOptionSwitch(', 'cardWorkshop.bench3D', 'function rayOrTouchHit(', 'function setDeskZone(', "id = 'deskFocus'"])
      assert(page.includes(k), 'workshop.html 3D console, sub-options, touch magnet & sample bench: ' + k);
    const dmSrc = read('type3d/diorama-machines.js'), cwSrc = read('type3d/card-workshop.js');
    for (const k of ['function triggerSubOptionSwitch(', 'sightGlassMat', 'purgeRing', 'billetCarriage', 'filterWheel'])
      assert(dmSrc.includes(k), 'diorama-machines.js sub-option FX: ' + k);
    for (const k of ['const bench3D = (() => {', 'SAMPLE ARCHIVE', 'dieCutHead', 'airbrushRig', 'typeRoller', 'advanceToStage'])
      assert(cwSrc.includes(k), 'card-workshop.js 3D sample fan & physical stages: ' + k);
    const tinted = W.makeItem({ word: 'PRISM', mode: 'neon', customColor: '#38BDF8', cardSpec: CW.normalizeCardSpec({ style: 'silk-ribbon', carrier: 'ribbon', customColor: '#38BDF8' }), now: 9000 });
    assert.equal(tinted.look.customColor, '#38bdf8');
    assert.equal(tinted.cardSpec.customColor, '#38bdf8');
    assert.equal(W.sanitizeItem({ id: 'bad', word: 'BAD', look: { gas: 'neon', scale: 1, customColor: 'not-a-hex' } }).look.customColor, undefined);
  }

  console.log('PASS: type workshop gallery + diorama spring physics + integrated gallery card workshop');
})().catch(e => { console.error(e); process.exit(1); });
