/* Minest interface language — one setting for every page: Follow system (default) · 中文 · English.
   window.MinestLang: pref() 'system'|'zh'|'en' · lang() 'zh'|'en' · set(v) · on(fn) · t(zh, en) · picker(host).
   The setting is kept in localStorage 'minest.lang', so every Minest page and module of the same site follows it,
   frames included; on iOS the app passes the system languages in as window.__minestSystemLangs.

   The interface itself is shown in the chosen language by a display layer over the pages' own UI (the code underneath
   is untouched; some strings are also keys). It grew out of My World in English (tools/world-en):
   - a text or a hint (title, aria-label, placeholder) is replaced only when it is known interface wording, as a whole
     or through a pattern with {n} (a number) or {x} (any text, e.g. a board name, which is kept as written);
   - inside My World and its worlds, wording is also put together from known pieces, but only when ALL of the text is
     known wording — anything else (your own card titles, notes, board names) is left exactly as written;
   - what you type (inputs, text areas, editable text), board / list / card titles and anything marked .mn-i18n-keep
     is never touched, and nor is wording that the pages' own code looks for (see PROTECT, made by patch_i18n.py).
   Switching language puts the original wording back and shows it again in the other language, with no reload.
   MinestLang.missing() lists interface text on screen that is not translated yet. */
