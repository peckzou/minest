/* Minest Universal Display System V2 in a real page (headless Chrome). Needs Playwright (it serves the repo itself):
     PLAYWRIGHT_CORE=<checkout>/node_modules/playwright-core node tools/visual-engine/browser2.cjs */
const assert = require('assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
(async () => {
  const server = process.env.VE_URL ? null : await require('./serve.cjs')(0);
  const URL = process.env.VE_URL || 'http://127.0.0.1:' + server.address().port + '/visual-engine-2/';
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-gl=angle'] });
  const errors = [];
  const ready = p => p.waitForFunction(() => window.MinestDisplayApp && document.querySelectorAll('.ud-item').length > 0, null, { polling: 100, timeout: 15000 });
  async function open(ctxOpts) {
    const ctx = await browser.newContext(ctxOpts), p = await ctx.newPage();
    p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); p.on('pageerror', e => errors.push(e.message));
    await p.goto(URL); await ready(p);
    return p;
  }
  const p = await open({ viewport: { width: 1480, height: 900 } });
  const A = (f, a) => p.evaluate(f, a);
  const edit = f => A(src => { const c = JSON.parse(JSON.stringify(MinestDisplayApp.config())); (0, eval)('(' + src + ')')(c); MinestDisplayApp.set(c); }, f.toString());
  const content = await A(() => JSON.stringify(MinestDisplayApp.content().items));
  await edit(c => { c.space.zoom = 1; });
  /* what is on the page: every Item once, its title inside its carrier, at least 44 px, static slots apart */
  const survey = () => A(() => {
    const items = [...document.querySelectorAll('.ud-item')], cut = [], hit = [];
    for (const b of items) { const t = b.querySelector('.ve-front .ve-title').getBoundingClientRect(), f = b.getBoundingClientRect(); if (t.left < f.left - 1 || t.right > f.right + 1 || t.top < f.top - 1 || t.bottom > f.bottom + 1) cut.push(b.dataset.id); }
    for (const st of document.querySelectorAll('.ud-station:not([data-type="orbit"])')) { const r = [...st.querySelectorAll('.ud-item')].map(b => [b.dataset.id, b.getBoundingClientRect()]); for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) { const a = r[i][1], b = r[j][1]; if (a.left < b.right - .5 && b.left < a.right - .5 && a.top < b.bottom - .5 && b.top < a.bottom - .5) hit.push(r[i][0] + '×' + r[j][0]); } }
    return { n: items.length, ids: new Set(items.map(b => b.dataset.id)).size, cut, hit, small: items.filter(b => b.offsetWidth < 44 || b.offsetHeight < 44).length, stations: [...document.querySelectorAll('.ud-station')].map(s => s.dataset.type),
      carriers: [...new Set(items.map(b => b.dataset.carrier))].sort().join(), same: JSON.stringify(MinestDisplayApp.content().items) };
  });
  let s = await survey();
  assert.deepEqual([s.n, s.ids, s.small], [100, 100, 0]); assert.deepEqual(s.cut, []); assert.deepEqual(s.hit, []);
  assert.deepEqual(s.stations, ['holo', 'shelf', 'orbit', 'holo', 'shelf']); assert.equal(s.carriers, 'card,plaque,sphere'); assert.equal(s.same, content);

  /* every display as each of the three, mixed and with each carrier alone: the same 100, nothing cut, nothing overlapping */
  for (const type of ['全息屏', '展架', '旋转轨道']) {
    await p.click(`.ud-seg[data-set="alltype"] button:has-text("${type}")`);
    for (const carrier of [null, '挂牌', '水晶球', '卡片', '胶囊', '文本', '丝带', '石碑']) {
      if (carrier) await p.click(`.ud-seg[data-set="carrier"] button:has-text("${carrier}")`); else if (await p.getAttribute('#ud-mix', 'aria-pressed') !== 'true') await p.click('#ud-mix');
      s = await survey(); const name = type + ' / ' + (carrier || '混搭');
      assert.deepEqual([s.n, s.ids, s.small], [100, 100, 0], name); assert.deepEqual(s.cut, [], name); assert.deepEqual(s.hit, [], name); assert.equal(s.same, content, name);
    }
  }
  /* undo walks back through all of it, redo forward again */
  const now = await A(() => JSON.stringify(MinestDisplayApp.config()));
  await p.click('#ud-undo'); assert.notEqual(await A(() => JSON.stringify(MinestDisplayApp.config())), now);
  await p.click('#ud-redo'); assert.equal(await A(() => JSON.stringify(MinestDisplayApp.config())), now);
  await p.click('#ud-tpl-list button:has-text("混搭展厅")');

  /* the orbit turns; choosing an Item stops it with that Item in front and larger; letting go, it turns again */
  const orbitId = await A(() => document.querySelector('.ud-station[data-type="orbit"] .ud-item:nth-of-type(5)').dataset.id);
  const xOf = id => A(id => document.querySelector(`.ud-item[data-id="${id}"]`).style.transform, orbitId);
  const t0 = await xOf(); await p.waitForTimeout(500); assert.notEqual(await xOf(), t0, 'turning');
  await A(id => MinestDisplayApp.select({ kind: 'item', id }, true), orbitId);
  await p.waitForFunction(id => /^translate\(-?0(\.0)?px/.test(document.querySelector(`.ud-item[data-id="${id}"]`).style.transform), orbitId, { polling: 100, timeout: 8000 }); await p.waitForTimeout(300);
  const held = await xOf(); await p.waitForTimeout(400); assert.equal(await xOf(), held, 'held');
  const front = await A(id => { const st = document.querySelector('.ud-station[data-type="orbit"]'), tier = [...st.querySelectorAll('.ud-item')], me = st.querySelector(`.ud-item[data-id="${id}"]`); return { top: tier.every(b => b === me || +b.style.zIndex < +me.style.zIndex), mid: Math.abs(me.getBoundingClientRect().left + me.getBoundingClientRect().width / 2 - (st.getBoundingClientRect().left + st.getBoundingClientRect().width / 2)) }; }, orbitId);
  assert(front.top && front.mid < 3, 'the chosen Item is in front, in the middle');
  assert.equal(await p.textContent('#ud-prop .ud-p-title'), await A(id => MinestDisplayApp.content().items.find(i => i.id === id).title, orbitId));
  await A(() => MinestDisplayApp.select(null)); await p.waitForTimeout(600); assert.notEqual(await xOf(), held, 'turning again');

  /* tap: flip and properties; an Item's own carrier */
  await A(() => document.getElementById('ud-stage').scrollTo(0, 0));
  await p.click('.ud-item[data-id="word-003"]');
  assert.equal(await p.getAttribute('.ud-item[data-id="word-003"]', 'aria-pressed'), 'true'); assert.equal(await p.textContent('#ud-prop .ud-p-sub'), '细胞');
  await p.selectOption('#ud-prop .ud-line:has-text("载体") select', 'capsule');
  assert.equal(await p.getAttribute('.ud-item[data-id="word-003"]', 'data-carrier'), 'capsule');
  /* drag an Item onto another: it takes that place; drag it to another display: it moves there */
  const box = id => A(id => { const r = document.querySelector(`.ud-item[data-id="${id}"]`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, id);
  async function dragTo(from, to) { await p.mouse.move(from.x, from.y); await p.mouse.down(); await p.mouse.move(from.x + 12, from.y + 8, { steps: 3 }); await p.mouse.move(to.x, to.y, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(80); }
  await dragTo(await box('word-001'), await box('word-006'));
  assert.deepEqual(await A(() => MinestDisplayApp.config().displays[0].itemIds.slice(0, 6)), ['word-002', 'word-003', 'word-004', 'word-005', 'word-001', 'word-006']);
  await edit(c => { c.space.zoom = .5; });
  await dragTo(await box('word-002'), await box('word-025'));
  assert.equal(await A(() => MinestDisplayApp.config().displays[1].itemIds.includes('word-002')), true);
  assert.equal(await A(() => MinestDisplayApp.config().displays.flatMap(d => d.itemIds).length), 100);
  /* drag a display by its name: it stays where it is put, also after closing and opening the page */
  const head = await A(() => { const r = document.querySelector('.ud-station .ud-st-name').getBoundingClientRect(); return { x: r.left + 20, y: r.top + 8 }; });
  await dragTo(head, { x: head.x + 60, y: head.y + 300 });
  const put = await A(() => { const d = MinestDisplayApp.config().displays[0]; return [d.x, d.y]; });
  assert(put[0] > 60 && put[1] > 400, 'the display moved: ' + put);
  await p.click('.ud-seg[data-set="lighting"] button:has-text("聚光")');
  const savedCfg = await A(() => JSON.stringify(MinestDisplayApp.config()));
  await p.reload(); await ready(p);
  assert.equal(await A(() => JSON.stringify(MinestDisplayApp.config())), savedCfg, 'reopened as it was saved');
  assert.equal(await p.getAttribute('.ud-hall', 'data-light'), 'spotlight');
  assert.equal(await A(() => Object.keys(localStorage).includes('minest.cardStyle')), false);

  /* a template of this hall on a new list (Minest's boards): all of it shown, laid out the same way; then back */
  await p.click('#ud-tpl-save');
  const n2 = await A(async () => { const b = await (await fetch('../default_boards_extracted.json')).json(), got = MinestDisplaySystem.importAny(b); MinestDisplayApp.setContent({ name: 'boards', items: got.items, sample: false }, got.config); return got.items.length; });
  s = await survey(); assert.deepEqual([s.n, s.ids], [n2, n2]); assert.deepEqual(s.cut, []); assert.deepEqual(s.hit, []);
  assert.equal(await p.getAttribute('.ud-hall', 'data-light'), 'spotlight', 'the new list took the hall\'s light');
  await p.click('#ud-tpl-list button:has-text("我的模板 1")'); s = await survey(); assert.equal(s.n, n2);
  /* out and in again: the same pack */
  const round = await A(() => { const D = MinestDisplaySystem, M = MinestDisplayApp, a = D.exportPack(M.content().items, M.config()), g = D.importAny(JSON.parse(JSON.stringify(a))); M.setContent({ name: 'again', items: g.items, sample: false }, g.config); return [JSON.stringify(a), JSON.stringify(D.exportPack(M.content().items, M.config()))]; });
  assert.equal(round[0], round[1]);
  await p.click('#ud-sample'); assert.equal((await survey()).same, content);

  /* keys: one tab stop per display, arrows walk it */
  await p.focus('.ud-station .ud-item'); const k0 = await A(() => document.activeElement.dataset.id);
  await p.keyboard.press('ArrowRight'); assert.notEqual(await A(() => document.activeElement.dataset.id), k0);
  assert.equal(await A(() => document.querySelectorAll('.ud-station:first-child .ud-item[tabindex="0"]').length), 1);

  /* reduce motion: the orbit is still, no flip; choosing an Item still brings it to the front */
  const calm = await open({ viewport: { width: 1480, height: 900 }, reducedMotion: 'reduce' });
  const cid = await calm.evaluate(() => document.querySelector('.ud-station[data-type="orbit"] .ud-item:nth-of-type(4)').dataset.id);
  const cx = () => calm.evaluate(id => document.querySelector(`.ud-item[data-id="${id}"]`).style.transform, cid);
  const c0 = await cx(); await calm.waitForTimeout(400); assert.equal(await cx(), c0); assert.equal(await calm.getAttribute('.ud-hall', 'data-motion'), 'none');
  await calm.evaluate(id => MinestDisplayApp.select({ kind: 'item', id }), cid); await calm.waitForTimeout(200);
  assert.match(await cx(), /^translate\(-?0(\.0)?px/);

  /* a phone: the pipeline is a sheet, properties a slip; controls 44 px; the page itself does not scroll sideways */
  const ph = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  assert.equal(await ph.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await ph.tap('#ud-left-open'); await ph.waitForTimeout(400);
  assert.deepEqual(await ph.evaluate(() => [...document.querySelectorAll('#ud-left button, #ud-left select, #ud-top button')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).map(b => b.id || b.textContent)), []);
  await ph.tap('#ud-left-close'); await ph.waitForTimeout(350);
  await ph.tap('.ud-item'); assert.equal(await ph.isVisible('#ud-prop .ud-p-title'), true);

  assert.deepEqual(errors, []);
  await browser.close(); if (server) server.close();
  console.log('PASS: display system V2 in the page — 3 displays × 8 looks × 100 Items, undo/redo, orbit hold and release, tap, drag Items and displays, reopen, template on a new list, pack round trip, keys, reduced motion, phone');
})().catch(e => { console.error(e); process.exit(1); });
