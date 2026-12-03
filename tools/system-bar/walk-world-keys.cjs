/* My World's own Dock keys (tools/system-bar/system-bar.js WORLD): 🖋 Type Workshop and 🎒 Backpack, shown in My World with the
   Dock's tools folded away (||) as well as out; each opens its own thing.
     PLAYWRIGHT=/path/to/node_modules/playwright-core node tools/system-bar/walk-world-keys.cjs
   PAGE (default ios/Minest/Minest/iphone18.0.html, the page the app opens) · W, H (default 699 × 1017, the Duo) · SHOTS=dir */
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core'), path = require('path'), os = require('os'), assert = require('assert');
(async () => {
  const root = path.resolve(__dirname, '../..'), W = +process.env.W || 699, H = +process.env.H || 1017, shots = process.env.SHOTS || os.tmpdir(), page = process.env.PAGE || 'ios/Minest/Minest/iphone18.0.html';
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-gl=angle'] });
  try {
    const cx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true }), p = await cx.newPage(), errs = [];
    p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
    await cx.route(/minest-app\.vercel\.app\/type3d\//, (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Type Workshop</title><p>Type Workshop</p>' }));
    await p.addInitScript(() => addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '#mn-sh{display:none!important}'; document.head.appendChild(st); }));
    await p.addInitScript(() => { window.__minestHinge = { status: 'partial', angle: 1.9 }; try { localStorage.setItem('mn_sys_tools_v1', '0'); } catch (e) {} });
    await p.goto('file://' + path.join(root, page), { waitUntil: 'load', timeout: 240000 }); await p.waitForTimeout(5000);
    await p.evaluate(() => { try { if (window.MinestSpatialHome && MinestSpatialHome.close) MinestSpatialHome.close(); } catch (e) {} }); await p.waitForTimeout(1500);
    await p.evaluate(() => { document.getElementById('mn-clun-splash')?.remove(); MinestUniverse.open({ path: [{ t: 'home' }, { t: 'world', bid: 'board-ec6-sci' }] }); MinestDisplay.open({ bid: 'board-ec6-sci' }); }); await p.waitForTimeout(4000);
    const keys = () => p.evaluate(() => ({ ctx: document.documentElement.getAttribute('data-mn-ctx'), off: document.documentElement.classList.contains('mn-sys-tools-off'),
      shown: [].filter.call(document.querySelectorAll('.mn-bdock .mn-bapp'), (x) => x.offsetWidth).map((x) => x.getAttribute('aria-label')) }));
    for (const folded of [true, false]) {
      await p.evaluate((f) => { if (window.MinestSystemBar && MinestSystemBar.tools) MinestSystemBar.tools(!f); }, folded); await p.waitForTimeout(600);
      const k = await keys(); console.log(folded ? 'folded' : 'out', JSON.stringify(k));
      assert.strictEqual(k.ctx, 'world'); assert.strictEqual(k.off, folded);
      for (const l of ['文字工坊 · Type Workshop', '背包 · Backpack']) assert.ok(k.shown.includes(l), l + (folded ? ' with the tools folded' : ''));
      await p.screenshot({ path: path.join(shots, 'world-keys-' + (folded ? 'folded' : 'out') + '.png') });
    }
    await p.evaluate(() => MinestSystemBar.tools(false)); await p.waitForTimeout(500);
    const tap = async (label) => { const r = await p.locator('.mn-bdock .mn-bapp[aria-label="' + label + '"]').boundingBox(); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); };
    await tap('背包 · Backpack'); await p.waitForTimeout(1500);
    const bp = await p.evaluate(() => { const e = document.getElementById('mn-bp'); return !!(e && !e.hidden && e.offsetWidth); }); console.log('backpack open', bp); assert.ok(bp, 'the Backpack opens');
    await p.screenshot({ path: path.join(shots, 'world-keys-backpack.png') });
    await p.evaluate(() => MinestBackpack.close()); await p.waitForTimeout(600); assert.ok(await p.evaluate(() => { const e = document.getElementById('mn-bp'); return !e || e.hidden || !e.offsetWidth; }), 'it closes');
    await tap('文字工坊 · Type Workshop'); await p.waitForTimeout(1500);
    const tw = await p.evaluate(() => { const o = document.querySelector('.mn-mtw'); return !!(o && !o.hidden && window.MinestTypeWorkshop.isOpen()); }); console.log('type workshop open', tw); assert.ok(tw, 'the Type Workshop opens');
    console.log('OK', W + '×' + H, page, 'errors:', errs.filter((e) => !/closest|Failed to fetch|NetworkError/.test(e)).slice(0, 4));
  } finally { await b.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
