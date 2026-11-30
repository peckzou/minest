/* display-v2-plus in a real page (headless Chrome): the 3D studio with the flat views opened from it.
   Needs Playwright (it serves the repo itself):
     PLAYWRIGHT_CORE=<checkout>/node_modules/playwright-core node tools/visual-engine/browser-plus.cjs */
const assert = require('assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
(async () => {
  const server = process.env.VE_ORIGIN ? null : await require('./serve.cjs')(0);
  const ORIGIN = process.env.VE_ORIGIN || 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-gl=angle'] });
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1480, height: 900 } }), p = await ctx.newPage();
  /* the studio's page names no icon, so the browser asks for /favicon.ico: that one 404 is not ours to count */
  p.on('console', m => { if (m.type() === 'error' && !/favicon\.ico/.test(m.location().url || '')) errors.push(m.text() + ' ' + (m.location().url || '')); }); p.on('pageerror', e => errors.push(e.message));
  const frame = re => p.frames().find(f => re.test(f.url()));
  const until = async (fn, why) => { for (let i = 0; i < 150; i++) { const v = await fn().catch(() => null); if (v) return v; await p.waitForTimeout(100); } throw new Error('waited in vain: ' + why); };

  /* the studio at its own address is what it was: no added keys */
  await p.goto(ORIGIN + '/display-v2/index.html');
  await until(() => p.evaluate(() => !!window.MinestDisplayStudioV2), 'the studio on its own');
  assert.equal(await p.evaluate(() => !!document.getElementById('ve-plus-keys') || !!window.MinestDisplayV2Plus), false);
  await p.evaluate(() => localStorage.clear());

  await p.goto(ORIGIN + '/display-v2-plus/');
  const studio = await until(async () => { const f = frame(/\/display-v2\/index\.html/); return f && await f.evaluate(() => !!window.MinestDisplayV2Plus) ? f : null; }, 'the studio with the flat views');
  const S = (f, a) => studio.evaluate(f, a);
  assert.deepEqual(await S(() => [...document.querySelectorAll('#ve-plus-keys button')].map(b => b.textContent)), ['平面展陈', '卡片列表']);
  const before = await S(() => ({ list: MinestDisplayStudioV2.activeList.id, n: MinestDisplayStudioV2.activeList.items.length, state: JSON.stringify(MinestDisplayStudioV2.getState()), first: MinestDisplayStudioV2.activeList.items[0].id }));

  /* 平面展陈: the studio's list and scene in the flat hall */
  await studio.click('#ve-plus-keys [data-ve-page="ve2"]');
  const ve2 = await until(async () => { const f = frame(/\/visual-engine-2\//); return f && await f.evaluate(() => !!window.MinestDisplayApp && document.querySelectorAll('.ud-item').length > 0) ? f : null; }, 'the flat hall');
  const V = (f, a) => ve2.evaluate(f, a);
  assert.equal(await V(() => MinestDisplayApp.host()), 'studio');
  assert.deepEqual(await V(() => MinestDisplayApp.content().items.map(i => i.id)), await S(() => MinestDisplayStudioV2.activeList.items.map(i => i.id)));
  assert.deepEqual(await V(() => MinestDisplayApp.config().displays.map(d => d.itemIds.join())), await S(() => MinestDisplayStudioV2.getState().displays.map(d => d.itemIds.join())));
  assert.equal(await V(() => document.querySelectorAll('.ud-item').length), before.n);
  assert.deepEqual(await V(() => ['ud-import', 'ud-sample', 'ud-export-studio', 'ud-to-studio'].map(id => document.getElementById(id).hidden)), [true, true, true, false]);
  assert.equal(await S(() => MinestDisplayStudioV2.nativePodOpen), true);
  /* choosing an Item there chooses it here */
  const third = await S(() => MinestDisplayStudioV2.activeList.items[2].id);
  await ve2.click(`.ud-item[data-id="${third}"]`);
  await until(() => S(id => MinestDisplayStudioV2.selectedItemId === id, third), 'the selection in the studio');
  /* one Item made a sphere there, handed back: one undoable step here, only that Item changed, the pod closed */
  const pick = await S(() => { const s = MinestDisplayStudioV2.getState(); return MinestDisplayStudioV2.activeList.items.find(it => s.appearances[it.id].type === 'wood-plaque').id; });
  await V(id => MinestDisplayApp.select({ kind: 'item', id }), pick);
  await ve2.selectOption('#ud-prop .ud-line:has-text("载体") select', 'sphere');
  await ve2.click('#ud-to-studio');
  await until(() => S(() => !MinestDisplayStudioV2.nativePodOpen), 'the pod to close');
  const after = await S(() => JSON.stringify(MinestDisplayStudioV2.getState()));
  const a0 = JSON.parse(before.state), a1 = JSON.parse(after);
  assert.equal(a1.appearances[pick].type, 'crystal-sphere');
  for (const id of Object.keys(a0.appearances)) if (id !== pick) assert.deepEqual([a1.appearances[id].type, a1.appearances[id].material, a1.appearances[id].textEffect], [a0.appearances[id].type, a0.appearances[id].material, a0.appearances[id].textEffect], id);
  assert.deepEqual(a1.displays.map(d => [d.id, d.type, d.itemIds.join()]), a0.displays.map(d => [d.id, d.type, d.itemIds.join()]));
  assert.equal(a1.exhibition.paradigm, a0.exhibition.paradigm);
  assert.equal(await S(() => document.getElementById('btn-undo').disabled), false);
  await studio.click('#btn-undo');
  assert.equal(await S(id => MinestDisplayStudioV2.getState().appearances[id].type, pick), 'wood-plaque', 'the studio\'s own undo takes it back');
  /* nothing of the hosted list was kept on the device by the flat page */
  assert.equal(await S(() => { const s = JSON.parse(localStorage.getItem('minest.visualEngine.v2') || 'null'); return !s || (!s.content && !s.config); }), true);

  /* the 100 words: three displays of 33–34 there are shown here in parts, and go back as three */
  await S(() => MinestDisplayStudioV2.switchList('mvp-english-100'));
  const big = await S(() => JSON.stringify(MinestDisplayStudioV2.getState().displays.map(d => [d.id, d.type, d.itemIds.join()])));
  await studio.click('#ve-plus-keys [data-ve-page="ve2"]');
  const ve2b = await until(async () => { const f = frame(/\/visual-engine-2\//); return f && await f.evaluate(() => !!window.MinestDisplayApp && MinestDisplayApp.content().items.length === 100) ? f : null; }, 'the flat hall with 100');
  assert.equal(await ve2b.evaluate(() => document.querySelectorAll('.ud-item').length), 100);
  assert(await ve2b.evaluate(() => MinestDisplayApp.config().displays.length) > 3);
  /* the studio changes its list while the flat hall is open: the hall follows */
  await S(() => MinestDisplayStudioV2.switchList('acceptance-mixed-30'));
  await until(() => ve2b.evaluate(() => MinestDisplayApp.content().items.length === 30), 'the hall to follow the list');
  await S(() => MinestDisplayStudioV2.switchList('mvp-english-100'));
  await until(() => ve2b.evaluate(() => MinestDisplayApp.content().items.length === 100), 'the hall to follow back');
  await ve2b.click('#ud-to-studio');
  await until(() => S(() => !MinestDisplayStudioV2.nativePodOpen), 'the pod to close');
  assert.equal(await S(() => JSON.stringify(MinestDisplayStudioV2.getState().displays.map(d => [d.id, d.type, d.itemIds.join()]))), big, 'three displays again, the same Items in each');

  /* 卡片列表: the 0.1 engine on the studio's list; one look for every Item, handed back */
  await studio.click('#ve-plus-keys [data-ve-page="ve1"]');
  const ve1 = await until(async () => { const f = frame(/\/visual-engine\/index/); return f && await f.evaluate(() => !!window.MinestVisualEngineApp && document.querySelectorAll('.ve-item').length === 100) ? f : null; }, 'the card list');
  assert.equal(await ve1.evaluate(() => MinestVisualEngineApp.host()), 'studio');
  await ve1.evaluate(() => MinestVisualEngineApp.apply({ carrier: 'card', material: 'metal', layout: 'grid', motion: 'none' }, false));
  await ve1.click('#ve-to-studio');
  await until(() => S(() => !MinestDisplayStudioV2.nativePodOpen), 'the pod to close');
  assert.deepEqual(await S(() => [...new Set(Object.values(MinestDisplayStudioV2.getState().appearances).map(a => a.type + '/' + a.material))]), ['material-card/titanium-silver']);
  assert.equal(await S(() => JSON.stringify(MinestDisplayStudioV2.getState().displays.map(d => [d.id, d.type, d.itemIds.join()]))), big);
  await studio.click('#btn-undo');
  /* the key closes what it opened; the studio's own dock still works after */
  await studio.click('#ve-plus-keys [data-ve-page="ve1"]'); await until(() => S(() => MinestDisplayStudioV2.nativePodOpen), 'open');
  assert.equal(await studio.getAttribute('#ve-plus-keys [data-ve-page="ve1"]', 'aria-pressed'), 'true');
  await studio.click('#ve-plus-keys [data-ve-page="ve1"]'); await until(() => S(() => !MinestDisplayStudioV2.nativePodOpen), 'closed');
  await studio.click('#paradigm-dock button:nth-of-type(3)');
  assert.equal(await S(() => MinestDisplayStudioV2.nativePodOpen), false);

  /* on their own the flat pages are what they were, and read the studio's V2 JSON */
  const q = await ctx.newPage(); q.on('pageerror', e => errors.push(e.message));
  await q.goto(ORIGIN + '/visual-engine-2/'); await q.waitForFunction(() => window.MinestDisplayApp && document.querySelectorAll('.ud-item').length > 0, null, { polling: 100 });
  assert.equal(await q.evaluate(() => MinestDisplayApp.host()), null);
  assert.deepEqual(await q.evaluate(() => ['ud-import', 'ud-export-studio', 'ud-to-studio'].map(id => document.getElementById(id).hidden)), [false, false, true]);
  const json = await q.evaluate(() => MinestDisplayApp.studioJson());
  assert.equal(json.version, '2.0'); assert.equal(json.items.length, 100);
  const taken = await S(j => { document.getElementById('json-textarea').value = JSON.stringify(j); document.getElementById('btn-apply-json').click(); return [MinestDisplayStudioV2.activeList.items.length, MinestDisplayStudioV2.getState().displays.length]; }, json);
  assert.deepEqual(taken, [100, 5], 'the studio\'s own 应用 takes the flat hall\'s JSON');

  assert.deepEqual(errors, []);
  await browser.close(); if (server) server.close();
  console.log('PASS: display-v2-plus in the page — studio untouched on its own; flat hall and card list on its list; selection, apply back as one undo step, parts of large displays, list follows, standalone pages, JSON into the studio');
})().catch(e => { console.error(e); process.exit(1); });
