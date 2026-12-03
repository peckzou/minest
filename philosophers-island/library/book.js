/* Minest · 哲学小岛 · 📖 书本阅读（2026-12-03, the user: "先把第一个书本阅读那个打磨到极致，要变成最好的电子交互体验"）
   window.PIBook.open(host, opt) → { key(e), esc(), destroy(), turn(d), state() }
   opt: { paras: [{ t, h }], secs: [{ title, i }], seczh(title), file, title, zh, author, at (a paragraph index), note(title, text) }

   · Pagination is the browser's own: each chapter is laid out once in CSS columns exactly one page wide, so a page is a
     column — precise at any size, fast, and a new font size keeps your place (the place is a paragraph and a point in it).
   · A page view is a window onto a chapter's columns; turning to a page in the same chapter only moves the window.
   · The page turn is a real fold: the fold line is the perpendicular bisector of the dragged corner and the pointer;
     the lifted flap shows the next page's back (the same view, reflected over the fold), and the shadows are drawn
     on a canvas each frame. Drag a corner (mouse, finger, pen), click or tap a page edge, ←/→, Space, PageUp/Down,
     or a sideways two-finger swipe on a trackpad. Narrow screens read one page at a time and the page curls away.
   · Highlights, search hits and the sentence being read aloud are CSS Custom Highlights: the text itself is never
     wrapped or changed, so every view of a chapter stays one layout.
   Kept on this device: localStorage 'pi.book.v2.<file>' (where you are, highlights and notes, bookmarks) and
   'pi.book.prefs' (size, spacing, typeface, theme, layout, sound). */
