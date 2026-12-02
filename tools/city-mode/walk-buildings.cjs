/* Walks City mode's My World buildings: the 🏛 key → every blueprint set down on a level island of its own and read back
   as its building → one set down by a tap, undone, its Almanac stamp → the Almanac.
     PLAYWRIGHT=/path/to/node_modules/playwright-core node tools/city-mode/walk-buildings.cjs   (PAGE, W, H, FOLD, SHOTS, FILE as walk.cjs) */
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
    if (fold) {
      await p.waitForSelector('aside.wf [data-mncity]', { state: 'attached', timeout: 8000 }); await shot('0-island');
      await p.evaluate(() => document.querySelector('aside.wf [data-mncity]').click());
    } else await p.evaluate(bid => MinestCityMode.open(bid), bid);
    await p.waitForSelector('#mn-cty .ct-new'); await shot('1-new');
    await tap('[data-ct="start:school"]'); await ready(); await p.waitForTimeout(4000);
    await tap('[data-ct="mw"]'); await p.waitForTimeout(900); await shot('b0-shelf');
    const d = await p.evaluate(() => Object.keys(MinestDisplay.state())); const n = await p.locator('#mn-cty [data-ct^="stamp:"]').count(); console.log('buildings on the shelf', n, '· island state', d.join(',')); assert.ok(n >= 40, 'shelf ' + n);
    console.log('on this island:', await p.evaluate(() => { const h = [].filter.call(document.querySelectorAll('#mn-cty h4'), x => /On this island/.test(x.textContent))[0]; return h ? [].map.call(h.nextElementSibling.children, b => b.textContent).join(', ') : 'none of them'; }));
    await tap('[data-ct="stamp:museum"]'); await p.waitForTimeout(300); assert.ok(await p.locator('#mn-cty [data-ct="stamp:museum"].on').count());
    const sc = await p.locator('#mn-cty .ct-scene').boundingBox(), n0 = await blocks(); let done = false;
    for (const [fx, fy] of [[.45, .88], [.55, .85], [.4, .8], [.35, .9], [.6, .9], [.5, .95]]) { await p.touchscreen.tap(sc.x + sc.width * fx, sc.y + sc.height * fy); await p.waitForTimeout(1200); if (await blocks() > n0) { done = true; break; } }
    assert.ok(done, 'set down'); await p.waitForTimeout(1500); await shot('b1-museum');
    assert.ok(await game(() => [...window.__lc.game.shape.roles.values()].some(r => r.role === 'museum')), 'it is a museum');
    assert.ok(await game(() => window.__lc.ui.debug().built.includes('museum')), 'stamped in the Almanac');
    await tap('[data-ct="undo"]'); await p.waitForTimeout(400); assert.strictEqual(await blocks(), n0, 'one undo'); await tap('[data-ct="redo"]');
    await tap('[data-ct="almanac"]'); await p.waitForTimeout(1500); await shot('b2-almanac'); assert.ok(await game(() => !!document.querySelector('.lc-guide:not([hidden]) [data-entry="museum"]'))); await game(() => document.querySelector('[data-entry="museum"]').scrollIntoView({ block: 'center' })); await p.waitForTimeout(3500); await shot('b2b-clip'); console.log('clip', await game(() => { const v = document.querySelector('[data-entry="museum"] video'); return v ? v.currentTime.toFixed(1) + ' s playing ' + !v.paused : 'none'; })); await tap('[data-ct="almanac"]');
    await tap('[data-ct="drawer:build"]'); await p.waitForTimeout(300); assert.ok(await p.locator('#mn-cty [data-ct="select:house"]').count());
    await tap('[data-ct="lang"]'); await p.waitForTimeout(1500); await ready(); await tap('[data-ct="mw"]'); await p.waitForTimeout(900); await shot('b3-zh');
    await tap('[data-ct="lang"]'); await p.waitForTimeout(1500); await ready(); await p.waitForTimeout(1500);
    await tap('[data-ct="paint"]'); for (const c of ['pocket', 'watercolour', 'blueprint', 'pocket']) { await tap('[data-ct="look:coat=' + c + '"]'); await p.waitForTimeout(500); assert.ok(await p.locator('#mn-cty [data-ct="look:coat=' + c + '"].on').count(), c); }
    await tap('[data-ct="look:season=winter"]'); await tap('[data-ct="look:weather=snow"]'); await p.waitForTimeout(2500); await shot('b4-winter'); assert.ok(await p.locator('#mn-cty [data-ct="look:season=winter"].on').count());
    await tap('[data-ct="original"]'); await p.waitForTimeout(1500); await p.waitForFunction(() => { const w = document.querySelector('#mn-cty .ct-wait'); return w && w.hidden && document.querySelector('#mn-cty [data-ct="original"]'); }, null, { timeout: 60000 }); await p.waitForTimeout(3500); await shot('b5-original');
    const orig = await game(() => ({ coat: window.__lc.ui.tray.el.offsetWidth > 0, roles: [...window.__lc.game.shape.roles.values()].map(r => r.role), n: window.__lc.game.world.blocks.size, pages: !!document.querySelector('[data-entry="museum"]') }));
    assert.ok(orig.coat, 'its own tray is back'); assert.ok(!orig.roles.includes('museum') && !orig.roles.includes('university'), 'upstream roles only'); assert.ok(!orig.pages, 'upstream Almanac'); const n2 = orig.n;
    await tap('[data-ct="original"]'); await p.waitForTimeout(1500); await ready(); await p.waitForTimeout(3000); await shot('b6-back'); assert.ok(await game(() => [...window.__lc.game.shape.roles.values()].some(r => r.role === 'museum')), 'and back'); assert.strictEqual(await blocks(), n2, 'not a piece changed'); assert.ok(await p.locator('#mn-cty [data-ct="paint"]').count());
    await tap('[data-ct="paint"]'); assert.ok(await p.locator('#mn-cty [data-ct="look:coat=pocket"].on').count(), 'the coat is remembered');
    await p.evaluate(() => MinestCityMode.close()); await p.waitForTimeout(900); const kn = await p.evaluate(b => MinestKnowledge.get('uv:city:' + b), bid); assert.deepStrictEqual(kn.l, { coat: 'pocket', time: 'run', season: 'winter', weather: 'snow' });
    console.log('OK', W + '×' + H, fold ? 'half folded' : '', page, process.env.FILE === '1' ? '(two origins)' : '', 'errors:', errs.filter(x => !/Failed to fetch|NetworkError/.test(x)).slice(0, 4));
  } finally { await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
