/* Minest · 卡片博物馆 (Card Museum) 1.0 — a whole board set out in the voxel world in one tap.
   The exhibition engine (ui/world-displays.js) shows one list at a time, and a display machine
   (ui/world-machines.js) is placed by hand. The museum is the step above both: every list of the island's board
   becomes one station, the curator picks for each either a machine you operate or a fixture you look at — whichever
   suits its cards, and not the same thing twice in a row — and the stations are set out one after another along a
   route beside you, each with a guide post (which station, which list, how many cards, how it is shown).
   · 🏛 一键卡片博物馆 shows the plan first (station, choice, reason); 🎲 gives another mix; ✦ builds it as ONE undo step.
   · ▶ 导览 walks the route station by station; at a machine, 🔍 走近操作 opens it.
   · 🧹 撤馆 takes the museum down (one undo step). Cards are only referenced, a list is never changed.
   A station's pieces carry mu (the museum) and ms (its number); the guide post is a fixture of kind "guide".
   The pure part (what a list is like, which machine suits it, the plan) also loads in node for tests. */
(function (root) {
  'use strict';
  var VERSION = '1.0', MAX_STATIONS = 10;

  /* ================================================================ pure: what a list is like */
  var STEP = /^\s*(第\s*[0-9一二三四五六七八九十]+|step\s*\d+|\d+\s*[.、)）:：]|[①-⑩])/i, YEAR = /(?:^|[^0-9])(1[0-9]{3}|20[0-9]{2})(?![0-9])/;
  function facts(L) {
    var cards = (L && L.cards) || [], n = cards.length, f = { n: n, pics: 0, dated: 0, steps: 0, short: 0 };
    cards.forEach(function (c) {
      var t = String(c.title || '');
      if (c.pic) f.pics++;
      if (c.date || c.due || c.dueDate || YEAR.test(t)) f.dated++;
      if (STEP.test(t)) f.steps++;
      if (Array.from(t).length <= (/[\u3400-\u9fff]/.test(t) ? 8 : 16)) f.short++;
    });
    return f;
  }
  /* which machines suit this list, best first, each with its reason. avail: the machines this page has. */
  var MACHINE = {
    carousel: ['🎠', '旋转明信片展架'], rolodex: ['📇', '旋转卡片档案轮'], flip: ['🗞', '翻页转轮'], paternoster: ['🛗', '循环升降货架'], splitflap: ['🛫', '机械翻牌清单机'], sorter: ['🏭', '自动文字分拣机'],
    drum: ['🥁', '文字滚筒'], ferris: ['🎡', '文字摩天轮'], jukebox: ['📻', '点唱机清单'], retype: ['🌌', '自重组文字群'], comic: ['💬', '漫画式空间文字']
  };
  function pickMachine(L, avail) {
    var f = facts(L), n = f.n, sc = {}, why = {};
    function add(k, v, w) { if (avail && avail.indexOf(k) < 0) return; if (!(k in sc) || v > sc[k]) { sc[k] = v; why[k] = w; } }
    if (n < 2) return [];
    var pic = f.pics / n, seq = Math.max(f.dated, f.steps) / n, short = f.short / n;
    if (pic >= 0.5) add('carousel', 7, f.pics + ' 张有图：像明信片插满旋转架，转着看');
    if (seq >= 0.6 && n >= 3) add('comic', 7, '标题带步骤或年份：排成分镜，按先后讲');
    if (n >= 6 && n <= 12) add('ferris', 6, n + ' 张：一厢一张，摩天轮转一圈看完');
    if (n >= 13) add('paternoster', 6, n + ' 张很多：八层托盘循环升降，按层找');
    if (n >= 8 && pic < 0.5) add('rolodex', 5, '多是文字卡：档案轮按首字母一拨就到');
    if (short >= 0.7 && n >= 4) add('splitflap', 5, '标题都很短：翻牌机一行一条，哗啦啦翻出来');
    if (n >= 10) add('flip', seq >= 0.3 ? 5 : 4, n + ' 张：摇手柄，一张张翻落');
    if (n >= 5 && n <= 24) add('jukebox', 4, '点哪张，机械臂就取哪张上台');
    if (short >= 0.7 && n >= 6) add('drum', 4, '短标题：刻在滚筒上，转到哪读到哪');
    if (n >= 8) add('sorter', 3, n + ' 张：传送带把卡片分拣进格子');
    if (n >= 3 && n <= 24) add('retype', 2, '文字自己飞起来，重组成另一种排法');
    if (n >= 2 && n <= 9) add('comic', 3, n + ' 张：一面故事板墙');
    add('carousel', 1, '通用：插进旋转展架');
    return Object.keys(sc).sort(function (a, b) { return sc[b] - sc[a] || a.localeCompare(b); }).map(function (k) { return { type: k, score: sc[k], why: why[k] }; });
  }
  /* the whole board as stations. o: { avail: machine types here, curate: list → [{kind, why, score}], kinds: {kind: {name, icon}},
     seed: another mix, max }. Machines and fixtures take turns where both suit; no machine twice until every one that
     suits has been used; a fixture kind at most twice. */
  function planMuseum(lists, o) {
    o = o || {};
    var out = [], usedM = {}, usedF = {}, seed = o.seed | 0, lastShow = null;
    (lists || []).filter(function (L) { return L && L.cards && L.cards.length; }).slice(0, o.max || MAX_STATIONS).forEach(function (L, i) {
      var ms = pickMachine(L, o.avail), fs = o.curate ? (o.curate(L) || []) : [];
      if (seed && ms.length > 1) ms = ms.slice(seed % ms.length).concat(ms.slice(0, seed % ms.length)).sort(function (a, b) { return (b.score >= 4) - (a.score >= 4); });
      var m = ms.filter(function (x) { return !usedM[x.type]; })[0] || null, f = fs.filter(function (x) { return (usedF[x.kind] || 0) < 2; })[0] || fs[0] || null;
      var wantMachine = (i + seed) % 2 === 0 ? true : lastShow !== 'machine';
      var useM = m && (!f || (m.score >= 4 && (wantMachine || m.score > (f.score || 0) + 1)));
      if (!useM && !f && ms[0]) { m = ms[0]; useM = true; }
      if (!useM && !f) return;
      var st = { list: L.id, title: L.title, n: L.cards.length, no: out.length + 1 };
      if (useM) { usedM[m.type] = 1; st.show = 'machine'; st.type = m.type; st.icon = MACHINE[m.type][0]; st.name = MACHINE[m.type][1]; st.why = m.why; }
      else { usedF[f.kind] = (usedF[f.kind] || 0) + 1; st.show = 'fixture'; st.kind = f.kind; var K = (o.kinds || {})[f.kind] || {}; st.icon = K.icon || '🖼'; st.name = K.name || f.kind; st.why = f.why; }
      lastShow = st.show; out.push(st);
    });
    return out;
  }
  var PURE = { VERSION: VERSION, facts: facts, pickMachine: pickMachine, planMuseum: planMuseum, MACHINE: MACHINE, MAX_STATIONS: MAX_STATIONS };
  if (typeof module === 'object' && module.exports) { module.exports = PURE; return; }
  if (root.MinestMuseum && root.MinestMuseum.VERSION === VERSION) return;
  var VD = root.MinestVoxelDisplays; if (!VD || !VD._ || !VD._.exhibit) { if (root.console) console.warn('卡片博物馆: needs the voxel exhibition engine 70.1'); return; }
  var U = VD._, T = U.T, esc = U.esc;
  function MC() { return root.MinestMachines || null; }
  function avail() { var m = MC(); return m && m.record ? m.catalog.filter(function (c) { return c.ready; }).map(function (c) { return c.id; }) : []; }

  /* ================================================================ the plan for this island's board */
  var ui = { open: false, seed: 0, at: -1 };
  function lists(ctx) { return U.index(ctx.host.boardId()).lists; }
  function plan(ctx) { return planMuseum(lists(ctx), { avail: avail(), curate: U.curate, kinds: VD.KINDS, seed: ui.seed }); }
  function stations(ctx) {   // the museum that stands here: its stations in order, each with its pieces and its guide post
    var by = {}, mu = null;
    U.list(ctx.host).forEach(function (d) { if (!d.mu) return; mu = mu || d.mu; if (d.mu !== mu) return; var s = by[d.ms] || (by[d.ms] = { no: d.ms, pieces: [], guide: null }); if (d.kind === 'guide') s.guide = d; else s.pieces.push(d); });
    return { mu: mu, list: Object.keys(by).map(Number).sort(function (a, b) { return a - b; }).map(function (k) { return by[k]; }).filter(function (s) { return s.pieces.length; }) };
  }

  /* ================================================================ building it: one station after another along a route */
  function build(ctx) {
    var host = ctx.host, P = plan(ctx); if (!P.length) return ctx.toast('这座岛的看板还没有卡片 · 先在看板里加几张');
    var ix = U.index(host.boardId()), v = host.view(), others = U.list(host).filter(function (d) { return !d.mu; }), made = [], skipped = [], mu = U.uid('mu');
    var face = U.rotToward(-v.fx, -v.fz), along = U.ALONG[face], cur = { x: v.x, z: v.z, y: v.y }, m = MC();
    /* every station keeps room in front of it to stand and look (APRON blocks): the place is searched for the
       station and its apron as one footprint, and the apron stays reserved while the later stations are placed */
    var APRON = 4, F = U.FRONT[face], aprons = [], gn = 0, skippedPosts = 0;
    function footprint(w, dp) {
      var g = U.snap({ id: '_apron' + (gn++), kind: 'guide', w: w, d: dp + APRON, h: 3, rot: face, x: cur.x, z: cur.z, y: 0, it: [] }), taken = others.concat(made, aprons);
      var s = U.near(host, g, taken, cur.y, 18, true); if (!s.ok) s = U.near(host, g, taken, cur.y, 18, false);
      return s.ok ? { g: g, y: s.y, x: g.x - F[0] * APRON / 2, z: g.z - F[1] * APRON / 2 } : null;
    }
    P.forEach(function (st) {
      var L = U.listOf(ix, st.list), pieces = [], fp = null, no = made.filter(function (q) { return q.kind === 'guide'; }).length + skippedPosts + 1;
      if (st.show === 'machine' && m) {
        var d = m.record(st.type, L);
        if (d && (fp = footprint(d.w, d.d))) {
          d.id = mu + '-' + no + '-m'; d.x = fp.x; d.z = fp.z; d.rot = face; U.snap(d);
          var sm = U.site(host, d, others.concat(made), fp.y - 1); if (sm.ok) { d.y = sm.y; pieces = [d]; }
        }
      }
      if (!pieces.length) {
        var kind = st.kind || ((U.curate(L)[0] || {}).kind);
        if (kind) {
          var K = VD.KINDS[kind], nf = Math.min(4, Math.ceil(L.cards.length / U.capOf(kind)));
          fp = footprint(nf * K.w + (nf - 1), K.d);
          if (fp) pieces = U.exhibit(host, others.concat(made), L, kind, { x: fp.x, z: fp.z, y: fp.y - 1, fx: v.fx, fz: v.fz }, mu + '-' + no, 3).list;
        }
        if (pieces.length && st.show === 'machine') { st.show = 'fixture'; st.icon = VD.KINDS[kind].icon; st.name = VD.KINDS[kind].name; }
      }
      if (pieces.length && fp) aprons.push(fp.g);
      if (!pieces.length) { skipped.push(st.title); return; }
      var x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y = pieces[0].y;
      pieces.forEach(function (q) { q.mu = mu; q.ms = no; var b = VD.bounds(q); x0 = Math.min(x0, b.x - b.w / 2); x1 = Math.max(x1, b.x + b.w / 2); z0 = Math.min(z0, b.z - b.d / 2); z1 = Math.max(z1, b.z + b.d / 2); });
      made = made.concat(pieces);
      // the guide post stands at the near end of the station, facing the same way
      var half = Math.abs(along[0]) * (x1 - x0) / 2 + Math.abs(along[1]) * (z1 - z0) / 2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      var g = U.snap({ id: mu + '-' + no + '-g', kind: 'guide', x: cx - along[0] * (half + 1), z: cz - along[1] * (half + 1), y: 0, rot: pieces[0].rot, it: [], w: 1, d: 1, h: 2, label: st.title, list: st.list, mu: mu, ms: no, gx: { no: no, n: st.n, how: st.icon + ' ' + st.name } });
      if (U.near(host, g, others.concat(made, aprons), y, 5, true).ok) made.push(g); else skippedPosts++;   // stations are numbered as they stand, with no gaps
      cur = { x: cx + along[0] * (half + 5), z: cz + along[1] * (half + 5), y: y };   // the next station: further along, a few blocks of walking between
    });
    var n = P.length - skipped.length;
    if (!n) return ctx.toast('附近没有能摆下展览的平地 · 走到开阔些的地方再建馆');
    ctx.commit(function (next) { next.displays = (next.displays || []).filter(function (q) { return !q.mu; }).concat(made); });
    ui.open = false; ui.at = -1; ctx.setSel(null); ctx.refresh();
    ctx.toast('🏛 卡片博物馆建好了：' + n + ' 站' + (skipped.length ? '（' + skipped.length + ' 个列表附近摆不下：' + skipped.slice(0, 2).join('、') + (skipped.length > 2 ? '…' : '') + '）' : '') + ' · 点「▶ 导览」逐站参观 · ↶ 一步撤销');
  }
  function down(ctx) {
    var n = 0; ctx.commit(function (next) { next.displays = (next.displays || []).filter(function (q) { if (q.mu) { n++; return false; } return true; }); });
    ui.at = -1; ctx.setSel(null); ctx.refresh(); ctx.toast('🧹 撤馆了（' + n + ' 件）· 卡片还在看板上 · ↶ 可撤销');
  }

  /* ================================================================ the tour */
  function mainOf(s) { return s.pieces[Math.floor((s.pieces.length - 1) / 2)]; }
  function visit(ctx, i) {
    var S = stations(ctx).list; if (!S.length) return;
    ui.at = ((i % S.length) + S.length) % S.length;
    var s = S[ui.at], d = mainOf(s), ix = U.index(ctx.host.boardId()), L = U.listOf(ix, d.list || (d.mx && d.mx.list));
    var E = root.MinestOiaEditor; if (E && E.active && E.explore) E.explore('walk');   // a tour is walked: stand in front of the station at eye level (the overview camera would look at roofs)
    if (ctx.host.focus) ctx.host.focus(VD.bounds(d), U.FRONT[d.rot]);
    ctx.refresh();
    ctx.toast('第 ' + (ui.at + 1) + '/' + S.length + ' 站 · ' + (L ? '「' + L.title + '」' + L.cards.length + ' 张' : (d.label || '')) + ' · ' + (d.kind === 'machine' ? '点「🔍 走近操作」亲手转一转' : '点展品看卡片'));
  }
  function operate(ctx) {
    var S = stations(ctx).list, s = S[ui.at], d = s && mainOf(s);
    if (d && d.kind === 'machine' && VD.ext.machine && VD.ext.machine.open) VD.ext.machine.open(d, ctx);
  }

  /* ================================================================ in the 陈列 panel */
  VD.ext.museum = {
    entry: function (ctx) {
      var S = stations(ctx), h = '';
      if (S.list.length) {
        var s = ui.at >= 0 ? S.list[ui.at] : null, d = s && mainOf(s);
        h += '<div class="tw-entry mu-entry"><b>🏛 卡片博物馆 · ' + S.list.length + ' 站</b><small>' + (s ? '现在：第 ' + (ui.at + 1) + ' 站 ' + esc((d.label || '').replace(/ \d+\/\d+$/, '')) : '整个看板都摆出来了，沿路一站一站看') + '</small></div><div class="obld-actions">' +
          (s ? '<button type="button" class="obld-btn" data-vd="museum:prev" aria-label="上一站">◀</button><button type="button" class="obld-btn pri" data-vd="museum:next">下一站 ▶</button>' + (d.kind === 'machine' ? '<button type="button" class="obld-btn" data-vd="museum:operate">🔍 走近操作</button>' : '')
            : '<button type="button" class="obld-btn pri" data-vd="museum:tour">▶ 导览</button>') +
          '<button type="button" class="obld-btn" data-vd="museum:plan">' + (ui.open ? '▴ 收起' : '🔁 重新建馆') + '</button><button type="button" class="obld-btn warn" data-vd="museum:down">🧹 撤馆</button></div>';
      } else h += '<div class="tw-entry mu-entry"><button type="button" class="obld-btn pri" data-vd="museum:plan">🏛 一键卡片博物馆' + (ui.open ? ' ▴' : ' ▾') + '</button><small>整个看板：每个列表一站，装置和展具混着摆</small></div>';
      if (ui.open) {
        var P = plan(ctx);
        h += P.length ? '<ol class="mu-plan">' + P.map(function (st) { return '<li><i>' + st.icon + '</i><span><b>' + esc(st.title) + ' <small>' + st.n + ' 张</small></b><small>' + esc(st.name) + ' · ' + esc(st.why || '') + '</small></span></li>'; }).join('') + '</ol>' +
          '<div class="obld-actions"><button type="button" class="obld-btn pri" data-vd="museum:build">✦ 就这样建馆 · ' + P.length + ' 站</button><button type="button" class="obld-btn" data-vd="museum:shuffle">🎲 换一种搭配</button></div><p class="obld-sub">从你面前开始，沿路一站接一站。' + (S.list.length ? '现在的博物馆会被换掉。' : '') + '只引用卡片，看板不会变；建好后 ↶ 一步撤销。</p>'
          : '<p class="obld-sub">这座岛的看板还没有卡片 · 先在看板里加几张，再回来建馆</p>';
      }
      return h;
    },
    act: function (ctx, name) {
      if (name === 'plan') { ui.open = !ui.open; return ctx.refresh(); }
      if (name === 'shuffle') { ui.seed++; return ctx.refresh(); }
      if (name === 'build') return build(ctx);
      if (name === 'down') return down(ctx);
      if (name === 'tour') return visit(ctx, 0);
      if (name === 'next') return visit(ctx, ui.at + 1);
      if (name === 'prev') return visit(ctx, ui.at - 1);
      if (name === 'operate') return operate(ctx);
    }
  };

  /* ================================================================ the guide post: a wooden post, a board, what stands here */
  function postRes() {
    return U.res('mu|post', function () {
      var B = new U.Buf(), wood = U.rgb('#8f5f3d'), dark = U.rgb('#5d3f2a'), blue = U.rgb('#2f6fd6');
      B.box(-0.07, 0, -0.07, 0.07, 1.05, 0.07, wood); B.box(-0.16, 0, -0.16, 0.16, 0.08, 0.16, dark);
      B.box(-0.46, 0.92, -0.05, 0.46, 1.78, 0.05, blue); B.box(-0.5, 1.78, -0.08, 0.5, 1.86, 0.08, dark);
      return { keep: 1, geo: B.geo() };
    });
  }
  function boardRes(d) {
    var gx = d.gx || {}, title = d.label || '', key = 'mu|board|' + (gx.no | 0) + '|' + title + '|' + (gx.n | 0) + '|' + (gx.how || '');
    return U.res(key, function () {
      var W = 176, H = 160, cv = U.canvas(W, H), g = cv.getContext('2d');
      g.fillStyle = '#fbf7ee'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#f2c13d'; g.fillRect(0, 0, W, 38);
      g.fillStyle = '#2b2205'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 24px system-ui,sans-serif'; g.fillText('第 ' + (gx.no | 0) + ' 站', W / 2, 20);
      g.fillStyle = '#1d2b4f'; var fs = 30; g.font = '800 ' + fs + 'px system-ui,sans-serif';
      var lines = U.wrap(g, title, W - 14, 2); if (lines.length > 1) { fs = 23; g.font = '800 ' + fs + 'px system-ui,sans-serif'; lines = U.wrap(g, title, W - 14, 2); }
      lines.forEach(function (ln, i) { g.fillText(ln, W / 2, 80 + (i - (lines.length - 1) / 2) * (fs + 4)); });
      g.fillStyle = '#2f6fd6'; g.fillRect(10, 118, W - 20, 2);
      g.fillStyle = '#33405f'; g.font = '700 17px system-ui,sans-serif'; g.fillText(U.wrap(g, (gx.how || '') + ' · ' + (gx.n | 0) + ' 张', W - 12, 1)[0] || '', W / 2, 140);
      var map = U.tex(cv, false);
      return { map: map, mat: new (T().MeshLambertMaterial)({ map: map, emissive: 0x505050, emissiveMap: map }) };
    });
  }
  VD.ext.guide = {
    build: function (d, grp, api) {
      var M = U.mats(), post = new (T().Mesh)(api.use(postRes()).geo, M.solid); post.castShadow = !!api.shadows; post.receiveShadow = !!api.shadows; grp.add(post);
      var face = new (T().Mesh)(M.plane, api.use(boardRes(d)).mat); face.scale.set(0.84, 0.78, 1); face.position.set(0, 1.35, 0.052); grp.add(face);
    },
    sig: function () { return ''; },
    open: function (d, ctx) { var S = stations(ctx).list; for (var i = 0; i < S.length; i++) if (S[i].guide && S[i].guide.id === d.id) return visit(ctx, i); },
    panel: function (d) { var gx = d.gx || {}; return '<div class="obld-sub">🪧 第 ' + (gx.no | 0) + ' 站 · 「' + esc(d.label || '') + '」' + (gx.n | 0) + ' 张 · ' + esc(gx.how || '') + '</div>'; }
  };

  var css = document.createElement('style'); css.id = 'minest-museum-style';
  css.textContent = [
    '#mn-bld-p .mu-entry b{font:800 13px system-ui;color:#fff}',
    '#mn-bld-p .mu-plan{list-style:none;margin:6px 0;padding:0;display:grid;gap:4px;counter-reset:mu}',
    '#mn-bld-p .mu-plan li{counter-increment:mu;display:flex;gap:8px;align-items:center;padding:6px 8px 6px 30px;position:relative;background:#1e293b;border:1px solid #334155;border-radius:7px}',
    '#mn-bld-p .mu-plan li::before{content:counter(mu);position:absolute;left:8px;top:50%;transform:translateY(-50%);width:16px;height:16px;border-radius:50%;background:#f2c13d;color:#2b2205;font:800 10.5px/16px system-ui;text-align:center}',
    '#mn-bld-p .mu-plan i{font-style:normal;font-size:20px;line-height:1}',
    '#mn-bld-p .mu-plan span{display:flex;flex-direction:column;min-width:0}',
    '#mn-bld-p .mu-plan b{font:700 12.5px system-ui;color:#f1f5f9;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '#mn-bld-p .mu-plan small{font:500 11px/1.35 system-ui;color:#cbd5e1}'
  ].join('\n');
  document.head.appendChild(css);

  root.MinestMuseum = { VERSION: VERSION, pure: PURE, plan: plan, stations: function (ctx) { return stations(ctx || U.ctx()); }, ui: function () { return ui; } };
})(typeof window === 'object' ? window : globalThis);
