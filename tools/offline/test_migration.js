#!/usr/bin/env node
/* Minest offline · the migration's JavaScript, run for real in Chromium (2026-11-29).
   The app moves its page from file:// to minest://app and carries the storage over (ios/Minest/Minest/MinestOffline.swift).
   The Swift side needs Xcode, but the two scripts that do the work — exportJS (read an old origin) and the migration page
   (merge and write into the new one) — are plain JavaScript: this pulls them out of the Swift file and runs them.

     NODE_PATH=$(npm root -g) node tools/offline/test_migration.js     # Playwright's Chromium

   1. data round trip: localStorage, IndexedDB with versions, indexes, out-of-line / compound / auto-increment keys, Date,
      Map, Set, Blob (type and bytes), Float32Array; two origins merged (the bundled page wins, the other value kept)
   2. the safety exits: already migrated, empty or failed export, not a secure context — nothing written, reason reported
   3. the Vercel → minest://app rewrite (the same pattern as MinestSchemeHandler.rewrite) */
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
  // ── the old main page's origin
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
  const fileJSON = await run(a);
  // ── the Vercel origin
  const s = await ctx.newPage(); await s.goto('https://site.test/');
  await s.evaluate(async () => { localStorage.setItem('pet', JSON.stringify({ lv: 7 })); localStorage.setItem('shared', 'from-site');
    const db = await new Promise((ok) => { const r = indexedDB.open('pet-db', 2); r.onupgradeneeded = () => r.result.createObjectStore('s', { keyPath: 'k' }); r.onsuccess = () => ok(r.result); });
    await new Promise((ok) => { const tx = db.transaction('s', 'readwrite'); tx.objectStore('s').put({ k: 1, hunger: 0.2 }); tx.oncomplete = ok; }); db.close(); });
  const siteJSON = await run(s);
  const fj = JSON.parse(fileJSON), sj = JSON.parse(siteJSON);
  console.log('export file:', Object.keys(fj.ls).length, 'keys,', fj.idb.map(d => d.name + '(' + d.stores.map(x => x.records.length).join('+') + ')').join(' '), '| secure', fj.secure, '| skipped', JSON.stringify(fj.skipped));
  console.log('export site:', Object.keys(sj.ls).length, 'keys,', sj.idb.map(d => d.name).join(' '));
  // ── the new origin, the handler played by routes
  let done = 0, failed = null;
  await ctx.route('https://new.test/**', (r) => {
    const u = new URL(r.request().url());
    if (u.pathname === '/__offline/migrate.html') return r.fulfill({ status: 200, contentType: 'text/html', body: MIGRATE });
    if (u.pathname === '/__offline/export-file.json') return r.fulfill({ status: 200, contentType: 'application/json', body: fileJSON });
    if (u.pathname === '/__offline/export-site.json') return r.fulfill({ status: 200, contentType: 'application/json', body: siteJSON });
    if (u.pathname === '/__offline/export-framed.json') return r.fulfill({ status: 200, contentType: 'application/json', body: '{"error":"offline"}' });
    if (u.pathname === '/__offline/done') { done++; return r.fulfill({ status: 200, body: 'ok' }); }
    if (u.pathname === '/__offline/failed') { failed = u.searchParams.get('reason'); return r.fulfill({ status: 200, body: 'ok' }); }
    return blank(r);
  });
  const n = await ctx.newPage();
  await n.goto('https://new.test/__offline/migrate.html?next=iphone18.0.html');
  await n.waitForURL('**/iphone18.0.html', { timeout: 15000 }).catch(() => {});
  console.log('landed on:', n.url(), '| done calls:', done, '| failed:', failed);
  const check = await n.evaluate(async () => {
    const get = (db, st, k) => new Promise((ok) => { const r = indexedDB.open(db); r.onsuccess = () => { const d = r.result; const q = d.transaction(st).objectStore(st).get(k); q.onsuccess = () => { ok({ v: q.result, idx: Array.from(d.transaction(st).objectStore(st).indexNames), ver: d.version }); d.close(); }; }; });
    const st = await get('focusboard_idb_v1', 'kv', 'state'), comp = await get('focusboard_idb_v1', 'kv', ['compound', 2]);
    const img = await get('minest-visual-assets', 'img', 'p1'), pet = await get('pet-db', 's', 1);
    const all = await new Promise((ok) => { const r = indexedDB.open('custom-db'); r.onsuccess = () => { const q = r.result.transaction('log').objectStore('log').getAll(); q.onsuccess = () => ok(q.result); }; });
    const bytes = img.v && img.v.blob ? Array.from(new Uint8Array(await img.v.blob.arrayBuffer())) : null;
    return {
      ls: { token: localStorage.getItem('minest_ai_token'), boards: localStorage.getItem('boards'), shared: localStorage.getItem('shared'), sharedBackup: localStorage.getItem('minest.migrated.site:shared'), pet: localStorage.getItem('pet') },
      state: { version: st.ver, date: st.v.when instanceof Date && st.v.when.getTime(), map: st.v.m instanceof Map && st.v.m.get('a'), set: st.v.s instanceof Set && st.v.s.size, nested: JSON.stringify(st.v.nested) },
      compoundKey: comp.v,
      image: { idx: img.idx, isBlob: img.v.blob instanceof Blob, type: img.v.blob.type, bytes, f32: img.v.f32 instanceof Float32Array && Array.from(img.v.f32) },
      autoIncrement: JSON.stringify(all), pet: pet.v, marker: JSON.parse(localStorage.getItem('minest.migrated.v1')).items,
    };
  });
  expect('lands on the page', new URL(n.url()).pathname, '/iphone18.0.html');
  expect('done once, no failure', [done, failed], [1, null]);
  expect('localStorage merged', check.ls, { token: 'tok', boards: '{"n":3}', shared: 'from-file', sharedBackup: 'from-site', pet: '{"lv":7}' });
  expect('IndexedDB types', check.state, { version: 3, date: 1700000000000, map: 1, set: 2, nested: '{"arr":[1,"x",null]}' });
  expect('compound key', check.compoundKey, 'plain');
  expect('Blob, index, typed array', check.image, { idx: ['by-kind'], isBlob: true, type: 'image/png', bytes: [1, 2, 3, 250], f32: [1.5, -2] });
  expect('auto-increment store', check.autoIncrement, '[{"t":1},{"t":2}]');
  expect('the other origin\'s database', check.pet, { k: 1, hunger: 0.2 });
  await b.close();
}

