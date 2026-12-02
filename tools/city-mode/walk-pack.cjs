/* Walks City mode's backpack: the 🎒 key → a landmark set down, turned, made bigger, moved → furniture on the plaza → a search →
   a piece cannot be built through it → undo across both histories → left and opened again → taken away.
     PLAYWRIGHT=/path/to/node_modules/playwright-core node tools/city-mode/walk-pack.cjs   (PAGE, W, H, FOLD, SHOTS, FILE as walk.cjs) */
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
    await tap('[data-ct="pack"]'); await p.waitForFunction(() => document.querySelector('#mn-cty .ct-bp button'), null, { timeout: 20000 }); await p.waitForTimeout(1200); await shot('p0-pack');
    const st = () => p.evaluate(() => new Promise(r => { const f = e => { if (e.data && e.data.op === 'state') { removeEventListener('message', f); r(e.data); } }; addEventListener('message', f); setTimeout(() => r(null), 900); document.querySelector('#mn-cty iframe').contentWindow.postMessage({ type: 'minest-city', op: 'do', act: 'turn', by: 1 }, '*'); document.querySelector('#mn-cty iframe').contentWindow.postMessage({ type: 'minest-city', op: 'do', act: 'turn', by: -1 }, '*'); }));
    const count = () => p.evaluate(() => +(document.querySelector('#mn-cty .ct-c').textContent.match(/(\d+) (set out|件已摆出)/) || [0, -1])[1]);
    console.log('models', await p.evaluate(() => (document.querySelector('#mn-cty .ct-c').textContent.match(/(\d+) models/) || [])[1]));
    const sc = await p.locator('#mn-cty .ct-scene').boundingBox(); const put = async (n, L) => { for (const [fx, fy] of L) { await p.touchscreen.tap(sc.x + sc.width * fx, sc.y + sc.height * fy); await p.waitForTimeout(900); if (await count() === n) return [fx, fy]; } return null; };
    await p.locator('#mn-cty [data-ct-q]').fill('eiffel'); await p.waitForTimeout(500); assert.ok(await p.locator('#mn-cty .ct-bp button').count() >= 1, 'found by name'); await tap('.ct-bp button'); await p.evaluate(() => document.activeElement.blur());
    const at = await put(1, [[.4, .86], [.5, .88], [.35, .9], [.45, .8], [.55, .85]]); assert.ok(at, 'the Eiffel Tower stands'); await p.waitForTimeout(1800); await shot('p1-eiffel');
    await p.waitForFunction(() => document.querySelector('#mn-cty [data-ct="chosen:turn=1"]')); await tap('[data-ct="chosen:turn=1"]'); await tap('[data-ct="chosen:size=-1"]'); await p.waitForTimeout(500); assert.strictEqual(await p.locator('#mn-cty .ct-read output').textContent(), '0.75×'); await tap('[data-ct="chosen:move=0,1"]');
    await p.locator('#mn-cty [data-ct-q]').fill(''); await p.evaluate(() => document.activeElement.blur()); await tap('[data-ct="kind1:fixture"]'); await tap('[data-ct="packmore"]'); await tap('[data-ct="set:bp-fx-camp-fire"]'); assert.ok(await put(2, [[.62, .8], [.66, .85], [.3, .8], [.25, .75], [.7, .78]]), 'a camp fire'); await p.waitForTimeout(1200);
    await tap('[data-ct="kind1:building"]'); await p.waitForTimeout(700); await tap('.ct-bp button >> nth=24'); await put(3, [[.22, .72], [.2, .66], [.3, .7], [.15, .7], [.75, .85], [.8, .75]]); await p.waitForTimeout(1500); await shot('p2-set');
    const n3 = await count(); assert.ok(n3 >= 2); await tap('[data-ct="undo"]'); await p.waitForTimeout(400); assert.strictEqual(await count(), n3 - 1, 'undo'); await tap('[data-ct="redo"]'); await p.waitForTimeout(400); assert.strictEqual(await count(), n3, 'redo');
    // nothing is built through it
    await tap('[data-ct="drawer:build"]'); await tap('[data-ct="select:house"]'); const b0 = await blocks(); await p.touchscreen.tap(sc.x + sc.width * at[0], sc.y + sc.height * (at[1] + .045)); await p.waitForTimeout(900); console.log('a house on the tower:', (await blocks()) - b0);
    await p.evaluate(() => MinestCityMode.close()); await p.waitForTimeout(900); const kn = await p.evaluate(b => MinestKnowledge.get('uv:city:' + b), bid); assert.strictEqual(kn.d.length, n3); console.log('kept', JSON.stringify(kn.d));
    await p.evaluate(b => MinestCityMode.open(b), bid); await ready(); await p.waitForTimeout(2500); await tap('[data-ct="pack"]'); await p.waitForTimeout(900); assert.strictEqual(await count(), n3, 'as it was left'); await shot('p3-again');
    await tap('[data-ct="original"]'); await p.waitForTimeout(7000); await shot('p4-original'); await tap('[data-ct="original"]'); await p.waitForTimeout(1500); await ready(); await p.waitForTimeout(2500); await tap('[data-ct="pack"]'); await p.waitForTimeout(800); assert.strictEqual(await count(), n3, 'back from Original');
    await p.evaluate(() => MinestCityMode.close()); await p.waitForTimeout(700);
    console.log('OK', W + '×' + H, fold ? 'half folded' : '', page, process.env.FILE === '1' ? '(two origins)' : '', 'errors:', errs.filter(x => !/Failed to fetch|NetworkError/.test(x)).slice(0, 4));
  } finally { await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
