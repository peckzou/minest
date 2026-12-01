/* Minest Living Knowledge · two pages drawn instead of listed (window.MinestLKViews). Only HTML is made here, and the
   one gesture of the deck; what a press does is decided in lk-app.js, through the same functions as before.
     决策  routes(): every decision is a station; a decision that replaced another stands after it on the same line, so
           the line reads as how the decision came about, and the station in force carries a flag.
           card(): one decision as a small diagram — the question, the options that were on the table, what was
           decided and what holds it up, what is still open — over a strip of the states it went through (from the
           recorded history only).
     审核  deck(): the links waiting for an answer, one card at a time: the two things, the line between them, the
           reason and the words that show it. ✓ / ✕, or drag the card right / left. What was decided is kept below as
           small lines that can be taken back. */
(function () {
  'use strict';
  var REL = { related: ['相关', '#8b93a7'], part_of: ['属于', '#38a8e8'], supports: ['支持', '#2fb574'], contradicts: ['矛盾', '#e5566b'], derived_from: ['来源于', '#a970f0'],
    applied_to: ['应用于', '#e0a020'], evolved_from: ['演变自', '#e868b0'], person_event: ['人物—事件', '#f08c2e'], project_decision: ['项目—决策', '#f5a524'], topic_point: ['主题—要点', '#14b8a6'] };
  var TYPE_COLOR = { concept: 'var(--c1)', person: 'var(--c4)', event: 'var(--c4)', project: 'var(--c2)', topic: 'var(--c5)', howto: 'var(--c3)', note: '#9aa0b8' };
  var STATE = { Proposed: '提议中', Confirmed: '已确认', Superseded: '已被取代', Rejected: '已否决', Disputed: '有争议' };
  var KIND = { page: '知识页', decision: '决策', insight: '洞察' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ic(d, cls) { return '<svg' + (cls ? ' class="' + cls + '"' : '') + ' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  var I = { Confirmed: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', Rejected: '<path d="M6 6l12 12M18 6L6 18"/>', Superseded: '<path d="M5 12h12M13 7l5 5-5 5"/>', Proposed: '<path d="M9 9a3 3 0 1 1 4.5 2.6c-.9.5-1.5 1.2-1.5 2.4M12 18h.01"/>',
    Disputed: '<path d="M12 6v7M12 17.5h.01"/>', q: '<path d="M9 9a3 3 0 1 1 4.5 2.6c-.9.5-1.5 1.2-1.5 2.4M12 18h.01"/>', fork: '<path d="M6 4v6a4 4 0 0 0 4 4h4a4 4 0 0 1 4 4v2M6 20v-6"/>', open: '<circle cx="6" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18" cy="12" r="1.2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', pillar: '<path d="M12 19V7M7 11l5-5 5 5"/>', undo: '<path d="M8 7 4 11l4 4"/><path d="M4 11h10a5 5 0 0 1 0 10h-2"/>', scan: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/>' };
  function day(t) { if (!t) return ''; var d = new Date(t); return (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日'; }
  function color(doc) { var id = doc && doc.id || ''; return /^dc_/.test(id) ? '#f5a524' : /^ins_/.test(id) ? '#f2c230' : TYPE_COLOR[doc && doc.type] || TYPE_COLOR.note; }
  function kindOf(id) { return /^dc_/.test(id) ? 'decision' : /^ins_/.test(id) ? 'insight' : 'page'; }

  // ---------------------------------------------------------------- 决策: the lines
  /* decisions: all of them; T: MinestLKTime; o: { sel, q, fresh } */
  function routes(decisions, T, o) {
    o = o || {};
    var q = String(o.q || '').toLowerCase(), seen = {}, lines = [];
    decisions.slice().sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); }).forEach(function (d) {
      if (seen[d.id]) return;
      var ch = T.chain(decisions, d.id), items = ch.items.map(function (x) { return x.decision; });
      items.forEach(function (x) { seen[x.id] = 1; });
      lines.push({ items: items, current: ch.currentId, up: Math.max.apply(null, items.map(function (x) { return x.updatedAt || 0; })) });
    });
    if (q) lines = lines.filter(function (l) { return l.items.some(function (d) { return [d.title, d.requirement, d.decision].join(' ').toLowerCase().indexOf(q) >= 0; }); });
    lines.sort(function (a, b) { return b.up - a.up; });
    var n = 0;
    var html = lines.map(function (l) {
      return '<ol class="rt-line">' + l.items.map(function (d) {
        var now = d.id === l.current;
        return '<li class="rt-s ' + esc(d.state) + (now ? ' now' : '') + (d.id === o.sel ? ' sel' : '') + '" style="--i:' + (n++) + '"><button type="button" data-act="open" data-id="' + esc(d.id) + '" aria-label="' + esc(d.title + '，' + (STATE[d.state] || d.state) + (now ? '，现在有效' : '')) + '"' + (d.id === o.sel ? ' aria-current="true"' : '') + '>' +
          '<i class="rt-dot">' + ic(I[d.state] || I.Proposed) + '</i>' + (now ? '<em>现在有效</em>' : '') + '<b>' + esc(d.title) + '</b><small>' + esc(day(d.state === 'Confirmed' && d.confirmedAt ? d.confirmedAt : d.updatedAt)) + '</small></button></li>';
      }).join('') + '</ol>';
    }).join('');
    return '<section class="rt' + (o.fresh ? ' fresh' : '') + '" aria-label="决策的路线">' +
      '<div class="rt-bar"><input type="search" id="lk-q" placeholder="找一个决定" value="' + esc(o.q || '') + '" aria-label="找一个决定">' +
      '<span class="rt-key"><i class="Proposed"></i>提议中<i class="Confirmed"></i>已确认<i class="Superseded"></i>被取代<i class="Rejected"></i>已否决</span>' +
      '<button type="button" class="lk-btn" data-act="new">' + ic(I.plus) + '记一个决定</button></div>' +
      (html ? '<div class="rt-map">' + html + '</div>' : '<p class="rt-empty">' + (q ? '没有找到。' : '还没有决定。每个决定是一站；后来的决定取代了它，就接在它后面。') + '</p>') + '</section>';
  }

  // ---------------------------------------------------------------- 决策: one decision as a diagram
  /* d: the decision; events: its recorded history [{ rev, at, by, state }]; o: { who(by), extra (html under the diagram) } */
  function card(d, events, o) {
    o = o || {};
    var list = function (a) { return (a || []).map(function (x) { return typeof x === 'string' ? x : (x && x.text) || ''; }).filter(Boolean); };
    var track = [], last = null;
    (events || []).forEach(function (e) { if (e.state && e.state !== last) { track.push(e); last = e.state; } });
    var opts = list(d.options), why = list(d.reasons), open = list(d.openQuestions);
    var step = function (cls, icon, title, body) { return body ? '<div class="dc-step ' + cls + '"><i title="' + title + '">' + ic(icon) + '</i><div>' + body + '</div></div>' : ''; };
    return '<section class="lk-card dc ' + esc(d.state) + '"><div class="dc-head"><button type="button" class="lk-btn ghost lk-only-narrow" data-act="back">‹</button>' +
      '<span class="dc-state"><i>' + ic(I[d.state] || I.Proposed) + '</i>' + esc(STATE[d.state] || d.state) + '</span><span class="sp"></span>' +
      '<button type="button" class="lk-btn ghost" data-act="edit">' + ic(I.pen) + '改</button>' +
      (d.state === 'Proposed' ? '<button type="button" class="lk-btn" data-act="dec-confirm" title="标为已确认：从此只有你能改">' + ic(I.Confirmed) + '确认这个决定</button>' : '') + '</div>' +
      '<h2>' + esc(d.title) + '</h2>' +
      (d.capturedFrom && d.state === 'Proposed' ? '<p class="lk-ins-note warn">从 Minest AI 对话里记下来的。原话已经存为来源；这条决定先是“提议中”，确认后才算数。</p>' : '') +
      (track.length > 1 ? '<ol class="dc-track" aria-label="它经过的状态">' + track.map(function (e) { return '<li class="' + esc(e.state) + '"><i></i><b>' + esc(STATE[e.state] || e.state) + '</b><small>' + esc(day(e.at)) + (o.who ? ' · ' + esc(o.who(e.by)) : '') + '</small></li>'; }).join('') + '</ol>' : '') +
      '<div class="dc-flow">' +
      step('q', I.q, '要解决什么', d.requirement ? '<p>' + esc(d.requirement) + '</p>' : '') +
      step('o', I.fork, '摆在桌上的选项', opts.length ? '<div class="dc-opts">' + opts.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>' : '') +
      step('d', I[d.state === 'Rejected' ? 'Rejected' : 'Confirmed'], '决定', (d.decision ? '<p class="dc-what">' + esc(d.decision) + '</p>' : '<p class="dc-what none">还没有写下决定</p>') +
        (why.length ? '<ul class="dc-why" aria-label="理由">' + why.map(function (x) { return '<li>' + ic(I.pillar) + esc(x) + '</li>'; }).join('') + '</ul>' : '')) +
      step('u', I.open, '还没解决的', open.length ? '<div class="dc-opts open">' + open.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>' : '') +
      '</div>' + (o.extra || '') + '</section>';
  }

  // ---------------------------------------------------------------- 审核: the deck of links waiting for an answer
  /* rels: every relation; doc(id): the page / decision / insight (or null); status: a line about the last search (html);
     o: { busy, fresh, relStatus(r), perNode } */
  function deck(rels, doc, status, o) {
    o = o || {};
    var by = { suggested: [], confirmed: [], rejected: [] };
    rels.forEach(function (r) { by[o.relStatus(r)].push(r); });
    by.suggested.sort(function (a, b) { return (b.confidence || 0) - (a.confidence || 0); });
    by.confirmed.sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); }); by.rejected.sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
    var busy = o.busy ? ' disabled' : '';
    var node = function (id) {
      var x = doc(id);
      return '<button type="button" class="dk-node" data-act="open-node" data-id="' + esc(id) + '" style="--nc:' + color(x || { id: id }) + '"' + (x ? '' : ' disabled') + '><i></i><b>' + esc(x ? x.title : id) + '</b><small>' + KIND[kindOf(id)] + (x && (x.state || x.status) && STATE[x.state] ? ' · ' + STATE[x.state] : '') + '</small></button>';
    };
    var top = by.suggested[0], cards = '';
    if (top) {
      var meta = REL[top.type] || REL.related, q = (top.evidence || []).filter(function (e) { return e && e.quote; })[0], qd = q && q.pageId ? doc(q.pageId) : null;
      cards = by.suggested.slice(1, 3).map(function (r, i) { return '<div class="dk-card under u' + (i + 1) + '" aria-hidden="true"></div>'; }).reverse().join('') +
        '<article class="dk-card top" data-id="' + esc(top.id) + '" style="--ec:' + meta[1] + '">' +
        '<div class="dk-pair">' + node(top.from) + '<span class="dk-line"><svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><line x1="0" y1="5" x2="100" y2="5"/></svg><b>' + meta[0] + '</b></span>' + node(top.to) + '</div>' +
        (top.explanation ? '<p class="dk-why">' + esc(top.explanation) + '</p>' : '') +
        (q ? '<blockquote>' + esc(q.quote) + (qd ? '<cite>' + esc(qd.title) + '</cite>' : '') + '</blockquote>' : '<p class="dk-none">没有可以逐字核对的出处，需要你自己判断。</p>') +
        '<div class="dk-meta"><span class="dk-sure" title="把握 ' + Math.round((top.confidence || 0) * 100) + '%"><i style="transform:scaleX(' + (top.confidence || 0) + ')"></i></span>' +
        '<small>' + (top.engine === 'example' ? '案例里写好的建议' : top.engine === 'local' ? '这台设备找到的' : 'AI 的推断') + (top.downgraded ? ' · 页面里没说是哪种关系，只标“相关”' : '') + '</small></div>' +
        '<div class="dk-acts"><button type="button" class="dk-big no" data-act="link-reject" data-id="' + esc(top.id) + '" aria-label="不是，否决">' + ic(I.Rejected) + '</button>' +
        '<span class="dk-left"><b>' + by.suggested.length + '</b> 条等你看</span>' +
        '<button type="button" class="dk-big yes" data-act="link-confirm" data-id="' + esc(top.id) + '" aria-label="是，确认">' + ic(I.Confirmed) + '</button></div></article>';
    }
    var row = function (r, st) {
      var a = doc(r.from), b = doc(r.to), meta = REL[r.type] || REL.related;
      return '<li style="--ec:' + meta[1] + '"><span class="dk-mini"><i style="background:' + color(a || { id: r.from }) + '"></i>' + esc(a ? a.title : r.from) + '</span><span class="dk-rel">' + meta[0] + '</span><span class="dk-mini"><i style="background:' + color(b || { id: r.to }) + '"></i>' + esc(b ? b.title : r.to) + '</span>' +
        '<button type="button" data-act="' + (st === 'confirmed' ? 'link-reject' : 'link-restore') + '" data-id="' + esc(r.id) + '" title="' + (st === 'confirmed' ? '改为否决' : '放回去重新看') + '" aria-label="' + (st === 'confirmed' ? '改为否决' : '放回去重新看') + '">' + ic(st === 'confirmed' ? I.Rejected : I.undo) + '</button></li>';
    };
    var done = function (title, rows, st, open) { return rows.length ? '<details class="dk-done ' + st + '"' + (open ? ' open' : '') + '><summary><i></i>' + title + ' <b>' + rows.length + '</b></summary><ul>' + rows.slice(0, 60).map(function (r) { return row(r, st); }).join('') + '</ul></details>' : ''; };
    return '<section class="dk' + (o.fresh ? ' fresh' : '') + '"><div class="dk-bar"><button type="button" class="lk-btn ghost lk-only-narrow" data-act="back">‹</button><span class="sp"></span>' +
      '<button type="button" class="lk-btn ghost" data-act="link-run" data-engine="local"' + busy + '>' + ic(I.scan) + '在这台设备上找</button><button type="button" class="lk-btn" data-act="link-run" data-engine="cloud"' + busy + '>' + ic(I.scan) + '用 Minest AI 找</button></div>' +
      (status || '') +
      '<div class="dk-stage">' + (cards || '<div class="dk-clear">' + ic('<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>', 'big') + '<p>' + (by.confirmed.length + by.rejected.length ? '都看完了' : '还没有要你看的关联') + '</p><small>有两页以上的内容后，点上面的按钮找一找。</small></div>') + '</div>' +
      (top ? '<p class="dk-hint">也可以把卡片往右拖表示“是”，往左拖表示“不是”。确认之前它只是一条虚线。</p>' : '') +
      done('已确认', by.confirmed, 'confirmed', !top) + done('已否决，不会再提', by.rejected, 'rejected', false) + '</section>';
  }

  /* the deck's one gesture: the top card follows the finger; let go far enough to the right and it is a yes, to the
     left a no; let go near the middle and it comes back. decide(id, 'confirmed' | 'rejected') is asked once it has left. */
  function bindDeck(root, decide) {
    var card = root.querySelector('.dk-card.top'); if (!card) return;
    var reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    var d = null, gone = false;
    var leave = function (dir) {
      if (gone) return; gone = true;
      card.style.transition = reduce ? 'opacity 160ms ease-out' : 'transform 220ms cubic-bezier(0.23, 1, 0.32, 1), opacity 220ms cubic-bezier(0.23, 1, 0.32, 1)';
      card.style.transform = reduce ? '' : 'translateX(' + dir * 130 + '%) rotate(' + dir * 10 + 'deg)'; card.style.opacity = '0';
      setTimeout(function () { decide(card.getAttribute('data-id'), dir > 0 ? 'confirmed' : 'rejected'); }, 200);
    };
    card.addEventListener('pointerdown', function (e) {
      if (gone || e.target.closest('button')) return;
      d = { x: e.clientX, y: e.clientY, on: false, id: e.pointerId };
    });
    card.addEventListener('pointermove', function (e) {
      if (!d || gone) return;
      var dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.on) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return; d.on = true; try { card.setPointerCapture(d.id); } catch (x) {} card.style.transition = 'none'; }
      card.style.transform = 'translateX(' + dx + 'px) rotate(' + (reduce ? 0 : dx / 28) + 'deg)';
      card.setAttribute('data-lean', dx > 60 ? 'yes' : dx < -60 ? 'no' : '');
    });
    var end = function (e) {
      if (!d) return; var was = d; d = null;
      if (!was.on || gone) return;
      var dx = e.clientX - was.x;
      if (Math.abs(dx) > 120) return leave(dx > 0 ? 1 : -1);
      card.style.transition = 'transform 260ms cubic-bezier(0.23, 1, 0.32, 1)'; card.style.transform = ''; card.removeAttribute('data-lean');
    };
    card.addEventListener('pointerup', end); card.addEventListener('pointercancel', end);
    // the two round buttons leave the same way, so the card is seen going where the answer sends it
    Array.prototype.forEach.call(card.querySelectorAll('.dk-big'), function (b) {
      b.addEventListener('click', function (e) { e.stopPropagation(); leave(b.classList.contains('yes') ? 1 : -1); });
    });
  }

  window.MinestLKViews = { routes: routes, card: card, deck: deck, bindDeck: bindDeck, color: color };
})();
