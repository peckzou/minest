(function (root) {
  'use strict';
  var doc = root.document, pendingThree, pendingLoader, queued = [], models, room;
  var web = /^https?:$/.test(root.location.protocol);

  function script(url) {
    return new Promise(function (resolve, reject) {
      var s = doc.createElement('script');
      s.src = url;
      s.onload = resolve;
      s.onerror = function () { s.remove(); reject(new Error(url)); };
      doc.head.appendChild(s);
    });
  }
  function vendor(name) {
    var local = script('vendor/' + name);
    return web ? local : local.catch(function () { return script(name); });
  }
  function three() {
    if (pendingThree) return pendingThree;
    pendingThree = (root.THREE ? Promise.resolve() : vendor('three.min.js'))
      .then(function () {
        if (!root.THREE) throw new Error('Three.js did not initialize');
        queued.splice(0).forEach(function (init) { init(); });
        root.dispatchEvent(new Event('minest:three-ready'));
        return root.THREE;
      }).catch(function (error) { pendingThree = null; throw error; });
    return pendingThree;
  }
  function gltf() {
    if (!pendingLoader) pendingLoader = three().then(function (T) {
      return T.GLTFLoader ? T : vendor('GLTFLoader.js').then(function () {
        if (!T.GLTFLoader) throw new Error('GLTFLoader did not initialize');
        return T;
      });
    }).catch(function (error) { pendingLoader = null; throw error; });
    return pendingLoader;
  }
  function afterThree(init) { if (root.THREE) init(); else queued.push(init); }
  function error() { if (root.toast) root.toast('无法加载 3D，请重试 · Could not load 3D'); }

  function bootsFirst() {
    try { if (root.isStudentMode && root.isStudentMode()) return false; } catch (e) { return false; }
    var q = new URLSearchParams(root.location.search);
    if (q.get('home') === '1') return true;
    if (q.get('home') === '0' || root.top !== root) return false;
    // Minest opens on the opening (Clun), as it did before the launch was deferred (the user, 2026-11-30). Only the user's
    // own "打开 Minest 时先进入这间房间" switched off skips it; nothing saved means on.
    try { return (JSON.parse(root.localStorage.getItem('minest.spatialHome.v1') || '{}') || {}).boot !== false; }
    catch (e) { return true; }
  }
  function runBundle(id) {
    var s = doc.createElement('script');
    s.textContent = doc.getElementById(id).textContent;
    doc.body.appendChild(s);
  }
  function backpack() {
    if (!models) models = three().then(function (T) {
      runBundle('mn-backpack-models');
      if (!root.SpatialVoxel || !root.SpatialFurnitureCatalog) throw new Error('Backpack models did not initialize');
      return T;
    }).catch(function (err) { models = null; throw err; });
    return models;
  }
  function loadRoom() {
    if (!room) room = Promise.all([gltf(), backpack()]).then(function () {
      delete root.MinestSpatialHome;
      runBundle('mn-spatial-home');
      if (!root.MinestSpatialHome) { root.MinestSpatialHome = root.SpatialHome = facade; throw new Error('Spatial Home did not initialize'); }
      if (root.MinestV70 && root.MinestV70._albumWire) root.MinestV70._albumWire(root.SpatialBridge);
      root.dispatchEvent(new Event('spatialhome:ready'));
      return root.MinestSpatialHome;
    }).catch(function (err) { room = null; throw err; });
    return room;
  }
  function enter(action) {
    return loadRoom().then(function (home) {
      return action === 'open' ? home.enter() : home[action]();
    }).catch(error);
  }
  var facade = {
    open: function () { return enter('open'); },
    home: function () { preview(); },
    house: function () { return enter('house'); },
    close: function () {},
    isOpen: function () { return false; },
    api: function () { return null; },
    bootsFirst: bootsFirst
  };
  root.MinestSpatialHome = root.SpatialHome = facade;
  root.__SPATIAL_HOME_EMBEDDED__ = true;
  root.__SPATIAL_HOME_BOOT_DEFAULT__ = true;
  root.Minest3D = { three: three, gltf: gltf, backpack: backpack, afterThree: afterThree, error: error };

  function preview() {
    if (doc.getElementById('mn-home-preview')) return;
    var d = doc.createElement('dialog');
    d.id = 'mn-home-preview';
    d.setAttribute('aria-labelledby', 'mn-home-preview-title');
    d.style.cssText = 'position:fixed;inset:0;margin:auto;width:min(420px,calc(100% - 32px));height:fit-content;max-width:none;box-sizing:border-box;border:1px solid #ffffff35;border-radius:22px;padding:12px;background:#1c211d;color:#fff;box-shadow:0 16px 80px #0008;font:16px system-ui';
    d.innerHTML = '<img alt="Clun" width="680" height="380" style="display:block;width:100%;height:auto;aspect-ratio:680/380;object-fit:cover;border-radius:12px;background:#38584c">' +
      '<h2 id="mn-home-preview-title" style="margin:12px 4px;font-size:20px">Spatial Home · Clun</h2>' +
      '<form method="dialog" style="display:flex;flex-wrap:wrap;gap:8px;padding:4px"></form>';
    d.querySelector('img').src = (web ? '' : 'https://minest-app.vercel.app/') + 'spatial-home/clun/art/plate-poster.jpg?v=2';
    [['返回看板', 'skip'], ['探索外景', 'home'], ['进入 3D 房间', 'open']].forEach(function (item) {
      var b = doc.createElement('button');
      b.value = item[1]; b.textContent = item[0];
      b.style.cssText = 'border:0;border-radius:10px;min-height:44px;padding:0 12px;flex:auto;font:inherit;font-size:14px;cursor:pointer;background:' + (item[1] === 'open' ? '#e0f0d6;color:#202b1e' : '#3c4940;color:white');
      d.querySelector('form').appendChild(b);
    });
    d.addEventListener('close', function () {
      var action = d.returnValue;
      d.remove();
      if (action === 'open' || action === 'home') enter(action);
    });
    doc.body.appendChild(d);
    d.showModal();
  }
  // The opening's own picture, framed as the opening frames it (app.js poster), until the opening is there: no flash of the board.
  function cover() {
    var c = doc.createElement('div'), W = 2576, H = 1438, A = W / H, vw = root.innerWidth, vh = root.innerHeight, va = vw / vh, r, k, nav = root.navigator || {};
    c.id = 'mn-boot-cover'; c.setAttribute('aria-hidden', 'true');
    k = !(nav.maxTouchPoints > 0) ? 'normal' : (Math.min(vw, vh) >= 600 && Math.max(vw, vh) / Math.min(vw, vh) < 1.6) ? 'inner' : vw < vh ? 'outer' : 'normal';
    if (k === 'outer') { var ho = Math.min(H, Math.max(1100, 640 / va)); r = { cx: 860, cy: 838, w: ho * va, h: ho }; }
    else { var fw = va > A ? W : H * va; r = { cx: va > A ? W / 2 : (k === 'inner' ? 520 + fw / 2 : W / 2), cy: H / 2, w: fw, h: fw / va }; }
    var w = Math.min(r.w, W, H * r.w / r.h), h = w * r.h / r.w, x = Math.max(0, Math.min(W - w, r.cx - w / 2)), y = Math.max(0, Math.min(H - h, r.cy - h / 2)), z = vw / w;
    c.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:#9cc3e6 url("' + (web ? '' : 'https://minest-app.vercel.app/') + 'spatial-home/clun/art/plate-poster.jpg?v=2") no-repeat ' +
      (-x * z).toFixed(1) + 'px ' + (-y * z).toFixed(1) + 'px / ' + (W * z).toFixed(1) + 'px ' + (H * z).toFixed(1) + 'px';
    doc.body.appendChild(c);
    return function () { c.remove(); };
  }
  function start() {
    if (bootsFirst()) {
      if (new URLSearchParams(root.location.search).get('clun') === '0') { enter('open'); return; }
      var uncover = cover(), late = setTimeout(uncover, 12000);   // a slow network: the board rather than a still picture
      enter('home').then(function () {
        clearTimeout(late); setTimeout(uncover, 120);
        if (!doc.getElementById('mn-clun-splash') && root.MinestSpatialHome === facade) launcher();   // it could not load: the board, with its way in
      });
      return;
    }
    launcher();
  }
  function launcher() {
    if (root.isStudentMode && root.isStudentMode()) return;
    var b = doc.createElement('button');
    b.type = 'button'; b.id = 'mn-home-preview-trigger';
    b.setAttribute('aria-label', 'Spatial Home · 3D');
    b.setAttribute('data-spatial-home-dock', '');
    b.textContent = '⌂ 3D';
    b.style.cssText = 'position:fixed;z-index:1000;left:calc(12px + env(safe-area-inset-left));bottom:calc(76px + env(safe-area-inset-bottom));min-height:44px;padding:0 12px;border:1px solid #839185;border-radius:18px;background:#26372b;color:#fff;font:600 13px system-ui;cursor:pointer';
    b.addEventListener('click', preview);
    var style = doc.createElement('style');
    style.textContent = 'html:has(#mn-sh:not([hidden])) #mn-home-preview-trigger,html.mn-routine-on #mn-home-preview-trigger,html.sh-reading #mn-home-preview-trigger{display:none}#mn-home-preview::backdrop{background:#111b}';
    doc.head.appendChild(style);
    doc.body.appendChild(b);
    var trigger = doc.createElement('button');
    trigger.type = 'button'; trigger.id = 'mn-spatial-home-trigger'; trigger.hidden = true;
    trigger.setAttribute('aria-label', 'Spatial Home');
    trigger.addEventListener('click', function () { root.MinestSpatialHome === facade ? preview() : root.MinestSpatialHome.open(); });
    doc.body.appendChild(trigger);
    dockEntry(trigger);
  }
  /* the Dock's Spatial Home key before the full package is here (the room does not open at start, so app.js has not run):
     the same tile app.js adds — its own mark data-spatial-home-entry, so app.js finds it and adds no second one */
  function dockEntry(trigger) {
    var SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V11a8 8 0 0 1 16 0v9z"/><path d="M9 20v-5a3 3 0 0 1 6 0v5"/><path d="M3 20h18"/><path d="M12 3V1.8"/></svg>';
    function put() {
      var side = doc.querySelector && doc.querySelector('.mn-bdock');
      if (!side || side.querySelector('[data-spatial-home-entry]')) return;
      var t = doc.createElement('button'); t.type = 'button'; t.className = 'mn-bapp mdk-tile mdk-t';
      t.setAttribute('data-spatial-home-dock', ''); t.setAttribute('data-spatial-home-entry', '');
      t.title = 'Spatial Home · 我的房间'; t.setAttribute('aria-label', 'Spatial Home · 我的房间'); t.innerHTML = SVG;
      t.addEventListener('click', function (e) {   // straight into the room (the facade loads the package first); over the opening, through its own way in
        e.stopPropagation();
        var splash = doc.getElementById('mn-clun-splash');
        if (splash) { splash.dispatchEvent(new Event('minest:enter-room')); return; }
        root.MinestSpatialHome.open();
      });
      side.insertBefore(t, side.firstChild);
    }
    var q = false;
    if (root.MutationObserver) new root.MutationObserver(function () { if (q) return; q = true; requestAnimationFrame(function () { q = false; put(); }); }).observe(doc.body, { childList: true, subtree: true });
    put();
  }
  doc.addEventListener('DOMContentLoaded', start, { once: true });
})(window);
