/* Walks City mode's 🚶 Walk and ⛰ Terrain on the School City: the little person walks where the ground is tapped, is put
   down in the middle of the picture, walks to a building tapped and goes in (its room: what is on display); a ring of new
   land round the island, and Whole shows all the ground.
     PLAYWRIGHT=/path/to/node_modules/playwright-core node tools/city-mode/walk-explore.cjs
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
    await p.evaluate(() => { const h = document.getElementById('mn-sh'); if (h) h.style.display = 'none'; });
    await p.waitForSelector('aside.wf .wf-modes .city', { timeout: 30000 }); await p.waitForTimeout(1500);
    await p.waitForSelector('aside.wf .wf-modes .city', { timeout: 30000 }); await p.waitForTimeout(1500);
    { const r = await p.locator('aside.wf .wf-modes .city').boundingBox(); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); }
    await p.waitForSelector('#mn-cty .ct-new'); await tap('[data-ct="start:school"]'); await ready(); await p.waitForTimeout(5000);
    const me = () => game(() => { const s = window.__lc.hero.state; return { x: +s.x.toFixed(2), z: +s.z.toFixed(2), mode: s.mode, idle: window.__lc.ui.tray.state.idle }; });
    await tap('[data-ct="walk"]'); await p.waitForTimeout(600); const m0 = await me(); console.log('walk on', JSON.stringify(m0)); assert.ok(m0.idle, 'the hands are put down');
    assert.ok(await p.locator('#mn-cty [data-ct="hw:here"]').count(), 'the Walk panel'); await shot('walk-0');
    const sc = await p.locator('#mn-cty .ct-scene').boundingBox();
    // the ground near the figure: a tap a little off it walks it there
    const near = await game(() => { const s = window.__lc.hero.state, v = window.__lc.view; return v.worldToScreen([s.x + 3, s.y, s.z + 3]); });
    let moved = false;
    for (const [dx, dy] of [[0, 0], [30, 10], [-30, 20], [20, -25], [-40, -10]]) { await p.touchscreen.tap(sc.x + near[0] + dx, sc.y + near[1] + dy); await p.waitForTimeout(2500); const m = await me(); if (Math.hypot(m.x - m0.x, m.z - m0.z) > 1) { moved = true; console.log('walked to', m.x, m.z); break; } }
    assert.ok(moved, 'a tap on the ground walks the little person'); await shot('walk-1');
    await tap('[data-ct="hw:here"]'); await p.waitForTimeout(1200); const m2 = await me(), cam = await game(() => window.__lc.view.getCamera().target);
    console.log('put here', m2.x, m2.z, 'camera', cam.map((v) => v.toFixed(1)).join()); assert.ok(Math.hypot(m2.x - cam[0], m2.z - cam[2]) < 6, 'put down in the middle of the picture');
    // a building near it: tapped, the figure walks to its door and goes in
    const bld = await game(() => { const { game, hero, view } = window.__lc, s = hero.state; let best = null;
      for (const [c, k] of game.shape.kinds ?? []) { if (k !== 'house') continue; const x = (c & 255) + 0.5, z = ((c >> 8) & 255) + 0.5, y = (c >> 16) * 0.8 + 0.4, d = Math.hypot(x - s.x, z - s.z); const sp = view.worldToScreen([x, y, z]), me = hero.screenPoint(); if (d > 3 && d < 24 && Math.hypot(sp[0] - me[0], sp[1] - me[1]) > 60 && sp[1] > 40 && (!best || d < best.d)) best = { d, x, y, z }; }
      if (!best) return null; const pt = view.worldToScreen([best.x, best.y, best.z]); return { ...best, sx: pt[0], sy: pt[1] }; });
    console.log('building', JSON.stringify(bld)); assert.ok(bld, 'a house near the figure');
    // a tap on the figure itself opens its sheet (level, gear, Places): closed again before the house is tapped
    const sheet = await game(() => { const b = document.querySelector('[data-hero="close"]'); if (b && b.offsetParent) { b.click(); return true; } return false; }); console.log('sheet was open', sheet); await p.waitForTimeout(500);
    await p.touchscreen.tap(sc.x + bld.sx, sc.y + bld.sy);
    let room = false; for (let i = 0; i < 60 && !room; i++) { await p.waitForTimeout(500); room = (await p.locator('#mn-cty iframe.ct-room').count()) > 0; }
    assert.ok(room, 'it walks in: the room opens'); await p.waitForTimeout(4000); await shot('walk-2-room'); console.log('room', await p.locator('#mn-cty iframe.ct-room').getAttribute('title'));
    await tap('[data-ct="out"]'); await p.waitForTimeout(1500);
    const places = await p.evaluate(() => 1); console.log('places', JSON.stringify(await game(() => [window.__lc.hero.state.mode])));
    // ⛰ More land on the 150-column map, and Whole over all of it
    if (await p.locator('#mn-cty [data-ct="walk"].on').count()) await tap('[data-ct="walk"]');
    const land = () => game(() => { const h = window.__lc.game.terrain.height; let n = 0; for (let i = 0; i < h.length; i++) if (h[i] > 0) n++; return n; });
    const l0 = await land(); await tap('[data-ct="land"]'); await p.waitForTimeout(400); await tap('[data-ct="tp:ring"]'); let l1 = l0; for (let i = 0; i < 100 && l1 === l0; i++) { await p.waitForTimeout(150); l1 = await land(); }
    console.log('ring', l0, '→', l1); assert.ok(l1 > l0, 'a ring of new land'); await tap('[data-ct="home"]'); await p.waitForTimeout(2500); await shot('walk-3-whole');
    console.log('OK', W + '×' + H, page, 'errors:', errs.filter((x) => !/closest/.test(x)));
  } finally { await b.close(); server.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
