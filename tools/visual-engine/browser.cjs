/* Minest Visual Engine 0.1 in a real page (headless Chrome). Needs Playwright (it serves the repo itself):
     PLAYWRIGHT_CORE=<checkout>/node_modules/playwright-core node tools/visual-engine/browser.cjs */
const assert = require('assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
(async () => {
  const server = process.env.VE_URL ? null : await require('./serve.cjs')(0);
  const URL = process.env.VE_URL || 'http://127.0.0.1:' + server.address().port + '/visual-engine/';
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-gl=angle'] });
  const errors = [];
  async function open(ctxOpts, block) {
    const ctx = await browser.newContext(ctxOpts), p = await ctx.newPage();
    p.on('console', m => { if (m.type() === 'error' && !block && !/no-such-picture/.test(m.location().url || '')) errors.push(m.text() + ' ' + (m.location().url || '')); });   /* one picture is missing on purpose */ p.on('pageerror', e => errors.push(e.message));
    if (block) await p.route(/card-styles\.js|materials\.js/, r => r.abort());
    await p.goto(URL); await p.waitForFunction(() => document.querySelectorAll('.ve-item').length > 0, null, { polling: 100 });
    return p;
  }
  const p = await open({ viewport: { width: 1280, height: 860 } });
  const apply = (c, m, l, mo) => p.evaluate(a => MinestVisualEngineApp.apply({ carrier: a[0], material: a[1], layout: a[2], motion: a[3] }, false), [c, m, l, mo]);

  /* what the views borrow from Minest is fetched once here, so each combination below is drawn at once */
  assert.deepEqual(await p.evaluate(() => Promise.all(MinestVisualEngine.extras.kinds.map(k => MinestVisualEngine.extras.load(k)))), [true, true, true]);
  assert.deepEqual(await p.evaluate(() => MinestVisualEngine.extras.missing()), []);
  /* every allowed base combination: all 100 there, each with its name, none cut off, content as it was */
  const content = await p.evaluate(() => JSON.stringify(MinestVisualEngineApp.content().items));
  const rows = await p.evaluate(() => MinestVisualEngine.matrix());
  const FX = ['holo', 'float', 'wave'];
  for (const r of rows.filter(r => r.support === 'verified' && r.layout !== 'coverflow')) {
    await apply(r.carrier, r.material, r.layout, r.motion);
    const got = await p.evaluate(() => {
      const items = [...document.querySelectorAll('.ve-item')], v = document.getElementById('ve-view');
      return { n: items.length, named: items.every(b => b.getAttribute('aria-label')), attrs: [v.dataset.carrier, v.dataset.material, v.dataset.layout, v.dataset.motion].join(),
        small: items.filter(b => { const q = b.getBoundingClientRect(); return q.height < 44 || q.width < 44; }).length,
        cut: items.filter(b => { const t = b.querySelector('.ve-front .ve-title'), f = b.querySelector('.ve-front'); const a = t.getBoundingClientRect(), o = f.getBoundingClientRect(); return a.left < o.left - 1 || a.right > o.right + 1 || a.top < o.top - 1 || a.bottom > o.bottom + 1; }).map(b => b.dataset.id),
        tabs: items.filter(b => b.tabIndex === 0).length, same: JSON.stringify(MinestVisualEngineApp.content().items),
        foils: document.querySelectorAll('.ve-art.kanban-card > .cfx-foil').length, cfx: document.documentElement.getAttribute('data-cfx') || '', fxMode: window.MinestCardFX.mode,
        tiles: document.querySelectorAll('.miv-photos .miv-tile').length, pins: document.querySelectorAll('.miv-masonry-col .miv-pin').length, plinths: document.querySelectorAll('.ve-plinth').length };
    });
    const name = [r.carrier, r.material, r.layout, r.motion].join('/');
    assert.equal(got.n, 100, name); assert(got.named, name); assert.equal(got.attrs, [r.carrier, r.material, r.layout, r.motion].join(), name);
    assert.equal(got.small, 0, name + ': every item at least 44 px'); assert.deepEqual(got.cut, [], name + ': no title outside its carrier');
    assert.equal(got.tabs, 1, name + ': one tab stop'); assert.equal(got.same, content, name);
    /* Card FX is on exactly when the motion is one of its three: its own script has put a foil on every Item */
    const fx = FX.includes(r.motion) ? r.motion : '';
    assert.deepEqual([got.cfx, got.fxMode, got.foils], [fx, fx || 'none', fx ? 100 : 0], name + ': Card FX');
    assert.equal(got.tiles, r.layout === 'photos' ? 100 : 0, name); assert.equal(got.pins, r.layout === 'pins' ? 100 : 0, name);
    assert.equal(got.plinths, r.carrier === 'stele' ? 100 : 0, name);
  }
  /* Cover Flow: Minest's engine draws the same list as its own cards, in the material's card style; a card picked there is the Item selected here */
  for (const r of rows.filter(r => r.support === 'verified' && r.layout === 'coverflow')) {
    await apply(r.carrier, r.material, r.layout, r.motion);
    await p.waitForFunction(() => document.querySelectorAll('.ve-cover #cm-ov .cm-c').length > 0, null, { polling: 100, timeout: 8000 });
    const got = await p.evaluate(() => ({ board: MinestAI.board().columns.reduce((n, c) => n + c.cards.length, 0), groups: MinestAI.board().columns.length, style: document.documentElement.dataset.cardStyle, body: document.body.classList.contains('mode-coverflow'),
      bar: document.querySelectorAll('.ve-cover #cm-bar button[data-m]').length, same: JSON.stringify(MinestVisualEngineApp.content().items) }));
    assert.deepEqual([got.board, got.groups, got.body, got.bar], [100, 5, true, 13], r.material + ' cover flow');
    assert.equal(got.style, { paper: 'hard-paper', wood: 'walnut', metal: 'titanium' }[r.material]); assert.equal(got.same, content);
  }
  await p.evaluate(() => MinestImageViews.select(MinestAI.board().id, 'word-007', 'coverflow'));
  assert.equal(await p.textContent('#ve-detail h3'), 'Food chain');
  await p.click('#ve-detail .ve-d-x');
  /* leaving it: the engine is gone, its card style is off, the list is ours again */
  await apply('plaque', 'wood', 'grid', 'none'); await p.waitForTimeout(900);
  assert.deepEqual(await p.evaluate(() => [document.body.classList.contains('mode-coverflow'), document.documentElement.dataset.cardStyle, !!document.getElementById('cm-ov'), document.querySelectorAll('.ve-item').length]), [false, 'default', false, 100]);
  /* choosing a layout that shows cards takes the carrier with it and says so; in it the other carriers cannot be chosen, with the reason */
  await p.click('.ve-seg[data-dim="layout"] button:has-text("照片格")');
  assert.equal(await p.getAttribute('#ve-view', 'data-carrier'), 'card'); assert.match(await p.textContent('#ve-note'), /载体换成了卡片/);
  assert(await p.isDisabled('.ve-seg[data-dim="carrier"] button:has-text("石碑")')); assert.match(await p.textContent('.ve-why[data-why="carrier"]'), /每一格就是一张卡片/);
  await p.click('.ve-seg[data-dim="layout"] button:has-text("网格")');

  /* tap: select, flip, detail; a relation leads on */
  await apply('card', 'paper', 'grid', 'flip');
  await p.click('.ve-item[data-id="word-001"]');
  assert.equal(await p.getAttribute('.ve-item[data-id="word-001"]', 'aria-pressed'), 'true');
  assert.equal(await p.textContent('#ve-detail h3'), 'Photosynthesis');
  await p.click('#ve-detail .ve-d-rel button');
  assert.equal(await p.textContent('#ve-detail h3'), 'Chlorophyll');
  /* another shell: the selection stays, nothing is lost */
  await p.click('.ve-seg[data-dim="carrier"] button:has-text("挂牌")');
  assert.equal(await p.getAttribute('.ve-item[aria-current="true"]', 'data-id'), 'word-002');
  assert.equal(await p.textContent('#ve-detail h3'), 'Chlorophyll');
  /* text has no back: flip cannot be chosen */
  await p.click('.ve-seg[data-dim="motion"] button:has-text("淡入")'); await p.click('.ve-seg[data-dim="carrier"] button:has-text("文本")');
  assert(await p.isDisabled('.ve-seg[data-dim="motion"] button:has-text("翻面")'));

  /* keys: arrows walk the grid, Enter selects */
  await apply('card', 'paper', 'grid', 'none');
  await p.focus('.ve-item[data-id="word-001"]');
  await p.keyboard.press('ArrowRight'); assert.equal(await p.evaluate(() => document.activeElement.dataset.id), 'word-002');
  await p.keyboard.press('ArrowDown');
  const cols = await p.evaluate(() => getComputedStyle(document.querySelector('.ve-items')).gridTemplateColumns.split(' ').length);
  assert.equal(await p.evaluate(() => document.activeElement.dataset.id), 'word-' + String(2 + cols).padStart(3, '0'));
  await p.keyboard.press('ArrowUp'); await p.keyboard.press('End'); assert.equal(await p.evaluate(() => document.activeElement.dataset.id), 'word-100');
  await p.keyboard.press('Enter'); assert.equal(await p.textContent('#ve-detail h3'), 'Point of view');

  /* the choice is kept: after a reload the same preset; the app's own card style key is not there */
  await apply('capsule', 'wood', 'grid', 'fade'); await p.reload(); await p.waitForFunction(() => document.querySelectorAll('.ve-item').length > 0, null, { polling: 100 });
  assert.equal(await p.getAttribute('#ve-view', 'data-carrier'), 'capsule');
  assert.equal(await p.evaluate(() => Object.keys(localStorage).includes('minest.cardStyle')), false);

  /* out and in again: the same pack */
  const round = await p.evaluate(() => { const V = MinestVisualEngine, A = MinestVisualEngineApp, a = V.exportPack(A.content().items, A.preset()), g = V.importAny(JSON.parse(JSON.stringify(a))); A.setContent({ name: 'again', items: g.items, sample: false }, g.preset); return [JSON.stringify(a), JSON.stringify(V.exportPack(A.content().items, A.preset())), document.querySelectorAll('.ve-item').length]; });
  assert.equal(round[0], round[1]); assert.equal(round[2], 100);
  await p.click('#ve-sample');

  /* Items with a picture: Photos and Pins show it with the title over or under it; a picture that cannot be fetched gives the word back */
  const PX = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="60"><rect width="40" height="60" fill="#286783"/></svg>');
  await p.evaluate(px => { const it = MinestVisualEngine.normalize([{ id: 'p1', title: 'With a picture', assets: [px] }, { id: 'p2', title: 'Picture gone', assets: ['/no-such-picture.png'] }, { id: 'p3', title: 'No picture' }]).items; MinestVisualEngineApp.setContent({ name: 'pictures', items: it, sample: false }, { carrier: 'card', material: 'wood', layout: 'pins', motion: 'none' }); }, PX);
  await p.waitForFunction(() => document.querySelector('.ve-item[data-id="p1"] img') && document.querySelector('.ve-item[data-id="p1"]').style.aspectRatio && !document.querySelector('.ve-item[data-id="p2"] img'), null, { polling: 100, timeout: 8000 });
  assert.deepEqual(await p.evaluate(() => ['p1', 'p2', 'p3'].map(id => { const b = document.querySelector('.ve-item[data-id="' + id + '"]'); return [!!b.querySelector('img'), !!b.querySelector('.ve-face .ve-title'), b.classList.contains('ve-has-img')].join(); })), ['true,false,true', 'false,true,false', 'false,true,false']);
  assert.equal(await p.textContent('.ve-item[data-id="p1"] .ve-cap'), 'With a picture');
  await apply('card', 'wood', 'photos', 'none');
  await p.waitForFunction(() => document.querySelector('.ve-item[data-id="p1"] img') && !document.querySelector('.ve-item[data-id="p2"] img'), null, { polling: 100, timeout: 8000 });
  await p.click('#ve-sample');

  /* a library material on a card */
  await apply('card', 'lacquer', 'grid', 'flip');
  assert.equal(await p.getAttribute('#ve-support', 'data-s'), 'candidate');
  assert.equal(await p.getAttribute('.ve-front', 'data-s'), 'lacquer');

  /* reduce motion: no flip, no entrance, everything still works */
  const calm = await open({ viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce' });
  await calm.evaluate(() => MinestVisualEngineApp.apply({ carrier: 'card', material: 'paper', layout: 'grid', motion: 'flip' }, true));
  assert.equal(await calm.getAttribute('#ve-view', 'data-motion'), 'none');
  assert.equal(await calm.evaluate(() => MinestVisualEngineApp.preset().motion), 'flip', 'the preset itself is kept');
  await calm.click('.ve-item[data-id="word-003"]'); assert.equal(await calm.textContent('#ve-detail .ve-d-sub'), '细胞');

  /* without Minest's card styles: a plain list that reads and works */
  const bare = await open({ viewport: { width: 1280, height: 860 } }, true);
  assert.equal(await bare.getAttribute('#ve-view', 'data-lib'), '0'); assert.equal(await bare.locator('.ve-item').count(), 100);
  assert.equal(await bare.evaluate(() => getComputedStyle(document.querySelector('.ve-front')).backgroundColor), 'rgb(255, 255, 255)');
  await bare.click('.ve-item[data-id="word-001"]'); assert.equal(await bare.textContent('#ve-detail h3'), 'Photosynthesis');

  /* a phone: the rail is a sheet, every control at least 44 px */
  const ph = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  assert.equal(await ph.getAttribute('#ve-view', 'data-layout'), 'list');
  await ph.tap('#ve-rail-open'); await ph.waitForTimeout(400);
  const tiny = await ph.evaluate(() => [...document.querySelectorAll('#ve-rail button, #ve-rail select')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).map(b => b.id || b.textContent));
  assert.deepEqual(tiny, []);
  assert.equal(await ph.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'no sideways scroll');
  await ph.tap('#ve-rail-close');

  assert.deepEqual(errors, []);
  await browser.close(); if (server) server.close();
  console.log('PASS: visual engine 0.1 in the page — 207 allowed combinations × 100 items (6 carriers, Card FX, Photos, Pins, Cover Flow), tap, keys, flip, saved choice, pack round trip, reduced motion, no card styles, phone');
})().catch(e => { console.error(e); process.exit(1); });
