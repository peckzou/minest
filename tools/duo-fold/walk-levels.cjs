/* Walks My World's folded console on the Duo page from the island down to one item (levels 1 → 6), building what the
   sample island lacks on the way (a bookshelf in the first room, filled by Smart Display), and audits the console at
   levels 5 and 6 with audit.js. Nothing is saved anywhere but the headless browser's own storage.
     python3 -m http.server 3977 &
     PLAYWRIGHT=/path/to/node_modules/playwright-core node tools/duo-fold/walk-levels.cjs "aside.wf [data-wfopen]"
   PAGE=iPhoneDuo.html (default) · SHOTS=dir for screenshots.
   The walk skips the app's opening screen; now and then the app's own start (→ Spatial Home, ~30 s after load) lands
   in the middle of it and covers the console ("Spatial Home shown at …" in the output). Run it again. */
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core'); const fs = require('fs');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-gl=angle'] });
  const cx = await b.newContext({ viewport: { width: 669, height: 951 }, hasTouch: true });
  const p = await cx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 120))); p.on('dialog', d => d.accept().catch(() => {}));
  await p.addInitScript(() => { window.__minestHinge = { status: 'partial', angle: 1.9 }; });
  await p.goto('' + (process.env.BASE || 'http://localhost:3977/') + '' + (process.env.PAGE || 'iPhoneDuo.html') + '', { waitUntil: 'load', timeout: 240000 }); await p.waitForTimeout(5000);
  await p.addScriptTag({ content: fs.readFileSync(require('path').join(__dirname, 'audit.js'), 'utf8') });
  await p.evaluate((bid) => { document.getElementById('mn-clun-splash')?.remove(); MinestUniverse.open({ path: [{ t: 'home' }, { t: 'world', bid }] }); MinestDisplay.open({ bid }); }, 'board-ec6-sci'); await p.waitForTimeout(3000);
  const lv = () => p.evaluate(() => MinestWorldFold.level());
  await p.evaluate(() => { window.__shLog = []; const iv = setInterval(() => { const e = document.getElementById('mn-sh'); if (e && e.offsetWidth) { clearInterval(iv); window.__shLog.push('Spatial Home shown at ' + Math.round(performance.now())); } }, 50); document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button,[role=button]'); window.__shLog.push(Math.round(performance.now()) + ' click ' + (b ? (b.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 30) + ' ' + [].map.call(b.attributes, a => a.name).filter(n => n.startsWith('data-')).join(',') + ' in ' + ((b.closest('aside.wf,.mn-pv,.mn-dsp,.wf-ok') || {}).className || '?').split(' ')[0] : e.target.tagName)); }, true); });
  const click = async (sel, re) => { const r = await p.evaluate(([sel, re]) => { const rx = re ? new RegExp(re) : null, b = [].find.call(document.querySelectorAll(sel), x => x.offsetWidth && !x.disabled && (!rx || rx.test(x.textContent))); if (!b) return null; b.click(); return b.textContent.replace(/\s+/g, ' ').trim().slice(0, 40) || sel; }, [sel, re || '']); await p.waitForTimeout(1300); return r; };
  const dbl = async (x, y) => { await p.evaluate(async ([x, y]) => { const t = document.elementFromPoint(x, y); for (let i = 0; i < 2; i++) { for (const ty of ['pointerdown', 'pointerup']) t.dispatchEvent(new PointerEvent(ty, { bubbles: true, clientX: x, clientY: y, isPrimary: true, pointerId: 1, pointerType: 'touch' })); await new Promise(r => setTimeout(r, 120)); } }, [x, y]); await p.waitForTimeout(1500); };
  const audit = async (label) => { const a = await p.evaluate(() => MinestFoldAudit()); const by = {}; a.issues.forEach(i => (by[i.kind] = by[i.kind] || []).push(i.what + ' @' + i.where)); console.log('== ' + label + ' · level ' + a.level + ' · ' + a.buttons + ' buttons' + (a.hidden ? ' (' + a.hidden + ' in scrolling boxes, out of sight)' : '')); Object.keys(by).forEach(k => { console.log(' ' + k + ' ×' + by[k].length); by[k].slice(0, 8).forEach(x => console.log('   ' + x)); }); a.scene.forEach(s => console.log(' ON THE SCENE: ' + s.what + ' @' + s.where)); await p.screenshot({ path: (process.env.SHOTS || require('os').tmpdir()) + '/duo-fold-' + label + '.png' }).catch(() => {}); };
  await dbl(334, 214); console.log('bld', await click('.wf [data-wfbld]')); await dbl(334, 214); console.log('level', await lv());
  // level 4: what the Display tools offer
  console.log('tab', await click('.wf .wf-center button', 'Display tools'));
  const keys = await p.evaluate(() => [].filter.call(document.querySelectorAll('aside.wf .wf-center button'), b => b.offsetWidth).map(b => b.textContent.replace(/\s+/g, ' ').trim().slice(0, 26) + ' {' + [].filter.call(b.attributes, a => a.name.startsWith('data-wf')).map(a => a.name.slice(7) + '=' + a.value.slice(0, 18)).join(',') + '}').slice(0, 60));
  console.log(keys.join(' | '));
  const open = await p.evaluate(() => [].map.call(document.querySelectorAll('aside.wf [data-wfopen]'), b => b.textContent.trim().slice(0, 30)));
  console.log('open keys:', open.join(' | ') || 'none');
  console.log('place', await click('aside.wf [data-wfdk=books]'), 'level', await lv());
  const st = async (t) => console.log(t, await p.evaluate(() => ({ lv: MinestWorldFold.level(), open: [].map.call(document.querySelectorAll('aside.wf [data-wfopen]'), b => b.textContent.replace(/\s+/g, ' ').trim().slice(0, 30)).slice(0, 6), confirm: [].filter.call(document.querySelectorAll('aside.wf button, .wf-ok button'), b => b.offsetWidth && /Confirm|✓|Done|Keep|Place/.test(b.textContent)).map(b => b.textContent.replace(/\s+/g, ' ').trim().slice(0, 24) + '{' + [].filter.call(b.attributes, a => a.name.startsWith('data-')).map(a => a.name).join(',') + '}').slice(0, 8), toast: [].map.call(document.querySelectorAll('[class*=toast]'), t => t.textContent.trim()).filter(Boolean).join('|').slice(0, 90) })));
  await st('after place');
  for (const step of process.argv.slice(2)) { const [sel, re] = step.split('~'); console.log('click', step, '→', await click(sel, re)); await st(' '); }
  if (await lv() === 5) {
    await audit('L5');
    console.log('L5 keys:', (await p.evaluate(() => [].filter.call(document.querySelectorAll('aside.wf .wf-center button, aside.wf .wf-menu button'), b => b.offsetWidth).map(b => b.textContent.replace(/\s+/g, ' ').trim().slice(0, 22) + ' {' + [].filter.call(b.attributes, a => a.name.startsWith('data-wf')).map(a => a.name.slice(7) + '=' + a.value.slice(0, 14)).join(',') + '}').slice(0, 40))).join(' | '));
    console.log('scene things:', await p.evaluate(() => { const pv = document.querySelector('.mn-pv'); return pv ? [].slice.call(pv.querySelectorAll('button, [data-i], [data-at]')).filter(b => b.offsetWidth).map(b => b.tagName + '.' + String(b.className).split(' ')[0] + '{' + [].map.call(b.attributes, a => a.name).filter(n => n.startsWith('data-')).join(',') + '}' + b.textContent.trim().slice(0, 14)).slice(0, 20).join(' | ') : 'no .mn-pv'; }));
  }
  if (await lv() === 5) {
    console.log('smart', await click('aside.wf [data-wfsmart]')); await st(' ');
    console.log('confirm', await click('aside.wf [data-wfconfirm], .wf-ok [data-wfconfirm], .wf-ok button', '')); await p.waitForTimeout(800); await st(' ');
    const things = await p.evaluate(() => { const pv = document.querySelector('.mn-pv'); return { console: [].map.call(document.querySelectorAll('aside.wf [data-wfpv]'), b => b.getAttribute('data-wfpv') + ':' + b.textContent.trim().slice(0, 16)).slice(0, 6), scene: pv ? [].filter.call(pv.querySelectorAll('[data-pvi], [data-i], .pv-it, .pv-card, button'), b => b.offsetWidth).map(b => b.tagName + '.' + String(b.className).split(' ')[0] + '{' + [].map.call(b.attributes, a => a.name + '=' + a.value.slice(0, 8)).filter(n => n.startsWith('data-')).join(',') + '}').slice(0, 14) : [] }; });
    console.log(JSON.stringify(things));
    await audit('L5-filled');
    const went = await p.evaluate(() => { const b = document.querySelector('.mn-pv .wv-w.f-item') || document.querySelector('aside.wf [data-wfpv]'); if (!b) return null; const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; for (const ty of ['pointerdown', 'pointerup', 'click']) b.dispatchEvent(new (ty === 'click' ? MouseEvent : PointerEvent)(ty, { bubbles: true, clientX: x, clientY: y, isPrimary: true, pointerId: 1 })); return b.outerHTML.slice(0, 160); }); await p.waitForTimeout(1200); console.log('item →', (went || '').slice(0, 60), 'level', await lv(), await p.evaluate(() => ({ sheet: !!document.querySelector('.mn-pv .pv-sheet'), layers: [].filter.call(document.body.children, e => e.offsetWidth && getComputedStyle(e).position === 'fixed').map(e => String(e.className).split(' ')[0]).join(',') })));
    if (await lv() === 5) { const pt = await p.evaluate(() => { const b = document.querySelector('.mn-pv .wv-w.f-item'); if (!b) return null; const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); if (pt) { await dbl(pt[0], pt[1]); console.log('double tap → level', await lv()); } }
    console.log('layers at 6:', await p.evaluate(() => [].filter.call(document.body.children, e => e.offsetWidth && getComputedStyle(e).position === 'fixed').map(e => e.tagName + '.' + String(e.className).split(' ')[0] + '#' + e.id).join(', ')), 'top at centre:', await p.evaluate(() => { const e = document.elementFromPoint(330, 700); let a = e; while (a.parentElement && a.parentElement !== document.body) a = a.parentElement; return a.tagName + '.' + a.className + '#' + a.id; }));
    if (await lv() === 6) { await audit('L6'); console.log('L6 keys:', (await p.evaluate(() => [].filter.call(document.querySelectorAll('aside.wf .wf-center button, aside.wf .wf-menu button, aside.wf .wf-acts button'), b => b.offsetWidth).map(b => b.textContent.replace(/\s+/g, ' ').trim().slice(0, 18)).slice(0, 40))).join(' | ')); }
  }
  console.log((await p.evaluate(() => window.__shLog)).join('\n'));
  console.log(errs.slice(0, 4)); await b.close();
})();
