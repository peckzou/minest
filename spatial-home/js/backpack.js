/* Minest · Magical Backpack V1.0 — one place for every thing you can set out in a 3D world.
   Craft → Collect → Backpack → Place → Interact → Retrieve → Reuse.
   It does not own any content. It lists what Minest already has and only keeps where things stand:
     · My Creations     Type / Pipe Wall works            MinestKnowledge 'mtw:item:<id>'   (model: MinestNeonWord.build — the workshop's own builder)
                        Dream Workshop experiences         'sh:dw:work:<id>' with shelf: true (a miniature theater; a tap walks you into it)
     · Display Fixtures display furniture (templates) and the dynamic display machines (MinestMachines / MinestVoxelDisplays,
                        model and operating view are theirs; a machine only REFERENCES a list: {bid, list})
     · Workshop Tools / Magic Items   the Spatial Home function objects (typewriter, quill, planner, projector, ornament …)
     · My Collections   My World things (board → list → thing ids, picture or name)
     · Favorites        your picks (also the hotbar)
   Three kinds, kept apart:
     template  — furniture that may be placed any number of times (pedestal, shelf, vitrine, machines)
     owned     — one real thing (a work, a collection thing): it is in ONE place or in the backpack, never copied
     function  — a Spatial Home object with its feature (one each, per environment)
   Placed instances live with the world they are in (Spatial Home: MinestKnowledge 'bp:home:<env>', synced like the rest of
   My World; a local copy is the fallback). Preferences (favorites, recent, hotbar) in 'bp:pref'.
   The backpack UI is host-agnostic: a host (Spatial Home today) gives it { THREE, functionObjects(), placed(), place(spec),
   move(id), stash(id), toast() }. */
