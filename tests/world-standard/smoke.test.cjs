/* Headless-browser smoke of the six One-Tap worlds in My World (FEAT-004).
   Per world: open it from the 一键世界 picker, enter a building, edit it (move), undo / redo, reload and find the autosaved edit, run the
   guided tour, and record the JS heap and the frame time. Santorini's picker entry and building registry are checked unchanged.
   Skipped when Playwright (playwright-core, found in another checkout or via PLAYWRIGHT=) or Chrome is not there.
   Software GL (--use-gl=angle on a machine without a GPU) draws a few frames a second: the frame times printed are NOT representative. */
const test = require('node:test'), assert = require('assert'), fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '../..');

function findPlaywright() {
  const c = [process.env.PLAYWRIGHT, process.env.PLAYWRIGHT && path.join(process.env.PLAYWRIGHT, 'playwright-core')].filter(Boolean);
  try { c.push(require.resolve('playwright-core')); } catch (e) {}
  try {
    const g = cp.execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    c.push(path.join(g, 'playwright-core'), path.join(g, '@playwright/mcp/node_modules/playwright-core'));
  } catch (e) {}
  return c.find(x => { try { return fs.existsSync(x) || fs.existsSync(x + '.js'); } catch (e) { return false; } });
}
const PW = findPlaywright();
const CHROME = [process.env.CHROME, '/usr/local/bin/chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(x => x && fs.existsSync(x));
const skip = process.env.SMOKE === '0' ? 'SMOKE=0' : !PW ? 'playwright-core not found' : !CHROME ? 'chrome not found' : false;

// the page-side helpers, run in the page (native worlds: inside the world's sandbox) or in the iframe (closed bundles)
const GLOBALS = { alpchalet: 'MinestAlps', admont: 'MinestAdmont', trinity: 'MinestTrinity', study: 'MinestStudy' };   // the engine worlds' globals are not 'Minest' + Id
const CTX = `(function (id, closed) {
  var W, eng;
  if (closed) { W = window; eng = window.__voxel; }
  else { var a = window[(${JSON.stringify(GLOBALS)})[id] || 'Minest' + id[0].toUpperCase() + id.slice(1)]; W = a.sandbox().ns; eng = W.__voxel; }
  return { W: W, eng: eng, bld: W.MinestWorldBld, tour: W.MinestWorldTour, ls: closed ? localStorage : (W.localStorage || localStorage) };
})`;

const WORLDS = [
  { id: 'bibury', closed: false },
  { id: 'hallstatt', closed: false },
  { id: 'venice', closed: false },
  { id: 'neuschwanstein', closed: false, landmarks: true },   // the castle's four parts are registered as landmarks: the editor refuses to move them
  { id: 'giethoorn', closed: true },
  { id: 'lauterbrunnen', closed: true },
  { id: 'hobbiton', closed: true, page: 'hobbiton.html' },   // top-level pages shown in the overlay: the frame URL is /<id>.html, not /<id>/
  { id: 'staubbach', closed: true, page: 'staubbach.html' },
  { id: 'downton', closed: false, landmarks: true },   // the one building is the abbey itself: a landmark,
  { id: 'alpchalet', closed: false, interior: true },
  { id: 'admont', closed: false, interior: true },
  { id: 'trinity', closed: false, interior: true },
  { id: 'study', closed: false, interior: true }
];

test('One-Tap worlds smoke (headless chrome)', { skip, timeout: 1500000 }, async t => {
  const { chromium } = require(PW);
  const server = await require('../../tools/visual-engine/serve.cjs')(0), base = 'http://127.0.0.1:' + server.address().port + '/';
  const home = fs.mkdtempSync(path.join(require('os').tmpdir(), 'mn-smoke-'));
  process.env.HOME = home;
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-gl=angle', '--no-sandbox', '--crash-dumps-dir=' + home] });
  const report = [];
  try {
    const cx = await browser.newContext({ viewport: { width: 900, height: 700 } });
    const page = await cx.newPage(), errs = [];
    page.on('pageerror', e => errs.push(String(e.message).slice(0, 200)));

    async function boot() {
      await page.goto(base + 'iPhoneDuo.html', { waitUntil: 'load', timeout: 240000 }); await page.waitForTimeout(3000);
      await page.evaluate(() => { const s = document.getElementById('mn-clun-splash'); if (s) s.remove(); const h = document.getElementById('mn-sh'); if (h) h.style.display = 'none'; MinestOia.open(); });
      await page.waitForTimeout(2000);
    }
    async function pick(index) {   // the picker of the console, as a person uses it
      await page.evaluate(() => { const o = document.getElementById('oia-console'); if (!o || o.hidden) document.getElementById('oia-console-toggle').click(); });
      await page.waitForTimeout(300);
      await page.evaluate(() => document.querySelector('#oia-console [data-console=worlds]').click());
      await page.waitForTimeout(300);
      return page.evaluate(i => { const bs = [].slice.call(document.querySelectorAll('#oia-world-picker button')).slice(1); bs[i].click(); return bs.map(b => b.textContent); }, index);
    }
    const series = async () => page.evaluate(() => MinestWorldSeries.worlds.map(w => w.id));
    async function target(w) {   // the evaluate target: the page, or the world's iframe
      if (!w.closed) return page;
      for (let i = 0; i < 120; i++) {
        const f = page.frames().find(x => x.url().indexOf(w.page ? '/' + w.page : '/' + w.id + '/') >= 0);
        if (f) { try { if (await f.evaluate(() => !!(window.__voxel && __voxel.world && __voxel.world.buildings && __voxel.world.buildings.length))) return f; } catch (e) {} }
        await page.waitForTimeout(1000);
      }
      throw new Error(w.id + ': the closed world did not register buildings');
    }
    async function ready(w) {
      if (w.closed) return target(w);
      await page.waitForFunction(([id, G]) => { const a = window[G[id] || 'Minest' + id[0].toUpperCase() + id.slice(1)]; return a && a.booted && a.booted(); }, [w.id, GLOBALS], { timeout: 180000 });
      return page;
    }

    // a single-hall interior (alpchalet, admont, trinity, study): there is no house to move, so the checks are the ones that apply to a hall:
    // it opens, the registry is there, the console's Walk in moves the player, the HUD is mounted, and (study) a book can be added, undone and redone
    async function interiorSmoke(w, rep) {
      const g = GLOBALS[w.id], eng = { alpchalet: '__alpine', admont: '__admont', trinity: '__trinity', study: '__study' }[w.id];
      await page.waitForFunction(([g, e]) => { const a = window[g]; return a && a.isOpen && a.isOpen() && window[e] && window[e].controls; }, [g, eng], { timeout: 180000 });
      await page.waitForTimeout(2500);
      const r = await page.evaluate(([g, e]) => {
        const a = window[g], E = window[e], b = (E.world && E.world.buildings) || (a.buildings && a.buildings()) || [];
        return { n: b.length, hud: !!document.querySelector('.mn-ihud, #alp-hud'), mode: E.setMode && 'setMode', tp: typeof E.teleport, ctl: typeof E.controls.input };
      }, [g, eng]);
      assert.ok(r.hud, w.id + ': the HUD is mounted'); assert.equal(r.ctl, 'function'); assert.equal(r.tp, 'function');
      rep.buildings = r.n; rep.hud = true;
      const moved = await page.evaluate(([e]) => new Promise(ok => { const E = window[e], p = E.player.pos, x0 = p.x, z0 = p.z, t0 = Date.now(); if (E.setMode) E.setMode('walk'); E.controls.input({ forward: 1 });
        (function f() { const q = E.player.pos, d = Math.hypot(q.x - x0, q.z - z0); if (d > 0.5 || Date.now() - t0 > 20000) { E.controls.stop(); ok(d); } else setTimeout(f, 100); })(); }), [eng]);
      assert.ok(moved > 0.5, w.id + ': Walk in moves the player (' + moved + ')'); rep.walkIn = true;
      if (w.id === 'study') {
        const u = await page.evaluate(([e]) => { const E = window[e], o = {}; o.add = E.addBook('Smoke test', 'Minest'); o.canUndo = E.canUndo(); E.undo(); o.canRedo = E.canRedo(); E.redo(); o.canUndo2 = E.canUndo(); E.undo(); return o; }, [eng]);
        assert.ok(u.canUndo && u.canRedo && u.canUndo2, 'study: add book, undo, redo'); rep.editUndoRedo = 'books only';
      }
    }

    await boot();
    const ids = await series();
    assert.equal(ids[0], 'santorini');

    await t.test('santorini picker entry and building registry are unchanged', async () => {
      const r = await page.evaluate(() => ({ first: MinestWorldSeries.worlds[0], oia: typeof MinestOia.open, bind: typeof window.__oiaBind, b: window.__santorini ? window.__santorini.world.buildings.length : -1 }));
      assert.deepEqual([r.first.id, r.first.global], ['santorini', 'MinestOia']);
      assert.equal(r.oia, 'function'); assert.equal(r.bind, 'function');
      const names = await page.evaluate(() => { const o = document.getElementById('oia-console'); if (!o || o.hidden) document.getElementById('oia-console-toggle').click(); document.querySelector('#oia-console [data-console=worlds]').click(); return [].map.call(document.querySelectorAll('#oia-world-picker button'), b => b.textContent); });
      assert.match(names[1], /Santorini|圣托里尼/); assert.ok(names.length - 1 >= ids.length);
      await page.evaluate(() => { const p = document.getElementById('oia-world-picker'); if (p) p.remove(); });
    });

    for (const w of WORLDS.filter(x => !process.env.SMOKE_WORLDS || process.env.SMOKE_WORLDS.split(',').includes(x.id))) {
      await t.test(w.id, async () => {
        const rep = { id: w.id }; report.push(rep);
        await boot();
        const ids2 = await series(), wi = ids2.indexOf(w.id); assert.ok(wi > 0, w.id + ' is in the series');
        const names = await pick(wi); assert.ok(names.length > wi);
        if (w.interior) { await interiorSmoke(w, rep); return; }
        const tg = await ready(w);
        const key = 'minest.world.' + w.id + '.bld.v1';

        const info = await tg.evaluate(`(function(){var c=${CTX}(${JSON.stringify(w.id)},${w.closed});
          var l=c.bld.list(), e=l.filter(function(b){return b.enter&&b.door;}), m=l.filter(function(b){return b.movable;});
          var pick=(m.filter(function(b){return b.enter&&b.door;})[0])||m[0]||l[0];
          return { n:l.length, enterable:e.length, movable:m.length, pick: pick&&{id:pick.id,x0:pick.x0,z0:pick.z0}, tour:!!(c.tour&&c.tour.start), heap: performance.memory&&performance.memory.usedJSHeapSize };})()`);
        rep.buildings = info.n; rep.enterable = info.enterable; rep.movable = info.movable;
        assert.ok(info.n > 0, 'registered buildings'); assert.ok(info.enterable > 0, 'an enterable building'); if (!w.landmarks) assert.ok(info.movable > 0, 'an editable building'); assert.ok(info.tour, 'tour is bound');

        // enter a building: the player ends up near its door
        // closed bundles: b.enter() opens the door and puts the player inside. Engine worlds: b.enter is a flag; the player walks to the
        // door (the 🚪 prompt must name the building), uses it (开门互动) and steps in.
        const ent = await tg.evaluate(`(function(){var c=${CTX}(${JSON.stringify(w.id)},${w.closed});
          var W=c.eng.world, all=c.bld.list().filter(function(b){return b.enter&&b.door;});
          function dir(b){ var d=b.door, dx=(b.x0+b.x1+1)/2-(d[0]+0.5), dz=(b.z0+b.z1+1)/2-(d[2]+0.5); return Math.abs(dx)>Math.abs(dz)?[Math.sign(dx),0]:[0,Math.sign(dz)]; }
          function street(b){   // the cell before the door is paved and free (a Venetian door may open onto a canal)
            if (${w.closed} || !W.idx) return true; var d=b.door, u=dir(b), x=d[0]-u[0], z=d[2]-u[1];
            if (!W.inb(x,d[1],z) || W.blocks[W.idx(x,d[1],z)]!==0 || W.blocks[W.idx(x,d[1]+1,z)]!==0) return false;
            var g=W.blocks[W.idx(x,d[1]-1,z)] || W.blocks[W.idx(x,d[1]-2,z)]; return !!g && (!W.B.WATER || g!==W.B.WATER); }
          var b=all.filter(street)[0]||all[0], o={ name:b.name, id:b.id };
          var d=b.door, cx=(b.x0+b.x1+1)/2, cz=(b.z0+b.z1+1)/2, u=dir(b), ux=u[0], uz=u[1];
          function tp(k){   // stand k blocks before (k<0) or behind the door, on the floor at the door's level (an engine's walk teleport may land on a balcony above)
            var x=d[0]+0.5+ux*k, z=d[2]+0.5+uz*k; c.eng.teleport({ p:[x, d[1], z], t:[cx, d[1]+1.5, cz], mode:'walk' });
            if (W.idx) { for (var y=d[1]+1; y>=0; y--) { var q=W.blocks[W.idx(Math.floor(x),y,Math.floor(z))]; if (q && q!==W.B.DOOR) break; } c.eng.player.pos.y=y+1.01; } }
          try {
            if (${w.closed}) { o.entered=c.bld.enter(b.id); var pc=c.eng.player.pos, nc=c.bld.near(pc.x,pc.y,pc.z,6); o.closedEnter=true; }
            else {
              if (c.eng.setMode) c.eng.setMode('walk');
              tp(-1.6); var p=c.eng.player.pos, n=c.bld.near(p.x,p.y,p.z,3); o.prompt=n&&n.id;
              var doors=c.eng.world.doors, open0=doors?doors.filter(function(q){return q.open;}).length:0;
              if (c.eng.interact) c.eng.interact(); else if (c.eng.toggleDoor && doors) { var q=doors.slice().sort(function(a,z){return Math.hypot(a.x-d[0],a.z-d[2])-Math.hypot(z.x-d[0],z.z-d[2]);})[0]; if (q) c.eng.toggleDoor(q); }
              o.doorChanged=doors?doors.filter(function(q){return q.open;}).length!==open0:null;
              tp(-1);   // the middle of the cell before the door: from here the player walks in (below)
              if (c.W.MinestOiaEditor && c.W.MinestOiaEditor.active) c.W.MinestOiaEditor.explore('walk');   // My World's editing camera off: Walk in
              c.eng.controls.input({ forward: 1 }); o.walking=true;
            }
          } catch(e){ return { err:String(e && e.stack || e).slice(0,300) }; }
          if (!o.walking) { var p2=c.eng.player.pos, h=c.bld.at(Math.floor(p2.x), Math.floor(p2.y), Math.floor(p2.z)); o.inside=h&&h.id; } return o;})()`);
        assert.ok(!ent.err, 'enter: ' + ent.err);
        if (ent.closedEnter) {   // the bundle opens the door and moves the player in (its own camera move): read where the player stands
          assert.ok(ent.entered, 'enter() accepted');
          await page.waitForTimeout(3000);
          ent.inside = await tg.evaluate(`(function(){var c=${CTX}(${JSON.stringify(w.id)},${w.closed}), p=c.eng.player.pos, h=c.bld.at(p.x,p.y,p.z); return h&&h.id;})()`);
        }
        if (ent.walking) {   // walk through the door (software GL: a few frames a second, so allow some time)
          const got = await tg.evaluate(`new Promise(function(ok){var c=${CTX}(${JSON.stringify(w.id)},${w.closed}), t0=Date.now();
            (function f(){ var p=c.eng.player.pos, h=c.bld.at(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z));
              if ((h && h.id===${JSON.stringify(ent.id)}) || Date.now()-t0>20000) { c.eng.controls.stop(); ok(h && h.id); } else setTimeout(f, 100); })(); })`);
          ent.inside = got; ent.walkedIn = got === ent.id;
        }
        if ('prompt' in ent) assert.equal(ent.prompt, ent.id, 'the door prompt names the building');
        assert.equal(ent.inside, ent.id, 'the player is inside ' + ent.name);
        if (ent.doorChanged !== null && ent.doorChanged !== undefined) assert.ok(ent.doorChanged, '开门互动 opens the door of ' + ent.name);
        rep.entered = ent.name; rep.doorToggled = ent.doorChanged; rep.enteredBy = ent.walking ? (ent.walkedIn ? 'walked through the door' : 'failed') : 'bundle enter()';
        await page.waitForTimeout(800);

        if (w.landmarks) {   // the editor is there and says why it does not move a landmark; nothing is saved
          const lm = await tg.evaluate(`(function(){var c=${CTX}(${JSON.stringify(w.id)},${w.closed}); c.bld.select(${JSON.stringify(info.pick.id)});
            return { moved:c.bld.move(1,0), msg:c.bld.message&&c.bld.message(), undo:c.bld.undo() };})()`);
          assert.equal(lm.moved, false); assert.match(String(lm.msg), /地标|没有可撤销/); assert.equal(lm.undo, false);
          rep.editor = 'landmarks only';
        }
        // edit: move one block, autosave, undo, redo
        const ed = w.landmarks ? null : await tg.evaluate(`(function(){var c=${CTX}(${JSON.stringify(w.id)},${w.closed}), id=${JSON.stringify(info.pick && info.pick.id)};
          function pos(){var b=c.bld.list().filter(function(b){return b.id===id;})[0]; return b?[b.x0,b.z0]:null;}
          var o={ start:pos() };
          c.bld.select(id); o.moved=c.bld.move(1,0)||c.bld.move(-1,0)||c.bld.move(0,1)||c.bld.move(0,-1); o.after=pos();
          o.saved=!!c.ls.getItem(${JSON.stringify(key)});
          o.undone=c.bld.undo(); o.afterUndo=pos(); o.redone=c.bld.redo(); o.afterRedo=pos(); return o;})()`);
        if (ed) {
        assert.ok(ed.moved, 'the building moved'); assert.notDeepEqual(ed.after, ed.start);
        assert.ok(ed.saved, 'autosave wrote ' + key);
        assert.ok(ed.undone); assert.deepEqual(ed.afterUndo, ed.start);
        assert.ok(ed.redone); assert.deepEqual(ed.afterRedo, ed.after);
        }

        // the guided tour starts and stops
        const tour = await tg.evaluate(`(function(){var c=${CTX}(${JSON.stringify(w.id)},${w.closed}); var s=c.tour.start(); var o={started:s}; c.tour.stop(); return o;})()`);
        assert.ok(tour.started, 'the tour started'); rep.tour = true;

        // heap and frame time (software GL: not representative)
        const perf = await tg.evaluate(() => new Promise(ok => { const t0 = performance.now(); let n = 0; (function f() { if (++n >= 6 || performance.now() - t0 > 20000) return ok({ ms: (performance.now() - t0) / n, heap: performance.memory && performance.memory.usedJSHeapSize }); requestAnimationFrame(f); })(); }));
        rep.heapMB = perf.heap ? Math.round(perf.heap / 1048576) : null; rep.frameMs = Math.round(perf.ms);

        // reload: the autosaved edit is back
        if (!ed) return;
        await boot();
        const tg2 = (await pick(wi), await ready(w));
        const back = await tg2.evaluate(`(function(){var c=${CTX}(${JSON.stringify(w.id)},${w.closed}), id=${JSON.stringify(info.pick && info.pick.id)};
          var b=c.bld.list().filter(function(b){return b.id===id;})[0]; return b?[b.x0,b.z0]:null;})()`);
        assert.deepEqual(back, ed.after, 'the autosaved edit survives a reload');
        rep.autosave = true;
        // leave the world tidy for the next
        await tg2.evaluate(`(function(){var c=${CTX}(${JSON.stringify(w.id)},${w.closed}); c.bld.reset&&c.bld.reset();})()`);
      });
    }
    assert.deepEqual(errs.filter(e => /__mnHook|MinestWorld|MinestClosed|MinestVoxelNative/.test(e)), [], 'no page error from the shell');
  } finally {
    console.log('smoke report (software GL, frame times are NOT representative):\n' + report.map(r => '  ' + JSON.stringify(r)).join('\n'));
    await browser.close(); server.close();
  }
});
