/* Minest 个人知识库 · the five local engines as a page (window.MinestLKTools). Only HTML and the flip of a card are made
   here; the engines are in lk-engines.js and what a press does is decided in lk-app.js.
   view(which, data, o) → html for 提纲 outline · 覆盖 coverage · 术语 glossary · 复习 review · 查重 duplicates */
(function () {
  'use strict';
  var E = window.MinestLKEngines;
  var TYPE_COLOR = { concept: 'var(--c1)', person: 'var(--c4)', event: 'var(--c4)', project: 'var(--c2)', topic: 'var(--c5)', howto: 'var(--c3)', note: '#9aa0b8' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ic(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  var I = { clusters: '<circle cx="8" cy="9" r="4.5"/><circle cx="16.5" cy="15" r="3.5"/><circle cx="17" cy="6" r="2"/>', conflicts: '<path d="M13 3 6 13h5l-1 8 8-11h-5z"/>', outline: '<path d="M5 5h14M9 10h10M9 15h10M13 20h6"/><path d="M5 5v10h2M5 10h2"/>', coverage: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5V12l6 6"/>', glossary: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M9 9h6M9 13h4"/>',
    review: '<rect x="3" y="6" width="14" height="12" rx="2.5"/><path d="M7 3h12a2 2 0 0 1 2 2v10"/>', dups: '<rect x="4" y="4" width="11" height="11" rx="2.5"/><rect x="9" y="9" width="11" height="11" rx="2.5"/>', yes: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', no: '<path d="M6 6l12 12M18 6L6 18"/>' };
  var NAMES = [['clusters', '归类', '连在一起的成一组'], ['outline', '提纲', '排成一棵树'], ['coverage', '覆盖', '大纲讲到了多少'], ['conflicts', '矛盾', '互相打架的说法'], ['dups', '查重', '说了两遍的']];
  var none = function (t) { return '<p class="tl-none">' + t + '</p>'; };

  function tabs(cur) { return '<div class="tk-tabs" role="group" aria-label="五个本地引擎">' + NAMES.map(function (n) { return '<button type="button" data-act="tool" data-v="' + n[0] + '" aria-pressed="' + (n[0] === cur) + '"><i>' + ic(I[n[0]]) + '</i><b>' + n[1] + '</b><small>' + n[2] + '</small></button>'; }).join('') + '</div>'; }

  function outline(d) {
    var o = E.outline(d); if (!o.count) return none('还没有知识页。读进一份资料后，这里会排出一棵树。');
    var node = function (n, depth) {
      return '<li><button type="button" data-act="open-node" data-id="' + esc(n.id) + '" style="--nc:' + (TYPE_COLOR[n.kind] || TYPE_COLOR.note) + '"><i></i><b>' + esc(n.title) + '</b>' + (n.n ? '<small>' + n.n + ' 条说法</small>' : '') + (n.children.length ? '<em>' + n.children.length + '</em>' : '') + '</button>' +
        (n.children.length ? '<ul>' + n.children.map(function (k) { return node(k, depth + 1); }).join('') + '</ul>' : '') + '</li>';
    };
    var held = o.roots.filter(function (r) { return r.children.length; }), loose = o.roots.filter(function (r) { return !r.children.length; });
    return '<p class="tk-sum"><b>' + o.count + '</b> 页，其中 <b>' + o.placed + '</b> 页挂在别的页下面：按确认过的“属于”关联，和名字里包含另一页名字的页来排。</p>' +
      (held.length ? '<ul class="tk-tree">' + held.map(function (r) { return node(r, 0); }).join('') + '</ul>' : '') +
      (loose.length ? '<h4>还没有归属的</h4><div class="tk-loose">' + loose.map(function (n) { return '<button type="button" data-act="open-node" data-id="' + esc(n.id) + '" style="--nc:' + (TYPE_COLOR[n.kind] || TYPE_COLOR.note) + '"><i></i>' + esc(n.title) + '</button>'; }).join('') + '</div>' : '');
  }
  function coverage(d, o) {
    var c = E.coverage(d, o.sourceId); if (!c.source) return none('没有找到大纲。大纲是一份带要点列表的来源：每个要点一行，以 “- ” 开头。读进一份这样的资料，再回来看。');
    var n = c.items.length, pct = function (k) { return (c[k] / n * 100).toFixed(1) + '%'; };
    var lv = { full: '讲到了', part: '提到一点', none: '还没有' };
    return '<p class="tk-sum">大纲 <b>' + esc(c.source.title) + '</b> 有 <b>' + n + '</b> 个要点。其他资料讲到了 <b>' + c.full + '</b> 个，提到一点的 <b>' + c.part + '</b> 个，<b>' + c.none + '</b> 个还没有。</p>' +
      '<div class="tk-bar" role="img" aria-label="讲到了 ' + c.full + '，提到一点 ' + c.part + '，还没有 ' + c.none + '"><i class="full" style="width:' + pct('full') + '"></i><i class="part" style="width:' + pct('part') + '"></i><i class="none" style="width:' + pct('none') + '"></i></div>' +
      '<p class="tk-key"><span><i class="full"></i>讲到了</span><span><i class="part"></i>提到一点</span><span><i class="none"></i>还没有</span><span class="dim">按用词比较，不理解含义</span></p>' +
      '<div class="tk-groups">' + c.groups.map(function (g) {
        var t = g.full + g.part + g.none;
        return '<section><h4>' + esc(g.head) + '<small>' + g.full + ' / ' + t + '</small></h4><div class="tk-bar sm"><i class="full" style="width:' + g.full / t * 100 + '%"></i><i class="part" style="width:' + g.part / t * 100 + '%"></i><i class="none" style="width:' + g.none / t * 100 + '%"></i></div><ul>' +
          c.items.filter(function (it) { return (it.head || '（没有标题）') === g.head; }).map(function (it) {
            return '<li class="' + it.level + '"><i title="' + lv[it.level] + '"></i><span>' + esc(it.text) + '</span>' + (it.pageId ? '<button type="button" data-act="open-node" data-id="' + esc(it.pageId) + '">' + esc(it.by) + '</button>' : '<button type="button" class="add" data-act="tool-new" data-title="' + esc(it.text.split(/[:：]/)[0].slice(0, 30)) + '">写这一页</button>') + '</li>'; }).join('') + '</ul></section>'; }).join('') + '</div>';
  }
  function glossary(d) {
    var g = E.glossary(d); if (!g.length) return none('还没有抽出术语。术语来自“X 是…”这样的说法。');
    return '<p class="tk-sum">抽出 <b>' + g.length + '</b> 个术语：知识页里写成“X 是…”的句子，X 又有自己的一页。</p><dl class="tk-terms">' + g.map(function (x) {
      return '<div><dt><button type="button" data-act="open-node" data-id="' + esc(x.pageId) + '">' + esc(x.term) + '</button>' + (x.also.length ? '<small>' + esc(x.also.join('、')) + '</small>' : '') + '</dt><dd>' + esc(x.def) + '</dd></div>'; }).join('') + '</dl>';
  }
  /* o.states: { cardId: { n, due } }; o.at: index in the queue; o.shown: is the answer showing; o.done: answered this sitting */
  function review(d, o) {
    var all = E.cards(d), q = E.due(all, o.states, o.now, 10);
    if (!all.length) return none('还没有可以出卡的说法。卡片来自知识页里的说法：把其中一个关键词留空。');
    var learned = all.filter(function (c) { return o.states[c.id] && o.states[c.id].n >= 2; }).length;
    var head = '<p class="tk-sum">一共 <b>' + all.length + '</b> 张卡，记住两次以上的 <b>' + learned + '</b> 张。现在该看 <b>' + q.length + '</b> 张。记得的隔 1、3、7、16、35、80 天再出现；忘了的十分钟后再来。</p>' +
      '<div class="tk-prog"><i style="transform:scaleX(' + (all.length ? learned / all.length : 0) + ')"></i></div>';
    var c = q[0];
    if (!c) return head + '<div class="tk-rest">' + ic(I.yes) + '<p>今天的都看完了</p><small>' + (o.done ? '这一轮看了 ' + o.done + ' 张。' : '') + '到时间的卡片会再排进来。</small></div>';
    return head + '<div class="tk-deck"><button type="button" class="tk-card' + (o.shown ? ' flip' : '') + '" data-act="card-flip" aria-label="' + (o.shown ? '答案：' + esc(c.answer) : '点一下看答案') + '">' +
      '<span class="f"><small>' + esc(c.title) + '</small><b>' + esc(c.front).replace('____', '<u></u>') + '</b><em>点一下看答案</em></span>' +
      '<span class="b"><small>' + esc(c.title) + '</small><b>' + esc(c.full).replace(esc(c.answer), '<mark>' + esc(c.answer) + '</mark>') + '</b></span></button>' +
      '<div class="tk-grade' + (o.shown ? '' : ' wait') + '"><button type="button" class="no" data-act="card-grade" data-ok="0" data-id="' + esc(c.id) + '"' + (o.shown ? '' : ' disabled') + '>' + ic(I.no) + '忘了</button>' +
      '<button type="button" class="lk-btn ghost" data-act="open-node" data-id="' + esc(c.pageId) + '">看这一页</button>' +
      '<button type="button" class="yes" data-act="card-grade" data-ok="1" data-id="' + esc(c.id) + '"' + (o.shown ? '' : ' disabled') + '>' + ic(I.yes) + '记得</button></div></div>';
  }
  function dups(d) {
    var x = E.duplicates(d); if (!x.length) return none('没有发现说了两遍的内容。');
    return '<p class="tk-sum">找到 <b>' + x.length + '</b> 处很像的内容。按用词比较：两条说法大部分的词相同。要不要合并由你决定，这里不改任何东西。</p><ul class="tk-dups">' + x.map(function (p) {
      var side = function (s) { return '<button type="button" data-act="open-node" data-id="' + esc(s.pageId) + '"><small>' + esc(s.title) + '</small><span>' + esc(s.text) + '</span></button>'; };
      return '<li><div class="pair">' + side(p.a) + '<i>' + Math.round(p.score * 100) + '%</i>' + side(p.b) + '</div><div class="tk-sim"><i style="transform:scaleX(' + p.score + ')"></i></div></li>'; }).join('') + '</ul>';
  }
  function view(which, d, o) { return ({ outline: outline, coverage: coverage, glossary: glossary, review: review, dups: dups }[which] || outline)(d, o || {}); }
  window.MinestLKTools = { view: view, tabs: tabs, NAMES: NAMES, ic: ic, I: I };
})();