(function (root) {
  'use strict';
  if (root.MinestBackpack) return;
  var VERSION = '1.0';
  function KN() { if (root.MinestHomeStore) return root.MinestHomeStore.kn(); if (root.MinestKnowledge) return root.MinestKnowledge;   // home-store.js: Minest's own store, or the same keys on a page of its own
 try { var w = root.SpatialBridge && root.SpatialBridge.hostWindow(); return (w && w.MinestKnowledge) || null; } catch (e) { return null; } }
  function HW() { try { return (root.SpatialBridge && root.SpatialBridge.hostWindow()) || root; } catch (e) { return root; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ---------------------------------------------------------------- storage (synced through MinestKnowledge when there) */
  var store = {
    get: function (key) { var K = KN(); var v = null; try { v = K ? K.get(key) : null; } catch (e) {} if (v == null) v = lsGet('minest.' + key); return v; },
    set: function (key, v) { lsSet('minest.' + key, v); var K = KN(); try { if (K) K.set(key, v, true); } catch (e) {} },
    synced: function () { return !!KN(); }
  };
  function pref() { var p = store.get('bp:pref'); if (!p || typeof p !== 'object') p = {}; p.fav = p.fav || []; p.recent = p.recent || []; return p; }
  function setPref(p) { store.set('bp:pref', p); }
  function touch(key) { var p = pref(); p.recent = [key].concat(p.recent.filter(function (k) { return k !== key; })).slice(0, 12); setPref(p); }
  function isFav(key) { return pref().fav.indexOf(key) >= 0; }
  function toggleFav(key) { var p = pref(), i = p.fav.indexOf(key); if (i >= 0) p.fav.splice(i, 1); else p.fav.push(key); setPref(p); return i < 0; }

  /* ---------------------------------------------------------------- the content Minest already has */
  function works() {                                                 // Type / Pipe Wall works
    var K = KN(); if (!K || !K.keys) return [];
    try { return K.keys('mtw:item:').map(function (k) { return K.get(k); }).filter(function (it) { return it && it.id && !it.deleted && it.word; }); } catch (e) { return []; }
  }
  /* 梦工坊 experiences the user put in the backpack (🎒 放进 My World in the workshop) */
  function dreamWorks() {
    var K = KN(); if (!K || !K.keys) return [];
    try { return K.keys('sh:dw:work:').map(function (k) { return K.get(k); }).filter(function (w) { return w && w.id && !w.deleted && w.shelf; }); } catch (e) { return []; }
  }
  /* walk into one: the workshop's guest preview, full screen over Minest */
  function playDream(id) {
    var W = HW(); try { if ((W === root || W === root.top) && W.MinestToolkitHost && W.MinestToolkitHost.workshop) return W.MinestToolkitHost.workshop(id, true); } catch (e) {}   /* only a host the user can see (a bridge's hidden Minest frame would swallow it) */
    var u = (/^https?:$/.test(location.protocol) ? (/\/spatial-home\//.test(location.pathname) ? '../' : '') : 'https://minest-app.vercel.app/') + 'dream-workshop/index.html?play=' + encodeURIComponent(id);
    root.open(u, '_blank');
  }
  function boards() { try { var w = HW(); return (w.MinestAI && w.MinestAI.boards && w.MinestAI.boards()) || []; } catch (e) { return []; } }
  function things() {
    var out = [];
    boards().forEach(function (b) { (b.columns || []).forEach(function (c) { (c.cards || []).forEach(function (k) { (k && k.stack || []).forEach(function (t) { if (t && t.id && t.title && out.length < 120) out.push({ bid: b.id, card: k.id, sid: t.id, title: String(t.title).slice(0, 60), list: String(k.title || c.title || '').slice(0, 30), board: String(b.title || '') }); }); }); }); });
    return out;
  }
  /* lists a machine can load: every list of every board, as the exhibition engine indexes them (its own index) */
  function lists() {
    var VD = HW().MinestVoxelDisplays, out = [];
    if (!VD || !VD._ || !VD._.index) return out;
    boards().forEach(function (b) { try { var ix = VD._.index(b.id); (ix.lists || []).forEach(function (L) { out.push({ bid: b.id, board: String(b.title || ''), id: L.id, title: L.title, n: L.cards.length }); }); } catch (e) {} });
    return out;
  }
  function machines() { var M = HW().MinestMachines; return M && M.catalog ? M.catalog : []; }

  var FIXTURES = [
    { id: 'pedestal', name: '展示台', en: 'Pedestal', icon: '🏛', place: 'floor', size: [0.42, 0.42, 0.91], note: '地面 · 顶面可再放东西' },
    { id: 'wallshelf', name: '墙面置物架', en: 'Wall shelf', icon: '🪵', place: 'wall', size: [0.9, 0.22, 0.2], note: '墙面 · 架上可放小物' },
    { id: 'vitrine', name: '玻璃展柜', en: 'Vitrine', icon: '🔲', place: 'surface', size: [0.46, 0.34, 0.39], note: '桌面 / 柜面 / 展台' },
    { id: 'kh-table', name: '巴洛克长桌', en: 'Baroque table', icon: '▭', place: 'floor', size: [0.86, 1.51, 0.8], note: '地面 · 桌面可陈列' },
    { id: 'kh-chair', name: '高背椅', en: 'High-back chair', icon: '♙', place: 'floor', size: [0.46, 0.46, 1.18], note: '地面' }
  ];
  var TOOLS = { typewriter: 1, quill: 1, planner: 1, board: 1, album: 1, bookstand: 1 };

  /* every entry of the backpack: { key, cat, kind, name, icon, place, size, note, ref, spec } */
  function catalog(host) {
    var out = [];
    works().forEach(function (it) {
      out.push({ key: 'work:' + it.id, cat: 'creations', kind: 'owned', name: it.word, icon: '✨', place: 'surface',
        note: (it.mode || 'neon') + ' · ' + (it.gas || '') + ' · Type Workshop 作品', ref: { work: it.id }, spec: { kind: 'neon', ref: { work: it.id }, title: it.word } });
    });
    dreamWorks().forEach(function (w) {
      out.push({ key: 'dw:' + w.id, cat: 'creations', kind: 'owned', name: w.title || '梦工坊体验', icon: '🎬', place: 'floor',
        note: '梦工坊体验 · 摆好后点它「走进体验」', ref: { dw: w.id }, spec: { kind: 'dw', ref: { dw: w.id }, title: w.title || '梦工坊体验' } });
    });
    FIXTURES.concat(root.SpatialFurnitureCatalog || []).forEach(function (f) { out.push({ key: 'fx:' + f.id, cat: 'fixtures', kind: 'template', name: f.name, icon: f.icon, place: f.place, size: f.size, note: f.note, spec: { kind: f.id, title: f.name } }); });
    machines().forEach(function (m) {
      out.push({ key: 'mc:' + m.id, cat: 'fixtures', kind: 'template', name: m.no + ' · ' + m.name, en: m.en, icon: m.icon, place: 'floor', ready: !!m.ready,
        note: m.ready ? m.kind + ' · 装载一个 List，可以真的操作' : '第 ' + m.phase + ' 阶段 · 还没有做', spec: { kind: 'machine', mx: { type: m.id } } });
    });
    (host && host.functionObjects ? host.functionObjects() : []).forEach(function (o) {
      out.push({ key: 'fn:' + o.id, cat: TOOLS[o.id] ? 'tools' : 'magic', kind: 'function', name: o.name, icon: o.icon, place: o.place, note: '功能物件 · ' + (o.feature || ''), ref: { fn: o.id }, fn: o });
    });
    things().forEach(function (t) {
      out.push({ key: 'thing:' + t.sid, cat: 'collections', kind: 'owned', name: t.title, icon: '🖼', place: 'surface', note: (t.board ? t.board + ' · ' : '') + t.list,
        ref: { bid: t.bid, card: t.card, sid: t.sid }, spec: { kind: 'thing', ref: { bid: t.bid, card: t.card, sid: t.sid }, title: t.title, list: t.list } });
    });
    return out;
  }

  /* ---------------------------------------------------------------- 3D models of instances (shared by the room and the previews) */
  function frame(T, e) {
    var g = new T.Group(), VB = root.SpatialVoxel.VB, v = new VB(5100);
    v.box(-0.13, 0, -0.02, 0.13, 0.012, 0.06, 'woodDark'); v.box(-0.135, 0.02, -0.01, 0.135, 0.34, 0.01, 'woodDark'); v.box(-0.01, 0, -0.08, 0.01, 0.3, -0.06, 'woodDark');
    g.add(v.mesh());
    var cv = document.createElement('canvas'); cv.width = 240; cv.height = 300; var cx = cv.getContext('2d');
    cx.fillStyle = '#fbf7ee'; cx.fillRect(0, 0, 240, 300); cx.fillStyle = '#1d2b4f'; cx.font = '600 26px -apple-system, "PingFang SC", sans-serif'; cx.textAlign = 'center';
    (String(e.title || '').slice(0, 40).match(/.{1,9}/g) || ['']).slice(0, 5).forEach(function (line, i) { cx.fillText(line, 120, 70 + i * 40); });
    var tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding;
    var pic = new T.Mesh(new T.PlaneGeometry(0.24, 0.3), new T.MeshLambertMaterial({ map: tex })); pic.position.set(0, 0.18, 0.012); g.add(pic);
    var url = thingPic(e.ref); if (url) { try { var ld = new T.TextureLoader(); ld.setCrossOrigin('anonymous'); ld.load(url, function (t) { t.encoding = T.sRGBEncoding; pic.material.map = t; pic.material.needsUpdate = true; }); } catch (er) {} }
    return { group: g, hb: [0.27, 0.35, 0.16], place: 'surface' };
  }
  function thingPic(r) {
    if (!r) return ''; var hit = null;
    boards().forEach(function (b) { if (b.id !== r.bid) return; (b.columns || []).forEach(function (c) { (c.cards || []).forEach(function (k) { if (k && k.id === r.card) (k.stack || []).forEach(function (t) { if (t && t.id === r.sid) hit = t; }); }); }); });
    var c2 = hit && hit.cover; return c2 && c2.type !== 'color' && (c2.value || c2.url) || '';
  }
  function fixture(T, kind) {
    var SF = root.SpatialFurniture; if (SF && typeof SF[kind] === 'function') return SF[kind](T);   // period furniture (furniture.js)
    var g = new T.Group(), VB = root.SpatialVoxel.VB, v = new VB(5000), hb;
    if (kind === 'pedestal') { v.cb(0, 0, 0, 0.42, 0.06, 0.42, 'stone2'); v.cb(0, 0.06, 0, 0.34, 0.8, 0.34, 'stone', 0.03); v.cb(0, 0.86, 0, 0.42, 0.05, 0.42, 'stone2'); hb = [0.42, 0.91, 0.42]; }
    else if (kind === 'wallshelf') { v.box(-0.45, -0.02, 0, 0.45, 0.02, 0.22, 'woodLight', 0.03); v.box(-0.38, -0.16, 0, -0.35, -0.02, 0.18, 'brass'); v.box(0.35, -0.16, 0, 0.38, -0.02, 0.18, 'brass'); hb = [0.9, 0.2, 0.22]; }
    else {
      v.cb(0, 0, 0, 0.46, 0.05, 0.34, 'woodDark'); v.cb(0, 0.36, 0, 0.46, 0.03, 0.34, 'woodDark');
      [[-0.22, -0.16], [0.21, -0.16], [-0.22, 0.15], [0.21, 0.15]].forEach(function (q) { v.box(q[0], 0.05, q[1], q[0] + 0.012, 0.36, q[1] + 0.012, 'brass'); });
      var gl = new T.Mesh(new T.BoxGeometry(0.44, 0.31, 0.32), new T.MeshPhongMaterial({ color: 0xdff3ff, transparent: true, opacity: 0.16, shininess: 120, depthWrite: false })); gl.position.y = 0.205; g.add(gl); hb = [0.46, 0.39, 0.34];
    }
    g.add(v.mesh());
    return { group: g, hb: hb, place: kind === 'pedestal' ? 'floor' : (kind === 'wallshelf' ? 'wall' : 'surface'), hbY: kind === 'wallshelf' ? -0.07 : null, hbZ: kind === 'wallshelf' ? 0.11 : 0 };
  }
  function neon(T, e) {
    var W = HW(), N = W.MinestNeonWord || root.MinestNeonWord, it = null;
    try { var K = KN(); it = K ? K.get('mtw:item:' + (e.ref && e.ref.work)) : null; } catch (er) {}
    if (!N || !it || it.deleted) { var f = frame(T, { title: (it && it.word) || e.title || '作品' }); f.missing = true; return f; }
    var word = N.build(T, it.word, { gas: it.gas, mode: it.mode || 'neon', height: 0.16, light: true });
    var w = (word.userData && word.userData.w) || 0.5, base = new T.Group(), VB = root.SpatialVoxel.VB, v = new VB(5200);
    v.box(-w / 2 - 0.04, 0, -0.05, w / 2 + 0.04, 0.025, 0.05, 'woodDark'); base.add(v.mesh());
    word.position.y = 0.03; base.add(word);
    return { group: base, hb: [w + 0.08, 0.22, 0.12], place: 'surface', tick: word.userData && word.userData.tick };
  }
  /* a display machine: the exhibition engine builds it (its own model), loaded with the referenced list */
  function machine(T, e) {
    var W = HW(), VD = W.MinestVoxelDisplays, M = W.MinestMachines;
    if (!VD || !VD.ext || !VD.ext.machine || !VD._ || !M) { var f = frame(T, { title: '装置不可用' }); f.missing = true; return f; }
    var U = VD._, mx = e.mx || {}, bid = mx.bid || (boards()[0] || {}).id || '';
    var d = { id: e.uid ? 'bp' + e.uid : 'bp-prev', kind: 'machine', x: 0, z: 0, y: 0, rot: 0, it: [], label: mx.title || '', mx: { type: mx.type, list: mx.list || null, auto: false, order: mx.order, pos: mx.pos, page: mx.page } };
    var inner = new T.Group();
    try { VD.ext.machine.build(d, inner, { ix: U.index(bid), use: function (r) { r.n++; return r; }, shadows: false }); } catch (er) { if (root.console) console.warn('backpack: machine build failed', er); }
    var box = new T.Box3().setFromObject(inner), size = box.getSize(new T.Vector3()), s = size.y > 0 ? Math.min(1.1 / size.y, 1.2 / Math.max(size.x, size.z, 0.01)) : 1;
    inner.scale.setScalar(s); var c = box.getCenter(new T.Vector3()); inner.position.set(-c.x * s, -box.min.y * s, -c.z * s);
    var g = new T.Group(); g.add(inner);
    return { group: g, hb: [size.x * s, size.y * s, size.z * s], place: 'floor', machine: { d: d, bid: bid } };
  }
  /* a Dream Workshop experience as a thing to set out: a miniature theater on a round base, its title on a plaque */
  function dream(T, e) {
    var K = KN(), w = null; try { w = K ? K.get('sh:dw:work:' + (e.ref && e.ref.dw)) : null; } catch (er) {}
    var title = (w && w.title) || e.title || '梦工坊体验', tpl = w && w.template;
    var M = function (c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.7 }, o || {})); };
    var B = function (w2, h, d, m, x, y, z) { var o = new T.Mesh(new T.BoxGeometry(w2, h, d), m); o.position.set(x, y, z); return o; };
    var g = new T.Group(), gold = M('#c9a24a', { metalness: 0.5, roughness: 0.35 });
    var base = new T.Mesh(new T.CylinderGeometry(0.34, 0.37, 0.08, 32), M('#5a3a24')); base.position.y = 0.04; g.add(base);
    var top = new T.Mesh(new T.CylinderGeometry(0.33, 0.33, 0.012, 32), M(tpl === 'boat' ? '#2f7fa8' : '#3b2a1e')); top.position.y = 0.086; g.add(top);
    g.add(B(0.46, 0.05, 0.22, M('#8a5a35'), 0, 0.117, -0.08));
    g.add(B(0.5, 0.34, 0.02, M(tpl === 'portrait' ? '#3d5a4a' : '#7d1424'), 0, 0.26, -0.19));
    g.add(B(0.54, 0.05, 0.04, gold, 0, 0.44, -0.19));
    if (tpl === 'portrait') { g.add(B(0.16, 0.2, 0.02, gold, 0, 0.29, -0.175)); g.add(B(0.12, 0.16, 0.01, M('#5b2a3a'), 0, 0.29, -0.165)); }
    else if (tpl === 'boat') { var bt = B(0.08, 0.04, 0.18, M('#8a5a35'), 0.12, 0.11, 0.12); bt.rotation.y = 0.6; g.add(bt); }
    else { g.add(B(0.05, 0.16, 0.04, M('#17171b'), 0, 0.22, -0.08)); g.add(B(0.07, 0.05, 0.07, M('#141417'), 0, 0.32, -0.08)); }
    var cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; var cx = cv.getContext('2d');
    cx.fillStyle = '#f3e6c8'; cx.fillRect(0, 0, 256, 64); cx.fillStyle = '#3a2414'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    var fs = 30; cx.font = '700 ' + fs + 'px -apple-system,"PingFang SC",sans-serif'; while (cx.measureText('🎬 ' + title).width > 240 && fs > 14) { fs -= 2; cx.font = '700 ' + fs + 'px -apple-system,"PingFang SC",sans-serif'; }
    cx.fillText('🎬 ' + title, 128, 33);
    var tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding;
    var plq = new T.Mesh(new T.PlaneGeometry(0.34, 0.085), new T.MeshBasicMaterial({ map: tex })); plq.position.set(0, 0.05, 0.372); g.add(plq);
    var glow = new T.Mesh(new T.SphereGeometry(0.025, 12, 8), new T.MeshBasicMaterial({ color: '#ffd98a' })); glow.position.set(0.2, 0.42, 0.05); g.add(glow);
    return { group: g, hb: [0.74, 0.46, 0.74], place: 'floor', missing: !w };
  }
  function model(T, e) {
    if (e.kind === 'dw') return dream(T, e);
    if (e.kind === 'neon') return neon(T, e);
    if (e.kind === 'thing') return frame(T, e);
    if (e.kind === 'machine') return machine(T, e);
    return fixture(T, e.kind);
  }
  /* operate a machine: its own operating view; what you choose there is written back to this instance */
  function operate(e, save, toast) {
    var W = HW(), VD = W.MinestVoxelDisplays, M = W.MinestMachines; if (!VD || !M || !VD.ext.machine) return toast('动态陈列装置没有载入');
    var mx = e.mx || {}; if (!mx.list) return toast('先给它装载一个 List');
    var d = { id: 'bp' + e.uid, kind: 'machine', x: 0, z: 0, y: 0, rot: 0, it: [], mx: { type: mx.type, list: mx.list, auto: false, order: mx.order, pos: mx.pos, page: mx.page } };
    var world = { displays: [d] };
    var ctx = {
      host: { boardId: function () { return mx.bid; }, record: function () { return { displays: world.displays, dv: 2 }; }, world: function () { return world; } },
      toast: toast, refresh: function () {}, setSel: function () {},
      commit: function (fn) { var next = JSON.parse(JSON.stringify(world)); fn(next); var q = next.displays[0]; if (q && q.mx) { ['order', 'pos', 'page', 'auto'].forEach(function (k) { if (q.mx[k] !== undefined) mx[k] = q.mx[k]; }); e.mx = mx; save(); } world = next; }
    };
    VD.ext.machine.open(d, ctx);
  }

  /* ---------------------------------------------------------------- thumbnails and the turning preview (one small renderer) */
  var PR = null;
  function previewer(T) {
    if (PR) return PR;
    var cv = document.createElement('canvas'); cv.width = cv.height = 256;
    var R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(256, 256, false); R.outputEncoding = T.sRGBEncoding;
    var S = new T.Scene(), C = new T.PerspectiveCamera(32, 1, 0.01, 50);
    S.add(new T.HemisphereLight(0xfff6e8, 0x6b5a4a, 1.0)); var d = new T.DirectionalLight(0xffffff, 0.8); d.position.set(2, 4, 3); S.add(d);
    var holder = new T.Group(); S.add(holder);
    PR = { cv: cv, R: R, S: S, C: C, holder: holder, cache: {} };
    return PR;
  }
  function frameOn(P, T, obj) {
    while (P.holder.children.length) P.holder.remove(P.holder.children[0]);
    P.holder.add(obj); P.holder.rotation.y = -0.55; P.holder.updateMatrixWorld(true);
    var box = new T.Box3().setFromObject(obj), size = box.getSize(new T.Vector3()), c = box.getCenter(new T.Vector3()), r = Math.max(size.x, size.y, size.z, 0.05);
    P.C.position.set(c.x + r * 0.15, c.y + r * 0.55, c.z + r * 2.4); P.C.lookAt(c.x, c.y, c.z); P.C.near = r * 0.05; P.C.far = r * 20; P.C.updateProjectionMatrix();
  }
  function objFor(T, item) {
    if (item.kind === 'function') { var g = item.fn.group.clone(true); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(1); g.visible = true; g.traverse(function (m) { m.visible = m.material ? m.material.visible !== false : true; }); return g; }
    return model(T, item.spec).group;
  }
  function thumb(T, item) {
    var P = previewer(T); if (P.cache[item.key]) return P.cache[item.key];
    try { frameOn(P, T, objFor(T, item)); P.R.render(P.S, P.C); P.cache[item.key] = P.cv.toDataURL('image/png'); } catch (e) { P.cache[item.key] = ''; }
    return P.cache[item.key];
  }

  /* ---------------------------------------------------------------- the backpack UI */
  var CATS = [['all', 'All Items', '全部'], ['index', 'Index 索引', '全部已上线的建筑、物件、室内和世界'], ['creations', 'My Creations', '我的作品'], ['fixtures', 'Display Fixtures', '陈列装置'], ['tools', 'Workshop Tools', '工坊工具'], ['magic', 'Magic Items', '魔法道具'], ['collections', 'My Collections', '我的收藏'], ['skills', 'Skill Cards 技能卡', '学校之城的技能卡：在学校之城赢一次就收进来'], ['fav', 'Favorites', '收藏夹']];
  var ui = null;
  function css() {
    if (document.getElementById('mn-bp-css')) return;
    var s = document.createElement('style'); s.id = 'mn-bp-css';
    s.textContent = [
      '#mn-bp{position:fixed;z-index:2147483647;inset:auto 12px calc(12px + env(safe-area-inset-bottom)) auto;width:min(720px,calc(100vw - 24px));height:min(560px,calc(100vh - 90px));display:flex;flex-direction:column;border-radius:22px;overflow:hidden;font:14px/1.35 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;color:#2b1d12;',
      'background:linear-gradient(180deg,#8a5a36,#6e4426);box-shadow:0 24px 60px rgba(40,22,8,.45),inset 0 0 0 2px #4a2c16;transform-origin:50% 0}',
      '#mn-bp[hidden]{display:none}#mn-bp.opening{animation:bpOpen .38s cubic-bezier(.2,.9,.3,1.2)}@keyframes bpOpen{0%{transform:scaleY(.12) translateY(30px);opacity:0}100%{transform:none;opacity:1}}',
      '#mn-bp .flap{position:relative;padding:12px 16px 10px;background:linear-gradient(180deg,#9c6a40,#7f512e);border-bottom:2px dashed rgba(255,228,180,.35);display:flex;align-items:center;gap:10px}',
      '#mn-bp .buckle{width:34px;height:22px;border:3px solid #d8a94a;border-radius:6px;background:linear-gradient(#f2c66a,#b98a2e);box-shadow:inset 0 0 0 3px #7a5420;transition:transform .35s}',
      '#mn-bp.opening .buckle{animation:bpBuckle .38s}@keyframes bpBuckle{0%{transform:translateY(-4px) rotate(-30deg)}100%{transform:none}}',
      '#mn-bp .plate{padding:3px 10px;border-radius:6px;background:linear-gradient(#f4dfa8,#d2b06a);color:#4a2c16;font-weight:800;letter-spacing:.06em;font-size:12px;box-shadow:inset 0 -2px 0 rgba(0,0,0,.18)}',
      '#mn-bp .flap input{flex:1;min-width:0;padding:8px 12px;border-radius:12px;border:2px solid #4a2c16;background:#fbf2e0;font:inherit}',
      '#mn-bp .flap button{border:0;background:#4a2c16;color:#fbe7c0;border-radius:10px;padding:8px 12px;font:inherit;font-weight:700;cursor:pointer}',
      '#mn-bp .tabs{display:flex;gap:4px;padding:8px 10px 0;overflow-x:auto;scrollbar-width:none}#mn-bp .tabs::-webkit-scrollbar{display:none}',
      '#mn-bp .tabs button{flex:none;border:0;padding:7px 11px;border-radius:10px 10px 0 0;background:#5b3a20;color:#f3dcb4;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer}',
      '#mn-bp .tabs button.on{background:#f6ead2;color:#3a2412}',
      '#mn-bp .inside{flex:1;min-height:0;display:flex;gap:10px;padding:10px;background:#f6ead2;box-shadow:inset 0 2px 8px rgba(80,50,20,.25)}',
      '#mn-bp .grid{flex:1;min-width:0;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;align-content:start}',
      '#mn-bp .grid h5{grid-column:1/-1;margin:4px 2px 0;font-size:11px;letter-spacing:.06em;color:#8a6a48}',
      '#mn-bp .it{position:relative;border:2px solid #d9c3a0;border-radius:12px;background:#fffaf0;padding:6px 4px 5px;text-align:center;cursor:pointer;font:inherit}',
      '#mn-bp .it.sel{border-color:#2f6fd6;box-shadow:0 0 0 2px rgba(47,111,214,.25)}#mn-bp .it.off{opacity:.45}',
      '#mn-bp .it img{width:72px;height:72px;object-fit:contain;display:block;margin:0 auto}#mn-bp .it i{font-style:normal;font-size:30px;display:block;height:72px;line-height:72px}',
      '#mn-bp .it span{display:block;font-size:11.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '#mn-bp .it b{position:absolute;top:4px;right:4px;font-size:9.5px;font-weight:800;padding:1px 5px;border-radius:6px;background:#2f6fd6;color:#fff}#mn-bp .it b.bag{background:#8a6a48}#mn-bp .it b.tpl{background:#3f7a3c}',
      '#mn-bp .ix{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:5px;align-items:center;padding:2px 0 6px}',
      '#mn-bp .ix b{width:100%;font-size:12.5px;color:#5b3a20}#mn-bp .ix b em{font-style:normal;color:#8a6a48;font-weight:600}',
      '#mn-bp .ix button{border:1px solid #d9bf96;background:#fbf2e0;color:#3a2412;border-radius:999px;padding:4px 10px;font:inherit;font-size:12px;cursor:pointer;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '#mn-bp .ix button.sel{background:#5b3a20;color:#fbf2e0;border-color:#5b3a20}#mn-bp .ix button.off{opacity:.55}',
      '#mn-bp .ixnote{font-size:12.5px;color:#8a6a48}',
      '#mn-bp .pv .ixpic{width:100%;aspect-ratio:1;object-fit:contain;border-radius:12px;background:#f6ead2;display:grid;place-items:center;color:#8a6a48}',
      '#mn-bp .pv .source-mark{aspect-ratio:auto;height:84px;max-height:84px;background:linear-gradient(135deg,#ead7b5,#d5bb8e);color:#5b3a20;font-size:20px;font-weight:800;letter-spacing:.1em}',
      '#mn-bp .pv{width:240px;flex:none;display:flex;flex-direction:column;gap:6px;overflow:auto}',
      '#mn-bp .pv canvas{width:240px;height:200px;border-radius:14px;background:radial-gradient(#fffdf6,#ead8b6);touch-action:none;cursor:grab}',
      '#mn-bp .pv h4{margin:2px 0 0;font-size:15px}#mn-bp .pv p{margin:0;font-size:12px;color:#5a4128}#mn-bp .pv dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:2px 8px;font-size:12px}#mn-bp .pv dt{color:#8a6a48}',
      '#mn-bp .pv .acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}#mn-bp .pv .acts button{flex:1 1 45%;border:0;border-radius:10px;padding:9px 6px;font:inherit;font-weight:700;cursor:pointer;background:#e6d3b0;color:#3a2412}',
      '#mn-bp .pv .acts button.pri{background:#2f6fd6;color:#fff}#mn-bp .pv .acts button:disabled{opacity:.4;cursor:default}',
      '#mn-bp .grid.skg{display:block;overflow:hidden}#mn-bp .grid.skg iframe{width:100%;height:100%;border:0;border-radius:12px;display:block;background:#4b3019}#mn-bp .inside.sk .pv{display:none}',
      '#mn-bp .lists{display:flex;flex-direction:column;gap:4px;max-height:180px;overflow:auto}#mn-bp .lists button{text-align:left;border:1px solid #d9c3a0;background:#fffaf0;border-radius:9px;padding:6px 8px;font:inherit;font-size:12px;cursor:pointer}',
      '@media (max-width:640px){#mn-bp{height:calc(100vh - 80px)}#mn-bp .inside{flex-direction:column}#mn-bp .pv{width:auto;flex:0 0 auto;max-height:46%}#mn-bp .pv canvas{width:100%;height:150px}}',
      '#mn-hotbar{position:fixed;z-index:2147483602;left:50%;transform:translateX(-50%);bottom:calc(84px + env(safe-area-inset-bottom));display:flex;gap:5px;padding:5px;border-radius:14px;background:rgba(74,44,22,.82);box-shadow:0 8px 20px rgba(40,22,8,.35)}',
      '#mn-hotbar[hidden]{display:none}#mn-hotbar button{width:44px;height:44px;border-radius:10px;border:2px solid #b98a5a;background:#fbf2e0;padding:2px;cursor:pointer}#mn-hotbar img{width:100%;height:100%;object-fit:contain}#mn-hotbar i{font-style:normal;font-size:22px}'
    ].join('\n');
    document.head.appendChild(s);
  }
  /* block-style pixel icon for a thing that has one (pixicons.js), else its emoji */
  function pix(it) { var P = root.SpatialPixIcons, id = it && it.ref && it.ref.fn; return P && id && P.has(id) ? P.svg(id) : (it.icon || ''); }
  function open(host, cat) {
    css();
    if (!ui) {
      var el = document.createElement('div'); el.id = 'mn-bp'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Magical Backpack'); el.setAttribute('popover', 'manual');
      el.innerHTML = '<div class="flap"><span class="buckle" aria-hidden="true"></span><span class="plate">MINEST · BACKPACK</span><input type="search" placeholder="搜索物品…" aria-label="搜索"><button type="button" data-bp="close">合上</button></div>' +
        '<div class="tabs" role="tablist"></div><div class="inside"><div class="grid"></div><div class="pv"></div></div>';
      document.body.appendChild(el);
      ui = { el: el, cat: 'all', q: '', sel: null, host: host, raf: 0, spin: 0, drag: null };
      el.querySelector('input').addEventListener('input', function () { ui.q = this.value.trim().toLowerCase(); render(); });
      el.addEventListener('click', onClick);
      ['pointerdown', 'pointerup', 'pointermove', 'click', 'wheel', 'touchstart', 'touchmove'].forEach(function (name) {
        el.addEventListener(name, function (e) { e.stopPropagation(); }, { passive: true });
      });
      el.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(false); } });
    }
    ui.host = host; if (cat) { ui.cat = cat; ui.sel = null; } ui.el.hidden = false;
    try { if (ui.el.showPopover && !ui.el.matches(':popover-open')) ui.el.showPopover(); } catch (e) {}
    if (!host.reduced || !host.reduced()) { ui.el.classList.remove('opening'); void ui.el.offsetWidth; ui.el.classList.add('opening'); }
    render();
  }
  function close(placing) { if (!ui || ui.el.hidden) return; try { if (ui.el.matches(':popover-open')) ui.el.hidePopover(); } catch (e) {} ui.el.hidden = true; cancelAnimationFrame(ui.raf); ui.raf = 0; try { if (ui.host && ui.host.onClose) ui.host.onClose(!!placing); } catch (e) {} }
  function isOpen() { return !!(ui && !ui.el.hidden); }
  function items() { return catalog(ui.host); }

  /* ---------------------------------------------------------------- Index 索引: everything that is online, on one page
     The backpack's own entries (by kind) and My World's 3D library (MinestAssets3D.catalog: buildings, objects, interiors,
     worlds, small islands, centre styles) — read from the Minest page; loaded from its #mn-assets3d-src the first time,
     the same way My World 3.0 does. A library entry shows its picture and details; it is placed in My World's Build. */
  var LIB = null, libWait = null;
  function lib3d() {
    if (LIB) return Promise.resolve(LIB); if (libWait) return libWait;
    libWait = new Promise(function (res) {
      try {
        var ws = [HW(), root], w = null, src = null;
        for (var i = 0; i < ws.length; i++) { try { if (ws[i] && ws[i].MinestAssets3D) { LIB = ws[i].MinestAssets3D; return res(LIB); } } catch (e) {} }
        for (var j = 0; j < ws.length && !src; j++) { try { src = ws[j] && ws[j].document && ws[j].document.getElementById('mn-assets3d-src'); if (src) w = ws[j]; } catch (e) {} }
        if (!src) { libWait = null; return res(null); }
        if (w.MinestWebPayload) {
          w.MinestWebPayload.studio().then(function (lib) { LIB = lib; libWait = null; res(lib); });
          return;
        }
        setTimeout(function () { try { var sc = w.document.createElement('script'); sc.textContent = src.textContent; w.document.head.appendChild(sc); LIB = w.MinestAssets3D || null; } catch (e) { LIB = null; } res(LIB); }, 30);
      } catch (e) { res(null); }
    });
    return libWait;
  }
  var LIB_GROUPS = [['building', '建筑 Buildings'], ['object', '物件 Objects'], ['diorama', '室内 Interiors'], ['world', '世界 Worlds'], ['subisland', '小岛 Islands'], ['center', '中心岛样式 Centre styles']];
  var BP_GROUPS = [['creations', '我的作品'], ['fixtures', '陈列装置'], ['tools', '工坊工具'], ['magic', '魔法道具'], ['collections', '我的收藏']];
  var EXTERNAL_LIBRARIES = [{
    id: 'source:polyfork', name: 'Polyfork 3D', url: 'https://polyfork.dev/',
    summary: '官网介绍 3500+ 免费可商用的 Three.js ES 模块模型。',
    details: '模型可在线调整颜色、比例与部件细节，并按中世纪村庄、城市街区、太空基地等主题套件整理。具体模型许可请以 Polyfork 页面说明为准。'
  }];
  var LIBPIC = {};
  function libPic(id) { if (LIBPIC[id]) return LIBPIC[id]; try { var c = LIB && LIB.cached && LIB.cached(id); if (c) LIBPIC[id] = c; return c || ''; } catch (e) { return ''; } }
  function ixFill(grid) {   // pictures for the slots on screen: library stills four at a time, the backpack's own models one at a time
    var gen = (ui.gen = (ui.gen || 0) + 1), busy = 0, T = ui.host.THREE, all = items();
    function step() {
      if (!ui || ui.gen !== gen || ui.el.hidden || ui.cat !== 'index') return;
      var bounds = grid.getBoundingClientRect(), slots = grid.querySelectorAll('i[data-th],i[data-lt]');
      for (var j = 0; j < slots.length && busy < 4; j++) {
        var slot = slots[j], box = slot.getBoundingClientRect();
        if (box.bottom < bounds.top - 60 || box.top > bounds.bottom + 60) continue;
        var k = slot.getAttribute('data-th');
        if (k != null && busy) return;
        busy++; run(slot, k, slot.getAttribute('data-lt'));
        if (k != null) return;
      }
    }
    function run(slot, k, id) {
      var done = false;
      slot.removeAttribute('data-th'); slot.removeAttribute('data-lt');
      var put = function (src) {
        if (done) return; done = true; busy--;
        if (src && slot.isConnected) { var im = document.createElement('img'); im.alt = ''; im.decoding = 'async'; im.src = src; slot.replaceWith(im); }
        setTimeout(step, 0);
      };
      if (k != null) {
        (root.requestIdleCallback || function (fn) { return setTimeout(fn, 60); })(function () {
          var it = all.filter(function (x) { return x.key === k; })[0], src = '';
          try { src = it ? thumb(T, it) : ''; } catch (e) {}
          put(src);
        }, { timeout: 350 });
      } else {
        setTimeout(function () { put(''); }, 6000);
        try { Promise.resolve(LIB.thumb(id)).then(function (u) { if (u) LIBPIC[id] = u; put(u); }, function () { put(''); }); } catch (e) { put(''); }
      }
    }
    grid.onscroll = step; step();
  }
  function renderIndex(all, grid) {
    var q = ui.q, hit = function (t) { return !q || String(t).toLowerCase().indexOf(q) >= 0; };
    var scroll = grid.scrollTop, host = ui.host, PV = null; try { PV = previewer(host.THREE); } catch (e) {}
    var here = !!(ui.host && ui.host.placeLib);   // My World's island: the library is what goes down here, so its categories come first
    var C = LIB ? (LIB.catalog || {}) : null;
    var own = BP_GROUPS.map(function (g) {
      return { id: 'bp:' + g[0], name: g[1], list: all.filter(function (it) { return it.cat === g[0] && hit(it.name + ' ' + (it.note || '') + ' ' + (it.en || '')); }) };
    }).filter(function (c) { return c.list.length; });
    var lib = LIB_GROUPS.map(function (g) {
      return { id: 'lib:' + g[0], name: g[1], lib: true, list: C ? (C[g[0]] || []).filter(function (x) { return hit(x.name + ' ' + (x.subtitle || '') + ' ' + (x.category || '') + ' ' + x.id); }) : null };
    }).filter(function (c) { return !c.list || c.list.length; });
    var ext = { id: 'ext', name: '外部 3D 模型库', ext: true, list: EXTERNAL_LIBRARIES.filter(function (x) { return hit(x.name + ' ' + x.summary + ' ' + x.details); }) };
    var cats = (here ? lib.concat(own) : own.concat(lib)).concat(ext.list.length ? [ext] : []);
    var cur = cats.filter(function (c) { return c.id === ui.ixc; })[0];
    if (!cur || (q && cur.list && !cur.list.length)) cur = cats.filter(function (c) { return !q || !c.list || c.list.length; })[0] || cats[0];
    ui.ixc = cur ? cur.id : null;
    var h = '<div class="ixc" role="tablist" aria-label="Index 分类">' + cats.map(function (c) {
      return '<button type="button" role="tab" aria-selected="' + (c === cur) + '" data-ixc="' + c.id + '" class="' + (c === cur ? 'on' : '') + '">' + c.name + (c.list ? ' <em>' + c.list.length + '</em>' : '') + '</button>';
    }).join('') + '</div>';
    if (!cur) { grid.innerHTML = h + '<h5>没有找到</h5>'; return; }
    if (cur.ext) {
      grid.innerHTML = h + '<h5 class="ixh">外部 3D 模型库</h5>' + cur.list.map(function (x) {
        return '<button type="button" class="it' + (ui.lib === x.id ? ' sel' : '') + '" data-lib="' + esc(x.id) + '" title="' + esc(x.summary) + '"><i>3D</i><span>' + esc(x.name) + '</span></button>';
      }).join('');
      grid.scrollTop = scroll;
      return;
    }
    if (!cur.lib) {
      h += '<h5 class="ixh">' + (here ? '背包里的物品 · 在 Spatial Home 和圣托里尼里摆放' : '背包里的物品 · 可以直接放出来') + '</h5>' + cur.list.map(function (it) {
        var ok = it.ready !== false, src = ok && PV ? PV.cache[it.key] : '', st = {}; try { st = host.status(it) || {}; } catch (e) {}
        var tip = it.name + (ok ? '' : ' · 未完成') + (it.note ? ' — ' + it.note : '');
        return '<button type="button" class="it' + (ui.sel === it.key ? ' sel' : '') + (ok ? '' : ' off') + '" data-key="' + esc(it.key) + '" title="' + esc(tip) + '">' +
          (src ? '<img alt="" src="' + src + '">' : '<i' + (ok && PV && src === undefined ? ' data-th="' + esc(it.key) + '"' : '') + '>' + pix(it) + '</i>') + '<span>' + esc(it.name) + '</span>' +
          (st.badge ? '<b class="' + st.cls + '">' + esc(st.badge) + '</b>' : '') + '</button>';
      }).join('');
      grid.innerHTML = h; grid.scrollTop = scroll; ixFill(grid);
      return;
    }
    if (!LIB) {   // the library is read only when one of its categories is opened
      h += '<h5 class="ixh ixnote">正在读取 My World 3D 库…</h5>';
      grid.innerHTML = h; grid.scrollTop = 0;
      lib3d().then(function (L) {
        if (!ui || ui.cat !== 'index' || ui.el.hidden) return;
        if (L) render(); else { var n = grid.querySelector('.ixnote'); if (n) n.textContent = '这个页面里没有 My World 的 3D 库（在 Minest 里打开背包才会列出）。'; }
      });
      return;
    }
    h += '<h5 class="ixh">My World 3D 库 · ' + (here ? '点一件，再点「放到岛上」' : '在 My World 的「建造」里摆放') + '</h5>' + cur.list.map(function (x) {
      var src = libPic(x.id), tip = x.name + (x.subtitle || x.category ? ' — ' + (x.subtitle || x.category) : '');
      return '<button type="button" class="it' + (ui.lib === x.id ? ' sel' : '') + '" data-lib="' + esc(x.id) + '" title="' + esc(tip) + '">' +
        (src ? '<img alt="" decoding="async" src="' + src + '">' : '<i' + (LIB.thumb ? ' data-lt="' + esc(x.id) + '"' : '') + ' class="ixw">·</i>') + '<span>' + esc(x.name) + '</span></button>';
    }).join('');
    grid.innerHTML = h; grid.scrollTop = scroll; ixFill(grid);
  }
  function libPreview(pv) {
    var a = null, id = ui.lib;
    if (id === 'source:polyfork') {
      var source = EXTERNAL_LIBRARIES[0];
      pv.innerHTML = '<div class="ixpic source-mark" aria-hidden="true">POLYFORK · 3D</div><h4>' + esc(source.name) + '</h4><p>' + esc(source.summary) + '</p><dl><dt>主题</dt><dd>村庄、城市、太空基地套件</dd><dt>编辑</dt><dd>颜色、比例与部件细节</dd><dt>授权</dt><dd>以模型页面说明为准</dd></dl><div class="acts"><button type="button" class="pri" data-bp="open-polyfork">打开 Polyfork ↗</button></div>';
      return;
    }
    try { a = (LIB.info && LIB.info(id)) || null; } catch (e) {}
    var C = LIB.catalog || {}, kind = (LIB.kindOf ? LIB.kindOf(id) : ''), row = null;
    LIB_GROUPS.some(function (g) { row = (C[g[0]] || []).filter(function (x) { return x.id === id; })[0]; return !!row; });
    row = row || a || { id: id, name: id };
    var names = { building: '建筑', object: '物件', diorama: '室内', world: '世界', subisland: '小岛', center: '中心岛样式' };
    var grp = ''; LIB_GROUPS.some(function (g) { if ((C[g[0]] || []).some(function (x) { return x.id === id; })) { grp = g[0]; return true; } return false; });
    var here = !!(ui.host && ui.host.placeLib), canPut = here && (grp === 'building' || grp === 'object' || grp === 'diorama');
    var put = canPut ? '<div class="acts"><button type="button" class="pri" data-bp="libplace">放到岛上</button></div>' : '';
    pv.innerHTML = '<div class="ixpic" aria-hidden="true">…</div><h4>' + esc(row.name) + '</h4>' + put + '<dl><dt>类型</dt><dd>' + esc(names[kind] || names[grp] || kind || '') + '</dd>' +
      (row.subtitle ? '<dt>说明</dt><dd>' + esc(row.subtitle) + '</dd>' : '') + (row.category ? '<dt>分类</dt><dd>' + esc(row.category) + '</dd>' : '') +
      '<dt>编号</dt><dd>' + esc(id) + '</dd><dt>状态</dt><dd>' + (canPut ? '已上线 · 可以放到这座岛上' : here ? '已上线 · 岛的外观，在 Island Gallery 里选用' : '已上线 · 在 My World 的「建造」里摆放') + '</dd></dl>';
    if (LIB.thumb) LIB.thumb(id).then(function (src) { var pic = pv.querySelector('.ixpic'); if (pic && src && ui.lib === id) pic.outerHTML = '<img class="ixpic" alt="' + esc(row.name) + '" src="' + src + '">'; else if (pic) pic.textContent = ''; }, function () {});
  }
  /* 技能卡: the School City's skill cards (school-city/?cards=1, little-city/src/app/cards-page.ts) — the learner kept with
     the account (tools/city-mode/city-mode.js answers its frame). A card's 去学 / 练习 closes the backpack and opens the
     School City at that skill (window.MinestSchoolCity, in the main pages). */
  function skillCards(grid) {
    if (grid.querySelector('iframe.skf')) return;
    var http = /^https?:$/.test(location.protocol), lang = 'zh';
    try { if (localStorage.getItem('minest.city.lang') === 'en') lang = 'en'; } catch (e) {}
    var url = (http ? new URL('school-city/index.html', location.href).href : 'https://minest-app.vercel.app/school-city/index.html') + '?cards=1&lang=' + lang;
    grid.innerHTML = '<iframe class="skf" title="技能卡 · Skill Cards" src="' + esc(url) + '"></iframe>';
  }
  if (root.addEventListener) root.addEventListener('message', function (e) {
    var m = e.data, f = ui && ui.el.querySelector('iframe.skf');
    if (!m || m.type !== 'minest-school' || m.op !== 'open' || !f || e.source !== f.contentWindow) return;
    var go = root.MinestSchoolCity, id = String(m.skill || ''); if (!/^[\w-]{1,80}$/.test(id)) return;
    if (go) { close(false); go.open(id); } else f.src = f.src.replace('cards=1', 'skill=' + id);   // a page without the School City's entry: it opens here
  });
  function render() {
    var all = items(), host = ui.host, p = pref(), queue = [], grid = ui.el.querySelector('.grid'), scroll = grid.scrollTop;
    ui.el.querySelector('.tabs').innerHTML = CATS.map(function (c) { return '<button type="button" data-cat="' + c[0] + '" class="' + (ui.cat === c[0] ? 'on' : '') + '" title="' + c[2] + '">' + c[1] + '</button>'; }).join('');
    grid.classList.toggle('ixg', ui.cat === 'index');
    var sk = ui.cat === 'skills'; grid.classList.toggle('skg', sk); ui.el.querySelector('.inside').classList.toggle('sk', sk);
    if (sk) { skillCards(grid); hotbar(host); return; }
    if (ui.cat === 'index') { renderIndex(all, grid); preview(); hotbar(host); return; }
    var list = all.filter(function (it) { return ui.cat === 'all' || (ui.cat === 'fav' ? p.fav.indexOf(it.key) >= 0 : it.cat === ui.cat); })
      .filter(function (it) { return !ui.q || (it.name + ' ' + (it.note || '') + ' ' + (it.en || '')).toLowerCase().indexOf(ui.q) >= 0; });
    var T = host.THREE, h = '';
    if (ui.cat === 'all' && !ui.q && p.recent.length) {
      var rec = p.recent.map(function (k) { return all.filter(function (x) { return x.key === k; })[0]; }).filter(Boolean).slice(0, 6);
      if (rec.length) h += '<h5>最近使用</h5>' + rec.map(card).join('') + '<h5>全部物品</h5>';
    }
    h += list.map(card).join('') || '<h5>' + (ui.cat === 'creations' ? '还没有 Type Workshop 作品 — 在工坊里做一个，它就会出现在这里' : (ui.cat === 'fav' ? '在物品详情里点 ☆ 收藏，常用的会放进快捷栏' : '没有找到')) + '</h5>';
    grid.innerHTML = h; grid.scrollTop = scroll;
    function card(it) {
      var st = host.status(it), P = previewer(T), src = it.ready === false ? '' : P.cache[it.key];   // a machine not built yet has no model to show
      if (src === undefined) queue.push(it);
      return '<button type="button" class="it' + (ui.sel === it.key ? ' sel' : '') + (it.ready === false ? ' off' : '') + '" data-key="' + esc(it.key) + '">' +
        (src ? '<img alt="" src="' + src + '">' : '<i data-th="' + esc(it.key) + '">' + pix(it) + '</i>') + '<span>' + esc(it.name) + '</span>' +
        (st.badge ? '<b class="' + st.cls + '">' + esc(st.badge) + '</b>' : '') + '</button>';
    }
    // Only visible slots need thumbnails. One idle task at a time leaves taps and scrolls responsive.
    var gen = (ui.gen = (ui.gen || 0) + 1), pending = false;
    function schedule() {
      if (pending || !queue.length || ui.gen !== gen || ui.el.hidden) return;
      pending = true;
      (root.requestIdleCallback || function (fn) { return setTimeout(fn, 60); })(fill, { timeout: 350 });
    }
    function fill() {
      pending = false;
      if (!ui || ui.gen !== gen || ui.el.hidden) return;
      var bounds = grid.getBoundingClientRect(), found = -1, slot;
      for (var i = 0; i < queue.length; i++) {
        var slots = grid.querySelectorAll('[data-th]');
        for (var j = 0; j < slots.length; j++) if (slots[j].getAttribute('data-th') === queue[i].key) {
          var box = slots[j].getBoundingClientRect();
          if (box.bottom >= bounds.top - 60 && box.top <= bounds.bottom + 60) { found = i; slot = slots[j]; }
          break;
        }
        if (found >= 0) break;
      }
      if (found < 0) return;
      var it = queue.splice(found, 1)[0], src = thumb(T, it);
      if (src && slot && slot.isConnected) { var im = document.createElement('img'); im.alt = ''; im.src = src; slot.replaceWith(im); }
      schedule();
    }
    grid.onscroll = schedule; schedule();
    preview();
    hotbar(host);
  }
  function selected() { var k = ui.sel; return k ? items().filter(function (x) { return x.key === k; })[0] : null; }
  function preview() {
    var pv = ui.el.querySelector('.pv'), it = selected(), host = ui.host, T = host.THREE;
    cancelAnimationFrame(ui.raf); ui.raf = 0;
    if (ui.cat === 'index' && ui.lib && (LIB || ui.lib === 'source:polyfork')) return libPreview(pv);
    if (!it) { pv.innerHTML = '<p style="margin-top:20px">选一件物品：看它的 3D 模型、尺寸和放置要求，然后一键放进世界。</p><p>桌面：R 旋转 · ←→↑↓ 微调 · Enter 放好 · Esc 取消</p>'; return; }
    var st = host.status(it), PLACE = { floor: '地面 / 展台 / 室外', wall: '墙面', surface: '桌面 / 柜面 / 货架 / 展台' };
    var kindName = { template: '模板 · 可以放多个', owned: '实体作品 · 只有一件', function: '功能物件 · 放好后可进入功能' }[it.kind];
    var h = '<canvas width="480" height="400" aria-label="3D 预览，拖动旋转"></canvas><h4>' + esc(it.name) + '</h4><dl><dt>类型</dt><dd>' + kindName + '</dd><dt>放置</dt><dd>' + PLACE[it.place || 'surface'] + '</dd>' +
      (it.size ? '<dt>尺寸</dt><dd>' + it.size.map(function (n) { return n.toFixed(2); }).join(' × ') + ' m</dd>' : '') + '<dt>说明</dt><dd>' + esc(it.note || '') + '</dd><dt>状态</dt><dd>' + esc(st.text) + '</dd></dl>';
    var acts = [];
    if (it.ready === false) acts.push('<button type="button" disabled>还没有做</button>');
    else {
      if (it.kind === 'template') acts.push('<button type="button" class="pri" data-bp="place">放一个</button>');
      else if (st.home) acts.push('<button type="button" disabled>在 Spatial Home 里使用</button>');
      else if (st.placed) acts.push('<button type="button" class="pri" data-bp="move">移动</button><button type="button" data-bp="stash">收回背包</button>');
      else acts.push('<button type="button" class="pri" data-bp="place">放出来</button>');
      if (it.spec && it.spec.kind === 'machine') acts.push('<button type="button" data-bp="load">装载 List…</button>');
    }
    acts.push('<button type="button" data-bp="fav">' + (isFav(it.key) ? '★ 已收藏' : '☆ 收藏') + '</button>');
    pv.innerHTML = h + '<div class="acts">' + acts.join('') + '</div><div class="lists" hidden></div>';
    /* the turning model */
    var cv = pv.querySelector('canvas'), g2 = cv.getContext('2d'), P = previewer(T), obj = null;
    try { if (it.ready !== false) { obj = objFor(T, it); frameOn(P, T, obj); } } catch (e) {}
    var spin = 0, last = performance.now(), rendered = 0;
    cv.onpointerdown = function (e) { ui.drag = { x: e.clientX, s: spin }; try { cv.setPointerCapture(e.pointerId); } catch (er) {} };
    cv.onpointermove = function (e) { if (ui.drag) spin = ui.drag.s + (e.clientX - ui.drag.x) * 0.012; };
    cv.onpointerup = cv.onpointercancel = function () { ui.drag = null; };
    (function loop(now) {
      if (!ui || ui.el.hidden || !cv.isConnected) return;
      if (!ui.drag) spin += (now - last) / 1000 * 0.6; last = now;
      if (obj && now - rendered >= 50) { rendered = now; if (P.holder.children[0] !== obj) frameOn(P, T, obj); P.holder.rotation.y = spin; P.R.render(P.S, P.C); g2.clearRect(0, 0, cv.width, cv.height); var side = Math.min(cv.width, cv.height); g2.drawImage(P.cv, (cv.width - side) / 2, (cv.height - side) / 2, side, side); }
      ui.raf = requestAnimationFrame(loop);
    })(last);
  }
  function onClick(e) {
    var b = e.target.closest('button'); if (!b || !ui) return;
    var host = ui.host;
    if (b.dataset.ixc) { ui.ixc = b.dataset.ixc; ui.el.querySelector('.grid').scrollTop = 0; render(); return; }
    if (b.dataset.cat) { ui.cat = b.dataset.cat; render(); return; }
    if (b.dataset.key) { ui.sel = b.dataset.key; ui.lib = null; render(); return; }
    if (b.dataset.lib) { ui.lib = b.dataset.lib; ui.sel = null; render(); return; }
    var a = b.dataset.bp, it = selected();
    if (a === 'close') { close(); return; }
    if (a === 'libplace') { if (host.placeLib && ui.lib && host.placeLib(ui.lib) !== false) close(true); return; }
    if (a === 'open-polyfork') { root.open(EXTERNAL_LIBRARIES[0].url, '_blank', 'noopener,noreferrer'); return; }
    if (!it) return;
    if (a === 'fav') { var on = toggleFav(it.key); host.toast(on ? '★ 加入收藏夹和快捷栏' : '已从收藏夹拿出'); render(); return; }
    if (a === 'place' || a === 'move') { touch(it.key); close(true); host.place(it, a === 'move'); return; }
    if (a === 'stash') { host.stash(it); render(); return; }
    if (a === 'load') {
      var box = ui.el.querySelector('.lists'), L = lists().filter(function (l) { var b = host.listBoard && host.listBoard(); return !b || l.bid === b; });
      box.hidden = !box.hidden; if (box.hidden) return;
      var M = machines().filter(function (m) { return 'mc:' + m.id === it.key; })[0], cap = machineCap(M && M.id);
      box.innerHTML = L.length ? L.map(function (l, i) { return '<button type="button" data-list="' + i + '">' + esc(l.title) + ' <small>· ' + l.n + ' 张 · ' + esc(l.board) + (cap && l.n > cap ? ' · 一页 ' + cap + ' 张，共 ' + Math.ceil(l.n / cap) + ' 页' : '') + '</small></button>'; }).join('') : '<p>看板上还没有可以装载的 List</p>';
      box.onclick = function (ev) { var q = ev.target.closest('[data-list]'); if (!q) return; var l = L[+q.dataset.list]; touch(it.key); close(true); host.place(Object.assign({}, it, { spec: { kind: 'machine', mx: { type: M.id, bid: l.bid, list: l.id, title: l.title } }, name: it.name + ' · ' + l.title }), false); };
    }
  }
  function machineCap(id) { try { var P = HW().MinestMachines.pure, k = { carousel: 'CAR', rolodex: 'ROL', flip: 'FLP', paternoster: 'PAT' }[id], o = k && P[k]; return o && (o.cap || o.slots || o.cards) || null; } catch (e) { return null; } }
  /* the hotbar: favorites, one tap = quick place */
  function hotbar(host) {
    var hb = document.getElementById('mn-hotbar');
    if (!hb) { hb = document.createElement('div'); hb.id = 'mn-hotbar'; hb.setAttribute('aria-label', '快捷栏'); document.body.appendChild(hb); hb.addEventListener('click', function (e) { var b = e.target.closest('[data-key]'); if (!b || !hb._host) return; var it = catalog(hb._host).filter(function (x) { return x.key === b.dataset.key; })[0]; if (!it) return; touch(it.key); hb._host.place(it, !!hb._host.status(it).placed); }); }
    hb._host = host; css();
    var p = pref(), all = catalog(host), favs = p.fav.map(function (k) { return all.filter(function (x) { return x.key === k; })[0]; }).filter(Boolean).slice(0, 9);
    hb.innerHTML = favs.map(function (it) { var src = previewer(host.THREE).cache[it.key] || (favs.length <= 9 ? thumb(host.THREE, it) : ''); return '<button type="button" data-key="' + esc(it.key) + '" title="' + esc(it.name) + '">' + (src ? '<img alt="" src="' + src + '">' : '<i>' + it.icon + '</i>') + '</button>'; }).join('');
    hb.hidden = !favs.length || !host.hotbarVisible();
  }

  /* ================================================================ one owned thing, one place — across Spatial Home and My World
     'bp:owned:<key>' = { w: 'home', env, uid } | { w: 'oia', bid, id } | null. Placing somewhere sets it; whoever finds a copy
     that is not the registered one drops it (lazily, the next time that place is drawn). */
  function ownedKey(ref) { return ref && ref.work ? 'work:' + ref.work : (ref && ref.sid ? 'thing:' + ref.sid : (ref && ref.dw ? 'dw:' + ref.dw : null)); }
  var owned = {
    get: function (ref) { var k = ownedKey(ref); return k ? store.get('bp:owned:' + k) : null; },
    set: function (ref, where) { var k = ownedKey(ref); if (k) store.set('bp:owned:' + k, Object.assign({ t: Date.now() }, where)); },
    clear: function (ref) { var k = ownedKey(ref); if (k) store.set('bp:owned:' + k, null); },
    /* take it out of every Spatial Home layout except (env, uid) */
    dropFromHome: function (ref, keepEnv, keepUid) {
      var item = ownedKey(ref); if (!item) return;
      var prefix = 'bp:home:', localPrefix = 'minest.' + prefix, keys = new Set(), K = KN();
      try { if (K && K.keys) K.keys(prefix).forEach(function (k) { keys.add(k); }); } catch (e) {}
      try {
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (k && k.indexOf(localPrefix) === 0) keys.add(k.slice('minest.'.length));
        }
      } catch (e) {}
      keys.forEach(function (key) {
        var L = store.get(key); if (!L || !Array.isArray(L.extras)) return;
        var n = L.extras.length; L.extras = L.extras.filter(function (e) { return !(e.ref && ownedKey(e.ref) === item && !(key === prefix + keepEnv && e.uid === keepUid)); });
        if (L.extras.length !== n) store.set(key, L);
      });
    }
  };

  /* ================================================================ My World (Santorini): the same backpack, the exhibition engine's way
     Things go in as displays on the island record (undo, save and sync are the island's own). Works, things and furniture are
     a display kind 'bp' drawn with the backpack's models; machines are the engine's own 'machine' displays. */
  var OIA_SCALE = 2.0;                                               // backpack models are in metres; the island's cells are ~0.5 m
  var MSIZE = { carousel: { w: 1, d: 1, h: 3 }, rolodex: { w: 1, d: 1, h: 1 }, flip: { w: 1, d: 1, h: 1 }, paternoster: { w: 1, d: 1, h: 3 } };
  function VDm() { var W = HW(); return W.MinestVoxelDisplays || null; }
  function oiaCtx() { var W = HW(); return W.MinestOiaVD && W.MinestOiaVD.ctx ? W.MinestOiaVD.ctx() : null; }
  function oiaOpen() { var W = HW(); return !!(W.MinestOia && W.MinestOia.isOpen && W.MinestOia.isOpen()); }
  function registerKind() {
    var VD = VDm(); if (!VD || !VD.KINDS || !VD.ext || VD.ext.bp) return !!(VD && VD.ext && VD.ext.bp);
    VD.KINDS.bp = { name: '背包物品', en: 'From the backpack', icon: '🎒', surface: 'machine', custom: true, w: 1, d: 1, h: 1, why: '', slots: [], boxes: [] };
    VD.ext.bp = {
      build: function (d, grp) {
        var spec = d.tx && d.tx.bp; if (!spec) return;
        if (spec.ref) { var o = owned.get(spec.ref); if (o && !(o.w === 'oia' && o.id === d.id)) { setTimeout(function () { var c = oiaCtx(); if (c) try { c.commit(function (next) { next.displays = next.displays.filter(function (q) { return q.id !== d.id; }); }); } catch (e) {} }, 0); return; } }
        var T = root.THREE, m = model(T, spec), g = m.group; g.scale.setScalar(OIA_SCALE); grp.add(g);
      },
      sig: function (d) { var spec = d.tx && d.tx.bp; return JSON.stringify(spec || {}) + (spec && spec.ref ? JSON.stringify(owned.get(spec.ref)) : ''); },
      open: function (d, ctx) { ctx.setSel(d.id); ctx.refresh(); var W = HW(); try { if (W.MinestOiaConsole) W.MinestOiaConsole.open('disp'); } catch (e) {} },
      panel: function (d) { var spec = d.tx && d.tx.bp || {}; return '<div class="obld-sub">🎒 ' + esc(spec.title || '背包物品') + (spec.ref ? ' · 只有一件' : '') + '</div><div class="obld-actions">' + (spec.kind === 'dw' ? '<button type="button" class="obld-btn pri" data-vd="bp:play">▶ 走进体验</button>' : '') + '<button type="button" class="obld-btn" data-vd="bp:stash">🎒 收回背包</button><button type="button" class="obld-btn" data-vd="bp:open">打开背包</button></div>'; },
      entry: function () { return '<div class="tw-entry"><button type="button" class="obld-btn pri" data-vd="bp:open">🎒 魔法背包</button><small>作品、陈列装置、收藏 · 和 Spatial Home 用同一个背包</small></div>'; },
      act: function (ctx, name, arg, d) {
        if (name === 'open') return openInWorld();
        if (name === 'play' && d) { var sp = d.tx && d.tx.bp; if (sp && sp.ref && sp.ref.dw) return playDream(sp.ref.dw); }
        if (name === 'stash' && d) { var spec = d.tx && d.tx.bp; ctx.commit(function (next) { next.displays = next.displays.filter(function (q) { return q.id !== d.id; }); }); if (spec && spec.ref) owned.clear(spec.ref); ctx.setSel(null); ctx.refresh(); ctx.toast('🎒 收回背包了 · 原来的作品和 List 都没有改动'); }
      }
    };
    return true;
  }
  var oiaHost = {
    THREE: root.THREE, reduced: function () { try { return root.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } },
    toast: function (m) { var c = oiaCtx(); if (c) c.toast(m); },
    hotbarVisible: function () { return false; }, functionObjects: function () { return []; }, world: 'oia',
    listBoard: function () { var c = oiaCtx(); return c ? c.host.boardId() : null; },
    status: function (it) {
      var c = oiaCtx(), ds = c ? VDm()._.list(c.host) : [];
      if (it.kind === 'function') return { badge: '', cls: 'bag', text: '功能物件在 Spatial Home 里使用', placed: false, home: true };
      if (it.kind === 'owned') { var o = owned.get(it.ref); if (!o) return { badge: '', text: '在背包里', placed: false }; var here = o.w === 'oia' && c && o.bid === c.host.boardId(); return { badge: here ? '摆放中' : '别处', text: o.w === 'oia' ? (here ? '摆在这座岛上' : '摆在 My World 的另一座岛（放到这里会移过来）') : '摆在 Spatial Home（放到这里会移过来，不会多出一件）', placed: here }; }
      var n = ds.filter(function (d) { return it.spec && ((it.spec.kind === 'machine' && d.kind === 'machine' && d.mx && d.mx.type === it.spec.mx.type) || (d.kind === 'bp' && d.tx && d.tx.bp && d.tx.bp.kind === it.spec.kind)); }).length;
      return { badge: n ? '×' + n : '', cls: 'tpl', text: n ? '这座岛上放了 ' + n + ' 个 · 模板，可以再放' : '模板，可以放多个', placed: false };
    },
    place: function (it) {
      var c = oiaCtx(), VD = VDm(); if (!c || !VD) return;
      if (it.kind === 'function') return c.toast('功能物件在 Spatial Home 里使用');
      var U = VD._, host = c.host, v = host.view(), spec = JSON.parse(JSON.stringify(it.spec)), d;
      if (it.kind === 'owned') { var o = owned.get(it.ref); if (o && o.w === 'oia' && o.bid === host.boardId()) { c.setSel(o.id); c.refresh(); return c.toast('它已经在这座岛上了 · 选中了，可以在控制台里移动'); } }
      if (spec.kind === 'machine') {
        if (!spec.mx.list) return c.toast('先在背包里给它装载一个 List');
        if (spec.mx.bid !== host.boardId()) return c.toast('这里的装置只能装这座岛看板上的 List');
        var sz = MSIZE[spec.mx.type] || { w: 1, d: 1, h: 1 };
        d = { id: U.uid('m'), kind: 'machine', x: v.x, z: v.z, y: 0, rot: U.rotToward(-v.fx, -v.fz), it: [], w: sz.w, d: sz.d, h: sz.h, label: spec.mx.title || '', mx: { type: spec.mx.type, list: spec.mx.list, auto: true } };
      } else {
        var m = model(root.THREE, spec), hb = m.hb;
        d = { id: U.uid('b'), kind: 'bp', x: v.x, z: v.z, y: 0, rot: U.rotToward(-v.fx, -v.fz), it: [], w: Math.max(1, Math.ceil(hb[0] * OIA_SCALE)), d: Math.max(1, Math.ceil(hb[2] * OIA_SCALE)), h: Math.max(1, Math.ceil(hb[1] * OIA_SCALE)), label: spec.title || it.name, tx: { bp: spec } };
      }
      U.snap(d); var st = U.near(host, d, U.list(host), v.y, 12, true);
      if (!st.ok) return c.toast('你面前没有放得下的地方：' + st.why);
      if (it.kind === 'owned') { owned.set(it.ref, { w: 'oia', bid: host.boardId(), id: d.id }); owned.dropFromHome(it.ref, null, null); }   // registered first: drawing it checks the register
      c.commit(function (next) { next.displays.push(d); });
      c.setSel(d.id); c.refresh(); c.toast(it.name + ' 放好了 · 选中后可以在控制台里移动、转向，↶ 可撤销');
    },
    stash: function (it) {
      var c = oiaCtx(); if (!c || !it.ref) return; var o = owned.get(it.ref);
      if (o && o.w === 'oia' && o.bid === c.host.boardId()) { c.commit(function (next) { next.displays = next.displays.filter(function (q) { return q.id !== o.id; }); }); owned.clear(it.ref); c.refresh(); c.toast('🎒 收回背包了'); }
      else if (o && o.w === 'home') { owned.dropFromHome(it.ref, null, null); owned.clear(it.ref); c.toast('🎒 从 Spatial Home 收回背包了'); }
      else if (o) { owned.clear(it.ref); c.toast('🎒 收回背包了（那座岛下次打开时会把它拿走）'); }
    }
  };
  setTimeout(registerKind, 0); if (root.addEventListener) root.addEventListener('load', registerKind);
  function openInWorld() {
    if (root.Minest3D) return root.Minest3D.backpack().then(showWorldBackpack).catch(root.Minest3D.error);
    return showWorldBackpack();
  }
  function showWorldBackpack() { if (!registerKind()) return; oiaHost.THREE = root.THREE; open(oiaHost); }
  /* the entry in Santorini: a 🎒 in the console header, next to its other buttons */
  setInterval(function () {
    if (!oiaOpen()) return; registerKind();
    var head = HW().document.querySelector('#oia-console header'); if (!head || head.querySelector('.bp-oia')) return;
    var b = HW().document.createElement('button'); b.type = 'button'; b.className = 'oia82-p bp-oia'; b.textContent = '🎒 背包'; b.title = '魔法背包 · 和 Spatial Home 用同一个';
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); openInWorld(); });
    head.insertBefore(b, head.children[1] || null);
  }, 700);

  root.MinestBackpack = { VERSION: VERSION, playDream: playDream, dreamWorks: dreamWorks, open: open, close: close, isOpen: isOpen, catalog: catalog, model: model, operate: operate, store: store, pref: pref, lists: lists, works: works, hotbar: hotbar, thumb: thumb, thingPic: thingPic, owned: owned, ownedKey: ownedKey, openInWorld: openInWorld, registerKind: registerKind };
})(window);
