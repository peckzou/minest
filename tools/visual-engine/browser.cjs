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
    p.on('console', m => { if (m.type() === 'error' && !block) errors.push(m.text()); }); p.on('pageerror', e => errors.push(e.message));
    if (block) await p.route(/card-styles\.js|materials\.js/, r => r.abort());
    await p.goto(URL); await p.waitForFunction(() => document.querySelectorAll('.ve-item').length > 0, null, { polling: 100 });
    return p;
  }
  const p = await open({ viewport: { width: 1280, height: 860 } });
  const apply = (c, m, l, mo) => p.evaluate(a => MinestVisualEngineApp.apply({ carrier: a[0], material: a[1], layout: a[2], motion: a[3] }, false), [c, m, l, mo]);

  /* every base combination: all 100 there, each with its name, none cut off, content as it was */
  const content = await p.evaluate(() => JSON.stringify(MinestVisualEngineApp.content().items));
  const rows = await p.evaluate(() => MinestVisualEngine.matrix());
  for (const r of rows.filter(r => r.support === 'verified')) {
    await apply(r.carrier, r.material, r.layout, r.motion);
    const got = await p.evaluate(() => {
      const items = [...document.querySelectorAll('.ve-item')], v = document.getElementById('ve-view');
      return { n: items.length, named: items.every(b => b.getAttribute('aria-label')), attrs: [v.dataset.carrier, v.dataset.material, v.dataset.layout, v.dataset.motion].join(),
        small: items.filter(b => { const q = b.getBoundingClientRect(); return q.height < 44 || q.width < 44; }).length,
        cut: items.filter(b => { const t = b.querySelector('.ve-front .ve-title'), f = b.querySelector('.ve-front'); const a = t.getBoundingClientRect(), o = f.getBoundingClientRect(); return a.left < o.left - 1 || a.right > o.right + 1 || a.top < o.top - 1 || a.bottom > o.bottom + 1; }).map(b => b.dataset.id),
        tabs: items.filter(b => b.tabIndex === 0).length, same: JSON.stringify(MinestVisualEngineApp.content().items) };
    });
    const name = [r.carrier, r.material, r.layout, r.motion].join('/');
    assert.equal(got.n, 100, name); assert(got.named, name); assert.equal(got.attrs, [r.carrier, r.material, r.layout, r.motion].join(), name);
    assert.equal(got.small, 0, name + ': every item at least 44 px'); assert.deepEqual(got.cut, [], name + ': no title outside its carrier');
    assert.equal(got.tabs, 1, name + ': one tab stop'); assert.equal(got.same, content, name);
  }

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
  console.log('PASS: visual engine 0.1 in the page — 66 verified combinations × 100 items, tap, keys, flip, saved choice, pack round trip, reduced motion, no card styles, phone');
})().catch(e => { console.error(e); process.exit(1); });
