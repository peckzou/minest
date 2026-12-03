#!/usr/bin/env node
// App Store screenshots: opens the app's own iPhone page (ios/Minest/Minest/iphone.html) in WebKit, Safari's engine,
// at the iPhone 17 Pro screen (402 × 874 points, 3× = 1206 × 2622 pixels), and saves the scenes in scenes.mjs.
//   node tools/appstore/capture.mjs [--lang zh|en|both] [--scale 3] [--only id,id] [--survey] [--out appstore/out]
// --survey opens every Dock app in turn and saves a small picture of each (to choose and check scenes).
// Needs: npm i --no-save playwright && npx playwright install --with-deps webkit (the appstore workflow does this).
// The pages' own website (minest-app.vercel.app) is answered from this checkout, so what is captured is this branch.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { SCENES, prepare } from './scenes.mjs';
import { demoStorage } from './demo.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const has = k => process.argv.includes('--' + k);
const OUT = path.resolve(ROOT, arg('out', 'appstore/out'));
const SCALE = +arg('scale', 3);
const LANGS = (arg('lang', 'both') === 'both' ? ['zh', 'en'] : [arg('lang')]);
const ONLY = (arg('only', '') || '').split(',').filter(Boolean);
const PAGE = arg('page', 'ios/Minest/Minest/iphone.html');
const VIEW = { width: +arg('w', 402), height: +arg('h', 874) };

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.wasm': 'application/wasm', '.hdr': 'application/octet-stream', '.ktx2': 'application/octet-stream', '.bin': 'application/octet-stream' };
const fileFor = p => { p = decodeURIComponent(p); if (p === '/' || p === '/iphone.html') return path.join(ROOT, PAGE); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, path.normalize(p)); return f.startsWith(ROOT) ? f : null; };
function serve() {
  const s = http.createServer((q, r) => {
    const f = fileFor(new URL(q.url, 'http://x').pathname);
    if (!f) { r.writeHead(403); return r.end(); }
    fs.stat(f, (e, st) => { if (e || !st.isFile()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', 'content-length': st.size, 'access-control-allow-origin': '*' }); fs.createReadStream(f).pipe(r); });
  });
  return new Promise(res => s.listen(0, '127.0.0.1', () => res({ s, base: 'http://127.0.0.1:' + s.address().port })));
}

const { webkit, devices } = await import('playwright');
const srv = await serve();
const browser = await webkit.launch();
fs.mkdirSync(OUT, { recursive: true });
const log = [];

async function open(lang) {
  const iphone = devices['iPhone 15 Pro'] || {};
  const ctx = await browser.newContext({ ...iphone, viewport: VIEW, screen: VIEW, deviceScaleFactor: SCALE, isMobile: true, hasTouch: true, locale: lang === 'zh' ? 'zh-CN' : 'en-US', timezoneId: 'America/Chicago', colorScheme: 'dark' });
  // the site itself from this checkout (sub pages, worlds, models)
  await ctx.route(/^https:\/\/minest-app\.vercel\.app\//, r => {
    const f = fileFor(new URL(r.request().url()).pathname);
    if (f && fs.existsSync(f) && fs.statSync(f).isFile()) r.fulfill({ body: fs.readFileSync(f), contentType: TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', headers: { 'access-control-allow-origin': '*' } });
    else r.fulfill({ status: 404, body: '' });
  });
  // no live services: sign-in, sync and AI stay off so nothing personal or flaky shows
  await ctx.route(/firebase|googleapis\.com\/identitytoolkit|firestore|gstatic\.com\/firebasejs|\/api\//, r => r.abort());
  const demo = has('no-demo') ? {} : demoStorage(lang);
  await ctx.addInitScript(([lang, demo]) => {
    try {
      for (const k in demo) if (localStorage.getItem(k) == null) localStorage.setItem(k, demo[k]);
      if (demo.focusboard_boards_v7_2 && localStorage.getItem('minest_activity_rings_v1') == null) {
        // a good week: today's rings most of the way round, six earlier days closed
        const day = o => { const d = new Date(); d.setDate(d.getDate() - o); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
        localStorage.setItem('minest_activity_rings_v1', JSON.stringify({ focusMinutes: 26, targetMinutes: 30, checkCount: 8, targetChecks: 10, goalPercent: 83, targetGoalPercent: 100, date: day(0) }));
        localStorage.setItem('minest_qualified_ring_days_v1', JSON.stringify([6, 5, 4, 3, 2, 1].map(day)));
      }
      localStorage.setItem('minest.lang', lang);
      localStorage.setItem('minest.onboarding.v1', '1');
      window.__minestSystemLangs = [lang === 'zh' ? 'zh-CN' : 'en-US'];
      window.__mnAppStore = true;   // pages may look for it to leave out debug-only notes
    } catch (e) {}
    addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '#mn-sh{display:none!important}'; document.head.appendChild(st); });   // Spatial Home opens by itself after a while
  }, [lang, demo]);
  const pg = await ctx.newPage(); const errors = [];
  pg.on('pageerror', e => errors.push(String(e.message || e).slice(0, 200)));
  await pg.goto(srv.base + '/iphone.html', { waitUntil: 'load', timeout: 180000 });
  const t0 = Date.now();
  while (Date.now() - t0 < 40000) {
    const st = await pg.evaluate(() => { document.getElementById('mn-clun-splash')?.remove(); const c = document.querySelector('.mn-bdock .mn-sk-close'); const on = document.documentElement.classList.contains('mn-start-active'); if (on && c) c.click(); return { on, dock: !!document.querySelector('.mn-bdock') }; });
    if (!st.on && st.dock) break; await pg.waitForTimeout(400);
  }
  await pg.waitForTimeout(2500);
  await pg.evaluate(() => { const s = document.getElementById('mn-sh'); if (s) s.style.display = 'none'; });
  return { ctx, pg, errors };
}

const shot = async (pg, file, jpeg, q = 70) => {
  await pg.screenshot({ path: file, type: jpeg ? 'jpeg' : 'png', quality: jpeg ? q : undefined, animations: 'allow', scale: 'device' });
};

if (has('survey')) {
  const lang = LANGS[0];
  const dir = path.join(OUT, 'survey'); fs.mkdirSync(dir, { recursive: true });
  let { ctx, pg, errors } = await open(lang);
  await shot(pg, path.join(dir, '00-home.jpg'), true);
  const apps = await pg.evaluate(() => [].map.call(document.querySelectorAll('.mn-bdock .mn-bapp'), (b, i) => ({ i, label: (b.getAttribute('aria-label') || b.title || b.textContent || '').trim().slice(0, 60), cls: b.className.slice(0, 80), shown: !!b.offsetWidth })));
  fs.writeFileSync(path.join(dir, 'dock.json'), JSON.stringify(apps, null, 1));
  const globals = await pg.evaluate(() => Object.keys(window).filter(k => /^Minest|^mn[A-Z]|^open[A-Z]/.test(k)).sort());
  fs.writeFileSync(path.join(dir, 'globals.json'), JSON.stringify(globals, null, 1));
  await ctx.close();
  const skip = /^(close|back|more|show tools|hide tools)|关闭|返回|更多|full screen|系统/i;
  for (const a of apps) {
    if (skip.test(a.label)) continue;
    ({ ctx, pg, errors } = await open(lang));
    const r = await pg.evaluate(i => { const b = document.querySelectorAll('.mn-bdock .mn-bapp')[i]; if (!b) return 'gone'; b.click(); return 'ok'; }, a.i);
    await pg.waitForTimeout(1500);
    // a Dock app may need a second press to open (the first selects it)
    const same = await pg.evaluate(() => !!document.querySelector('.mn-bdock .mn-bapp.mn-pill-active'));
    if (same) await pg.evaluate(i => { const b = document.querySelectorAll('.mn-bdock .mn-bapp')[i]; b && b.click(); }, a.i);
    await pg.waitForTimeout(5000);
    const name = String(a.i).padStart(2, '0') + '-' + a.label.replace(/[^\w一-鿿]+/g, '_').slice(0, 30);
    await shot(pg, path.join(dir, name + '.jpg'), true);
    log.push({ app: a.label, r, errors: errors.slice(0, 5) });
    await ctx.close();
  }
  fs.writeFileSync(path.join(dir, 'log.json'), JSON.stringify(log, null, 1));
} else {
  for (const lang of LANGS) {
    const dir = path.join(OUT, 'raw', lang); fs.mkdirSync(dir, { recursive: true });
    for (const sc of SCENES) {
      if (ONLY.length && !ONLY.includes(sc.id)) continue;
      const { ctx, pg, errors } = await open(lang);
      let note = '';
      try { note = (await prepare(pg, lang)) + ' | '; note += (await sc.go(pg, lang)) || ''; } catch (e) { note = 'FAILED ' + String(e.message || e).slice(0, 300); }
      await pg.waitForTimeout(sc.settle || 1500);
      await shot(pg, path.join(dir, sc.id + '.jpg'), true, SCALE < 2 ? 70 : 94);
      const top = await pg.evaluate(() => [].filter.call(document.querySelectorAll('body *'), e => { const st = getComputedStyle(e); if (st.position !== 'fixed' || st.display === 'none' || st.visibility === 'hidden' || +st.opacity === 0) return false; const r = e.getBoundingClientRect(); return r.width * r.height > 402 * 874 * 0.5; }).slice(-6).map(e => (e.id || '') + '.' + String(e.className).slice(0, 50) + ' z' + getComputedStyle(e).zIndex));
      const missing = await pg.evaluate(() => { try { return (window.MinestLang && MinestLang.missing && MinestLang.missing()) || []; } catch (e) { return []; } });
      log.push({ lang, scene: sc.id, note: note.slice(0, 4000), top, errors: errors.slice(0, 6), untranslated: [].concat(missing).slice(0, 30) });
      await ctx.close();
    }
  }
  fs.writeFileSync(path.join(OUT, 'raw', 'log.json'), JSON.stringify(log, null, 1));
}
await browser.close(); srv.s.close();
console.log(JSON.stringify(log, null, 1).slice(0, 20000));
