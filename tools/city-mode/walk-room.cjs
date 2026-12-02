/* Walks a room of City mode: a School City → Go in → a tap on a building → a list → Fill → a place tapped, its card read,
   its stand changed, taken away, undo → another theme → walking → out → left and opened again: the room is as it was.
     PLAYWRIGHT=/path/to/node_modules/playwright-core node tools/city-mode/walk-room.cjs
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
    if (fold) {
      await p.waitForSelector('aside.wf [data-mncity]', { state: 'attached', timeout: 8000 }); await shot('0-island');
      await p.evaluate(() => document.querySelector('aside.wf [data-mncity]').click());
    } else await p.evaluate(bid => MinestCityMode.open(bid), bid);
    await p.waitForSelector('#mn-cty .ct-new'); await shot('1-new');
    await tap('[data-ct="start:school"]'); await ready(); await p.waitForTimeout(4000);
    const room = async fn => p.frames().find(x => /city-room\/index\.html/.test(x.url())).evaluate(fn), inRoom = () => p.waitForFunction(() => document.querySelector('#mn-cty .ct-room') && document.querySelector('#mn-cty [data-ct="tab:theme"]:not([disabled])'), null, { timeout: 30000 });
    const shownIn = () => room(() => window.__room.state().shown.length), btn = sel => p.locator('#mn-cty ' + sel).count();
    await tap('[data-ct="enter"]'); await shot('r0-enter');
    const sc = await p.locator('#mn-cty .ct-scene').boundingBox(), spots = await game(() => { const g = window.__lc.game, v = window.__lc.view, out = []; for (const s of g.shape.structures.values()) if (s.kind === 'house') { const c = s.cells[Math.floor(s.cells.length / 2)], q = v.worldToScreen ? v.worldToScreen([(c % 48) + .5, 1, (Math.floor(c / 48) % 48) + .5]) : null; out.push(q); } return out; }).catch(() => []);
    let inn = false; for (const [fx, fy] of [[.5, .5], [.36, .43], [.55, .25], [.62, .2], [.75, .4], [.3, .3], [.5, .4], [.45, .3], [.4, .5]]) { await p.touchscreen.tap(sc.x + sc.width * fx, sc.y + sc.height * fy); await p.waitForTimeout(1300); if (await btn('.ct-room')) { inn = true; break; } }
    assert.ok(inn, 'a tap on a building goes in'); await inRoom(); await p.waitForTimeout(2500); await shot('r1-empty');
    await tap('[data-ct^="src:"]'); await p.waitForTimeout(400); assert.ok(await btn('.ct-cards button') > 10);
    await tap('[data-ct="smart"]'); await p.waitForTimeout(2600); const full = await shownIn(); assert.ok(full >= 6, 'filled: ' + full); await shot('r2-filled');
    const st = await room(() => window.__room.state()); console.log('room', st.size, 'people', st.people, 'shown', full);
    const pt = await room(() => window.__room.screen('b1')); const fr = await p.locator('#mn-cty .ct-room').boundingBox(); await p.touchscreen.tap(fr.x + pt.x, fr.y + pt.y); await p.waitForTimeout(600);
    assert.ok(await btn('.ct-read p'), 'the tapped card is read in the console'); await p.waitForFunction(() => true); await p.waitForTimeout(6500); assert.strictEqual(await room(() => window.__room.state().near), 'b1', 'the little person is in front of it'); await shot('r3-near');
    await tap('[data-ct="kind:banner"]'); assert.ok(await btn('[data-ct="kind:banner"].on')); await tap('[data-ct="remove"]'); await p.waitForTimeout(300); assert.strictEqual(await shownIn(), full - 1, 'taken away'); await tap('[data-ct="undo"]'); await p.waitForTimeout(300); assert.strictEqual(await shownIn(), full, 'undo');
    await tap('[data-ct="remove"]'); await p.waitForTimeout(200); await tap('.ct-cards button:not(.on)'); await p.waitForTimeout(300); assert.strictEqual(await shownIn(), full, 'another card in its place');
    await tap('[data-ct="tab:theme"]'); await tap('[data-ct="theme:sky"]'); await tap('[data-ct="walk"]'); await p.waitForTimeout(1800); await shot('r4-walk'); assert.strictEqual(await room(() => window.__room.state().mode), 'walk');
    const a = await room(() => window.__room.state().me); await p.touchscreen.tap(fr.x + fr.width * .5, fr.y + fr.height * .86); await p.waitForTimeout(1500); const b2 = await room(() => window.__room.state().me); console.log('walked', Math.hypot(a.x - b2.x, a.z - b2.z).toFixed(2), 'm');
    await tap('[data-ct="home"]'); await tap('[data-ct="lang"]'); await p.waitForTimeout(1200); await shot('r5-zh');
    const small = await p.evaluate(() => [].map.call(document.querySelectorAll('#mn-cty button'), x => { const r = x.getBoundingClientRect(); return { a: x.dataset.ct, w: r.width, h: r.height }; }).filter(k => k.w && (k.w < 40 || k.h < 43)).map(k => k.a + ' ' + Math.round(k.w) + '×' + Math.round(k.h))); console.log('small keys:', small.join(', ') || 'none');
    await tap('.ct-acts [data-ct="out"]'); await p.waitForFunction(() => !document.querySelector('#mn-cty .ct-room'), null, { timeout: 15000 }); await p.waitForTimeout(3500); await ready(); await shot('r6-out');
    await p.evaluate(() => MinestCityMode.close()); await p.waitForTimeout(900); const kn = await p.evaluate(b => MinestKnowledge.get('uv:city:' + b), bid); assert.strictEqual(Object.keys(kn.r).length, 1, 'the room is kept with the town'); console.log('kept', JSON.stringify(kn).length, 'characters');
    await p.evaluate(b => MinestCityMode.open(b), bid); await ready(); await p.waitForTimeout(1500); await tap('[data-ct="enter"]'); await tap('[data-ct^="goin:"]'); await inRoom(); await p.waitForTimeout(1500); assert.strictEqual(await shownIn(), full, 'as it was left'); await p.evaluate(() => MinestCityMode.close()); await p.waitForTimeout(700);
    console.log('OK', W + '×' + H, fold ? 'half folded' : '', page, process.env.FILE === '1' ? '(two origins)' : '', 'errors:', errs.filter(x => !/Failed to fetch|NetworkError/.test(x)).slice(0, 4));
  } finally { await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