(function () {
  'use strict';
  if (window.PIBook) return;
  var PREFS = 'pi.book.prefs', SIZES = [15, 16.5, 18, 19.5, 21, 23, 25.5], LEADS = [1.5, 1.68, 1.86];
  var THEMES = { paper: '纸张', sepia: '米黄', green: '护眼', night: '夜间' }, HL = { y: '#f7d154', g: '#9ad98a', b: '#8cc4ff', p: '#f2a7c7' };
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function ls(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  var CSS = [
    '.bk{position:absolute;inset:0;overflow:hidden;user-select:none;-webkit-user-select:none;touch-action:none;--paper:#f7f0e1;--ink:#2a2017;--mute:#8b7a62;--accent:#9c3a2b;--desk1:#4a3222;--desk2:#1a100a;--edge:#e6dbc2;--chrome:rgba(28,19,12,.86);--chromeInk:#f4e9d3}',
    '.bk.sepia{--paper:#efe0c2;--ink:#3b2a18;--edge:#dccaa5}.bk.green{--paper:#dfecd6;--ink:#1f2e1c;--mute:#6d7f63;--edge:#c7d8bd;--accent:#4f7a3a}',
    '.bk.night{--paper:#1e1c19;--ink:#cfc5b4;--mute:#7d7364;--accent:#d9a067;--desk1:#141210;--desk2:#050404;--edge:#2c2924;--chrome:rgba(10,9,8,.9);--chromeInk:#d8cdbb}',
    '.bk-desk{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 30%,var(--desk1) 0%,var(--desk2) 75%)}',
    '.bk-desk:after{content:"";position:absolute;inset:0;opacity:.18;background:repeating-linear-gradient(92deg,rgba(255,255,255,.05) 0 2px,transparent 2px 9px)}',
    '.bk-book{position:absolute;transform:translateZ(0)}',
    '.bk-board{position:absolute;border-radius:5px 9px 9px 5px;background:linear-gradient(90deg,#4a171c,#6b2229 48%,#3a1013 50%,#6b2229 52%,#4a171c);box-shadow:0 30px 60px rgba(0,0,0,.55),0 8px 18px rgba(0,0,0,.4)}',
    '.bk.single .bk-board{border-radius:3px 9px 9px 3px;background:linear-gradient(90deg,#3a1013,#6b2229 6%,#4a171c)}',
    '.bk-edge{position:absolute;top:0;bottom:0;background:repeating-linear-gradient(90deg,var(--edge) 0 1px,var(--paper) 1px 2.4px);box-shadow:inset 0 0 6px rgba(0,0,0,.18);border-radius:2px}',
    '.bk-pv{position:absolute;top:0;overflow:hidden;background:var(--paper);color:var(--ink);will-change:transform,clip-path}',
    '.bk-pv:before{content:"";position:absolute;inset:0;pointer-events:none;z-index:2}',
    '.bk-pv.l:before{background:linear-gradient(270deg,rgba(0,0,0,.22) 0,rgba(0,0,0,.08) 2.2%,transparent 9%),linear-gradient(90deg,rgba(0,0,0,.06),transparent 3%)}',
    '.bk-pv.r:before{background:linear-gradient(90deg,rgba(0,0,0,.24) 0,rgba(0,0,0,.08) 2.2%,transparent 9%),linear-gradient(270deg,rgba(0,0,0,.06),transparent 3%)}',
    '.bk-pv.s:before{background:linear-gradient(90deg,rgba(0,0,0,.14) 0,transparent 4%),linear-gradient(270deg,rgba(0,0,0,.05),transparent 3%)}',
    '.bk-pv.blank .bk-win,.bk-pv.blank .bk-hd,.bk-pv.blank .bk-ft{visibility:hidden}.bk-pv.ghost .bk-win,.bk-pv.ghost .bk-hd,.bk-pv.ghost .bk-ft{opacity:.1}',
    '.bk-hd,.bk-ft{position:absolute;left:0;right:0;text-align:center;font:500 11.5px/1 "Iowan Old Style","Palatino","Songti SC",Georgia,serif;letter-spacing:.14em;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 12%;box-sizing:border-box}',
    '.bk-hd{text-transform:uppercase;font-variant:small-caps}.bk-ft{letter-spacing:.06em}',
    '.bk-win{position:absolute;overflow:hidden}',
    '.bk-flow{position:absolute;left:0;top:0;column-fill:auto;font-family:var(--face);color:var(--ink);text-align:justify;hyphens:auto;-webkit-hyphens:auto;text-rendering:optimizeLegibility;font-kerning:normal;font-feature-settings:"liga","onum","kern";orphans:2;widows:2;user-select:text;-webkit-user-select:text}',
    '.bk-flow p{margin:0;text-indent:1.6em}.bk-flow p.first{text-indent:0}.bk-flow p+p{margin-top:.18em}',
    '.bk-flow.cjk p{text-indent:2em;text-align:justify;text-justify:inter-character}',
    '.bk-flow p.first:first-letter{float:left;font-size:3.35em;line-height:.86;padding:.06em .09em 0 0;color:var(--accent);font-weight:600}',
    '.bk-flow.cjk p.first:first-letter{font-size:2.6em;line-height:1;padding:.04em .12em 0 0}',
    '.bk-ch{break-before:column;break-after:avoid;text-align:center;margin:12% 0 1.6em;color:var(--ink)}',
    '.bk-ch small{display:block;font-size:.72em;letter-spacing:.32em;color:var(--accent);margin-bottom:.9em;text-transform:uppercase}',
    '.bk-ch b{display:block;font-weight:500;font-size:1.42em;line-height:1.25;letter-spacing:.02em}',
    '.bk-ch i{display:block;margin:1.1em auto 0;width:3.2em;height:1px;background:var(--accent);opacity:.6;position:relative}',
    '.bk-ch i:after{content:"❦";position:absolute;left:50%;top:-.72em;transform:translateX(-50%);background:var(--paper);padding:0 .35em;color:var(--accent);font-style:normal;font-size:.9em}',
    '.bk-flow h6{break-after:avoid;margin:1.2em 0 .6em;text-align:center;font-weight:600;font-size:1em;letter-spacing:.08em;color:var(--accent)}',
    '::highlight(bk-y){background-color:rgba(247,209,84,.55)}::highlight(bk-g){background-color:rgba(154,217,138,.55)}::highlight(bk-b){background-color:rgba(140,196,255,.5)}::highlight(bk-p){background-color:rgba(242,167,199,.55)}',
    '::highlight(bk-q){background-color:rgba(255,140,0,.45);color:inherit}::highlight(bk-tts){background-color:rgba(156,58,43,.18);text-decoration:underline;text-decoration-color:var(--accent)}',
    '.bk-shade{position:absolute;pointer-events:none;z-index:30}',
    '.bk-ribbon{position:absolute;width:15px;top:-8px;height:0;background:linear-gradient(90deg,#8e1b22,#c62a33 50%,#8e1b22);box-shadow:1px 3px 5px rgba(0,0,0,.35);clip-path:polygon(0 0,100% 0,100% 100%,50% calc(100% - 9px),0 100%);transition:height .45s cubic-bezier(.3,1.4,.5,1);z-index:31;pointer-events:none}',
    '.bk-ribbon.on{height:28%}',
    /* chrome */
    '.bk-bar{position:absolute;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:4px;padding:6px 8px;border-radius:16px;background:var(--chrome);color:var(--chromeInk);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);box-shadow:0 10px 30px rgba(0,0,0,.35);font:500 13px -apple-system,system-ui,"PingFang SC",sans-serif;z-index:60;transition:opacity .28s,transform .28s;max-width:calc(100% - 24px)}',
    '.bk-bar.top{top:12px}.bk-bar.bot{bottom:12px;width:min(760px,calc(100% - 24px));flex-direction:column;align-items:stretch;gap:6px;padding:10px 16px 9px}',
    '.bk.calm .bk-bar.top{opacity:0;transform:translate(-50%,-14px);pointer-events:none}.bk.calm .bk-bar.bot{opacity:0;transform:translate(-50%,14px);pointer-events:none}',
    '.bk-bar button{all:unset;cursor:pointer;padding:6px 10px;border-radius:10px;white-space:nowrap;line-height:1.2}.bk-bar button:hover{background:rgba(255,255,255,.1)}.bk-bar button.on{background:rgba(255,255,255,.18)}',
    '.bk-bar button:focus-visible,.bk-panel button:focus-visible,.bk-pop button:focus-visible{outline:2px solid #f2c46d;outline-offset:1px}',
    '.bk-where{display:flex;justify-content:space-between;font-size:12px;opacity:.82;gap:12px}.bk-where span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.bk-scrub{position:relative;height:22px}.bk-scrub input{position:absolute;inset:0;width:100%;margin:0;opacity:0;cursor:pointer}',
    '.bk-track{position:absolute;left:0;right:0;top:9px;height:4px;border-radius:2px;background:rgba(255,255,255,.18)}.bk-fill{position:absolute;left:0;top:0;bottom:0;border-radius:2px;background:#f2c46d}',
    '.bk-tick{position:absolute;top:-3px;width:1px;height:10px;background:rgba(255,255,255,.35)}.bk-knob{position:absolute;top:-6px;width:16px;height:16px;margin-left:-8px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.4)}',
    '.bk-tip{position:absolute;bottom:30px;transform:translateX(-50%);background:#fff;color:#2a2017;padding:6px 10px;border-radius:9px;font-size:12px;white-space:nowrap;box-shadow:0 6px 16px rgba(0,0,0,.3);pointer-events:none;display:none}',
    '.bk-panel{position:absolute;top:64px;bottom:12px;width:min(380px,calc(100% - 24px));right:12px;background:var(--chrome);color:var(--chromeInk);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border-radius:18px;box-shadow:0 18px 40px rgba(0,0,0,.45);z-index:70;display:flex;flex-direction:column;font:14px/1.5 -apple-system,system-ui,"PingFang SC",sans-serif;transform:translateX(calc(100% + 24px));transition:transform .32s cubic-bezier(.2,.9,.25,1)}',
    '.bk-panel.left{right:auto;left:12px;transform:translateX(calc(-100% - 24px))}.bk-panel.open{transform:none}',
    '.bk-panel h3{margin:0;padding:16px 18px 8px;font:600 15px -apple-system,system-ui,"PingFang SC",sans-serif;display:flex;align-items:center;gap:8px}.bk-panel h3 button{all:unset;cursor:pointer;margin-left:auto;padding:2px 8px;border-radius:8px;opacity:.75}',
    '.bk-list{overflow:auto;padding:0 8px 12px;flex:1}.bk-item{display:block;width:100%;box-sizing:border-box;text-align:left;all:unset;cursor:pointer;padding:9px 12px;border-radius:10px;display:flex;gap:10px;align-items:baseline}',
    '.bk-item:hover{background:rgba(255,255,255,.08)}.bk-item.on{background:rgba(242,196,109,.18)}.bk-item em{font-style:normal;opacity:.6;font-size:12px;margin-left:auto;white-space:nowrap}.bk-item small{display:block;opacity:.65;font-size:12px}',
    '.bk-item mark{background:rgba(255,160,40,.45);color:inherit;border-radius:2px}.bk-sw{width:10px;height:10px;border-radius:50%;flex:none;margin-top:4px}',
    '.bk-set{padding:4px 18px 18px;overflow:auto}.bk-set label{display:block;margin:14px 0 7px;font-size:12px;letter-spacing:.1em;opacity:.7}',
    '.bk-seg{display:flex;gap:6px;flex-wrap:wrap}.bk-seg button{all:unset;cursor:pointer;padding:8px 12px;border-radius:10px;background:rgba(255,255,255,.08);flex:1;text-align:center;min-width:44px}.bk-seg button.on{background:#f2c46d;color:#2a2017}',
    '.bk-search{margin:0 14px 8px;display:flex;gap:8px}.bk-search input{flex:1;font:inherit;padding:9px 12px;border-radius:10px;border:0;background:rgba(255,255,255,.1);color:inherit;outline:none}.bk-search input:focus{box-shadow:0 0 0 2px #f2c46d}',
    '.bk-empty{opacity:.6;padding:12px 14px;font-size:13px}',
    '.bk-pop{position:absolute;z-index:80;display:flex;gap:2px;align-items:center;padding:5px;border-radius:12px;background:#2a2017;color:#f4e9d3;box-shadow:0 10px 26px rgba(0,0,0,.4);font:500 13px -apple-system,system-ui,"PingFang SC",sans-serif;transform:translate(-50%,-100%);margin-top:-10px}',
    '.bk-pop button{all:unset;cursor:pointer;padding:6px 9px;border-radius:8px;white-space:nowrap}.bk-pop button:hover{background:rgba(255,255,255,.12)}.bk-pop .dot{width:16px;height:16px;padding:0;margin:0 3px;border-radius:50%;box-shadow:inset 0 0 0 2px rgba(255,255,255,.25)}',
    '.bk-pop textarea{font:14px/1.5 -apple-system,system-ui,"PingFang SC",sans-serif;width:260px;height:84px;border-radius:8px;border:0;padding:8px;resize:none}',
    '.bk-toast{position:absolute;left:50%;top:70px;transform:translateX(-50%);background:var(--chrome);color:var(--chromeInk);padding:8px 14px;border-radius:12px;font:13px -apple-system,system-ui,"PingFang SC",sans-serif;z-index:90;opacity:0;transition:opacity .25s;pointer-events:none}.bk-toast.on{opacity:1}',
    '.bk-veil{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#f4e9d3;font:14px -apple-system,system-ui,"PingFang SC",sans-serif;z-index:95;background:rgba(10,7,5,.35)}',
    '.bk-hot{position:absolute;top:0;bottom:0;width:14%;z-index:25;cursor:pointer}',
    '.bk-measure{position:absolute;left:-200000px;top:0;visibility:hidden;pointer-events:none}',
    '@media (max-width:620px){.bk-bar.top button span{display:none}.bk-bar.top{gap:0}}',
    '@media (prefers-reduced-motion:reduce){.bk-panel,.bk-bar,.bk-ribbon{transition:none}}'
  ].join('\n');

  function open(host, opt) {
    var paras = opt.paras || [], secs = opt.secs || [], seczh = opt.seczh || function () { return ''; };
    var FILE = opt.file || 'book', SAVE = 'pi.book.v2.' + FILE, BOOKNAME = opt.zh || opt.title || '';
    var cjk = /[一-鿿]/.test((paras[30] || paras[0] || { t: '' }).t);
    var prefs = Object.assign({ size: cjk ? 3 : 2, lead: 1, face: 'serif', theme: 'paper', layout: 'auto', sound: true }, ls(PREFS) || {});
    var saved = Object.assign({ pi: 0, off: 0, hl: [], bm: [] }, ls(SAVE) || {});
    if (opt.at != null && paras[opt.at]) { saved.pi = opt.at; saved.off = 0; }
    if (!document.getElementById('bk-css')) { var st = el('style'); st.id = 'bk-css'; st.textContent = CSS; document.head.appendChild(st); }

    /* ---------------- chapters: the sections the reader already found, front matter first ---------------- */
    var chapters = [], starts = secs.map(function (s) { return s.i; }).filter(function (i, k, a) { return a.indexOf(i) === k; }).sort(function (a, b) { return a - b; });
    if (!starts.length || starts[0] > 0) starts.unshift(0);
    starts.forEach(function (s, k) {
      var e = k + 1 < starts.length ? starts[k + 1] : paras.length, sec = secs.filter(function (x) { return x.i === s; })[0];
      var title = sec ? sec.title : (paras[s] && paras[s].h ? paras[s].t : (k === 0 ? '开篇' : ''));
      chapters.push({ a: s, b: e, title: title, zh: sec ? seczh(sec.title) : '', n: 0, g0: 0 });
    });
    var chOf = new Int32Array(paras.length); chapters.forEach(function (c, k) { for (var i = c.a; i < c.b; i++) chOf[i] = k; });
    var tmpl = [];   // a chapter's flow, built once per chapter and cloned into each view of it
    function chapterHTML(k) {
      var c = chapters[k], h = '', first = true;
      for (var i = c.a; i < c.b; i++) {
        var p = paras[i];
        if (p.h) {
          if (i === c.a) h += '<header class="bk-ch" data-pi="' + i + '">' + (c.zh ? '<small>' + esc(c.zh) + '</small>' : '<small>' + (k ? 'Chapter ' + k : '&nbsp;') + '</small>') + '<b>' + esc(p.t) + '</b><i></i></header>';
          else h += '<h6 data-pi="' + i + '">' + esc(p.t) + '</h6>';
          first = true; continue;
        }
        h += '<p data-pi="' + i + '"' + (first && p.t.length > 140 && /^[A-Za-z\u4e00-\u9fff]/.test(p.t) ? ' class="first"' : '') + '>' + esc(p.t) + '</p>'; if (p.t.length > 140) first = false;   // the drop cap: the first real paragraph of a chapter
      }
      if (!h) h = '<p data-pi="' + c.a + '">&nbsp;</p>';
      return h;
    }

    /* ---------------- the stage ---------------- */
    var root = el('div', 'bk ' + prefs.theme), desk = el('div', 'bk-desk'), book = el('div', 'bk-book');
    root.appendChild(desk); root.appendChild(book); host.appendChild(root);
    root.addEventListener('scroll', function () { if (root.scrollLeft || root.scrollTop) { root.scrollLeft = 0; root.scrollTop = 0; } });   // a focused field in a sliding panel must not scroll the stage
    var board = el('div', 'bk-board'), edgeL = el('div', 'bk-edge'), edgeR = el('div', 'bk-edge');
    book.appendChild(board); book.appendChild(edgeL); book.appendChild(edgeR);
    function mkView(side) {
      var v = el('div', 'bk-pv ' + side), hd = el('div', 'bk-hd'), win = el('div', 'bk-win'), ft = el('div', 'bk-ft');
      v.appendChild(hd); v.appendChild(win); v.appendChild(ft);
      return { el: v, hd: hd, win: win, ft: ft, ch: -1, flow: null, g: -1, side: side };
    }
    var VL = mkView('l'), VR = mkView('r'), VU = mkView('r'), VB = mkView('l');   // left, right, the page under a turning one, the turning page's back
    [VU, VL, VR, VB].forEach(function (v) { book.appendChild(v.el); });
    VU.el.style.display = VB.el.style.display = 'none';
    var shade = el('canvas', 'bk-shade'), sx = shade.getContext('2d'); book.appendChild(shade);
    var ribbon = el('div', 'bk-ribbon'); book.appendChild(ribbon);
    var hotL = el('div', 'bk-hot'), hotR = el('div', 'bk-hot'); hotL.title = '上一页'; hotR.title = '下一页'; root.appendChild(hotL); root.appendChild(hotR);
    var measure = el('div', 'bk-measure'); root.appendChild(measure);

    /* chrome: top tools, bottom place and scrubber */
    var top = el('div', 'bk-bar top'), bot = el('div', 'bk-bar bot');
    function tool(icon, label, title, fn) { var b = el('button'); b.innerHTML = icon + ' <span>' + label + '</span>'; b.title = title; b.setAttribute('aria-label', title); b.onclick = function (e) { e.stopPropagation(); fn(b); }; top.appendChild(b); return b; }
    var bToc = tool('☰', '目录', '目录 (T)', function () { panel('toc'); });
    var bMark = tool('🔖', '书签', '把这一页加入书签 (B)', function () { toggleMark(); });
    var bNotes = tool('✎', '笔记', '高亮与笔记 (N)', function () { panel('notes'); });
    var bFind = tool('⌕', '搜索', '在书里搜索 (F)', function () { panel('find'); });
    var bRead = tool('🔊', '朗读', '从这一页开始朗读 (R)', function () { tts.on ? tts.stop() : tts.start(); });
    var bSet = tool('Aa', '', '字号、主题与版式 (A)', function () { panel('set'); });
    root.appendChild(top);
    var where = el('div', 'bk-where'), wChap = el('span'), wPage = el('span'); where.appendChild(wChap); where.appendChild(wPage);
    var scrub = el('div', 'bk-scrub'), track = el('div', 'bk-track'), fill = el('div', 'bk-fill'), knob = el('div', 'bk-knob'), tip = el('div', 'bk-tip'), range = el('input');
    range.type = 'range'; range.min = 0; range.step = 1; range.setAttribute('aria-label', '阅读进度');
    track.appendChild(fill); scrub.appendChild(track); scrub.appendChild(knob); scrub.appendChild(tip); scrub.appendChild(range);
    bot.appendChild(where); bot.appendChild(scrub); root.appendChild(bot);
    var toastEl = el('div', 'bk-toast'); root.appendChild(toastEl);
    var toastT = 0; function toast(t) { toastEl.textContent = t; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 1700); }

    /* ---------------- geometry and pagination ---------------- */
    var G = { W: 0, H: 0, PW: 0, SX: 0, single: false, pad: null, colW: 0, colH: 0, gap: 0 };
    var pages = [];      // global page → [chapter, column]
    var pStart = new Int32Array(paras.length), pEnd = new Int32Array(paras.length);
    var spread = 0;      // spreads: two pages (or one in single mode)
    function face() { return prefs.face === 'sans' ? '-apple-system,"PingFang SC","Helvetica Neue",system-ui,sans-serif' : (cjk ? '"Songti SC","Noto Serif SC","Source Han Serif SC",serif' : '"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,"Songti SC",serif'); }
    function layoutBox() {
      var w = host.clientWidth, h = host.clientHeight, single = prefs.layout === 'single' || (prefs.layout === 'auto' && (w < 860 || w / h < 1.05));
      var availH = h - (single ? 96 : 118), availW = w - (single ? 28 : 70), ratio = single ? clamp(availW / availH, 0.56, 0.72) : 0.69;   // a phone: a taller page
      var PH = Math.max(320, availH), PW = PH * ratio;
      if ((single ? PW : PW * 2) > availW) { PW = single ? availW : availW / 2; PH = PW / ratio; }
      PW = Math.floor(PW); PH = Math.floor(PH);
      G.single = single; G.PW = PW; G.H = PH; G.W = single ? PW : PW * 2; G.SX = single ? 0 : PW;
      var fs = SIZES[prefs.size] * (PW < 360 ? 0.92 : 1) * (cjk ? 1.04 : 1);
      G.fs = fs; G.lh = LEADS[prefs.lead] + (cjk ? 0.16 : 0);
      var padT = Math.round(PH * 0.085), padB = Math.round(PH * 0.09), padO = Math.round(PW * 0.11), padI = Math.round(PW * (single ? 0.1 : 0.085));
      G.pad = { t: padT, b: padB, o: padO, i: padI };
      G.colW = PW - padO - padI; G.gap = 60;
      var lineH = fs * G.lh; G.colH = Math.floor((PH - padT - padB) / lineH) * lineH;   // whole lines: the last line never gets cut
      root.classList.toggle('single', single);
      book.style.width = G.W + 'px'; book.style.height = G.H + 'px';
      book.style.left = Math.round((w - G.W) / 2) + 'px'; book.style.top = Math.round((h - G.H) / 2 - 6) + 'px';
      var bw = single ? 10 : 16; board.style.left = -bw + 'px'; board.style.top = -10 + 'px'; board.style.width = (G.W + bw * 2) + 'px'; board.style.height = (G.H + 20) + 'px';
      shade.width = Math.round(G.W * 2.2 * dpr()); shade.height = Math.round(G.H * 1.6 * dpr()); shade.style.width = G.W * 2.2 + 'px'; shade.style.height = G.H * 1.6 + 'px';
      shade.style.left = -G.W * 0.6 + 'px'; shade.style.top = -G.H * 0.3 + 'px';
      hotL.style.left = book.style.left; hotR.style.left = (parseFloat(book.style.left) + G.W - G.W * 0.14) + 'px'; hotL.style.width = hotR.style.width = G.W * 0.14 + 'px';
      hotL.style.top = hotR.style.top = book.style.top; hotL.style.height = hotR.style.height = G.H + 'px'; hotL.style.bottom = hotR.style.bottom = 'auto';
      ribbon.style.left = (single ? G.PW - 48 : G.SX + 26) + 'px';
      [VL, VR, VU, VB].forEach(function (v) { sizeView(v); });
    }
    function dpr() { return Math.min(2, window.devicePixelRatio || 1); }
    function flowStyle(f) {
      f.style.width = G.colW + 'px'; f.style.height = G.colH + 'px'; f.style.columnWidth = G.colW + 'px'; f.style.columnGap = G.gap + 'px';
      f.style.fontSize = G.fs + 'px'; f.style.lineHeight = G.lh; f.style.setProperty('--face', face()); f.className = 'bk-flow' + (cjk ? ' cjk' : '');
    }
    function sizeView(v) {
      var left = v.side === 'l' ? 0 : G.SX, P = G.pad, outer = v.side === 'l' || G.single;
      v.el.className = 'bk-pv ' + (G.single ? 's' : v.side) + (v.blank ? ' blank' : '');
      v.el.style.width = G.PW + 'px'; v.el.style.height = G.H + 'px'; v.el.style.left = left + 'px';
      v.win.style.top = P.t + 'px'; v.win.style.height = G.colH + 'px'; v.win.style.width = G.colW + 'px';
      v.win.style.left = (outer ? P.o : P.i) + 'px';
      v.hd.style.top = Math.round(P.t * 0.42) + 'px'; v.ft.style.bottom = Math.round(P.b * 0.36) + 'px';
      v.ch = -1;   // re-clone at the new size
    }
    var busyLayout = false;
    function paginate(done) {
      busyLayout = true;
      var veil = el('div', 'bk-veil', '排版中…'); root.appendChild(veil);
      measure.innerHTML = ''; var f = el('div'); flowStyle(f); measure.appendChild(f);
      tmpl = []; pages = []; var k = 0, step = G.gap + G.colW;
      function batch() {
        var t0 = performance.now();
        while (k < chapters.length && performance.now() - t0 < 24) {
          var c = chapters[k]; if (!tmpl[k]) tmpl[k] = chapterHTML(k);
          f.innerHTML = tmpl[k]; var left = f.getBoundingClientRect().left;
          var n = Math.max(1, Math.round((f.scrollWidth + G.gap) / step));
          c.n = n; c.g0 = pages.length; for (var q = 0; q < n; q++) pages.push([k, q]);
          var ps = f.children;
          for (var j = 0; j < ps.length; j++) {
            var pi = +ps[j].getAttribute('data-pi'), rs = ps[j].getClientRects(); if (!rs.length) continue;
            pStart[pi] = c.g0 + clamp(Math.floor((rs[0].left - left + 2) / step), 0, n - 1);
            pEnd[pi] = c.g0 + clamp(Math.floor((rs[rs.length - 1].left - left + 2) / step), 0, n - 1);
          }
          for (var pi2 = c.a; pi2 < c.b; pi2++) if (!pStart[pi2] && pi2 > c.a) { pStart[pi2] = pStart[pi2 - 1]; pEnd[pi2] = pEnd[pi2 - 1]; }
          if (!G.single && n % 2 && k + 1 < chapters.length) { /* chapters open on either page; nothing to pad */ }
          k++;
        }
        veil.textContent = '排版中 ' + Math.round(k / chapters.length * 100) + '%';
        if (k < chapters.length) { setTimeout(batch, 0); return; }
        f.innerHTML = ''; veil.remove(); busyLayout = false;
        range.max = Math.max(0, spreads() - 1);
        ticks(); done && done();
      }
      batch();
    }
    function spreads() { return G.single ? pages.length : Math.ceil((pages.length + 1) / 2); }
    /* spread s shows pages: single → [s]; double → left = 2s-1, right = 2s (the first right page stands alone, as in a printed book) */
    function pagesOf(s) { return G.single ? [-1, s] : [2 * s - 1, 2 * s]; }
    function spreadOf(g) { return G.single ? g : Math.floor((g + 1) / 2); }

    /* a view onto page g: its chapter's flow (cloned once per chapter), moved to the right column */
    function show(v, g) {
      v.g = g; var blank = g < 0 || g >= pages.length; v.blank = blank;
      v.el.classList.toggle('blank', blank);
      if (blank) { v.hd.textContent = ''; v.ft.textContent = ''; return; }
      var pc = pages[g], k = pc[0];
      if (v.ch !== k) { v.win.innerHTML = ''; var f = el('div'); flowStyle(f); f.innerHTML = tmpl[k] || (tmpl[k] = chapterHTML(k)); v.win.appendChild(f); v.flow = f; v.ch = k; }
      v.flow.style.transform = 'translateX(' + (-pc[1] * (G.colW + G.gap)) + 'px)';
      var c = chapters[k], head = (v.side === 'l' && !G.single) ? BOOKNAME : (c.zh ? c.zh + ' · ' : '') + (c.title || BOOKNAME);
      v.hd.textContent = pc[1] === 0 ? '' : head; v.ft.textContent = String(g + 1);
    }
    function render() {
      var pp = pagesOf(spread); show(VL, pp[0]); show(VR, pp[1]);
      VL.el.style.display = G.single ? 'none' : '';
      var read = G.single ? spread / Math.max(1, pages.length - 1) : spread / Math.max(1, spreads() - 1);
      var thick = Math.min(14, 3 + pages.length / 120);
      edgeL.style.display = G.single ? 'none' : ''; edgeL.style.left = -Math.max(1, thick * read) + 'px'; edgeL.style.width = Math.max(1, thick * read) + 'px';
      edgeR.style.left = G.W + 'px'; edgeR.style.width = Math.max(1, thick * (1 - read)) + 'px';
      place(); paintHL(); chrome();
      var on = isMarked(); ribbon.classList.toggle('on', on); bMark.classList.toggle('on', on);
    }
    /* where you are: the paragraph at the top of the page and how far into it */
    function place() {
      var g = Math.max(0, pagesOf(spread)[G.single ? 1 : 0] < 0 ? 0 : pagesOf(spread)[G.single ? 1 : 0]), pc = pages[g]; if (!pc) return;
      var c = chapters[pc[0]], best = c.a;
      for (var i = c.a; i < c.b; i++) { if (pStart[i] <= g) best = i; else break; }
      var span = Math.max(1, pEnd[best] - pStart[best] + 1);
      saved.pi = best; saved.off = Math.round(clamp((g - pStart[best]) / span, 0, 0.99) * paras[best].t.length);
      ls(SAVE, saved); try { localStorage.setItem('pi.page.' + FILE, spread); } catch (e) {}
    }
    function spreadAt(pi, off) {
      var g = pStart[pi] || 0, span = pEnd[pi] - pStart[pi];
      if (span > 0 && off) g += Math.floor(off / Math.max(1, paras[pi].t.length) * (span + 1));
      return spreadOf(clamp(g, 0, pages.length - 1));
    }
    function chrome() {
      var pp = pagesOf(spread), g = Math.max(0, pp[1] >= pages.length ? pp[0] : pp[1]), pc = pages[g] || [0, 0], c = chapters[pc[0]];
      wChap.textContent = (c.zh ? c.zh + ' · ' : '') + (c.title || BOOKNAME);
      var left = c.g0 + c.n - 1 - g, words = 0;
      for (var i = c.a; i < c.b; i++) if (pStart[i] >= g) words += cjk ? paras[i].t.length / 2 : paras[i].t.split(' ').length;
      var mins = Math.max(1, Math.round(words / 230));
      wPage.textContent = (left > 0 ? '本章还剩 ' + left + ' 页 · 约 ' + mins + ' 分钟 · ' : '本章最后一页 · ') + '第 ' + (g + 1) + ' / ' + pages.length + ' 页';
      var r = spread / Math.max(1, spreads() - 1); fill.style.width = r * 100 + '%'; knob.style.left = r * 100 + '%'; range.value = spread;
    }
    function ticks() { scrub.querySelectorAll('.bk-tick').forEach(function (t) { t.remove(); }); var tot = Math.max(1, spreads() - 1); chapters.forEach(function (c, k) { if (!k || chapters.length > 120) return; var t = el('div', 'bk-tick'); t.style.left = spreadOf(c.g0) / tot * 100 + '%'; track.appendChild(t); }); }

    /* ---------------- highlights, search hits, the sentence being read: CSS Custom Highlights ---------------- */
    var HAS_HL = !!(window.CSS && CSS.highlights && window.Highlight);
    var query = null, ttsSpan = null;
    function rangeIn(v, pi, s, e) {
      if (!v.flow || v.blank) return null; var p = v.flow.querySelector('[data-pi="' + pi + '"]'); if (!p) return null;
      var tn = p.firstChild; if (!tn || tn.nodeType !== 3) return null; var L = tn.length; s = clamp(s, 0, L); e = clamp(e, s, L); if (e <= s) return null;
      var r = document.createRange(); r.setStart(tn, s); r.setEnd(tn, e); return r;
    }
    function paintHL() {
      var sets = { 'bk-y': [], 'bk-g': [], 'bk-b': [], 'bk-p': [], 'bk-q': [], 'bk-tts': [] };
      var views = [VL, VR, VU, VB].filter(function (v) { return v.el.style.display !== 'none' && !v.blank; });
      views.forEach(function (v) {
        var pc = pages[v.g]; if (!pc) return; var c = chapters[pc[0]];
        saved.hl.forEach(function (h) { for (var pi = h.a; pi <= h.b; pi++) { if (pi < c.a || pi >= c.b) continue; var r = rangeIn(v, pi, pi === h.a ? h.s : 0, pi === h.b ? h.e : 1e9); if (r) sets['bk-' + h.c].push(r); } });
        if (query) query.hits.forEach(function (q) { if (q[0] >= c.a && q[0] < c.b) { var r = rangeIn(v, q[0], q[1], q[1] + query.len); if (r) sets['bk-q'].push(r); } });
        if (ttsSpan && ttsSpan[0] >= c.a && ttsSpan[0] < c.b) { var r2 = rangeIn(v, ttsSpan[0], ttsSpan[1], ttsSpan[2]); if (r2) sets['bk-tts'].push(r2); }
      });
      if (HAS_HL) Object.keys(sets).forEach(function (k) { CSS.highlights.set(k, newHL(sets[k])); }); else boxHL(sets);
    }
    function newHL(list) { var h = new Highlight(); list.forEach(function (r) { h.add(r); }); return h; }
    /* without CSS Custom Highlights (older WebKit): the same ranges as tinted boxes laid over the text */
    var FILL = { 'bk-y': 'rgba(247,209,84,.5)', 'bk-g': 'rgba(154,217,138,.5)', 'bk-b': 'rgba(140,196,255,.45)', 'bk-p': 'rgba(242,167,199,.5)', 'bk-q': 'rgba(255,140,0,.42)', 'bk-tts': 'rgba(156,58,43,.16)' };
    function boxHL(sets) {
      [VL, VR].forEach(function (v) {
        var lay = v.win.querySelector('.bk-hlbox'); if (!lay) { lay = el('div', 'bk-hlbox'); lay.style.cssText = 'position:absolute;inset:0;pointer-events:none;mix-blend-mode:multiply;z-index:3'; v.win.appendChild(lay); }
        lay.innerHTML = ''; if (v.blank || v.el.style.display === 'none') return; var wr = v.win.getBoundingClientRect();
        Object.keys(sets).forEach(function (k) { sets[k].forEach(function (r) { if (!v.win.contains(r.startContainer)) return; [].forEach.call(r.getClientRects(), function (q) {
          if (q.right < wr.left || q.left > wr.right || q.width < 1) return; var b = el('div'); b.style.cssText = 'position:absolute;border-radius:2px;background:' + FILL[k] + ';left:' + (q.left - wr.left) + 'px;top:' + (q.top - wr.top) + 'px;width:' + q.width + 'px;height:' + q.height + 'px'; lay.appendChild(b); }); }); });
      });
    }

    /* ---------------- the page turn ---------------- */
    var curl = null, sound = mkSound();
    function canTurn(d) { return d > 0 ? spread + 1 < spreads() : spread > 0; }
    function beginCurl(d, cy) {
      if (curl || busyLayout || !canTurn(d)) return null;
      var pp = pagesOf(spread), np = pagesOf(spread + d);
      curl = { d: d, cy: cy, P: null };
      if (G.single) {
        if (d > 0) { show(VU, np[1]); show(VB, pp[1]); VB.el.classList.add('ghost'); curl.front = VR; curl.backBlank = true; }   // one page: its back shows the print through, faintly
        else { /* the previous page comes back from the left: it is the turning page, the current one lies under it */
          show(VU, pp[1]); show(VR, np[1]); curl.front = VR; curl.backBlank = true; curl.rev = true; }
      } else if (d > 0) { show(VU, np[1]); show(VB, np[0]); curl.front = VR; }
      else { show(VU, np[0]); VU.side = 'l'; sizeView(VU); show(VU, np[0]); show(VB, np[1]); VB.side = 'r'; sizeView(VB); show(VB, np[1]); curl.front = VL; }
      VU.el.style.display = ''; VB.el.style.display = '';
      VU.el.style.zIndex = 1; curl.front.el.style.zIndex = 3; VB.el.style.zIndex = 4;
      (d > 0 ? VL : VR).el.style.zIndex = 2;
      paintHL();
      return curl;
    }
    function corner() { var d = curl.d, fwd = d > 0 || (G.single && curl.rev); return { x: fwd ? G.SX + G.PW : G.SX - G.PW, y: curl.cy }; }
    function constrain(P) {
      var C = corner(), A = { x: G.SX, y: curl.cy }, R = G.PW, dx = P.x - A.x, dy = P.y - A.y, dd = Math.hypot(dx, dy);
      if (dd > R) { P = { x: A.x + dx / dd * R, y: A.y + dy / dd * R }; }
      var A2 = { x: G.SX, y: curl.cy > G.H / 2 ? 0 : G.H }, R2 = Math.hypot(G.PW, G.H), ex = P.x - A2.x, ey = P.y - A2.y, de = Math.hypot(ex, ey);
      if (de > R2) P = { x: A2.x + ex / de * R2, y: A2.y + ey / de * R2 };
      if (Math.hypot(P.x - C.x, P.y - C.y) < 0.5) P = { x: C.x + (C.x > G.SX ? -0.5 : 0.5), y: C.y };
      return P;
    }
    function clipPoly(poly, M, n, keep) {   // Sutherland–Hodgman against the half-plane (q−M)·n ≥ 0 (keep = 1) or ≤ 0 (keep = −1)
      var out = [], side = function (q) { return ((q.x - M.x) * n.x + (q.y - M.y) * n.y) * keep; };
      for (var i = 0; i < poly.length; i++) {
        var a = poly[i], b = poly[(i + 1) % poly.length], sa = side(a), sb = side(b);
        if (sa >= 0) out.push(a);
        if ((sa >= 0) !== (sb >= 0)) { var t = sa / (sa - sb); out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }); }
      }
      return out;
    }
    function drawCurl(P) {
      P = constrain(P); curl.P = P;
      var C = corner(), fwd = C.x > G.SX, x0 = fwd ? G.SX : G.SX - G.PW, rect = [{ x: x0, y: 0 }, { x: x0 + G.PW, y: 0 }, { x: x0 + G.PW, y: G.H }, { x: x0, y: G.H }];
      var M = { x: (C.x + P.x) / 2, y: (C.y + P.y) / 2 }, len = Math.hypot(C.x - P.x, C.y - P.y), n = { x: (C.x - P.x) / len, y: (C.y - P.y) / len };
      var flap = clipPoly(rect, M, n, 1), rest = clipPoly(rect, M, n, -1);
      var front = curl.front, fl = parseFloat(front.el.style.left);
      front.el.style.clipPath = rest.length > 2 ? 'polygon(' + rest.map(function (q) { return (q.x - fl) + 'px ' + q.y + 'px'; }).join(',') + ')' : 'polygon(0 0,0 0,0 0)';
      // the back: page-local (u, v) → book (tx − u, v) → reflected over the fold
      var tx = fwd ? G.SX + G.PW : G.SX, a = 1 - 2 * n.x * n.x, b = -2 * n.x * n.y, d2 = 1 - 2 * n.y * n.y, k = 2 * (M.x * n.x + M.y * n.y);
      var La = -a, Lb = -b, Lc = b, Ld = d2, e = a * tx + k * n.x, f = b * tx + k * n.y;
      VB.el.style.left = '0px'; VB.el.style.transformOrigin = '0 0';
      VB.el.style.transform = 'matrix(' + La + ',' + Lb + ',' + Lc + ',' + Ld + ',' + e + ',' + f + ')';
      VB.el.style.clipPath = flap.length > 2 ? 'polygon(' + flap.map(function (q) { return (tx - q.x) + 'px ' + q.y + 'px'; }).join(',') + ')' : 'polygon(0 0,0 0,0 0)';
      shadeCurl(flap, rest, M, n, len);
    }
    function reflect(q, M, n) { var t = 2 * ((q.x - M.x) * n.x + (q.y - M.y) * n.y); return { x: q.x - t * n.x, y: q.y - t * n.y }; }
    function shadeCurl(flap, rest, M, n, len) {
      var r = dpr(), ox = G.W * 0.6, oy = G.H * 0.3; sx.setTransform(r, 0, 0, r, ox * r, oy * r); sx.clearRect(-ox, -oy, shade.width / r, shade.height / r);
      if (flap.length < 3) return;
      var night = prefs.theme === 'night', fl2 = flap.map(function (q) { return reflect(q, M, n); });
      function path(poly) { sx.beginPath(); poly.forEach(function (q, i) { i ? sx.lineTo(q.x, q.y) : sx.moveTo(q.x, q.y); }); sx.closePath(); }
      var w = Math.min(90, len * 0.6);
      // 1 · the page being uncovered darkens towards the fold
      sx.save(); path(flap); sx.clip();
      var g1 = sx.createLinearGradient(M.x, M.y, M.x + n.x * w, M.y + n.y * w); g1.addColorStop(0, 'rgba(0,0,0,' + (night ? .55 : .32) + ')'); g1.addColorStop(1, 'rgba(0,0,0,0)');
      sx.fillStyle = g1; sx.fillRect(-ox, -oy, shade.width / r, shade.height / r); sx.restore();
      // 2 · the flap's own drop shadow on what lies beside it
      sx.save(); sx.shadowColor = 'rgba(0,0,0,' + (night ? .6 : .38) + ')'; sx.shadowBlur = 26; sx.shadowOffsetX = -n.x * 6; sx.shadowOffsetY = 4;
      path(fl2); sx.fillStyle = '#000'; sx.fill(); sx.restore();
      sx.save(); sx.globalCompositeOperation = 'destination-out'; path(fl2); sx.fill(); sx.restore();
      // 3 · light on the flap: a sheen near the fold, darker at the far edge
      sx.save(); path(fl2); sx.clip(); var w2 = Math.min(len * 0.55, G.PW);
      var g2 = sx.createLinearGradient(M.x, M.y, M.x - n.x * w2, M.y - n.y * w2);
      g2.addColorStop(0, 'rgba(0,0,0,.20)'); g2.addColorStop(0.08, 'rgba(255,255,255,' + (night ? .04 : .22) + ')'); g2.addColorStop(0.35, 'rgba(255,255,255,0)'); g2.addColorStop(1, 'rgba(0,0,0,.14)');
      sx.fillStyle = g2; sx.fillRect(-ox, -oy, shade.width / r, shade.height / r); sx.restore();
      // 4 · the lying part of the page darkens slightly where it bends
      sx.save(); path(rest); sx.clip(); var g3 = sx.createLinearGradient(M.x, M.y, M.x - n.x * 26, M.y - n.y * 26);
      g3.addColorStop(0, 'rgba(0,0,0,.16)'); g3.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = g3; sx.fillRect(-ox, -oy, shade.width / r, shade.height / r); sx.restore();
    }
    function endCurl(done) {
      var c = curl; curl = null;
      [VL, VR, VU, VB].forEach(function (v) { v.el.style.clipPath = ''; v.el.style.transform = ''; v.el.style.zIndex = ''; v.el.style.background = ''; v.el.classList.remove('ghost'); });
      VU.el.style.display = VB.el.style.display = 'none';
      if (VU.side !== 'r') { VU.side = 'r'; sizeView(VU); } if (VB.side !== 'l') { VB.side = 'l'; sizeView(VB); }
      var r = dpr(); sx.setTransform(1, 0, 0, 1, 0, 0); sx.clearRect(0, 0, shade.width, shade.height);
      if (done) spread += c.d;
      render();
    }
    var anim = 0;
    function animateTo(T, ms, then) {
      var P0 = curl.P || corner(), t0 = performance.now(), C = corner(), lift = (curl.cy > G.H / 2 ? -1 : 1) * G.H * 0.18;
      cancelAnimationFrame(anim);
      (function step(now) {
        var t = clamp((now - t0) / ms, 0, 1), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        var x = P0.x + (T.x - P0.x) * e, y = P0.y + (T.y - P0.y) * e + (then === 'done' ? lift * Math.sin(Math.PI * e) * (Math.abs(P0.x - C.x) < 40 ? 1 : 0.4) : 0);
        drawCurl({ x: x, y: y });
        if (t < 1) anim = requestAnimationFrame(step); else endCurl(then === 'done');
      })(t0);
    }
    function turn(d, opts) {
      opts = opts || {};
      if (busyLayout) return;
      if (!canTurn(d)) { nudge(d); return; }
      if (curl) return;
      if (reduce || opts.instant) { spread += d; render(); sound(0.6); return; }
      var cy = opts.cy != null ? opts.cy : G.H - 2;
      if (!beginCurl(d, cy)) return;
      var C = corner(), fwd = C.x > G.SX;
      if (curl.rev) { curl.P = { x: G.SX - G.PW + 1, y: cy }; drawCurl(curl.P); animateTo(C, opts.ms || 620, 'done'); }
      else { curl.P = { x: C.x + (fwd ? -6 : 6), y: C.y - (cy > G.H / 2 ? 6 : -6) }; drawCurl(curl.P); animateTo({ x: fwd ? G.SX - G.PW : G.SX + G.PW, y: cy }, opts.ms || 680, 'done'); }
      sound(1); hideChrome();
    }
    function nudge(d) { book.animate && book.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(' + (-d * 10) + 'px)' }, { transform: 'translateX(0)' }], { duration: 260, easing: 'ease-out' }); toast(d > 0 ? '已经是最后一页' : '已经是第一页'); }
    function jump(s, flash) {
      s = clamp(s, 0, spreads() - 1); if (s === spread) return; var d = s > spread ? 1 : -1;
      if (Math.abs(s - spread) === 1 && !flash) { turn(d); return; }
      spread = s; render(); sound(0.45);
      if (!reduce) book.animate && book.animate([{ opacity: 0.35, transform: 'translateX(' + (d * 14) + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
    }

    /* pointer: drag a page to turn it; a tap on a page edge turns it; a tap in the middle shows or hides the bars */
    var drag = null;
    function local(e) { var r = book.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    root.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.bk-bar,.bk-panel,.bk-pop') || curl || busyLayout || e.button > 0) return;
      var q = local(e), inBook = q.x >= 0 && q.x <= G.W && q.y >= 0 && q.y <= G.H;
      var nearEdge = q.x > G.W - G.PW * 0.28 || (!G.single && q.x < G.PW * 0.28), inText = inBook && !nearEdge && e.pointerType === 'mouse';
      drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), q0: q, inBook: inBook, text: inText, moved: false, d: 0 };
      if (!inText) { try { root.setPointerCapture(e.pointerId); } catch (x) {} }
    });
    root.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) { peel(e); return; }
      if (drag.text) return;   // a mouse inside the text selects it
      var dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (!drag.moved && Math.hypot(dx, dy) > 8) {
        drag.moved = true; var d = G.single ? (dx < 0 ? 1 : -1) : (drag.q0.x > G.SX ? 1 : -1);
        if (G.single && d < 0) { if (!canTurn(-1)) { drag = null; nudge(-1); return; } beginCurl(-1, drag.q0.y > G.H / 2 ? G.H - 2 : 2); }
        else if (!beginCurl(d, drag.q0.y > G.H / 2 ? G.H - 2 : 2)) { drag = null; nudge(d); return; }
        drag.d = d; cancelAnimationFrame(anim); sound(0.35);
      }
      if (drag.moved && curl) {
        var q = local(e), P;
        if (curl.rev) P = { x: G.SX - G.PW + (q.x - drag.q0.x) * 1.0 + 1, y: q.y }; else P = { x: q.x, y: q.y };
        drag.vx = (e.clientX - (drag.lx || e.clientX)); drag.lx = e.clientX; drawCurl(P);
      }
    });
    function up(e) {
      if (!drag || e.pointerId !== drag.id) return; var dd = drag; drag = null;
      if (dd.moved && curl) {
        var C = corner(), fwd = C.x > G.SX, past = curl.rev ? (curl.P.x > G.SX - G.PW * 0.55 || dd.vx > 4) : (fwd ? (curl.P.x < G.SX + G.PW * 0.45 || dd.vx < -4) : (curl.P.x > G.SX - G.PW * 0.45 || dd.vx > 4));
        if (past) { sound(0.8); animateTo(curl.rev ? C : { x: fwd ? G.SX - G.PW : G.SX + G.PW, y: curl.cy }, 380, 'done'); }
        else animateTo(curl.rev ? { x: G.SX - G.PW + 1, y: curl.cy } : C, 300, 'back');
        return;
      }
      if (dd.text) { setTimeout(selectionPop, 0); return; }
      if (dd.moved) return;
      var q = dd.q0, tap = performance.now() - dd.t0 < 400;
      if (!tap) return;
      if (!dd.inBook) { toggleChrome(); return; }
      if (q.x > G.W - G.PW * 0.3) turn(1, { cy: q.y > G.H / 2 ? G.H - 2 : 2 });
      else if (q.x < (G.single ? G.PW * 0.3 : G.PW * 0.3)) turn(-1, { cy: q.y > G.H / 2 ? G.H - 2 : 2 });
      else toggleChrome();
    }
    root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
    /* a mouse near a page corner lifts it a little, to say it can be turned */
    var peelOn = false;
    function peel(e) {
      if (e.pointerType !== 'mouse' || curl && !peelOn || busyLayout || drag) return;
      var q = local(e), nearR = q.x > G.W - 60 && q.x <= G.W + 8 && q.y > G.H - 70 && q.y <= G.H + 8, nearL = !G.single && q.x < 60 && q.x >= -8 && q.y > G.H - 70 && q.y <= G.H + 8;
      if ((nearR && canTurn(1)) || (nearL && canTurn(-1))) {
        if (!curl) { beginCurl(nearR ? 1 : -1, G.H - 2); peelOn = true; }
        if (peelOn) { var C = corner(), k = 0.5; drawCurl({ x: C.x + (q.x - C.x) * k + (C.x > G.SX ? -14 : 14), y: C.y + (q.y - C.y) * k - 12 }); }
      } else if (peelOn && curl) { peelOn = false; animateTo(corner(), 180, 'back'); }
    }
    root.addEventListener('pointerleave', function () { if (peelOn && curl && !drag) { peelOn = false; animateTo(corner(), 180, 'back'); } });
    var origDraw = drawCurl; drawCurl = function (P) { origDraw(P); };
    /* a trackpad: a sideways two-finger swipe turns the page; a pinch (ctrl + wheel) changes the type size */
    var wheelAcc = 0, wheelT = 0;
    root.addEventListener('wheel', function (e) {
      if (e.target.closest('.bk-panel')) return; e.preventDefault();
      if (e.ctrlKey) { wheelAcc += e.deltaY; if (Math.abs(wheelAcc) > 40) { setPref('size', clamp(prefs.size + (wheelAcc < 0 ? 1 : -1), 0, SIZES.length - 1)); wheelAcc = 0; } return; }
      var dv = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY * 0.6;
      if (performance.now() - wheelT < 520) return;
      wheelAcc += dv; if (Math.abs(wheelAcc) > 60) { turn(wheelAcc > 0 ? 1 : -1); wheelAcc = 0; wheelT = performance.now(); }
      clearTimeout(wheel.t); wheel.t = setTimeout(function () { wheelAcc = 0; }, 160);
    }, { passive: false });
    function wheel() {}

    /* ---------------- bars come and go ---------------- */
    var calmT = 0;
    function showChrome() { root.classList.remove('calm'); clearTimeout(calmT); calmT = setTimeout(hideChrome, 3200); }
    function hideChrome() { if (openPanel || pop) return; root.classList.add('calm'); }
    function toggleChrome() { if (root.classList.contains('calm')) showChrome(); else hideChrome(); }
    root.addEventListener('mousemove', function (e) { if (e.clientY < 90 || host.clientHeight - e.clientY < 110) showChrome(); });

    /* ---------------- scrubber ---------------- */
    function tipAt(s) { var pp = pagesOf(s), g = Math.max(0, pp[1] < pages.length ? pp[1] : pp[0]), c = chapters[(pages[g] || [0])[0]]; return '第 ' + (g + 1) + ' 页 · ' + ((c.zh ? c.zh + ' · ' : '') + (c.title || '')).slice(0, 34); }
    range.addEventListener('input', function () { var s = +range.value, r = s / Math.max(1, spreads() - 1); tip.style.display = 'block'; tip.style.left = r * 100 + '%'; tip.textContent = tipAt(s); fill.style.width = knob.style.left = r * 100 + '%'; fill.style.width = r * 100 + '%'; showChrome(); });
    range.addEventListener('change', function () { tip.style.display = 'none'; jump(+range.value, true); });
    range.addEventListener('pointerup', function () { tip.style.display = 'none'; });

    /* ---------------- panels: contents, notes and bookmarks, search, settings ---------------- */
    var openPanel = null, panels = {};
    function mkPanel(id, title, side) {
      var p = el('div', 'bk-panel' + (side ? ' left' : '')), h = el('h3'), x = el('button', '', '✕'); h.textContent = title; h.appendChild(x); x.onclick = function () { panel(null); };
      p.appendChild(h); root.appendChild(p); p.addEventListener('pointerdown', function (e) { e.stopPropagation(); }); panels[id] = p; return p;
    }
    function panel(id) {
      if (openPanel === id) id = null;
      Object.keys(panels).forEach(function (k) { panels[k].classList.toggle('open', k === id); });
      [[bToc, 'toc'], [bNotes, 'notes'], [bFind, 'find'], [bSet, 'set']].forEach(function (q) { q[0].classList.toggle('on', q[1] === id); });
      openPanel = id; if (id) { showChrome(); clearTimeout(calmT); fillPanel(id); } else showChrome();
    }
    var tocP = mkPanel('toc', '目录', true), tocL = el('div', 'bk-list'); tocP.appendChild(tocL);
    var notesP = mkPanel('notes', '书签与笔记'), notesL = el('div', 'bk-list'); notesP.appendChild(notesL);
    var findP = mkPanel('find', '在书里搜索'), findBox = el('div', 'bk-search'), findIn = el('input'), findL = el('div', 'bk-list');
    findIn.placeholder = cjk ? '输入词语' : 'a word or phrase'; findBox.appendChild(findIn); findP.appendChild(findBox); findP.appendChild(findL);
    var setP = mkPanel('set', '阅读设置'), setB = el('div', 'bk-set'); setP.appendChild(setB);
    function fillPanel(id) {
      if (id === 'toc') {
        tocL.innerHTML = ''; var curCh = (pages[Math.max(0, pagesOf(spread)[1])] || pages[0] || [0])[0];
        chapters.forEach(function (c, k) {
          var b = el('button', 'bk-item' + (k === curCh ? ' on' : '')); b.innerHTML = '<span>' + (c.zh ? '<b>' + esc(c.zh) + '</b> · ' : '') + esc((c.title || '开篇').slice(0, 80)) + '</span><em>' + (c.g0 + 1) + '</em>';
          b.onclick = function () { jump(spreadOf(c.g0), true); panel(null); }; tocL.appendChild(b);
        });
        var on = tocL.querySelector('.on'); if (on) on.scrollIntoView({ block: 'center' });
      } else if (id === 'notes') {
        notesL.innerHTML = '';
        if (saved.bm.length) { notesL.appendChild(el('div', 'bk-empty', '书签')); saved.bm.slice().sort(function (a, b) { return a.pi - b.pi; }).forEach(function (m) { var b = el('button', 'bk-item'); b.innerHTML = '<span>🔖 ' + esc(paras[m.pi].t.slice(0, 70)) + '…<small>' + esc(chapters[chOf[m.pi]].zh || chapters[chOf[m.pi]].title || '') + '</small></span><em>' + (pStart[m.pi] + 1) + '</em>'; b.onclick = function () { jump(spreadAt(m.pi, m.off), true); panel(null); }; notesL.appendChild(b); }); }
        if (saved.hl.length) { notesL.appendChild(el('div', 'bk-empty', '高亮与笔记')); saved.hl.slice().sort(function (a, b) { return a.a - b.a || a.s - b.s; }).forEach(function (h) { var b = el('button', 'bk-item'); b.innerHTML = '<i class="bk-sw" style="background:' + HL[h.c] + '"></i><span>' + esc(h.t.slice(0, 120)) + (h.n ? '<small>✎ ' + esc(h.n) + '</small>' : '') + '</span><em>' + (pStart[h.a] + 1) + '</em>'; b.onclick = function () { jump(spreadAt(h.a, h.s), true); panel(null); }; notesL.appendChild(b); }); }
        if (!saved.bm.length && !saved.hl.length) notesL.appendChild(el('div', 'bk-empty', '还没有书签或笔记。点 🔖 收藏这一页；在正文里拖选文字，可以高亮、写笔记、摘录。'));
      } else if (id === 'find') { setTimeout(function () { findIn.focus({ preventScroll: true }); findIn.select(); }, 60); }
      else if (id === 'set') paintSet();
    }
    findIn.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') search(findIn.value); if (e.key === 'Escape') panel(null); });
    function search(qs) {
      qs = (qs || '').trim(); findL.innerHTML = ''; if (!qs) { query = null; paintHL(); return; }
      var lo = qs.toLowerCase(), hits = [];
      for (var i = 0; i < paras.length && hits.length < 400; i++) { var t = paras[i].t.toLowerCase(), k = t.indexOf(lo); while (k >= 0 && hits.length < 400) { hits.push([i, k]); k = t.indexOf(lo, k + lo.length); } }
      query = { q: qs, len: qs.length, hits: hits }; paintHL();
      findL.appendChild(el('div', 'bk-empty', hits.length ? '找到 ' + hits.length + (hits.length >= 400 ? '+' : '') + ' 处' : '没有找到「' + qs + '」'));
      hits.slice(0, 200).forEach(function (h) {
        var t = paras[h[0]].t, s = Math.max(0, h[1] - 46), b = el('button', 'bk-item');
        b.innerHTML = '<span>' + (s ? '…' : '') + esc(t.slice(s, h[1])) + '<mark>' + esc(t.substr(h[1], qs.length)) + '</mark>' + esc(t.slice(h[1] + qs.length, h[1] + qs.length + 70)) + '…<small>' + esc(chapters[chOf[h[0]]].zh || chapters[chOf[h[0]]].title || '') + '</small></span><em>' + (pStart[h[0]] + 1) + '</em>';
        b.onclick = function () { jump(spreadAt(h[0], h[1]), true); }; findL.appendChild(b);
      });
    }
    function seg(label, list, cur, fn) { setB.appendChild(el('label', '', label)); var s = el('div', 'bk-seg'); list.forEach(function (q) { var b = el('button', q[0] === cur ? 'on' : '', q[1]); b.onclick = function () { fn(q[0]); paintSet(); }; s.appendChild(b); }); setB.appendChild(s); }
    function paintSet() {
      setB.innerHTML = '';
      seg('字号', [['-', 'A−'], ['+', 'A＋']].concat([[String(prefs.size), (SIZES[prefs.size]) + ' px']]), '', function (v) { if (v === '-' || v === '+') setPref('size', clamp(prefs.size + (v === '+' ? 1 : -1), 0, SIZES.length - 1)); });
      seg('行距', [[0, '紧凑'], [1, '适中'], [2, '宽松']], prefs.lead, function (v) { setPref('lead', v); });
      seg('字体', [['serif', cjk ? '宋体' : '衬线'], ['sans', cjk ? '黑体' : '无衬线']], prefs.face, function (v) { setPref('face', v); });
      seg('主题', Object.keys(THEMES).map(function (k) { return [k, THEMES[k]]; }), prefs.theme, function (v) { setPref('theme', v); });
      seg('版式', [['auto', '自动'], ['double', '双页'], ['single', '单页']], prefs.layout, function (v) { setPref('layout', v); });
      seg('翻页声', [[true, '开'], [false, '关']], prefs.sound, function (v) { setPref('sound', v); });
      var k = el('div', 'bk-empty'); k.innerHTML = '键盘：← → 或空格翻页 · Home / End 到头尾 · T 目录 · F 搜索 · B 书签 · N 笔记 · R 朗读 · A 设置 · + − 字号<br>触控板：左右轻扫翻页，捏合调字号。拖动页角可以慢慢翻。'; setB.appendChild(k);
    }
    function setPref(k, v) {
      if (prefs[k] === v) return; prefs[k] = v; ls(PREFS, prefs);
      if (k === 'theme') { root.className = root.className.replace(/\b(paper|sepia|green|night)\b/, '').trim() + ' ' + v; return; }
      if (k === 'sound') return;
      var keep = { pi: saved.pi, off: saved.off }; layoutBox(); paginate(function () { spread = spreadAt(keep.pi, keep.off); render(); toast(k === 'size' ? '字号 ' + SIZES[prefs.size] + ' px' : '已重新排版'); });
    }

    /* ---------------- bookmarks ---------------- */
    function isMarked() { var pp = pagesOf(spread); return saved.bm.some(function (m) { var g = pStart[m.pi]; return g === pp[0] || g === pp[1] || (spreadAt(m.pi, m.off) === spread); }); }
    function toggleMark() {
      if (isMarked()) { saved.bm = saved.bm.filter(function (m) { return spreadAt(m.pi, m.off) !== spread; }); toast('书签已移除'); }
      else { saved.bm.push({ pi: saved.pi, off: saved.off, at: Date.now() }); toast('已加书签'); sound(0.3); }
      ls(SAVE, saved); render();
    }

    /* ---------------- selection: highlight, note, excerpt, copy, read aloud ---------------- */
    var pop = null;
    function anchorOf(node, off) { var p = node.nodeType === 3 ? node.parentElement : node; p = p && p.closest('[data-pi]'); if (!p) return null; var pi = +p.getAttribute('data-pi'); if (node.nodeType !== 3) off = off ? (p.textContent || '').length : 0; return { pi: pi, off: off }; }
    function selectionPop() {
      closePop(); var sel = window.getSelection(); if (!sel || sel.isCollapsed || !sel.rangeCount) return;
      var r = sel.getRangeAt(0); if (!book.contains(r.commonAncestorContainer)) return;
      var a = anchorOf(r.startContainer, r.startOffset), b = anchorOf(r.endContainer, r.endOffset); if (!a || !b) return;
      var text = sel.toString().trim(); if (!text) return;
      var rect = r.getBoundingClientRect(), hr = root.getBoundingClientRect();
      pop = el('div', 'bk-pop'); pop.style.left = clamp(rect.left + rect.width / 2 - hr.left, 150, hr.width - 150) + 'px'; pop.style.top = Math.max(70, rect.top - hr.top) + 'px';
      var h = { a: a.pi, s: a.off, b: b.pi, e: b.off, t: text.slice(0, 600) };
      Object.keys(HL).forEach(function (c) { var d = el('button', 'dot'); d.style.background = HL[c]; d.title = '高亮'; d.onclick = function () { addHL(h, c); }; pop.appendChild(d); });
      [['✎ 笔记', function () { noteFor(h); }], ['✂ 摘录', function () { if (opt.note) opt.note('摘录 · ' + (chapters[chOf[h.a]].zh || chapters[chOf[h.a]].title || ''), h.t); toast('已摘录到笔记'); closePop(true); }],
       ['⧉ 复制', function () { try { navigator.clipboard.writeText(h.t); } catch (e) {} toast('已复制'); closePop(true); }], ['🔊', function () { closePop(true); tts.start(h.a, h.s); }]].forEach(function (q) { var bb = el('button', '', q[0]); bb.onclick = q[1]; pop.appendChild(bb); });
      pop.addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); }); root.appendChild(pop); showChrome();
    }
    function closePop(clearSel) { if (pop) { pop.remove(); pop = null; } if (clearSel) { try { window.getSelection().removeAllRanges(); } catch (e) {} } }
    function addHL(h, c) { saved.hl = saved.hl.filter(function (x) { return !(x.a === h.a && x.s === h.s && x.b === h.b && x.e === h.e); }); h.c = c; h.at = Date.now(); saved.hl.push(h); ls(SAVE, saved); closePop(true); paintHL(); toast('已高亮'); sound(0.25); }
    function noteFor(h) {
      if (!pop) return; pop.innerHTML = ''; var ta = el('textarea'); ta.placeholder = '写下你的想法…'; var ok = el('button', '', '保存'); pop.appendChild(ta); pop.appendChild(ok);
      ta.addEventListener('keydown', function (e) { e.stopPropagation(); }); setTimeout(function () { ta.focus({ preventScroll: true }); }, 30);
      ok.onclick = function () { h.n = ta.value.trim(); addHL(h, h.c || 'y'); if (h.n && opt.note) opt.note('笔记 · ' + h.t.slice(0, 30), h.t + '\n\n✎ ' + h.n); };
    }
    document.addEventListener('selectionchange', onSel);
    var selT = 0; function onSel() { clearTimeout(selT); selT = setTimeout(function () { var s = window.getSelection(); if (s && !s.isCollapsed && book.contains(s.anchorNode) && !drag) selectionPop(); }, 380); }

    /* ---------------- read aloud: sentence by sentence, the sentence lit, the page turning on ---------------- */
    var tts = { on: false, pi: 0, i: 0, sents: [],
      start: function (pi, off) {
        if (!window.speechSynthesis) { toast('这个浏览器不能朗读'); return; }
        tts.stop(true); tts.on = true; bRead.classList.add('on'); bRead.innerHTML = '⏸ <span>停止</span>';
        tts.pi = pi != null ? pi : saved.pi; var at = off != null ? off : saved.off; tts.load(); tts.i = 0;
        while (tts.i < tts.sents.length - 1 && tts.sents[tts.i][1] < at) tts.i++;
        tts.say();
      },
      load: function () { var t = paras[tts.pi].t, re = cjk ? /[^。！？；]+[。！？；]?/g : /[^.!?;]+[.!?;]+["”’)]?\s*|[^.!?;]+$/g, m; tts.sents = []; while ((m = re.exec(t))) if (m[0].trim()) tts.sents.push([m.index, m.index + m[0].length]); if (!tts.sents.length) tts.sents.push([0, t.length]); },
      say: function () {
        if (!tts.on) return;
        if (tts.i >= tts.sents.length) { do { tts.pi++; } while (tts.pi < paras.length && paras[tts.pi].h); if (tts.pi >= paras.length) { tts.stop(); return; } tts.load(); tts.i = 0; }
        var s = tts.sents[tts.i], txt = paras[tts.pi].t.slice(s[0], s[1]);
        ttsSpan = [tts.pi, s[0], s[1]];
        var want = spreadAt(tts.pi, s[0]); if (want !== spread && !curl) { if (want === spread + 1) turn(1); else jump(want, true); }
        paintHL();
        var u = new SpeechSynthesisUtterance(txt); u.lang = cjk ? 'zh-CN' : 'en-US'; u.rate = cjk ? 1 : 0.96;
        var vs = speechSynthesis.getVoices().filter(function (v) { return v.lang && v.lang.indexOf(cjk ? 'zh' : 'en') === 0; }); if (vs.length) u.voice = vs.filter(function (v) { return /enhanced|premium|natural/i.test(v.name); })[0] || vs[0];
        u.onend = function () { if (!tts.on) return; tts.i++; tts.say(); }; u.onerror = function () { if (tts.on) { tts.i++; setTimeout(tts.say, 60); } };
        speechSynthesis.speak(u);
      },
      stop: function (quiet) { tts.on = false; ttsSpan = null; try { speechSynthesis.cancel(); } catch (e) {} bRead.classList.remove('on'); bRead.innerHTML = '🔊 <span>朗读</span>'; if (!quiet) paintHL(); }
    };

    /* ---------------- sound: a soft paper turn, made here ---------------- */
    function mkSound() {
      var ac = null, buf = null;
      return function (k) {
        if (!prefs.sound || reduce) return;
        try {
          if (!ac) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC(); var n = ac.sampleRate * 0.5; buf = ac.createBuffer(1, n, ac.sampleRate); var d = buf.getChannelData(0), last = 0; for (var i = 0; i < n; i++) { last = last * 0.82 + (Math.random() * 2 - 1) * 0.18; d[i] = last; } }
          if (ac.state === 'suspended') ac.resume();
          var src = ac.createBufferSource(), bp = ac.createBiquadFilter(), hp = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
          src.buffer = buf; bp.type = 'bandpass'; bp.frequency.setValueAtTime(900, t); bp.frequency.exponentialRampToValueAtTime(3200, t + 0.32); bp.Q.value = 0.8; hp.type = 'highpass'; hp.frequency.value = 380;
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16 * k, t + 0.05); g.gain.exponentialRampToValueAtTime(0.05 * k, t + 0.22); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
          src.connect(bp); bp.connect(hp); hp.connect(g); g.connect(ac.destination); src.start(t); src.stop(t + 0.45);
        } catch (e) {}
      };
    }

    /* ---------------- keys ---------------- */
    function key(e) {
      if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
      var k = e.key;
      if (k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && !e.shiftKey)) { e.preventDefault(); turn(1); }
      else if (k === 'ArrowLeft' || k === 'PageUp' || (k === ' ' && e.shiftKey)) { e.preventDefault(); turn(-1); }
      else if (k === 'Home') { e.preventDefault(); jump(0, true); } else if (k === 'End') { e.preventDefault(); jump(spreads() - 1, true); }
      else if (k === 't' || k === 'T') panel('toc'); else if (k === 'f' || k === 'F' || ((e.metaKey || e.ctrlKey) && k === 'f')) { e.preventDefault(); panel('find'); }
      else if (k === 'b' || k === 'B') toggleMark(); else if (k === 'n' || k === 'N') panel('notes'); else if (k === 'a' || k === 'A') panel('set');
      else if (k === 'r' || k === 'R') { tts.on ? tts.stop() : tts.start(); }
      else if (k === '+' || k === '=') setPref('size', clamp(prefs.size + 1, 0, SIZES.length - 1)); else if (k === '-' || k === '_') setPref('size', clamp(prefs.size - 1, 0, SIZES.length - 1));
      else return;
      showChrome();
    }
    function escKey() { if (pop) { closePop(true); return true; } if (openPanel) { panel(null); return true; } if (tts.on) { tts.stop(); return true; } return false; }

    /* ---------------- start, resize, leave ---------------- */
    var rsT = 0, lastW = 0, lastH = 0;
    function onResize() { clearTimeout(rsT); rsT = setTimeout(function () { if (host.clientWidth === lastW && host.clientHeight === lastH) return; lastW = host.clientWidth; lastH = host.clientHeight; var keep = { pi: saved.pi, off: saved.off }; layoutBox(); paginate(function () { spread = spreadAt(keep.pi, keep.off); render(); }); }, 180); }
    window.addEventListener('resize', onResize);
    lastW = host.clientWidth; lastH = host.clientHeight;
    layoutBox();
    var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fontsReady.then(function () { paginate(function () { spread = spreadAt(saved.pi, saved.off); render(); showChrome(); }); });
    function destroy() {
      tts.stop(true); cancelAnimationFrame(anim); window.removeEventListener('resize', onResize); document.removeEventListener('selectionchange', onSel);
      if (HAS_HL) ['bk-y', 'bk-g', 'bk-b', 'bk-p', 'bk-q', 'bk-tts'].forEach(function (k) { CSS.highlights.delete(k); });
      root.remove();
    }
    return { key: key, esc: escKey, destroy: destroy, turn: function (d) { turn(d); }, jump: jump,
      state: function () { return { spread: spread, spreads: spreads(), pages: pages.length, single: G.single, curl: !!curl, pi: saved.pi, size: prefs.size, theme: prefs.theme, hl: saved.hl.length, bm: saved.bm.length }; },
      _curl: function (P) { if (!curl) beginCurl(1, G.H - 2); drawCurl(P); }, _endCurl: function (done) { if (curl) endCurl(done); } };
  }
  window.PIBook = { open: open };
})();
