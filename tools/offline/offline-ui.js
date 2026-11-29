/* Minest offline · 离线内容 and the network's absence, said plainly (2026-11-29, DOCS/offline-v1.md, Phases 3 and 4).
   In the app (the page on minest://app, see ios/Minest/Minest/MinestOffline.swift):
   · My World › Settings gets a row "离线内容": a sheet with the packs of offline-manifest.json — the core one is in the
     app; the others download here. A download is just asking minest://app for each file: the app keeps whatever it
     serves from the network, so a file asked for once is there offline. Already-kept files are skipped, so a stopped
     download picks up where it was. Remove deletes a pack's downloads (never the app's own files).
   · going offline / coming back says so once; a call to the site's api/ (AI, sync, voice) that fails offline says
     "需要网络" instead of failing silently.
   window.MinestOfflineUI = { open, close, status } */
(function () {
  'use strict';
  if (window.MinestOfflineUI) return;
  function forced() { try { return localStorage.getItem('minest.offline.ui.force') === '1'; } catch (e) { return false; } }
  function inApp() { return location.protocol === 'minest:' || forced(); }
  if (!inApp()) return;
  var R = document.documentElement;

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
  addEventListener('offline', function () { online = false; toast('已离线 · 下载过和打开过的内容照常可用'); redraw(); });
  addEventListener('online', function () { online = true; toast('已恢复网络'); redraw(); });
  // api/ calls (AI, sync, voice…) that fail with no network: say it, at most every 20s; the call still fails as before
  var lastNeed = 0, nativeFetch = window.fetch;
  if (nativeFetch) window.fetch = function (input) {
    var p = nativeFetch.apply(this, arguments);
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    if (/\/api\//.test(url)) p.catch(function () {
      if ((!online || navigator.onLine === false) && Date.now() - lastNeed > 20000) { lastNeed = Date.now(); toast('这个功能需要网络 · 联网后再试'); }
    });
    return p;
  };

  /* ---------- manifest and status ---------- */
  var M = null, ST = null, el = null, job = null;
  function get(u) { return fetch(u, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }); }
  function load() {
    return Promise.all([get('/offline-manifest.json'), get('/__offline/status')]).then(function (a) { M = a[0]; ST = a[1]; if (ST && typeof ST.online === 'boolean') online = ST.online && navigator.onLine !== false; });
  }
  function have(name) {
    var p = M && M.packs[name], n = 0, b = 0; if (!p) return { n: 0, b: 0, all: 0, bytes: 0 };
    var bund = {}; (ST.bundled || []).forEach(function (x) { bund[x] = 1; });
    p.files.forEach(function (f) { if (bund[f[0]] || (ST.stored && ST.stored[f[0]] !== undefined)) { n++; b += f[1]; } });
    return { n: n, b: b, all: p.files.length, bytes: p.bytes };
  }
  function mb(b) { return b >= 1e9 ? (b / 1e9).toFixed(1) + ' GB' : b >= 1e6 ? Math.round(b / 1e6) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB'; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z"/><path d="M12 10v6M9.5 13.5 12 16l2.5-2.5"/></svg>';

  /* ---------- the sheet ---------- */
  function line(name) {
    var p = M.packs[name], h = have(name), core = name === 'core';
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
      var left = names.reduce(function (s, n) { var h = have(n); return s + (n === 'core' ? 0 : h.bytes - h.b); }, 0);
      body = '<div class="mn-off-net ' + (online ? 'on' : 'off') + '"><i></i>' + (online ? '在线 · 打开过的内容已自动存在这台设备上' : '离线 · 下载过和打开过的内容照常可用') + '</div>' +
        '<div class="mn-set-h">内容包</div><div class="mn-set-card">' + names.map(line).join('') + '</div>' +
        '<div class="mn-set-card"><div class="mn-set-line"><div><b>全部下载</b><small>' + (left ? '还差 ' + mb(left) + ' · 建议连接 Wi-Fi' : '都已下载') + '</small></div>' +
          '<div class="mn-set-seg"><button type="button" class="on" data-oall' + (online && left && !job ? '' : ' disabled') + '>下载全部</button></div></div>' +
        '<div class="mn-set-line"><div><b>已下载占用</b><small>' + (ST.storeBytes ? mb(ST.storeBytes) + '（App 自带的核心内容不算在内）' : '还没有下载内容（App 自带的核心内容不算在内）') + '</small></div>' +
          '<div class="mn-set-seg"><button type="button" data-oclear' + (ST.storeBytes && !job ? '' : ' disabled') + '>全部删除</button></div></div></div>' +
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

  function download(name, then) {
    if (job || !M || !M.packs[name]) return;
    var bund = {}; (ST.bundled || []).forEach(function (x) { bund[x] = 1; });
    var todo = M.packs[name].files.filter(function (f) { return !bund[f[0]] && !(ST.stored && ST.stored[f[0]] !== undefined); });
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
      fetch('/' + f[0].split('/').map(encodeURIComponent).join('/'), { cache: 'no-store' })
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
      else toast(j.failed ? M.packs[name].title + ' 已下载，' + j.failed + ' 个文件没拿到（点“继续”再试）' : M.packs[name].title + ' 已可离线使用');
      if (then && !j.stop && online) then();
    }
    for (var k = 0; k < 4; k++) next();
  }
  function downloadAll() {
    var names = Object.keys(M.packs).filter(function (n) { return n !== 'core'; });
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
    if (b.hasAttribute('data-ostop')) { if (job) { job.stop = true; } return; }
    if (b.hasAttribute('data-odel')) return remove(b.getAttribute('data-odel'));
    if (b.hasAttribute('data-oall')) return downloadAll();
    if (b.hasAttribute('data-oclear')) return remove('all');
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
    if (!M || !ST) return '断网也能用 · 管理下载的内容包';
    var got = Object.keys(M.packs).filter(function (n) { var h = have(n); return n !== 'core' && h.n === h.all; }).length;
    return '断网也能用 · 已下载 ' + got + ' / ' + (Object.keys(M.packs).length - 1) + ' 个内容包';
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
  setTimeout(function () { load().catch(function () {}); }, 4000);   // the row's "已下载 n / m" once the page has settled

  window.MinestOfflineUI = { open: open, close: close, status: function () { return { manifest: M && M.version, status: ST, online: online, job: job && { pack: job.pack, b: job.b, total: job.total } }; } };
})();
