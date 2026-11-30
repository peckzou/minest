/* Minest Visual Engine 0.1 — the page: the six layers as a rail of choices, the list on the bench.
   What is kept on the device (minest.visualEngine.v1): the preset in use, the presets you saved, and a list you imported.
   Inside a host (bridge/embed.js) the list is the host's: from the 3D studio (display-v2) the look starts from its
   scene, and "全部条目用这个外观" hands the look back; only the presets you saved are kept on the device then. */
window.MinestVisualEngineEmbed.connect('ve1', function (host) {
  'use strict';
  var VE = window.MinestVisualEngine, BR = window.MinestVisualEngineBridge, WORDS = window.MinestVisualEngineWords, KEY = 'minest.visualEngine.v1';
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }

  if (window.MinestCardStyles) VE.addLibraryMaterials(window.MinestCardStyles.styles);

  var sample = { name: WORDS.name, items: VE.normalize(WORDS.items).items, sample: true };
  var content = sample, saved = [], preset = null, res = null, DIMS = ['carrier', 'material', 'layout', 'motion'];
  var studio = host && host.kind === 'studio' ? host : null, hosted = !!host, scene = studio ? studio.scene : null;
  function hostContent() { return studio ? { name: scene.name, items: scene.items, sample: false } : { name: 'Minest 的看板', items: host.items, sample: false }; }
  try {
    var st = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (st) {
      if (Array.isArray(st.saved)) saved = st.saved.map(function (p) { return VE.resolvePreset(p).preset; });
      if (!hosted && st.content && Array.isArray(st.content.items)) { var n = VE.normalize(st.content.items); if (n.items.length) content = { name: String(st.content.name || '导入的内容'), items: n.items, sample: false }; }
      if (!studio && st.preset) preset = VE.resolvePreset(st.preset).preset;
    }
  } catch (e) {}
  if (hosted) { content = hostContent(); if (studio) { preset = VE.resolvePreset(scene.preset).preset; document.body.classList.add('ve-hosted'); } }
  function persist() {
    if (hosted) {   /* the list is the host's; only the presets you saved are yours to keep */
      try { var old = JSON.parse(localStorage.getItem(KEY) || 'null') || {}; old.saved = saved; if (!studio) old.preset = preset; localStorage.setItem(KEY, JSON.stringify(old)); } catch (e) {}
      return true;
    }
    try { localStorage.setItem(KEY, JSON.stringify({ preset: preset, saved: saved, content: content.sample ? null : { name: content.name, items: content.items } })); return true; }
    catch (e) { note('这台设备存不下了：这次的改动只在本页有效。'); return false; }
  }
  function note(t) { $('ve-note').textContent = t || ''; }
  function same(a, b) { return DIMS.every(function (d) { return a[d] === b[d]; }); }

  var view = VE.mount($('ve-view'), { name: function () { return content.name; }, onSelect: function (it, related) { detail(it, related); if (studio && it) studio.select(it.id); } });

  /* a preset may need what the engine borrows from Minest (Card FX, the Cover Flow engine, the image views' look):
     it is fetched first; if it cannot be, the engine falls back and the note says to what */
  var KIND = { fx: 'Card FX', coverflow: '封面流引擎', views: '图片视图的样式' };
  function apply(p, animate) {
    var want = VE.resolvePreset(p).preset, need = VE.extras.needs(want).filter(function (k) { return !VE.extras.has(k); });
    if (!need.length) { show(p, animate, want); return; }
    Promise.all(need.map(function (k) { return VE.extras.load(k); })).then(function (ok) {
      show(p, animate, want);
      var lost = need.filter(function (k, i) { return !ok[i]; });
      if (lost.length) note('没有取到' + lost.map(function (k) { return KIND[k]; }).join('和') + '，所以改用了' + VE.presetName(preset).detail + '。');
    });
  }
  function show(p, animate, asked) {
    res = view.setPreset(p, animate); preset = res.preset;
    paint(); persist();
    return asked;
  }
  function setDim(dim, id) {
    var p = JSON.parse(JSON.stringify(preset)), was = { carrier: p.carrier, motion: p.motion }; p[dim] = id; p.id = 'custom';
    /* a layout that shows cards, or brings its own motion, takes the rest with it: say what moved */
    var to = VE.resolvePreset(p).preset, moved = [];
    if (dim === 'layout' && to.carrier !== was.carrier) moved.push('载体换成了' + VE.find('carrier', to.carrier).zh);
    if (dim === 'layout' && to.motion !== was.motion) moved.push('动效换成了' + VE.find('motion', to.motion).zh);
    apply(p, true);
    note(moved.length ? VE.find('layout', id).zh + '：' + moved.join('，') + '。' : '');
  }

  /* ---- the rail ---- */
  function chip(p, reason, onRemove) {
    var nm = VE.presetName(p), wrap = el('div', 've-chip'), b = el('button', 've-chip-b');
    b.type = 'button'; b.setAttribute('aria-pressed', same(p, preset) ? 'true' : 'false');
    b.appendChild(el('b', '', nm.title)); b.appendChild(el('small', '', nm.detail));
    if (reason) b.appendChild(el('span', '', reason));
    b.onclick = function () { apply(p, true); };
    wrap.appendChild(b);
    if (onRemove) { var x = el('button', 've-chip-x', '删除'); x.type = 'button'; x.setAttribute('aria-label', '删除 ' + nm.title + '（' + nm.detail + '）'); x.onclick = onRemove; wrap.appendChild(x); }
    return wrap;
  }
  function paint() {
    var p = preset, lib = res.material.tier === 'library';
    var reasons = { carrier: [], material: [], layout: [], motion: [] };
    [].forEach.call(document.querySelectorAll('.ve-seg'), function (seg) {
      var dim = seg.getAttribute('data-dim'); seg.textContent = '';
      VE[dim + 's'].forEach(function (o) {
        if (o.tier === 'library') return;
        var probe = { carrier: p.carrier, material: p.material, layout: p.layout, motion: p.motion }; probe[dim] = o.id;
        var b = el('button', '', o.zh); b.type = 'button';
        b.setAttribute('aria-pressed', p[dim] === o.id ? 'true' : 'false');
        var no = dim === 'layout' ? '' : VE.why(probe.carrier, probe.material, probe.layout, probe.motion);    /* a layout can always be chosen: it takes the carrier and motion it needs */
        if (no) { b.disabled = true; if (reasons[dim].indexOf(no) < 0) reasons[dim].push(no); }
        b.onclick = function () { setDim(dim, o.id); };
        seg.appendChild(b);
      });
    });
    var sel = $('ve-lib'); sel.value = lib ? p.material : ''; sel.disabled = p.carrier === 'text';
    var lay = VE.find('layout', p.layout);
    var why = { motion: reasons.motion.join(''), carrier: reasons.carrier.join(''),
      material: p.carrier === 'text' ? '文本没有表面，只能用纸、木、金属三种字。' : lib ? '这个材质是为卡片画的' + (p.carrier === 'card' ? '。' : '，在' + VE.find('carrier', p.carrier).zh + '上还没逐个看过。') : '',
      layout: lay.tier === 'engine' ? '这是 Minest 的 3D 封面引擎：下面一排键是它的十三种队形。' : lay.tier === 'view' ? '有图的条目显示图，没有图的把字当图。' : '' };
    [].forEach.call(document.querySelectorAll('.ve-why'), function (n) { n.textContent = why[n.getAttribute('data-why')]; });
    $('ve-calm').value = p.accessibility.reduceMotionFallback;

    var rec = $('ve-rec'); rec.textContent = '';
    VE.recommend(content.items, { width: $('ve-stage').clientWidth }).forEach(function (r) { rec.appendChild(chip(r.preset, r.reason)); });
    var sv = $('ve-saved'); sv.textContent = ''; $('ve-saved-h').hidden = !saved.length;
    saved.forEach(function (s, i) { sv.appendChild(chip(s, '', function () { saved.splice(i, 1); persist(); paint(); note('已删除这个外观。'); })); });
    $('ve-save').disabled = saved.some(function (s) { return same(s, p) && s.accessibility.reduceMotionFallback === p.accessibility.reduceMotionFallback; });

    var f = VE.analyze(content.items), nm = VE.presetName(p);
    $('ve-name').textContent = content.name;
    $('ve-combo').textContent = f.count + ' 条，' + nm.title + '，' + nm.detail + (res.motion !== p.motion ? '（已按系统设置减少动态效果）' : '');
    $('ve-content').textContent = content.name + '：' + f.count + ' 条，' + f.groups + ' 组' + (content.sample ? '。' : studio ? '，来自 3D 工作台。' : hosted ? '，来自 Minest。' : '，存在这台设备上。');
    $('ve-sample').hidden = content.sample || hosted; $('ve-import').hidden = hosted; $('ve-to-studio').hidden = !studio;
    var s = $('ve-support'); s.setAttribute('data-s', res.support);
    s.textContent = { verified: '这个组合已验证', candidate: '候选组合', 'needs-validation': '这个组合待验证' }[res.support] || '';
  }

  function libSelect() {
    var sel = $('ve-lib'), cats = { light: '光', material: '材质', east: '东方', art: '艺术' }, groups = {};
    var libs = VE.materials.filter(function (m) { return m.tier === 'library'; });
    $('ve-lib-line').hidden = !libs.length; if (!libs.length) return;
    var first = el('option', '', '再选一种（' + libs.length + '）'); first.value = ''; sel.appendChild(first);
    libs.forEach(function (m) {
      var c = cats[m.cat] || '其他'; if (!groups[c]) { groups[c] = el('optgroup'); groups[c].label = c; sel.appendChild(groups[c]); }
      var o = el('option', '', m.zh); o.value = m.id; groups[c].appendChild(o);
    });
    sel.onchange = function () { if (sel.value) setDim('material', sel.value); else setDim('material', 'paper'); };
  }

  /* ---- the selected item ---- */
  function detail(it, related) {
    var box = $('ve-detail'); box.textContent = ''; box.hidden = !it; if (!it) return;
    var x = el('button', 've-d-x', '关闭'); x.type = 'button'; x.onclick = function () { view.select(null); };
    box.appendChild(x);
    box.appendChild(el('h3', '', it.title));
    if (it.subtitle) box.appendChild(el('p', 've-d-sub', it.subtitle));
    var meta = el('p', 've-d-meta');
    [it.groupId, it.status].concat(it.tags).filter(Boolean).forEach(function (t) { meta.appendChild(el('span', '', t)); });
    if (meta.firstChild) box.appendChild(meta);
    if (related.length) {
      var rel = el('p', 've-d-rel', '相关');
      related.forEach(function (r) { var b = el('button', '', r.title); b.type = 'button'; b.onclick = function () { view.select(r.id, true); }; rel.appendChild(b); });
      box.appendChild(rel);
    }
  }

  /* ---- content in and out ---- */
  function setContent(c, p) {
    content = c; view.setItems(c.items);
    if (p) apply(p, true); else { paint(); persist(); }
  }
  $('ve-import').onclick = function () { $('ve-file').click(); };
  $('ve-file').onchange = function () {
    var file = this.files && this.files[0]; this.value = ''; if (!file) return;
    var rd = new FileReader();
    rd.onerror = function () { note('读不了这个文件。'); };
    rd.onload = function () {
      var got;
      try {
        var data = JSON.parse(String(rd.result)), v2 = BR.read(data);   /* the 3D studio's V2 JSON or offline bundle first */
        if (v2) { var sc = BR.fromStudio(v2.list, v2.state); if (!sc.items.length) throw new Error('文件里没有一条可用的条目（每条都需要 id 和 title）'); got = { source: 'studio', items: sc.items, issues: sc.issues, preset: sc.preset, name: sc.name }; }
        else got = VE.importAny(data);
      } catch (e) { note(e instanceof SyntaxError ? '这个文件不是 JSON，没有导入。' : e.message); return; }
      setContent({ name: got.name || file.name.replace(/\.json$/i, ''), items: got.items, sample: false }, got.preset);
      note('已导入 ' + got.items.length + ' 条' + ({ board: '（Minest 看板）', studio: '（3D 工作台的展陈，取它最多用的外观）', pack: '（内容包' + (got.preset ? '，外观一并带入' : '') + '）' }[got.source] || '') +
        (got.issues.length ? '。有 ' + got.issues.length + ' 处没照原样带入，第一处：' + got.issues[0].problem : '。'));
    };
    rd.readAsText(file);
  };
  $('ve-export').onclick = function () {
    var a = el('a'), url = URL.createObjectURL(new Blob([JSON.stringify(VE.exportPack(content.items, preset), null, 2)], { type: 'application/json' }));
    a.href = url; a.download = 'minest-visual-pack.json'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    note('已导出 ' + content.items.length + ' 条和当前外观。');
  };
  /* opened from the 3D studio: this one look, on every Item there; its displays and its hall stay as they are */
  $('ve-to-studio').onclick = function () {
    var raw = studio.raw().state;
    studio.apply(BR.presetToStudio(content.items, preset, { listId: scene.listId, displays: raw.displays, exhibition: raw.exhibition }));
  };
  if (studio) studio.onScene(function (next) { scene = next; setContent(hostContent(), VE.resolvePreset(scene.preset).preset); note('3D 工作台那边换了内容或布置，这里已跟上。'); });
  $('ve-sample').onclick = function () { setContent(sample); note('换回了 100 个单词。导入的内容已从这台设备上移除。'); };
  $('ve-save').onclick = function () { var p = JSON.parse(JSON.stringify(preset)); p.id = 'saved-' + Date.now(); saved.push(p); persist(); paint(); note('已保存这个外观。'); };
  $('ve-calm').onchange = function () { var p = JSON.parse(JSON.stringify(preset)); p.accessibility.reduceMotionFallback = this.value; apply(p, false); };

  /* on a narrow screen the rail is a sheet over the bench */
  function rail(on) { document.body.classList.toggle('ve-rail-on', on); (on ? $('ve-rail-close') : $('ve-rail-open')).focus(); }
  $('ve-rail-open').onclick = function () { rail(true); };
  $('ve-rail-close').onclick = function () { rail(false); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('ve-rail-on')) rail(false); });

  libSelect();
  view.setItems(content.items);
  apply(preset || VE.recommend(content.items, { width: window.innerWidth })[0].preset, true);

  window.MinestVisualEngineApp = { view: view, preset: function () { return preset; }, content: function () { return content; }, host: function () { return host ? host.kind : null; }, apply: apply, setContent: setContent };
});
