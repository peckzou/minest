/* Minest offline · 离线内容 and the network's absence, said plainly (2026-11-29, DOCS/offline-v1.md, Phases 3 and 4).
   In the app (the page on file://, its site files through minest://app — see ios/Minest/Minest/MinestOffline.swift):
   · My World › Settings gets a row "离线内容": a sheet with the packs of offline-manifest.json — the core one is in the
     app; the others download here. A download is just asking minest://app for each file: the app keeps whatever it
     serves from the network, so a file asked for once is there offline. Already-kept files are skipped, so a stopped
     download picks up where it was. Remove deletes a pack's downloads (never the app's own files).
   · going offline / coming back says so once; a call to the site's api/ (AI, sync, voice) that fails offline says
     "需要网络" instead of failing silently.
   On the web (Phase 5): the same sheet, but offline is OFF until the person turns it on there — that registers
   /offline-sw.js (the same rules, answering the same /__offline/… endpoints) and downloads the core pack, the page
   itself included. Nobody who has not turned it on gets a service worker or any of the notices.
   window.MinestOfflineUI = { open, close, status } */
(function () {
  'use strict';
  if (window.MinestOfflineUI) return;
  function forced() { try { return localStorage.getItem('minest.offline.ui.force') === '1'; } catch (e) { return false; } }
  // the app's page stays on file:// (its data could not move: localStorage over the 5 MB a new origin gets) and asks
  // minest://app for the site's files; pages the app opens on their own (worlds…) are on minest://app itself
  function nativeApp() { return location.protocol === 'file:' && !!(window.webkit && window.webkit.messageHandlers); }
  function inApp() { return location.protocol === 'minest:' || nativeApp() || forced(); }
  var APP = inApp(), WEB = !APP && /^https?:$/.test(location.protocol) && 'serviceWorker' in navigator;
  if (!APP && !WEB) return;
  /* the web: is offline turned on here — is /offline-sw.js running this page? */
  function webOn() { var c = WEB && navigator.serviceWorker.controller; return !!(c && /\/offline-sw\.js$/.test(c.scriptURL)); }
  function active() { return APP || webOn(); }
  var R = document.documentElement;
  var BASE = location.protocol === 'file:' ? 'minest://app' : '';
  function at(u) { return APP && u.charAt(0) === '/' ? BASE + u : u; }

  /* ---------- toast ---------- */
  var toastEl = null, toastT = 0;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'mn-off-toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg;
    toastEl.classList.remove('on'); void toastEl.offsetWidth; toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 2800);
  }

  /* ---------- the network ---------- */
  var online = navigator.onLine !== false;
  addEventListener('offline', function () { online = false; if (active()) toast('已离线 · 下载过和打开过的内容照常可用'); redraw(); });
  addEventListener('online', function () { online = true; if (active()) toast('已恢复网络'); redraw(); });
  // api/ calls (AI, sync, voice…) that fail with no network: say it, at most every 20s; the call still fails as before
  var lastNeed = 0, nativeFetch = window.fetch;
  if (nativeFetch) window.fetch = function (input) {
    var p = nativeFetch.apply(this, arguments);
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    if (/\/api\//.test(url)) p.catch(function () {
      if (active() && (!online || navigator.onLine === false) && Date.now() - lastNeed > 20000) { lastNeed = Date.now(); toast('这个功能需要网络 · 联网后再试'); }
    });
    return p;
  };

  /* ---------- manifest and status ---------- */
  var M = null, ST = null, el = null, job = null;
  function get(u) { u = at(u); return fetch(u, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }); }
  function load() {
    if (WEB && !webOn()) {   // offline not turned on in this browser: the packs from the site, nothing kept
      return get('/offline-manifest.json').then(function (m) { M = m; ST = { online: navigator.onLine !== false, storeBytes: 0, stored: {}, bundled: [], web: true }; });
    }
    return Promise.all([get('/offline-manifest.json'), get('/__offline/status')]).then(function (a) { M = a[0]; ST = a[1]; if (ST && typeof ST.online === 'boolean') online = ST.online && navigator.onLine !== false;
      // a download the app is still running (the sheet was closed, the page reloaded): follow it again
      if (APP && !job) return get('/__offline/progress').then(function (d) { if (d && d.running) watch(d); }, function () {}); });
  }
  /* the web's core pack also needs the page itself (the app carries its own) */
  function filesOf(name) {
    var f = M.packs[name].files;
    if (WEB && name === 'core') f = f.concat([['', 0], [location.pathname.replace(/^\//, '') || 'iphone.html', 0]]);
    return f;
  }
  function turnOn() {
    if (!WEB || webOn()) return;
    var b = el && el.querySelector('[data-oon]'); if (b) { b.disabled = true; b.textContent = '正在开启…'; }
    navigator.serviceWorker.register('/offline-sw.js', { scope: '/' }).then(function () { return navigator.serviceWorker.ready; }).then(function () {
      if (webOn()) return;
      return new Promise(function (ok) { navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true }); setTimeout(ok, 6000); });
    }).then(function () {
      if (!webOn()) throw new Error('not controlling');
      return load();
    }).then(function () { redraw(); toast('离线已开启 · 正在下载核心内容'); download('core'); }, function () { redraw(); toast('这个浏览器暂时开不了离线'); });
  }
  function turnOff() {
    get('/__offline/disable').catch(function () {}).then(function () {
      return navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.filter(function (r) { return r.active && /\/offline-sw\.js$/.test(r.active.scriptURL); }).map(function (r) { return r.unregister(); })); }).catch(function () {});
    }).then(function () { toast('离线已关闭 · 下载的内容已删除'); setTimeout(function () { location.reload(); }, 900); });
  }
  function have(name) {
    var p = M && M.packs[name], n = 0, b = 0; if (!p) return { n: 0, b: 0, all: 0, bytes: 0 };
    var bund = {}; (ST.bundled || []).forEach(function (x) { bund[x] = 1; });
    var files = filesOf(name);
    files.forEach(function (f) { if (bund[f[0]] || (ST.stored && ST.stored[f[0]] !== undefined)) { n++; b += f[1]; } });
    return { n: n, b: b, all: files.length, bytes: p.bytes };
  }
  function mb(b) { return b >= 1e9 ? (b / 1e9).toFixed(1) + ' GB' : b >= 1e6 ? Math.round(b / 1e6) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB'; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z"/><path d="M12 10v6M9.5 13.5 12 16l2.5-2.5"/></svg>';

  /* ---------- the sheet ---------- */
  function line(name) {
    var p = M.packs[name], h = have(name), core = name === 'core' && APP;   // on the web the core pack downloads too
    var pct = h.bytes ? Math.round(h.b / h.bytes * 100) : 100, mine = job && job.pack === name;
    var sub = core ? (h.n === h.all ? '已在 App 里 · ' + mb(p.bytes) : '在 App 里 · ' + mb(p.bytes) + '（' + h.n + '/' + h.all + '）')
      : mine ? '正在下载 ' + mb(job.b) + ' / ' + mb(job.total) + (job.failed ? ' · ' + job.failed + ' 个没拿到' : '')
      : h.n === h.all ? '已下载 · ' + mb(p.bytes) : h.n ? '已下载 ' + mb(h.b) + ' / ' + mb(p.bytes) : mb(p.bytes);
    var act = core ? '' : mine ? '<button type="button" data-ostop="' + name + '">停止</button>'
      : '<button type="button" class="on" data-oget="' + name + '"' + (online ? '' : ' disabled') + '>' + (h.n === h.all ? '更新' : h.n ? '继续' : '下载') + '</button>' +
        (h.n ? '<button type="button" data-odel="' + name + '">删除</button>' : '');
    var w = mine ? (job.total ? Math.round(job.b / job.total * 100) : 0) : pct;
    return '<div class="mn-set-line mn-off-pack" data-pack="' + name + '"><div><b>' + esc(p.title) + '</b><small>' + esc(sub) + '</small>' +
      '<i class="mn-off-bar" aria-hidden="true"><i style="width:' + w + '%"></i></i></div>' + (act ? '<div class="mn-set-seg">' + act + '</div>' : '') + '</div>';
  }
  function draw() {
    if (!el) return;
    var body;
    if (!M) body = '<div class="mn-set-card"><div class="mn-set-line"><div><b>正在读取…</b></div></div></div>';
    else {
      var names = ['core'].concat(Object.keys(M.packs).filter(function (n) { return n !== 'core'; }));
      var left = names.reduce(function (s, n) { var h = have(n); return s + (n === 'core' && APP ? 0 : h.bytes - h.b); }, 0);
      if (WEB && !webOn()) {
        body = '<div class="mn-set-card"><div class="mn-set-line col"><div><b>在这个浏览器里离线使用 Minest</b>' +
          '<small>开启后先下载核心内容（' + mb(M.packs.core.bytes) + '），之后打开过的内容也会存在这个浏览器里，断网也能用。随时可以关闭，下载的内容会一起删除。</small></div>' +
          '<div class="mn-set-seg"><button type="button" class="on" data-oon' + (online ? '' : ' disabled') + '>开启离线</button></div></div></div>' +
          '<div class="mn-set-h">可以下载的内容包</div><div class="mn-set-card">' + names.map(function (n) { var p = M.packs[n]; return '<div class="mn-set-line"><div><b>' + esc(n === 'core' ? '核心内容' : p.title) + '</b><small>' + mb(p.bytes) + '</small></div></div>'; }).join('') + '</div>';
        el.innerHTML = '<div class="mn-nw-page"><div class="mn-nw-head"><button type="button" class="mn-nw-b" data-oback aria-label="Back">‹</button><h2>离线内容</h2>' +
          '<button type="button" class="mn-nw-b" data-ox aria-label="Close">×</button></div><div class="mn-nw-body">' + body + '</div></div>';
        return;
      }
      body = '<div class="mn-off-net ' + (online ? 'on' : 'off') + '"><i></i>' + (online ? '在线 · 打开过的内容已自动存在这' + (APP ? '台设备' : '个浏览器') + '上' : '离线 · 下载过和打开过的内容照常可用') + '</div>' +
        '<div class="mn-set-h">内容包</div><div class="mn-set-card">' + names.map(line).join('') + '</div>' +
        '<div class="mn-set-card"><div class="mn-set-line"><div><b>全部下载</b><small>' + (left ? '还差 ' + mb(left) + ' · 建议连接 Wi-Fi' : '都已下载') + '</small></div>' +
          '<div class="mn-set-seg"><button type="button" class="on" data-oall' + (online && left && !job ? '' : ' disabled') + '>下载全部</button></div></div>' +
        '<div class="mn-set-line"><div><b>已下载占用</b><small>' + (ST.storeBytes ? mb(ST.storeBytes) : '还没有下载内容') + (APP ? '（App 自带的核心内容不算在内）' : '') + '</small></div>' +
          '<div class="mn-set-seg"><button type="button" data-oclear' + (ST.storeBytes && !job ? '' : ' disabled') + '>全部删除</button></div></div>' +
        (WEB ? '<div class="mn-set-line"><div><b>关闭离线</b><small>删除下载的内容，这个浏览器回到只用网络</small></div><div class="mn-set-seg"><button type="button" data-ooff' + (job ? ' disabled' : '') + '>关闭</button></div></div>' : '') + '</div>' +
        '<div class="mn-set-h">需要网络的功能</div><div class="mn-set-card"><div class="mn-set-line col"><div><b>AI、云同步、语音、外部图片和链接</b>' +
          '<small>断网时会提示“需要网络”，恢复网络后照常使用。你在这台设备上做的改动先保存在这里。</small></div></div></div>';
    }
    el.innerHTML = '<div class="mn-nw-page"><div class="mn-nw-head"><button type="button" class="mn-nw-b" data-oback aria-label="Back">‹</button><h2>离线内容</h2>' +
      '<button type="button" class="mn-nw-b" data-ox aria-label="Close">×</button></div><div class="mn-nw-body">' + body + '</div></div>';
  }
  var drawQ = 0;
  function redraw() { if (!el || drawQ) return; drawQ = requestAnimationFrame(function () { drawQ = 0; draw(); }); }
  /* while downloading only the running pack's line changes (no full redraw under the finger) */
  function tick() {
    if (!el || !job) return;
    var row = el.querySelector('[data-pack="' + job.pack + '"]'); if (!row) return;
    var small = row.querySelector('small'), bar = row.querySelector('.mn-off-bar > i');
    if (small) small.textContent = '正在下载 ' + mb(job.b) + ' / ' + mb(job.total) + (job.failed ? ' · ' + job.failed + ' 个没拿到' : '');
    if (bar) bar.style.width = (job.total ? Math.round(job.b / job.total * 100) : 0) + '%';
  }

  /* in the app the app downloads (MinestOfflineDownloader: to disk, retried, on when this sheet closes); the page only
     follows /__offline/progress — it used to fetch every file itself and stalled on the Duo (2026-11-30) */
  var follow = 0;
  function native(names) {
    if (job) return;
    job = { native: true, pack: names[0], total: 0, b: 0, failed: 0, stop: false };
    redraw();
    get('/__offline/download?packs=' + encodeURIComponent(names.join(','))).then(watch, function () { job = null; redraw(); toast('暂时下载不了 · 稍后再试'); });
  }
  function watch(d) {
    clearTimeout(follow);
    if (!d || !d.running) {
      if (job && job.native) { job = null; var L = d && d.last || {}; load().then(redraw, redraw);
        if (L.stopped) toast('已停止 · 下次从这里继续');
        else if (L.offline) toast('网络断了 · 联网后点“继续”');
        else if (L.pack && M && M.packs[L.pack]) toast(L.failed ? M.packs[L.pack].title + ' 已下载，' + L.failed + ' 个文件没拿到（点“继续”再试）' : M.packs[L.pack].title + ' 已可离线使用'); }
      return;
    }
    var was = job && job.pack;
    job = { native: true, pack: d.pack, total: d.total, b: d.done, failed: d.failed, stop: false };
    if (was !== d.pack) { load().then(redraw, redraw); } else tick();
    follow = setTimeout(function () { get('/__offline/progress').then(watch, function () { follow = setTimeout(function () { watch(d); }, 1500); }); }, 700);
  }
  function download(name, then) {
    if (APP) return native([name]);
    if (job || !M || !M.packs[name]) return;
    var bund = {}; (ST.bundled || []).forEach(function (x) { bund[x] = 1; });
    var todo = filesOf(name).filter(function (f) { return !bund[f[0]] && !(ST.stored && ST.stored[f[0]] !== undefined); });
    if (!todo.length) { if (then) then(); return; }
    // this download's own record: requests still in flight after a stop write to it, not to the next one
    var j = job = { pack: name, total: todo.reduce(function (s, f) { return s + f[1]; }, 0), b: 0, failed: 0, stop: false };
    redraw();
    var i = 0, active = 0;
    function next() {
      if (j.ended) return;
      if (j.stop || !online) return active ? null : end();
      if (i >= todo.length) return active ? null : end();
      var f = todo[i++]; active++;
      fetch(at('/' + f[0].split('/').map(encodeURIComponent).join('/')), { cache: 'no-store' })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then(function () { j.b += f[1]; }, function () { j.failed++; })
        .then(function () { active--; tick(); next(); });
    }
    function end() {
      if (j.ended) return; j.ended = true;
      if (job === j) job = null;
      load().then(redraw, redraw);
      if (j.stop) toast('已停止 · 下次从这里继续');
      else if (!online) toast('网络断了 · 联网后点“继续”');
      else { var t = name === 'core' && WEB ? '核心内容' : M.packs[name].title; toast(j.failed ? t + ' 已下载，' + j.failed + ' 个文件没拿到（点“继续”再试）' : t + ' 已可离线使用'); }
      if (then && !j.stop && online) then();
    }
    for (var k = 0; k < 4; k++) next();
  }
  function downloadAll() {
    var names = Object.keys(M.packs).filter(function (n) { return n !== 'core' || WEB; });
    if (APP) return native(names);
    (function one(k) { if (k < names.length) download(names[k], function () { one(k + 1); }); })(0);
  }
  function remove(name) {
    get('/__offline/clear?pack=' + encodeURIComponent(name)).then(function () { return load(); }).then(function () { redraw(); toast(name === 'all' ? '已删除全部下载' : '已删除 ' + M.packs[name].title); }, redraw);
  }

  function onClick(e) {
    var b = e.target.closest && e.target.closest('button'); if (!b || !el || !el.contains(b)) return;
    if (b.hasAttribute('data-ox')) return close();
    if (b.hasAttribute('data-oback')) { close(); try { MinestSettings.open(); } catch (er) {} return; }
    if (b.hasAttribute('data-oget')) return download(b.getAttribute('data-oget'));
    if (b.hasAttribute('data-ostop')) { if (job && job.native) get('/__offline/stop').then(watch, function () {}); else if (job) { job.stop = true; } return; }
    if (b.hasAttribute('data-odel')) return remove(b.getAttribute('data-odel'));
    if (b.hasAttribute('data-oall')) return downloadAll();
    if (b.hasAttribute('data-oclear')) return remove('all');
    if (b.hasAttribute('data-oon')) return turnOn();
    if (b.hasAttribute('data-ooff')) return turnOff();
  }
  function open() {
    try { if (window.MinestSettings && MinestSettings.close) MinestSettings.close(); } catch (e) {}
    if (!el) {
      el = document.createElement('div'); el.className = 'mn-nw mn-set mn-off';
      el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '离线内容');
      el.addEventListener('click', onClick);
      document.body.appendChild(el);
    }
    draw();
    load().then(redraw, function () { if (el) el.querySelector('.mn-nw-body').innerHTML = '<div class="mn-set-card"><div class="mn-set-line"><div><b>暂时读不到内容清单</b><small>请稍后再试</small></div></div></div>'; });
  }
  function close() { if (el) { el.remove(); el = null; } }

  /* ---------- the row in My World › Settings ---------- */
  function rowSub() {
    if (WEB && !webOn()) return '在这个浏览器里断网也能用 · 未开启';
    if (!M || !ST) return '断网也能用 · 管理下载的内容包';
    var list = Object.keys(M.packs).filter(function (n) { return n !== 'core' || WEB; });
    var got = list.filter(function (n) { var h = have(n); return h.n === h.all; }).length;
    return '断网也能用 · 已下载 ' + got + ' / ' + list.length + ' 个内容包';
  }
  function addRow() {
    var body = document.querySelector('.mn-nw.mn-set:not(.mn-off) .mn-nw-body');
    if (!body || body.querySelector('[data-offline-row]')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'mn-set-row'; b.setAttribute('data-offline-row', '');
    b.innerHTML = '<i class="mn-ico mn-off-ico">' + ICON + '</i><div><b>离线内容</b><small>' + esc(rowSub()) + '</small></div><span class="cv">›</span>';
    b.addEventListener('click', function (e) { e.stopPropagation(); open(); });
    var after = body.querySelector('[data-svl]'), firstH = body.querySelectorAll('.mn-set-h')[1];
    if (after) after.insertAdjacentElement('afterend', b); else if (firstH) body.insertBefore(b, firstH); else body.appendChild(b);
  }
  var q = 0;
  new MutationObserver(function () { if (!q) q = requestAnimationFrame(function () { q = 0; addRow(); }); }).observe(document.body || R, { childList: true, subtree: true });
  if (active()) setTimeout(function () { load().catch(function () {}); }, 4000);   // the row's "已下载 n / m" once the page has settled

  window.MinestOfflineUI = { open: open, close: close, status: function () { return { manifest: M && M.version, status: ST, online: online, job: job && { pack: job.pack, b: job.b, total: job.total } }; } };
})();
