/* Minest 个人知识库 · the five local engines as scenes (window.MinestLKScenes) — drawn and worked by hand, like 关联 /
   时间 / 综合. The engines themselves are lk-engines.js; nothing is written here except a recall card's grade,
   through ctx.grade.
     提纲  a tree that grows from left to right; a branch folds when its count is pressed
     覆盖  a ring, one segment for every point of the syllabus; press a segment to see the point and who speaks to it
     术语  tiles that turn over: the term on one side, its definition on the other
     复习  one card: press to turn it, then drag it right (remembered) or left (forgotten)
     查重  two blocks drawn towards each other, as far as they say the same thing
   render(which, el, data, ctx)   ctx: { open(id), newPage(title), states() → { cardId: state }, grade(cardId, ok) } */
(function () {
  'use strict';
  var E = window.MinestLKEngines;
  var reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var COLOR = { concept: 'var(--c1)', person: 'var(--c4)', event: 'var(--c4)', project: 'var(--c2)', topic: 'var(--c5)', howto: 'var(--c3)', note: '#9aa0b8' };
  var LV = { full: '讲到了', part: '提到一点', none: '还没有' };
  var NAMES = [['clusters', '归类'], ['outline', '提纲'], ['coverage', '覆盖'], ['conflicts', '矛盾'], ['dups', '查重']];
  var IC = { clusters: '<circle cx="8" cy="9" r="4.5"/><circle cx="16.5" cy="15" r="3.5"/><circle cx="17" cy="6" r="2"/>', conflicts: '<path d="M13 3 6 13h5l-1 8 8-11h-5z"/>', outline: '<path d="M5 5h14M9 10h10M9 15h10M13 20h6"/><path d="M5 5v10h2M5 10h2"/>', coverage: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5V12l6 6"/>', glossary: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M9 9h6M9 13h4"/>',
    review: '<rect x="3" y="6" width="14" height="12" rx="2.5"/><path d="M7 3h12a2 2 0 0 1 2 2v10"/>', dups: '<rect x="4" y="4" width="11" height="11" rx="2.5"/><rect x="9" y="9" width="11" height="11" rx="2.5"/>', yes: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', no: '<path d="M6 6l12 12M18 6L6 18"/>' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ic(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  function short(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function tw(s) { var w = 0; for (var i = 0; i < s.length; i++) w += s.charCodeAt(i) > 0x2e7f ? 13.5 : 7.4; return w; }
  var none = function (t) { return '<p class="sc-none">' + t + '</p>'; };

  // ---------------------------------------------------------------- 提纲
  function outline(el, d, st) {
    var o = E.outline(d); if (!o.count) return none('还没有知识页。读进一份资料后，这里会长出一棵树。');
    st.col = st.col || {};
    var rows = [], links = [], y = 0, maxD = 0;
    var walk = function (n, depth) {
      var kids = st.col[n.id] ? [] : n.children, me = { n: n, depth: depth, kids: n.children.length };
      maxD = Math.max(maxD, depth);
      if (!kids.length) me.y = y++; else { var ys = kids.map(function (k) { var c = walk(k, depth + 1); links.push([me, c]); return c.y; }); me.y = (ys[0] + ys[ys.length - 1]) / 2; }
      rows.push(me); return me;
    };
    var held = o.roots.filter(function (r) { return r.children.length; }), loose = o.roots.filter(function (r) { return !r.children.length; });
    held.forEach(function (r) { walk(r, 0); y += 0.5; });
    var RH = 40, CW = 200, H = Math.max(80, y * RH + 10), W = (maxD + 1) * CW + 40;
    rows.sort(function (a, b) { return a.depth - b.depth || a.y - b.y; });
    var px = function (r) { return 14 + r.depth * CW; }, py = function (r) { return 24 + r.y * RH; };
    return '<p class="sc-sum"><b>' + o.count + '</b> 页，<b>' + o.placed + '</b> 页有了归属。点圆圈里的数字收起或展开一支。 <button type="button" class="lk-btn ghost" data-run-eng="outline" style="padding:3px 10px;font-size:12px;margin-left:6px">⚡ 编译章节目录与层级关系</button></p>' +
      (held.length ? '<div class="ol-scroll"><svg class="ol" viewBox="0 0 ' + W + ' ' + H + '" style="width:' + W + 'px;height:' + H + 'px" role="img" aria-label="知识的提纲">' +
        rows.map(function (r) { r.w = Math.round(tw(short(r.n.title, 11))) + 34 + (r.kids ? 26 : 0); return ''; }).join('') +
        links.map(function (l, i) { var a = l[0], b = l[1], x1 = px(a) + a.w, x2 = px(b), y1 = py(a), y2 = py(b), m = (x1 + x2) / 2; return '<path class="ol-l" pathLength="1" style="--i:' + (b.depth * 3 + i % 6) + '" d="M' + x1 + ' ' + y1 + 'C' + m + ' ' + y1 + ' ' + m + ' ' + y2 + ' ' + x2 + ' ' + y2 + '"/>'; }).join('') +
        rows.map(function (r, i) {
          return '<g class="ol-n" style="--i:' + (r.depth * 3 + i % 6) + ';--nc:' + (COLOR[r.n.kind] || COLOR.note) + '" transform="translate(' + px(r) + ',' + py(r) + ')"><g class="in"><rect class="b" data-open="' + esc(r.n.id) + '" x="0" y="-15" width="' + r.w + '" height="30" rx="15"/><circle cx="14" r="5.5" class="d"/><text x="26" y="4.5">' + esc(short(r.n.title, 11)) + '</text>' +
            (r.kids ? '<g class="tg" data-fold="' + esc(r.n.id) + '" tabindex="0" role="button" aria-label="' + (st.col[r.n.id] ? '展开' : '收起') + ' ' + esc(r.n.title) + '"><circle cx="' + (r.w - 15) + '" r="10"/><text x="' + (r.w - 15) + '" y="4" text-anchor="middle">' + (st.col[r.n.id] ? '+' : '') + r.kids + '</text></g>' : '') + '</g></g>'; }).join('') + '</svg></div>' : '') +
      (loose.length ? '<p class="sc-h">还没有归属的</p><div class="ol-loose">' + loose.map(function (n, i) { return '<button type="button" data-open="' + esc(n.id) + '" style="--i:' + (i % 12) + ';--nc:' + (COLOR[n.kind] || COLOR.note) + '"><i></i>' + esc(n.title) + '</button>'; }).join('') + '</div>' : '');
  }
  // ---------------------------------------------------------------- 覆盖
  function arc(cx, cy, r, a0, a1) { var p = function (a) { return (cx + Math.cos(a) * r).toFixed(1) + ' ' + (cy + Math.sin(a) * r).toFixed(1); }; return 'M' + p(a0) + 'A' + r + ' ' + r + ' 0 ' + (a1 - a0 > Math.PI ? 1 : 0) + ' 1 ' + p(a1); }
  function coverage(el, d, st) {
    var c = E.coverage(d); if (!c.source) return none('没有找到大纲。大纲是一份带要点列表的来源：每个要点一行，以 “- ” 开头。');
    var n = c.items.length, gap = 0.1, total = 2 * Math.PI - gap * c.groups.length, per = total / n, a = -Math.PI / 2, segs = '', labs = '', i = 0;
    c.groups.forEach(function (g) {
      var k = g.full + g.part + g.none, a0 = a;
      for (var j = 0; j < k; j++, i++) { var it = c.items[i]; segs += '<path class="cv-s ' + it.level + (st.sel === i ? ' on' : '') + '" data-seg="' + i + '" tabindex="0" role="button" aria-label="' + esc(it.text + '，' + LV[it.level]) + '" style="--i:' + i + '" d="' + arc(170, 170, 118, a + 0.012, a + per - 0.012) + '"/>'; a += per; }
      var mid = (a0 + a) / 2, lx = 170 + Math.cos(mid) * 156, ly = 170 + Math.sin(mid) * 156;
      labs += '<text class="cv-g" x="' + lx.toFixed(0) + '" y="' + ly.toFixed(0) + '" text-anchor="' + (Math.cos(mid) > 0.3 ? 'start' : Math.cos(mid) < -0.3 ? 'end' : 'middle') + '">' + esc(short(g.head, 7)) + ' ' + g.full + '/' + k + '</text>';
      a += gap;
    });
    var it = st.sel != null ? c.items[st.sel] : null;
    return '<div class="cv"><svg class="cv-ring" viewBox="-60 -10 460 360" role="group" aria-label="大纲的覆盖">' + segs + labs +
      '<text class="cv-n" x="170" y="168" text-anchor="middle" data-count="' + Math.round(c.full / n * 100) + '">' + (reduce ? Math.round(c.full / n * 100) : 0) + '%</text><text class="cv-t" x="170" y="194" text-anchor="middle">讲到了 ' + c.full + ' / ' + n + '</text></svg>' +
      '<div class="cv-side"><p class="sc-sum">大纲 <b>' + esc(c.source.title) + '</b>：讲到 <b>' + c.full + '</b>，提到一点 <b>' + c.part + '</b>，还没有 <b>' + c.none + '</b>。点环上的一段看那个要点。' + (c.none ? ' <button type="button" class="lk-btn" data-run-eng="scaffold" style="padding:3px 10px;font-size:12px;margin-left:6px">＋ 一键生成薄弱考点脚手架</button>' : '') + '</p>' +
      (it ? '<div class="cv-card ' + it.level + '"><small>' + esc(it.head) + '</small><b>' + esc(it.text) + '</b><span class="lv">' + LV[it.level] + (it.by ? ' · 在“' + esc(it.by) + '”里' : '') + '</span>' +
        (it.pageId ? '<button type="button" class="lk-btn" data-open="' + esc(it.pageId) + '">打开那一页</button>' : '<button type="button" class="lk-btn" data-new="' + esc(it.text.split(/[:：]/)[0].slice(0, 30)) + '">写这一页</button>') + '</div>'
        : '<ul class="cv-groups">' + c.groups.map(function (g, gi) { var k = g.full + g.part + g.none; return '<li style="--i:' + gi + '"><span>' + esc(g.head) + '</span><i><u class="full" style="width:' + g.full / k * 100 + '%"></u><u class="part" style="width:' + g.part / k * 100 + '%"></u></i><em>' + g.full + '/' + k + '</em></li>'; }).join('') + '</ul>') +
      '<p class="cv-key"><span><i class="full"></i>讲到了</span><span><i class="part"></i>提到一点</span><span><i class="none"></i>还没有</span><span class="dim">按用词比较</span></p></div></div>';
  }
  // ---------------------------------------------------------------- 术语
  function glossary(el, d, st) {
    var g = E.glossary(d); if (!g.length) return none('还没有抽出术语。术语来自“X 是…”这样的说法。');
    st.open = st.open || {};
    return '<p class="sc-sum"><b>' + g.length + '</b> 个术语。点一张翻过来看定义。</p><div class="gl">' + g.map(function (x, i) {
      return '<button type="button" class="gl-t' + (st.open[x.term] ? ' flip' : '') + '" data-term="' + esc(x.term) + '" style="--i:' + (i % 16) + '" aria-label="' + esc(x.term + '：' + x.def) + '"><span class="f"><b>' + esc(x.term) + '</b>' + (x.also.length ? '<small>' + esc(x.also.join('、')) + '</small>' : '') + '</span><span class="b"><small>' + esc(x.term) + '</small><em>' + esc(x.def) + '</em><u data-open="' + esc(x.pageId) + '">打开这一页</u></span></button>'; }).join('') + '</div>';
  }
  // ---------------------------------------------------------------- 复习
  function review(el, d, st, ctx) {
    var all = E.cards(d), states = ctx.states(), now = Date.now(), q = E.due(all, states, now, 10);
    if (!all.length) return none('还没有可以出卡的说法。卡片来自知识页里的说法：把其中一个关键词留空。');
    var learned = all.filter(function (c) { return states[c.id] && states[c.id].n >= 2; }).length, C = 2 * Math.PI * 30, c = q[0];
    var ring = '<svg class="rv-ring" viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="30"/><circle class="v" cx="38" cy="38" r="30" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + (C * (1 - learned / all.length)).toFixed(1) + '"/><text x="38" y="43" text-anchor="middle">' + learned + '/' + all.length + '</text></svg>';
    var head = '<div class="rv-top">' + ring + '<p class="sc-sum">现在该看 <b>' + q.length + '</b> 张。点卡片翻面，再往右拖是记得、往左拖是忘了。记得的隔 1、3、7、16、35、80 天再来。</p></div>';
    if (!c) return head + '<div class="rv-rest">' + ic(IC.yes) + '<b>今天的都看完了</b><small>' + (st.done ? '这一轮看了 ' + st.done + ' 张。' : '') + '到时间的卡片会再排进来。</small></div>';
    return head + '<div class="rv"><div class="rv-under"></div><div class="rv-card' + (st.shown ? ' flip' : '') + '" data-card="' + esc(c.id) + '" data-page="' + esc(c.pageId) + '" tabindex="0" role="button" aria-label="' + (st.shown ? '答案：' + esc(c.answer) : '点一下看答案') + '">' +
      '<span class="f"><small>' + esc(c.title) + '</small><b>' + esc(c.front).replace('____', '<u></u>') + '</b><em>点一下看答案</em></span><span class="b"><small>' + esc(c.title) + '</small><b>' + esc(c.full).replace(esc(c.answer), '<mark>' + esc(c.answer) + '</mark>') + '</b></span></div>' +
      '<div class="rv-acts' + (st.shown ? '' : ' wait') + '"><button type="button" class="no" data-grade="0"' + (st.shown ? '' : ' disabled') + ' aria-label="忘了">' + ic(IC.no) + '</button><button type="button" class="lk-btn ghost" data-open="' + esc(c.pageId) + '">看这一页</button><button type="button" class="yes" data-grade="1"' + (st.shown ? '' : ' disabled') + ' aria-label="记得">' + ic(IC.yes) + '</button></div></div>';
  }
  // ---------------------------------------------------------------- 查重
  function dups(el, d) {
    var x = E.duplicates(d); if (!x.length) return none('没有发现说了两遍的内容。');
    el.__dups = x;
    return '<p class="sc-sum">找到 <b>' + x.length + '</b> 处很像的内容。点中间的“合并”会把两边的原文出处汇到一起，不丢来源。</p><ul class="dp">' + x.slice(0, 12).map(function (p, i) {
      var side = function (s, k) { return '<button type="button" class="' + k + '" data-open="' + esc(s.pageId) + '"><small>' + esc(s.title) + '</small><span>' + esc(short(s.text, 70)) + '</span></button>'; };
      return '<li style="--i:' + i + ';--s:' + p.score + '">' + side(p.a, 'a') + '<i><b>' + Math.round(p.score * 100) + '</b>%' + (p.kind === 'claim' ? '<u data-merge="' + i + '" role="button" tabindex="0" style="display:block;margin-top:4px;font-size:11px;color:var(--accent);cursor:pointer;text-decoration:none">⇄ 合并</u>' : '') + '</i>' + side(p.b, 'b') + '</li>'; }).join('') + '</ul>';
  }

  // ---------------------------------------------------------------- 归类: groups as bubbles, the best-tied page in the middle
  function clusters(el, d) {
    var c = E.clusters(d); if (!c.groups.length && !c.alone.length) return none('还没有知识页。');
    if (!c.groups.length) return none('还没有连在一起的页。先整理一次，这里就会分出组来。');
    return '<p class="sc-sum">分成 <b>' + c.groups.length + '</b> 组，另有 <b>' + c.alone.length + '</b> 页还没有和谁连上。每一组以连得最多的那一页命名。 <button type="button" class="lk-btn ghost" data-run-eng="clusters" style="padding:3px 10px;font-size:12px;margin-left:6px">⚡ 自动写入主题分组标签</button></p><div class="cl">' + c.groups.map(function (g, gi) {
      var n = g.pages.length, R = 54 + Math.min(40, n * 5), S = (R + 46) * 2;
      return '<svg class="cl-g" style="--i:' + gi + '" viewBox="0 0 ' + S + ' ' + S + '" width="' + S + '" height="' + S + '" role="group" aria-label="' + esc(g.name) + ' 组，' + n + ' 页"><circle class="cl-b" cx="' + S / 2 + '" cy="' + S / 2 + '" r="' + (R + 22) + '"/>' +
        g.pages.slice(1, 13).map(function (p, i, a) { var an = -Math.PI / 2 + i * 2 * Math.PI / a.length, x = S / 2 + Math.cos(an) * R, y = S / 2 + Math.sin(an) * R; return '<line class="cl-l" pathLength="1" style="--j:' + i + '" x1="' + S / 2 + '" y1="' + S / 2 + '" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '"/><g class="cl-n" style="--j:' + i + ';--nc:' + (COLOR[p.kind] || COLOR.note) + '" data-open="' + esc(p.id) + '" transform="translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ')"><circle r="9"/><text y="22" text-anchor="middle">' + esc(short(p.title, 6)) + '</text></g>'; }).join('') +
        '<g class="cl-n hub" style="--nc:' + (COLOR[g.pages[0].kind] || COLOR.note) + '" data-open="' + esc(g.pages[0].id) + '" transform="translate(' + S / 2 + ',' + S / 2 + ')"><circle r="17"/><text y="34" text-anchor="middle">' + esc(short(g.name, 8)) + '</text></g></svg>'; }).join('') + '</div>' +
      (c.alone.length ? '<p class="sc-h">还没有连上的</p><div class="ol-loose">' + c.alone.map(function (n, i) { return '<button type="button" data-open="' + esc(n.id) + '" style="--i:' + (i % 12) + ';--nc:' + (COLOR[n.kind] || COLOR.note) + '"><i></i>' + esc(n.title) + '</button>'; }).join('') + '</div>' : '');
  }
  // ---------------------------------------------------------------- 矛盾: two blocks pushed apart + 1-click resolver
  function conflicts(el, d) {
    var x = E.conflicts(d); if (!x.length) return none('没有发现互相打架的说法。');
    el.__cfs = x;
    var tag = { marked: '已标为矛盾', link: '确认的矛盾', number: '数字不一致', maybe: '可能矛盾' };
    return '<p class="sc-sum">找到 <b>' + x.length + '</b> 处互相冲突或数字不一致的说法，可直接在中间一键裁决：</p><ul class="dp cf">' + x.slice(0, 12).map(function (p, i) {
      var side = function (s, k) { return '<button type="button" class="' + k + '" data-open="' + esc(s.pageId) + '"><small>' + esc(s.title) + '</small><span>' + esc(short(s.text, 70)) + '</span></button>'; };
      return '<li style="--i:' + i + ';--s:.2">' + side(p.a, 'a') +
        '<i><b>⚡</b>' + esc(p.why || tag[p.kind] || '可能矛盾') +
          '<span style="display:flex;gap:4px;justify-content:center;margin-top:5px"><u data-res-cf="' + i + '" data-how="keep-a" role="button" tabindex="0" style="padding:1px 5px;border-radius:4px;border:1px solid var(--line);color:var(--ink);cursor:pointer;text-decoration:none">存左</u><u data-res-cf="' + i + '" data-how="keep-b" role="button" tabindex="0" style="padding:1px 5px;border-radius:4px;border:1px solid var(--line);color:var(--ink);cursor:pointer;text-decoration:none">存右</u><u data-res-cf="' + i + '" data-how="coexist" role="button" tabindex="0" style="padding:1px 5px;border-radius:4px;border:1px solid var(--line);color:var(--mute);cursor:pointer;text-decoration:none">并存</u></span>' +
        '</i>' + side(p.b, 'b') + '</li>'; }).join('') + '</ul>';
  }

  var VIEW = { clusters: clusters, conflicts: conflicts, outline: outline, coverage: coverage, glossary: glossary, review: review, dups: dups };
  function render(which, el, d, ctx) {
    if (!VIEW[which] || which === 'glossary' || which === 'review') which = 'clusters';
    var st = el.__st && el.__st.which === which ? el.__st : (el.__st = { which: which });
    el.__d = d; el.__ctx = ctx;
    el.className = 'sc sc-' + which + (st.seen || reduce ? '' : ' fresh'); st.seen = true;
    el.innerHTML = VIEW[which](el, d, st, ctx);
    // the number in the middle of the ring counts up once
    var cn = el.querySelector('.cv-n[data-count]');
    if (cn && !reduce && !st.counted) { st.counted = true; var to = +cn.getAttribute('data-count'), t0 = 0; (function step(now) { if (!t0) t0 = now; var k = Math.min(1, (now - t0) / 700); cn.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))) + '%'; if (k < 1 && cn.isConnected) requestAnimationFrame(step); })(performance.now()); requestAnimationFrame(function () {}); }
    else if (cn) cn.textContent = cn.getAttribute('data-count') + '%';
    if (which === 'review') bindCard(el);
    if (el.__bound) return; el.__bound = true;
    var again = function () { render(el.__st.which, el, el.__d, el.__ctx); };
    el.addEventListener('click', function (e) {
      var t = e.target, s = el.__st, c = el.__ctx, b;
      if ((b = t.closest('[data-fold]'))) { var id = b.getAttribute('data-fold'); s.col[id] = !s.col[id]; return again(); }
      if ((b = t.closest('[data-open]'))) { e.stopPropagation(); return c.open(b.getAttribute('data-open')); }
      if ((b = t.closest('[data-new]'))) return c.newPage(b.getAttribute('data-new'));
      if ((b = t.closest('[data-seg]'))) { var i = +b.getAttribute('data-seg'); s.sel = s.sel === i ? null : i; return again(); }
      if ((b = t.closest('[data-term]'))) { var k = b.getAttribute('data-term'); s.open[k] = !s.open[k]; return b.classList.toggle('flip', s.open[k]); }
      if ((b = t.closest('[data-run-eng]'))) { e.stopPropagation(); if (c.runEng) c.runEng(b.getAttribute('data-run-eng')); return; }
      if ((b = t.closest('[data-res-cf]'))) { e.stopPropagation(); var cf = el.__cfs && el.__cfs[+b.getAttribute('data-res-cf')]; if (cf && c.resolveCf) c.resolveCf(cf, b.getAttribute('data-how')); return; }
      if ((b = t.closest('[data-merge]'))) { e.stopPropagation(); var pair = el.__dups && el.__dups[+b.getAttribute('data-merge')]; if (pair && c.merge) c.merge(pair); return; }
      if ((b = t.closest('[data-grade]'))) return grade(el, b.getAttribute('data-grade') === '1');
    });
    el.addEventListener('keydown', function (e) { if (e.key !== 'Enter' && e.key !== ' ') return; var b = e.target.closest('[data-fold], [data-seg], .rv-card'); if (!b) return; e.preventDefault(); if (b.classList.contains('rv-card')) flip(el); else b.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
  }
  function flip(el) { var s = el.__st, card = el.querySelector('.rv-card'); if (!card) return; s.shown = !s.shown; card.classList.toggle('flip', s.shown); var a = el.querySelector('.rv-acts'); a.classList.toggle('wait', !s.shown); Array.prototype.forEach.call(a.querySelectorAll('.yes, .no'), function (b) { b.disabled = !s.shown; }); }
  function grade(el, ok) {
    var s = el.__st, card = el.querySelector('.rv-card'); if (!card || s.busy) return; s.busy = true;
    var done = function () { el.__ctx.grade(card.getAttribute('data-card'), ok); s.busy = false; s.shown = false; s.done = (s.done || 0) + 1; render('review', el, el.__d, el.__ctx); };
    if (reduce) return done();
    card.style.transition = 'transform 240ms cubic-bezier(0.23, 1, 0.32, 1), opacity 240ms cubic-bezier(0.23, 1, 0.32, 1)'; card.style.transform = 'translateX(' + (ok ? 120 : -120) + '%) rotate(' + (ok ? 9 : -9) + 'deg)'; card.style.opacity = '0';
    setTimeout(done, 230);
  }
  // the card follows the finger once it shows its answer; a press without a drag turns it over
  function bindCard(el) {
    var card = el.querySelector('.rv-card'); if (!card) return; var d = null;
    card.addEventListener('pointerdown', function (e) { d = { x: e.clientX, on: false, id: e.pointerId }; });
    card.addEventListener('pointermove', function (e) {
      if (!d || !el.__st.shown) return; var dx = e.clientX - d.x;
      if (!d.on) { if (Math.abs(dx) < 8) return; d.on = true; try { card.setPointerCapture(d.id); } catch (x) {} card.style.transition = 'none'; }
      card.style.transform = 'translateX(' + dx + 'px) rotate(' + (reduce ? 0 : dx / 26) + 'deg)'; card.setAttribute('data-lean', dx > 60 ? 'yes' : dx < -60 ? 'no' : '');
    });
    var end = function (e) {
      if (!d) return; var was = d; d = null;
      if (!was.on) return flip(el);
      var dx = e.clientX - was.x; if (Math.abs(dx) > 110) return grade(el, dx > 0);
      card.style.transition = 'transform 260ms cubic-bezier(0.23, 1, 0.32, 1)'; card.style.transform = ''; card.removeAttribute('data-lean');
    };
    card.addEventListener('pointerup', end); card.addEventListener('pointercancel', function () { d = null; card.style.transform = ''; });
  }
  function bar(cur, attr) { return NAMES.map(function (n) { return '<button type="button" ' + (attr || 'data-eng') + '="' + n[0] + '" aria-pressed="' + (n[0] === cur) + '">' + ic(IC[n[0]]) + '<span>' + n[1] + '</span></button>'; }).join(''); }
  window.MinestLKScenes = { render: render, NAMES: NAMES, IC: IC, bar: bar, is: function (m) { return !!VIEW[m] && m !== 'glossary' && m !== 'review'; } };
})();
