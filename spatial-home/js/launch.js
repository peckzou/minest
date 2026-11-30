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
    try { return JSON.parse(root.localStorage.getItem('minest.spatialHome.v1') || '{}').boot === true; }
    catch (e) { return false; }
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
  root.__SPATIAL_HOME_BOOT_DEFAULT__ = false;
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
  function start() {
    if (bootsFirst()) {
      enter(new URLSearchParams(root.location.search).get('clun') === '0' ? 'open' : 'home');
      return;
    }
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
  }
  doc.addEventListener('DOMContentLoaded', start, { once: true });
})(window);
