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
  assert.deepEqual(await W(() => [...document.querySelectorAll('#pGal .acts button')].map(b => b.textContent)), ['Holo wall · 12', 'Modular shelf · 10', 'Orbit · 10', '▸ Walk into the gallery', 'Open in the Visual Studio']);
  assert(await p.isDisabled('#pGal button:has-text("Open in the Visual Studio")'));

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
  assert(!(await p.isDisabled('#pGal button:has-text("Open in the Visual Studio")')));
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
  await p.click('#pGal button:has-text("Open in the Visual Studio")');
  let studio = null;
  for (let i = 0; i < 200 && !studio; i++) { const f = p.frames().find(f => /\/display-v2\/index\.html/.test(f.url())); if (f && await f.evaluate(() => !!window.MinestDisplayStudioV2 && /^Workshop/.test(MinestDisplayStudioV2.activeList.id)).catch(() => false)) studio = f; else await p.waitForTimeout(100); }
  assert(studio, 'the Visual Studio opened on the workshop\'s list');
  const seen = await studio.evaluate(() => { const s = MinestDisplayStudioV2, st = s.getState(); return { list: s.activeList.id, ids: s.activeList.items.map(i => i.id).sort(), words: s.activeList.items.map(i => i.text).sort(), paradigm: st.exhibition.paradigm, displays: st.displays.map(d => d.type + d.itemIds.length), looks: Object.fromEntries(s.activeList.items.map(i => [i.text, st.appearances[i.id].type])), close: !document.getElementById('btn-close-host').hidden }; });
  assert.equal(seen.list, 'Workshop · Sample · ten words'); assert.deepEqual(seen.ids, items.map(it => it.id).sort()); assert.deepEqual(seen.words, items.map(it => it.word).sort());
  assert.deepEqual([seen.paradigm, seen.displays.join(), seen.close], ['curated-museum', 'orbital-carousel10', true]);
  assert.deepEqual([seen.looks.DREAM, seen.looks.OCEAN, seen.looks.LIGHT, seen.looks.MAGIC, seen.looks.WONDER], ['frameless', 'wood-plaque', 'crystal-sphere', 'material-card', 'stele']);
  assert.equal(await W(() => __workshop.gallery.state.overlay), true);
  await studio.click('#btn-close-host');
  await p.waitForFunction(() => !__workshop.gallery.state.overlay && !document.getElementById('galOv'), null, { polling: 100, timeout: 25000 });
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
  assert.deepEqual(await W(() => ['tabLists', 'tabInv', 'tabGal', 'viewBtn'].filter(id => { const q = document.getElementById(id).getBoundingClientRect(), e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return !(e && (e.id === id || e.closest('#' + id))); })), []);
  await p.click('#tabGal'); assert.equal(await W(() => document.getElementById('pGal').hidden), false); await p.click('#tabGal');
  const seat = await W(() => __workshop.heroAt);
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight');
  await p.waitForFunction(s => { const a = __workshop.heroAt; return Math.hypot(a[0] - s[0], a[1] - s[1]) > 0.5; }, seat, { polling: 200, timeout: 20000 });
  assert.equal(await W(() => __workshop.flow.phase), 'gallery');
  await p.mouse.move(420, 200); await p.mouse.down(); await p.mouse.move(300, 230, { steps: 6 }); await p.mouse.up();
  assert(await W(() => __workshop.look.yaw > 0.3), 'a drag turns the view');
  await p.dblclick('#gl', { position: { x: 420, y: 180 } }); assert.equal(await W(() => __workshop.look.yaw), 0, 'a double tap puts the view back');
  /* the whole floor is his: the far corner behind the benches, by a way round them (no step of it on a bench), head straight */
  const way = await W(() => { const a = __workshop.heroAt; return __workshop.navPath(a[0], a[1], -3, -0.4); });
  assert(way.length > 1 && way.at(-1).join() === '-3,-0.4', 'a way round the benches to the back corner: ' + JSON.stringify(way));
  assert.equal(await W(() => __workshop.walkTo(-3, -0.4)), true);
  await p.waitForFunction(() => __workshop.heroAt.join() === '-3,-0.4', null, { polling: 200, timeout: 40000 });
  assert.equal(await W(() => __workshop.navPath(-3, -0.4, 0, 0.2).at(-1).join() === '0,0.2'), false, 'not onto the table');
  await p.click('#flow button[data-f="home"]');
  await p.waitForFunction(() => __workshop.flow.phase === 'type', null, { polling: 200, timeout: 60000 });
  assert.deepEqual(await W(() => __workshop.heroAt), seat);
  await W(() => __workshop.type('OK')); assert.equal(await W(() => document.getElementById('txt').textContent), 'OK');

  /* the gallery is a hall you walk into: through the door (never the wall), the door opens for you; every display
     that was rolled out stands in it with its words; walking out and sitting down puts them away again */
  await W(() => { for (const c of 'OK') __workshop.backspace(); });
  await p.setViewportSize({ width: 1440, height: 860 });
  assert.deepEqual(await W(() => __workshop.gallery.hall), { live: false, stands: 0, displays: 0, standing: 0 });
  assert.equal(await W(() => __workshop.walkTo(7.45, -5)), true);
  let wentByDoor = false;
  for (let i = 0; i < 400; i++) { const [x, z] = await W(() => __workshop.heroAt); if (z < -1.38 && z > -1.9) { assert(Math.abs(x - 7.45) < 0.45, `through the wall at x ${x}, z ${z}`); wentByDoor = true; } if (z < -4.9) break; await p.waitForTimeout(100); }
  assert(wentByDoor, 'he went in by the door'); assert((await W(() => __workshop.heroAt))[1] < -4.9, 'he is inside');
  assert.deepEqual(await W(() => [__workshop.gallery.state.open, __workshop.gallery.hall]), [1, { live: true, stands: 12, displays: 1, standing: 10 }]);     // all twelve stands are out, eleven of them still empty
  await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(1500); { const a = await W(() => __workshop.heroAt); assert(a[0] < 7.2 && a[1] < -4, 'the arrows walk inside the hall, left on the screen: ' + a); }
  await W(() => __workshop.sitDown());
  await p.waitForFunction(() => __workshop.flow.phase === 'type', null, { polling: 200, timeout: 90000 });     // 13 m on foot; headless Chrome draws the lit hall slowly, and a frame moves him 0.2 s at most
  await p.waitForFunction(() => !__workshop.gallery.hall.live && __workshop.gallery.state.open === 0, null, { polling: 200, timeout: 15000 });

  /* the tool wall: a tray for each of the 14 crafts; the tray of the craft in hand is on the cart, and changes with it */
  await p.waitForFunction(() => !__workshop.toolkits.state.moving, null, { polling: 100, timeout: 10000 });
  assert.deepEqual(await W(() => __workshop.toolkits.state), { trays: 14, craft: 'neon', onCart: ['neon'], moving: false });
  await W(() => __workshop.setMode('carve'));
  await p.waitForFunction(() => { const t = __workshop.toolkits.state; return !t.moving && t.onCart.join() === 'carve'; }, null, { polling: 100, timeout: 10000 });
  await W(() => __workshop.setMode('neon'));

  /* less on the picture: hints are off once something has been made, ? shows them; ◐ hides all but itself, and both are kept */
  assert.deepEqual(await W(() => [__workshop.hud, getComputedStyle(document.getElementById('hint')).display]), [{ hints: false, shown: true }, 'none']);
  await p.click('#hintKey'); assert.notEqual(await W(() => getComputedStyle(document.getElementById('hint')).display), 'none');
  await p.click('#hudKey');
  assert.deepEqual(await W(() => [...document.querySelectorAll('.hud, #msw, #tkb')].filter(e => getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0 && e.textContent.trim()).map(e => e.id)), ['hudKeys']);
  await p.reload(); await p.waitForFunction(() => window.__workshop && __workshop.state.items === 10, null, { timeout: 30000 });
  assert.deepEqual(await W(() => __workshop.hud), { hints: true, shown: false });
  await p.click('#hudKey'); assert.equal(await W(() => getComputedStyle(document.getElementById('tabs')).display), 'flex');
  assert.equal(await W(() => getComputedStyle(document.getElementById('back')).display), 'none', 'no Back key');
  assert.deepEqual(await W(() => ['viewBtn', 'tabLists', 'hudKey'].map(id => { const c = getComputedStyle(document.getElementById(id)); return c.borderTopWidth + ' ' + c.backgroundImage; })), ['0px none', '0px none', '0px none'], 'no frames');
  await W(() => __workshop.setHints(false)); await p.waitForTimeout(5600); assert.equal(await W(() => getComputedStyle(document.getElementById('tgt')).opacity), '0', 'the readout goes after a few seconds'); await W(() => __workshop.setHints(true));
  for (const vp of [{ width: 1440, height: 860 }, { width: 840, height: 533 }, { width: 390, height: 844 }]) {      // no control over another at three sizes
    await p.setViewportSize(vp); await p.waitForTimeout(300);
    assert.deepEqual(await W(() => { const box = e => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; }, hit = (a, c) => a[0] < c[2] - 1 && c[0] < a[2] - 1 && a[1] < c[3] - 1 && c[1] < a[3] - 1;
      const els = ['back', 'badge', 'tabLists', 'tabInv', 'tabGal', 'viewBtn', 'hintKey', 'hudKey', 'msw', 'flow', 'tgt'].map(id => document.getElementById(id)).filter(e => getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0);
      const over = []; for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) if (hit(box(els[i]), box(els[j]))) over.push(els[i].id + '×' + els[j].id); return over; }), [], vp.width + ' wide');
  }

  assert.deepEqual(errors, []);
  await browser.close(); if (server) server.close();
  console.log('PASS: type workshop in the page — mount on a display, recall one word, roll out, reload, bring back, back to the shelf, orbit, enter the Visual Studio on what is on show, come back, controls and readouts, walking and looking round, the gallery hall, the tool wall, hide and show');
})().catch(e => { console.error(e); process.exit(1); });