(function () {
  if (window.MinestLang) return;
  var KEY = 'minest.lang';
  // a module page opened on its own loads this as /minest-lang.js; data-mn-wide marks a My World world page
  var ME = document.currentScript, WHOLE = !!(ME && ME.hasAttribute && ME.hasAttribute('data-mn-wide'));
  var UI = __UI__;              // [[zh, en]] interface wording in both languages, or [original, zh, en] for mixed labels
  var MW = __MW__;              // { zh: en } My World pieces (composed inside My World only)
  var PROTECT = __PROTECT__;    // wording the pages' code finds elements by: never replaced
  var PROTECT_RE = __PROTECT_RE__;
  var KEEP = /^(Minest|AI|3D|2D|AR|VR|iOS|iPhone|iPad|Mac|macOS|Apple|Watch|CarPlay|Google|Gemini|OpenAI|GPT|Firebase|Trello|JSON|CSV|PDF|URL|ID|PIN|QR|GLB|USDZ|OK|Wi|Fi|Wikipedia|Pollinations|Minecraft|Sketchfab|Kenney|Poly|Pizza|Haven|CC0|YouTube|Vimeo|EC|STR|Octo|Hermes|Mochi|Kanban|Emoji|LED|UI|FPS|HD|GB|MB|KB|km|cm|mm|kg|px|ms|s|x|vs)$/;
  var CJK = /[㐀-鿿]/, LAT = /[A-Za-z]/;

  // ------------------------------------------------------------------ the setting
  // the storage methods as they are now: some module pages later re-key every 'minest.*' item to keep their own copy,
  // and the language is the one setting that must stay shared
  var SP = typeof Storage !== 'undefined' && Storage.prototype, SG = SP && SP.getItem, SS = SP && SP.setItem, SR = SP && SP.removeItem;
  function ls(f, a, b) { var o = localStorage; return f ? f.call(o, a, b) : (b === undefined ? o.getItem(a) : o.setItem(a, b)); }
  function store(v) { try { if (v == null) { if (SR) SR.call(localStorage, KEY); else localStorage.removeItem(KEY); } else ls(SS, KEY, v); } catch (e) {} }
  function pref() { var v = null; try { v = ls(SG, KEY); } catch (e) {} return v === 'zh' || v === 'en' ? v : 'system'; }
  function sys() {
    var l = [].concat(window.__minestSystemLangs || [], (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || '']));
    for (var i = 0; i < l.length; i++) { var s = String(l[i] || '').toLowerCase(); if (/^zh/.test(s)) return 'zh'; if (/^en/.test(s)) return 'en'; }
    return 'en';
  }
  function lang() { var p = pref(); return p === 'system' ? sys() : p; }
  var subs = [], cur = null;
  function on(fn) { if (typeof fn === 'function') subs.push(fn); return function () { subs = subs.filter(function (f) { return f !== fn; }); }; }
  function changed() {
    var l = lang(); if (l === cur) { paintPickers(); return; }
    cur = l; try { document.documentElement.lang = l === 'zh' ? 'zh-CN' : 'en'; } catch (e) {}
    retranslate(); paintPickers();
    subs.forEach(function (f) { try { f(l); } catch (e) {} });
    try { window.dispatchEvent(new CustomEvent('minest:lang', { detail: { lang: l, pref: pref() } })); } catch (e) {}
    // frames that run their own copy are told too (same-origin ones also see the storage event)
    try { [].forEach.call(document.querySelectorAll('iframe'), function (f) { try { var w = f.contentWindow; if (w && w.MinestLang && w.MinestLang !== api) w.MinestLang.refresh(); } catch (e) {} }); } catch (e) {}
  }
  function set(v) { store(v === 'zh' || v === 'en' ? v : null); changed(); }
  window.addEventListener('storage', function (e) { if (!e || e.key === KEY || e.key === null) changed(); });
  window.addEventListener('languagechange', function () { if (pref() === 'system') changed(); });

  // ------------------------------------------------------------------ dictionaries
  var toEN = Object.create(null), toZH = Object.create(null), tplEN = [], tplZH = [], toENci = Object.create(null), toZHci = Object.create(null);
  // {n} {n2} {n3} a number · {x} {x2} {x3} any text (translated too when it is known wording, else kept as written)
  var PH = /\{([nx][23]?)\}/;
  function tplOf(src, dst) {
    var names = [], re = '^' + src.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\{([nx][23]?)\\\}/g, function (m, k) { names.push(k); return k.charAt(0) === 'n' ? '([0-9][0-9,.:/%]*)' : '(.+?)'; }) + '$';
    return { re: new RegExp(re, 'i'), dst: dst, names: names };
  }
  function add(src, zh, en) {
    if (!src) return;
    var tpl = PH.test(src);
    if (en != null && en !== src) { if (tpl) tplEN.push(tplOf(src, en)); else { toEN[src] = en; toENci[src.toLowerCase()] = en; } }
    if (zh != null && zh !== src) { if (tpl) tplZH.push(tplOf(src, zh)); else { toZH[src] = zh; toZHci[src.toLowerCase()] = zh; } }
  }
  UI.forEach(function (r) {
    if (r.length === 3) return add(r[0], r[1], r[2]);
    add(r[0], null, r[1]);   // 中文 → English
    add(r[1], r[0], null);   // English → 中文
  });
  function bySpec(a, b) { return b.re.source.length - a.re.source.length; }
  tplEN.sort(bySpec); tplZH.sort(bySpec);
  var protect = Object.create(null); PROTECT.forEach(function (s) { protect[s] = 1; });
  var protectRe = PROTECT_RE.map(function (p) { try { return new RegExp(p[0], p[1]); } catch (e) { return null; } }).filter(Boolean);
  function isProtected(s) { if (protect[s]) return true; for (var i = 0; i < protectRe.length; i++) if (protectRe[i].test(s)) return true; return false; }

  // My World pieces: 中文 → English (all of it from tools/world-en) and English → 中文 (the same table read back)
  var mwKeys = Object.keys(MW).filter(function (k) { return CJK.test(k); }).sort(function (a, b) { return b.length - a.length; });
  var MW_RE = mwKeys.length ? new RegExp(mwKeys.map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|'), 'g') : null;
  var MWZH = Object.create(null);
  Object.keys(MW).forEach(function (k) { var v = MW[k]; if (v && LAT.test(v) && CJK.test(k) && !MWZH[v]) MWZH[v] = k; });
  Object.keys(toZH).forEach(function (k) { if (!MWZH[k]) MWZH[k] = toZH[k]; });
  // only wording of two words or more is used as a piece, so your own English (a world called "Spring Garden") is kept
  var zhKeys = Object.keys(MWZH).filter(function (k) { return /[A-Za-z]{2}/.test(k) && /\s/.test(k.trim()); }).sort(function (a, b) { return b.length - a.length; });
  var ZH_RE = zhKeys.length ? new RegExp('(^|[^A-Za-z])(' + zhKeys.map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')(?![A-Za-z])', 'g') : null;

  // ------------------------------------------------------------------ translating one text
  var missing = new Set();
  function exact(s, l) {
    var m = l === 'en' ? toEN : toZH, r = m[s];
    if (r != null) return r;
    if (!/[a-z]/.test(s) || !/[A-Z]/.test(s)) { r = (l === 'en' ? toENci : toZHci)[s.toLowerCase()]; if (r != null) return s === s.toUpperCase() && l === 'en' ? r.toUpperCase() : r; }
    var T = l === 'en' ? tplEN : tplZH;
    for (var i = 0; i < T.length; i++) {
      var mt = T[i].re.exec(s); if (!mt) continue;
      var got = {}; T[i].names.forEach(function (nm, j) { got[nm] = mt[j + 1]; });
      return T[i].dst.replace(/\{([nx][23]?)\}/g, function (m, nm) { var v = got[nm]; if (v == null) return m; var t = nm.charAt(0) === 'x' ? exact(v, l) : null; return t != null ? t : v; });
    }
    return null;
  }
  function compose(s, l) {   // My World only: put the text together from known pieces, or leave it
    if (l === 'en') {
      if (!MW_RE) return null;
      var out = s.replace(MW_RE, function (m, off, all) {
        var en = toEN[m] != null ? toEN[m] : MW[m], prev = all.charAt(off - 1), next = all.charAt(off + m.length);
        if (en && /[0-9A-Za-z)\]]/.test(prev) && /^[A-Za-z0-9(]/.test(en)) en = ' ' + en;   // "共3个" → "3 rooms", not "3rooms"
        if (en && /[0-9A-Za-z(]/.test(next) && /[A-Za-z0-9)]$/.test(en)) en = en + ' ';
        return en;
      });
      return CJK.test(out) ? null : out.replace(/ {2,}/g, ' ');
    }
    if (!ZH_RE) return null;
    var o = s.replace(ZH_RE, function (m, pre, w) { return pre + MWZH[w]; });
    var left = o.match(/[A-Za-z][A-Za-z'’]*/g) || [];
    for (var i = 0; i < left.length; i++) if (!KEEP.test(left[i])) return null;
    return o.replace(/([㐀-鿿])\s+(?=[㐀-鿿])/g, '$1');
  }
  function tr(s, l, wide, force) {
    if (!s) return null;
    if (l === 'en' ? !CJK.test(s) : !LAT.test(s)) return null;
    var a = s.match(/^\s*/)[0], z = s.match(/\s*$/)[0], core = s.slice(a.length, s.length - z.length);
    if (!core || (!force && isProtected(core))) return null;
    var r = exact(core, l);
    if (r == null && wide) r = compose(core, l);
    if (r == null) { if (missing.size < 3000 && (l === 'en' ? CJK : /[A-Za-z]{2}/).test(core)) missing.add(core.slice(0, 160)); return null; }
    return r === core ? null : a + r + z;
  }

  // ------------------------------------------------------------------ the page
  var WIDE = 'aside.wf, #vx62, .mn-dsp, .uv, #oia-root, .mn-walk, .mn-mtw, .mn-mtw-chip, .mn-nsp, .mn-bv, .mn-pv, .mn-world-3d-overlay, .wf-venice, .world-picker, .mn-blank-setup, .mn-nw-page';
  var KEEP_SEL = 'input, textarea, [contenteditable=""], [contenteditable="true"], .mn-i18n-keep, [translate="no"], [data-mn-lang-picker]';
  var USER = '.kanban-card h3, .kanban-card h4, .liquid-glass-card h3, .liquid-glass-card h4, .card-content-flow, .board-switcher span, .kanban-column-wrapper h2, .kanban-column-wrapper h3, .mn-tocol h2, .mn-tocol h3, [data-mn-user]';
  var ATTRS = ['title', 'aria-label', 'placeholder'];
  var texts = new WeakMap(), attrs = new WeakMap(), wholeDoc = new WeakSet();
  function closest(el, sel) { try { return el.closest(sel); } catch (e) { return null; } }
  function wideOf(el, doc) { return wholeDoc.has(doc) || !!closest(el, WIDE); }
  function doText(n) {
    var p = n.parentElement; if (!p || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|CODE)$/.test(p.tagName)) return;
    var rec = texts.get(n), v = n.nodeValue;
    if (rec && v === rec.t) { if (rec.l === cur) return; v = rec.o; }   // ours: start again from the original
    else if (!rec && !(cur === 'en' ? CJK : LAT).test(v) && !p.hasAttribute('data-mn-tr')) return;   // nothing to show differently
    if (closest(p, KEEP_SEL) || closest(p, USER) || (cur === 'en' && closest(p, '.mn-en-keep'))) { if (rec && n.nodeValue === rec.t) n.nodeValue = rec.o; texts.delete(n); if (p.hasAttribute('data-mn-tr')) unpaint(p); return; }
    if (paintOver(p, n, v)) return;
    var t = tr(v, cur, wideOf(p, n.ownerDocument));
    if (t == null) { if (n.nodeValue !== v) n.nodeValue = v; texts.delete(n); return; }
    texts.set(n, { o: v, t: t, l: cur }); if (n.nodeValue !== t) n.nodeValue = t;
  }
  // wording the pages' code looks for stays in the DOM as it is; when it is all its element holds, the element shows
  // the other language over it (CSS), so the code still finds it
  function paintOver(p, n, v) {
    var core = v.trim(); if (!core || !isProtected(core)) { if (p.hasAttribute('data-mn-tr')) unpaint(p); return false; }
    var t = p.childNodes.length === 1 ? tr(v, cur, wideOf(p, n.ownerDocument), true) : null;
    if (t == null) { if (p.hasAttribute('data-mn-tr')) unpaint(p); return true; }
    if (p.getAttribute('data-mn-tr') !== t.trim()) {
      if (!p.hasAttribute('data-mn-tr')) { try { p.style.setProperty('--mn-tr-fs', getComputedStyle(p).fontSize); } catch (e) {} }
      p.setAttribute('data-mn-tr', t.trim());
      hideInline(p);
      try { styleMo.observe(p, { attributes: true, attributeFilter: ['style'] }); } catch (e) {}
    }
    return true;
  }
  // the original is hidden with an inline font-size (a page rule with !important and more specific selectors, or a
  // module restyling its labels inline, would otherwise show it beside the translation); put back when unpainted
  var inl = new WeakMap();
  function hideInline(p) {
    try {
      if (!p.hasAttribute('data-mn-tr') || (p.style.getPropertyValue('font-size') === '0px' && p.style.getPropertyPriority('font-size') === 'important')) return;
      inl.set(p, [p.style.getPropertyValue('font-size'), p.style.getPropertyPriority('font-size')]);
      p.style.setProperty('font-size', '0px', 'important');
    } catch (e) {}
  }
  var styleMo = new MutationObserver(function (list) { for (var i = 0; i < list.length; i++) hideInline(list[i].target); });
  function unpaint(p) {
    p.removeAttribute('data-mn-tr');
    try {
      p.style.removeProperty('--mn-tr-fs');
      if (inl.has(p)) { var o = inl.get(p); inl.delete(p); if (o[0]) p.style.setProperty('font-size', o[0], o[1]); else p.style.removeProperty('font-size'); }
    } catch (e) {}
  }
  function doAttrs(el) {
    if (!el.getAttribute) return;
    var has = false; for (var i = 0; i < ATTRS.length; i++) if (el.hasAttribute(ATTRS[i])) { has = true; break; }
    if (!has || closest(el, '.mn-i18n-keep, [translate="no"], [data-mn-lang-picker]')) return;
    var m = attrs.get(el) || {}, wide = null;
    ATTRS.forEach(function (a) {
      var v = el.getAttribute(a); if (v == null) return;
      var rec = m[a];
      if (rec && v === rec.t) { if (rec.l === cur) return; v = rec.o; }
      if (wide === null) wide = wideOf(el, el.ownerDocument);
      var t = tr(v, cur, wide);
      if (t == null) { if (el.getAttribute(a) !== v) el.setAttribute(a, v); delete m[a]; return; }
      m[a] = { o: v, t: t, l: cur }; if (el.getAttribute(a) !== t) el.setAttribute(a, t);
    });
    attrs.set(el, m);
  }
  function walk(root) {
    if (!root || cur === null) return;
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    var doc = root.ownerDocument || root;
    if (root.nodeType === 1) { doAttrs(root); if (root.tagName === 'IFRAME') hookFrame(root); }
    var w = doc.createTreeWalker(root, 5, null), n;   // elements + text
    while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else { doAttrs(n); if (n.tagName === 'IFRAME') hookFrame(n); } }
  }
  function onMut(list) {
    var seen = new Set();
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (r.type === 'childList') { for (var j = 0; j < r.addedNodes.length; j++) { var a = r.addedNodes[j]; if (!seen.has(a)) { seen.add(a); walk(a); pickersIn(a); } } }
      else if (r.type === 'characterData') { if (!seen.has(r.target)) { seen.add(r.target); doText(r.target); } }
      else if (r.type === 'attributes') doAttrs(r.target);
    }
  }
  var OBS = { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS };
  var docs = [];   // [document, observer] pairs this copy keeps translated
  function watch(doc) {
    if (!doc || !doc.body || docs.some(function (d) { return d[0] === doc; })) return;
    var mo = new MutationObserver(onMut); mo.observe(doc.body, OBS); docs.push([doc, mo]); css(doc);
    walk(doc.body); title(doc);
  }
  var titles = new WeakMap();
  function title(doc) {
    try {
      var rec = titles.get(doc), v = doc.title; if (!v) return;
      if (rec && v === rec.t) v = rec.o;
      var t = tr(v, cur, false);
      if (t == null) { if (rec && doc.title === rec.t) doc.title = rec.o; titles.delete(doc); return; }
      titles.set(doc, { o: v, t: t }); doc.title = t;
    } catch (e) {}
  }
  function retranslate() {
    docs = docs.filter(function (d) { try { return d[0].defaultView && d[0].body; } catch (e) { return false; } });
    docs.forEach(function (d) { walk(d[0].body); title(d[0]); });
  }
  // same-origin frames (the standalone 3D worlds and module pages opened inside Minest): the frame is all interface,
  // unless it is a Minest page with its own copy of this layer, which keeps itself in step through the setting
  var frames = new WeakSet();
  function hookFrame(fr) {
    if (frames.has(fr)) return; frames.add(fr);
    var go = function () {
      var w, d; try { w = fr.contentWindow; d = fr.contentDocument; } catch (e) { return; }
      if (!w || !d || d.readyState === 'loading' || !d.body) return;
      try { if (w.MinestLang && w.MinestLang !== api) return; } catch (e) { return; }
      if (closest(fr, WIDE)) wholeDoc.add(d);
      watch(d);
    };
    fr.addEventListener('load', go); go();
  }

  // ------------------------------------------------------------------ the picker (Settings, My World settings, …)
  var CHOICES = [['system', '跟随系统', 'System'], ['zh', '中文', '中文'], ['en', 'English', 'English']];
  function t2(zh, en) { return (cur || lang()) === 'zh' ? zh : en; }
  function pickerHTML(kind) {
    var p = pref(), now = lang();
    return '<div class="mn-lang-pick" data-kind="' + (kind || '') + '"><div class="mn-lang-txt"><b>' + t2('语言', 'Language') + '</b><small>' +
      (p === 'system' ? t2('跟随系统：现在是', 'Follows your system: now ') + (now === 'zh' ? '中文' : 'English') + t2('。', '.') + ' ' : '') +
      t2('所有页面和模块都用这一个设置。', 'One setting for every page and module.') + '</small></div><div class="mn-lang-seg" role="radiogroup" aria-label="' + t2('界面语言', 'Interface language') + '">' +
      CHOICES.map(function (c) { var on = c[0] === p; return '<button type="button" role="radio" aria-checked="' + on + '" data-mn-lang="' + c[0] + '"' + (on ? ' class="on"' : '') + '>' + (c[0] === 'system' ? t2(c[1], c[2]) : c[1]) + '</button>'; }).join('') +
      '</div></div>';
  }
  function paintPicker(host) { var k = host.getAttribute('data-mn-lang-picker') || ''; host.innerHTML = pickerHTML(k); host.setAttribute('translate', 'no'); }
  // pickers added later (a settings page opening) paint themselves
  function pickersIn(a) {
    if (a.nodeType !== 1) return;
    if (a.hasAttribute('data-mn-lang-picker') && !a.firstChild) paintPicker(a);
    if (a.firstElementChild) [].forEach.call(a.querySelectorAll('[data-mn-lang-picker]:empty'), paintPicker);
  }
  function paintPickers() { try { [].forEach.call(document.querySelectorAll('[data-mn-lang-picker]'), paintPicker); } catch (e) {} }
  function picker(host, kind) {   // mount into an element, or return a new one
    var el = host || document.createElement('div');
    el.setAttribute('data-mn-lang-picker', kind || el.getAttribute('data-mn-lang-picker') || 'page'); paintPicker(el); return el;
  }
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-mn-lang]'); if (!b || !b.closest('[data-mn-lang-picker]')) return;
    e.preventDefault(); e.stopPropagation(); set(b.getAttribute('data-mn-lang'));
  }, true);
  var CSS = '.mn-lang-pick{display:flex;flex-direction:column;gap:10px;font:inherit;color:inherit;text-align:left}' +
    '.mn-lang-txt b{display:block;font-size:14px;font-weight:650;letter-spacing:0}.mn-lang-txt small{display:block;margin-top:2px;font-size:11.5px;opacity:.62;line-height:1.35}' +
    '.mn-lang-seg{display:grid;grid-template-columns:repeat(3,1fr);gap:3px;padding:3px;border-radius:12px;background:rgba(127,127,127,.16)}' +
    '.mn-lang-seg button{min-height:34px;padding:6px 8px;border:0;border-radius:9px;background:transparent;color:inherit;font:inherit;font-size:13px;font-weight:600;cursor:pointer;opacity:.72;-webkit-tap-highlight-color:transparent}' +
    '.mn-lang-seg button.on{opacity:1;background:rgba(255,255,255,.92);color:#111;box-shadow:0 1px 3px rgba(0,0,0,.18)}' +
    '.mn-lang-seg button:focus-visible{outline:2px solid #34c759;outline-offset:1px}' +
    '[data-mn-tr]{font-size:0!important}[data-mn-tr]::before{content:attr(data-mn-tr);font-size:var(--mn-tr-fs,14px)}' +
    /* pages that print a name twice, once in each language (card styles, presentations, holo lab modes): show it once, in the chosen language */
    '#cs-info>i,#v2-back .v2-b-en,.d2-card>small,.d2-what small,#d2-curtain small,#modes>button>small{display:none!important}';

  function css(doc) { if (doc.getElementById('mn-lang-css')) return; var s = doc.createElement('style'); s.id = 'mn-lang-css'; s.textContent = CSS; (doc.head || doc.documentElement).appendChild(s); }
  function start() {
    css(document); cur = lang();
    try { document.documentElement.lang = cur === 'zh' ? 'zh-CN' : 'en'; } catch (e) {}
    if (WHOLE) wholeDoc.add(document);
    watch(document);
    paintPickers();
  }
  var api = window.MinestLang = {
    pref: pref, lang: lang, set: set, on: on, refresh: changed, picker: picker,
    t: function (zh, en) { return lang() === 'zh' ? zh : en; },
    tr: function (s, l) { return tr(s, l || lang(), true); },
    missing: function () { return Array.from(missing); }, clearMissing: function () { missing.clear(); },
    size: UI.length, version: '1.0'
  };
  window.MinestWorldEN = { tr: function (s) { return tr(s, 'en', true); }, missing: api.missing, size: mwKeys.length, version: '2.0' };   // the old name, for anything that still asks
  cur = lang(); try { document.documentElement.lang = cur === 'zh' ? 'zh-CN' : 'en'; } catch (e) {}
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
