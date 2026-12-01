/* Minest Living Knowledge · M1 — the page (living-knowledge/index.html).
   Pages, decisions, sources, conflicts and permissions over MinestLKStore; Markdown export.
   Signed in (Minest's own Google sign-in: the same Firebase project, kept by the browser per site, so signing in on
   Minest's own page is enough), everything is kept in this account's own documents (users/<uid>/lk_*) and on this device;
   signed out, on this device only ('guest'), and it can be brought into the account later. No AI in M1. */
(function () {
  'use strict';
  var M = window.MinestLKModel, S = window.MinestLKStore, IM = window.MinestLKImport;
  var BOARDS_KEY = 'focusboard_boards_v7_2';   // where Minest keeps the boards on this device (read only here)
  var FB_CFG = { apiKey: 'AIzaSyBH-SonlmNnTLRYUtvnZ9EEiFQSflo1cX8', authDomain: 'minest-33761.firebaseapp.com', projectId: 'minest-33761', storageBucket: 'minest-33761.firebasestorage.app' };
  var FB_SDK = ['app', 'auth', 'firestore'].map(function (n) { return 'https://www.gstatic.com/firebasejs/10.8.0/firebase-' + n + '-compat.js'; });
  var LAST_UID = 'minest.lk.lastUid', TAB_KEY = 'minest.lk.tab';
  var TYPE_NAMES = { concept: '概念', person: '人物', event: '事件', project: '项目', topic: '主题', howto: '方法', note: '笔记' };
  var STATE_NAMES = { Proposed: '提议中', Confirmed: '已确认', Superseded: '已被取代', Rejected: '已否决', Disputed: '有争议' };
  var MODULE_NAMES = { 'living-knowledge': '个人知识库本身', journal: 'Journal 日记', study: 'Study 学习', myworld: 'My World', routine: 'Routine 日程', agents: 'AI Agents', decisions: '设计 / 决策记录' };

  var $ = function (id) { return document.getElementById(id); };
  var main = $('lk-main');
  var store = null, ns = null, cloudOn = false, user = null, fb = null, fbDb = null, unsubStore = null;
  var ui = { tab: 'today', sel: { pages: null, decisions: null, sources: null, insights: null }, edit: false, draft: null, dirty: false, q: '', hist: null, showRev: null, cmp: null, imp: null, ingest: null, run: null, choice: {}, qa: null, qaHist: [], composing: null, link: null, ins: null, insBusy: null };
  // inside Minest's Knowledge page: ?embed=1 (no title link back), ?theme=light|dark (follows Knowledge's appearance)
  var EMBED = /[?&]embed=1\b/.test(location.search);
  if (EMBED) document.documentElement.classList.add('lk-embed');
  (function () { var t = (/[?&]theme=(light|dark)\b/.exec(location.search) || [])[1]; if (t) document.documentElement.setAttribute('data-theme', t); })();
  // always opens on 总览 (the five cards); TAB_KEY only remembers the last tab for later use
  // …unless the app's Knowledge page asks for another one (?tab=)
  (function () { var t = (/[?&]tab=([a-z]+)\b/.exec(location.search) || [])[1]; if (t && document.querySelector('.lk-tabs [data-tab="' + t + '"]')) ui.tab = t; })();

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function when(t) { if (!t) return ''; var d = new Date(t); return d.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }) + ' ' + d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }); }
  var toastT = null;
  function toast(msg) { var el = $('lk-toast'); el.textContent = msg; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { el.hidden = true; }, 3800); }
  function lines(s) { return String(s || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
  function words(s) { return String(s || '').split(/[,，、]/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function by(prop) { return function (a, b) { return (b[prop] || 0) - (a[prop] || 0); }; }
  function guard() { return !ui.dirty || confirm('还有没保存的修改，放弃吗？'); }

  // ================================================================== Markdown (a small, safe subset)
  function inline(s, pages) {
    var codes = [];
    s = esc(s).replace(/`([^`]+)`/g, function (a, c) { codes.push(c); return '\u0000' + (codes.length - 1) + '\u0000'; });
    s = s.replace(/\[\[([^\[\]|\n]+?)(?:\|([^\[\]\n]+?))?\]\]/g, function (a, t, label) {
      var raw = t.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
      var id = /^pg_/.test(raw) ? raw : M.pageId(raw), has = !!pages[id];
      return '<a href="#" class="wl' + (has ? '' : ' missing') + '" data-act="wiki" data-id="' + esc(id) + '" data-title="' + esc(raw) + '"' + (has ? '' : ' title="还没有这一页，点一下新建"') + '>' + (label || t) + '</a>';
    });
    s = s.replace(/\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    return s.replace(/\u0000(\d+)\u0000/g, function (a, i) { return '<code>' + codes[+i] + '</code>'; });
  }
  function md(text, pages) {
    var out = [], ls = String(text || '').replace(/\r\n?/g, '\n').split('\n'), i = 0, para = [];
    function flush() { if (para.length) { out.push('<p>' + inline(para.join(' '), pages) + '</p>'); para = []; } }
    while (i < ls.length) {
      var l = ls[i], m;
      if (/^```/.test(l)) { flush(); var code = []; i++; while (i < ls.length && !/^```/.test(ls[i])) code.push(ls[i++]); i++; out.push('<pre><code>' + esc(code.join('\n')) + '</code></pre>'); continue; }
      if ((m = /^(#{1,6})\s+(.*)$/.exec(l))) { flush(); var n = Math.min(6, m[1].length + 1); out.push('<h' + n + '>' + inline(m[2], pages) + '</h' + n + '>'); i++; continue; }
      if (/^\s*([-*]|\d+\.)\s+/.test(l)) {
        flush(); var ordered = /^\s*\d+\./.test(l), items = [];
        while (i < ls.length && /^\s*([-*]|\d+\.)\s+/.test(ls[i])) items.push('<li>' + inline(ls[i++].replace(/^\s*([-*]|\d+\.)\s+/, ''), pages) + '</li>');
        out.push((ordered ? '<ol>' : '<ul>') + items.join('') + (ordered ? '</ol>' : '</ul>')); continue;
      }
      if (/^>\s?/.test(l)) { flush(); var q = []; while (i < ls.length && /^>\s?/.test(ls[i])) q.push(ls[i++].replace(/^>\s?/, '')); out.push('<blockquote>' + inline(q.join(' '), pages) + '</blockquote>'); continue; }
      if (!l.trim()) { flush(); i++; continue; }
      para.push(l); i++;
    }
    flush();
    return out.join('\n') || '<p class="lk-note">（这一页还是空的）</p>';
  }

  // ================================================================== store and account
  function openStore(name, cloud) {
    if (unsubStore) unsubStore();
    ns = name; cloudOn = !!cloud;
    store = S.createStore({ local: S.idbLocal('minest.lk.v1:' + name), cloud: cloud, userId: 'me' });
    unsubStore = store.onChange(function (what) { paintStatus(); sendGraph(); sendHolo(); postStats(); if (what && (what.pulled || what.conflict)) render(); });
    ui.sel = { pages: null, decisions: null, sources: null, insights: null }; ui.edit = false; ui.draft = null; ui.dirty = false; ui.hist = null; ui.ins = null;
    return store.ready().then(function () { render(); paintStatus(); postStats(); if (cloud) store.pull().then(function (n) { if (n) render(); }); });
  }
  function paintStatus() {
    var el = $('lk-status'), s = store ? store.status() : null, cls = '', txt;
    if (!s) txt = '打开中…';
    else if (ui.caseId) txt = '案例 · 只在这台设备上';
    else if (!cloudOn) { txt = ns === 'guest' ? '仅这台设备（未登录）' : '连接云端中 · 改动先存本机'; cls = 'warn'; }
    else if (s.conflicts) { txt = s.conflicts + ' 个冲突待处理'; cls = 'bad'; }
    else if (s.syncing) txt = '同步中…';
    else if (s.error) { txt = '离线 · ' + (s.pending ? s.pending + ' 条' : '改动') + '已存本机'; cls = 'warn'; }
    else if (s.pending) { txt = s.pending + ' 条待上传'; cls = 'warn'; }
    else { txt = '已同步' + (s.lastSync ? ' ' + when(s.lastSync).split(' ')[1] : ''); cls = 'ok'; }
    el.textContent = txt; el.className = 'lk-pill ' + cls; el.title = (s && s.error) || (user ? '账号：' + (user.email || user.uid) : '');
    var c = $('lk-ccount'); c.hidden = !(s && s.conflicts); c.textContent = s ? s.conflicts : '';
    $('lk-login').hidden = !!user || !fb;
    $('lk-sync').disabled = !cloudOn;
  }
  function loadScript(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.async = false; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  function startFirebase() {
    var ready = window.firebase && window.firebase.firestore ? Promise.resolve() : FB_SDK.reduce(function (p, s) { return p.then(function () { return loadScript(s); }); }, Promise.resolve());
    return ready.then(function () {
      fb = window.firebase; if (!fb.apps.length) fb.initializeApp(FB_CFG);
      var db = fb.firestore(); fbDb = db;
      // the same transport choice as Minest itself: WebKit may hold back Firestore's streamed replies
      if (!db.__lkTransport) {
        db.__lkTransport = true;
        var ua = navigator.userAgent || '';
        var webkit = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) || (/Safari/.test(ua) && !/Chrome|Chromium|Edg|Android/.test(ua));
        if (webkit) { try { db.settings({ experimentalForceLongPolling: true, experimentalAutoDetectLongPolling: false, useFetchStreams: false, merge: true }); } catch (e) {} }
      }
      fb.auth().onAuthStateChanged(function (u) {
        user = u || null;
        if (u) {
          lsSet(LAST_UID, u.uid);
          if (!ui.caseId && (ns !== u.uid || !cloudOn)) openStore(u.uid, S.firestoreCloud(db, u.uid)).then(offerGuest);
        } else {
          lsSet(LAST_UID, null);
          if (!ui.caseId && ns !== 'guest') openStore('guest', null);
        }
        paintStatus();
      });
    }).catch(function () { fb = null; paintStatus(); toast('连不上登录服务（离线？）· 现在的改动先存在这台设备上'); });
  }
  // in the Minest app this page has a web view of its own (MinestPageViewController); it answers two questions: sign in, the boards
  function nativePage() { try { return window.webkit.messageHandlers.minestPage || null; } catch (e) { return null; } }
  function signInNative(h) {
    return h.postMessage({ action: 'googleSignIn' }).then(function (c) {
      if (!c || c.cancelled) return;
      if (!c.idToken && !c.accessToken) throw new Error('没有收到登录凭证');
      return fb.auth().signInWithCredential(fb.auth.GoogleAuthProvider.credential(c.idToken || null, c.accessToken || null));
    }).catch(function (e) { toast('登录没有成功（' + ((e && (e.code || e.message)) || e || '未知') + '）'); });
  }
  function signIn() {
    if (!fb) return;
    var h = nativePage(); if (h) return signInNative(h);
    var pr = new fb.auth.GoogleAuthProvider(); pr.setCustomParameters({ prompt: 'select_account' });
    fb.auth().signInWithPopup(pr).catch(function (e) {
      toast('这里登录没有成功（' + ((e && e.code) || '未知') + '）。请先在 Minest 主页登录，再回到这一页。');
    });
  }
  // what was written here while signed out, brought into the account (never overwriting what the account has)
  function offerGuest() {
    if (!user || ui.caseId) return;
    var guest = S.createStore({ local: S.idbLocal('minest.lk.v1:guest'), cloud: null });
    Promise.all([guest.list('page'), guest.list('decision')]).then(function (r) {
      var items = r[0].map(function (d) { return ['page', d]; }).concat(r[1].map(function (d) { return ['decision', d]; }));
      var sig = items.map(function (x) { return x[1].id + '@' + x[1].rev; }).sort().join(',');
      var b = $('lk-banner');
      if (b.dataset.cap) return;                 // a capture from a conversation is being asked about: that comes first
      if (!items.length || lsGet('minest.lk.guestMerged.' + user.uid) === sig) { b.hidden = true; return; }
      b.innerHTML = '<p>未登录时在这台设备上写了 ' + items.length + ' 条内容。要并入当前账号吗？（账号里已有的同名内容不会被覆盖）</p>' +
        '<button type="button" class="lk-btn" data-act="guest-merge">并入账号</button><button type="button" class="lk-btn ghost" data-act="guest-later">以后再说</button>';
      b.hidden = false;
      b.onclick = function (e) {
        var a = e.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'guest-later') { b.hidden = true; return; }
        a.disabled = true;
        var added = 0, kept = 0;
        items.reduce(function (p, x) {
          return p.then(function () { return store.get(x[0], x[1].id); }).then(function (cur) {
            if (cur) { kept++; return; }
            return store.put(x[0], x[1], { baseRev: 0, reason: '从未登录时的本机内容并入' }).then(function (res) { if (res.ok) added++; });
          });
        }, Promise.resolve()).then(function () {
          lsSet('minest.lk.guestMerged.' + user.uid, sig); b.hidden = true; render();
          toast('已并入 ' + added + ' 条' + (kept ? '；' + kept + ' 条账号里已有，保持不变' : ''));
        });
      };
    });
  }

  // ================================================================== tabs
  function setTab(t) {
    if (t === ui.tab || !guard()) return;
    ui.fresh = true;                 // the page being opened may play its entrance once
    ui.tab = t; ui.edit = false; ui.draft = null; ui.dirty = false; ui.hist = null; ui.cmp = null; ui.q = ''; ui.imp = null;
    if (!(ui.ins && ui.ins.running)) ui.ins = null;
    lsSet(TAB_KEY, t);
    main.classList.remove('lk-enter'); void main.offsetWidth; main.classList.add('lk-enter');   // the new place rises in once; re-renders inside it do not
    document.querySelectorAll('.lk-tabs [data-tab]').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.tab === t)); });
    render();
  }
  function render() {
    if (!store) return;
    if (stage) { stage.destroy(); stage = null; }
    if (brain) { brain.destroy(); brain = null; }
    if (forge) { forge.destroy(); forge = null; }
    document.body.classList.toggle('lk-on-brain', ui.tab === 'brain' || ui.tab === 'forge');
    if (ui.tab !== 'today') ui.cap = null;
    document.body.classList.toggle('lk-on-home', false);
    paintLocal();
    document.body.classList.toggle('lk-no-ask', ui.tab === 'decisions' || ui.tab === 'review');
    document.querySelectorAll('.lk-tabs [data-tab]').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.tab === ui.tab)); });
    paintReviewCount(); paintChips();
    var askBtn = $('lk-ask-ai'); if (askBtn) askBtn.textContent = isLocal() ? '问知识库' : '问 AI';
    document.body.classList.toggle('lk-on-graph', ui.tab === 'graph');
    var f = { today: renderToday, brain: renderBrain, forge: renderForge, home: renderTools, graph: renderGraph, pages: renderPages, decisions: renderDecisions, sources: renderSources, insights: renderInsights, review: renderReview, conflicts: renderConflicts, perms: renderPerms }[ui.tab] || renderPages;
    return Promise.resolve(f()).then(function () {
      var t = main.querySelector('input.title[autofocus]');   // autofocus does not fire for HTML put in later
      if (t && document.activeElement !== t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); }
    });
  }
  function sideList(items, cur, placeholder, newLabel) {
    return '<aside class="lk-card lk-side"><div class="row"><input type="search" id="lk-q" placeholder="' + placeholder + '" value="' + esc(ui.q) + '" aria-label="搜索">' +
      (newLabel ? '<button type="button" class="lk-btn" data-act="new">' + newLabel + '</button>' : '') + '</div>' +
      '<ul class="lk-list" id="lk-list">' + (items.length ? items.map(function (x) {
        return '<li><button type="button" class="lk-item" data-act="open" data-id="' + esc(x.id) + '" aria-label="' + esc(x.title + '，' + x.sub) + '"' + (x.id === cur ? ' aria-current="true"' : '') + '><b>' + esc(x.title) + '</b><small>' + x.sub + '</small></button></li>';
      }).join('') : '<li class="lk-empty">' + (ui.q ? '没有找到' : '还没有内容') + '</li>') + '</ul></aside>';
  }
  function matches(q, parts) { if (!q) return true; q = q.toLowerCase(); return parts.some(function (p) { return String(p || '').toLowerCase().indexOf(q) >= 0; }); }
  /* Temporal Memory: the versions that were really saved, as a timeline. Each one says when, who, why and what changed
     since the one before; any two can be compared line by line; an old one can be written back as a new version. */
  var TM = window.MinestLKTime;
  var INS_NAMES = { Draft: '草稿 · 未审阅', Reviewed: '已审阅', Confirmed: '已确认', Rejected: '已否决' };
  var LINK_ST = { suggested: '待确认', confirmed: '已确认', rejected: '已否决' };
  function who(by) { by = String(by || ''); return /^user:/.test(by) ? '你' : by === 'agent:link' ? '关联查找' : by === 'agent:synth' ? '知识综合' : /^agent:/.test(by) ? '自动整理（' + by.slice(6) + '）' : by; }
  function stName(kind, s) { return (kind === 'decision' || kind === 'page' ? STATE_NAMES[s] : kind === 'insight' ? INS_NAMES[s] : LINK_ST[s]) || s || (kind === 'page' ? '未标状态' : '—'); }
  function diffLine(x) { return '<div class="' + (x.op === '+' ? 'add' : x.op === '-' ? 'del' : 'same') + '"><i>' + (x.op === '+' ? '+' : x.op === '-' ? '−' : '') + '</i><span>' + (esc(x.text) || '&nbsp;') + '</span></div>'; }
  function diffHtml(d) {
    var out = '', run = [];
    var flush = function () {
      if (run.length > 6) out += run.slice(0, 2).map(diffLine).join('') + '<div class="skip">… ' + (run.length - 4) + ' 行没有变化 …</div>' + run.slice(-2).map(diffLine).join('');
      else out += run.map(diffLine).join('');
      run = [];
    };
    d.forEach(function (x) { if (x.op === ' ') run.push(x); else { flush(); out += diffLine(x); } });
    flush();
    var c = TM.count(d);
    return '<div class="lk-diff" role="group" aria-label="版本对比"><p class="lk-note">' + (c.added || c.removed ? '<b class="add">+' + c.added + ' 行</b> <b class="del">−' + c.removed + ' 行</b>' : '两版内容相同') + '</p>' + out + '</div>';
  }
  function histHtml(kind, id, cur) {
    if (!ui.hist) return '<div class="lk-hist"><button type="button" class="lk-btn ghost" data-act="hist">时间轴 · 版本历史</button></div>';
    var tl = TM.timeline(kind, ui.hist), byRev = {};
    tl.forEach(function (v) { byRev[v.rev] = v; });
    var btn = function (act, rev, label) { return '<button type="button" class="lk-btn ghost" data-act="' + act + '" data-rev="' + rev + '">' + label + '</button>'; };
    return '<div class="lk-hist"><div class="lk-bar"><b>时间轴</b><span class="lk-note">' + tl.length + ' 版 · 都是当时保存下来的记录。恢复会把旧内容写成新的一版，历史不会被改写。</span><span class="sp"></span><button type="button" class="lk-btn ghost" data-act="hist-close">收起</button></div><ol class="lk-tl">' +
      tl.map(function (v) {
        var open = ui.showRev === v.rev, cmp = ui.cmp && ui.cmp.rev === v.rev ? ui.cmp.base : null, isCur = !!cur && v.rev === cur.rev;
        var named = function (c) { var m = /^被取代：(dc_.+)$/.exec(c); return m && dcache[m[1]] ? '被取代：' + dcache[m[1]].title : c; };
        var chips = v.changes.map(function (c) { return typeof c === 'string' ? '<span class="lk-badge">' + esc(named(c)) + '</span>' : '<span class="lk-badge st">' + esc(stName(kind, c.from)) + ' → ' + esc(stName(kind, c.to)) + '</span>'; }).join('') +
          (v.added || v.removed ? '<span class="lk-note">+' + v.added + ' −' + v.removed + ' 行</span>' : '');
        var body = '';
        if (open) body = '<pre>' + esc(TM.docText(kind, v.snapshot).join('\n')) + '</pre>';
        else if (cmp === 'prev' && byRev[v.prevRev]) body = diffHtml(TM.diffDocs(kind, byRev[v.prevRev].snapshot, v.snapshot));
        else if (cmp === 'cur' && cur) body = diffHtml(TM.diffDocs(kind, v.snapshot, cur));
        return '<li' + (isCur ? ' class="cur"' : '') + '><div class="lk-tl-h"><b>第 ' + v.rev + ' 版</b><span class="who">' + esc(when(v.at)) + ' · ' + esc(who(v.by)) + ' · ' + esc(v.reason) + (v.source ? ' · 来自 ' + esc(v.source) : '') + '</span>' + (isCur ? '<span class="lk-badge Confirmed">当前</span>' : '') + '</div>' +
          (chips ? '<div class="lk-tl-c">' + chips + '</div>' : '') +
          '<div class="lk-tl-a">' + btn('show-rev', v.rev, open ? '收起' : '查看') + (v.prevRev != null ? btn('cmp-prev', v.rev, cmp === 'prev' ? '收起对比' : '和上一版对比') : '') +
          (!isCur && cur ? btn('cmp-cur', v.rev, cmp === 'cur' ? '收起对比' : '和当前对比') + btn('restore', v.rev, '恢复这一版') : '') + '</div>' + body + '</li>';
      }).join('') + '</ol></div>';
  }

  // ---------------------------------------------------------------- 总览: five cards, in the look of the Toolkit's "Five cards"
  var IC = {
    pages: '<path d="M4 19.5V5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-1.5z"/><path d="M8 7h6M8 11h4"/>',
    sources: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    decisions: '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>',
    review: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/>',
    graph: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="8" r="2.5"/><circle cx="10" cy="18" r="2.5"/><path d="M8.2 7.1l7.4.6M7 8.3l2.2 7.4M16.6 10l-5 6.3"/>'
  };
  function svg(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  function five(i, o) {
    return '<button type="button" class="lk-five" style="--cc:' + o.cc + ';--i:' + i + '" data-act="go" data-to="' + o.to + '"><span class="lk-num">0' + (i + 1) + '</span>' +
      '<span class="lk-ic">' + svg(o.ic) + '</span><span class="lk-names"><b>' + o.name + '</b><em>' + o.en + '</em></span><span class="lk-line">' + o.line + '</span>' +
      '<span class="lk-pv">' + o.pv + '</span><span class="lk-open">' + (o.open || '打开') + ' →</span></button>';
  }
  function tags(list) { return list.length ? '<span class="lk-tags">' + list.slice(0, 4).map(function (t) { return '<i>' + esc(t) + '</i>'; }).join('') + '</span>' : ''; }
  /* 总览 is a picture now (lk-stage.js): the knowledge as dots and lines, with links, time and synthesis done on it.
     Above it, the cases (lk-cases.js): small libraries made up to show what the knowledge can do. A case is opened in a
     place of its own on this device ('case-<id>'), so nothing in it ever reaches the user's own knowledge or the cloud. */
  var ST = window.MinestLKStage, CS = window.MinestLKCases, stage = null, CASE_SEEN = 'minest.lk.caseSeen', CASE_GEN = 'minest.lk.caseGen.';
  var MINE_ART = '<svg viewBox="0 0 100 60" aria-hidden="true"><path d="M50 12 22 30v20h56V30z" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round"/><circle cx="50" cy="36" r="5" fill="var(--accent)"/></svg>';
  var DEMO_ART = '<svg viewBox="0 0 100 60" aria-hidden="true"><rect x="12" y="10" width="26" height="40" rx="4" fill="none" stroke="var(--mute)" stroke-width="2"/><path d="M18 20h14M18 28h14M18 36h9" stroke="var(--mute)" stroke-width="2" stroke-linecap="round"/><line x1="42" y1="30" x2="60" y2="18" class="d"/><line x1="42" y1="30" x2="62" y2="42" class="d"/><circle cx="66" cy="16" r="5" fill="var(--c1)"/><circle cx="68" cy="44" r="5" fill="var(--c2)"/><line x1="70" y1="20" x2="84" y2="30"/><circle cx="88" cy="32" r="4.5" fill="var(--c5)"/></svg>';
  function renderHome() {
    return Promise.all([store.list('page'), store.list('decision'), store.list('relation')]).then(function (r) {
      // the first time, with nothing written yet: a case is opened, so there is something to see and try
      if (!ui.caseId && CS && !r[0].length && !r[1].length && !lsGet(CASE_SEEN) && ui.tab !== 'today') return openCase('spatial-home');
      var cur = ui.caseId || '', waiting = KL ? KL.pendingCount(r[2]) : 0;
      var tile = function (id, art, title, line) {
        return '<button type="button" class="st-case" data-act="case" data-id="' + esc(id) + '" aria-pressed="' + (cur === id) + '">' + art + '<b>' + esc(title) + '</b><span>' + esc(line) + '</span></button>';
      };
      main.innerHTML = '<div class="st-cases" role="group" aria-label="看哪一个">' +
        tile('', MINE_ART, '我的知识库', cur ? '回到自己的知识' : r[0].length + r[1].length ? r[0].length + ' 页，' + r[1].length + ' 个决定' + (waiting ? '，' + waiting + ' 条待确认' : '') : '还是空的') +
        (CS ? CS.list.map(function (c) { return tile(c.id, ST.art(c.art), c.title, c.line); }).join('') : '') +
        (DEMO && L ? tile('declaration', DEMO_ART, '一份资料长成知识', '看《独立宣言》被整理的每一步') : '') + '</div>' +
        (cur ? '<p class="st-note"><span>这是一个案例：只放在这台设备上，不会进你的知识库。随便点，改坏了也没关系。</span><button type="button" class="lk-btn ghost" data-act="case-reset">重新开始</button></p>' : '') +
        '<div class="st" id="lk-stage"></div>';
      if (!ST) return;
      var c = cur && CS && CS.get(cur);
      stage = ST.create($('lk-stage'), stageHost(c));
      ui.caseFresh = false;
    });
  }
  /* 大脑: the wiki that keeps itself (lk-brain.js). It draws and asks; the three operations are done here, with the
     functions the other pages use: a source is imported and organised (lk-import.js, lk-agent.js), what has its words in
     the source is written at once when the user allowed it, links are looked for (lk-link.js) — and every operation
     leaves a line in the log of this device. */
  var LOOK_KEY = 'minest.lk.look';
  var FG = window.MinestLKForge, forge = null;
  function renderForge() {
    main.innerHTML = '<div id="lk-forge"></div>';
    if (!FG) return;
    forge = FG.create($('lk-forge'), {
      store: function () { return store; },
      toast: toast,
      initialProblem: ui.forgeProblem || ''
    });
    ui.forgeProblem = '';
  }
  function openForgeWith(prob) {
    if (!guard()) return;
    ui.forgeProblem = String(prob || '');
    setTab('forge');
  }
  (function () { var l = (/[?&]look=(paper|console)\b/.exec(location.search) || [])[1]; if (l) lsSet(LOOK_KEY, l); })();
  var BR = window.MinestLKBrain, brain = null, AUTO_KEY = 'minest.lk.auto.', LOG_KEY = 'minest.lk.log.';
  var SAMPLE_ZH = { title: '间隔复习为什么有用', text: '间隔复习为什么有用\n\n遗忘曲线是艾宾浩斯在 1885 年提出的。遗忘曲线说明，刚学完的内容在第一天里忘得最快，之后越忘越慢。\n\n间隔复习是隔一段时间再复习同一份内容的方法。间隔复习的依据就是遗忘曲线：在快要忘记的时候复习，记忆保持得最久。\n\n主动回忆是不看答案、先自己想出来的练习方式。主动回忆和间隔复习一起用，效果比反复重读好得多。反复重读只会让人觉得熟悉，并不能让人记住。' };
  // on unless the user turned it off: only what has its words in the source is written by itself; an inference always waits in 审核
  function autoOn() { return lsGet(AUTO_KEY + ns) !== '0'; }
  function brainLog(op, text) { var k = LOG_KEY + ns, a = []; try { a = JSON.parse(lsGet(k) || '[]'); } catch (e) {} a.push({ at: Date.now(), op: op, text: String(text).slice(0, 120) }); lsSet(k, JSON.stringify(a.slice(-80))); }
  function brainIngest(inputs, onStep) {
    var rep = { sources: 0, dup: 0, pages: 0, claims: 0, pending: 0, links: 0, wrote: false, failed: false, error: '' }, local = true, st = store;
    return st.permissions().then(function (perms) {
      local = isLocal() || !perms.allowAI;
      return IM.importAll(st, inputs, { via: 'brain' });
    }).then(function (r) {
      rep.sources = r.added.length; rep.dup = r.duplicates.length;
      if (r.errors.length && !r.added.length && !r.duplicates.length) { rep.failed = true; rep.error = r.errors[0]; return null; }
      var ids = r.added.map(function (x) { return x.id; });
      if (!ids.length) return null;
      onStep('读完了，正在整理成说法和页面…');
      return AG.ingest(st, agentOpts({ sourceIds: ids }, local));
    }).then(function (run) {
      if (!run) return;
      var choice = {}, n = 0;
      (run.proposals || []).forEach(function (g) { g.items.forEach(function (it) { if (it.status !== 'pending') return; n++; if (autoOn() && defaultChoice(it)) choice[it.key] = true; }); });
      if (run.status === 'failed') { rep.failed = true; rep.error = (run.errors || [])[0] || '没有整理成功'; return; }
      if (!Object.keys(choice).length) { rep.pending = n; return; }
      onStep('把有原文出处的写进 wiki…');
      return AG.apply(st, run.id, choice).then(function (a) { rep.pages = a.pages; rep.claims = a.claims + a.supports; rep.pending = n - Object.keys(choice).length; rep.wrote = true; });
    }).then(function () {
      if (rep.failed || !KL || !rep.wrote) return;
      onStep('和已有的页连起来…');
      return KL.suggest(st, { transport: transport, local: local, auto: true, maxCalls: 2, max: 24 }).then(function (k) { rep.links = k.suggested.length; }, function () {});
    }).then(function () {
      brainLog('ingest', (inputs[0].title || inputs[0].name || '资料') + (inputs.length > 1 ? ' 等 ' + inputs.length + ' 份' : '') + ' → ' + (rep.failed ? '失败' : rep.dup && !rep.sources ? '读过了' : rep.pages + ' 页 ' + rep.claims + ' 条' + (rep.pending ? '，' + rep.pending + ' 待审' : '')));
      paintReviewCount(); return rep;
    });
  }
  /* 整理 (5.0): all eight local engines execute real, versioned organisation on the knowledge base:
     1. 关联  discovers typed links, bridges syllabus items, confirms quote-backed links (when autoOn), AND weaves [[双向链接]] + structured sections into auto-managed pages
     2. 归类  partitions subject clusters around hubs AND stamps domain tags (主题:…) onto unlocked pages
     3. 提纲  builds the multi-level tree, links parent-child relations, AND compiles ## 下属目录 onto topic/umbrella pages
     4. 时间  traces cross-source enrichment AND stamps 多源印证 / 来源有新版 tags
     5. 综合  synthesizes top domain clusters into structured Draft Insight Cards (promotable to 专题综述 pages)
     6. 覆盖  maps syllabus mastery & ranks high-leverage study gaps (ready for 1-click gap scaffolding)
     7. 矛盾  detects & persists numeric/polarity claim clashes (ready for 1-click conflict resolution)
     8. 查重  auto-merges high-overlap cross-source duplicate claims (preserving all quotes) and lists medium pairs */
  function brainOrganize(onStep) {
    var st = store, out = {}, wait = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
    onStep = onStep || function () {};
    var SAY = {
      links: '发现类型化关联，并为页面正文编织 [[双向链接]]…',
      clusters: '剥离总纲聚成学科星云，自动写入主题标签…',
      outline: '挂载多层提纲层级，为章节页编译下属目录…',
      time: '扫描演进版本与跨来源互证页面…',
      synth: '提炼核心学科簇脉络，生成结构化洞察卡…',
      coverage: '比对考试大纲考点与薄弱缺口…',
      conflicts: '标记数值出入与正反极性冲突…',
      dups: '自动归并高重合重复说法并汇入出处…'
    };
    var step = function (k, fn) { return function () { onStep(k, 'run', null, SAY[k]); var t0 = Date.now();
      return Promise.resolve().then(fn).then(function (r) { out[k] = r; }, function (e) { out[k] = { n: 0, text: String(e && e.message || e) }; }).then(function () { return wait(Math.max(0, 480 - (Date.now() - t0))); }).then(function () { onStep(k, 'done', out[k].n, out[k].text); }); }; };
    var lib = function (k, fn) { return step(k, function () { return libData().then(fn); }); };
    return [
      step('links', function () {
        return KL.suggest(st, { transport: transport, local: isLocal(), auto: true }).then(null, function () {})
          .then(function () { return libData(); }).then(function (d) {
            var bridges = EG.clusters(d).bridges || [];
            return bridges.slice(0, 14).reduce(function (p, br) {
              return p.then(function () {
                var id = M.relationId(br.from, 'part_of', br.to);
                return st.get('relation', id).then(function (cur) {
                  if (cur) return;
                  var fp = d.pages.filter(function (x) { return x.id === br.from; })[0], tp = d.pages.filter(function (x) { return x.id === br.to; })[0];
                  if (!fp || !tp) return;
                  return st.put('relation', { id: id, from: br.from, to: br.to, type: 'part_of', origin: 'ai_inferred', status: 'suggested', engine: 'local', confidence: 0.78,
                    explanation: '大纲“' + tp.title + '”章节下列出了“' + fp.title + '”。', evidence: br.quote ? [{ pageId: tp.id, claimId: '', quote: br.quote }] : [], seen: { from: fp.rev, to: tp.rev } },
                    { actor: { type: 'agent', id: 'link' }, baseRev: 0, reason: '大纲章节归属', source: 'organize:local' });
                });
              });
            }, Promise.resolve());
          }).then(function () { return st.list('relation'); }).then(function (rels) {
            var sug = rels.filter(function (r) { return M.relationStatus(r) === 'suggested'; }), take = autoOn() ? sug.filter(function (r) { return (r.confidence || 0) >= 0.6 && (r.evidence || []).length; }) : [];
            return take.reduce(function (p, r) { return p.then(function () { return KL.decide(st, r.id, 'confirmed'); }); }, Promise.resolve())
              .then(function () { return EG.weavePages(st); })
              .then(function (wv) {
                var totalConf = rels.filter(liveRel).length + take.length;
                return { n: totalConf, added: take.length, woven: wv.wovenPages, wikiLinks: wv.addedLinks, text: '连通 ' + totalConf + ' 条关联 · 为 ' + wv.wovenPages + ' 页织入 [[双链]]' };
              });
          });
      }),
      step('clusters', function () {
        return EG.applyClusterTags(st).then(function (cl) {
          return { n: cl.groups, tagged: cl.tagged, text: '聚成 ' + cl.groups + ' 个主题簇 · 自动打标 ' + cl.tagged + ' 页' };
        });
      }),
      step('outline', function () {
        return EG.compileOutlines(st, autoOn()).then(function (ol) {
          return { n: ol.placed + '/' + ol.count, compiled: ol.compiledHubs, text: ol.placed + '/' + ol.count + ' 页归入 ' + (ol.maxDepth + 1) + ' 层树 · 编译 ' + ol.compiledHubs + ' 页目录' };
        });
      }),
      step('time', function () {
        return EG.enrichTemporal(st).then(function (tm) {
          return { n: tm.totalEvents, multiSource: tm.multiSource, text: tm.totalEvents + ' 次演进记录' + (tm.multiSource ? ' · ' + tm.multiSource + ' 页多源互证' : '') };
        });
      }),
      step('synth', function () {
        return libData().then(function (d) {
          var has = {}; d.pages.forEach(function (p) { if ((p.claims || []).length) has[p.id] = p; });
          var cl = EG.clusters(d).groups.map(function (g) { return g.ids.filter(function (id) { return has[id]; }); }).filter(function (ids) { return ids.length >= 2; }).slice(0, 2);
          if (!cl.length) {
            var topP = d.pages.filter(function (p) { return has[p.id]; }).slice(0, 3).map(function (p) { return p.id; });
            if (topP.length >= 2) cl = [topP];
          }
          if (!cl.length) return { n: d.insights.length, text: '还没有足够的说法来综合' };
          var made = 0;
          return cl.reduce(function (p, ids) {
            return p.then(function () { return KY.synthesize(st, ids.slice(0, 5), 'synthesize', { transport: transport, local: isLocal() }).then(function () { made++; }, function () {}); });
          }, Promise.resolve()).then(function () { return st.list('insight'); }).then(function (ins) {
            var total = ins.filter(function (x) { return x.status !== 'Rejected'; }).length;
            return { n: total, made: made, text: made ? '新提炼 ' + made + ' 张洞察卡（共 ' + total + ' 张）' : '已有 ' + total + ' 张洞察卡' };
          });
        });
      }),
      lib('coverage', function (d) { var c = EG.coverage(d); return { n: c.source ? c.full + '/' + c.items.length : '–', gaps: c.none, text: c.source ? '大纲已掌握 ' + c.full + '，部分 ' + c.part + '，缺口 ' + c.none : '导入大纲后可比对考点覆盖' }; }),
      step('conflicts', function () {
        return EG.markConflicts(st).then(function (cf) {
          return { n: cf.total, marked: cf.newlyMarked, text: cf.total ? '锁定 ' + cf.total + ' 处数值/正反冲突，待你裁决' : '未发现矛盾说法' };
        });
      }),
      step('dups', function () {
        return (autoOn() ? EG.autoMergeDuplicates(st, 0.85) : libData().then(function (d) { return { autoMerged: 0, remaining: EG.duplicates(d).length }; })).then(function (dp) {
          return { n: dp.remaining, merged: dp.autoMerged, text: (dp.autoMerged ? '自动归并 ' + dp.autoMerged + ' 处高重合说法 · ' : '') + (dp.remaining ? '余 ' + dp.remaining + ' 处近似待定' : '无重复冗余') };
        });
      })
    ].reduce(function (p, f) { return p.then(f); }, Promise.resolve()).then(function () { brainLog('organize', '5.0 八引擎整理 · 关联 ' + out.links.n + ' · ' + out.clusters.n + ' 组 · 目录 ' + (out.outline.compiled || 0)); paintReviewCount(); return out; });
  }
  function healAction() {
    return EG.healLibrary(store, { confirmGrounded: autoOn() }).then(function (rep) {
      brainLog('heal', '巡检自愈：健康 ' + rep.beforeScore + ' → ' + rep.afterScore + '（修复 ' + rep.fixedTotal + ' 项）');
      paintReviewCount();
      return rep;
    });
  }
  function resolveConflictAction(cf, how) {
    return EG.resolveConflict(store, cf, how).then(function (w) {
      if (!w || !w.ok) { toast('没有处理成功：' + ((w && w.error) || '未知原因')); return w; }
      return EG.weavePages(store).then(function () {
        toast(how === 'coexist' ? '已标为不同版本/语境并存' : '已裁决冲突并更新页面');
        brainLog('resolve', '裁决冲突：' + cf.a.title + '（' + (how === 'coexist' ? '并存' : '保留准确项') + '）');
        paintReviewCount();
        render();
        return w;
      });
    });
  }
  function scaffoldGapsAction(n) {
    return EG.scaffoldGaps(store, n || 5).then(function (rep) {
      if (!rep || !rep.ok) { toast((rep && rep.error) || '未能生成脚手架'); return rep; }
      toast(rep.created ? '已生成 ' + rep.created + ' 个薄弱考点脚手架页' : '没有可生成的缺口考点');
      if (rep.created) brainLog('scaffold', '生成考点脚手架 ' + rep.created + ' 页：' + rep.titles.join('、'));
      render();
      return rep;
    });
  }
  function promoteInsightAction(id) {
    return EG.promoteInsight(store, id).then(function (rep) {
      if (!rep || !rep.ok) { toast('未能转存：' + ((rep && rep.error) || '')); return rep; }
      toast('已确认洞察并生成《' + rep.title + '》');
      brainLog('promote', '洞察转存专题页：' + rep.title);
      render();
      return rep;
    });
  }
  function mergeDupAction(dup) {
    var act = dup && dup.kind === 'page' ? EG.mergePages(store, dup.a.pageId, dup.b.pageId) : EG.mergeDuplicate(store, dup);
    return act.then(function (w) {
      if (!w || !w.ok) { toast('没有合并：' + ((w && w.error) || '未知原因')); return w; }
      toast('已合并重复内容并保留全部出处');
      brainLog('merge', '合并重复：' + dup.a.title + ' ← ' + dup.b.title);
      render();
      return w;
    });
  }
  function renderBrain() {
    // 5.0: Console (智能整理台 5.0) is the primary look; 纸面图解 5.0 and 自由画布 remain available in the switcher
    var lk0 = lsGet(LOOK_KEY), look = lk0 === 'paper' && window.MinestLKPaper ? 'paper' : lk0 === 'engines' ? 'engines' : 'console';
    var sw = '<div class="bk-switch" role="group" aria-label="大脑视图">' + [['console', '智能整理台 5.0'], ['paper', '纸面图解 5.0'], ['engines', '自由画布']].map(function (x) {
      return '<button type="button" data-act="look" data-v="' + x[0] + '" aria-pressed="' + (look === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>';
    if (look === 'engines') { document.body.classList.remove('lk-on-brain'); document.body.classList.add('lk-on-home'); return Promise.resolve(renderHome()).then(function () { if (ui.tab === 'brain' && !main.querySelector('.bk-switch')) main.insertAdjacentHTML('afterbegin', sw); }); }
    main.innerHTML = sw + '<div id="lk-brain"></div>';
    if (!BR) return;
    brain = (look === 'paper' ? window.MinestLKPaper : BR).create($('lk-brain'), {
      store: function () { return store; }, toast: toast,
      engine: function () { return isLocal() ? 'local' : 'cloud'; }, auto: autoOn, setAuto: function (on) { lsSet(AUTO_KEY + ns, on ? '1' : '0'); },
      log: function () { var a = []; try { a = JSON.parse(lsGet(LOG_KEY + ns) || '[]'); } catch (e) {} return Promise.resolve(a); },
      ingest: brainIngest,
      ask: function (q) { return AG.ask(store, q, agentOpts({})).then(function (a) { brainLog('query', q + ' → ' + (a.status === 'answered' ? (a.points || []).length + ' 点' : 'wiki 里没有')); return a; }); },
      lint: function () {
        return Promise.all([store.list('page'), store.list('decision'), store.list('source'), store.list('relation'), store.list('insight')]).then(function (r) {
          var rep = window.MinestLKLint.lint({ pages: r[0], decisions: r[1], sources: r[2], relations: r[3], insights: r[4] });
          brainLog('lint', '健康 ' + rep.score + (rep.items.length ? ' · ' + rep.items.length + ' 处要看' : ' · 没有问题')); return rep;
        });
      },
      heal: healAction,
      decideLink: function (id, to) { return KL.decide(store, id, to).then(function (w) { paintReviewCount(); return w; }); },
      setInsight: function (id, st) { return KY.setStatus(store, id, st); },
      promoteInsight: function (id) { return EG.promoteInsight(store, id).then(function (rep) { if (rep && rep.ok) brainLog('promote', '洞察转存：' + rep.title); return rep; }); },
      synthNodes: function (ids, mode) { return KY.synthesize(store, ids, mode || 'synthesize', { transport: transport, local: isLocal() }); },
      resolveConflict: function (cf, how) { return EG.resolveConflict(store, cf, how).then(function (w) { if (w && w.ok) { brainLog('resolve', '裁决冲突：' + cf.a.title); paintReviewCount(); return EG.weavePages(store).then(function () { return w; }); } return w; }); },
      scaffoldGaps: function (n) { return EG.scaffoldGaps(store, n || 5).then(function (rep) { if (rep && rep.ok && rep.created) brainLog('scaffold', '生成考点脚手架 ' + rep.created + ' 页'); return rep; }); },
      mergeDup: function (dup) { var act = dup && dup.kind === 'page' ? EG.mergePages(store, dup.a.pageId, dup.b.pageId) : EG.mergeDuplicate(store, dup); return act.then(function (w) { if (w && w.ok) brainLog('merge', '合并重复：' + dup.a.title); return w; }); },
      openForge: openForgeWith,
      newPage: function (title, mdText) { if (!guard()) return; ui.tab = 'pages'; lsSet(TAB_KEY, 'pages'); ui.sel.pages = null; ui.q = ''; startPage(null, title, mdText ? { type: 'concept', markdown: mdText } : undefined); },
      save: function (a) { if (!a || !guard()) return; ui.tab = 'pages'; lsSet(TAB_KEY, 'pages'); ui.sel.pages = null; ui.q = ''; ui.imp = null; startPage(null, String(a.question || '').replace(/[?？。.!！]+$/, '').slice(0, 80), { type: 'note', markdown: AG.answerMarkdown(a) }); },
      samples: function () { return [{ label: '间隔复习（中文）', inputs: [SAMPLE_ZH] }].concat(DEMO ? [{ label: '独立宣言（英文）', inputs: [{ text: DEMO.text, title: DEMO.title, url: DEMO.url }] }] : []); },
      open: function (id) { if (/^src_/.test(id)) { if (!guard()) return; ui.tab = 'sources'; lsSet(TAB_KEY, 'sources'); ui.sel.sources = id; ui.imp = null; ui.edit = false; return render(); } openNode(id); },
      go: function (tab) { if (tab === 'brain') return; setTab(tab); },
      data: libData, scene: sceneCtx, organize: brainOrganize,
      runEC: EC ? function () { if (!guard()) return; ui.ecBrain = true; openCase('ec6-run', true); } : null,
      stage: function (el) { return ST ? ST.create(el, stageHost(ui.caseId && CS && CS.get(ui.caseId))) : null; }
    });
    if (ui.ecBrain && brain && brain.tour) { ui.ecBrain = false; var bt = brain; setTimeout(function () { if (brain === bt) bt.tour(EC); }, 380); }
  }
  /* 首页: the first page. One box takes anything — a source to read, a thought to keep, a question — and under it is
     what waits for the user, what changed lately, and what the health check found. Nothing here is a second copy of
     anything: every number is counted from the library, and every row opens the thing itself. */
  var TI = { page: '<path d="M7 3h7l4 4v14H7z"/><path d="M10 12h5M10 16h4"/>', decision: '<path d="M12 3l9 9-9 9-9-9z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>', insight: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1.1 2h5c.1-.8.5-1.5 1.1-2A6 6 0 0 0 12 3z"/>',
    source: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/>', link: '<circle cx="6" cy="12" r="3"/><circle cx="18" cy="12" r="3"/><path d="M9 12h1.5M13.5 12H15"/>',
    review: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/>', warn: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
    yes: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', drop: '<path d="M12 4v11M7 10l5 5 5-5"/><path d="M5 20h14"/>', ask: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    brain: '<path d="M12 3l6 7-6 11-6-11z"/><path d="M6 10h12M12 3v18"/>', bench: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    graph: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="8" r="2.5"/><circle cx="10" cy="18" r="2.5"/><path d="M8.2 7.1l7.4.6M7 8.3l2.2 7.4M16.6 10l-5 6.3"/>', plus: '<path d="M12 5v14M5 12h14"/>', go: '<path d="M5 12h13M13 7l5 5-5 5"/>' };
  var KC = { page: 'var(--c1)', decision: '#f5a524', insight: '#e0a800', source: 'var(--c2)' };
  function hello() { var h = new Date().getHours(); return h < 5 ? '夜深了' : h < 11 ? '早上好' : h < 13 ? '中午好' : h < 18 ? '下午好' : '晚上好'; }
  function ago(t) { var d = Date.now() - t; return d < 60000 ? '刚刚' : d < 3600000 ? Math.floor(d / 60000) + ' 分钟前' : d < 86400000 ? Math.floor(d / 3600000) + ' 小时前' : d < 7 * 86400000 ? Math.floor(d / 86400000) + ' 天前' : when(t).split(' ')[0]; }
  function renderToday() {
    return Promise.all([store.list('page'), store.list('decision'), store.list('source'), store.list('relation'), store.list('insight'), store.list('run')]).then(function (r) {
      var pages = r[0], decs = r[1], srcs = r[2], rels = r[3], ins = r[4], runs = r[5];
      cache.pages = {}; pages.forEach(function (p) { cache.pages[p.id] = p; });
      var lint = window.MinestLKLint ? window.MinestLKLint.lint({ pages: pages, decisions: decs, sources: srcs, relations: rels, insights: ins }) : { score: 100, items: [] };
      var empty = !pages.length && !decs.length && !srcs.length;
      var q = [
        { n: KL ? KL.pendingCount(rels) : 0, c: 'var(--c5)', ic: TI.link, name: '条关联', sub: '是不是真的有关，你说了算', to: 'review', run: 'links' },
        { n: AG ? AG.pendingCount(runs) : 0, c: 'var(--c4)', ic: TI.review, name: '条整理建议', sub: '没有原文出处的，等你过目', to: 'review', run: null },
        { n: ins.filter(function (x) { return x.status === 'Draft'; }).length, c: '#e0a800', ic: TI.insight, name: '条洞察草稿', sub: '推断，不是事实', to: 'insights' },
        { n: decs.filter(function (x) { return x.state === 'Proposed'; }).length, c: '#f5a524', ic: TI.decision, name: '个决定', sub: '还是“提议中”', to: 'decisions' },
        { n: pages.reduce(function (k, p) { return k + (p.claims || []).filter(function (c) { return (c.conflictsWith || []).length; }).length; }, 0), c: 'var(--bad)', ic: TI.warn, name: '条说法互相矛盾', sub: '两边都留着，等你定', to: 'conflicts' }
      ].filter(function (x) { return x.n; });
      var recent = [].concat(
        pages.map(function (p) { return { t: p.updatedAt, k: 'page', title: p.title, sub: (TYPE_NAMES[p.type] || '笔记') + ((p.claims || []).length ? ' · ' + p.claims.length + ' 条说法' : ''), id: p.id }; }),
        decs.map(function (d) { return { t: d.updatedAt, k: 'decision', title: d.title, sub: '决定 · ' + (STATE_NAMES[d.state] || d.state), id: d.id }; }),
        ins.filter(function (n) { return n.status !== 'Rejected'; }).map(function (n) { return { t: n.updatedAt, k: 'insight', title: n.title, sub: '洞察 · ' + (INS_NAMES[n.status] || n.status), id: n.id }; }),
        srcs.map(function (x) { return { t: x.createdAt, k: 'source', title: x.title || x.id, sub: '来源 · ' + (KIND_NAMES[x.kind] || x.kind), id: x.id }; })
      ).sort(function (a, b) { return (b.t || 0) - (a.t || 0); }).slice(0, 7);
      var C = 2 * Math.PI * 38, hc = lint.score >= 85 ? 'var(--ok)' : lint.score >= 60 ? 'var(--warn)' : 'var(--bad)';
      var cap = ui.cap || (ui.cap = { text: '', state: '', msg: '' });
      var svgi = function (d) { return svg(d); };
      main.innerHTML = '<div class="td">' +
        '<header class="td-hero"><div><h2>' + hello() + '</h2><p>' + (empty ? '这里还是空的。把第一份资料丢进下面的框里，它会自己整理成知识页。'
          : '知识库里有 <b>' + pages.length + '</b> 页、<b>' + srcs.length + '</b> 份来源、<b>' + rels.filter(liveRel).length + '</b> 条关联' + (decs.length ? '、<b>' + decs.length + '</b> 个决定' : '') + '。') + '</p></div>' +
        '<button type="button" class="td-ring" data-act="td-lint" style="--hc:' + hc + '" title="体检：矛盾、过期、孤页、缺页" aria-label="健康 ' + lint.score + ' 分，点开看体检"><svg viewBox="0 0 92 92" aria-hidden="true"><circle cx="46" cy="46" r="38"/><circle class="v" cx="46" cy="46" r="38" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + (C * (1 - lint.score / 100)).toFixed(1) + '"/></svg><span>' + lint.score + '<small>健康</small></span></button></header>' +
        '<form class="td-cap" id="td-cap"><textarea id="td-text" rows="2" placeholder="丢一段资料、写一个想法，或者问一个问题" aria-label="丢一段资料、写一个想法，或者问一个问题">' + esc(cap.text) + '</textarea>' +
        '<div class="td-capbar"><span class="hint">也可以把文件拖进来 · 回车让它自己判断 · Shift + 回车换行</span><input type="file" id="td-file" multiple hidden accept=".txt,.md,.markdown,.html,.htm,text/*">' +
        '<button type="button" class="lk-btn ghost" data-act="td-file">' + svgi(TI.drop) + '选文件</button><button type="button" class="lk-btn ghost" data-act="td-note">' + svgi(TI.pen) + '记成一页</button>' +
        '<button type="button" class="lk-btn ghost" data-act="td-ask">' + svgi(TI.ask) + '问知识库</button><button type="button" class="lk-btn" data-act="td-ingest">' + svgi(TI.brain) + '读进去</button>' +
        (!empty ? '<button type="button" class="lk-btn ghost" data-act="td-organize" title="一键运行八引擎整理：织双链、打标签、编目录、合重复">⚡ 一键整理</button><button type="button" class="lk-btn ghost" data-act="td-heal" title="自动补全缺失双链页、挂载孤立页并确认实证关联">🩹 巡检自愈</button>' : '') + '</div>' +
        (cap.state ? '<p class="td-run' + (cap.state === 'busy' ? ' busy' : '') + '" role="status"><span>' + esc(cap.msg) + '</span>' + (cap.state === 'done' ? (cap.review ? '<button type="button" class="lk-btn ghost" data-act="go" data-to="review">去审核</button>' : '') + '<button type="button" class="lk-btn ghost" data-act="go" data-to="pages">看知识页</button>' : '') + '</p>' : '') + '</form>' +
        (empty ? '<div class="td-start">' +
          '<div class="td-s"><i>' + svgi(TI.drop) + '</i><b>先读一份现成的</b><p>看它怎么把一段文字拆成说法、写成页、连起来。</p><div><button type="button" class="lk-btn" data-act="td-sample" data-i="0">间隔复习</button>' + (DEMO ? '<button type="button" class="lk-btn ghost" data-act="td-sample" data-i="1">独立宣言</button>' : '') + '</div></div>' +
          '<div class="td-s"><i>' + svgi(TI.bench) + '</i><b>看一个做好的案例</b><p>决定是怎么来的、哲学怎么变成界面。随便点，不会进你的库。</p><div><button type="button" class="lk-btn ghost" data-act="go" data-to="brain">打开大脑</button><button type="button" class="lk-btn ghost" data-act="ec-run">跑一遍 EC-6</button></div></div>' +
          '<div class="td-s"><i>' + svgi(TI.pen) + '</i><b>自己写第一页</b><p>用 [[双链]] 把页连起来，每次保存都留一版。</p><div><button type="button" class="lk-btn ghost" data-act="td-new">写一页</button></div></div></div>'
          : '<section><h3>等你处理' + (q.length ? '' : '<small>没有</small>') + '</h3>' + (q.length ? '<div class="td-queue">' + q.map(function (x) {
            return '<button type="button" class="td-q" data-act="td-q" data-to="' + x.to + '"' + (x.run !== undefined ? ' data-run="' + (x.run || '') + '"' : '') + ' style="--qc:' + x.c + '"><i>' + svgi(x.ic) + '</i><b>' + x.n + '</b><span>' + x.name + '</span><small>' + x.sub + '</small></button>'; }).join('') + '</div>'
            : '<p class="td-clear"><i>' + svgi(TI.yes) + '</i><span>都处理完了。新的关联和建议出现时会排在这里。</span></p>') + '</section>' +
          '<div class="td-two"><section><h3>最近</h3><div class="td-card"><ul class="td-list">' + recent.map(function (x) {
            return '<li><button type="button" data-act="td-open" data-id="' + esc(x.id) + '" style="--kc:' + KC[x.k] + '"><i>' + svgi(TI[x.k]) + '</i><span><b>' + esc(x.title) + '</b><small>' + esc(x.sub) + '</small></span><time>' + esc(ago(x.t)) + '</time></button></li>'; }).join('') + '</ul></div></section>' +
          '<section><h3>体检发现<small>' + (lint.items.length ? lint.items.length + ' 处' : '') + '</small></h3><div class="td-card">' + (lint.items.length ? '<ul class="td-list">' + lint.items.slice(0, 6).map(function (it) {
            return '<li><button type="button" data-act="td-open" data-id="' + esc(it.ids[0] || '') + '"' + (it.kind === 'pending' ? ' data-to="review"' : it.kind === 'missing' ? ' data-new="' + esc(it.title) + '"' : '') + '><i class="lv ' + it.level + '" style="background:' + (it.level === 'high' ? 'var(--bad)' : it.level === 'mid' ? 'var(--warn)' : 'var(--mute)') + ';width:10px;height:10px;border-radius:50%"></i><span><b>' + esc(it.title) + '</b><small>' + esc(window.MinestLKLint.KINDS[it.kind][0] + ' · ' + it.text) + '</small></span><time></time></button></li>'; }).join('') + '</ul>'
            : '<p class="td-none">没有矛盾、过期或孤立的内容。</p>') + '</div></section></div>') +
        '<div class="td-go">' + [['brain', TI.brain, '#ff6ec7', '大脑 5.0', '八引擎自动整理、动态星图与巡检自愈'], ['forge', '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>', '#e2b462', '概念工具箱', '拟物化哲学与社科仪器，打通 Search 5 卡'], ['graph', TI.graph, 'var(--c5)', '图谱', '整个知识库的全貌']].map(function (g) {
          return '<button type="button" class="td-g" data-act="go" data-to="' + g[0] + '" style="--gc:' + g[2] + '"><i>' + svgi(g[1]) + '</i><b>' + g[3] + '</b><small>' + g[4] + '</small></button>'; }).join('') + '</div></div>';
      var ta = $('td-text');
      var fit = function () { ta.style.height = 'auto'; ta.style.height = Math.min(260, ta.scrollHeight) + 'px'; }; fit();
      ta.addEventListener('input', function () { cap.text = ta.value; fit(); });
      ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); capGo('auto'); } });
      $('td-file').addEventListener('change', function (e) { capFiles(e.target.files); });
      var box = $('td-cap');
      box.addEventListener('dragover', function (e) { if (Array.prototype.indexOf.call((e.dataTransfer && e.dataTransfer.types) || [], 'Files') >= 0) { e.preventDefault(); box.classList.add('over'); } });
      box.addEventListener('dragleave', function (e) { if (!box.contains(e.relatedTarget)) box.classList.remove('over'); });
      box.addEventListener('drop', function (e) { e.preventDefault(); box.classList.remove('over'); capFiles(e.dataTransfer && e.dataTransfer.files); });
      box.addEventListener('submit', function (e) { e.preventDefault(); capGo('auto'); });
    });
  }
  function capRun(inputs, label) {
    var cap = ui.cap || (ui.cap = { text: '' });
    if (cap.state === 'busy') return;
    cap.state = 'busy'; cap.msg = '正在读“' + label + '”…'; cap.review = false; if (ui.tab === 'today') render();
    brainIngest(inputs, function (t) { cap.msg = t; var el = main.querySelector('.td-run span'); if (el) el.textContent = t; }).then(function (rep) {
      cap.state = 'done'; cap.text = ''; cap.review = !!(rep.pending || rep.links);
      cap.msg = rep.failed ? '没有读成：' + rep.error : rep.dup && !rep.sources ? '这份资料以前读过，没有新的内容。'
        : '读完了：写入 ' + rep.pages + ' 页、' + rep.claims + ' 条说法' + (rep.links ? '，找到 ' + rep.links + ' 条可能的关联' : '') + (rep.pending ? '；另有 ' + rep.pending + ' 条等你审核' : '') + '。';
      if (ui.tab === 'today') render();
    }, function (e) { cap.state = 'done'; cap.msg = '没有读成：' + (e && e.message || e); if (ui.tab === 'today') render(); });
  }
  function capFiles(list) {
    var fs = Array.prototype.slice.call(list || []).slice(0, 8); if (!fs.length) return;
    Promise.all(fs.map(function (f) { return f.text().then(function (t) { return { name: f.name, content: t }; }); })).then(function (inputs) { capRun(inputs, fs.length > 1 ? fs.length + ' 个文件' : fs[0].name); });
  }
  // how: 'auto' (a question is asked, something long is read, a few words are looked up or started as a page) | 'ingest' | 'ask' | 'note'
  function capGo(how) {
    var cap = ui.cap || (ui.cap = { text: '' }), ta = $('td-text'), text = String((ta ? ta.value : cap.text) || '').trim();
    if (!text) { if (ta) ta.focus(); return toast('先写点什么，或者拖一个文件进来'); }
    var first = text.split('\n')[0].replace(/^#+\s*/, '').trim();
    if (how === 'auto') how = /[?？]\s*$/.test(text) ? 'ask' : (text.length > 80 || text.indexOf('\n') >= 0) ? 'ingest' : 'find';
    if (how === 'ask') { cap.text = ''; if (ta) ta.value = ''; askAI(text); return window.scrollTo(0, 0); }
    if (how === 'find') { cap.text = ''; return ask(text); }
    if (how === 'note') { cap.text = ''; ui.tab = 'pages'; lsSet(TAB_KEY, 'pages'); ui.sel.pages = null; ui.q = ''; return startPage(null, first.slice(0, 60), { type: 'note', markdown: text.indexOf('\n') >= 0 ? text.split('\n').slice(1).join('\n').trim() : '' }); }
    capRun([{ text: text, title: first.slice(0, 60) }], first.slice(0, 24));
  }

  /* ⌘K — one place to find a page, a decision, an insight or a source, to start a page with the words typed, to ask
     the library, or to go somewhere. Arrow keys and Enter; nothing here animates (it is opened from the keyboard). */
  var fd = { open: false, items: [], at: 0, all: null };
  var NAV = [['today', '首页'], ['brain', '大脑'], ['forge', '概念工具箱'], ['home', '引擎'], ['graph', '图谱'], ['pages', '知识页'], ['sources', '来源'], ['decisions', '决策'], ['insights', '洞察'], ['review', '审核'], ['conflicts', '冲突'], ['perms', '设置']];
  function fdOpen() {
    if (!store || fd.open) return;
    fd.open = true; fd.back = document.activeElement; $('lk-fd').hidden = false; $('lk-fd-q').value = ''; fd.all = null;
    Promise.all([store.list('page'), store.list('decision'), store.list('insight'), store.list('source')]).then(function (r) {
      fd.all = r[0].map(function (p) { return { k: 'page', id: p.id, t: p.title, sub: (TYPE_NAMES[p.type] || '笔记') + ((p.aliases || []).length ? ' · ' + p.aliases.join('、') : ''), hay: [p.title, (p.aliases || []).join(' '), (p.tags || []).join(' '), p.markdown].join(' ').toLowerCase(), up: p.updatedAt }; })
        .concat(r[1].map(function (d) { return { k: 'decision', id: d.id, t: d.title, sub: '决定 · ' + (STATE_NAMES[d.state] || d.state), hay: [d.title, d.requirement, d.decision].join(' ').toLowerCase(), up: d.updatedAt }; }))
        .concat(r[2].filter(function (n) { return n.status !== 'Rejected'; }).map(function (n) { return { k: 'insight', id: n.id, t: n.title, sub: '洞察 · ' + (INS_NAMES[n.status] || n.status), hay: [n.title, n.insight].join(' ').toLowerCase(), up: n.updatedAt }; }))
        .concat(r[3].map(function (x) { return { k: 'source', id: x.id, t: x.title || x.id, sub: '来源 · ' + (KIND_NAMES[x.kind] || x.kind), hay: [x.title, String(x.text || '').slice(0, 4000)].join(' ').toLowerCase(), up: x.createdAt }; }));
      fdPaint();
    });
    fdPaint(); $('lk-fd-q').focus();
  }
  function fdClose() { if (!fd.open) return; fd.open = false; $('lk-fd').hidden = true; try { if (fd.back && fd.back.isConnected) fd.back.focus(); } catch (e) {} }
  function fdPaint() {
    var q = $('lk-fd-q').value.trim(), lq = q.toLowerCase(), items = [];
    var all = fd.all || [];
    if (q) {
      var hits = all.map(function (x) { var i = x.t.toLowerCase().indexOf(lq); return { x: x, s: i === 0 ? 3 : i > 0 ? 2 : x.hay.indexOf(lq) >= 0 ? 1 : 0 }; }).filter(function (h) { return h.s; }).sort(function (a, b) { return b.s - a.s || (b.x.up || 0) - (a.x.up || 0); }).slice(0, 8);
      hits.forEach(function (h) { items.push({ type: 'open', k: h.x.k, id: h.x.id, t: h.x.t, sub: h.x.sub }); });
      if (!all.some(function (x) { return x.k === 'page' && x.id === M.pageId(q); })) items.push({ type: 'new', k: 'plus', t: '新建一页：' + q, sub: '用这几个字做标题', q: q });
      items.push({ type: 'ask', k: 'ask', t: '问知识库：' + q, sub: '只用你自己的知识页回答，每一点标出处', q: q });
      NAV.filter(function (n) { return n[1].indexOf(q) >= 0; }).forEach(function (n) { items.push({ type: 'go', k: 'go', t: '去“' + n[1] + '”', sub: '', to: n[0] }); });
    } else {
      all.slice().sort(function (a, b) { return (b.up || 0) - (a.up || 0); }).slice(0, 5).forEach(function (x) { items.push({ type: 'open', k: x.k, id: x.id, t: x.t, sub: x.sub, head: '最近' }); });
      NAV.forEach(function (n) { if (n[0] !== ui.tab) items.push({ type: 'go', k: 'go', t: n[1], sub: '', to: n[0], head: '去' }); });
    }
    fd.items = items; fd.at = Math.min(fd.at, Math.max(0, items.length - 1)); if (q !== fd.q) fd.at = 0; fd.q = q;
    var last = null;
    $('lk-fd-list').innerHTML = items.map(function (it, i) {
      var head = it.head && it.head !== last ? '<li class="fd-h" role="presentation">' + it.head + '</li>' : ''; last = it.head || last;
      return head + '<li role="option" data-i="' + i + '" aria-selected="' + (i === fd.at) + '" style="--kc:' + (KC[it.k] || 'var(--accent)') + '"><i>' + svg(TI[it.k] || TI.go) + '</i><span><b>' + esc(it.t) + '</b>' + (it.sub ? '<small>' + esc(it.sub) + '</small>' : '') + '</span><em>' + (it.type === 'open' ? '打开' : it.type === 'new' ? '新建' : it.type === 'ask' ? '提问' : '') + '</em></li>';
    }).join('') || '<li class="fd-h">正在读取…</li>';
    var cur = $('lk-fd-list').querySelector('[aria-selected="true"]'); if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' });
  }
  function fdPick(i) {
    var it = fd.items[i]; if (!it) return;
    fdClose();
    if (it.type === 'go') return setTab(it.to);
    if (it.type === 'ask') { askAI(it.q); return window.scrollTo(0, 0); }
    if (it.type === 'new') { if (!guard()) return; ui.tab = 'pages'; lsSet(TAB_KEY, 'pages'); ui.sel.pages = null; ui.q = ''; ui.imp = null; return startPage(null, it.q); }
    if (it.k === 'source') { if (!guard()) return; ui.tab = 'sources'; lsSet(TAB_KEY, 'sources'); ui.sel.sources = it.id; ui.imp = null; ui.edit = false; ui.draft = null; ui.q = ''; return render(); }
    openNode(it.id);
  }
  $('lk-find').addEventListener('click', fdOpen);
  $('lk-fd').addEventListener('mousedown', function (e) { if (e.target === $('lk-fd')) fdClose(); });
  $('lk-fd-q').addEventListener('input', fdPaint);
  $('lk-fd-list').addEventListener('click', function (e) { var li = e.target.closest('[data-i]'); if (li) fdPick(+li.dataset.i); });
  $('lk-fd-list').addEventListener('mousemove', function (e) { var li = e.target.closest('[data-i]'); if (li && +li.dataset.i !== fd.at) { fd.at = +li.dataset.i; Array.prototype.forEach.call($('lk-fd-list').querySelectorAll('[data-i]'), function (x) { x.setAttribute('aria-selected', String(+x.dataset.i === fd.at)); }); } });
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); return fd.open ? fdClose() : fdOpen(); }
    if (!fd.open) return;
    if (e.key === 'Escape') { e.preventDefault(); return fdClose(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); fd.at = (fd.at + (e.key === 'ArrowDown' ? 1 : fd.items.length - 1)) % Math.max(1, fd.items.length); return fdPaint(); }
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); return fdPick(fd.at); }
  });

  /* 本地模式: one switch for where the work is done. On: this device only — nothing is sent, whatever else is set.
     Off: Minest AI is used where the user allowed it (设置). It is the same choice as in 设置, within reach. */
  function paintLocal() {
    var b = $('lk-local'); if (!b) return; var on = isLocal();
    b.setAttribute('aria-pressed', String(on)); b.querySelector('small').textContent = on ? '不联网，不发送任何内容' : '用 Minest AI，会发送选中的内容';
    b.title = on ? '开着：全部在这台设备上完成，不联网，不发送任何内容' : '关着：整理、提问、找关联、综合会用 Minest AI';
  }
  $('lk-local').addEventListener('click', function () {
    var toCloud = isLocal(); lsSet(ENGINE_KEY, toCloud ? 'cloud' : null); paintLocal();
    if (!toCloud) { toast('本地模式开了：从现在起不联网，不发送任何内容'); return render(); }
    store.permissions().then(function (p) { toast(p.allowAI ? '本地模式关了：会用 Minest AI' : '本地模式关了。还要在“设置”里允许把内容发给 Minest AI，否则仍然只在本机做'); render(); });
  });

  /* 引擎: five engines that run on the device (lk-engines.js, drawn by lk-tools.js), and a run of all of them on the
     EC-6 exam outline. The run happens in a case of its own, so nothing of it reaches the user's own knowledge. */
  var TL = window.MinestLKTools, EG = window.MinestLKEngines, EC = window.MinestLKEC6, CARD_KEY = 'minest.lk.cards.';
  function cardGrade(id, ok) { var cs = cardStates(); cs[id] = EG.grade(cs[id], ok, Date.now()); lsSet(CARD_KEY + ns, JSON.stringify(cs)); }
  var SCN = window.MinestLKScenes;
  function sceneCtx() {
    return {
      open: openNode, merge: mergeDupAction, resolveCf: resolveConflictAction,
      runEng: function (which) {
        var job = which === 'clusters' ? EG.applyClusterTags(store).then(function (r) { toast('已为 ' + r.tagged + ' 页写入主题标签'); })
          : which === 'outline' ? EG.compileOutlines(store, autoOn()).then(function (r) { toast('已挂载提纲并为 ' + r.compiledHubs + ' 页编译下属目录'); })
          : which === 'scaffold' ? scaffoldGapsAction(5) : Promise.resolve();
        job.then(function () { render(); });
      },
      newPage: function (t) { ui.tab = 'pages'; lsSet(TAB_KEY, 'pages'); ui.sel.pages = null; ui.q = ''; startPage(null, t); },
      states: cardStates, grade: cardGrade
    };
  }
  function cardStates() { try { return JSON.parse(lsGet(CARD_KEY + ns) || '{}'); } catch (e) { return {}; } }
  function libData() { return Promise.all([store.list('page'), store.list('decision'), store.list('source'), store.list('relation'), store.list('insight')]).then(function (r) { return { pages: r[0], decisions: r[1], sources: r[2], relations: r[3], insights: r[4] }; }); }
  function renderTools() {
    return libData().then(function (d) {
      cache.pages = {}; d.pages.forEach(function (p) { cache.pages[p.id] = p; });
      var which = ui.tool || 'clusters', rv = ui.rv || (ui.rv = { shown: false, done: 0 }), ec = ui.ec, inRun = ui.caseId === 'ec6-run';
      var steps = EC ? EC.steps.map(function (st, i) {
        var x = ec && ec.steps[i] || {}, cls = x.state || 'wait';
        return '<li class="' + cls + '"><i>' + (cls === 'ok' ? svg(TI.yes) : cls === 'bad' ? '!' : '') + '</i><b>' + st[1] + '</b><span>' + esc(st[2]) + (x.msg ? '<small>' + esc(x.msg) + '</small>' : '') + '</span>' + (x.go && cls === 'ok' ? '<button type="button" data-act="ec-go" data-i="' + i + '">看</button>' : '') + '</li>'; }).join('') : '';
      main.innerHTML = '<div class="tk"><header class="tk-head"><h2>引擎</h2><p>五个引擎都在这台设备上跑：只排列和比较已有的内容，不联网，不改任何东西，同样的知识库每次结果都一样。</p></header>' +
        (EC ? '<section class="ec"><div class="ec-top"><b>EC-6 考试大纲 · 跑一遍全流程</b><p>' + (inRun ? '这是演示用的案例库，不会进你的知识库。大纲是为演示写的学习简写，题量等数字请以官方备考手册为准。' : '读进一份考试大纲和一份备考笔记，十一个步骤依次跑完：摄入、关联、提纲、覆盖、术语、查重、时间、综合、复习、体检。在单独的案例库里跑，不动你的知识。') + '</p>' +
          '<button type="button" class="lk-btn" data-act="ec-run"' + (ec && ec.running ? ' disabled' : '') + '>' + (ec && ec.running ? '正在跑…' : ec && ec.done ? '再跑一遍' : '开始') + '</button>' + (inRun && !(ec && ec.running) ? '<button type="button" class="lk-btn ghost" data-act="case" data-id="">回到我的知识库</button>' : '') + '</div>' +
          (ec ? '<ol class="ec-steps">' + steps + '</ol>' + (ec.done ? '<p class="lk-note">跑完了。下面五个引擎现在显示的就是这个案例库；试着问：' + EC.questions.map(function (q) { return '<button type="button" class="lk-chip" data-act="demo-ask" data-q="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') + '</p>' : '') : '') + '</section>' : '') +
        TL.tabs(which) + '<section class="tk-body sc-host"><div class="sc" id="lk-scene"></div></section></div>';
      SCN.render(which, $('lk-scene'), d, sceneCtx());
    });
  }
  function ecRun() {
    if (!EC || (ui.ec && ui.ec.running)) return;
    var run = ui.ec = { running: true, done: false, steps: EC.steps.map(function () { return {}; }) };
    var set = function (i, state, msg, go) { run.steps[i] = { state: state, msg: msg || '', go: go || null }; if (ui.tab === 'home' && ui.ec === run) render(); };
    var wait = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
    var step = function (i, fn) { return function () { if (ui.ec !== run) return; set(i, 'run'); var t0 = Date.now(); return Promise.resolve().then(fn).then(function (r) { return wait(Math.max(0, 450 - (Date.now() - t0))).then(function () { set(i, 'ok', r[0], r[1]); }); }, function (e) { set(i, 'bad', String(e && e.message || e)); }); }; };
    var ing = function (src) { return function () { return brainIngest([{ text: src.text, title: src.title }], function () {}).then(function (rep) { if (rep.failed) throw new Error(rep.error); return [rep.dup && !rep.sources ? '读过了' : '写入 ' + rep.pages + ' 页、' + rep.claims + ' 条说法' + (rep.pending ? '，' + rep.pending + ' 条待审' : ''), { tab: 'pages' }]; }); }; };
    // a fresh case each time, so the run always starts from nothing
    openCase('ec6-run', true).then(function () {
      ui.tab = 'home'; ui.tool = 'coverage'; render();
      return [
        step(0, ing(EC.outline)), step(1, ing(EC.notes)),
        step(2, function () { return KL.suggest(store, { local: true, auto: true }).then(function () { return store.list('relation'); }).then(function (rels) {
          var sug = rels.filter(function (r) { return M.relationStatus(r) === 'suggested'; }), take = sug.filter(function (r) { return (r.confidence || 0) >= 0.6 && (r.evidence || []).length; });
          return take.reduce(function (p, r) { return p.then(function () { return KL.decide(store, r.id, 'confirmed'); }); }, Promise.resolve())
            .then(function () { return EG.weavePages(store); })
            .then(function (wv) { return ['确认 ' + take.length + ' 条关联，并为 ' + wv.wovenPages + ' 页织入 [[双链]]', { tab: 'review' }]; }); }); }),
        step(3, function () { return EG.compileOutlines(store, true).then(function (o) { return [o.placed + '/' + o.count + ' 页归树，编译 ' + o.compiledHubs + ' 页章节目录', { tool: 'outline' }]; }); }),
        step(4, function () { return libData().then(function (d) { var c = EG.coverage(d); return [c.items.length + ' 个考点：讲到 ' + c.full + '，部分 ' + c.part + '，缺口 ' + c.none, { tool: 'coverage' }]; }); }),
        step(5, function () { return EG.applyClusterTags(store).then(function (c) { return ['聚成 ' + c.groups + ' 个主题簇，自动打标 ' + c.tagged + ' 页', { tool: 'clusters' }]; }); }),
        step(6, function () { return EG.autoMergeDuplicates(store, 0.85).then(function (x) { return [(x.autoMerged ? '自动合并 ' + x.autoMerged + ' 处重复' : '扫描完成') + (x.remaining ? '，余 ' + x.remaining + ' 处待定' : ''), { tool: 'dups' }]; }); }),
        step(7, function () { return EG.enrichTemporal(store).then(function (tm) { return [tm.totalEvents + ' 次演进记录，' + tm.multiSource + ' 页多源互证', { tab: 'brain', mode: 'time' }]; }); }),
        step(8, function () { return store.list('page').then(function (ps) {
          var want = ['音素意识', '字母原则', '阅读流利度'], pick = ps.filter(function (p) { return want.indexOf(p.title) >= 0; });
          if (pick.length < 2) pick = ps.filter(function (p) { return (p.claims || []).length; }).slice(0, 3);
          return KY.synthesize(store, pick.map(function (p) { return p.id; }), 'synthesize', { local: true }).then(function (res) { return ['提炼洞察卡：' + res.supported + ' 个要点有原文依据', { tab: 'insights', id: res.doc.id }]; }); }); }),
        step(9, function () { return EG.markConflicts(store).then(function (cf) { return [cf.total ? '锁定 ' + cf.total + ' 处数值/正反冲突，可一键裁决' : '未发现矛盾', { tool: 'conflicts' }]; }); }),
        step(10, function () { return EG.healLibrary(store, { confirmGrounded: true }).then(function (h) { return ['巡检自愈完成：健康 ' + h.beforeScore + ' → ' + h.afterScore + ' / 100', { tab: 'today' }]; }); })
      ].reduce(function (p, f) { return p.then(f); }, Promise.resolve());
    }).then(function () { run.running = false; run.done = true; brainLog('run', 'EC-6 全流程跑完'); if (ui.tab === 'home') render(); }, function (e) { run.running = false; toast('没有跑完：' + (e && e.message || e)); render(); });
  }

  // what the stage (lk-stage.js) is given, wherever it is shown: 大脑's own look, the console, the paper figure
  function stageHost(c) {
    return {
      store: function () { return store; }, toast: toast, mode: ui.stageMode || (c ? c.mode : 'links'), autoplay: !!ui.caseFresh,
      onMode: function (m) { ui.stageMode = m; },
      opts: function () { return { local: isLocal(), transport: transport }; },
      open: openNode, cards: cardStates, grade: cardGrade,
      go: function (what, title) {
        if (what === 'graph') return setTab('graph');
        ui.edit = false; ui.draft = null; ui.dirty = false; ui.hist = null; ui.q = '';
        if (what === 'import') { ui.tab = 'sources'; lsSet(TAB_KEY, 'sources'); ui.imp = { title: '', url: '', text: '', cards: null, bid: '', cq: '', picked: {}, report: null }; return render(); }
        ui.tab = 'pages'; lsSet(TAB_KEY, 'pages'); ui.sel.pages = null; ui.imp = null; startPage(null, title);
      }
    };
  }
  function openNode(id) {
    if (!guard()) return;
    var nt = /^dc_/.test(id) ? 'decisions' : /^ins_/.test(id) ? 'insights' : 'pages';
    ui.tab = nt; lsSet(TAB_KEY, nt); ui.sel[nt] = id; ui.ins = null; ui.imp = null; ui.edit = false; ui.draft = null; ui.dirty = false; ui.hist = null; ui.cmp = null; ui.q = '';
    render(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  // the user's own knowledge: the account's when signed in, this device's otherwise
  function openMine() {
    ui.caseId = null; ui.stageMode = null;
    return user && fbDb ? openStore(user.uid, S.firestoreCloud(fbDb, user.uid)).then(offerGuest) : openStore(lsGet(LAST_UID) || 'guest', null);
  }
  function caseStore(id) { return CS.storeName(id) + '-' + (lsGet(CASE_GEN + id) || '1'); }
  function openCase(id, again) {
    if (!guard()) return;
    ui.edit = false; ui.draft = null; ui.dirty = false; ui.hist = null; ui.q = ''; ui.imp = null; ui.ins = null; ui.ingest = null; ui.run = null;
    ui.sel = { pages: null, decisions: null, sources: null, insights: null };
    if (!id) return openMine().then(function () { return render(); });
    lsSet(CASE_SEEN, '1');
    if (again) { var old = 'minest.lk.v1:' + caseStore(id); lsSet(CASE_GEN + id, String((+lsGet(CASE_GEN + id) || 1) + 1)); setTimeout(function () { try { indexedDB.deleteDatabase(old); } catch (e) {} }, 3000); }
    var name = caseStore(id), clock = { t: 0 };
    return (casePending = openCaseStore(id, name, clock)).then(function () { casePending = null; }, function () { casePending = null; });
  }
  var casePending = null;      // a case being opened: what arrives meanwhile (a capture from a conversation) waits for it
  function openCaseStore(id, name, clock) {
    var tmp = S.createStore({ local: S.idbLocal('minest.lk.v1:' + name), cloud: null, now: function () { return clock.t || Date.now(); } });
    return tmp.ready().then(function () { return tmp.list('page'); }).then(function (ps) {
      if (id === 'declaration' || id === 'ec6-run' || ps.length) return;
      return CS.build(id, tmp, clock);
    }).then(function () {
      ui.caseId = id; ui.stageMode = null; ui.caseFresh = true;
      if (id === 'ec6-run') { ui.tab = ui.ecBrain ? 'brain' : 'home'; } else { ui.tab = 'brain'; lsSet(LOOK_KEY, 'engines'); }
      return openStore(name, null);
    }).then(function () { if (id === 'declaration') { ui.caseFresh = false; runDemo(); } }, function (e) { ui.caseId = null; toast('案例没有打开：' + (e && e.message || e)); return openMine(); });
  }
  function paintChips() {
    if (!store) return;
    store.list('page').then(function (ps) {
      var el = $('lk-ask-chips');
      el.innerHTML = ps.sort(by('updatedAt')).slice(0, 6).map(function (p) { return '<button type="button" class="lk-chip" data-chip="' + esc(p.id) + '">' + esc(p.title) + '</button>'; }).join('');
    });
  }
  function ask(q) {
    q = String(q || '').trim(); if (!q || !guard()) return;
    store.list('page').then(function (ps) {
      var id = M.pageId(q), hit = ps.filter(function (p) { return p.id === id || (p.aliases || []).some(function (a) { return M.slug(a) === M.slug(q); }); })[0];
      ui.edit = false; ui.draft = null; ui.dirty = false; ui.hist = null; ui.imp = null;
      ui.tab = 'pages'; lsSet(TAB_KEY, 'pages');
      if (hit) { ui.q = ''; ui.sel.pages = hit.id; return render(); }
      var some = ps.filter(function (p) { return matches(q, [p.title, (p.aliases || []).join(' '), p.markdown]); });
      if (some.length) { ui.q = q; ui.sel.pages = some.length === 1 ? some[0].id : null; render(); return toast('找到 ' + some.length + ' 页相关的'); }
      ui.q = ''; ui.sel.pages = null; startPage(null, q);
    });
  }

  // ---------------------------------------------------------------- 知识图谱: the browse canvas (living-knowledge/graph/, built from tools/living-knowledge-graph/)
  // It only reads: this page sends it the data and tells it when anything changes; a double click on a node asks this page
  // to open the page (or start one, for a link not written yet), and "新增知识节点" starts a real page here.
  var graphFrame = null, holoFrame = null;
  var GVIEW_KEY = 'minest.lk.gview', HOLO_LAYOUT = 'minest.lk.holoLayout';
  // 2D first: it is the one that shows suggested links, reasons, the time slider and multi-select; 3D is the star map
  function gview() { return lsGet(GVIEW_KEY) === '3d' ? '3d' : '2d'; }
  function renderGraph() {
    var v = gview();
    var bar = document.createElement('div'); bar.className = 'lk-viewsw';
    bar.innerHTML = '<div class="lk-seg" role="group" aria-label="图谱视图"><button type="button" data-act="gview" data-v="2d" aria-pressed="' + (v === '2d') + '">2D 图谱</button>' +
      '<button type="button" data-act="gview" data-v="3d" aria-pressed="' + (v === '3d') + '">3D 全息星图</button></div>' +
      '<span class="lk-note">' + (v === '3d' ? '单指拖动旋转（甩一下会继续转）· 双指捏合缩放 · 双指拖动平移 · 轻点打开 · 双击聚焦 · 长按取出卡片 · 右下 ✋ 看全部手势' : '单击高亮相邻笔记 · 双击打开 · 虚线是待确认的关联，点连线看理由 · 下方时间轴回看历史 · 右上 ⚙ 图谱设置') + '</span>';
    main.innerHTML = ''; main.appendChild(bar);
    if (v === '3d') {
      if (!holoFrame) {
        holoFrame = document.createElement('iframe');
        holoFrame.className = 'lk-graph lk-holo'; holoFrame.title = '知识图谱 · 3D 全息星图'; holoFrame.src = '../holo-lab-2/index.html';
        holoFrame.setAttribute('allow', 'fullscreen');
      }
      main.appendChild(holoFrame); sendHolo();
    } else {
      if (!graphFrame) {
        graphFrame = document.createElement('iframe');
        graphFrame.className = 'lk-graph'; graphFrame.title = '知识图谱 · 2D 平面'; graphFrame.src = 'graph/index.html';
        graphFrame.setAttribute('allow', 'fullscreen');
      }
      main.appendChild(graphFrame); sendGraph(); fillHistory(0);
    }
  }
  /* the time slider needs the history of things written on other devices before each document carried its own index:
     their versions are read from the cloud a few at a time while the graph is open, and kept on this device */
  var fillT = null;
  function fillHistory(round) {
    if (!store || !cloudOn || !store.backfillHistory || round > 8) return;
    var st = store;
    st.backfillHistory({ max: 30 }).then(function (res) {
      if (st !== store || !res.left || res.offline || ui.tab !== 'graph') return;
      clearTimeout(fillT); fillT = setTimeout(function () { fillHistory(round + 1); }, 2500);
    }, function () {});
  }
  /* 3D: Minest's 全息操作台 2.0 · 知识星图 (holo-lab-2/), with its own hand gestures. Each page is a star, grouped by type
     (概念, 人物, 事件 … 决策), and every [[link]] or accepted relation is a bright line between two stars. It sends back
     'open' (a tap on 打开原卡) — the page opens here; edits are made here, not in the projection. */
  var TYPE_GROUP = { concept: '概念', person: '人物', event: '事件', project: '项目', topic: '主题', howto: '方法', note: '笔记' };
  function holoContent() {
    return Promise.all([store.list('page'), store.list('decision'), store.list('relation'), store.list('insight')]).then(function (r) {
      r[2] = r[2].filter(liveRel);
      // an insight the user reviewed or confirmed is a star too, tied to the nodes it rests on; drafts and rejected ones are not
      var ins = r[3].filter(function (n) { return n.status === 'Reviewed' || n.status === 'Confirmed'; });
      var have = {}; r[0].forEach(function (p) { have[p.id] = 1; }); r[1].forEach(function (d) { have[d.id] = 1; });
      // the console reads parents as a tree, so every link points from the newer page to the older one (never a cycle)
      var rank = {}; r[0].concat(r[1]).sort(function (x, y) { return (x.createdAt || 0) - (y.createdAt || 0) || (x.id < y.id ? -1 : 1); }).forEach(function (x, i) { rank[x.id] = i; });
      var parents = {};
      var add = function (a, b) {
        if (a === b || !have[a] || !have[b]) return;
        var child = rank[a] > rank[b] ? a : b, par = child === a ? b : a;
        (parents[child] = parents[child] || []).indexOf(par) < 0 && parents[child].push(par);
      };
      r[0].forEach(function (p) { (p.links || []).forEach(function (id) { add(p.id, id); }); });
      r[1].forEach(function (d) { M.parseLinks([d.requirement, d.decision].concat(d.reasons || []).join('\n')).forEach(function (l) { add(d.id, l.id); }); });
      r[2].forEach(function (x) { add(x.from, x.to); });
      var knowledge = r[0].sort(by('updatedAt')).map(function (p) {
        var claims = (p.claims || []).map(function (c) { return '· ' + c.text; }).join('\n');
        return { id: p.id, t: p.updatedAt, title: p.title, text: String(p.markdown || '').replace(/\[\[([^\]|]+)(\|[^\]]+)?\]\]/g, '$1').slice(0, 900) + (claims ? '\n\n' + claims : ''),
          tags: [], parents: parents[p.id] || [], board: TYPE_GROUP[p.type] || '笔记' };
      }).concat(r[1].map(function (d) {
        return { id: d.id, t: d.updatedAt, title: d.title, text: (STATE_NAMES[d.state] || d.state) + '\n\n' + (d.decision || d.requirement || ''), tags: [], parents: parents[d.id] || [], board: '决策' };
      })).concat(ins.map(function (n) {
        return { id: n.id, t: n.updatedAt, title: n.title, text: (INS_NAMES[n.status] || n.status) + ' · 综合得出的推断\n\n' + (n.insight || ''), tags: [],
          parents: (n.supportingNodeIds || []).filter(function (x) { return have[x]; }), board: '洞察' };
      }));
      var layout = null; try { layout = JSON.parse(lsGet(HOLO_LAYOUT) || 'null'); } catch (e) {}
      return { knowledge: knowledge, lk: true, layout: layout };
    });
  }
  function sendHolo() {
    if (!holoFrame || !holoFrame.isConnected || !holoFrame.contentWindow || !store) return;
    holoContent().then(function (data) {
      if (!data.knowledge.length) return;    // with nothing yet, the console shows its own example
      try { holoFrame.contentWindow.postMessage({ holo: 1, op: 'content', data: data }, location.origin); } catch (e) {}
    });
  }
  window.addEventListener('message', function (e) {
    if (!holoFrame || e.source !== holoFrame.contentWindow || e.origin !== location.origin) return;
    var m = e.data || {}; if (m.holo !== 1) return;
    if (m.op === 'ready') {
      // from Living Knowledge it opens straight on the star map: booted, without the console's other modes (words, rings, armor)
      try { var st = holoFrame.contentDocument.createElement('style'); st.textContent = '#modes{display:none!important}'; holoFrame.contentDocument.head.appendChild(st); } catch (x) {}
      sendHolo();
      try { holoFrame.contentWindow.postMessage({ holo: 1, op: 'boot' }, location.origin); } catch (x) {}
      return;
    }
    if (m.op === 'close') { ui.tab = 'today'; lsSet(TAB_KEY, 'today'); render(); return; }
    if (m.op === 'save' && m.layout) { lsSet(HOLO_LAYOUT, JSON.stringify(m.layout)); return; }
    var say = function (t) { try { holoFrame.contentWindow.postMessage({ holo: 1, op: 'toast', text: t }, location.origin); } catch (x) {} };
    if (m.op === 'edit') return say('请在个人知识库的知识页里编辑 · 这里只是投影');
    if (m.op === 'open' && m.kind === 'knowledge') {
      var id = String(m.id || '');
      if (!guard()) return;
      ui.edit = false; ui.draft = null; ui.dirty = false; ui.hist = null; ui.imp = null; ui.q = '';
      if (/^dc_/.test(id)) { ui.tab = 'decisions'; ui.sel.decisions = id; } else if (/^ins_/.test(id)) { ui.tab = 'insights'; ui.ins = null; ui.sel.insights = id; } else { ui.tab = 'pages'; ui.sel.pages = id; }
      render(); window.scrollTo({ top: 0, behavior: 'smooth' }); return;
    }
    if (m.op === 'open') return say('这一项在个人知识库里没有原页');
  });
  // only confirmed relations are lines in the graph and the projection; a suggested or rejected one is not a link yet
  function liveRel(r) { return M.relationStatus(r) === 'confirmed'; }
  /* The 2D graph gets everything it draws from here: pages, decisions, insights, every relation with its type, status and
     reason (a suggested one is a dashed line there, a rejected one is only kept for the time slider), and the history kept
     on this device (when each thing was created, changed, confirmed or replaced). It writes nothing itself: confirming or
     rejecting a link and starting a synthesis are asked of this page, and go through the same gate as everywhere else. */
  var graphT = null;
  function sendGraph() {
    if (!graphFrame || !graphFrame.isConnected || !graphFrame.contentWindow || !store) return;
    // many writes in a row (an import, a run of the link finder) are sent as one picture
    clearTimeout(graphT); graphT = setTimeout(sendGraphNow, 120);
  }
  function sendGraphNow() {
    if (!graphFrame || !graphFrame.isConnected || !graphFrame.contentWindow || !store) return;
    var slim = function (d) { var o = Object.assign({}, d); delete o.hist; delete o.seen; return o; };
    Promise.all([store.list('page'), store.list('decision'), store.list('source'), store.list('relation'), store.list('insight'), store.history ? store.history() : {}]).then(function (r) {
      // only what the graph draws: of a source its name, where it came from and its first words — never its whole text
      var used = {}; r[0].forEach(function (p) { (p.sourceIds || []).forEach(function (id) { used[id] = 1; }); (p.claims || []).forEach(function (c) { (c.sources || []).forEach(function (x) { used[x.sourceId] = 1; }); }); });
      r[3].forEach(function (x) { (x.evidence || []).forEach(function (e) { if (e.sourceId) used[e.sourceId] = 1; }); });
      var sources = r[2].filter(function (x) { return used[x.id]; }).map(function (x) {
        return { id: x.id, title: x.title, kind: x.kind, createdAt: x.createdAt, origin: x.origin ? { url: x.origin.url, fileName: x.origin.fileName } : undefined, text: String(x.text || '').slice(0, 160) };
      });
      try { graphFrame.contentWindow.postMessage({ type: 'lk-graph-data', data: { pages: r[0].map(slim), decisions: r[1].map(slim), sources: sources, relations: r[3].map(slim), insights: r[4].map(slim), history: r[5] } }, location.origin); } catch (e) {}
    });
  }
  window.addEventListener('message', function (e) {
    if (!graphFrame || e.source !== graphFrame.contentWindow || e.origin !== location.origin) return;
    var m = e.data || {};
    if (m.type === 'lk-graph-ready') return sendGraphNow();
    if (m.type === 'lk-link-decide') {
      var to = m.to === 'confirmed' || m.to === 'rejected' || m.to === 'suggested' ? m.to : null;
      if (to && /^rl_/.test(String(m.id || ''))) decideLink(String(m.id), to, true);
      return;
    }
    if (m.type === 'lk-synthesize') {
      if (!guard()) return;
      var picks = {}; (Array.isArray(m.ids) ? m.ids : []).slice(0, 12).forEach(function (x) { if (KY && KY.kindOf(String(x))) picks[String(x)] = true; });
      ui.edit = false; ui.draft = null; ui.dirty = false; ui.hist = null; ui.imp = null; ui.q = '';
      ui.tab = 'insights'; lsSet(TAB_KEY, 'insights'); ui.sel.insights = null;
      ui.ins = { picks: picks, mode: KY && KY.MODES[m.mode] ? m.mode : 'synthesize' };
      render(); runSynth(isLocal()); window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (m.type === 'lk-open' || m.type === 'lk-new') {
      if (!guard()) return;
      var id = String(m.id || ''), title = String(m.title || '').slice(0, 200);
      ui.edit = false; ui.draft = null; ui.dirty = false; ui.hist = null; ui.imp = null; ui.q = '';
      if (/^dc_/.test(id)) { ui.tab = 'decisions'; ui.sel.decisions = id; return render(); }
      if (/^ins_/.test(id)) { ui.tab = 'insights'; ui.ins = null; ui.sel.insights = id; return render(); }
      ui.tab = 'pages';
      store.get('page', id || M.pageId(title)).then(function (p) {
        if (p && m.type === 'lk-open') { ui.sel.pages = p.id; render(); }
        else if (p) { ui.sel.pages = p.id; render(); toast('已经有“' + p.title + '”这一页了'); }
        else { ui.sel.pages = null; startPage(null, title || id.replace(/^pg_/, '')); }
      });
    }
  });

  // ---------------------------------------------------------------- pages
  var cache = { pages: {}, sources: {} };
  function renderPages() {
    return Promise.all([store.list('page'), store.list('source'), store.list('relation'), store.list('decision'), store.list('insight')]).then(function (r) {
      var pages = r[0];
      prels = r[2]; dcache = {}; r[3].forEach(function (d) { dcache[d.id] = d; }); icache = {}; r[4].forEach(function (n) { icache[n.id] = n; });
      cache.pages = {}; pages.forEach(function (p) { cache.pages[p.id] = p; });
      cache.sources = {}; r[1].forEach(function (s) { cache.sources[s.id] = s; });
      var cur = ui.sel.pages && cache.pages[ui.sel.pages] || null;
      var items = pages.filter(function (p) { return matches(ui.q, [p.title, (p.aliases || []).join(' '), (p.tags || []).join(' '), p.markdown]); }).sort(by('updatedAt'))
        .map(function (p) { return { id: p.id, title: p.title, sub: (TYPE_NAMES[p.type] || '笔记') + (p.state ? ' · ' + (STATE_NAMES[p.state] || p.state) : '') + ' · 第 ' + p.rev + ' 版 · ' + when(p.updatedAt) + (p.lockedBy === 'user' ? ' · 🔒' : '') }; });
      var right;
      if (ui.edit && ui.draft) right = pageEditor(cur);
      else if (cur) right = pageView(cur, pages);
      else right = '<section class="lk-card lk-ed"><p class="lk-empty">选一页，或者点“新建”。<br>用 <code>[[页面名]]</code> 把页面连起来；每次保存都会留下一版，可以随时恢复。</p></section>';
      main.innerHTML = '<div class="lk-split' + (cur || ui.edit ? ' editing' : '') + '">' + sideList(items, cur && cur.id, '搜索知识页', '新建') + right + '</div>';
    });
  }
  /* what this page is tied to: the links the user confirmed, each with its kind, and the ones still waiting */
  var prels = [];
  function tiesHtml(p) {
    var mine = prels.filter(function (r) { return (r.from === p.id || r.to === p.id) && M.relationStatus(r) !== 'rejected'; });
    if (!mine.length) return '';
    var row = function (r) {
      var out = r.from === p.id, other = nodeDoc(out ? r.to : r.from), st = M.relationStatus(r), col = VW.color(other || { id: out ? r.to : r.from });
      return '<li class="' + st + '"><span class="tie-rel">' + (out ? '' : '← ') + esc(REL_NAMES[r.type] || r.type) + (out ? ' →' : '') + '</span>' +
        '<button type="button" class="tie-node" data-act="open-node" data-id="' + esc(out ? r.to : r.from) + '" style="--nc:' + col + '"><i></i>' + esc(other ? other.title : (out ? r.to : r.from)) + '</button>' +
        (r.explanation ? '<small>' + esc(r.explanation) + '</small>' : '') +
        (st === 'suggested' ? '<span class="tie-acts"><button type="button" class="lk-btn ghost" data-act="link-reject" data-id="' + esc(r.id) + '">不是</button><button type="button" class="lk-btn" data-act="link-confirm" data-id="' + esc(r.id) + '">是</button></span>' : '') + '</li>';
    };
    var ok = mine.filter(function (r) { return M.relationStatus(r) === 'confirmed'; }), wait = mine.filter(function (r) { return M.relationStatus(r) === 'suggested'; });
    return '<div class="lk-ties"><h3>关联</h3><ul>' + wait.map(row).join('') + ok.map(row).join('') + '</ul></div>';
  }
  function pageView(p, pages) {
    var back = pages.filter(function (x) { return (x.links || []).indexOf(p.id) >= 0 && x.id !== p.id; });
    return '<section class="lk-card lk-ed"><div class="lk-bar"><button type="button" class="lk-btn ghost lk-only-narrow" data-act="back">‹ 列表</button>' +
      '<span class="lk-badge">' + esc(TYPE_NAMES[p.type] || '笔记') + '</span>' + (p.state ? '<span class="lk-badge ' + esc(p.state) + '" title="这一页的状态，只有你能改；每次改变都记在时间轴里">' + esc(STATE_NAMES[p.state] || p.state) + '</span>' : '') +
      '<span class="lk-note">第 ' + p.rev + ' 版 · ' + esc(when(p.updatedAt)) + ' · ' + esc(who(p.updatedBy)) + '</span>' +
      (p.lockedBy === 'user' ? '<span class="lk-lock">🔒 已锁定：自动整理只能提建议</span>' : p.state === 'Confirmed' ? '<span class="lk-lock">🔒 已确认：AI 不能修改</span>' : '') + '<span class="sp"></span>' + ((p.claims || []).length && p.lockedBy !== 'user' && AG ? '<button type="button" class="lk-btn ghost" data-act="compose"' + (ui.composing ? ' disabled' : '') + ' title="只用这一页已接受的说法写正文；先给你草稿，保存才生效">' + (ui.composing === p.id ? '正在起草…' : isLocal() ? '用说法排出正文' : 'AI 起草正文') + '</button>' : '') +
      '<button type="button" class="lk-btn" data-act="edit">编辑</button></div>' +
      '<h2 style="margin:0">' + esc(p.title) + '</h2>' +
      ((p.aliases || []).length || (p.tags || []).length ? '<div class="lk-note">' + ((p.aliases || []).length ? '别名：' + esc(p.aliases.join('、')) + '　' : '') + ((p.tags || []).length ? '标签：' + esc(p.tags.join('、')) : '') + '</div>' : '') +
      '<div class="lk-md">' + md(p.markdown, cache.pages) + '</div>' + claimsHtml(p) + tiesHtml(p) + sourceChips(p.sourceIds) +
      '<div class="lk-links"><span>链接到这里：</span>' + (back.length ? back.map(function (b) { return '<button type="button" data-act="open" data-id="' + esc(b.id) + '">' + esc(b.title) + '</button>'; }).join('') : '<span>（还没有）</span>') + '</div>' +
      histHtml('page', p.id, p) + '</section>';
  }
  function sourceChips(ids) {
    ids = ids || [];
    if (!ids.length) return '';
    return '<div class="lk-links"><span>来源：</span>' + ids.map(function (id) {
      var s = cache.sources[id];
      return '<button type="button" data-act="open-src" data-id="' + esc(id) + '">' + esc(s ? s.title || id : id + '（这台设备上没有）') + '</button>';
    }).join('') + '</div>';
  }
  function pageEditor(cur) {
    var d = ui.draft;
    return '<section class="lk-card lk-ed"><div class="head"><input class="title" type="text" data-f="title" value="' + esc(d.title) + '" placeholder="页面标题" aria-label="页面标题"' + (cur ? '' : ' autofocus') + '></div>' +
      '<div class="lk-meta"><label>类型<select data-f="type">' + M.PAGE_TYPES.map(function (t) { return '<option value="' + t + '"' + (t === d.type ? ' selected' : '') + '>' + TYPE_NAMES[t] + '</option>'; }).join('') + '</select></label>' +
      '<label>状态<select data-f="state"><option value="">（不标状态）</option>' + M.PAGE_STATES.map(function (x) { return '<option value="' + x + '"' + (x === d.state ? ' selected' : '') + '>' + STATE_NAMES[x] + ' ' + x + '</option>'; }).join('') + '</select></label>' +
      '<label>标签（逗号分隔）<input type="text" data-f="tags" value="' + esc(d.tags) + '"></label>' +
      '<label>别名（逗号分隔）<input type="text" data-f="aliases" value="' + esc(d.aliases) + '"></label></div>' +
      (d.aiNote ? '<p class="lk-note lk-ai-note">' + esc(d.aiNote) + '</p>' : '') +
      '<textarea class="md" data-f="markdown" placeholder="用 Markdown 写；[[另一页]] 建立双向链接" aria-label="正文">' + esc(d.markdown) + '</textarea>' +
      (d.sourceIds && d.sourceIds.length ? '<p class="lk-note">这一页引用了 ' + d.sourceIds.length + ' 个来源：' + esc(d.sourceIds.map(function (id) { return (cache.sources[id] || {}).title || id; }).join('、')) + '</p>' : '') +
      '<label class="lk-check"><input type="checkbox" data-f="locked"' + (d.locked ? ' checked' : '') + '> 锁定这一页（AI 以后只能提建议，不能直接改）</label>' +
      '<div class="lk-bar">' + (cur ? '<span class="lk-note">从第 ' + d.baseRev + ' 版改起</span>' : '<span class="lk-note">' + (d.title ? 'id：' + esc(M.pageId(d.title)) : '') + '</span>') +
      '<span class="sp"></span><button type="button" class="lk-btn ghost" data-act="cancel">取消</button><button type="button" class="lk-btn" data-act="save">保存</button></div></section>';
  }
  function startPage(cur, title, extra) {
    extra = extra || {};
    ui.edit = true; ui.dirty = !!(title || extra.markdown); ui.hist = null; ui.showRev = null;
    ui.draft = cur ? { title: cur.title, type: cur.type || 'note', state: cur.state || '', tags: (cur.tags || []).join('，'), aliases: (cur.aliases || []).join('，'), markdown: cur.markdown || '', locked: cur.lockedBy === 'user', baseRev: cur.rev, sourceIds: (cur.sourceIds || []).slice() }
      : { title: title || '', type: extra.type || 'concept', state: '', tags: '', aliases: '', markdown: extra.markdown || '', locked: false, baseRev: 0, sourceIds: (extra.sourceIds || []).slice() };
    render();
  }
  function savePage() {
    var d = ui.draft, title = String(d.title || '').trim();
    if (!title) return toast('先写一个标题');
    var cur = ui.sel.pages && cache.pages[ui.sel.pages];
    var id = cur ? cur.id : M.pageId(title);
    if (!cur && cache.pages[id]) { ui.edit = false; ui.dirty = false; ui.sel.pages = id; render(); return toast('已经有这一页了（同名 = 同一页），已为你打开'); }
    var doc = Object.assign({}, cur || {}, { id: id, title: title, type: d.type, tags: words(d.tags), aliases: words(d.aliases), markdown: d.markdown, claims: (cur && cur.claims) || [] });
    delete doc.autoCompiled;
    if (d.locked) doc.lockedBy = 'user'; else delete doc.lockedBy;
    if (d.state) doc.state = d.state; else delete doc.state;
    if (d.sourceIds && d.sourceIds.length) doc.sourceIds = d.sourceIds.slice(); else delete doc.sourceIds;
    var was = (cur && cur.state) || '', why = cur ? (was !== (d.state || '') ? '状态：' + stName('page', was) + ' → ' + stName('page', d.state || '') : '编辑') : '新建';
    store.put('page', doc, { baseRev: d.baseRev, reason: why }).then(function (r) {
      if (!r.ok) return toast(r.code === 'conflict' ? '保存失败：' + r.error + '。你的文字还在编辑框里，复制后刷新再改。' : '保存失败：' + r.error);
      ui.edit = false; ui.dirty = false; ui.draft = null; ui.sel.pages = id; ui.hist = null;
      toast(r.noop ? '没有变化，不另存一版' : '已保存（第 ' + r.doc.rev + ' 版）');
      render();
    });
  }

  // ---------------------------------------------------------------- decisions
  var dcache = {}, VW = window.MinestLKViews;
  function renderDecisions() {
    return Promise.all([store.list('decision'), store.list('source'), store.history()]).then(function (r0) {
      var ds = r0[0];
      cache.sources = {}; r0[1].forEach(function (x) { cache.sources[x.id] = x; });
      dcache = {}; ds.forEach(function (d) { dcache[d.id] = d; });
      var cur = ui.sel.decisions && dcache[ui.sel.decisions] || null, fresh = ui.fresh; ui.fresh = false;
      var body = ui.edit && ui.draft ? decisionEditor(cur)
        : cur ? VW.card(cur, (r0[2].decision || {})[cur.id], { who: who, extra: sourceChips(cur.sourceIds) + histHtml('decision', cur.id, cur) }) : '';
      main.innerHTML = '<div class="dv">' + (ui.edit && ui.draft ? '' : VW.routes(ds, TM, { sel: cur && cur.id, q: ui.q, fresh: fresh })) + body + '</div>';
    });
  }
  function listHtml(a) { a = (a || []).filter(Boolean); return a.length ? '<ul>' + a.map(function (x) { return '<li>' + esc(typeof x === 'string' ? x : x.text) + '</li>'; }).join('') + '</ul>' : '<p class="lk-note">—</p>'; }
  function decisionView(d) {
    return '<section class="lk-card lk-ed"><div class="lk-bar"><button type="button" class="lk-btn ghost lk-only-narrow" data-act="back">‹ 列表</button>' +
      '<span class="lk-badge ' + esc(d.state) + '">' + esc(STATE_NAMES[d.state] || d.state) + '</span><span class="lk-note">第 ' + d.rev + ' 版 · ' + esc(when(d.updatedAt)) + '</span>' +
      (d.state === 'Confirmed' ? '<span class="lk-lock">🔒 已确认 ' + esc(when(d.confirmedAt)) + '：AI 不能修改</span>' : '') +
      '<span class="sp"></span>' + (d.state === 'Proposed' ? '<button type="button" class="lk-btn ghost" data-act="edit">编辑</button><button type="button" class="lk-btn" data-act="dec-confirm" title="标为已确认：从此只有你能改">确认这个决定</button>' : '<button type="button" class="lk-btn" data-act="edit">编辑</button>') + '</div>' +
      (d.capturedFrom && d.state === 'Proposed' ? '<p class="lk-ins-note warn">这是从 Minest AI 对话里记下来的。原话已经存为来源，不会再变；这条决定还是“提议中”，标题和文字可以先改，点“确认这个决定”后才算数。</p>' : '') +
      '<h2 style="margin:0">' + esc(d.title) + '</h2><div class="lk-md">' +
      '<h3>需求</h3><p>' + esc(d.requirement || '—') + '</p><h3>选项</h3>' + listHtml(d.options) + '<h3>决定</h3><p>' + esc(d.decision || '—') + '</p>' +
      '<h3>理由</h3>' + listHtml(d.reasons) + '<h3>还没解决的问题</h3>' + listHtml(d.openQuestions) +
      '</div>' + sourceChips(d.sourceIds) + chainHtml(d) + histHtml('decision', d.id, d) + '</section>';
  }
  /* how this decision came to be: the ones it replaced and the ones that replaced it (supersededBy), oldest first.
     The decision in force is the end of that line, when it is Confirmed — an older one is never shown as the current one. */
  function chainHtml(d) {
    var all = Object.keys(dcache).map(function (k) { return dcache[k]; }), ch = TM.chain(all, d.id);
    if (ch.items.length < 2) return ch.broken ? '<p class="lk-note">被取代：' + esc(ch.broken) + '（这台设备上没有这条决策）</p>' : '';
    var cur = ch.currentId && dcache[ch.currentId];
    return '<div class="lk-chain"><div class="lk-bar"><b>决策演变</b><span class="lk-note">' + (cur ? (cur.id === d.id ? '这一条就是现在有效的决定' : '现在有效的是“' + esc(cur.title) + '”') : '这条线上还没有已确认的现行决定') + '</span></div><ol>' +
      ch.items.map(function (it) {
        var x = it.decision, t = x.state === 'Confirmed' && x.confirmedAt ? '确认于 ' + when(x.confirmedAt) : '记于 ' + when(x.createdAt);
        return '<li class="' + (it.current ? 'now' : '') + (it.self ? ' self' : '') + '"><div class="lk-bar">' +
          (it.self ? '<b>' + esc(x.title) + '</b>' : '<button type="button" class="lk-q" data-act="open" data-id="' + esc(x.id) + '">' + esc(x.title) + '</button>') +
          '<span class="lk-badge ' + esc(x.state) + '">' + esc(STATE_NAMES[x.state] || x.state) + '</span>' + (it.current ? '<span class="lk-badge Confirmed">现在有效</span>' : '') + (it.self ? '<span class="lk-note">正在看</span>' : '') +
          '<span class="lk-note">' + esc(t) + '</span></div>' + (x.decision ? '<p>' + esc(x.decision.length > 160 ? x.decision.slice(0, 159) + '…' : x.decision) + '</p>' : '') +
          ((x.reasons || []).length ? '<p class="lk-note">理由：' + esc(x.reasons.slice(0, 2).map(function (r) { return typeof r === 'string' ? r : r.text; }).join('；')) + '</p>' : '') + '</li>';
      }).join('') + '</ol><p class="lk-note">每一条改变状态的原因，在它自己的时间轴里。这里只显示记录过的决策；没有记下来的过程不会出现。</p></div>';
  }
  function decisionEditor(cur) {
    var d = ui.draft, ta = function (f, label, rows) { return '<label class="lk-field">' + label + '<textarea data-f="' + f + '" rows="' + (rows || 3) + '">' + esc(d[f]) + '</textarea></label>'; };
    return '<section class="lk-card lk-ed"><div class="head"><input class="title" type="text" data-f="title" value="' + esc(d.title) + '" placeholder="这个决定是关于什么的" aria-label="决策标题"' + (cur ? '' : ' autofocus') + '></div>' +
      '<div class="lk-meta"><label>状态<select data-f="state">' + M.DECISION_STATES.map(function (s) { return '<option value="' + s + '"' + (s === d.state ? ' selected' : '') + '>' + STATE_NAMES[s] + ' ' + s + '</option>'; }).join('') + '</select></label>' +
      '<label>被哪个决策取代（可选；选了以后这一条会标为“已被取代”）<select data-f="supersededBy"><option value="">（没有）</option>' +
      (d.supersededBy && !dcache[d.supersededBy] ? '<option value="' + esc(d.supersededBy) + '" selected>旧记录：' + esc(d.supersededBy) + '</option>' : '') +
      Object.keys(dcache).map(function (k) { return dcache[k]; }).filter(function (x) { return !cur || x.id !== cur.id; }).sort(by('updatedAt')).map(function (x) {
        return '<option value="' + esc(x.id) + '"' + (x.id === d.supersededBy ? ' selected' : '') + '>' + esc(x.title) + '（' + esc(STATE_NAMES[x.state] || x.state) + '）</option>'; }).join('') + '</select></label></div>' +
      ta('requirement', '需求') + ta('options', '选项（每行一个）', 4) + ta('decision', '决定') + ta('reasons', '理由（每行一个）', 4) + ta('openQuestions', '还没解决的问题（每行一个）', 3) +
      '<div class="lk-bar"><span class="lk-note">' + (cur ? '从第 ' + d.baseRev + ' 版改起' : '') + '</span><span class="sp"></span><button type="button" class="lk-btn ghost" data-act="cancel">取消</button><button type="button" class="lk-btn" data-act="save">保存</button></div></section>';
  }
  function startDecision(cur) {
    ui.edit = true; ui.dirty = false; ui.hist = null; ui.showRev = null;
    ui.draft = cur ? { title: cur.title, state: cur.state, supersededBy: cur.supersededBy || '', requirement: cur.requirement || '', options: (cur.options || []).join('\n'), decision: cur.decision || '', reasons: (cur.reasons || []).join('\n'), openQuestions: (cur.openQuestions || []).join('\n'), baseRev: cur.rev }
      : { title: '', state: 'Proposed', supersededBy: '', requirement: '', options: '', decision: '', reasons: '', openQuestions: '', baseRev: 0 };
    render();
  }
  function saveDecision() {
    var d = ui.draft, title = String(d.title || '').trim();
    if (!title) return toast('先写一个标题');
    var cur = ui.sel.decisions && dcache[ui.sel.decisions];
    var id = cur ? cur.id : M.decisionId(title);
    if (!cur && dcache[id]) { ui.edit = false; ui.dirty = false; ui.sel.decisions = id; render(); return toast('已经有同名的决策了，已为你打开'); }
    var doc = Object.assign({}, cur || {}, { id: id, title: title, state: d.state, requirement: d.requirement.trim(), options: lines(d.options), decision: d.decision.trim(), reasons: lines(d.reasons), openQuestions: lines(d.openQuestions) });
    if (d.supersededBy.trim()) doc.supersededBy = d.supersededBy.trim(); else delete doc.supersededBy;
    var by2 = doc.supersededBy && dcache[doc.supersededBy], newly = by2 && (!cur || cur.supersededBy !== doc.supersededBy);
    if (by2) {
      // a decision cannot end up replacing itself through the ones that replaced it
      for (var hop = by2, n = 0; hop && n < 60; n++, hop = hop.supersededBy && dcache[hop.supersededBy]) if (hop.id === id) return toast('“' + by2.title + '”最终又被这一条取代了，不能互相取代');
      if (newly && (doc.state === 'Proposed' || doc.state === 'Confirmed')) doc.state = 'Superseded';
    }
    if (cur && cur.state === 'Confirmed' && !confirm('这是已确认的决策。确定要修改吗？（会留下新的一版）')) return;
    var why = newly ? '被“' + by2.title + '”取代' : cur ? (cur.state !== doc.state ? '状态：' + STATE_NAMES[cur.state] + ' → ' + STATE_NAMES[doc.state] : '编辑') : '新建';
    store.put('decision', doc, { baseRev: d.baseRev, reason: why }).then(function (r) {
      if (!r.ok) return toast('保存失败：' + r.error);
      ui.edit = false; ui.dirty = false; ui.draft = null; ui.sel.decisions = id; ui.hist = null;
      toast(r.noop ? '没有变化，不另存一版' : '已保存（第 ' + r.doc.rev + ' 版）'); render();
    });
  }

  // ---------------------------------------------------------------- sources: import, read (never edited)
  var KIND_NAMES = { web: '网页', note: '笔记', markdown: 'Markdown', card: 'Minest 卡片', pdf: 'PDF', chat: '对话' };
  function renderSources() {
    return Promise.all([store.list('source'), store.list('page')]).then(function (r) {
      var ss = r[0], pages = r[1], byId = {};
      ss.forEach(function (s) { byId[s.id] = s; });
      cache.sources = byId;
      var cur = !ui.imp && ui.sel.sources && byId[ui.sel.sources];
      var items = ss.filter(function (s) { return matches(ui.q, [s.title, s.text, s.origin && s.origin.url]); }).sort(by('createdAt'))
        .map(function (s) { return { id: s.id, title: s.title || s.id, sub: (KIND_NAMES[s.kind] || s.kind) + ' · ' + when(s.createdAt) + (ss.some(function (x) { return x.supersedes === s.id; }) ? ' · 有新版本' : '') }; });
      var right;
      if (ui.imp) right = importPanel();
      else if (cur) right = sourceView(cur, byId, ss, pages);
      else right = '<section class="lk-card lk-ed"><p class="lk-empty">这里是导入的原始资料：网页、笔记、Markdown、Minest 卡片。<br>原文写入后永不修改；同样的内容再导入一次不会多出一份。<br>点“导入”开始。</p></section>';
      main.innerHTML = '<div class="lk-split' + (cur || ui.imp ? ' editing' : '') + '">' + sideList(items, cur && cur.id, '搜索来源', '导入') + right + '</div>';
    });
  }
  function sourceView(s, byId, all, pages) {
    var newer = all.filter(function (x) { return x.supersedes === s.id; });
    var older = s.supersedes && byId[s.supersedes];
    var using = pages.filter(function (p) { return (p.sourceIds || []).indexOf(s.id) >= 0 || (p.claims || []).some(function (c) { return (c.sources || []).some(function (x) { return x.sourceId === s.id; }); }); });
    var o = s.origin || {}, where = [];
    if (o.url) where.push('<a href="' + esc(o.url) + '" target="_blank" rel="noopener noreferrer">' + esc(o.url.length > 70 ? o.url.slice(0, 67) + '…' : o.url) + '</a>');
    if (o.fileName) where.push('文件 ' + esc(o.fileName));
    if (o.cardRef) where.push('卡片：' + esc((o.board || '') + ' › ' + (o.list || '') + ' › ' + s.title));
    return '<section class="lk-card lk-ed"><div class="lk-bar"><button type="button" class="lk-btn ghost lk-only-narrow" data-act="back">‹ 列表</button><span class="lk-badge">' + esc(KIND_NAMES[s.kind] || s.kind) + '</span>' +
      '<span class="lk-lock">原文只读，永不修改</span><span class="sp"></span><button type="button" class="lk-btn ghost" data-act="src-page">用它新建知识页</button><button type="button" class="lk-btn" data-act="ingest-plan">' + (isLocal() ? '整理这份来源' : '让 AI 整理') + '</button></div>' +
      ingestPanel(s) +
      '<h2 style="margin:0">' + esc(s.title || s.id) + '</h2>' +
      '<div class="lk-note">' + (where.length ? where.join(' · ') + '<br>' : '') + '导入于 ' + esc(when(s.createdAt)) + ' · ' + esc(s.id) + ' · ' + Math.round(M.byteSize(s.text) / 102.4) / 10 + ' KB</div>' +
      (older ? '<div class="lk-links"><span>这是新版本，之前的：</span><button type="button" data-act="open-src" data-id="' + esc(older.id) + '">' + esc(older.title) + ' · ' + esc(when(older.createdAt)) + '</button></div>' : '') +
      (newer.length ? '<div class="lk-links"><span>⚠️ 已有更新的版本：</span>' + newer.map(function (n) { return '<button type="button" data-act="open-src" data-id="' + esc(n.id) + '">' + esc(n.title) + ' · ' + esc(when(n.createdAt)) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="lk-links"><span>引用它的知识页：</span>' + (using.length ? using.map(function (p) { return '<button type="button" data-act="open-page" data-id="' + esc(p.id) + '">' + esc(p.title) + '</button>'; }).join('') : '<span>（还没有）</span>') + '</div>' +
      '<pre style="white-space:pre-wrap;font:13px/1.6 var(--mono);margin:0;max-height:60vh;overflow:auto">' + esc(s.text) + '</pre></section>';
  }
  function importPanel() {
    var x = ui.imp, rep = x.report;
    var cardsHtml = '';
    if (x.cards) {
      var boards = {}; x.cards.forEach(function (c) { boards[c.bid] = c.board || c.bid; });
      var shown = x.cards.filter(function (c) { return (!x.bid || c.bid === x.bid) && matches(x.cq, [c.title, c.list]); });
      var picked = Object.keys(x.picked).filter(function (k) { return x.picked[k]; }).length;
      cardsHtml = !x.cards.length ? '<p class="lk-note">这台设备上没有找到 Minest 看板。先在这台设备上打开一次 Minest，或者从 Minest 里打开这一页。</p>' :
        '<div class="lk-meta"><label>看板<select data-imp="bid"><option value="">全部看板（' + x.cards.length + ' 张卡片）</option>' + Object.keys(boards).map(function (b) { return '<option value="' + esc(b) + '"' + (b === x.bid ? ' selected' : '') + '>' + esc(boards[b]) + '</option>'; }).join('') + '</select></label>' +
        '<label>搜索卡片<input type="search" data-imp="cq" value="' + esc(x.cq) + '"></label></div>' +
        '<div class="lk-cards" role="group" aria-label="卡片">' + shown.slice(0, 300).map(function (c) {
          var k = c.bid + '|' + c.cardId;
          return '<label class="lk-check"><input type="checkbox" data-card="' + esc(k) + '" aria-label="' + esc(c.title + '（' + c.list + '）') + '"' + (x.picked[k] ? ' checked' : '') + '> <span>' + esc(c.title) + ' <small class="lk-note">' + esc(c.list) + '</small></span></label>';
        }).join('') + (shown.length > 300 ? '<p class="lk-note">只显示前 300 张，请用搜索缩小范围</p>' : '') + (shown.length ? '' : '<p class="lk-note">没有符合的卡片</p>') + '</div>' +
        '<div class="lk-bar"><button type="button" class="lk-btn ghost" data-act="imp-all-shown">全选显示的</button><span class="sp"></span><button type="button" class="lk-btn" data-act="imp-cards"' + (picked ? '' : ' disabled') + '>导入所选 ' + picked + ' 张</button></div>';
    }
    return '<section class="lk-card lk-ed"><div class="lk-bar"><button type="button" class="lk-btn ghost" data-act="imp-close">‹ 返回</button><h2 style="margin:0;font-size:18px">导入原始资料</h2></div>' +
      '<p class="lk-note">只保存原文和它从哪里来，不会改动任何知识页。同样的内容再导入一次不会多出一份；同一网址或同一张卡片的新内容会另存一份，并标明它是新版本。</p>' +
      (rep ? reportHtml(rep) : '') +
      '<div class="lk-drop" id="lk-drop"><b>文件</b><span class="lk-note">.txt · .md · .html（可多选，也可以拖到这里）。从个人知识库导出的 .md 会还原成原来的页面和来源。</span>' +
      '<button type="button" class="lk-btn ghost" data-act="pick">选择文件</button><input type="file" id="lk-file" multiple hidden accept=".txt,.md,.markdown,.html,.htm,text/plain,text/markdown,text/html"></div>' +
      '<div class="lk-sub"><b>粘贴</b><div class="lk-meta"><label>标题（可不填）<input type="text" data-imp="title" value="' + esc(x.title) + '"></label><label>网址（可不填）<input type="text" inputmode="url" data-imp="url" value="' + esc(x.url) + '" placeholder="https://"></label></div>' +
      '<textarea data-imp="text" rows="6" placeholder="粘贴文字或网页内容" aria-label="粘贴的内容">' + esc(x.text) + '</textarea>' +
      '<div class="lk-bar"><span class="lk-note">现在不会去网上抓取网页：请把网页内容复制过来，或另存为 .html 再导入</span><span class="sp"></span><button type="button" class="lk-btn" data-act="imp-paste"' + (x.text.trim() ? '' : ' disabled') + '>导入粘贴的内容</button></div></div>' +
      '<div class="lk-sub"><b>Minest 卡片</b>' + (x.cards ? cardsHtml : '<div class="lk-bar"><span class="lk-note">读取这台设备上的看板（只读，不会改动卡片）</span><span class="sp"></span><button type="button" class="lk-btn ghost" data-act="imp-boards">读取看板</button></div>') + '</div></section>';
  }
  function reportHtml(r) {
    var rows = [];
    r.added.forEach(function (s) { rows.push('<li>✅ 新来源：<button type="button" data-act="open-src" data-id="' + esc(s.id) + '">' + esc(s.title) + '</button>' + (s.supersedes ? '（' + esc((cache.sources[s.supersedes] || {}).title || '旧版') + ' 的新版本）' : '') + '</li>'); });
    r.duplicates.forEach(function (d) { rows.push('<li>↺ 已经有了，没有重复保存：<button type="button" data-act="open-src" data-id="' + esc(d.source.id) + '">' + esc(d.source.title) + '</button></li>'); });
    r.pages.forEach(function (p) { rows.push('<li>' + (p.status === 'added' ? '📄 还原了知识页：' : p.status === 'unchanged' ? '📄 知识页已存在且相同：' : '📄 知识页已存在且不同，保留你现在的版本：') + '<button type="button" data-act="open-page" data-id="' + esc(p.page.id) + '">' + esc(p.page.title) + '</button></li>'); });
    (r.skipped || []).forEach(function (e) { rows.push('<li class="lk-note">— ' + esc(e) + '</li>'); });
    r.errors.forEach(function (e) { rows.push('<li style="color:var(--bad)">✕ ' + esc(e) + '</li>'); });
    return '<div class="lk-report" role="status"><b>导入结果：新增 ' + r.added.length + ' · 重复 ' + r.duplicates.length + (r.pages.length ? ' · 知识页 ' + r.pages.length : '') + (r.errors.length ? ' · 失败 ' + r.errors.length : '') + '</b><ul>' + rows.join('') + '</ul></div>';
  }
  function runImport(inputs, after) {
    if (!inputs.length) return;
    toast('导入中…');
    return IM.importAll(store, inputs, { via: 'living-knowledge' }).then(function (rep) {
      ui.imp.report = rep; if (after) after(rep);
      toast('新增 ' + rep.added.length + ' 个来源' + (rep.duplicates.length ? '，' + rep.duplicates.length + ' 个已存在' : '') + (rep.errors.length ? '，' + rep.errors.length + ' 个失败' : ''));
      return render().then(function () { var el = main.querySelector('.lk-report'); if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); } });
    }, function (e) { toast('导入失败：' + (e && e.message || e)); });
  }
  function readFiles(list) {
    var files = Array.prototype.slice.call(list || []).filter(function (f) { return /\.(txt|md|markdown|html?)$/i.test(f.name) || /^text\//.test(f.type); });
    if (!files.length) return toast('只能导入 .txt / .md / .html 文件');
    Promise.all(files.map(function (f) { return f.text().then(function (t) { return { name: f.name, content: t }; }); })).then(function (inputs) { runImport(inputs); });
  }
  // the boards: from Minest itself when this page was opened from it, else Minest's copy on this device
  function readBoards() {
    var ws = [];
    try { if (window.opener) ws.push(window.opener); } catch (e) {}
    try { if (window.parent && window.parent !== window) ws.push(window.parent); } catch (e) {}
    for (var i = 0; i < ws.length; i++) { try { var A = ws[i].MinestAI; if (A && A.boards) { var b = A.boards(); if (Array.isArray(b) && b.length) return JSON.parse(JSON.stringify(b)); } } catch (e) {} }
    try { var v = JSON.parse(localStorage.getItem(BOARDS_KEY) || 'null'); if (Array.isArray(v)) return v; } catch (e) {}
    return [];
  }

  // ---------------------------------------------------------------- conflicts (5.0: both knowledge claim conflicts & multi-device sync conflicts)
  var lastClaimConflicts = [];
  function renderConflicts() {
    return Promise.all([store.conflicts(), libData()]).then(function (res) {
      var cs = res[0], d = res[1];
      var kcfs = EG ? EG.conflicts(d) : [];
      lastClaimConflicts = kcfs;
      if (!cs.length && !kcfs.length) {
        main.innerHTML = '<section class="lk-card lk-block"><h2>没有待裁决冲突</h2><p class="lk-note">知识说法之间的数值出入、正反矛盾，以及多设备同步冲突都会汇总在这里，由你一键裁决。</p></section>';
        return;
      }
      var claimCards = kcfs.map(function (cf, idx) {
        return '<section class="lk-card lk-block"><h2>⚡ ' + esc(cf.a.title) + (cf.b.title !== cf.a.title ? ' ↔ ' + esc(cf.b.title) : '') + ' <span class="lk-badge" style="color:var(--bad)">' + esc(cf.why || '说法冲突') + '</span></h2>' +
          '<div class="lk-two"><div><b>说法 A（' + esc(cf.a.title) + '）</b><p style="margin:8px 0 0">' + esc(cf.a.text) + '</p></div><div><b>说法 B（' + esc(cf.b.title) + '）</b><p style="margin:8px 0 0">' + esc(cf.b.text) + '</p></div></div>' +
          '<div class="lk-bar"><button type="button" class="lk-btn ghost" data-act="open-node" data-id="' + esc(cf.a.pageId) + '">查看原页</button><span class="sp"></span>' +
          '<button type="button" class="lk-btn ghost" data-act="cf-resolve" data-i="' + idx + '" data-how="coexist">标为不同版本/语境并存</button>' +
          '<button type="button" class="lk-btn ghost" data-act="cf-resolve" data-i="' + idx + '" data-how="keep-b">保留右条 B</button>' +
          '<button type="button" class="lk-btn" data-act="cf-resolve" data-i="' + idx + '" data-how="keep-a">保留左条 A</button></div></section>';
      }).join('');
      var syncCards = cs.map(function (c) {
        var show = function (doc) { return !doc ? '（云端没有这一份）' : c.kind === 'page' ? '# ' + doc.title + '\n\n' + (doc.markdown || '') : c.kind === 'decision' ? M.decisionToMarkdown(doc) : JSON.stringify(doc, null, 1); };
        var title = (c.mine && c.mine.title) || (c.theirs && c.theirs.title) || c.id;
        return '<section class="lk-card lk-block"><h2>' + esc(title) + ' <span class="lk-badge">' + (c.kind === 'page' ? '多设备同步冲突 · 知识页' : c.kind === 'decision' ? '决策' : c.kind) + '</span></h2>' +
          '<p class="lk-note">你在这台设备上从第 ' + c.baseRev + ' 版改起，同时另一台设备已经保存了第 ' + ((c.theirs && c.theirs.rev) || '?') + ' 版。</p>' +
          '<div class="lk-two"><div><b>云端的（另一台设备）</b><pre>' + esc(show(c.theirs)) + '</pre></div><div><b>这台设备上的</b><pre>' + esc(show(c.mine)) + '</pre></div></div>' +
          '<div class="lk-bar"><span class="sp"></span><button type="button" class="lk-btn ghost" data-act="keep-theirs" data-kind="' + esc(c.kind) + '" data-id="' + esc(c.id) + '">保留云端的</button>' +
          '<button type="button" class="lk-btn" data-act="keep-mine" data-kind="' + esc(c.kind) + '" data-id="' + esc(c.id) + '">保留这台设备的</button></div></section>';
      }).join('');
      main.innerHTML = claimCards + syncCards;
    });
  }

  // ---------------------------------------------------------------- claims on a page
  var CLAIM_KINDS = { fact: '事实', definition: '定义', opinion: '观点', inference: '推断' };
  function claimsHtml(p) {
    var cs = p.claims || [];
    if (!cs.length) return '';
    var byId = {}; cs.forEach(function (c) { byId[c.id] = c; });
    return '<div class="lk-claims"><b>关键说法</b><ol>' + cs.map(function (c) {
      var srcs = (c.sources || []).map(function (s) {
        var src = cache.sources[s.sourceId];
        return '<button type="button" class="lk-q" data-act="open-src" data-id="' + esc(s.sourceId) + '" title="' + esc(s.quote || '') + '">' + esc(src ? src.title : '来源') + (s.quote ? '：“' + esc(s.quote.length > 60 ? s.quote.slice(0, 58) + '…' : s.quote) + '”' : '') + '</button>';
      }).join('');
      var against = (c.conflictsWith || []).map(function (id) { return byId[id]; }).filter(Boolean);
      return '<li id="claim-' + esc(c.id) + '"><span>' + esc(c.text) + '</span> <span class="lk-badge">' + esc(CLAIM_KINDS[c.kind] || c.kind || '') + '</span>' +
        (c.origin === 'ai_inferred' ? ' <span class="lk-badge ai">AI 推断 · 无出处</span>' : '') + (c.confidence != null ? ' <span class="lk-note">把握 ' + Math.round(c.confidence * 100) + '%</span>' : '') +
        (against.length ? '<div class="lk-conf">⚠️ 与这条说法矛盾：' + against.map(function (x) { return '“' + esc(x.text) + '”'; }).join('；') + '</div>' : '') +
        (srcs ? '<div class="lk-srcs">' + srcs + '</div>' : '') + '</li>';
    }).join('') + '</ol></div>';
  }

  // ---------------------------------------------------------------- AI: organise a source (M3)
  var AG = window.MinestLKAgent;
  function aiBase() {
    var o = lsGet('minest_lk_endpoint'); if (o) return o;                       // a test server, set by hand
    var e = lsGet('minest_ai_chat_endpoint');
    if (e && /\/ai-chat(-stream)?$/.test(e)) return e.replace(/ai-chat(-stream)?$/, '');
    if (location.hostname === 'minest-app.vercel.app') return '/api/minest/';
    return 'https://minest-app.vercel.app/api/minest/';
  }
  // the same way into Minest AI as the rest of Minest: this device's Minest token, else the Google sign-in
  function aiHeaders() {
    var t = lsGet('minest_ai_token');
    if (t) return { 'X-Minest-Token': t };
    if (user && user.getIdToken) return user.getIdToken().then(function (id) { return { 'X-Minest-Id-Token': id }; });
    return {};
  }
  var transport = AG ? AG.httpTransport({ base: aiBase(), headers: aiHeaders }) : null;

  // ---------------------------------------------------------------- 问 AI (M4): an answer from the library, every point with its pages
  var CONF_NAMES = { high: ['hi', '把握高'], medium: ['mid', '把握中等'], low: ['lo', '把握低'], none: ['lo', '知识库里没有'] };
  function askAI(q) {
    q = String(q || '').trim();
    if (!q) return toast('先写下你的问题');
    if (!AG || !store) return;
    if (ui.qa && ui.qa.ctl) try { ui.qa.ctl.abort(); } catch (e) {}
    var qa = ui.qa = { q: q, state: 'loading', ctl: typeof AbortController !== 'undefined' ? new AbortController() : null };
    paintAnswer();
    AG.ask(store, q, agentOpts({ signal: qa.ctl && qa.ctl.signal, history: ui.qaHist.slice(-4) })).then(function (a) {
      if (ui.qa !== qa) return;
      qa.state = 'done'; qa.a = a;
      if (a.status === 'answered' && a.summary) ui.qaHist.push({ q: q, a: a.summary });
      paintAnswer();
    }, function (e) {
      if (ui.qa !== qa) return;
      if (e && e.name === 'AbortError') { ui.qa = null; return paintAnswer(); }
      qa.state = e && e.code === 'ai-not-allowed' ? 'need-perm' : 'error'; qa.err = (e && e.message) || String(e);
      paintAnswer();
    });
  }
  function paintAnswer() {
    var el = $('lk-answer'), qa = ui.qa;
    if (!el) return;
    if (!qa) { el.hidden = true; el.innerHTML = ''; return; }
    var body;
    if (qa.state === 'loading') body = '<p class="lk-ans-wait" role="status">' + (isLocal() ? '正在你的知识库里找相关的说法…' : '正在你的知识库里找相关的页面，再请 AI 只根据它们回答…') + '</p><div class="lk-bar"><span class="sp"></span><button type="button" class="lk-btn ghost" data-ans="stop">停止</button></div>';
    else if (qa.state === 'need-perm') body = '<p class="lk-ans-sum">还没有允许把知识库内容发给 Minest AI。</p><p class="lk-note">打开后，提问时只会发送和问题相关的那几页的标题、摘要和说法。</p><div class="lk-bar"><span class="sp"></span><button type="button" class="lk-btn" data-ans="perms">去“权限”打开</button></div>';
    else if (qa.state === 'error') body = '<p class="lk-ans-sum" style="color:var(--bad)">没有回答成功：' + esc(qa.err) + '</p><div class="lk-bar"><span class="sp"></span><button type="button" class="lk-btn" data-ans="ask" data-q="' + esc(qa.q) + '">再试一次</button></div>';
    else {
      var a = qa.a;
      if (a.status === 'nothing') body = '<p class="lk-ans-sum">知识库里还没有和这个问题相关的内容。</p><p class="lk-note">' + (a.engine === 'local' ? '本机检索是按字面找词的：它不会翻译，也不认识同义词。换一个原文里出现过的词试试，或者先导入一份资料。' : '没有向 AI 发送任何东西。可以先导入一份资料，或者自己写一页。') + '</p>' +
        '<div class="lk-bar"><span class="sp"></span><button type="button" class="lk-btn ghost" data-ans="import">去导入来源</button>' + (a.suggestPage ? '<button type="button" class="lk-btn" data-ans="new" data-title="' + esc(a.suggestPage) + '">新建「' + esc(a.suggestPage) + '」</button>' : '') + '</div>';
      else {
        var conf = CONF_NAMES[a.confidence] || CONF_NAMES.low;
        body = (a.summary ? '<p class="lk-ans-sum">' + esc(a.summary) + '</p>' : '') +
          (a.points.length ? '<ol class="lk-ans-pts">' + a.points.map(function (p) {
            var refs = (p.pageIds || []).filter(function (id) { return a.titles[id]; }).map(function (id) {
              var mine = (p.claimIds || []).filter(function (c) { return a.claims[c] && a.claims[c].pageId === id; }).map(function (c) { return a.claims[c].text; });
              return '<button type="button" data-ans="page" data-id="' + esc(id) + '" title="' + esc(mine.join('\n') || '打开这一页') + '">' + esc(a.titles[id]) + '</button>';
            }).join('') + (p.decisionIds || []).filter(function (id) { return a.decisions[id]; }).map(function (id) { return '<button type="button" data-ans="decision" data-id="' + esc(id) + '">决策 · ' + esc(a.decisions[id]) + '</button>'; }).join('');
            return '<li' + (p.grounded ? '' : ' class="inf"') + '>' + esc(p.text) + '<div class="refs">' + (p.grounded ? '<span>依据</span>' + refs : '<span class="inf-tag">AI 推断</span><span>知识库里没有这一点的出处</span>') + '</div></li>';
          }).join('') + '</ol>' : '') +
          (a.gaps.length ? '<div class="lk-ans-more"><span>还缺：</span>' + a.gaps.map(function (g) { return '<i>' + esc(g) + '</i>'; }).join('') + '</div>' : '') +
          (a.followups.length ? '<div class="lk-ans-more"><span>接着问：</span>' + a.followups.map(function (f) { return '<button type="button" data-ans="ask" data-q="' + esc(f) + '">' + esc(f) + '</button>'; }).join('') + '</div>' : '') +
          '<p class="lk-ans-meta"><span class="' + conf[0] + '">' + conf[1] + '</span> · ' + (a.engine === 'local' ? '在这台设备上查了 ' : '发送了 ') + a.sent.pages + ' 页、' + a.sent.claims + ' 条说法' + (a.sent.decisions ? '、' + a.sent.decisions + ' 个决策' : '') + (a.engine === 'local' ? ' · 没有联网 · 每一点都是知识库里的原话' : '') +
          (a.usage ? ' · 约 ' + (a.usage.input + a.usage.output) + ' token' : '') + ' · 回答不会自动写入知识库</p>' +
          '<div class="lk-bar"><span class="sp"></span>' + (a.suggestPage && !cache.pages[M.pageId(a.suggestPage)] ? '<button type="button" class="lk-btn ghost" data-ans="new" data-title="' + esc(a.suggestPage) + '">新建「' + esc(a.suggestPage) + '」</button>' : '') +
          '<button type="button" class="lk-btn" data-ans="save">存成一页笔记</button></div>';
      }
    }
    el.innerHTML = '<div class="lk-ans-h"><span class="lk-badge">' + (qa.a && qa.a.engine === 'local' || (!qa.a && isLocal()) ? '本机检索' : '问 AI') + '</span><b>' + esc(qa.q) + '</b><button type="button" class="lk-ans-x" data-ans="close" aria-label="关闭回答">×</button></div>' + body;
    el.hidden = false;
  }
  function openPage(id) {
    ui.tab = 'pages'; lsSet(TAB_KEY, 'pages'); ui.sel.pages = id; ui.edit = false; ui.draft = null; ui.dirty = false; ui.hist = null; ui.imp = null; ui.q = '';
    return render();
  }
  function composePage() {
    var pg = cache.pages[ui.sel.pages];
    if (!pg || ui.composing || !AG) return;
    ui.composing = pg.id; render();
    AG.compose(store, pg.id, agentOpts()).then(function (d) {
      ui.composing = null;
      if (ui.tab !== 'pages' || ui.sel.pages !== d.pageId || ui.edit) { toast('草稿写好了，但你已经离开那一页；回到那一页再点一次'); return render(); }
      return store.get('page', d.pageId).then(function (cur) {
        startPage(cur);
        ui.draft.markdown = d.markdown; ui.dirty = true;
        ui.draft.aiNote = (isLocal() ? '本机草稿（只是把说法按类型排好，没有改写）' : 'AI 草稿') + '：用了这一页 ' + d.usedClaimIds.length + ' 条已接受的说法' + (d.unusedClaims ? '，' + d.unusedClaims + ' 条没用上' : '') + (d.leftOut ? '（' + d.leftOut + '）' : '') + '。请读一遍再保存；保存后成为新的一版，取消则什么都不变。';
        render();
      });
    }, function (e) {
      ui.composing = null;
      toast('没有起草成功：' + ((e && e.message) || e));
      if (e && e.code === 'ai-not-allowed') setTab('perms'); else render();
    });
  }
  // the numbers Minest's Knowledge page shows next to its own views (same origin only)
  function stats() {
    if (!store) return Promise.resolve(null);
    return Promise.all([store.list('page'), store.list('source'), store.list('decision'), store.list('run')]).then(function (r) {
      return { pages: r[0].length, claims: r[0].reduce(function (n, p) { return n + (p.claims || []).length; }, 0), sources: r[1].length, decisions: r[2].length,
        pending: AG ? AG.pendingCount(r[3]) : 0, conflicts: r[0].reduce(function (n, p) { return n + (p.claims || []).filter(function (c) { return (c.conflictsWith || []).length; }).length; }, 0),
        signedIn: !!user, tab: ui.tab };
    });
  }
  var statsT = null;
  function postStats() {
    if (!EMBED || window.parent === window) return;
    clearTimeout(statsT);
    statsT = setTimeout(function () { stats().then(function (st) { if (st) try { window.parent.postMessage({ type: 'lk-stats', stats: st }, location.origin); } catch (e) {} }); }, 120);
  }
  function ingestPanel(s) {
    var g = ui.ingest;
    if (!g || g.sourceId !== s.id) return '';
    if (g.local) return localPanel(g);
    var body;
    if (!g.perms.allowAI) body = '<p>还没有允许把来源文字发给 Minest AI。</p><div class="lk-bar"><span class="sp"></span><button type="button" class="lk-btn ghost" data-act="ingest-cancel">取消</button><button type="button" class="lk-btn" data-act="go-perms">去“权限”打开</button></div>';
    else if (g.running) body = '<p role="status">正在整理：第 ' + Math.min((g.progress ? g.progress.done : 0) + 1, g.est.allowed) + ' / ' + g.est.allowed + ' 段…</p><div class="lk-bar"><span class="lk-note">停止后，已经整理好的部分仍会留给你审核</span><span class="sp"></span><button type="button" class="lk-btn danger" data-act="ingest-stop">停止</button></div>';
    else if (g.result) {
      var r = g.result, n = AG.pendingCount([r]);
      body = '<p role="status">' + (r.status === 'review' ? '整理好了：有 ' + n + ' 条建议等你审核。' : r.status === 'empty' ? '没有新的内容：这份来源里的说法知识页里都已经有了。' : '没有整理成功。') +
        (r.limited ? ' 这次按上限只发了 ' + r.used.calls + ' 段，后面的没有整理。' : '') + (r.stopped ? ' 你中途停止了。' : '') + '</p>' +
        (r.errors && r.errors.length ? '<p class="lk-note" style="color:var(--bad)">' + r.errors.map(esc).join('<br>') + '</p>' : '') +
        '<div class="lk-bar"><span class="lk-note">发送了 ' + r.used.calls + ' 段' + (r.used.input ? ' · 约 ' + (r.used.input + r.used.output) + ' token' : '') + '</span><span class="sp"></span><button type="button" class="lk-btn ghost" data-act="ingest-cancel">关闭</button>' +
        (r.status === 'review' ? '<button type="button" class="lk-btn" data-act="open-run" data-id="' + esc(r.id) + '">去审核</button>' : '') + '</div>';
    } else body = '<p>会把这份来源分成 <b>' + g.est.calls + '</b> 段发给 Minest AI' + (g.est.over ? '，按你设的上限这次只发前 <b>' + g.est.allowed + '</b> 段' : '') + '，大约用 ' + g.est.approxTokens.toLocaleString() + ' token。</p>' +
      '<p class="lk-note">一起发送的还有知识页的标题和已有说法（用来找重复和矛盾）。AI 只提建议，什么都不会直接写入。</p>' +
      '<div class="lk-bar"><span class="sp"></span><button type="button" class="lk-btn ghost" data-act="ingest-cancel">取消</button><button type="button" class="lk-btn" data-act="ingest-start">开始整理（发送 ' + g.est.allowed + ' 段）</button></div>';
    return '<div class="lk-report lk-ingest"><b>让 AI 整理这份来源</b>' + body + '</div>';
  }
  function startIngest() {
    var g = ui.ingest; if (!g || g.running) return;
    g.running = true; g.ctl = typeof AbortController !== 'undefined' ? new AbortController() : null; g.progress = null; g.traces = []; g.result = null; clearTimeout(g.timer); render();
    AG.ingest(store, agentOpts({ sourceIds: [g.sourceId], signal: g.ctl && g.ctl.signal, onProgress: function (p) { g.progress = p; if (ui.tab === 'sources' && !g.local) render(); } }, !!g.local))
      .then(function (run) {
        g.running = false; g.result = run;
        if (!g.local) toast(run.status === 'review' ? '整理好了，去“审核”看看' : run.status === 'empty' ? '没有新的内容' : '没有整理成功');
        return render().then(function () { if (g.local && g.traces.length && ui.ingest === g) vizPlay(g, 0); });
      },
        function (e) { g.running = false; toast('没有开始：' + (e && e.message || e)); if (e && e.code === 'ai-not-allowed') g.perms.allowAI = false; render(); });
  }

  // ---------------------------------------------------------------- the on-device engine, and the picture of each of its steps
  var L = window.MinestLKLocal, DEMO = window.MinestLKDemo, ENGINE_KEY = 'minest.lk.engine';
  function isLocal() { return !!L && lsGet(ENGINE_KEY) !== 'cloud'; }
  var localTransport = L ? L.transport({ onTrace: function (t) { if (ui.ingest && ui.ingest.traces) ui.ingest.traces.push(t); } }) : null;
  function agentOpts(o, local) { o = o || {}; o.local = local == null ? isLocal() : !!local; o.transport = o.local ? localTransport : transport; return o; }
  var STAGES = ['切分句子', '数词频', '找概念', '句子排序', '选出说法', '连成关系', '比对出建议'];
  var KIND_CC = { fact: 'var(--c2)', definition: 'var(--c1)', opinion: 'var(--c4)' };
  function wordsRe(forms) {
    var latin = [], cjk = [];
    forms.slice().sort(function (a, b) { return b.length - a.length; }).forEach(function (f) {
      var e = f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
      if (/[\u3400-\u9fff]/.test(f)) cjk.push(e); else latin.push(e);
    });
    var parts = [];
    if (latin.length) parts.push('\\b(?:' + latin.join('|') + ')\\b');
    if (cjk.length) parts.push('(?:' + cjk.join('|') + ')');
    return parts.length ? new RegExp(parts.join('|'), 'gi') : null;
  }
  function vizText(src, t, stage) {
    var text = src.text, out = [], at = t.offset, re = null;
    var scores = t.sentences.map(function (s) { return s.score; }), max = Math.max.apply(null, scores.concat([0.001])), min = Math.min.apply(null, scores.concat([max]));
    if (stage === 1) re = wordsRe(t.terms.slice(0, 12).reduce(function (l, x) { return l.concat(x.forms); }, []));
    if (stage === 2) re = wordsRe(t.concepts.reduce(function (l, c) { return l.concat(c.forms); }, []));
    t.sentences.forEach(function (s, i) {
      if (s.start > at) out.push(esc(text.slice(at, s.start)));
      var body = esc(text.slice(s.start, s.end)), cls = 's', style = '';
      if (re) body = body.replace(re, '<mark>$&</mark>');
      if (stage === 0) { body = '<sup>' + (i + 1) + '</sup>' + body; cls += i % 2 ? ' odd' : ' even'; }
      if (stage === 3) { cls += ' heat'; style = '--h:' + Math.round((s.score - min) / (max - min || 1) * 100) + '%'; }
      if (stage === 4 || stage === 6) { cls += s.pick ? ' pick' : ' dim'; if (s.pick) style = '--k:' + (KIND_CC[s.kind] || 'var(--c2)'); }
      if (stage === 5) cls += s.rel ? ' rel' : ' dim';
      out.push('<span class="' + cls + '"' + (style ? ' style="' + style + '"' : '') + '>' + body + '</span>');
      at = s.end;
    });
    out.push(esc(text.slice(at, t.offset + t.length)));
    return out.join('');
  }
  function vizGraph(t) {
    var W = 460, H = 260, cx = W / 2, cy = H / 2, ns = t.concepts, pos = {};
    var max = Math.max.apply(null, ns.map(function (c) { return c.weight; }).concat([1]));
    ns.forEach(function (c, i) { var a = -Math.PI / 2 + i * 2 * Math.PI / ns.length; pos[c.title] = { x: cx + 112 * Math.cos(a), y: cy + 92 * Math.sin(a), c: Math.cos(a), r: 5 + 7 * c.weight / max }; });
    var lines = t.relations.filter(function (r) { return pos[r.from] && pos[r.to]; }).map(function (r) {
      var a = pos[r.from], b = pos[r.to];
      return '<line x1="' + a.x.toFixed(1) + '" y1="' + a.y.toFixed(1) + '" x2="' + b.x.toFixed(1) + '" y2="' + b.y.toFixed(1) + '" stroke-width="' + Math.min(5, r.n + 0.5) + '"' + (r.type === 'related' ? '' : ' class="strong"') + '/>';
    }).join('');
    var dots = ns.map(function (c) {
      var p = pos[c.title], side = p.c > 0.3 ? 'start' : p.c < -0.3 ? 'end' : 'middle';
      var tx = p.x + (side === 'start' ? p.r + 5 : side === 'end' ? -p.r - 5 : 0), ty = p.y + (side === 'middle' ? (p.y < cy ? -p.r - 6 : p.r + 14) : 4);
      return '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + p.r.toFixed(1) + '"/><text x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '" text-anchor="' + side + '">' + esc(c.title.length > 20 ? c.title.slice(0, 19) + '…' : c.title) + '</text>';
    }).join('');
    return '<svg class="lk-viz-graph" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(ns.length + ' 个概念，' + t.relations.length + ' 条关系') + '">' + lines + dots + '</svg>';
  }
  function vizSide(g, src, t, stage) {
    var short = function (s, n) { s = String(s).replace(/\s+/g, ' '); return esc(s.length > n ? s.slice(0, n - 1) + '…' : s); };
    if (stage === 0) return '<div class="lk-viz-nums"><div><b>' + src.text.length.toLocaleString() + '</b><span>字</span></div><div><b>' + g.traces.length + '</b><span>段</span></div><div><b>' + t.sentences.length + '</b><span>句</span></div></div>' +
      '<p class="lk-note">按句号、分号、换行把原文切成句子，并记下每一句在原文里的位置。后面每一条说法的出处，就是这个位置。</p>';
    if (stage === 1) {
      var top = t.terms.slice(0, 12), mx = top.length ? top[0].count : 1;
      return '<ul class="lk-bars">' + top.map(function (x) { return '<li><span>' + esc(x.term) + '</span><i style="--w:' + Math.round(x.count / mx * 100) + '%"></i><b>' + x.count + '</b></li>'; }).join('') + '</ul>' +
        '<p class="lk-note">一共 ' + t.tokens + ' 个词，其中 ' + t.stops + ' 个虚词（the、of、的…）不计。同一个词的单数、复数算在一起。</p>';
    }
    if (stage === 2) {
      var mw = Math.max.apply(null, t.concepts.map(function (c) { return c.weight; }).concat([1]));
      return '<div class="lk-cons">' + t.concepts.map(function (c) { return '<span class="lk-con" style="--z:' + (13 + 9 * c.weight / mw).toFixed(1) + 'px">' + esc(c.title) + '<small>×' + c.count + (c.isNew ? '' : ' · 已有页面') + '</small></span>'; }).join('') + '</div>' +
        '<p class="lk-note">反复出现的词，和连在一起的大写专名，成为概念；出现越多越大。每个概念对应一页知识页。</p>';
    }
    if (stage === 3) {
      var best = t.sentences.map(function (s, i) { return { s: s, i: i }; }).sort(function (a, b) { return b.s.score - a.s.score; }).slice(0, 5), ms = best.length ? best[0].s.score : 1;
      return '<ol class="lk-rankl">' + best.map(function (x) { return '<li><i style="--w:' + Math.round(x.s.score / ms * 100) + '%"></i><span><b>第 ' + (x.i + 1) + ' 句</b> ' + short(src.text.slice(x.s.start, x.s.end), 96) + '</span></li>'; }).join('') + '</ol>' +
        '<p class="lk-note">TextRank：和越多别的句子用词相近的句子，越靠近全文的中心；提到的概念越重要，分数也越高。原文里颜色越深，分数越高。</p>';
    }
    if (stage === 4) return '<ul class="lk-cl">' + t.claims.map(function (c) {
        return '<li style="--k:' + (KIND_CC[c.kind] || 'var(--c2)') + '"><span><span class="lk-badge">' + esc(CLAIM_KINDS[c.kind] || c.kind) + '</span> ' + short(c.text, 110) + '</span><small>→ ' + esc(c.page) + ' · 把握 ' + Math.round(c.confidence * 100) + '%</small></li>';
      }).join('') + '</ul><p class="lk-note">排在前面的句子原封不动地成为说法，挂到它提到的概念上。类型只看句式（we hold、should → 观点；is a → 定义），不是理解出来的。' +
      (t.skipped.short + t.skipped.noConcept ? '另有 ' + t.skipped.short + ' 句太短、' + t.skipped.noConcept + ' 句没有提到任何概念，没有选。' : '') + '</p>';
    if (stage === 5) return vizGraph(t) + '<p class="lk-note">两个概念出现在同一句里，就连一条线；同句的次数越多线越粗。' + (t.relations.some(function (r) { return r.type !== 'related'; }) ? '深色的线是句子里有“来自 / 属于”这类字眼的关系。' : '') + '</p>';
    var r = g.result, n = { claim: 0, support: 0, relation: 0, page: 0 }, conflicts = 0, found = g.traces.reduce(function (k, x) { return k + x.claims.length; }, 0);
    r.proposals.forEach(function (p) { p.items.forEach(function (it) { n[it.type]++; if (it.conflict) conflicts++; }); });
    var fresh = r.proposals.filter(function (p) { return p.isNew; }).length;
    return '<div class="lk-viz-nums"><div><b>' + fresh + '</b><span>新页面</span></div><div><b>' + n.claim + '</b><span>新说法</span></div><div><b>' + n.relation + '</b><span>关系</span></div></div>' +
      '<p class="lk-note">和知识库里已有的内容比对：' + Math.max(0, found - n.claim - n.support) + ' 条已经有了，不重复提出' + (n.support ? '；' + n.support + ' 条只是给已有说法补充出处' : '') + (conflicts ? '；' + conflicts + ' 条和已有说法矛盾，会标出来' : '') + '。</p>' +
      '<p class="lk-note">这些只是建议。去“审核”里勾选，接受的才会写进知识页，并留下版本。</p>' +
      (AG.pendingCount([r]) ? '<div class="lk-bar"><span class="sp"></span><button type="button" class="lk-btn" data-act="open-run" data-id="' + esc(r.id) + '">去审核 ' + AG.pendingCount([r]) + ' 条建议</button></div>' : '');
  }
  function vizHtml(g) {
    var src = cache.sources[g.sourceId];
    if (!src || !g.traces || !g.traces.length) return '';
    var pi = Math.min(g.piece || 0, g.traces.length - 1), t = g.traces[pi], stage = Math.max(0, Math.min(STAGES.length - 1, g.stage || 0));
    return '<div class="lk-viz" id="lk-viz"><ol class="lk-steps" aria-label="整理的步骤">' + STAGES.map(function (name, i) {
        return '<li><button type="button" data-act="viz-stage" data-i="' + i + '"' + (i === stage ? ' aria-current="step"' : '') + (i < stage ? ' class="past"' : '') + '><b>' + (i + 1) + '</b>' + name + '</button></li>';
      }).join('') + '</ol>' +
      '<div class="lk-viz-body"><div class="lk-viz-text st' + stage + '" tabindex="0" aria-label="原文">' + vizText(src, t, stage) + '</div><div class="lk-viz-side" aria-live="polite"><h3>' + (stage + 1) + ' · ' + STAGES[stage] + '</h3>' + vizSide(g, src, t, stage) + '</div></div>' +
      '<div class="lk-bar">' + (g.traces.length > 1 ? '<button type="button" class="lk-btn ghost" data-act="viz-piece" data-d="-1"' + (pi ? '' : ' disabled') + '>‹</button><span class="lk-note">第 ' + (pi + 1) + ' / ' + g.traces.length + ' 段</span><button type="button" class="lk-btn ghost" data-act="viz-piece" data-d="1"' + (pi < g.traces.length - 1 ? '' : ' disabled') + '>›</button>' : '') +
      '<span class="sp"></span><button type="button" class="lk-btn ghost" data-act="viz-play">' + (g.playing ? '暂停' : '重播') + '</button><button type="button" class="lk-btn ghost" data-act="viz-stage" data-i="' + (stage - 1) + '"' + (stage ? '' : ' disabled') + '>上一步</button><button type="button" class="lk-btn ghost" data-act="viz-stage" data-i="' + (stage + 1) + '"' + (stage < STAGES.length - 1 ? '' : ' disabled') + '>下一步</button></div></div>';
  }
  function paintViz() { var el = $('lk-viz'), g = ui.ingest; if (el && g) el.outerHTML = vizHtml(g); }
  function vizPlay(g, from) {
    clearTimeout(g.timer); g.stage = from || 0; g.playing = true;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { g.stage = STAGES.length - 1; g.playing = false; return paintViz(); }
    paintViz();
    (function tick() {
      g.timer = setTimeout(function () {
        if (ui.ingest !== g || !g.playing) return;
        if (g.stage >= STAGES.length - 1) { g.playing = false; return paintViz(); }
        g.stage++; paintViz(); tick();
      }, 1700);
    })();
  }
  function localPanel(g) {
    var body;
    if (g.running) body = '<p role="status">正在这台设备上整理…</p>';
    else if (g.result) {
      var r = g.result, n = AG.pendingCount([r]);
      body = '<p role="status">' + (r.status === 'review' ? '整理好了：有 ' + n + ' 条建议等你审核。下面是它一步一步怎么得出来的。' : r.status === 'empty' ? '没有新的内容：这份来源里的说法知识页里都已经有了。' : '没有整理成功。') + '</p>' +
        (r.errors && r.errors.length ? '<p class="lk-note" style="color:var(--bad)">' + r.errors.map(esc).join('<br>') + '</p>' : '') +
        '<div class="lk-bar"><span class="lk-note">全部在这台设备上完成 · 没有联网 · 同一份原文每次结果相同</span><span class="sp"></span><button type="button" class="lk-btn ghost" data-act="ingest-cancel">关闭</button>' +
        (r.status === 'review' ? '<button type="button" class="lk-btn" data-act="open-run" data-id="' + esc(r.id) + '">去审核</button>' : '') + '</div>';
    } else body = '<p>在这台设备上用算法整理这份来源（' + g.est.chars.toLocaleString() + ' 字，' + g.est.calls + ' 段）：' + STAGES.slice(0, 6).join(' → ') + '。</p>' +
      '<p class="lk-note">不联网，不调用 AI，不发送任何内容。它只会挑选和整理原文里已有的句子，不会改写，也不会推断；每一条都要你在“审核”里接受才会写入。</p>' +
      '<div class="lk-bar"><span class="sp"></span><button type="button" class="lk-btn ghost" data-act="ingest-cancel">取消</button><button type="button" class="lk-btn" data-act="ingest-start">开始整理</button></div>';
    return '<div class="lk-report lk-ingest"><b>本机整理这份来源</b>' + body + '</div>' + (g.result ? vizHtml(g) : '');
  }
  // the walk-through: the example source in, organised on the device, every step drawn
  function runDemo() {
    if (!DEMO || !L || !guard()) return;
    IM.importAll(store, [{ text: DEMO.text, title: DEMO.title, url: DEMO.url }], { via: 'living-knowledge' }).then(function (rep) {
      var s = rep.added[0] || (rep.duplicates[0] && rep.duplicates[0].source);
      if (!s) return toast('示例没有导入成功' + (rep.errors[0] ? '：' + rep.errors[0] : ''));
      ui.tab = 'sources'; lsSet(TAB_KEY, 'sources'); ui.sel.sources = s.id; ui.imp = null; ui.edit = false; ui.draft = null; ui.dirty = false; ui.q = '';
      return store.permissions().then(function (perms) {
        ui.ingest = { sourceId: s.id, perms: perms, est: AG.estimate([s], perms), local: true };
        return render();
      }).then(function () { window.scrollTo(0, 0); startIngest(); });
    }, function (e) { toast('示例没有导入成功：' + (e && e.message || e)); });
  }

  // ---------------------------------------------------------------- review: what was proposed
  var ITEM_NAMES = { claim: '新说法', support: '为已有说法补充出处', relation: '关系', page: '新页面' };
  var REL_NAMES = { related: '相关', part_of: '是…的一部分', person_event: '人物—事件', project_decision: '项目—决策', topic_point: '主题—要点', supports: '支持', contradicts: '反驳', derived_from: '来自', applied_to: '应用于', evolved_from: '演变自' };
  function paintReviewCount() {
    if (!store || !AG) return;
    Promise.all([store.list('run'), store.list('relation'), store.conflicts(), libData()]).then(function (r) {
      var n = AG.pendingCount(r[0]) + (KL ? KL.pendingCount(r[1]) : 0), b = $('lk-rcount');
      b.hidden = !n; b.textContent = n;
      var cfN = (r[2] ? r[2].length : 0) + (EG ? EG.conflicts(r[3]).length : 0), c = $('lk-ccount');
      if (c) { c.hidden = !cfN; c.textContent = cfN || ''; }
    });
  }
  function defaultChoice(it) {
    if (it.type === 'claim') return it.claim.origin === 'verified';
    if (it.type === 'relation') return it.relation.origin === 'verified';
    return true;
  }
  function renderReview() {
    return Promise.all([store.list('run'), store.list('source'), store.list('page'), store.list('relation'), store.list('decision'), store.list('insight')]).then(function (r) {
      var rels = r[3], waiting = KL ? KL.pendingCount(rels) : 0;
      dcache = {}; r[4].forEach(function (d) { dcache[d.id] = d; });
      icache = {}; r[5].forEach(function (n) { icache[n.id] = n; });
      var runs = r[0].sort(function (a, b) { return (b.startedAt || 0) - (a.startedAt || 0); });
      cache.sources = {}; r[1].forEach(function (s) { cache.sources[s.id] = s; });
      cache.pages = {}; r[2].forEach(function (p) { cache.pages[p.id] = p; });
      // ui.run: null = not chosen yet (the first one with something to review opens), '' = the list on purpose
      var cur = ui.run && ui.run !== 'links' ? runs.filter(function (x) { return x.id === ui.run; })[0] || null : ui.run === null ? runs.filter(function (x) { return AG.pendingCount([x]); })[0] || null : null;
      if (cur && ui.run !== cur.id) { ui.run = cur.id; ui.choice = {}; }
      if (ui.run === null && !cur && waiting) ui.run = 'links';
      var links = KL && ui.run === 'links';
      var items = runs.filter(function (x) { return matches(ui.q, [x.scope.sourceIds.map(function (id) { return (cache.sources[id] || {}).title; }).join(' ')]); }).map(function (x) {
        var n = AG.pendingCount([x]);
        return { id: x.id, title: x.scope.sourceIds.map(function (id) { return (cache.sources[id] || {}).title || id; }).join('、'), sub: when(x.startedAt) + ' · ' + (n ? n + ' 条待审核' : x.status === 'done' ? '已审核' : x.status === 'empty' ? '没有新内容' : x.status === 'failed' ? '失败' : '已处理') };
      });
      if (KL) items.unshift({ id: 'links', title: '知识关联', sub: waiting ? waiting + ' 条待确认' : '找出页面之间的联系' });
      var fresh = ui.fresh; ui.fresh = false;
      var right = links ? VW.deck(rels, nodeDoc, linkView(rels, true), { busy: ui.link && ui.link.running, fresh: fresh, relStatus: M.relationStatus }) : cur ? runView(cur) : '<section class="lk-card lk-ed"><p class="lk-empty">整理来源后，建议会出现在这里。<br>每一条都要你接受才会写进知识页；没接受的不会有任何影响。</p></section>';
      var on = links ? 'links' : cur && cur.id;
      main.innerHTML = '<div class="rv"><div class="rv-tabs" role="group" aria-label="审核什么">' + items.slice(0, 13).map(function (x) {
        return '<button type="button" class="rv-tab" data-act="open" data-id="' + esc(x.id) + '" aria-pressed="' + (x.id === on) + '"><b>' + esc(x.title) + '</b><small>' + x.sub + '</small></button>';
      }).join('') + '</div>' + right + '</div>';
      if (links) VW.bindDeck(main, function (id, to) { decideLink(id, to); });
    });
  }
  function runView(run) {
    var ch = ui.choice || (ui.choice = {});
    var pending = 0;
    var groups = run.proposals.map(function (g) {
      var rows = g.items.map(function (it) {
        var on = it.status === 'pending' ? (it.key in ch ? ch[it.key] : defaultChoice(it)) : null;
        if (it.status === 'pending') pending++;
        var what, ev = null;
        if (it.type === 'claim') { what = esc(it.claim.text) + ' <span class="lk-badge">' + esc(CLAIM_KINDS[it.claim.kind] || it.claim.kind) + '</span>' + (it.claim.origin === 'ai_inferred' ? ' <span class="lk-badge ai">AI 推断 · 无出处</span>' : '') + ' <span class="lk-note">把握 ' + Math.round((it.claim.confidence || 0) * 100) + '%</span>'; ev = it.claim.sources[0]; }
        else if (it.type === 'support') { what = '“' + esc(it.claimText) + '”'; ev = it.source; }
        else if (it.type === 'relation') { what = esc(it.relation.fromTitle) + ' —' + esc(REL_NAMES[it.relation.type] || it.relation.type) + '→ ' + esc(it.relation.toTitle) + (it.relation.origin === 'ai_inferred' ? ' <span class="lk-badge ai">AI 推断</span>' : ''); ev = it.relation.evidence[0]; }
        else what = '新建这一页' + (g.summary ? '：' + esc(g.summary) : '');
        var state = it.status === 'pending' ? '<input type="checkbox" data-pick="' + esc(it.key) + '"' + (on ? ' checked' : '') + ' aria-label="接受：' + esc(ITEM_NAMES[it.type]) + '">' : '<span class="lk-badge ' + (it.status === 'accepted' ? 'Confirmed' : 'Rejected') + '">' + (it.status === 'accepted' ? '已接受' : '已拒绝') + '</span>';
        return '<li class="lk-pi' + (it.status !== 'pending' ? ' done' : '') + '"><label>' + state + '<span><small class="lk-note">' + ITEM_NAMES[it.type] + '</small> ' + what +
          (it.conflict ? '<span class="lk-conf">⚠️ 与“' + esc(it.conflict.text) + '”矛盾' + (it.conflict.why ? '：' + esc(it.conflict.why) : '') + '。接受后两条都保留，并互相标出。</span>' : '') +
          (ev ? '<span class="lk-srcs"><button type="button" class="lk-q" data-act="open-src" data-id="' + esc(ev.sourceId) + '">原文：“' + esc(ev.quote) + '”</button></span>' : '') + '</span></label></li>';
      }).join('');
      return '<div class="lk-pg"><div class="lk-bar"><b>' + esc(g.title) + '</b><span class="lk-badge">' + (g.isNew ? '新页面' : '已有页面') + '</span>' +
        (!g.isNew && cache.pages[g.pageId] && cache.pages[g.pageId].lockedBy === 'user' ? '<span class="lk-lock">🔒 你锁定的页面：只有你接受的才会写入</span>' : '') + '</div><ul>' + rows + '</ul></div>';
    }).join('');
    return '<section class="lk-card lk-ed"><div class="lk-bar"><button type="button" class="lk-btn ghost lk-only-narrow" data-act="back">‹ 列表</button><b>' + (run.engine === 'local' ? '本机整理建议' : 'AI 整理建议') + '</b><span class="lk-note">' + esc(when(run.startedAt)) + ' · ' + (run.engine === 'local' ? '本机整理 ' : '发送 ') + run.used.calls + ' 段' +
      (run.used.input ? ' · 约 ' + (run.used.input + run.used.output) + ' token' : '') + (run.limited ? ' · 到了上限' : '') + (run.stopped ? ' · 中途停止' : '') + (run.truncated ? ' · 建议太多，已截短' : '') + '</span></div>' +
      (run.errors && run.errors.length ? '<p class="lk-note" style="color:var(--bad)">' + run.errors.map(esc).join('<br>') + '</p>' : '') +
      '<p class="lk-note">勾选的会以你的名义写进知识页（留下新版本，可以恢复）。' + (run.engine === 'local' ? '本机整理的每一条都是原文里的句子，点“原文”可以回到出处。' : '默认只勾了有原文出处的；“AI 推断”没有出处，要你自己判断。') + '</p>' +
      (groups || '<p class="lk-empty">没有建议</p>') +
      (pending ? '<div class="lk-bar lk-sticky"><span class="lk-note">还有 ' + pending + ' 条待审核</span><span class="sp"></span><button type="button" class="lk-btn ghost" data-act="review-reject-all">全部拒绝</button><button type="button" class="lk-btn ghost" data-act="review-accept">接受勾选的</button><button type="button" class="lk-btn" data-act="review-accept-close">接受勾选的，其余拒绝</button></div>' : '') + '</section>';
  }
  function submitReview(mode) {
    var run = ui.run; if (!run) return;
    store.get('run', run).then(function (r) {
      var choice = {};
      r.proposals.forEach(function (g) { g.items.forEach(function (it) {
        if (it.status !== 'pending') return;
        var on = mode === 'reject' ? false : (it.key in ui.choice ? ui.choice[it.key] : defaultChoice(it));
        if (on) choice[it.key] = true; else if (mode !== 'accept') choice[it.key] = false;
      }); });
      return AG.apply(store, run, choice);
    }).then(function (rep) {
      ui.choice = {};
      toast((rep.claims ? '新增 ' + rep.claims + ' 条说法 · ' : '') + (rep.supports ? rep.supports + ' 条补充出处 · ' : '') + (rep.pages ? rep.pages + ' 个新页面 · ' : '') + (rep.relations ? rep.relations + ' 个关系 · ' : '') + (rep.rejected ? '拒绝 ' + rep.rejected + ' 条' : '') + (rep.errors.length ? ' · ' + rep.errors.length + ' 条没写成：' + rep.errors[0] : ''));
      render();
    }, function (e) { toast('没有处理成功：' + (e && e.message || e)); });
  }

  // ---------------------------------------------------------------- semantic linking: links between pages, each with its reason
  var KL = window.MinestLKLink;
  function linkRow(r) {
    var st = M.relationStatus(r);
    var kindTag = function (id) { return /^dc_/.test(id) ? '决策 · ' : /^ins_/.test(id) ? '洞察 · ' : ''; };
    var name = function (id) { var p = nodeDoc(id); return p ? '<button type="button" class="lk-q" data-act="open-node" data-id="' + esc(id) + '">' + kindTag(id) + esc(p.title) + '</button>' : '<span class="lk-q">' + esc(id) + '</span>'; };
    var badges = (st === 'suggested' ? '<span class="lk-badge ai">' + (r.engine === 'local' ? '本机发现' : 'AI 推断') + '</span>' : r.origin === 'ai_inferred' && st === 'confirmed' && r.explanation ? '<span class="lk-badge Confirmed">你确认的</span>' : '') +
      (r.confidence != null ? '<span class="lk-note">把握 ' + Math.round(r.confidence * 100) + '%</span>' : '') +
      (r.downgraded ? '<span class="lk-note">页面里没有说明是哪一种关系，所以只标为“相关”</span>' : '');
    var quotes = (r.evidence || []).map(function (e) {
      return e.pageId ? '<button type="button" class="lk-q" data-act="open-node" data-id="' + esc(e.pageId) + '">' + esc((nodeDoc(e.pageId) || {}).title || '') + '：“' + esc(e.quote) + '”</button>'
        : e.sourceId ? '<button type="button" class="lk-q" data-act="open-src" data-id="' + esc(e.sourceId) + '">原文：“' + esc(e.quote) + '”</button>' : '';
    }).join('');
    var id = ' data-id="' + esc(r.id) + '"';
    var buttons = st === 'suggested' ? '<button type="button" class="lk-btn ghost" data-act="link-reject"' + id + '>否决</button><button type="button" class="lk-btn" data-act="link-confirm"' + id + '>确认</button>'
      : st === 'confirmed' ? '<button type="button" class="lk-btn ghost" data-act="link-reject"' + id + '>改为否决</button>'
      : '<button type="button" class="lk-btn ghost" data-act="link-restore"' + id + '>恢复为待确认</button>';
    return '<li class="lk-lk ' + st + '"><div class="lk-bar">' + name(r.from) + '<span class="lk-rel">' + esc(REL_NAMES[r.type] || r.type) + ' →</span>' + name(r.to) + badges + '</div>' +
      (r.explanation ? '<p>' + esc(r.explanation) + '</p>' : '') + (quotes ? '<span class="lk-srcs">' + quotes + '</span>' : (st === 'suggested' ? '<p class="lk-note">没有可以逐字核对的出处，需要你自己判断。</p>' : '')) +
      '<div class="lk-bar"><span class="sp"></span>' + buttons + '</div></li>';
  }
  function linkView(rels, statusOnly) {
    var g = ui.link, by = { suggested: [], confirmed: [], rejected: [] };
    rels.forEach(function (r) { by[M.relationStatus(r)].push(r); });
    by.suggested.sort(function (a, b) { return (b.confidence || 0) - (a.confidence || 0); });
    by.confirmed.sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); }); by.rejected.sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
    var status = '';
    if (g && g.running) status = '<p role="status"><span id="lk-link-prog">' + (g.local ? '正在这台设备上比较页面…' : '正在请 Minest AI 判断…') + '</span> <button type="button" class="lk-btn ghost" data-act="link-stop">停止</button></p>';
    else if (g && g.error) status = '<p role="status" style="color:var(--bad)">' + esc(g.error.message || g.error) + '</p>' + (g.error.code === 'ai-not-allowed' ? '<div class="lk-bar"><button type="button" class="lk-btn ghost" data-act="go-perms">去“权限”</button></div>' : '');
    else if (g && g.rep) {
      var p = g.rep;
      status = '<p role="status">' + (p.status === 'review' ? '找到 ' + p.suggested.length + ' 条可能的关联，在下面等你确认。' : p.status === 'stopped' ? '已停止。' : p.status === 'failed' ? '没有查找成功。' : !p.candidates ? '没有新的候选：在还没有关联的内容之间，没找到互相提到、共有少见的词或关键词、或来自同一份来源的。' : '比较了 ' + p.judged + ' 对页面，没有发现值得保留的关联。') +
        ' <span class="lk-note">' + (p.engine === 'local' ? '本机 · 没有联网' : '发送 ' + p.calls + ' 次' + (p.termCalls ? '（其中 ' + p.termCalls + ' 次是取关键词）' : '') + (p.used.input ? ' · 约 ' + (p.used.input + p.used.output) + ' token' : '')) + ' · 候选 ' + p.candidates + ' 对' + (p.none ? ' · ' + p.none + ' 对判断为没有关联（页面不变就不再比较）' : '') + '</span></p>' +
        (p.errors.length ? '<p class="lk-note" style="color:var(--bad)">' + p.errors.map(esc).join('<br>') + '</p>' : '');
    }
    if (statusOnly) return status;
    var list = function (title, rows, note, open) {
      return rows.length ? '<details class="lk-lks"' + (open ? ' open' : '') + '><summary><b>' + title + '</b> <span class="lk-note">' + rows.length + ' 条' + (note ? ' · ' + note : '') + '</span></summary><ul>' + rows.slice(0, 100).map(linkRow).join('') + '</ul>' + (rows.length > 100 ? '<p class="lk-note">只显示最近 100 条</p>' : '') + '</details>' : '';
    };
    var busy = g && g.running ? ' disabled' : '';
    return '<section class="lk-card lk-ed"><div class="lk-bar"><button type="button" class="lk-btn ghost lk-only-narrow" data-act="back">‹ 列表</button><b>知识关联</b><span class="sp"></span>' +
      '<button type="button" class="lk-btn ghost" data-act="link-run" data-engine="local"' + busy + '>在本机查找</button><button type="button" class="lk-btn" data-act="link-run" data-engine="cloud"' + busy + '>用 Minest AI 查找</button></div>' +
      '<p class="lk-note">在知识页、决策和你审阅过的洞察之间找关联。先在这台设备上挑出可能有关的一对（互相提到、共有少见的词、同一份来源），这一步不联网。“在本机查找”只提出能逐字指给你看的关联；“用 Minest AI 查找”先为每一项取几个中英文关键词（只取一次，内容变了才重取），这样说法不同、语言不同的内容也能配成一对，再把每一对的标题、开头和几条说法发给 Minest AI，由它判断关系的类型并写出理由。' +
      '每一项最多 ' + KL.PER_NODE + ' 条待确认的建议。确认之前，它们在图谱里只是虚线，不算关联。' + slowNote() + '</p>' + status +
      (list('待确认', by.suggested, '', true) + list('已确认', by.confirmed, '', !by.suggested.length) + list('已否决', by.rejected, '保留在这里，不会再被提出', false) ||
        '<p class="lk-empty">还没有关联。<br>有两页以上的知识页后，点上面的按钮查找。</p>') + '</section>';
  }
  function startLink(local) {
    if (!KL || (ui.link && ui.link.running)) return;
    var g = ui.link = { running: true, local: local, ctl: new AbortController() };
    render();
    KL.suggest(store, { transport: transport, local: local, signal: g.ctl.signal, onProgress: function (p) { var el = $('lk-link-prog'); if (el) el.textContent = (local ? '正在这台设备上比较页面… ' : '正在请 Minest AI 判断… ') + p.done + ' / ' + p.total + ' 对'; } })
      .then(function (rep) { g.rep = rep; }, function (e) { g.error = e; })
      .then(function () { g.running = false; paintReviewCount(); if (ui.tab === 'review' && ui.run === 'links') render(); });
  }
  // fromGraph: asked by the graph, which is told by the store's change — the page around it is not painted again
  function decideLink(id, to, fromGraph) {
    KL.decide(store, id, to).then(function (w) {
      if (!w.ok) toast('没有保存：' + w.error); else toast(to === 'confirmed' ? '已确认，现在是图谱里的一条实线' : to === 'rejected' ? '已否决，不会再被提出' : '已恢复为待确认');
      paintReviewCount(); if (!fromGraph) render();
    }, function (e) { toast('没有保存：' + (e && e.message || e)); });
  }

  // ---------------------------------------------------------------- insights: Knowledge Synthesis and its Insight Cards
  /* An insight is kept apart from the pages. It starts as a draft written by AI or by the device; it is an inference, and
     says so. Only the user can mark it reviewed, confirm it or reject it. Each point shows the claims it rests on, or is
     marked as a hypothesis when it rests on none. */
  var KY = window.MinestLKSynth, icache = {};
  var ORIGIN_NAMES = { verified: '有原文出处', user: '你写的', ai_inferred: 'AI 推断，未核对' };
  function nodeDoc(id) { return cache.pages[id] || dcache[id] || icache[id] || null; }
  function nodeChip(id) {
    var x = nodeDoc(id);
    return x ? '<button type="button" class="lk-q" data-act="open-node" data-id="' + esc(id) + '">' + (/^dc_/.test(id) ? '决策 · ' : /^ins_/.test(id) ? '洞察 · ' : '') + esc(x.title) + '</button>' : '<span class="lk-q">' + esc(id) + '（这台设备上没有）</span>';
  }
  function renderInsights() {
    return Promise.all([store.list('insight'), store.list('page'), store.list('decision')]).then(function (r) {
      icache = {}; r[0].forEach(function (n) { icache[n.id] = n; });
      cache.pages = {}; r[1].forEach(function (p) { cache.pages[p.id] = p; });
      dcache = {}; r[2].forEach(function (d) { dcache[d.id] = d; });
      var cur = !ui.ins && ui.sel.insights && icache[ui.sel.insights] || null;
      var items = r[0].filter(function (n) { return matches(ui.q, [n.title, n.insight]); }).sort(by('updatedAt')).map(function (n) {
        return { id: n.id, title: n.title, sub: (INS_NAMES[n.status] || n.status) + ' · ' + ((KY.MODES[n.mode] || {}).name || '综合') + ' · ' + when(n.updatedAt) };
      });
      var right;
      if (ui.ins) right = builderHtml(r[1], r[2], r[0]);
      else if (cur && ui.edit && ui.draft) right = insightEditor(cur);
      else if (cur) right = insightView(cur);
      else right = '<section class="lk-card lk-ed"><p class="lk-empty">选几个知识页或决策，综合出一张洞察卡。<br>洞察是推断，不是事实：它单独存放，不会写进任何知识页；要你审阅或确认才算数。<br>也可以在 2D 图谱里多选节点后点“综合”。</p>' +
        '<div class="lk-bar"><span class="sp"></span><button type="button" class="lk-btn" data-act="new">新的综合</button><span class="sp"></span></div></section>';
      main.innerHTML = '<div class="lk-split' + (cur || ui.ins ? ' editing' : '') + '">' + sideList(items, cur && cur.id, '搜索洞察', '新的综合') + right + '</div>';
    });
  }
  function builderHtml(pages, decs, ins) {
    var g = ui.ins, n = Object.keys(g.picks).filter(function (k) { return g.picks[k]; }).length, busy = g.running ? ' disabled' : '';
    var row = function (id, title, sub) {
      return '<label class="lk-check lk-pick" data-t="' + esc(String(title).toLowerCase()) + '"><input type="checkbox" data-ins-pick="' + esc(id) + '"' + (g.picks[id] ? ' checked' : '') + busy + '> <span><b>' + esc(title) + '</b> <small class="lk-note">' + sub + '</small></span></label>';
    };
    var rows = pages.slice().sort(by('updatedAt')).map(function (p) { return row(p.id, p.title, esc(TYPE_NAMES[p.type] || '笔记') + ' · ' + (p.claims || []).length + ' 条说法'); })
      .concat(decs.slice().sort(by('updatedAt')).map(function (d) { return row(d.id, d.title, '决策 · ' + esc(STATE_NAMES[d.state] || d.state)); }))
      // an insight can be built on once you reviewed or confirmed it; it goes in as an inference, and is shown as one
      .concat((ins || []).filter(function (x) { return x.status === 'Reviewed' || x.status === 'Confirmed'; }).sort(by('updatedAt')).map(function (x) { return row(x.id, x.title, '洞察 · ' + esc(INS_NAMES[x.status]) + ' · 推断'); })).join('');
    var status = '';
    if (g.running) status = '<p role="status" class="lk-ans-wait">' + (g.local ? '正在这台设备上比较所选内容的说法…' : '正在请 Minest AI 综合所选的内容…') + ' <button type="button" class="lk-btn ghost" data-act="ins-stop">停止</button></p>';
    else if (g.error) status = '<p role="status" style="color:var(--bad)">' + esc(g.error.message || g.error) + '</p>' +
      (g.error.code === 'ai-not-allowed' ? '<div class="lk-bar"><button type="button" class="lk-btn ghost" data-act="go-perms">去“权限”</button></div>' : '') +
      (g.error.id && icache[g.error.id] ? '<div class="lk-bar"><button type="button" class="lk-btn ghost" data-act="open" data-id="' + esc(g.error.id) + '">打开那条洞察</button></div>' : '');
    return '<section class="lk-card lk-ed"><div class="lk-bar"><button type="button" class="lk-btn ghost lk-only-narrow" data-act="back">‹ 列表</button><b>新的综合</b><span class="sp"></span><button type="button" class="lk-btn ghost" data-act="back"' + busy + '>取消</button></div>' +
      '<p class="lk-note">选 ' + KY.MIN_NODES + ' 到 ' + KY.MAX_NODES + ' 个知识页、决策，或你审阅过的洞察。只用到它们的标题、开头和已接受的说法；洞察的要点会标明是推断。“在本机综合”不联网，只把用词重合的说法对在一起，不下结论；“用 Minest AI 综合”把这些内容发给 Minest AI，由它写出结论和理由，每个要点都要指出依据的说法，指不出的会标成“假设”。</p>' +
      '<fieldset class="lk-modes"><legend>要做什么</legend>' + Object.keys(KY.MODES).map(function (k) {
        return '<label class="lk-check"><input type="radio" name="lk-ins-mode" value="' + k + '"' + (g.mode === k ? ' checked' : '') + busy + '> <span>' + KY.MODES[k].name + ' <small class="lk-note">' + KY.MODES[k].en + '</small></span></label>';
      }).join('') + '</fieldset>' +
      '<input type="search" id="lk-ins-q" placeholder="筛选知识页和决策" aria-label="筛选知识页和决策">' +
      '<div class="lk-cards lk-picks" id="lk-picks">' + (rows || '<p class="lk-empty">还没有知识页。先去“知识页”写一页，或者在首页跑一遍演示。</p>') + '</div>' + status +
      '<div class="lk-bar lk-sticky"><span class="lk-note" id="lk-ins-n">已选 ' + n + ' 项</span><span class="sp"></span>' +
      '<button type="button" class="lk-btn ghost" data-act="ins-run" data-engine="local"' + busy + '>在本机综合</button><button type="button" class="lk-btn" data-act="ins-run" data-engine="cloud"' + busy + '>用 Minest AI 综合</button></div></section>';
  }
  function runSynth(local) {
    var g = ui.ins; if (!g || g.running || !KY) return;
    var ids = Object.keys(g.picks).filter(function (k) { return g.picks[k]; });
    g.running = true; g.error = null; g.local = local; g.ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    if (ui.tab === 'insights') render();
    KY.synthesize(store, ids, g.mode, { transport: transport, local: local, signal: g.ctl && g.ctl.signal }).then(function (res) {
      if (ui.ins === g) ui.ins = null;
      ui.sel.insights = res.doc.id; ui.hist = null; ui.edit = false;
      toast('已生成洞察草稿：' + res.supported + ' 个要点有依据' + (res.hypotheses ? '，' + res.hypotheses + ' 个是假设' : '') + (res.usage ? ' · 约 ' + (res.usage.input + res.usage.output) + ' token' : ''));
    }, function (e) {
      g.running = false;
      if (!(e && e.name === 'AbortError')) g.error = e;
    }).then(function () { if (ui.tab === 'insights') render(); });
  }
  function insightView(n) {
    var ev = {}; (n.evidence || []).forEach(function (e) { ev[e.claimId] = e; });
    var claimOrigin = function (e) {
      var p = cache.pages[e.nodeId], c = p && (p.claims || []).filter(function (x) { return x.id === e.claimId; })[0];
      return c ? ORIGIN_NAMES[c.origin] || '知识页里的说法' : /^dc_/.test(e.nodeId) ? '决策记录' : /^ins_/.test(e.nodeId) ? '较早的洞察 · 推断，不是事实' : /^s_/.test(e.claimId) ? '页面正文' : '这条说法后来改过或删掉了';
    };
    var quote = function (e) {
      return '<button type="button" class="lk-q" data-act="open-node" data-id="' + esc(e.nodeId) + '" title="' + esc(claimOrigin(e)) + '">' + esc((nodeDoc(e.nodeId) || {}).title || e.nodeId) + '：“' + esc(e.quote) + '”</button>';
    };
    var changed = (n.supportingNodeIds || []).filter(function (id) { var x = nodeDoc(id); return x && n.seen && n.seen[id] !== x.rev; });
    var note = n.status === 'Confirmed' ? '<p class="lk-ins-note ok">你确认的洞察' + (n.decidedAt ? '（' + esc(when(n.decidedAt)) + '）' : '') + '。AI 不能修改它。它仍然单独存放，不是知识页里的事实。</p>'
      : n.status === 'Reviewed' ? '<p class="lk-ins-note">你审阅过的推断。AI 不能覆盖它；它不是知识页里的事实。</p>'
      : n.status === 'Rejected' ? '<p class="lk-ins-note bad">你否决了这条洞察。只要它依据的内容没有变化，就不会再被生成。</p>'
      : '<p class="lk-ins-note warn">这是' + (n.engine === 'local' ? '本机比较出来的结果' : ' AI 的推断') + '，不是事实。它没有写进任何知识页；在你审阅或确认之前，只是一份草稿。</p>';
    var pts = (n.points || []).map(function (p) {
      var refs = (p.claimIds || []).map(function (c) { return ev[c] ? quote(ev[c]) : ''; }).join('');
      return '<li' + (p.kind === 'supported' ? '' : ' class="inf"') + '>' + esc(p.text) + '<div class="refs">' +
        (p.kind === 'supported' ? (p.basis === 'inference' ? '<span class="inf-tag">依据的也是推断</span>' : '<span>依据</span>') + refs : '<span class="inf-tag">假设</span><span>没有引用任何说法，尚未验证</span>') + '</div></li>';
    }).join('');
    // the way back to the original material: the sources the quoted claim was accepted with
    var origin = function (e) {
      return (e.sources || []).map(function (x) { return '<button type="button" class="lk-q" data-act="open-src" data-id="' + esc(x.sourceId) + '" title="打开原始来源">原文' + (x.quote ? '：“' + esc(x.quote) + '”' : '') + '</button>'; }).join('');
    };
    var chips = function (a) { return a.map(function (t) { return '<i>' + esc(t) + '</i>'; }).join(''); };
    var id = ' data-id="' + esc(n.id) + '"', busy = ui.insBusy === n.id ? ' disabled' : '';
    var b = function (act, label, cls) { return '<button type="button" class="lk-btn' + (cls ? ' ' + cls : '') + '" data-act="' + act + '"' + id + busy + '>' + label + '</button>'; };
    var acts = (n.status !== 'Rejected' ? b('ins-promote', '✦ 转存专题页', 'ghost') : '') + (n.status === 'Draft' ? b('ins-reject', '否决', 'ghost') + b('ins-redo', ui.insBusy === n.id ? '正在重新综合…' : '重新综合', 'ghost') + b('ins-review', '标为已审阅', 'ghost') + b('ins-confirm', '确认')
      : n.status === 'Reviewed' ? b('ins-draft', '改回草稿', 'ghost') + b('ins-reject', '否决', 'ghost') + b('ins-confirm', '确认')
      : n.status === 'Confirmed' ? b('ins-draft', '改回草稿', 'ghost')
      : b('ins-draft', '恢复为草稿', 'ghost') + (changed.length ? b('ins-redo', '重新综合', 'ghost') : ''));
    return '<section class="lk-card lk-ed lk-ins"><div class="lk-bar"><button type="button" class="lk-btn ghost lk-only-narrow" data-act="back">‹ 列表</button>' +
      '<span class="lk-badge ins-' + esc(n.status) + '">' + esc(INS_NAMES[n.status] || n.status) + '</span><span class="lk-badge ai">' + (n.engine === 'local' ? '本机综合' : 'AI 综合') + '</span>' +
      '<span class="lk-note">' + esc((KY.MODES[n.mode] || {}).name || '') + ' · 第 ' + n.rev + ' 版 · ' + esc(when(n.updatedAt)) + (n.edited ? ' · 你改过' : '') + '</span><span class="sp"></span>' +
      (n.status !== 'Rejected' ? '<button type="button" class="lk-btn" data-act="edit">编辑</button>' : '') + '</div>' + note +
      (changed.length ? '<p class="lk-ins-note warn">它依据的内容后来改过：' + changed.map(function (x) { return esc(nodeDoc(x).title); }).join('、') + '。这张卡说的是改之前的内容' + (n.status === 'Draft' || n.status === 'Rejected' ? '，可以重新综合。' : '。') + '</p>' : '') +
      '<h2 style="margin:0">' + esc(n.title) + '</h2>' +
      '<h3>核心洞察 <small>Core Insight</small></h3><p class="lk-core">' + esc(n.insight || '—') + '</p>' +
      '<h3>依据的知识 <small>Supporting Knowledge</small></h3><div class="lk-srcs">' + (n.supportingNodeIds || []).map(nodeChip).join('') + '</div>' +
      '<h3>推理 <small>Reasoning</small></h3><p>' + esc(n.reasoning || '—') + '</p>' +
      (pts ? '<h3>要点 <small>有依据的和假设分开标出</small></h3><ol class="lk-ans-pts">' + pts + '</ol>' : '') +
      '<h3>出处 <small>Evidence</small></h3>' + ((n.evidence || []).length ? '<ul class="lk-evi">' + n.evidence.map(function (e) { return '<li>' + quote(e) + '<span class="lk-note">' + esc(claimOrigin(e)) + '</span>' + origin(e) + '</li>'; }).join('') + '</ul>' : '<p class="lk-note">没有可以指给你看的出处：这张卡里没有任何有依据的要点。</p>') +
      ((n.themes || []).length ? '<h3>共同主题</h3><div class="lk-tags">' + chips(n.themes) + '</div>' : '') +
      ((n.gaps || []).length ? '<h3>知识缺口</h3>' + listHtml(n.gaps) : '') +
      ((n.questions || []).length ? '<h3>可以继续研究的问题</h3>' + listHtml(n.questions) : '') +
      '<h3>相关概念 <small>Related Concepts</small></h3><div class="lk-srcs">' + ((n.relatedIds || []).length ? n.relatedIds.map(nodeChip).join('') : '<span class="lk-note">还没有。点“编辑”可以把这条洞察连到其他知识页或决策。</span>') + '</div>' +
      '<div class="lk-bar"><span class="sp"></span>' + acts + '</div>' + histHtml('insight', n.id, n) + '</section>';
  }
  function insightEditor(cur) {
    var d = ui.draft;
    var options = Object.keys(cache.pages).map(function (k) { return cache.pages[k]; }).concat(Object.keys(dcache).map(function (k) { return dcache[k]; }))
      .filter(function (x) { return cur.supportingNodeIds.indexOf(x.id) < 0 && d.related.indexOf(x.id) < 0; }).sort(by('updatedAt'));
    return '<section class="lk-card lk-ed"><div class="head"><input class="title" type="text" data-f="title" value="' + esc(d.title) + '" placeholder="洞察标题" aria-label="洞察标题"></div>' +
      '<label class="lk-field">核心洞察<textarea data-f="insight" rows="4">' + esc(d.insight) + '</textarea></label>' +
      '<label class="lk-field">推理<textarea data-f="reasoning" rows="4">' + esc(d.reasoning) + '</textarea></label>' +
      '<div class="lk-field">相关概念<div class="lk-srcs">' + (d.related.length ? d.related.map(function (id) {
        return '<button type="button" class="lk-q" data-act="ins-unrelate" data-id="' + esc(id) + '" aria-label="移除 ' + esc((nodeDoc(id) || {}).title || id) + '">' + esc((nodeDoc(id) || {}).title || id) + ' ×</button>'; }).join('') : '<span class="lk-note">（还没有）</span>') + '</div>' +
      '<select id="lk-ins-add" aria-label="添加相关的知识页或决策"><option value="">添加相关的知识页或决策…</option>' + options.slice(0, 300).map(function (x) { return '<option value="' + esc(x.id) + '">' + (/^dc_/.test(x.id) ? '决策 · ' : '') + esc(x.title) + '</option>'; }).join('') + '</select></div>' +
      '<p class="lk-note">要点和出处是综合时记下的，不在这里改；要换一组依据，请重新综合。</p>' +
      '<div class="lk-bar"><span class="lk-note">从第 ' + d.baseRev + ' 版改起</span><span class="sp"></span><button type="button" class="lk-btn ghost" data-act="cancel">取消</button><button type="button" class="lk-btn" data-act="save">保存</button></div></section>';
  }
  function startInsight(cur) {
    ui.edit = true; ui.dirty = false; ui.hist = null; ui.showRev = null; ui.cmp = null;
    ui.draft = { title: cur.title, insight: cur.insight || '', reasoning: cur.reasoning || '', related: (cur.relatedIds || []).slice(), baseRev: cur.rev };
    render();
  }
  function saveInsight() {
    var d = ui.draft, id = ui.sel.insights;
    if (!String(d.title || '').trim()) return toast('先写一个标题');
    KY.update(store, id, { title: d.title, insight: d.insight, reasoning: d.reasoning, relatedIds: d.related }, d.baseRev).then(function (r) {
      if (!r.ok) return toast('保存失败：' + r.error);
      ui.edit = false; ui.dirty = false; ui.draft = null; ui.hist = null;
      toast(r.noop ? '没有变化，不另存一版' : '已保存（第 ' + r.doc.rev + ' 版）'); render();
    }, function (e) { toast('保存失败：' + (e && e.message || e)); });
  }
  var INS_DONE = { Reviewed: '已标为审阅过', Confirmed: '已确认。AI 不能再修改这条洞察', Rejected: '已否决，内容不变就不会再生成', Draft: '已改回草稿' };
  function setInsight(id, status) {
    KY.setStatus(store, id, status).then(function (w) {
      toast(w.ok ? INS_DONE[status] : '没有保存：' + w.error); ui.hist = null; render();
    }, function (e) { toast('没有保存：' + (e && e.message || e)); });
  }
  function redoInsight(id) {
    var n = icache[id]; if (!n || ui.insBusy) return;
    if (n.status === 'Draft' && !confirm('重新综合会用新的结果替换这份草稿。现在的内容会留在时间轴里。')) return;
    var local = isLocal();
    ui.insBusy = id; render();
    KY.synthesize(store, n.supportingNodeIds, n.mode, { transport: transport, local: local }).then(function (res) {
      toast('已重新综合（第 ' + res.doc.rev + ' 版）' + (local ? ' · 本机' : ''));
    }, function (e) { toast('没有综合成功：' + (e && e.message || e)); }).then(function () { ui.insBusy = null; ui.hist = null; if (ui.tab === 'insights') render(); });
  }

  // ---------------------------------------------------------------- permissions
  function renderPerms() {
    return store.permissions().then(function (p) {
      var loc = isLocal(), sw = function (id, on, title, sub) { return '<label class="set-sw"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + '><i></i><span><b>' + title + '</b><small>' + sub + '</small></span></label>'; };
      main.innerHTML = '<div class="set">' +
        '<section class="set-s"><h2>用什么来整理</h2><p class="set-note">整理来源、回答问题、起草正文、找关联、综合，都用这里选的引擎。</p><div class="set-eng">' +
        '<label class="set-opt"><input type="radio" name="lk-engine" value="local"' + (loc ? ' checked' : '') + '><span><b>这台设备</b><small>不联网，不发送任何内容。只挑选和整理原文里的句子，不会改写、归纳或翻译。</small></span></label>' +
        '<label class="set-opt"><input type="radio" name="lk-engine" value="cloud"' + (loc ? '' : ' checked') + '><span><b>Minest AI</b><small>能改写、归纳、跨语言，能判断关系的类型。要把选中的内容发出去，需要下面的许可。</small></span></label></div>' +
        sw('lk-allow-ai', p.allowAI, '允许把内容发给 Minest AI', '只在选了 Minest AI 时用到。整理时发送那一份来源和已有页面的标题；提问时只发送相关的几页；找关联时发送每一对的标题、开头和几条说法。') +
        '<div class="set-row"><label>每次最多发送几次<input type="number" id="lk-max-calls" min="1" max="60" value="' + esc(p.maxCallsPerRun || 12) + '"></label>' +
        '<label>每次回答最多多少 token<input type="number" id="lk-max-tokens" min="500" max="6000" step="500" value="' + esc(p.maxTokensPerCall || 3000) + '"></label></div></section>' +
        '<section class="set-s"><h2>它自己能做什么</h2><p class="set-note">无论开不开，已确认的决定、锁定或已确认的页、原始来源，它都改不了；它找到的关联和写出的洞察，都要你确认才算数。</p>' +
        sw('lk-auto-write', autoOn(), '有原文出处的说法直接写进知识页', '读一份资料时，能在原文里逐字找到的说法不再等审核。推断出来的仍然先放进“审核”。') +
        sw('lk-auto-link', p.autoLink !== false, '空闲时自己找关联', '页面开着、你没有操作时找一找，只在知识有变化时才找；找到的放进“审核”。' + esc(slowNote())) + '</section>' +
        '<section class="set-s"><h2>Minest 的其他部分</h2><p class="set-note">它们通过同一个接口读写这里，写入时按“自动”对待，受上面同样的限制。</p>' +
        '<table class="lk-perm"><thead><tr><th>模块</th><th class="c">读取</th><th class="c">写入</th></tr></thead><tbody>' +
        M.MODULES.filter(function (m) { return m !== 'living-knowledge'; }).map(function (m) {
          var x = (p.modules || {})[m] || {};
          return '<tr><td>' + esc(MODULE_NAMES[m] || m) + '</td><td class="c"><input type="checkbox" data-perm="' + m + '" data-a="read"' + (x.read ? ' checked' : '') + ' aria-label="' + esc(MODULE_NAMES[m]) + ' 读取"></td>' +
            '<td class="c"><input type="checkbox" data-perm="' + m + '" data-a="write"' + (x.write ? ' checked' : '') + ' aria-label="' + esc(MODULE_NAMES[m]) + ' 写入"></td></tr>';
        }).join('') + '</tbody></table></section>' +
        '<div class="set-save"><span class="lk-note">' + (p.rev ? '上次保存 ' + esc(when(p.updatedAt)) : '还没有改过设置') + '</span><span class="sp"></span><button type="button" class="lk-btn" data-act="save-perms">保存设置</button></div></div>';
    });
  }

  // ================================================================== events
  document.querySelector('.lk-tabs').addEventListener('click', function (e) { var b = e.target.closest('[data-tab]'); if (b) setTab(b.dataset.tab); });
  main.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'lk-ins-q') {         // the list of what can be picked is filtered in place, so the ticks stay
      var fq = t.value.trim().toLowerCase();
      main.querySelectorAll('#lk-picks .lk-pick').forEach(function (l) { l.hidden = !!fq && l.dataset.t.indexOf(fq) < 0; });
      return;
    }
    if (t.id === 'lk-q') { ui.q = t.value; var pos = t.selectionStart; render().then(function () { var q = $('lk-q'); if (q) { q.focus(); try { q.setSelectionRange(pos, pos); } catch (x) {} } }); return; }
    if (t.dataset.imp && ui.imp && t.dataset.imp !== 'bid') {
      ui.imp[t.dataset.imp] = t.value;
      if (t.dataset.imp === 'text') { var pb = main.querySelector('[data-act="imp-paste"]'); if (pb) pb.disabled = !t.value.trim(); }
      if (t.dataset.imp === 'cq') { var pos2 = t.selectionStart; render().then(function () { var q2 = main.querySelector('[data-imp="cq"]'); if (q2) { q2.focus(); try { q2.setSelectionRange(pos2, pos2); } catch (x) {} } }); }
      return;
    }
    if (t.dataset.f && ui.draft) { ui.draft[t.dataset.f] = t.type === 'checkbox' ? t.checked : t.value; ui.dirty = true; if (t.dataset.f === 'title' && !ui.draft.baseRev) { var n = t.closest('.lk-ed').querySelector('.lk-bar .lk-note'); if (n) n.textContent = t.value.trim() ? 'id：' + M.pageId(t.value) : ''; } }
  });
  main.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset.f && ui.draft && t.type === 'checkbox') { ui.draft[t.dataset.f] = t.checked; ui.dirty = true; }
    if (t.dataset.f && ui.draft && t.tagName === 'SELECT') { ui.draft[t.dataset.f] = t.value; ui.dirty = true; }
    if (t.id === 'lk-file') { readFiles(t.files); t.value = ''; }
    if (t.dataset.card && ui.imp) { ui.imp.picked[t.dataset.card] = t.checked; var n = Object.keys(ui.imp.picked).filter(function (k) { return ui.imp.picked[k]; }).length, b = main.querySelector('[data-act="imp-cards"]'); if (b) { b.disabled = !n; b.textContent = '导入所选 ' + n + ' 张'; } }
    if (t.dataset.imp === 'bid' && ui.imp) { ui.imp.bid = t.value; render(); }
    if (t.dataset.pick) { ui.choice[t.dataset.pick] = t.checked; }
    if (t.dataset.insPick && ui.ins) {
      var g = ui.ins, cnt = Object.keys(g.picks).filter(function (k) { return g.picks[k]; }).length;
      if (t.checked && cnt >= KY.MAX_NODES) { t.checked = false; toast('一次最多综合 ' + KY.MAX_NODES + ' 项'); return; }
      g.picks[t.dataset.insPick] = t.checked;
      var lab = $('lk-ins-n'); if (lab) lab.textContent = '已选 ' + (cnt + (t.checked ? 1 : -1)) + ' 项';
    }
    if (t.name === 'lk-ins-mode' && ui.ins && t.checked) ui.ins.mode = t.value;
    if (t.id === 'lk-ins-add' && ui.draft && ui.draft.related && t.value) { ui.draft.related.push(t.value); ui.dirty = true; render(); }
  });
  // files dropped anywhere on the import panel
  main.addEventListener('dragover', function (e) { if (ui.imp && e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') >= 0) { e.preventDefault(); var d = $('lk-drop'); if (d) d.classList.add('over'); } });
  main.addEventListener('dragleave', function (e) { var d = $('lk-drop'); if (d && !main.contains(e.relatedTarget)) d.classList.remove('over'); });
  main.addEventListener('drop', function (e) { if (!ui.imp) return; e.preventDefault(); var d = $('lk-drop'); if (d) d.classList.remove('over'); readFiles(e.dataTransfer && e.dataTransfer.files); });
  main.addEventListener('click', function (e) {
    var a = e.target.closest('[data-act]'); if (!a) return;
    var act = a.dataset.act, tab = ui.tab, key = tab === 'pages' ? 'pages' : tab === 'decisions' ? 'decisions' : tab === 'insights' ? 'insights' : 'sources';
    var hkind = tab === 'pages' ? 'page' : tab === 'decisions' ? 'decision' : 'insight';
    if (act === 'wiki') {
      e.preventDefault(); if (!guard()) return;
      var id = a.dataset.id; ui.tab = 'pages'; ui.edit = false; ui.draft = null; ui.dirty = false; ui.hist = null;
      if (cache.pages[id]) { ui.sel.pages = id; render(); } else { ui.sel.pages = null; startPage(null, a.dataset.title); }
      return;
    }
    if (act === 'td-ingest') { capGo('ingest'); return; }
    if (act === 'td-organize') {
      var capO = ui.cap || (ui.cap = { text: '' });
      if (capO.state === 'busy') return;
      capO.state = 'busy'; capO.msg = '八引擎正在整理全库…'; render();
      brainOrganize(function (_, st, __, msg) { if (st === 'run' && msg) { capO.msg = msg; var sp = main.querySelector('.td-run span'); if (sp) sp.textContent = msg; } })
        .then(function (out) { capO.state = 'done'; capO.msg = '整理完成：连通 ' + out.links.n + ' 条关联，聚成 ' + out.clusters.n + ' 个主题簇，归位 ' + out.outline.n + ' 页提纲。'; render(); });
      return;
    }
    if (act === 'td-heal') {
      var capH = ui.cap || (ui.cap = { text: '' });
      if (capH.state === 'busy') return;
      capH.state = 'busy'; capH.msg = '正在巡检并自动修复孤立页与缺失双链…'; render();
      healAction().then(function (rep) { capH.state = 'done'; capH.msg = '巡检自愈完成：健康度 ' + rep.beforeScore + ' → ' + rep.afterScore + ' 分（自动修复 ' + rep.fixedTotal + ' 项）。'; render(); });
      return;
    }
    if (act === 'cf-resolve') { var cfItem = lastClaimConflicts[+a.dataset.i]; if (cfItem) resolveConflictAction(cfItem, a.dataset.how); return; }
    if (act === 'ins-promote') { promoteInsightAction(a.dataset.id).then(function (rep) { if (rep && rep.ok) { ui.tab = 'pages'; lsSet(TAB_KEY, 'pages'); ui.sel.pages = rep.pageId; render(); } }); return; }
    if (act === 'td-ask') { capGo('ask'); return; }
    if (act === 'td-note') { capGo('note'); return; }
    if (act === 'td-file') { $('td-file').click(); return; }
    if (act === 'td-new') { ui.tab = 'pages'; lsSet(TAB_KEY, 'pages'); ui.sel.pages = null; startPage(null); return; }
    if (act === 'td-sample') { var sm = [{ inputs: [SAMPLE_ZH] }].concat(DEMO ? [{ inputs: [{ text: DEMO.text, title: DEMO.title, url: DEMO.url }] }] : [])[+a.dataset.i]; if (sm) capRun(sm.inputs, sm.inputs[0].title); return; }
    if (act === 'td-lint') { lsSet(LOOK_KEY, 'console'); setTab('brain'); setTimeout(function () { if (brain && brain.submit) brain.submit('lint'); }, 400); return; }
    if (act === 'td-q') { if (!guard()) return; ui.tab = a.dataset.to; lsSet(TAB_KEY, ui.tab); ui.fresh = true; if (a.dataset.run !== undefined) ui.run = a.dataset.run || null; ui.sel[ui.tab] = null; ui.ins = null; render(); window.scrollTo(0, 0); return; }
    if (act === 'td-open') {
      if (a.dataset.to) return setTab(a.dataset.to);
      if (a.dataset.new) { ui.tab = 'pages'; lsSet(TAB_KEY, 'pages'); ui.sel.pages = null; ui.q = ''; return startPage(null, a.dataset.new); }
      var tid = a.dataset.id; if (!tid) return;
      if (/^src_/.test(tid)) { if (!guard()) return; ui.tab = 'sources'; lsSet(TAB_KEY, 'sources'); ui.sel.sources = tid; ui.imp = null; ui.edit = false; return render(); }
      return openNode(tid);
    }
    if (act === 'tool') { ui.tool = a.dataset.v; ui.rv = { shown: false, done: 0 }; render(); return; }
    if (act === 'tool-new') { ui.tab = 'pages'; lsSet(TAB_KEY, 'pages'); ui.sel.pages = null; ui.q = ''; startPage(null, a.dataset.title); return; }
    if (act === 'card-flip') { ui.rv = ui.rv || { done: 0 }; ui.rv.shown = !ui.rv.shown; a.classList.toggle('flip', ui.rv.shown); var gr = main.querySelector('.tk-grade'); if (gr) { gr.classList.toggle('wait', !ui.rv.shown); Array.prototype.forEach.call(gr.querySelectorAll('.yes, .no'), function (b) { b.disabled = !ui.rv.shown; }); } return; }
    if (act === 'card-grade') { var cs = cardStates(); cs[a.dataset.id] = EG.grade(cs[a.dataset.id], a.dataset.ok === '1', Date.now()); lsSet(CARD_KEY + ns, JSON.stringify(cs)); ui.rv = { shown: false, done: ((ui.rv && ui.rv.done) || 0) + 1 }; render(); return; }
    if (act === 'ec-run') { if (ui.tab !== 'home') { ui.tab = 'home'; } ecRun(); return; }
    if (act === 'ec-go') {
      var g = ui.ec && ui.ec.steps[+a.dataset.i] && ui.ec.steps[+a.dataset.i].go; if (!g) return;
      if (g.tool) { ui.tool = g.tool; ui.rv = { shown: false, done: 0 }; render(); var tb = main.querySelector('.tk-tabs'); if (tb) tb.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      if (g.mode) { ui.stageMode = g.mode; lsSet(LOOK_KEY, 'engines'); }
      if (g.tab === 'review') ui.run = 'links';
      if (g.id) ui.sel[g.tab] = g.id;
      ui.tab = g.tab; ui.fresh = true; render(); window.scrollTo(0, 0); return;
    }
    if (act === 'look') { lsSet(LOOK_KEY, a.dataset.v); render(); return; }
    if (act === 'gview') { lsSet(GVIEW_KEY, a.dataset.v); render(); return; }
    if (act === 'case') { if ((a.dataset.id || '') !== (ui.caseId || '')) openCase(a.dataset.id || ''); return; }
    if (act === 'case-reset') { if (ui.caseId) openCase(ui.caseId, true); return; }
    if (act === 'go') {
      if (!guard()) return;
      var dest = a.dataset.to; ui.tab = dest; lsSet(TAB_KEY, dest); ui.edit = false; ui.draft = null; ui.dirty = false; ui.hist = null; ui.imp = null; ui.q = '';
      if (a.dataset.id) ui.sel[dest] = a.dataset.id;
      ui.ins = null; ui.cmp = null;
      if (dest === 'review') ui.run = null;
      render(); window.scrollTo({ top: 0, behavior: 'smooth' }); return;
    }
    if (act === 'open' && tab === 'review') { ui.run = a.dataset.id; ui.choice = {}; render(); return; }
    if (act === 'back' && tab === 'review') { ui.run = ''; render(); return; }
    if (act === 'ingest-plan') {
      var sid = ui.sel.sources;
      store.permissions().then(function (perms) { ui.ingest = { sourceId: sid, perms: perms, est: AG.estimate([cache.sources[sid]], perms), local: isLocal() }; render(); });
      return;
    }
    if (act === 'ingest-start') { startIngest(); return; }
    if (act === 'ingest-stop') { if (ui.ingest && ui.ingest.ctl) ui.ingest.ctl.abort(); return; }
    if (act === 'ingest-cancel') { if (ui.ingest && ui.ingest.running) return; if (ui.ingest) clearTimeout(ui.ingest.timer); ui.ingest = null; render(); return; }
    if (act === 'demo') { runDemo(); return; }
    if (act === 'demo-ask') { $('lk-ask-q').value = a.dataset.q; askAI(a.dataset.q); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (act === 'viz-stage' || act === 'viz-piece' || act === 'viz-play') {
      var vg = ui.ingest; if (!vg || !vg.traces) return;
      if (act === 'viz-play') { if (vg.playing) { vg.playing = false; clearTimeout(vg.timer); paintViz(); } else vizPlay(vg, vg.stage >= STAGES.length - 1 ? 0 : vg.stage); }
      else { vg.playing = false; clearTimeout(vg.timer); if (act === 'viz-stage') vg.stage = +a.dataset.i; else vg.piece = Math.max(0, Math.min(vg.traces.length - 1, (vg.piece || 0) + (+a.dataset.d))); paintViz(); }
      var vb = main.querySelector(act === 'viz-play' ? '#lk-viz [data-act="viz-play"]' : '#lk-viz .lk-steps [aria-current="step"]'); if (vb) vb.focus({ preventScroll: true });
      return;
    }
    if (act === 'go-perms') { ui.ingest = null; setTab('perms'); return; }
    if (act === 'open-run') { if (ui.ingest) clearTimeout(ui.ingest.timer); ui.ingest = null; ui.run = a.dataset.id; ui.choice = {}; setTab('review'); return; }
    if (act === 'link-run') { startLink(a.dataset.engine === 'local'); return; }
    if (act === 'link-stop') { if (ui.link && ui.link.ctl) ui.link.ctl.abort(); return; }
    if (act === 'link-confirm' || act === 'link-reject' || act === 'link-restore') { decideLink(a.dataset.id, act === 'link-confirm' ? 'confirmed' : act === 'link-reject' ? 'rejected' : 'suggested'); return; }
    if (act === 'review-accept' || act === 'review-accept-close') { submitReview(act === 'review-accept' ? 'accept' : 'close'); return; }
    if (act === 'review-reject-all') { if (confirm('拒绝这次整理里所有还没处理的建议？')) submitReview('reject'); return; }
    if (act === 'open-node') { openNode(a.dataset.id); return; }
    if (act === 'ins-run') { runSynth(a.dataset.engine === 'local'); return; }
    if (act === 'ins-stop') { if (ui.ins && ui.ins.ctl) ui.ins.ctl.abort(); return; }
    if (act === 'ins-review' || act === 'ins-confirm' || act === 'ins-reject' || act === 'ins-draft') {
      if (act === 'ins-reject' && !confirm('否决这条洞察？它会留在列表里；只要依据的内容不变，就不会再被生成。')) return;
      setInsight(a.dataset.id, { 'ins-review': 'Reviewed', 'ins-confirm': 'Confirmed', 'ins-reject': 'Rejected', 'ins-draft': 'Draft' }[act]); return;
    }
    if (act === 'ins-redo') { redoInsight(a.dataset.id); return; }
    if (act === 'ins-unrelate') { if (ui.draft && ui.draft.related) { ui.draft.related = ui.draft.related.filter(function (x) { return x !== a.dataset.id; }); ui.dirty = true; render(); } return; }
    if (act === 'open') { if (!guard()) return; ui.sel[key] = a.dataset.id; ui.edit = false; ui.draft = null; ui.dirty = false; ui.hist = null; ui.showRev = null; ui.cmp = null; ui.imp = null; if (tab === 'insights') ui.ins = null; render(); return; }
    if (act === 'back') { if (ui.ins && ui.ins.running) return; ui.sel[key] = null; ui.hist = null; ui.imp = null; ui.ins = null; render(); return; }
    if (act === 'new') {
      if (!guard()) return;
      if (tab === 'insights') { ui.edit = false; ui.draft = null; ui.dirty = false; ui.hist = null; ui.ins = { picks: {}, mode: 'synthesize' }; render(); return; }
      if (tab === 'sources') { ui.imp = ui.imp || { title: '', url: '', text: '', cards: null, bid: '', cq: '', picked: {}, report: null }; render(); return; }
      ui.sel[key] = null; if (tab === 'pages') startPage(null); else startDecision(null); return;
    }
    if (act === 'open-src' || act === 'open-page') {
      if (!guard()) return;
      var to = act === 'open-src' ? 'sources' : 'pages';
      ui.tab = to; lsSet(TAB_KEY, to); ui.sel[to] = a.dataset.id; ui.imp = null; ui.edit = false; ui.draft = null; ui.dirty = false; ui.hist = null; ui.q = '';
      render(); return;
    }
    if (act === 'src-page') {
      var src = cache.sources[ui.sel.sources]; if (!src) return;
      var dr = IM.pageDraftFromSource(src), pid = M.pageId(dr.title);
      ui.tab = 'pages'; lsSet(TAB_KEY, 'pages'); ui.q = '';
      store.get('page', pid).then(function (ex) {
        if (ex) { ui.sel.pages = pid; ui.edit = false; render(); toast('已经有“' + ex.title + '”这一页了，已为你打开；可以编辑它，把这份来源的内容加进去'); return; }
        ui.sel.pages = null; startPage(null, dr.title, dr);
      });
      return;
    }
    if (act === 'imp-close') { ui.imp = null; render(); return; }
    if (act === 'pick') { var fi = $('lk-file'); if (fi) fi.click(); return; }
    if (act === 'imp-paste') {
      var x = ui.imp; if (!x.text.trim()) return;
      runImport([{ text: x.text, title: x.title.trim(), url: x.url.trim() }], function (rep) { if (!rep.errors.length) { x.text = ''; x.title = ''; x.url = ''; } });
      return;
    }
    if (act === 'imp-boards') {
      var nh = nativePage(), imp = ui.imp;
      if (!nh) { imp.cards = IM.listCards(readBoards()); render(); return; }
      nh.postMessage({ action: 'boards' }).then(function (t) { return JSON.parse(t); }).catch(function () { return readBoards(); })
        .then(function (bs) { if (ui.imp !== imp) return; imp.cards = IM.listCards(bs); render(); });
      return;
    }
    if (act === 'imp-all-shown') {
      var y = ui.imp; y.cards.filter(function (c) { return (!y.bid || c.bid === y.bid) && matches(y.cq, [c.title, c.list]); }).slice(0, 300).forEach(function (c) { y.picked[c.bid + '|' + c.cardId] = true; });
      render(); return;
    }
    if (act === 'imp-cards') {
      var z = ui.imp, chosen = z.cards.filter(function (c) { return z.picked[c.bid + '|' + c.cardId]; });
      runImport(chosen.map(IM.cardInput), function () { z.picked = {}; });
      return;
    }
    if (act === 'compose') { composePage(); return; }
    if (act === 'dec-confirm') {
      var dc = dcache[ui.sel.decisions]; if (!dc || dc.state !== 'Proposed') return;
      store.put('decision', Object.assign({}, dc, { state: 'Confirmed' }), { baseRev: dc.rev, reason: '确认决定' }).then(function (res) {
        toast(res.ok ? '已确认。从现在起只有你能改这条决定' : '没有保存：' + res.error); ui.hist = null; render();
      });
      return;
    }
    if (act === 'edit') { if (tab === 'pages') startPage(cache.pages[ui.sel.pages]); else if (tab === 'insights') startInsight(icache[ui.sel.insights]); else startDecision(dcache[ui.sel.decisions]); return; }
    if (act === 'cancel') { if (!guard()) return; ui.edit = false; ui.draft = null; ui.dirty = false; render(); return; }
    if (act === 'save') { if (tab === 'pages') savePage(); else if (tab === 'insights') saveInsight(); else saveDecision(); return; }
    if (act === 'hist' || act === 'hist-close') {
      if (act === 'hist-close') { ui.hist = null; ui.cmp = null; render(); return; }
      store.versions(hkind, ui.sel[key]).then(function (vs) { ui.hist = vs; ui.showRev = null; ui.cmp = null; render(); });
      return;
    }
    if (act === 'show-rev') { var r = +a.dataset.rev; ui.showRev = ui.showRev === r ? null : r; ui.cmp = null; render(); return; }
    if (act === 'cmp-prev' || act === 'cmp-cur') {
      var cr = +a.dataset.rev, base = act === 'cmp-prev' ? 'prev' : 'cur';
      ui.cmp = ui.cmp && ui.cmp.rev === cr && ui.cmp.base === base ? null : { rev: cr, base: base }; ui.showRev = null; render(); return;
    }
    if (act === 'restore') {
      var rev = +a.dataset.rev, kind = hkind;
      if (!confirm('把第 ' + rev + ' 版的内容写成新的一版？现在的内容也会留在历史里。')) return;
      store.restore(kind, ui.sel[key], rev).then(function (res) {
        if (!res.ok) return toast('恢复失败：' + res.error);
        toast(res.noop ? '内容和现在一样，不需要恢复' : '已恢复为第 ' + res.doc.rev + ' 版');
        return store.versions(kind, ui.sel[key]).then(function (vs) { ui.hist = vs; ui.showRev = null; ui.cmp = null; render(); });
      });
      return;
    }
    if (act === 'keep-mine' || act === 'keep-theirs') {
      store.resolve(a.dataset.kind, a.dataset.id, act === 'keep-mine' ? 'mine' : 'theirs').then(function (res) { if (res && res.ok === false) toast('没处理成功：' + res.error); else toast('已处理'); render(); paintStatus(); });
      return;
    }
    if (act === 'save-perms') {
      store.permissions().then(function (p) {
        p = M.clone(p);
        main.querySelectorAll('[data-perm]').forEach(function (c) { var m = c.dataset.perm; p.modules[m] = p.modules[m] || {}; p.modules[m][c.dataset.a] = c.checked; });
        p.allowAI = $('lk-allow-ai').checked;
        p.autoLink = $('lk-auto-link').checked;
        lsSet(AUTO_KEY + ns, $('lk-auto-write').checked ? '1' : '0');
        var eng = main.querySelector('input[name="lk-engine"]:checked'); lsSet(ENGINE_KEY, eng && eng.value === 'cloud' ? 'cloud' : null);
        p.maxCallsPerRun = Math.max(1, Math.min(60, Math.round(+$('lk-max-calls').value || 12)));
        p.maxTokensPerCall = Math.max(500, Math.min(6000, Math.round(+$('lk-max-tokens').value || 3000)));
        return store.savePermissions(p);
      }).then(function (res) { toast(res.ok ? '设置已保存' : '保存失败：' + res.error); render(); });
    }
  });
  $('lk-ask').addEventListener('submit', function (e) { e.preventDefault(); var i = $('lk-ask-q'); ask(i.value); i.value = ''; i.blur(); });
  $('lk-ask-ai').addEventListener('click', function () { var i = $('lk-ask-q'); askAI(i.value); });
  $('lk-answer').addEventListener('click', function (e) {
    var b = e.target.closest('[data-ans]'); if (!b) return;
    var k = b.dataset.ans, qa = ui.qa;
    if (k === 'close') { if (qa && qa.ctl) try { qa.ctl.abort(); } catch (x) {} ui.qa = null; return paintAnswer(); }
    if (k === 'stop') { if (qa && qa.ctl) qa.ctl.abort(); else { ui.qa = null; paintAnswer(); } return; }
    if (k === 'ask') { $('lk-ask-q').value = b.dataset.q; return askAI(b.dataset.q); }
    if (!guard()) return;
    if (k === 'perms') { ui.dirty = false; return setTab('perms'); }
    if (k === 'page') return openPage(b.dataset.id);
    if (k === 'decision') { ui.tab = 'decisions'; ui.sel.decisions = b.dataset.id; ui.edit = false; ui.draft = null; ui.dirty = false; ui.hist = null; return render(); }
    if (k === 'import') { ui.dirty = false; ui.tab = 'sources'; ui.edit = false; ui.draft = null; ui.imp = { title: '', url: '', text: '', cards: null, bid: '', cq: '', picked: {}, report: null }; return render(); }
    if (k === 'new' || k === 'save') {
      ui.tab = 'pages'; lsSet(TAB_KEY, 'pages'); ui.sel.pages = null; ui.q = ''; ui.imp = null;
      if (k === 'new') return startPage(null, b.dataset.title);
      return startPage(null, qa.q.replace(/[?？。.!！]+$/, '').slice(0, 80), { type: 'note', markdown: AG.answerMarkdown(qa.a) });
    }
  });
  $('lk-ask-chips').addEventListener('click', function (e) {
    var b = e.target.closest('[data-chip]'); if (!b || !guard()) return;
    ui.tab = 'pages'; lsSet(TAB_KEY, 'pages'); ui.sel.pages = b.dataset.chip; ui.edit = false; ui.draft = null; ui.dirty = false; ui.hist = null; ui.imp = null; ui.q = '';
    render();
  });
  $('lk-sync').addEventListener('click', function () { if (!store) return; store.pull().then(function (n) { render(); toast(n ? '从云端取回 ' + n + ' 处更新' : '已和云端核对'); }); });
  $('lk-login').addEventListener('click', signIn);
  $('lk-export').addEventListener('click', function () {
    if (!store) return;
    store.exportZip().then(function (bytes) {
      var d = new Date(), name = 'living-knowledge-' + d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '.zip';
      var url = URL.createObjectURL(new Blob([bytes], { type: 'application/zip' })), a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      toast('已导出 ' + name);
    }, function (e) { toast('导出失败：' + (e && e.message || e)); });
  });
  window.addEventListener('beforeunload', function (e) { if (ui.dirty) { e.preventDefault(); e.returnValue = ''; } });
  window.addEventListener('online', function () { if (store && cloudOn) store.pull().then(function (n) { if (n) render(); }); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && store && cloudOn && !ui.edit) store.pull().then(function (n) { if (n) render(); }); });

  // ================================================================== Slow Lane: links looked for while the page is open and idle
  /* Not more often than the lanes allow, only when the knowledge changed, never while the user is typing, editing or
     running something themselves. What it finds waits in 审核 like every other suggestion. */
  var LN = window.MinestLKLanes, slowBusy = false, SLOW_KEY = 'minest.lk.slow.', lastTouch = Date.now(), SLOW_IDLE = 20000;
  ['pointerdown', 'keydown', 'input', 'wheel', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, function () { lastTouch = Date.now(); }, { passive: true, capture: true }); });
  function slowState() { try { return JSON.parse(lsGet(SLOW_KEY + ns) || 'null'); } catch (e) { return null; } }
  function slowNote() {
    var st = slowState();
    return st && st.at ? ' 上一次后台整理：' + when(st.at) + (st.engine === 'cloud' ? ' · Minest AI' : ' · 本机') + (st.found ? ' · 提出 ' + st.found + ' 条' : ' · 没有新的建议') + '。' : '';
  }
  function slowTick() {
    if (!LN || !KL || !store || slowBusy || ui.caseId || document.visibilityState !== 'visible' || ui.edit || ui.dirty) return;
    if ((ui.link && ui.link.running) || (ui.ins && ui.ins.running) || (ui.ingest && ui.ingest.running) || ui.insBusy || ui.composing) return;
    if (Date.now() - lastTouch < SLOW_IDLE) return;
    var st = store, name = ns;
    slowBusy = true;
    LN.slowRun(st, slowState(), { transport: transport, local: isLocal() }).then(function (res) {
      if (!res.ran) return;
      var rp = res.rep, fine = rp.status !== 'failed' && rp.status !== 'stopped';
      // a run that failed is tried again later; one that went through is not repeated until something changes
      lsSet(SLOW_KEY + name, JSON.stringify({ at: Date.now(), sig: fine ? res.sig : '', found: rp.suggested.length, engine: res.engine }));
      if (st !== store || !rp.suggested.length) return;
      paintReviewCount(); postStats();
      toast('后台整理：发现 ' + rp.suggested.length + ' 条可能的关联，在“审核”里等你确认');
      if (ui.tab === 'review' && ui.run === 'links' && !ui.dirty) render();
    }, function () {}).then(function () { slowBusy = false; });
  }
  setInterval(slowTick, 15000);

  // ================================================================== Fast Lane: "记为决定" from a Minest AI conversation
  /* The words are kept at once as a source, and a decision is written from them in state Proposed (lk-lanes.js).
     Asked by Minest's own page (the same site: MinestLivingKnowledge.capture) it is saved straight away. Arriving in a
     link (#capture=…, how the app opens this page) it is shown first and saved when the user says so — a link can come
     from anywhere, and nothing is written into the knowledge on a link's word alone. */
  function doCapture(payload) {
    if (!LN || !store) return Promise.resolve({ ok: false, error: '个人知识库还没有打开' });
    // what is recorded from a conversation belongs to the user's own knowledge, never to a case
    lsSet(CASE_SEEN, '1');
    return Promise.resolve(casePending).then(function () { return ui.caseId ? openMine() : null; }).then(function () { return LN.capture(store, payload); }).then(function (res) {
      if (!res.ok) { toast('没有记下来：' + res.error); return res; }
      ui.tab = 'decisions'; lsSet(TAB_KEY, 'decisions'); ui.sel.decisions = res.decision.id;
      ui.edit = false; ui.draft = null; ui.dirty = false; ui.hist = null; ui.cmp = null; ui.q = ''; ui.imp = null; ui.ins = null;
      render(); window.scrollTo(0, 0);
      toast(res.existed ? '这段话之前已经记过，已为你打开那条决定' : '已记下：原话存为来源，决定先标为“提议中”，你确认后才算数');
      return res;
    }, function (e) { toast('没有记下来：' + (e && e.message || e)); return { ok: false, error: String(e && e.message || e) }; });
  }
  function offerCapture() {
    var p = LN && LN.decode(location.hash);
    if (!p) return;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    var b = $('lk-banner'), text = p.text.replace(/\s+/g, ' ').trim();
    b.innerHTML = '<p><b>记为决定？</b> 来自 Minest AI 对话：“' + esc(text.length > 220 ? text.slice(0, 219) + '…' : text) + '”' + (p.cut ? '（太长，后面的部分没有带过来）' : '') + '</p>' +
      '<button type="button" class="lk-btn" data-act="cap-yes">记下来</button><button type="button" class="lk-btn ghost" data-act="cap-no">不记</button>';
    b.hidden = false; b.dataset.cap = '1';
    b.onclick = function (e) {
      var a = e.target.closest('[data-act]'); if (!a) return;
      b.hidden = true; b.onclick = null; delete b.dataset.cap;
      if (a.dataset.act === 'cap-yes' && guard()) doCapture(p);
      if (user) offerGuest();
    };
  }

  // ================================================================== start: this device's last account first (works offline), then the sign-in
  openStore(lsGet(LAST_UID) || 'guest', null).then(function () { offerCapture(); return startFirebase(); });
  window.addEventListener('hashchange', offerCapture);
  window.MinestLivingKnowledge = { store: function () { return store; }, access: function (module) { return store && store.access(module); },
    // for Minest's Knowledge page, which shows this page inside itself
    go: function (tab) { if (!store || !guard()) return false; ui.dirty = false; if (ui.tab === tab) { ui.edit = false; ui.draft = null; render(); } else setTab(tab); window.scrollTo(0, 0); return true; },
    canLeave: function () { return guard(); },
    // Fast Lane, from Minest's own page: { text, context, role, at } → kept at once (see doCapture)
    capture: function (payload) { if (!store || !guard()) return Promise.resolve({ ok: false, error: '还有没保存的修改' }); return doCapture(payload); },
    find: ask, ask: function (q) { $('lk-ask-q').value = q; askAI(q); window.scrollTo(0, 0); },
    stats: stats, setTheme: function (t) { if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t); else document.documentElement.removeAttribute('data-theme'); } };
})();
