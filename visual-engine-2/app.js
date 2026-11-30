/* Minest Universal Display System V2 — the studio: the pipeline on the left, the hall in the middle, hierarchy and
   properties on the right. One config (engine/space.js) is the whole arrangement; every change makes a new one,
   so undo and redo are just the configs before and after.
   Kept on the device (minest.visualEngine.v2): the config, your templates, and a list you imported.
   Inside a host (bridge/embed.js) the list is the host's: from the 3D studio (display-v2) also its scene, and
   "用到 3D 工作台" hands the arrangement back; nothing but your templates is kept on the device then. */
window.MinestVisualEngineEmbed.connect('ve2', function (host) {
  'use strict';
  var VE = window.MinestVisualEngine, DS = window.MinestDisplaySystem, BR = window.MinestVisualEngineBridge, WORDS = window.MinestVisualEngineWords, KEY = 'minest.visualEngine.v2';
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function btn(txt, fn, cls) { var b = el('button', cls || '', txt); b.type = 'button'; b.onclick = fn; return b; }

  if (window.MinestCardStyles) VE.addLibraryMaterials(window.MinestCardStyles.styles);

  var sample = { name: WORDS.name, items: VE.normalize(WORDS.items).items, sample: true };
  var content = sample, cfg = null, sel = null, saved = [], undo = [], redo = [], res = null;
  var studio = host && host.kind === 'studio' ? host : null, hosted = !!host, scene = studio ? studio.scene : null;
  function hostContent() { return studio ? { name: scene.name, items: scene.items, sample: false } : { name: 'Minest 的看板', items: host.items, sample: false }; }
  try {
    var st = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (st) {
      if (Array.isArray(st.templates)) saved = st.templates.filter(function (t) { return t && typeof t.name === 'string'; });
      if (!hosted && st.content && Array.isArray(st.content.items)) { var n = VE.normalize(st.content.items); if (n.items.length) content = { name: String(st.content.name || '导入的内容'), items: n.items, sample: false }; }
      if (!hosted && st.config) cfg = DS.normalizeConfig(st.config, content.items).config;
    }
  } catch (e) {}
  if (hosted) { content = hostContent(); if (studio) { cfg = DS.normalizeConfig(scene.config, content.items).config; cfg.space.zoom = .75; document.body.classList.add('ud-hosted'); } }
  if (!cfg) { cfg = DS.autoArrange(content.items, DS.templates[0]); cfg.space.zoom = .75; }

  function persist() {
    if (hosted) {   /* the list and its arrangement are the host's; only your templates are yours to keep */
      try { var old = JSON.parse(localStorage.getItem(KEY) || 'null') || {}; old.templates = saved; localStorage.setItem(KEY, JSON.stringify(old)); } catch (e) {}
      return;
    }
    try { localStorage.setItem(KEY, JSON.stringify({ config: cfg, templates: saved, content: content.sample ? null : { name: content.name, items: content.items } })); }
    catch (e) { note('这台设备存不下了：这次的改动只在本页有效。'); }
  }
  var noteTimer = 0;
  function note(t) { $('ud-note').textContent = t || ''; clearTimeout(noteTimer); if (t) noteTimer = setTimeout(function () { $('ud-note').textContent = ''; }, 6000); }

  var hall = DS.mountHall($('ud-host'), {
    onSelect: function (s) { select(s); },
    onMoveItem: function (id, displayId, index) {
      var r = DS.moveItem(cfg, id, displayId, index);
      if (r.error) note(r.error === 'full' ? '这个装置已经放满了。' : '没有移动。'); else set(r.config);
    },
    onMoveDisplay: function (id, x, y) { edit(function (c) { var d = DS.find(c.displays, id); d.x = x; d.y = y; }); }
  });

  /* ---- one way in for every change ---- */
  function valid(s) { return !s ? null : s.kind === 'item' ? (DS.where(cfg, s.id) ? s : null) : DS.find(cfg.displays, s.id) ? s : null; }
  function draw(enter) { sel = valid(sel); res = hall.render(content.items, cfg, sel, enter); paint(); }
  function set(next, o) {
    o = o || {};
    if (o.history !== false) { undo.push(JSON.stringify(cfg)); if (undo.length > 100) undo.shift(); redo = []; }
    cfg = DS.normalizeConfig(next, content.items).config;
    draw(o.enter); persist();
  }
  /* the list laid out afresh from a template; the zoom stays, and so do the Items' own looks when asked */
  function arrange(tpl, keepLooks) { var c = DS.autoArrange(content.items, tpl); c.space.zoom = cfg.space.zoom; if (keepLooks) c.looks = clone(cfg.looks); return c; }
  function edit(fn, o) { var c = clone(cfg); fn(c); set(c, o); }
  function step(from, to, word) {
    if (!from.length) return;
    to.push(JSON.stringify(cfg)); cfg = DS.normalizeConfig(JSON.parse(from.pop()), content.items).config;
    draw(false); persist(); note(word);
  }
  function select(s, reveal) {
    sel = valid(s); hall.select(sel); paintRight();
    if (studio && sel && sel.kind === 'item') studio.select(sel.id);
    if (sel && reveal) hall.reveal(sel.kind, sel.id);
    document.body.classList.toggle('ud-right-on', !!sel || document.body.classList.contains('ud-right-pinned'));
  }

  /* ---- the left: the pipeline ---- */
  function seg(box, options, isOn, pick) {
    box.textContent = '';
    options.forEach(function (o) { var b = btn(o.zh, function () { pick(o.id); }); b.setAttribute('aria-pressed', isOn(o.id) ? 'true' : 'false'); box.appendChild(b); });
  }
  function box(name) { return document.querySelector('.ud-seg[data-set="' + name + '"]'); }
  function paint() {
    var mixed = cfg.mix === 'cycle', f = VE.analyze(content.items), lib = VE.find('material', cfg.look.material).tier === 'library';
    seg(box('carrier'), DS.carriers, function (id) { return !mixed && cfg.look.carrier === id; }, function (id) { edit(function (c) { c.look.carrier = id; c.mix = 'none'; }); });
    seg(box('material'), VE.materials.filter(function (m) { return m.tier === 'base'; }), function (id) { return !mixed && cfg.look.material === id; }, function (id) { edit(function (c) { c.look.material = id; c.mix = 'none'; }); });
    $('ud-lib').value = !mixed && lib ? cfg.look.material : '';
    $('ud-mix').setAttribute('aria-pressed', mixed ? 'true' : 'false');
    seg(box('motion'), VE.motions.filter(function (m) { return !m.tier; }), function (id) { return cfg.motion === id; }, function (id) { edit(function (c) { c.motion = id; }, { enter: true }); });
    seg(box('alltype'), DS.displays, function (id) { return cfg.displays.every(function (d) { return d.type === id; }); }, function (id) { edit(function (c) { c.displays.forEach(function (d) { d.type = id; d.x = d.y = null; }); }); });
    seg(box('lighting'), DS.lights, function (id) { return cfg.space.lighting === id; }, function (id) { edit(function (c) { c.space.lighting = id; }); });
    seg($('ud-zoom'), [{ id: .5, zh: '50%' }, { id: .75, zh: '75%' }, { id: 1, zh: '100%' }], function (z) { return cfg.space.zoom === z; }, function (z) { edit(function (c) { c.space.zoom = z; }, { history: false }); });
    $('ud-undo').disabled = !undo.length; $('ud-redo').disabled = !redo.length;
    $('ud-sum').textContent = content.name + '：' + f.count + ' 条，放在 ' + cfg.displays.length + ' 个装置里' + (res.motion !== cfg.motion ? '（已按系统设置减少动态效果）' : '');
    $('ud-content').textContent = content.name + '：' + f.count + ' 条，' + f.groups + ' 组' + (content.sample ? '。' : studio ? '，来自 3D 工作台。' : hosted ? '，来自 Minest。' : '，存在这台设备上。');
    $('ud-sample').hidden = content.sample || hosted; $('ud-import').hidden = hosted; $('ud-export-studio').hidden = !!studio; $('ud-to-studio').hidden = !studio;
    var list = $('ud-tpl-list'); list.textContent = '';
    DS.templates.concat(saved).forEach(function (t, i) {
      var row = el('div', 'ud-tpl-row'), k = i - DS.templates.length;
      var b = btn('', function () { set(arrange(t, false), { enter: true }); note('已套用「' + t.name + '」。内容没有变。'); });
      b.appendChild(el('b', '', t.name));
      b.appendChild(el('small', '', (t.mix === 'cycle' ? '混搭' : VE.find('material', t.look.material).zh + DS.find(DS.carriers, t.look.carrier).zh) + '，' + t.types.filter(function (x, j, a) { return a.indexOf(x) === j; }).map(function (x) { return DS.find(DS.displays, x).zh; }).join('、')));
      row.appendChild(b);
      if (k >= 0) { var x = btn('删除', function () { saved.splice(k, 1); persist(); paint(); note('已删除模板「' + t.name + '」。'); }); x.setAttribute('aria-label', '删除模板 ' + t.name); row.appendChild(x); }
      list.appendChild(row);
    });
    paintRight();
  }
  function libSelect() {
    var s = $('ud-lib'), cats = { light: '光', material: '材质', east: '东方', art: '艺术' }, groups = {};
    var libs = VE.materials.filter(function (m) { return m.tier === 'library'; });
    $('ud-lib-line').hidden = !libs.length; if (!libs.length) return;
    var first = el('option', '', '再选一种（' + libs.length + '）'); first.value = ''; s.appendChild(first);
    libs.forEach(function (m) { var c = cats[m.cat] || '其他'; if (!groups[c]) { groups[c] = el('optgroup'); groups[c].label = c; s.appendChild(groups[c]); } var o = el('option', '', m.zh); o.value = m.id; groups[c].appendChild(o); });
    s.onchange = function () { var v = s.value || 'wood'; edit(function (c) { c.look.material = v; c.mix = 'none'; }); };
  }

  /* ---- the right: hierarchy and properties ---- */
  function field(label, control) { var l = el('label', 'ud-line', label); l.appendChild(control); return l; }
  function pick(options, value, onChange) {
    var s = el('select');
    options.forEach(function (o) { var n = el('option', '', o[1]); n.value = o[0]; if (o[2]) n.disabled = true; s.appendChild(n); });
    s.value = value; s.onchange = function () { onChange(s.value); };
    return s;
  }
  function paintRight() {
    var tree = $('ud-tree'), prop = $('ud-prop'), holder = sel && sel.kind === 'item' ? DS.where(cfg, sel.id) : null;
    tree.textContent = ''; prop.textContent = '';
    var root = btn('', function () { select(null); }, 'ud-tree-root'); root.appendChild(el('b', '', '展厅')); root.appendChild(el('span', '', DS.find(DS.lights, cfg.space.lighting).zh + '，' + cfg.displays.length + ' 个装置'));
    if (!sel) root.setAttribute('aria-current', 'true');
    tree.appendChild(root);
    cfg.displays.forEach(function (d) {
      var b = btn('', function () { select({ kind: 'display', id: d.id }, true); }, 'ud-tree-d'), t = DS.find(DS.displays, d.type);
      b.appendChild(el('b', '', d.name)); b.appendChild(el('span', '', t.zh + ' ' + d.itemIds.length + '/' + t.capacity));
      if (sel && sel.kind === 'display' && sel.id === d.id) b.setAttribute('aria-current', 'true');
      if (holder && holder.display.id === d.id) b.classList.add('ud-holds');
      tree.appendChild(b);
    });

    if (!sel) {
      prop.appendChild(el('p', '', '点一个条目或装置，在这里改它。条目可以用鼠标拖到别的位置或别的装置；装置拖它的名牌。'));
      if (res && res.issues.length) {
        prop.appendChild(el('p', 'ud-warn', '有 ' + res.issues.length + ' 个条目的标题放不进所选的载体，改用了挂牌：' + res.issues.slice(0, 4).map(function (it) { return it.title; }).join('、') + (res.issues.length > 4 ? ' 等' : '') + '。'));
      }
      return;
    }
    if (sel.kind === 'display') {
      var d = DS.find(cfg.displays, sel.id), type = DS.find(DS.displays, d.type), name = el('input');
      name.type = 'text'; name.value = d.name; name.maxLength = 40;
      name.onchange = function () { var v = name.value.trim(); if (v) edit(function (c) { DS.find(c.displays, d.id).name = v; }); else name.value = d.name; };
      prop.appendChild(field('名称', name));
      prop.appendChild(el('h3', '', '装置'));
      var tseg = el('div', 'ud-seg'); tseg.setAttribute('role', 'group'); tseg.setAttribute('aria-label', '装置');
      seg(tseg, DS.displays, function (id) { return d.type === id; }, function (id) { edit(function (c) { DS.find(c.displays, d.id).type = id; }); });
      prop.appendChild(tseg);
      prop.appendChild(el('p', '', type.kind === 'dynamic' ? '动态装置：选中一个条目，轨道会停下并把它转到面前；取消选中后继续转。' : '静态装置。'));
      if (d.type === 'orbit') {
        var sp = el('input'); sp.type = 'range'; sp.min = 0; sp.max = .4; sp.step = .02; sp.value = d.speed;
        sp.onchange = function () { edit(function (c) { DS.find(c.displays, d.id).speed = +sp.value; }); };
        prop.appendChild(field('转速', sp));
      }
      prop.appendChild(el('p', '', d.itemIds.length + ' 个条目，最多放 ' + type.capacity + ' 个。'));
      var del = btn('拆掉这个装置', function () {
        var r = DS.removeDisplay(cfg, d.id);
        if (r.error) note('别的装置放不下它的条目，所以不能拆。'); else { sel = null; set(r.config); note('装置已拆掉，它的 ' + d.itemIds.length + ' 个条目并到了旁边的装置。'); }
      });
      del.disabled = cfg.displays.length < 2 && d.itemIds.length > 0;
      prop.appendChild(del);
      return;
    }
    var it = content.items.filter(function (x) { return x.id === sel.id; })[0], i = content.items.indexOf(it), own = cfg.looks[it.id] || {}, look = DS.lookOf(cfg, it, i);
    prop.appendChild(el('h3', 'ud-p-title', it.title));
    if (it.subtitle) prop.appendChild(el('p', 'ud-p-sub', it.subtitle));
    var meta = el('p', 'ud-p-meta'); [it.groupId, it.status].concat(it.tags).filter(Boolean).forEach(function (t) { meta.appendChild(el('span', '', t)); });
    if (meta.firstChild) prop.appendChild(meta);
    var rel = it.relations.map(function (r) { return content.items.filter(function (x) { return x.id === r; })[0]; }).filter(Boolean);
    if (rel.length) { var rp = el('p', 'ud-p-rel', '相关'); rel.forEach(function (r) { rp.appendChild(btn(r.title, function () { select({ kind: 'item', id: r.id }, true); })); }); prop.appendChild(rp); }
    function own_(key, v) { edit(function (c) { var l = c.looks[it.id] || {}; if (v) l[key] = v; else delete l[key]; c.looks[it.id] = l; }); }
    var follow = cfg.mix === 'cycle' ? '跟着混搭' : '跟着默认';
    prop.appendChild(field('载体', pick([['', follow]].concat(DS.carriers.map(function (c) { return [c.id, c.zh, !DS.fits(it, c.id)]; })), own.carrier || '', function (v) { own_('carrier', v); })));
    if (look.fallback) prop.appendChild(el('p', 'ud-warn', '这个标题放不进所选的载体，这里改用了挂牌。'));
    prop.appendChild(field('材质', pick([['', follow]].concat(VE.materials.map(function (m) { return [m.id, m.zh]; })), own.material || '', function (v) { own_('material', v); })));
    prop.appendChild(field('所在装置', pick(cfg.displays.map(function (d) { return [d.id, d.name, d.id !== holder.display.id && d.itemIds.length >= DS.find(DS.displays, d.type).capacity]; }), holder.display.id, function (v) {
      var r = DS.moveItem(cfg, it.id, v); if (r.error) note('这个装置已经放满了。'); else set(r.config);
    })));
    var order = el('div', 'ud-acts');
    var back = btn('往前挪', function () { set(DS.moveItem(cfg, it.id, holder.display.id, holder.index - 1).config); }), fwd = btn('往后挪', function () { set(DS.moveItem(cfg, it.id, holder.display.id, holder.index + 1).config); });
    back.disabled = holder.index === 0; fwd.disabled = holder.index === holder.display.itemIds.length - 1;
    order.appendChild(back); order.appendChild(fwd); prop.appendChild(order);
  }

  /* ---- the buttons that are always there ---- */
  $('ud-undo').onclick = function () { step(undo, redo, '已撤销。'); };
  $('ud-redo').onclick = function () { step(redo, undo, '已重做。'); };
  $('ud-mix').onclick = function () { edit(function (c) { c.mix = c.mix === 'cycle' ? 'none' : 'cycle'; }); };
  $('ud-auto').onclick = function () { set(arrange(DS.toTemplate(cfg), true), { enter: true }); note('已按分组重新编排。手动挪过的位置可以用撤销找回。'); };
  $('ud-add').onclick = function () { edit(function (c) { c.displays.push({ type: 'holo', name: '新装置', itemIds: [] }); }); select({ kind: 'display', id: cfg.displays[cfg.displays.length - 1].id }, true); };
  $('ud-tidy').onclick = function () { edit(function (c) { c.displays.forEach(function (d) { d.x = d.y = null; }); }); };
  $('ud-tpl-save').onclick = function () {
    var t = DS.toTemplate(cfg, '我的模板 ' + (saved.length + 1)); saved.push(t); persist(); paint(); note('已存成「' + t.name + '」。导入新内容后可以直接套用。');
  };

  function setContent(c, config) {
    var zoom = cfg.space.zoom;
    content = c; undo = []; redo = []; sel = null;
    cfg = config ? DS.normalizeConfig(config, c.items).config : DS.autoArrange(c.items, DS.toTemplate(cfg));
    if (config && !(config.space && config.space.zoom)) cfg.space.zoom = zoom;
    draw(true); persist();
  }
  $('ud-import').onclick = function () { $('ud-file').click(); };
  $('ud-file').onchange = function () {
    var file = this.files && this.files[0]; this.value = ''; if (!file) return;
    var rd = new FileReader();
    rd.onerror = function () { note('读不了这个文件。'); };
    rd.onload = function () {
      var got;
      try {
        var data = JSON.parse(String(rd.result)), v2 = BR.read(data);   /* the 3D studio's V2 JSON or offline bundle first */
        if (v2) { var sc = BR.fromStudio(v2.list, v2.state); if (!sc.items.length) throw new Error('文件里没有一条可用的条目（每条都需要 id 和 title）'); got = { items: sc.items, issues: sc.issues, config: sc.config, name: sc.name }; }
        else got = DS.importAny(data);
      } catch (e) { note(e instanceof SyntaxError ? '这个文件不是 JSON，没有导入。' : e.message); return; }
      setContent({ name: got.name || file.name.replace(/\.json$/i, ''), items: got.items, sample: false }, got.config);
      note('已导入 ' + got.items.length + ' 条' + (got.config ? '，连同它的展厅' : '，按现在的外观和装置排好') + (got.issues.length ? '。有 ' + got.issues.length + ' 处没照原样带入，第一处：' + got.issues[0].problem : '。'));
    };
    rd.readAsText(file);
  };
  $('ud-export').onclick = function () {
    var a = el('a'), url = URL.createObjectURL(new Blob([JSON.stringify(DS.exportPack(content.items, cfg), null, 2)], { type: 'application/json' }));
    a.href = url; a.download = 'minest-display-pack.json'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    note('已导出 ' + content.items.length + ' 条和整个展厅。');
  };
  /* for the 3D studio (display-v2): its own V2 JSON, to paste into its 数据包 dialog — or, opened from it, handed straight back */
  function studioJson() {
    var raw = studio ? studio.raw().state : {};
    return BR.toStudio(content.items, cfg, { origin: scene ? scene.origin : null, displays: raw.displays, exhibition: raw.exhibition, listId: scene ? scene.listId : 've-' + content.name.replace(/[^A-Za-z0-9\u4e00-\u9fff]+/g, '-').slice(0, 40) });
  }
  $('ud-export-studio').onclick = function () {
    var a = el('a'), url = URL.createObjectURL(new Blob([JSON.stringify(studioJson(), null, 2)], { type: 'application/json' }));
    a.href = url; a.download = 'minest-display-v2.json'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    note('已导出 3D 工作台能读的 V2 JSON：在它的「数据包」里粘贴后点「应用」。');
  };
  $('ud-to-studio').onclick = function () { studio.apply(studioJson()); };
  if (studio) studio.onScene(function (next) {   /* the studio changed its list or scene while this page is open */
    scene = next; setContent(hostContent(), scene.config); note('3D 工作台那边换了内容或布置，这里已跟上。');
  });
  $('ud-sample').onclick = function () { setContent(sample); note('换回了 100 个单词。导入的内容已从这台设备上移除。'); };

  /* narrower windows: the left is a sheet, the right a slip that comes up with a selection */
  function sheet(cls, on, focus) { document.body.classList.toggle(cls, on); if (focus) $(focus).focus(); }
  $('ud-left-open').onclick = function () { sheet('ud-left-on', true, 'ud-left-close'); };
  $('ud-left-close').onclick = function () { sheet('ud-left-on', false, 'ud-left-open'); };
  $('ud-right-open').onclick = function () { document.body.classList.add('ud-right-pinned'); sheet('ud-right-on', true, 'ud-right-close'); };
  $('ud-right-close').onclick = function () { document.body.classList.remove('ud-right-pinned'); sheet('ud-right-on', false); };
  document.addEventListener('keydown', function (e) {
    var typing = /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName);
    if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); (e.shiftKey ? $('ud-redo') : $('ud-undo')).click(); }
    else if (e.key === 'Escape') { if (document.body.classList.contains('ud-left-on')) $('ud-left-close').click(); else if (sel && !typing) select(null); }
  });

  libSelect();
  draw(true);
  window.MinestDisplayApp = { config: function () { return cfg; }, content: function () { return content; }, selection: function () { return sel; }, host: function () { return host ? host.kind : null; }, studioJson: studioJson, set: set, select: select, setContent: setContent, hall: hall };
});
