/* The Type Workshop's display bay and gallery door in a real page (headless Chrome).
   Needs Playwright (it serves the repo itself):
     PLAYWRIGHT_CORE=<checkout>/node_modules/playwright-core node tools/visual-engine/browser-workshop.cjs */
const assert = require('assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
(async () => {
  const server = process.env.VE_ORIGIN ? null : await require('./serve.cjs')(0);
  const ORIGIN = process.env.VE_ORIGIN || 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-gl=angle'] });
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 860 } }), p = await ctx.newPage();
  p.on('console', m => { if (m.type() === 'error' && !/favicon\.ico/.test(m.location().url || '')) errors.push(m.text() + ' ' + (m.location().url || '')); }); p.on('pageerror', e => errors.push(e.message));
  const W = (f, a) => p.evaluate(f, a);
  const idle = why => p.waitForFunction(() => !__workshop.state.busy && !__workshop.gallery.state.moving, null, { polling: 200, timeout: 90000 }).catch(() => { throw new Error('never came to rest: ' + why); });

  /* ten words already made and boxed on the shelf (making them is the workshop's own business) */
  await p.goto(ORIGIN + '/type3d/workshop.html');
  await W(() => {
    const words = ['DREAM', 'OCEAN', 'LIGHT', 'MAGIC', 'HOPE', 'WONDER', 'CREATE', 'EXPLORE', 'DISCOVER', 'IMAGINE'], modes = ['neon', 'carve', 'orb', 'card', 'print', 'stone', 'trophy', 'neon', 'ice', 'install'];
    const list = { id: 'mtwl_test', title: 'Sample · ten words', entries: words.map((w, i) => ({ id: 'e' + i, text: w })) };
    const items = words.map((w, i) => ({ v: 1, id: 'mtw_t' + i, word: w, listId: list.id, entryId: 'e' + i, mode: modes[i], look: { gas: ['neon', 'argon', 'helium', 'xenon'][i % 4], scale: 1 }, pack: 'boxed', use: 'stored', loc: { kind: 'shelf', shelf: 'main', slot: i }, made: 1000 + i, updated: 1000 + i }));
    localStorage.clear(); localStorage.setItem('mtw.lists.v1', JSON.stringify([list])); localStorage.setItem('mtw.items.v1', JSON.stringify(items));
  });
  await p.goto(ORIGIN + '/type3d/workshop.html?dtmax=0.2');
  await p.waitForFunction(() => window.__workshop && __workshop.state.items === 10, null, { timeout: 30000 }); await idle('start');
  const stored = () => W(() => JSON.parse(localStorage.getItem('mtw.items.v1')));
  const words0 = (await stored()).map(it => [it.id, it.word, it.mode, it.listId, it.entryId].join()).sort();
  assert.deepEqual(await W(() => __workshop.gallery.state), { open: 0, moving: false, bay: null, standing: 0, shipped: 0, overlay: false, scenes: [] });

  /* the Gallery panel: the list on the shelf, three displays to choose from; nothing to enter yet */
  await p.click('#tabGal');
  assert.match(await p.textContent('#pGal'), /Sample · ten words · 10 words boxed/);
  assert.deepEqual(await W(() => [...document.querySelectorAll('#pGal .acts button')].map(b => b.textContent)), ['Holo wall · 12', 'Modular shelf · 10', 'Orbit · 10', '▸ Enter the gallery']);
  assert(await p.isDisabled('#pGal button:has-text("Enter the gallery")'));

  /* MOUNT on a holo wall: the shutter goes up, the display comes in, the words stand on it, the typist is at the bay */
  await p.click('#pGal button:has-text("Holo wall")');
  await p.waitForFunction(() => __workshop.gallery.state.open > 0.9, null, { polling: 100, timeout: 15000 });
  assert.equal(await W(() => __workshop.flow.phase), 'gallery');
  await idle('mount');
  let st = await W(() => __workshop.gallery.state);
  assert.deepEqual([st.open, st.bay.type, st.bay.n, st.standing, st.shipped], [0, 'holo', 10, 10, 0]);
  let items = await stored();
  for (const it of items) assert.deepEqual([it.use, it.pack, it.loc.kind, it.loc.type, it.loc.shipped], ['displayed', 'open', 'gallery', 'holo', false], it.word);
  assert.deepEqual(items.map(it => it.loc.slot).sort((a, b) => a - b), [...Array(10).keys()]);
  assert.equal(new Set(items.map(it => it.loc.display)).size, 1);
  assert.match(await p.textContent('#pGal'), /In the bay.*Holo wall.*10\/12/s);
  await p.waitForFunction(() => __workshop.flow.phase === 'type', null, { polling: 200, timeout: 30000 });     // the typist is back at the typewriter

  /* one word recalled from Inventory: it leaves the display at once and is boxed onto the shelf again */
  await p.click('#tabInv'); await p.click('#pInv .item[data-id="mtw_t3"] button:has-text("Recall to workshop")');
  assert.equal(await W(() => __workshop.gallery.state.standing), 9);
  await idle('recall');
  const back = (await stored()).find(it => it.id === 'mtw_t3');
  assert.deepEqual([back.use, back.pack, back.loc.kind], ['stored', 'boxed', 'shelf']);

  /* ROLL OUT: through the door; the bay is empty, the sign counts it, Enter is offered */
  await p.click('#tabGal'); await p.click('#pGal button:has-text("Roll out to the gallery")');
  await idle('roll out');
  st = await W(() => __workshop.gallery.state);
  assert.deepEqual([st.open, st.bay, st.standing, st.shipped], [0, null, 0, 1]);
  assert.deepEqual(st.scenes.map(s => [s.listId, s.items.length, s.displays.map(d => d.type + d.itemIds.length).join()]), [['Workshop · Sample · ten words', 9, 'holo-wall9']]);
  assert((await stored()).filter(it => it.loc.kind === 'gallery').every(it => it.loc.shipped));
  assert(!(await p.isDisabled('#pGal button:has-text("Enter the gallery")')));
  /* it is all in the records: after a reload the gallery still holds it */
  await p.reload(); await p.waitForFunction(() => window.__workshop && __workshop.state.items === 10, null, { timeout: 30000 }); await idle('reload');
  assert.equal(await W(() => __workshop.gallery.state.shipped), 1);

  /* BRING BACK, then BACK TO THE SHELF: every word boxed again, each in a slot of its own */
  await p.click('#tabGal'); await p.click('#pGal button:has-text("Bring back")'); await idle('bring back');
  st = await W(() => __workshop.gallery.state); assert.deepEqual([st.bay.n, st.standing, st.shipped], [9, 9, 0]);
  await p.click('#pGal button:has-text("Back to the shelf")'); await idle('back to the shelf');
  items = await stored();
  for (const it of items) assert.deepEqual([it.use, it.pack, it.loc.kind], ['stored', 'boxed', 'shelf'], it.word);
  assert.equal(new Set(items.map(it => it.loc.slot)).size, 10);
  assert.deepEqual(await W(() => __workshop.gallery.state), { open: 0, moving: false, bay: null, standing: 0, shipped: 0, overlay: false, scenes: [] });
  assert.deepEqual(items.map(it => [it.id, it.word, it.mode, it.listId, it.entryId].join()).sort(), words0, 'the words are what they were');

  /* the orbit, rolled out; then ENTER: the Visual Studio opens on what is on show — the same ten ids, on one orbit,
     each in the carrier its craft stands for; its ✕ comes back to the workshop */
  await W(() => __workshop.gallery.mount('mtwl_test', 'orbit')); await idle('mount orbit');
  const turn0 = await W(() => __workshop.gallery.state.standing); assert.equal(turn0, 10);
  await W(() => __workshop.gallery.ship(__workshop.gallery.state.bay.id)); await idle('roll out orbit');
  await p.click('#pGal button:has-text("Enter the gallery")');
  let studio = null;
  for (let i = 0; i < 200 && !studio; i++) { const f = p.frames().find(f => /\/display-v2\/index\.html/.test(f.url())); if (f && await f.evaluate(() => !!window.MinestDisplayStudioV2 && /^Workshop/.test(MinestDisplayStudioV2.activeList.id)).catch(() => false)) studio = f; else await p.waitForTimeout(100); }
  assert(studio, 'the Visual Studio opened on the workshop\'s list');
  const seen = await studio.evaluate(() => { const s = MinestDisplayStudioV2, st = s.getState(); return { list: s.activeList.id, ids: s.activeList.items.map(i => i.id).sort(), words: s.activeList.items.map(i => i.text).sort(), paradigm: st.exhibition.paradigm, displays: st.displays.map(d => d.type + d.itemIds.length), looks: Object.fromEntries(s.activeList.items.map(i => [i.text, st.appearances[i.id].type])), close: !document.getElementById('btn-close-host').hidden }; });
  assert.equal(seen.list, 'Workshop · Sample · ten words'); assert.deepEqual(seen.ids, items.map(it => it.id).sort()); assert.deepEqual(seen.words, items.map(it => it.word).sort());
  assert.deepEqual([seen.paradigm, seen.displays.join(), seen.close], ['curated-museum', 'orbital-carousel10', true]);
  assert.deepEqual([seen.looks.DREAM, seen.looks.OCEAN, seen.looks.LIGHT, seen.looks.MAGIC, seen.looks.WONDER], ['frameless', 'wood-plaque', 'crystal-sphere', 'material-card', 'stele']);
  assert.equal(await W(() => __workshop.gallery.state.overlay), true);
  await studio.click('#btn-close-host');
  await p.waitForFunction(() => !__workshop.gallery.state.overlay && !document.getElementById('galOv'), null, { polling: 100, timeout: 10000 });
  await p.waitForFunction(() => __workshop.gallery.state.open === 0, null, { polling: 200, timeout: 10000 });

  /* controls and readouts: every control on screen is a plate at least 38 px high; the tabs carry the line's counts;
     the readout has a pip for each word of the list; the list you were on is still chosen after a reload */
  await p.waitForFunction(() => __workshop.flow.phase === 'type', null, { polling: 200, timeout: 30000 });     // the typist is back at the typewriter first
  await p.click('#tabLists');
  await p.click('#pLists .lst:has-text("Sample · ten words")'); await p.click('#tabLists');
  assert.equal(await W(() => __workshop.state.listId), 'mtwl_test');
  const ui = await W(() => ({ low: [...document.querySelectorAll('#top button, #tabs button, #ctl button, #msw button, #flow button')].filter(b => b.offsetParent !== null && b.getBoundingClientRect().height < 38).map(b => b.id || b.textContent.trim()),
    tabs: [...document.querySelectorAll('#tabs button')].map(b => b.textContent.replace(/\s+/g, ' ').trim()), pips: [...document.querySelectorAll('#tgt .pips i')].map(i => i.className || '-').join('') }));
  assert.deepEqual(ui.low, []); assert.deepEqual(ui.tabs, ['Lists 10/10', 'Inventory 10', 'Gallery 10']); assert.equal(ui.pips, 'gggggggggg', 'ten words, all on show');
  await p.click('#tabInv');
  assert.deepEqual(await W(() => [...document.querySelectorAll('#pInv .b')].filter(b => b.getBoundingClientRect().height < 36).length), 0);
  await p.click('#tabInv');
  await p.reload(); await p.waitForFunction(() => window.__workshop && __workshop.state.items === 10, null, { timeout: 30000 }); await idle('second reload');
  assert.equal(await W(() => __workshop.state.listId), 'mtwl_test', 'the list chosen before is chosen again');

  /* the rest of the workshop is as it was: the typewriter still writes */
  await p.waitForFunction(() => __workshop.flow.phase === 'type', null, { polling: 200, timeout: 30000 });
  await W(() => __workshop.type('NEW')); assert.equal(await W(() => document.getElementById('txt').textContent), 'NEW');

  /* a window the size of a side pane (840 × 533): no control lies under another; the typist walks on the open floor (the
     arrows, or a tap on it), a drag turns the view, SIT DOWN brings him back to the typewriter and it types again */
  await W(() => { for (const c of 'NEW') __workshop.backspace(); });
  await p.setViewportSize({ width: 840, height: 533 }); await p.waitForTimeout(400);
  assert.deepEqual(await W(() => ['back', 'tabLists', 'tabInv', 'tabGal', 'viewBtn'].filter(id => { const q = document.getElementById(id).getBoundingClientRect(), e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return !(e && (e.id === id || e.closest('#' + id))); })), []);
  await p.click('#tabGal'); assert.equal(await W(() => document.getElementById('pGal').hidden), false); await p.click('#tabGal');
  const seat = await W(() => __workshop.heroAt);
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight');
  await p.waitForFunction(s => { const a = __workshop.heroAt; return a[0] > s[0] + 0.5 && a[1] >= 1.29; }, seat, { polling: 200, timeout: 20000 });
  assert.equal(await W(() => __workshop.flow.phase), 'gallery');
  await p.mouse.move(420, 200); await p.mouse.down(); await p.mouse.move(300, 230, { steps: 6 }); await p.mouse.up();
  assert(await W(() => __workshop.look.yaw > 0.3), 'a drag turns the view');
  await p.dblclick('#gl', { position: { x: 420, y: 180 } }); assert.equal(await W(() => __workshop.look.yaw), 0, 'a double tap puts the view back');
  await p.click('#flow button[data-f="home"]');
  await p.waitForFunction(() => __workshop.flow.phase === 'type', null, { polling: 200, timeout: 30000 });
  assert.deepEqual(await W(() => __workshop.heroAt), seat);
  await W(() => __workshop.type('OK')); assert.equal(await W(() => document.getElementById('txt').textContent), 'OK');

  assert.deepEqual(errors, []);
  await browser.close(); if (server) server.close();
  console.log('PASS: type workshop in the page — mount on a display, recall one word, roll out, reload, bring back, back to the shelf, orbit, enter the Visual Studio on what is on show, come back, controls and readouts, walking and looking round');
})().catch(e => { console.error(e); process.exit(1); });