async function scenario(name, fileJSON, origin, preMarked) {
  const b = await global.chromium.launch(); const ctx = await b.newContext(); let done = 0, failed = null;
  await ctx.route(origin + '/**', (r) => {
    const u = new URL(r.request().url());
    if (u.pathname === '/__offline/migrate.html') return r.fulfill({ status: 200, contentType: 'text/html', body: MIGRATE });
    if (u.pathname === '/__offline/export-file.json') return r.fulfill({ status: 200, contentType: 'application/json', body: fileJSON });
    if (u.pathname.startsWith('/__offline/export-')) return r.fulfill({ status: 200, contentType: 'application/json', body: '{"error":"offline"}' });
    if (u.pathname === '/__offline/done') { done++; return r.fulfill({ status: 200, body: 'ok' }); }
    if (u.pathname === '/__offline/failed') { failed = u.searchParams.get('reason'); return r.fulfill({ status: 200, body: 'ok' }); }
    return r.fulfill({ status: 200, contentType: 'text/html', body: '<title>page</title>' });
  });
  const p = await ctx.newPage();
  if (preMarked) { await p.goto(origin + '/x'); await p.evaluate(() => localStorage.setItem('minest.migrated.v1', '{}')); }
  await p.goto(origin + '/__offline/migrate.html?next=iphone18.0.html');
  await p.waitForTimeout(2500);
  const res = { url: new URL(p.url()).pathname, done, failed: failed && failed.split(':')[0], keys: await p.evaluate(() => localStorage.length) };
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

(async () => {
  const { chromium } = require('playwright'); global.chromium = chromium;
  await roundTrip();
  const good = JSON.stringify({ ls: { minest_ai_token: 't', a: '1' }, idb: [], skipped: [] });
  expect('exit: normal', await scenario('normal', good, 'https://new.test'), { url: '/iphone18.0.html', done: 1, failed: null, keys: 3 });
  expect('exit: already migrated', await scenario('already', good, 'https://new2.test', true), { url: '/iphone18.0.html', done: 1, failed: null, keys: 1 });
  expect('exit: empty export', await scenario('empty', JSON.stringify({ ls: {}, idb: [] }), 'https://new3.test'), { url: '/__offline/migrate.html', done: 0, failed: 'file', keys: 0 });
  expect('exit: export error', await scenario('error', JSON.stringify({ error: 'timeout' }), 'https://new4.test'), { url: '/__offline/migrate.html', done: 0, failed: 'file', keys: 0 });
  expect('exit: not secure', await scenario('insecure', good, 'http://insecure.test'), { url: '/__offline/migrate.html', done: 0, failed: 'minest', keys: 0 });
  rewrite();
  console.log(failures ? failures + ' FAILED' : 'all passed');
  process.exit(failures ? 1 : 0);
})();
