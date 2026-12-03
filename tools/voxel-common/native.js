/* MinestVoxelNative: the engine worlds (Bibury, Downton, Neuschwanstein, Venice, Hallstatt) inside My World, not in an iframe.
   Source: tools/voxel-common/native.js; tools/voxel-common/patch_lib.py puts it into the pages (the mn-vw-run block).
   Each world is registered by its own patch (tools/voxel-<id>/patch_<id>.py) with its sources as inert text (mn-<p>-world, mn-<p>-src),
   its scoped CSS and its markup. The sources run on the first open, in a sandbox: they get their own `window`, `document` and
   `location`, so the engine and the shared console (ui/voxel-shell.js, the building editor included) keep their ids, listeners and
   globals to themselves:
   - document.getElementById / querySelector look only inside the world's root; document.body is the root; ids carry the prefix;
   - window / document listeners only fire while the world is open; writes to `window` stay in the sandbox, reads of Minest* / __*
     names that are not the sandbox's are hidden (My World's own modules cannot be reached by mistake);
   - window.parent.postMessage (the console's 返回 / 一键世界 / 体素世界 / 动态呈现) is answered here;
   - closed: the render loop idles (window.__voxelPaused), nothing is disposed, so the next open is instant and memory stays flat.
   My World binds each world through window.__vwBind(id) (building door, Dollhouse, rooms, back to the doorstep). */
