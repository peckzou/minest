/* 动态卡片 2.0 · seven more modes on the deck (2026-11-28, the user: Antigravity's dynamic cards belong in 动态卡片's own
   mode deck, beside 卡片墙 · 扇形 · 螺旋 · 叠放 · 旋涡 — not in the board's Views fan, and not in Card FX's cycle).
   The seven are ../tools/helix-cards (螺旋卡片 · 棱镜瀑布 · 藏品夹 · 蓝图立体卡 · 水晶球 · 蜡笔立体书 · 合成器机架), loaded
   unchanged; they read the cards through window.MinestAI, which v2-data.js already stands in for here, so they show
   the board and list picked in 2.0. Each is a full-screen view of its own: while one is open the deck and the board
   key step aside (as for an exploded card), and its own ✕ brings them back; picking one of 2.0's own modes closes it. */
(function () {
  'use strict';
  var box = document.getElementById('v2-modes'); if (!box || !window.Cards2) return;
  var S = function (p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>'; };
  // [id, 中文, English, the view's API, colour, icon]
  var X = [
    ['x-helix', '螺旋卡片', 'Helix Cards', 'MinestHelixCards', '#6ff0c2', S('<path d="M7 3c6 3 6 6 0 9s-6 6 0 9"/><path d="M17 3c-6 3-6 6 0 9s6 6 0 9"/>')],
    ['x-prism', '棱镜瀑布', 'Prism', 'MinestPrismCards', '#9ad0ff', S('<path d="M12 3l9 16H3z"/><path d="M12 3v16"/>')],
    ['x-archive', '藏品夹', 'Archive', 'MinestArchiveCards', '#f2c14e', S('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 11h8M8 15h5"/>')],
    ['x-blueprint', '蓝图立体卡', 'Blueprint', 'MinestBlueprintCards', '#5cc8ff', S('<path d="M3 17l9 4 9-4M3 12l9 4 9-4M3 7l9-4 9 4-9 4z"/>')],
    ['x-globes', '水晶球', 'Globes', 'MinestGlobesCards', '#c8e6ff', S('<circle cx="12" cy="10" r="7"/><path d="M7 18h10l-1 3H8z"/>')],
    ['x-popbook', '蜡笔立体书', 'Popbook', 'MinestPopbookCards', '#ff9f6b', S('<path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1z"/><path d="M12 6v14"/>')],
    ['x-rack', '合成器机架', 'Rack', 'MinestEurorackCards', '#ffd166', S('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="10" r="1.6"/><circle cx="16" cy="10" r="1.6"/><path d="M7 15h10"/>')]
  ];
  function api(x) { return window[x[3]] || null; }
  function isOpen(x) { var a = api(x); try { return !!(a && a.isOpen && a.isOpen()); } catch (e) { return false; } }
  function closeAll(except) { X.forEach(function (x) { if (x !== except && isOpen(x)) try { api(x).close(true); } catch (e) {} }); }
  function sync() {
    var open = null; X.forEach(function (x) { if (isOpen(x)) open = x; });
    document.body.classList.toggle('v2-x3', !!open);
    [].forEach.call(box.querySelectorAll('button.x3'), function (b) { var on = !!open && b.dataset.x === open[0]; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    if (open) document.documentElement.style.setProperty('--v2-acc', open[4]);
  }
  function pick(x) {
    try { Cards2.tour(false); } catch (e) {}
    closeAll(x);
    var a = api(x); if (!a) return;
    try { a.open(); } catch (e) {}
    sync(); setTimeout(sync, 60);
  }

  /* on the deck, after 2.0's own thirteen, behind a hairline */
  var sep = document.createElement('i'); sep.className = 'vw-sep x3-sep'; sep.setAttribute('aria-hidden', 'true'); box.appendChild(sep);
  X.forEach(function (x) {
    if (!api(x)) return;   // a view whose script did not load is not offered
    var b = document.createElement('button'); b.type = 'button'; b.className = 'x3'; b.dataset.x = x[0]; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', 'false');
    b.title = x[1] + ' · ' + x[2]; b.style.setProperty('--x3-acc', x[4]);
    b.innerHTML = x[5] + '<span>' + x[1] + '</span>';
    b.onclick = function () { pick(x); };
    box.appendChild(b);
  });
  /* one of 2.0's own modes (or the tour): the open view closes first */
  box.addEventListener('click', function (e) { if (e.target.closest('button[data-m], button.vw')) { closeAll(null); sync(); } }, true);
  var tb = document.getElementById('v2-tour'); if (tb) tb.addEventListener('click', function () { closeAll(null); sync(); }, true);
  /* a view's own ✕, its own tabs (Helix · Prism · … switch among the seven) or Escape: the deck follows */
  setInterval(sync, 400);
  document.addEventListener('click', function () { setTimeout(sync, 80); }, true);

  window.Cards2X = { modes: X.map(function (x) { return x[0]; }), open: function (id) { var x = X.filter(function (y) { return y[0] === id; })[0]; if (x) pick(x); }, close: function () { closeAll(null); sync(); } };
})();
