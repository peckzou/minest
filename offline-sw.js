/* Minest offline · the web (Phase 5, 2026-11-29, DOCS/offline-v1.md).
   Registered ONLY when someone turns offline on in the web app's My World › Settings › 离线内容
   (tools/offline/offline-ui.js) — nobody else gets it. Same rules as the iOS app's minest://app handler:
   · same-site GET only; api/, Firebase's /__/…, this file and byte-range requests (audio / video) go to the network
     untouched
   · pages, scripts, styles, json: the network first (updates keep coming), the kept copy when it fails
   · everything else (pictures, models, wasm…): the kept copy first, else the network — and kept
   · /__offline/status · /__offline/clear?pack=… · /__offline/disable answer the 离线内容 sheet, as the app does
   Keys ignore the query string (?v=… cache-busters), as the offline manifest does.
   Emergency stop for everyone: replace this file with one whose install and activate unregister it and delete
   CACHE — the browser fetches this file again on every visit (no-cache, vercel.json). */
'use strict';
const CACHE = 'minest-offline-v1';
const TEXT = /\.(?:html?|m?js|css|json)$/i;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

function key(url) { return url.origin + url.pathname; }
function bypass(req, url) {
  return req.method !== 'GET' || url.origin !== self.location.origin || req.headers.has('range') ||
    url.pathname.startsWith('/api/') || url.pathname.startsWith('/__/') || url.pathname === '/offline-sw.js';
}

async function keep(url, res) {
  if (res && res.ok && res.status === 200 && (res.type === 'basic' || res.type === 'default')) {
    try { const c = await caches.open(CACHE); await c.put(key(url), res.clone()); } catch (e) {}
  }
  return res;
}
async function kept(url) { const c = await caches.open(CACHE); return c.match(key(url)); }
function gone() { return new Response('offline: not downloaded', { status: 504, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }); }

async function networkFirst(req, url) {
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 10000);
    const res = await fetch(req, { signal: ctl.signal });
    clearTimeout(t);
    return keep(url, res);
  } catch (e) {
    return (await kept(url)) || gone();
  }
}
async function cacheFirst(req, url) {
  const hit = await kept(url);
  if (hit) return hit;
  try { return keep(url, await fetch(req)); } catch (e) { return gone(); }
}

async function manifest() {
  const url = new URL('/offline-manifest.json', self.location.origin);
  const res = (await kept(url)) || (await fetch(url).then((r) => keep(url, r)).catch(() => null));
  return res && res.ok ? res.clone().json() : null;
}
function json(o) { return new Response(JSON.stringify(o), { headers: { 'Content-Type': 'application/json' } }); }

async function special(url) {
  const c = await caches.open(CACHE);
  if (url.pathname === '/__offline/status') {
    const stored = {}; let total = 0;
    for (const req of await c.keys()) {
      const res = await c.match(req), path = new URL(req.url).pathname.slice(1);
      let n = Number(res.headers.get('content-length'));
      if (!n) { try { n = (await res.clone().blob()).size; } catch (e) { n = 0; } }
      stored[decodeURIComponent(path)] = n; total += n;
    }
    return json({ online: self.navigator.onLine !== false, storeBytes: total, stored, bundled: [], web: true });
  }
  if (url.pathname === '/__offline/clear') {
    const pack = url.searchParams.get('pack') || '';
    let removed = 0;
    if (pack === 'all') { const ks = await c.keys(); for (const k of ks) { await c.delete(k); removed++; } }
    else {
      const m = await manifest(), files = (m && m.packs[pack] && m.packs[pack].files) || [];
      for (const [p] of files) if (await c.delete(self.location.origin + '/' + p)) removed++;
    }
    return json({ removed });
  }
  if (url.pathname === '/__offline/disable') {   // 关闭离线: the downloads go, and this worker with them
    await caches.delete(CACHE);
    await self.registration.unregister();
    return json({ disabled: true });
  }
  return new Response('', { status: 404 });
}

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (url.origin === self.location.origin && url.pathname.startsWith('/__offline/')) return e.respondWith(special(url));
  if (bypass(req, url)) return;
  const text = req.mode === 'navigate' || TEXT.test(url.pathname) || url.pathname.endsWith('/') || !/\.[a-z0-9]+$/i.test(url.pathname);
  e.respondWith(text ? networkFirst(req, url) : cacheFirst(req, url));
});
