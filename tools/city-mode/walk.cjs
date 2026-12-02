/* Walks City mode in a page: the island's console → City → a new School City → a house placed by a tap on the scene →
   undo, redo → the length and colours → the other language → left and opened again → a new one over it → the old one back.
     PLAYWRIGHT=/path/to/node_modules/playwright-core node tools/city-mode/walk.cjs
   PAGE=iPhoneDuo.html (default) · W, H the viewport · FOLD=0 for not half folded · SHOTS=dir · FILE=1 opens the page from
   the disk with the town on a local address, two origins as in the app. Nothing is saved outside the headless browser. */
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core'), path = require('path'), fs = require('fs'), os = require('os');
const serve = require('../visual-engine/serve.cjs'), assert = require('assert');
(async () => {
  const server = await serve(0), base = 'http://127.0.0.1:' + server.address().port + '/', root = path.resolve(__dirname, '../..');
  const W = +process.env.W || 669, H = +process.env.H || 951, fold = process.env.FOLD !== '0', shots = process.env.SHOTS || os.tmpdir(), page = process.env.PAGE || 'iPhoneDuo.html';
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-gl=angle'] });
  try {
    const cx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true });
    const p = await cx.newPage(), errs = []; p.on('pageerror', e => errs.push((e.message + ' @ ' + String(e.stack).split('\n').slice(1, 3).join(' ')).slice(0, 260)));
    await p.addInitScript(() => addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '#mn-sh{display:none!important}'; document.head.appendChild(st); }));   // Spatial Home opens by itself half a minute in: not over the walk
    if (fold) await p.addInitScript(() => { window.__minestHinge = { status: 'partial', angle: 1.9 }; });
    if (process.env.FILE === '1') await cx.route(/minest-app\.vercel\.app\/(school-city|city-room|voxel-factory)\//, r => { const f = path.join(root, new URL(r.request().url()).pathname); const ty = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.mp3': 'audio/mpeg' }[path.extname(f)] || 'application/octet-stream'; fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: ty, headers: { 'access-control-allow-origin': '*' } }) : r.fulfill({ status: 404 }); });
    await p.goto(process.env.FILE === '1' ? 'file://' + path.join(root, page) : base + page, { waitUntil: 'load', timeout: 240000 }); await p.waitForTimeout(5000);
    const bid = 'board-ec6-sci', shot = n => p.screenshot({ path: path.join(shots, 'city-' + n + '.png') });
    const ready = () => p.waitForFunction(() => { const w = document.querySelector('#mn-cty .ct-wait'); return w && w.hidden && document.querySelector('#mn-cty .ct-grid img'); }, null, { timeout: 60000 });
    const tap = async sel => { await p.locator('#mn-cty ' + sel).first().scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {}); const r = await p.locator('#mn-cty ' + sel).first().boundingBox(); assert.ok(r, 'no key ' + sel); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await p.waitForTimeout(500); };
    const game = async fn => { const f = p.frames().find(x => /school-city\/index\.html\?console/.test(x.url())); return f.evaluate(fn); };
    const blocks = () => game(() => window.__lc.game.world.blocks.size), idb = () => p.evaluate(b => new Promise(r => { const q = indexedDB.open('minest-city', 1); q.onsuccess = () => { const g = q.result.transaction('towns').objectStore('towns').get(b); g.onsuccess = () => r(g.result || null); }; }), bid);
    await p.evaluate(bid => { document.getElementById('mn-clun-splash')?.remove(); MinestUniverse.open({ path: [{ t: 'home' }, { t: 'world', bid }] }); MinestDisplay.open({ bid }); }, bid); await p.waitForTimeout(3500);
    await p.evaluate(() => { const h = document.getElementById('mn-sh'); if (h) h.style.display = 'none'; if (!document.querySelector('aside.wf')) [].find.call(document.querySelectorAll('button'), b => /Levels$/.test(b.textContent.trim()) && b.offsetWidth).click(); });
    await p.waitForSelector('aside.wf .wf-modes .city', { timeout: 8000 }); await p.waitForTimeout(2500); await shot('0-island');
    // the first layer: one row of modes; every stand-in presses its own original, which is out of sight in the column
    const row = await p.evaluate(() => { const acts = document.querySelector('aside.wf .wf-acts'), src = [].filter.call(acts.children, b => b.classList.contains('wfm-src')), hit = []; src.forEach(b => b.addEventListener('click', e => { e.stopImmediatePropagation(); hit.push(b.textContent.trim()); }, { capture: true, once: true }));
      const keys = [].slice.call(document.querySelectorAll('aside.wf .wf-modes > button')), box = keys.map(k => k.getBoundingClientRect()); keys.slice(2).forEach(k => k.click());   /* City's own key opens it itself */
      return { n: src.length, hit, seen: src.filter(b => b.offsetWidth).length, small: box.filter(r => r.width < 44 || r.height < 44).length, names: keys.map(k => k.textContent), first: box[1].right <= innerWidth }; });
    assert.strictEqual(row.seen, 0); assert.strictEqual(new Set(row.hit).size, row.n - 1, JSON.stringify(row)); assert.strictEqual(row.names.length, row.n + 1); assert.strictEqual(row.small, 0); assert.ok(row.first, 'Little City is in sight'); console.log('modes:', row.names.join(' · '));
    const boxes = () => p.evaluate(() => JSON.stringify([].map.call(document.querySelectorAll('aside.wf .wf-modes > button'), k => { const r = k.getBoundingClientRect(); return [k.textContent, Math.round(r.x), Math.round(r.y), Math.round(r.width)]; }))), box0 = await boxes();
    // a redrawn console has its row again before the next picture
    await p.evaluate(() => document.querySelector('aside.wf [data-wfter]') && document.querySelector('aside.wf [data-wfter]').click()); await p.waitForTimeout(60); assert.strictEqual(await boxes(), box0, 'no key of the row moves'); await p.waitForTimeout(300);
    await p.evaluate(() => document.querySelector('aside.wf [data-wfter].on') && document.querySelector('aside.wf [data-wfter].on').click()); await p.waitForTimeout(300);
    { const r = await p.locator('aside.wf .wf-modes .city').boundingBox(); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); }
    await p.waitForSelector('#mn-cty .ct-new'); await shot('1-new');
    await tap('[data-ct="start:school"]'); await ready(); await p.waitForTimeout(4000); await shot('2-school');
    const n0 = await blocks(); assert.ok(n0 > 100, 'the school town is there: ' + n0);
    const keys = await p.evaluate(() => [].map.call(document.querySelectorAll('#mn-cty button'), x => { const r = x.getBoundingClientRect(); return { a: x.dataset.ct, w: r.width, h: r.height, cut: r.bottom > innerHeight + 1 || r.right > innerWidth + 1 }; }).filter(k => k.w && (k.w < 40 || k.h < 43)).map(k => k.a + ' ' + Math.round(k.w) + '×' + Math.round(k.h)));
    console.log('small keys:', keys.join(', ') || 'none');
    console.log('menu cut:', await p.evaluate(() => [].filter.call(document.querySelectorAll('#mn-cty .ct-col button'), x => { const r = x.getBoundingClientRect(), c = x.parentElement.getBoundingClientRect(); return r.bottom > c.bottom + 1; }).map(x => x.dataset.ct).join(',') || 'none'));
    await tap('[data-ct="select:house"]');
    const sc = await p.locator('#mn-cty .ct-scene').boundingBox();
    const put = async () => { for (const [fx, fy] of [[.42, .62], [.5, .68], [.36, .55], [.6, .6], [.45, .75], [.3, .5]]) { const was = await blocks(); await p.touchscreen.tap(sc.x + sc.width * fx, sc.y + sc.height * fy); await p.waitForTimeout(1200); if (await blocks() !== was) return true; } return false; };
    assert.ok(await put(), 'a tap on the scene places a house'); const n1 = await blocks(); console.log('placed', n0, '→', n1);
    await tap('[data-ct="undo"]'); assert.strictEqual(await blocks(), n0, 'undo'); await tap('[data-ct="redo"]'); assert.strictEqual(await blocks(), n1, 'redo');
    await tap('[data-ct="drawer:ground"]'); assert.ok(await p.locator('#mn-cty [data-ct="select:path"]').count()); await tap('[data-ct="select:path"]'); await tap('[data-ct="length:1"]'); assert.strictEqual(await p.locator('#mn-cty output').textContent(), '2');
    await tap('[data-ct="drawer:build"]'); await tap('[data-ct="select:house"]'); await tap('[data-ct="swatch:2"]'); assert.ok(await p.locator('#mn-cty [data-ct="swatch:2"].on').count());
    await p.waitForTimeout(300); const cam0 = await game(() => window.__lc.view.getCamera().yaw); await tap("[data-ct=\"turn:1\"]"); await p.waitForTimeout(700); assert.notStrictEqual(await game(() => window.__lc.view.getCamera().yaw), cam0, 'turn');
    await tap('[data-ct="schools"]'); await p.waitForTimeout(400); await shot('3-schools'); assert.ok(await game(() => !document.querySelector('.lc-school-back').hidden)); await tap('[data-ct="schools"]');
    await tap('[data-ct="lang"]'); await p.waitForTimeout(1500); await ready(); await p.waitForTimeout(2500); await shot('4-zh');
    assert.strictEqual(await game(() => document.documentElement.lang), 'zh-Hans'); assert.strictEqual(await blocks(), n1, 'the town is the same in the other language');
    const kept = await idb(); assert.ok(kept && kept.c, 'in IndexedDB'); console.log('code', kept.c.length, 'characters');
    await tap('[data-ct="close"]'); await p.waitForTimeout(900);
    const kn = await p.evaluate(b => MinestKnowledge.get('uv:city:' + b), bid); assert.strictEqual(kn && kn.c, (await idb()).c, 'in MinestKnowledge');
    await p.evaluate(b => MinestCityMode.open(b), bid); await ready(); await p.waitForTimeout(1500); assert.strictEqual(await blocks(), n1, 'opens as it was left');
    await tap('[data-ct="new"]'); await tap('[data-ct="start:island"]'); assert.ok(await p.locator('#mn-cty .sure').count(), 'asks first'); await shot('5-sure'); await tap('[data-ct="start:island"]'); await p.waitForTimeout(800); await ready(); await p.waitForTimeout(3000); await shot('6-island');
    const n2 = await blocks(); assert.ok(n2 < n1, 'an empty island: ' + n2);
    await tap('[data-ct="new"]'); await tap('[data-ct="start:prev"]'); await tap('[data-ct="start:prev"]'); await p.waitForTimeout(800); await ready(); await p.waitForTimeout(1500); assert.strictEqual(await blocks(), n1, 'the old one is back');
    await p.evaluate(() => MinestCityMode.close()); await p.waitForTimeout(700); assert.ok(!await p.locator('#mn-cty').count());
    console.log('OK', W + '×' + H, fold ? 'half folded' : '', page, process.env.FILE === '1' ? '(two origins)' : '', 'errors:', errs.filter(x => !/Failed to fetch|NetworkError/.test(x)).slice(0, 4));
  } finally { await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
