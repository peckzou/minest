#!/usr/bin/env node
/* Minest offline · the migration's JavaScript, run for real in Chromium (2026-11-29; V2 2026-11-30).
   V2: the app's page stays on file:// (its storage does not fit a new origin); only the pages the app opens on their own
   (worlds, Living Knowledge) live on minest://app, and the first one moves the Vercel origin's own data there
   (ios/Minest/Minest/MinestOffline.swift). The two scripts that do the work — exportJS (read the old origin) and the
   migration page (write into the new one) — are plain JavaScript: this pulls them out of the Swift file and runs them.

     NODE_PATH=$(npm root -g) node tools/offline/test_migration.js     # Playwright's Chromium

   1. data round trip: localStorage, IndexedDB with versions, indexes, out-of-line / compound / auto-increment keys, Date,
      Map, Set, Blob (type and bytes), Float32Array; what v1 left in the new origin is cleared first
   2. the exits: already migrated, empty site (fine), failed export or not a secure context → the page from https
   3. the handler's Vercel → minest://app rewrite, and copy_offline_core.sh's build-time rewrite of the bundled pages */
'use strict';
const fs = require('fs'), path = require('path');
const SWIFT = fs.readFileSync(path.join(__dirname, '../../ios/Minest/Minest/MinestOffline.swift'), 'utf8');
const raw = (name) => { const m = SWIFT.match(new RegExp('static let ' + name + ' = #"""\\n([\\s\\S]*?)\\n    """#')); if (!m) throw new Error('no ' + name); return m[1].split('\n').map((l) => l.startsWith('    ') ? l.slice(4) : l).join('\n'); };
const EXPORT = raw('exportJS'), MIGRATE = raw('page');
let failures = 0;
const expect = (label, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) failures++; console.log((ok ? 'ok   ' : 'FAIL ') + label + (ok ? '' : '  got ' + JSON.stringify(got) + ' want ' + JSON.stringify(want))); };