(function () {
  'use strict';
  if (window.MinestVoxelNative) return;
  var ALLOW = /^(MinestSfx|MinestWX|MinestLang)$/;
  var API = {}, KIND = {}, PAGES = {};
  function txt(id) { var t = document.getElementById(id); return t ? t.textContent : ''; }
  function parts(s) {   // "/*@@ name.js */" separated files of one inert block
    var out = [], re = /^\/\*@@ (\S+) \*\/$/gm, m, prev = null;
    while ((m = re.exec(s))) { if (prev) out.push([prev[1], s.slice(prev[2], m.index)]); prev = [m[0], m[1], m.index + m[0].length]; }
    if (prev) out.push([prev[1], s.slice(prev[2])]);
    return out;
  }
  function esc(x) { return String(x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function register(cfg) {
    PAGES[cfg.page] = cfg.id;
    var P = cfg.p, ID = cfg.id, st = { on: false }, ns = Object.create(null), listeners = [];
    var root = null, started = false, H = null, near = null, enterBtn = null, choose = null, pill = null, LINK = null, pendingAt = null, search = '', amb = null, wxOff = null, wld = null, booted = false;
    ns.__voxelPaused = true;

    // ---- the sandbox
    function gate(target) {
      return function (type, fn, o) {
        if (!fn) return;
        var w = function (e) { if (st.on) return typeof fn === 'function' ? fn.call(this, e) : fn.handleEvent(e); };
        listeners.push([target, type, fn, w, o]); target.addEventListener(type, w, o);
      };
    }
    function ungate(target) {
      return function (type, fn, o) {
        for (var i = listeners.length - 1; i >= 0; i--) { var l = listeners[i]; if (l[0] === target && l[1] === type && l[2] === fn) { target.removeEventListener(type, l[3], o); listeners.splice(i, 1); return; } }
      };
    }
    var addWin = gate(window), delWin = ungate(window), addDoc = gate(document), delDoc = ungate(document);
    var fakeParent = { postMessage: function (m) { message(m); } };
    var WIN = new Proxy(window, {
      get: function (t, k) {
        if (typeof k === 'symbol') return t[k];
        if (k in ns) return ns[k];
        if (k === 'window' || k === 'self' || k === 'globalThis') return WIN;
        if (k === 'document') return DOC;
        if (k === 'parent' || k === 'top') return fakeParent;
        if (k === 'addEventListener') return addWin;
        if (k === 'removeEventListener') return delWin;
        if (/^(Minest|__)/.test(k) && !ALLOW.test(k)) return undefined;
        var v = t[k]; return typeof v === 'function' && !/^[A-Z]/.test(k) ? v.bind(t) : v;
      },
      set: function (t, k, v) { ns[k] = v; if (hold.f) hold.f(k, v); return true; },
      has: function (t, k) { return k in ns || k in t; },
      deleteProperty: function (t, k) { delete ns[k]; return true; }
    });
    function byId(id) {
      if (!root) return null; id = String(id);
      if (id === root.id) return root;
      return root.querySelector('#' + CSS.escape(P + '-' + id)) || root.querySelector('#' + CSS.escape(id));
    }
    var me = { getAttribute: function (n) { return n === 'data-world' ? ID : n === 'data-name' ? cfg.name : n === 'data-title' ? cfg.name : null; } };
    var DOC = new Proxy(document, {
      get: function (t, k) {
        if (typeof k === 'symbol') return t[k];
        if (k === 'getElementById') return byId;
        if (k === 'querySelector') return function (s) { return root.querySelector(s); };
        if (k === 'querySelectorAll') return function (s) { return root.querySelectorAll(s); };
        if (k === 'body') return root;
        if (k === 'currentScript') return me;
        if (k === 'addEventListener') return addDoc;
        if (k === 'removeEventListener') return delDoc;
        var v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
      },
      set: function (t, k, v) { t[k] = v; return true; }
    });
    var LOC = new Proxy(location, {
      get: function (t, k) { if (k === 'search') return search; if (k === 'hash') return ''; var v = t[k]; return typeof v === 'function' ? v.bind(t) : v; }
    });
    var hold = { f: null };
    function run(codes, name) {   // the sources as ONE function: bare names they set on `window` (HallstattModels, MinestRun ...) are locals of it
      var names = {}, all = codes.join(';\n');
      all.replace(/\b(?:root|window|self)\.([A-Za-z_$][\w$]*)\s*=(?!=)/g, function (m, n) { names[n] = 1; return m; });
      Object.keys(ns).forEach(function (n) { if (/^[A-Za-z_$][\w$]*$/.test(n)) names[n] = 1; });
      var list = Object.keys(names), head = list.length ? 'var ' + list.map(function (n) { return n + ' = __vwns.' + n; }).join(', ') + ';\n' : '';
      head += '__vwh.f = function (k, v) { switch (k) {' + list.map(function (n) { return ' case "' + n + '": ' + n + ' = v; break;'; }).join('') + ' } };\n';
      var f = new Function('document', 'window', 'location', 'self', '__vwns', '__vwh', head + all + '\n//# sourceURL=minest-vw-' + P + '-' + name);
      return f(DOC, WIN, LOC, WIN, ns, hold);
    }
    function srcs(id) { return parts(txt(id)).map(function (p) { return p[1]; }); }

    // ---- the world (shared with My World: its building registry, the shell's building editor)
    function world() {
      if (wld) return wld;
      if (!ns[cfg.wglob]) run(srcs('mn-' + P + '-world'), 'world.js');
      wld = ns[cfg.wglob].create(cfg.seed); ns[cfg.wkey] = wld; return wld;
    }
    function shellSource() {   // the shared console, with this world's prefix on its ids and classes
      var s = txt('mn-vw-shell');
      s = s.split('oia-root').join(P + '-root');
      s = s.replace(/(^|[^\w-])oia-(?=[a-z'])/g, '$1' + P + '-oia-');
      s = s.replace(/id="(run-[a-z]+)"/g, 'id="' + P + '-$1"').replace(/\.id = 'run-card'/g, ".id = '" + P + "-run-card'");
      s = s.replace(/\.id\s*===?\s*'(gl|mm)'/g, ".id === '" + P + "-$1'");
      return s;
    }

    // ---- My World's side
    function bName(b) { return (H && H.label && H.label(b.id)) || b.name || '建筑'; }
    function toast(t) { try { if (window.toast) window.toast(t); } catch (e) {} }
    function sound(on) {
      if (!window.MinestSfx) return;
      if (!on) { if (amb) { amb.stop(); amb = null; } if (wxOff) { wxOff(); wxOff = null; } return; }
      amb = MinestSfx.loop('outdoor'); var s = window.MinestWX ? MinestWX.state() : null; amb.set(.6, s);
      if (window.MinestWX) wxOff = MinestWX.on(function (s2) { if (amb) amb.set(.6, s2); });
    }
    function eng() { return ns.__voxel || null; }
    function placeAt() {
      var sa = eng(); if (!pendingAt || !sa || !sa.player) return false; var a = pendingAt; pendingAt = null;
      sa.player.pos.set(a.x, a.y, a.z); sa.player.yaw = a.yaw || 0; sa.player.pitch = 0; if (sa.player.vel) sa.player.vel.set(0, 0, 0); if (sa.setMode) sa.setMode('walk', true); return true;
    }
    function at() { var sa = eng(), p = sa.player.pos, b = near, cx = (b.x0 + b.x1 + 1) / 2, cz = (b.z0 + b.z1 + 1) / 2; return { x: p.x, y: p.y, z: p.z, yaw: Math.atan2(-(p.x - cx), -(p.z - cz)) }; }
    var tick = null, linkTimer = null;   // timers run only while the world is open (tick) or linked from a building (linkTimer)
    function doorTick() {   // the door you are standing at
      if (!st.on || !enterBtn) return; var sa = eng(), E = ns.MinestOiaEditor; if (!sa || !sa.player || !sa.world) return;
      var p = sa.player.pos, best = null, bd = 2.8;
      if (H && H.key() && !(E && E.active) && sa.S.mode !== 'tour') (sa.world.buildings || []).forEach(function (b) {
        if (!b.enter || !b.door || b.gone) return; var d = Math.hypot(p.x - (b.door[0] + 0.5), p.z - (b.door[2] + 0.5)); if (d < bd && Math.abs(p.y - b.door[1]) < 3.5) { bd = d; best = b; }
      });
      if (best !== near && choose) choose.hidden = true;
      near = best; enterBtn.hidden = !best || !choose.hidden; if (best) { var t = '🚪 ' + bName(best); if (enterBtn.textContent !== t) enterBtn.textContent = t; }
    }
    function openChooser() {
      var b = near; if (!b) return; var n = H && H.counts ? H.counts(b.id) : null;
      choose.innerHTML = '<b class="t">🚪 ' + esc(bName(b)) + '</b><div class="n">' + (n && n.rooms ? n.rooms + ' 个房间 · ' + n.displays + ' 个展位 · ' + n.items + ' 件展品' : '还没有房间 · 第一次进去会按它的用途推荐房间') + '</div>' +
        (H && H.doll ? '<button class="go" data-a="doll">🏠 剖面 Dollhouse<small>楼层与房间 · Smart Room · 双击房间进去布置展架和展品</small></button>' : '') +
        (H && H.enter ? '<button data-a="walk">🚶 走进 My World 房间<small>直接进入第一个房间（3D）· 🌳 Outside 回到门口</small></button>' : '') +
        '<button class="x" data-a="x">✕</button>';
      choose.hidden = false; enterBtn.hidden = true;
    }
    function back() {   // from My World's building view onto its doorstep here
      var L = LINK; LINK = null; drawPill(); if (!L) return;
      var x = document.querySelector('.mn-walk [data-wkx]'); if (x) { var r = x.getBoundingClientRect(); try { x.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 64, isPrimary: true, clientX: r.left + 2, clientY: r.top + 2 })); } catch (e) {} }
      setTimeout(function () { try { if (window.MinestWorldFold) MinestWorldFold.go(1); } catch (e) {} open({ at: L.at }); }, x ? 500 : 60);
    }
    function drawPill() {
      if (!pill) {
        pill = document.createElement('div'); pill.className = 'mn-vw-pill'; pill.hidden = true; pill.setAttribute('popover', 'manual');
        pill.innerHTML = '<span></span><button data-p="back"></button>';
        pill.addEventListener('click', function (e) { var g = e.target.closest('[data-p]'); if (!g) return; e.stopPropagation(); back(); });
        document.body.appendChild(pill);
      }
      var on = !!LINK && !(root && !root.hidden && st.on) && !document.querySelector('.mn-walk');
      pill.hidden = !on;
      try { if (on) { if (!pill.matches(':popover-open')) pill.showPopover(); } else if (pill.matches(':popover-open')) pill.hidePopover(); } catch (e) {}
      if (on) { var c = []; try { c = MinestWorldFold.crumbs() || []; } catch (e) {} pill.querySelector('span').textContent = cfg.icon + ' ' + (c.slice(2).join(' › ') || LINK.name); pill.querySelector('[data-p="back"]').textContent = cfg.icon + ' 回到门口'; }
    }
    function linkCheck() {
      if (!LINK) { if (pill && !pill.hidden) drawPill(); clearInterval(linkTimer); linkTimer = null; return; }
      var md = window.MinestDisplay; if (!md || !md.isOpen || !md.isOpen()) { LINK = null; return drawPill(); }
      var L = 0; try { L = (window.MinestWorldFold && MinestWorldFold.level()) || 0; } catch (e) {}
      if (L >= 3) LINK.reached = true; else if (LINK.reached && !document.querySelector('.mn-walk') && Date.now() - LINK.t > 1500) return back();
      drawPill();
    }

    // ---- what the console asks of My World (as parent.js answers an iframe's postMessage)
    function message(d) {
      if (!d || typeof d !== 'object') return;
      var S = window.MinestWorldShell;
      if (d.action === 'closeMinest3DOverlay') return close();
      if (d.action === 'minestOpenWorld' && typeof d.id === 'string') { close(); if (S && S.open) S.open(d.id, d.query); return; }
      if (d.action === 'minestOpenDynamic') { close(); if (window.MinestDrive && MinestDrive.gallery) MinestDrive.gallery(); return; }
      if (d.action === 'minestOpenVoxel') { close(); if (window.MinestOiaEditor) MinestOiaEditor.ensureContext(); if (window.MinestVoxel62) Promise.resolve(MinestVoxel62.open({ forceVoxel: true })).catch(function () {}); return; }
      if (d.action === 'minestRunData?' && S && S.runData) { var m = S.runData(); setTimeout(function () { try { window.dispatchEvent(new MessageEvent('message', { data: m })); } catch (e) {} }, 0); }
    }

    function start() {
      root = document.createElement('div'); root.id = P + '-root'; root.className = 'mn-vw mn-vw-' + P; root.innerHTML = cfg.markup; document.body.appendChild(root);
      enterBtn = byId('enter'); choose = byId('choose');
      enterBtn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); openChooser(); });
      choose.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation(); var g = e.target.closest('[data-a]'); if (!g || !near) return; var a = g.getAttribute('data-a'), b = near; choose.hidden = true;
        if (a === 'doll' && H && H.doll) H.doll(b.id, at()); else if (a === 'walk' && H && H.enter) H.enter(b.id, at());
      });
      ['pointerdown', 'touchstart', 'click'].forEach(function (t) { root.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
      var w = world(); ns[cfg.wkey] = w; ns.__voxelPaused = false;
      run(srcs('mn-' + P + '-src').concat([shellSource()]), 'engine.js');
      var tries = 0; (function ready() {
        var sa = eng(), ld = byId('loading');
        if (sa && sa.S && sa.player && ld && ld.classList.contains('done')) { var d = new Date(); sa.S.time = d.getHours() + d.getMinutes() / 60; booted = true; placeAt(); return; }
        if (++tries < 600) setTimeout(ready, 150);
      })();
    }
    function open(opts) {
      opts = opts || {};
      if (!window.THREE) { toast('3D is still loading, try again in a moment'); return; }
      if (!H && window.__vwBind) H = window.__vwBind(ID, api);
      pendingAt = opts.at || null; search = opts.search || ''; LINK = null; drawPill();
      if (!tick) tick = setInterval(doorTick, 250);
      st.on = true; ns.__voxelPaused = false; document.documentElement.classList.add('mn-vw-on');
      if (!started) { started = true; start(); }
      else { root.hidden = false; placeAt(); window.dispatchEvent(new Event('resize')); }
      sound(true);
    }
    function close() {
      if (!root) return; clearInterval(tick); tick = null; st.on = false; ns.__voxelPaused = true; root.hidden = true; document.documentElement.classList.remove('mn-vw-on'); sound(false);
      if (enterBtn) enterBtn.hidden = true; if (choose) choose.hidden = true;
      var sa = eng(); try { if (sa && sa.controls) sa.controls.stop(); } catch (e) {}
      try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {}
    }
    var api = {
      id: ID, glob: cfg.glob, title: cfg.icon + ' ' + cfg.name, open: open, close: close, world: world, bind: function (h) { H = h; }, isOpen: function () { return !!(root && !root.hidden && st.on); },
      linked: function (l) { LINK = l ? { bid: l.bid, at: l.at, name: l.name, t: Date.now(), reached: false } : null; if (LINK && !linkTimer) linkTimer = setInterval(linkCheck, 500); drawPill(); }, link: function () { return LINK && { bid: LINK.bid, name: LINK.name }; }, back: back,
      booted: function () { return booted; }, engine: eng, sandbox: function () { return { ns: ns, listeners: listeners.length }; }
    };
    window[cfg.glob] = api; API[ID] = api; KIND[cfg.scape] = api; KIND[ID] = api;
    return api;
  }

  window.MinestVoxelNative = {
    register: register,
    has: function (id) { return !!KIND[id]; },
    forKind: function (k) { return k && KIND[k] || null; },
    open: function (id, query) { var a = KIND[id]; if (!a) return false; a.open({ search: query ? (query.charAt(0) === '?' ? query : '?' + query) : '' }); return true; },
    intercept: function (url) {   // openWorldOverlay3D('bibury.html?x', title): the native world instead of an iframe
      var m = /^\.?\/?([a-z]+)\.html(\?.*)?$/.exec(String(url || '')); if (!m || !PAGES[m[1]]) return false;
      var a = KIND[PAGES[m[1]]]; if (!a) return false;
      var old = document.querySelector('.mn-world-3d-overlay'); if (old) old.remove();
      a.open({ search: m[2] || '' }); return true;
    },
    worlds: function () { return Object.keys(API); }, get: function (id) { return API[id] || null; }
  };
})();
