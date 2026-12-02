/* What goes about the town: a car, a boat, a balloon, a drone, a windmill — and a building of the backpack gone into. See walk.cjs. */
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
    // a car on a road, a yacht on the sea, a balloon, a windmill, a tower to go into
    const at = await game(() => { const g = window.__lc.game, N = Math.round(Math.sqrt(g.terrain.height.length)), w = g.world, key = [...w.floors.keys()], d = window.__lc.decor(); return d.trial = null, { N, n: w.floors.size, blocks: w.blocks.size }; }); console.log(JSON.stringify(at));
    const set = (id, lo) => game(`(async () => { const d = window.__lc.decor(); for (let k = 0; k < 4000; k++) { const x = 6 + (k * 7) % 40, z = 6 + (k * 13) % 41, y = ${lo}; const r = await d.add('${id}', x, y, z).catch(e => String(e)); if (r === 'ok') { const p = d.list[d.list.length - 1]; d.select ? d.select(null) : (d.selected = null); return [p.n, p.x, p.y, p.z]; } } return null; })()`);
    const road = await game(async () => { const { game, decor } = window.__lc, d = decor(); const C = window.__walkCells ||= null; return [...game.world.floors.entries()].filter(([, f]) => f === 'path' || f === 'plaza').map(([c]) => c); });
    console.log('roads', road.length);
    const ids = { yacht: await set('object_54_sailing_yacht', 0), balloon: await set('object_56_hot_air_balloon', 1), mill: await set('BD-81', 1), drone: await set('object_63_drone', 1) };
    ids.car = await game(`(async () => { const d = window.__lc.decor(), g = window.__lc.game; const roads = new Set(${JSON.stringify(road)}); for (const c of roads) { for (const [x, y, z] of [window.__xyz ? window.__xyz(c) : [c & 63, c >> 12, (c >> 6) & 63], [c & 63, (c >> 6) & 63, c >> 12], [c >> 12, (c >> 6) & 63, c & 63], [(c >> 6) & 63, c >> 12, c & 63]]) { const n = d.list.length; const r = await d.add('object_53_electric_car', x, y, z).catch(() => 0); if (r === 'ok') { const p = d.list[n]; d.select ? d.select(null) : 0; const a = d.where(p.n); await new Promise(r => setTimeout(r, 1800)); const b = d.where(p.n); if (a && b && Math.hypot(a[0] - b[0], a[2] - b[2]) > .3) return [p.n, x, y, z]; d.remove(p.n); } } } return null; })()`);
    console.log(JSON.stringify(ids)); const where = () => game(() => { const d = window.__lc.decor(); return Object.fromEntries(d.list.map(p => [p.id, d.where(p.n)])); });
    const a = await where(); await shot('m0'); await p.waitForTimeout(3000); const b1 = await where(); await shot('m1'); for (const k in a) console.log(k, (a[k] || []).map(x => x.toFixed(2)).join(), '→', (b1[k] || []).map(x => x.toFixed(2)).join());
    for (const k of ['object_54_sailing_yacht', 'object_56_hot_air_balloon', 'object_63_drone', 'object_53_electric_car']) if (a[k]) assert.ok(Math.hypot(a[k][0] - b1[k][0], a[k][2] - b1[k][2]) > .1, k + ' goes about'); assert.deepStrictEqual(a['BD-81'], b1['BD-81']);
    const fps = await game(() => new Promise(r => { let n = 0; const t = performance.now(); const f = () => { n++; performance.now() - t > 3000 ? r(n / 3) : requestAnimationFrame(f); }; f(); })); console.log('fps', fps.toFixed(0));
    await p.evaluate(() => document.querySelector('#mn-cty iframe').contentWindow.postMessage({ type: 'minest-city', op: 'do', act: 'sky', what: 'time', value: 'night' }, '*')); await tap('[data-ct="paint"]'); await p.waitForTimeout(400); const night = await p.locator('#mn-cty [data-ct="look:time=night"], #mn-cty [data-ct="time:night"]').count(); if (night) await tap('[data-ct$="night"]'); await p.waitForTimeout(6000); await shot('m2-night');
    // gone into, by its own door, and its room is kept under its own number
    await tap('[data-ct="enter"]'); const scr = await game(() => { const d = window.__lc.decor(), p = d.list.find(q => q.id === 'BD-81'); window.__lc.ui.glideTo([p.x + 1, p.y + 1, p.z + 1], 6); return p.u; }); await p.waitForTimeout(2500);
    const sc = await p.locator('#mn-cty .ct-scene').boundingBox(); let room = false; for (const [fx, fy] of [[.5, .5], [.5, .45], [.5, .55], [.52, .4], [.47, .6], [.55, .5], [.45, .5]]) { await p.touchscreen.tap(sc.x + sc.width * fx, sc.y + sc.height * fy); await p.waitForTimeout(1500); if (await p.locator('#mn-cty iframe.ct-room').count()) { room = true; break; } }
    assert.ok(room, 'into the windmill'); await p.waitForTimeout(5000); await shot('m3-room'); console.log('room', await p.locator('#mn-cty iframe.ct-room').getAttribute('title'));
    await tap('[data-ct="out"]'); await p.waitForTimeout(800); await p.evaluate(() => MinestCityMode.close()); await p.waitForTimeout(900); const kn = await p.evaluate(b => MinestKnowledge.get('uv:city:' + b), bid); assert.ok(Object.keys(kn.r).includes(String(10000000 + scr)), JSON.stringify(Object.keys(kn.r))); assert.ok(kn.d.every(r => r.length === 7));
    console.log('OK', W + '×' + H, fold ? 'half folded' : '', page, process.env.FILE === '1' ? '(two origins)' : '', 'errors:', errs.filter(x => !/Failed to fetch|NetworkError/.test(x)).slice(0, 4));
  } finally { await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