const blank = (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>x</title>' });
const run = (p) => p.evaluate('(async () => {' + EXPORT + '})()');
async function roundTrip() {
  const b = await global.chromium.launch(); const ctx = await b.newContext();
  await ctx.route('https://old.test/**', blank); await ctx.route('https://site.test/**', blank);
  // ── the Vercel origin as a first party (the pages the app opens on their own saved here)
  const a = await ctx.newPage(); await a.goto('https://old.test/');
  await a.evaluate(async () => {
    localStorage.setItem('minest_ai_token', 'tok'); localStorage.setItem('boards', JSON.stringify({ n: 3 })); localStorage.setItem('shared', 'from-file');
    const open = (n, v, up) => new Promise((ok, no) => { const r = indexedDB.open(n, v); r.onupgradeneeded = () => up(r.result); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
    const db = await open('focusboard_idb_v1', 3, (d) => { d.createObjectStore('kv'); });
    await new Promise((ok) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put({ when: new Date(1700000000000), m: new Map([['a', 1]]), s: new Set([1, 2]), nested: { arr: [1, 'x', null] } }, 'state'); tx.objectStore('kv').put('plain', ['compound', 2]); tx.oncomplete = ok; }); db.close();
    const va = await open('minest-visual-assets', 1, (d) => { const s = d.createObjectStore('img', { keyPath: 'id' }); s.createIndex('by-kind', 'kind', { unique: false }); });
    await new Promise((ok) => { const tx = va.transaction('img', 'readwrite'); tx.objectStore('img').put({ id: 'p1', kind: 'photo', blob: new Blob([new Uint8Array([1, 2, 3, 250])], { type: 'image/png' }), f32: new Float32Array([1.5, -2]) }); tx.oncomplete = ok; }); va.close();
    const auto = await open('custom-db', 1, (d) => { d.createObjectStore('log', { autoIncrement: true }); });
    await new Promise((ok) => { const tx = auto.transaction('log', 'readwrite'); tx.objectStore('log').add({ t: 1 }); tx.objectStore('log').add({ t: 2 }); tx.oncomplete = ok; }); auto.close();
  });
  const siteJSON = await run(a);
  const sj = JSON.parse(siteJSON);
  console.log('export site:', Object.keys(sj.ls).length, 'keys,', sj.idb.map(d => d.name + '(' + d.stores.map(x => x.records.length).join('+') + ')').join(' '), '| secure', sj.secure, '| skipped', JSON.stringify(sj.skipped));
  // ── the new origin, the handler played by routes
  let done = 0, failed = null;
  await ctx.route('https://new.test/**', (r) => {
    const u = new URL(r.request().url());
    if (u.pathname === '/__offline/migrate.html') return r.fulfill({ status: 200, contentType: 'text/html', body: MIGRATE });
    if (u.pathname === '/__offline/export-site.json') return r.fulfill({ status: 200, contentType: 'text/plain', body: siteJSON });
    if (u.pathname === '/__offline/done') { done++; return r.fulfill({ status: 200, body: 'ok' }); }
    if (u.pathname === '/__offline/failed') { failed = u.searchParams.get('reason'); return r.fulfill({ status: 200, body: 'ok' }); }
    return blank(r);
  });
  const n = await ctx.newPage();
  await n.goto('https://new.test/x');
  await n.evaluate(() => { localStorage.setItem('focusboard_boards_v7_2', 'left by v1'); localStorage.setItem('minest.knowledge.v1', 'left by v1'); });
  await n.goto('https://new.test/__offline/migrate.html?next=' + encodeURIComponent('philosophers-island/index.html?from=app'));
  await n.waitForURL('**/philosophers-island/**', { timeout: 15000 }).catch(() => {});
  console.log('landed on:', n.url(), '| done calls:', done, '| failed:', failed);
  const check = await n.evaluate(async () => {
    const get = (db, st, k) => new Promise((ok) => { const r = indexedDB.open(db); r.onsuccess = () => { const d = r.result; const q = d.transaction(st).objectStore(st).get(k); q.onsuccess = () => { ok({ v: q.result, idx: Array.from(d.transaction(st).objectStore(st).indexNames), ver: d.version }); d.close(); }; }; });
    const st = await get('focusboard_idb_v1', 'kv', 'state'), comp = await get('focusboard_idb_v1', 'kv', ['compound', 2]);
    const img = await get('minest-visual-assets', 'img', 'p1');
    const all = await new Promise((ok) => { const r = indexedDB.open('custom-db'); r.onsuccess = () => { const q = r.result.transaction('log').objectStore('log').getAll(); q.onsuccess = () => ok(q.result); }; });
    const bytes = img.v && img.v.blob ? Array.from(new Uint8Array(await img.v.blob.arrayBuffer())) : null;
    return {
      ls: { token: localStorage.getItem('minest_ai_token'), boards: localStorage.getItem('boards'), shared: localStorage.getItem('shared'), v1Leftover: localStorage.getItem('focusboard_boards_v7_2'), knowledge: localStorage.getItem('minest.knowledge.v1') },
      state: { version: st.ver, date: st.v.when instanceof Date && st.v.when.getTime(), map: st.v.m instanceof Map && st.v.m.get('a'), set: st.v.s instanceof Set && st.v.s.size, nested: JSON.stringify(st.v.nested) },
      compoundKey: comp.v,
      image: { idx: img.idx, isBlob: img.v.blob instanceof Blob, type: img.v.blob.type, bytes, f32: img.v.f32 instanceof Float32Array && Array.from(img.v.f32) },
      autoIncrement: JSON.stringify(all), marker: !!JSON.parse(localStorage.getItem('minest.migrated.v2')).items,
    };
  });
  expect('lands on the page, query kept', new URL(n.url()).pathname + new URL(n.url()).search, '/philosophers-island/index.html?from=app');
  expect('done once, no failure', [done, failed], [1, null]);
  expect('localStorage moved, v1 leftovers cleared', check.ls, { token: 'tok', boards: '{"n":3}', shared: 'from-file', v1Leftover: null, knowledge: null });
  expect('IndexedDB types', check.state, { version: 3, date: 1700000000000, map: 1, set: 2, nested: '{"arr":[1,"x",null]}' });
  expect('compound key', check.compoundKey, 'plain');
  expect('Blob, index, typed array', check.image, { idx: ['by-kind'], isBlob: true, type: 'image/png', bytes: [1, 2, 3, 250], f32: [1.5, -2] });
  expect('auto-increment store', check.autoIncrement, '[{"t":1},{"t":2}]');
  expect('marker v2', check.marker, true);
  await b.close();
}

async function scenario(name, siteJSON, origin, preMarked) {
  const b = await global.chromium.launch(); const ctx = await b.newContext(); let done = 0, failed = null;
  const page = (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>page</title>' });
  await ctx.route('https://minest-app.vercel.app/**', page);   // the way back when the move fails
  await ctx.route(origin + '/**', (r) => {
    const u = new URL(r.request().url());
    if (u.pathname === '/__offline/migrate.html') return r.fulfill({ status: 200, contentType: 'text/html', body: MIGRATE });
    if (u.pathname === '/__offline/export-site.json') return r.fulfill({ status: 200, contentType: 'text/plain', body: siteJSON });
    if (u.pathname.startsWith('/__offline/export-')) return r.fulfill({ status: 404, body: '' });
    if (u.pathname === '/__offline/done') { done++; return r.fulfill({ status: 200, body: 'ok' }); }
    if (u.pathname === '/__offline/failed') { failed = u.searchParams.get('reason'); return r.fulfill({ status: 200, body: 'ok' }); }
    return page(r);
  });
  const p = await ctx.newPage();
  if (preMarked) { await p.goto(origin + '/x'); await p.evaluate(() => localStorage.setItem('minest.migrated.v2', '{}')); }
  await p.goto(origin + '/__offline/migrate.html?next=' + encodeURIComponent('rv-world/index.html'));
  await p.waitForTimeout(2500);
  const u = new URL(p.url());
  const res = { at: u.origin === origin ? 'app' : u.origin === 'https://minest-app.vercel.app' ? 'https' : u.origin, path: u.pathname, done, failed: failed && failed.split(':')[0] };
  await b.close();
  return res;
}

function rewrite() {
  const re = /https:\/\/minest-app\.vercel\.app(?=\/(?!api\/)|["'`])/g;   // MinestSchemeHandler.vercel
  const t = (s) => s.replace(re, 'minest://app');
  expect('rewrite: assets', t('src="https://minest-app.vercel.app/public/a.webp"'), 'src="minest://app/public/a.webp"');
  expect('rewrite: api stays', t("fetch('https://minest-app.vercel.app/api/minest/ai-chat')"), "fetch('https://minest-app.vercel.app/api/minest/ai-chat')");
  expect('rewrite: bare origin', t("'https://minest-app.vercel.app' + '/x'"), "'minest://app' + '/x'");
  expect('rewrite: look-alike host', t('https://minest-app.vercel.app.evil.com/x'), 'https://minest-app.vercel.app.evil.com/x');
}

function buildRewrite() {
  // the perl line of ios/Minest/copy_offline_core.sh, run on a sample
  const sh = fs.readFileSync(path.join(__dirname, '../../ios/Minest/copy_offline_core.sh'), 'utf8');
  const m = sh.match(/perl -pi -e '([^']+)'/); if (!m) { failures++; return console.log('FAIL no perl line in copy_offline_core.sh'); }
  const os = require('os'), cp = require('child_process'), f = path.join(os.tmpdir(), 'mn-rw-' + process.pid + '.html');
  const t = (s) => { fs.writeFileSync(f, s); cp.execFileSync('perl', ['-pi', '-e', m[1], f]); const o = fs.readFileSync(f, 'utf8'); fs.unlinkSync(f); return o; };
  expect('build: a file', t('<img src="https://minest-app.vercel.app/public/anchor-charts/a.webp">'), '<img src="minest://app/public/anchor-charts/a.webp">');
  expect('build: a folder prefix', t("var SITE = 'https://minest-app.vercel.app/';"), "var SITE = 'minest://app/';");
  expect('build: a page with a query', t("u='https://minest-app.vercel.app/type3d/index.html?x=1'"), "u='minest://app/type3d/index.html?x=1'");
  expect('build: api stays', t("'https://minest-app.vercel.app/api/minest/ai-chat'"), "'https://minest-app.vercel.app/api/minest/ai-chat'");
  expect('build: share links stay', t("'https://minest-app.vercel.app/iphone' 'https://minest-app.vercel.app/web?from=app'"), "'https://minest-app.vercel.app/iphone' 'https://minest-app.vercel.app/web?from=app'");
  expect('build: twice is the same', t(t("'https://minest-app.vercel.app/a.js'")), "'minest://app/a.js'");
}

(async () => {
  const { chromium } = require('playwright');   // CHROME=<path> uses a Chromium already on the machine
  global.chromium = { launch: (o) => chromium.launch(Object.assign(process.env.CHROME ? { executablePath: process.env.CHROME } : {}, o)) };
  await roundTrip();
  const good = JSON.stringify({ ls: { minest_ai_token: 't', a: '1' }, idb: [], skipped: [] });
  const P = '/rv-world/index.html';
  expect('exit: normal', await scenario('normal', good, 'https://new.test'), { at: 'app', path: P, done: 1, failed: null });
  expect('exit: already migrated', await scenario('already', good, 'https://new2.test', true), { at: 'app', path: P, done: 1, failed: null });
  expect('exit: nothing on the site yet (fine)', await scenario('empty', JSON.stringify({ ls: {}, idb: [] }), 'https://new3.test'), { at: 'app', path: P, done: 1, failed: null });
  expect('exit: export error → https', await scenario('error', JSON.stringify({ error: 'timeout' }), 'https://new4.test'), { at: 'https', path: P, done: 0, failed: 'site export' });
  expect('exit: not secure → https', await scenario('insecure', good, 'http://insecure.test'), { at: 'https', path: P, done: 0, failed: 'minest' });
  rewrite();
  buildRewrite();
  console.log(failures ? failures + ' FAILED' : 'all passed');
  process.exit(failures ? 1 : 0);
})();
