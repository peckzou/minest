/* Minest · shared 3D quality and lifecycle. */
(function (root) {
  'use strict';
  var tiers = {
    high: { dpr: 2, textures: 0, detail: 1, modelCacheBytes: 16 * 1024 * 1024 },
    medium: { dpr: 1.5, textures: 1024, detail: 0.75, modelCacheBytes: 8 * 1024 * 1024 },
    low: { dpr: 1, textures: 768, detail: 0.5, modelCacheBytes: 4 * 1024 * 1024 }
  };
  var query = new URLSearchParams(root.location.search), nav = root.navigator;
  var ios = /iPhone|iPad|iPod/.test(nav.userAgent || '') || (/Macintosh/.test(nav.userAgent || '') && nav.maxTouchPoints > 1);
  var name = query.get('quality');
  if (!Object.prototype.hasOwnProperty.call(tiers, name)) {
    name = nav.deviceMemory > 0 && nav.deviceMemory <= 2 ? 'low'
      : ios || (nav.connection && nav.connection.saveData) || (nav.deviceMemory > 0 && nav.deviceMemory <= 4) ? 'medium' : 'high';
  }
  var tier = Object.freeze(Object.assign({ name: name }, tiers[name]));
  function dpr(limit) { return Math.min(root.devicePixelRatio || 1, tier.dpr, limit || Infinity); }

  function loop(draw, active) {
    var id = null, last = null, away = false, stopped = false;
    function step(now) {
      id = null;
      if (!allowed()) { last = null; return; }
      var dt = last === null ? 0 : Math.min(50, now - last);
      last = now;
      draw(now, dt);
      sync();
    }
    function allowed() { return !stopped && !away && !root.document.hidden && (!active || active()); }
    function sync() {
      if (allowed()) { if (id === null) id = root.requestAnimationFrame(step); }
      else { if (id !== null) root.cancelAnimationFrame(id); id = null; last = null; }
    }
    function hide() { away = true; sync(); }
    function show() { away = false; sync(); }
    root.document.addEventListener('visibilitychange', sync);
    root.addEventListener('pagehide', hide);
    root.addEventListener('pageshow', show);
    return { sync: sync, running: function () { return id !== null; }, dispose: function () {
      stopped = true; sync();
      root.document.removeEventListener('visibilitychange', sync);
      root.removeEventListener('pagehide', hide);
      root.removeEventListener('pageshow', show);
    } };
  }

  function visibleLoop(draw, element, active) {
    var visible = true;
    var runner = loop(draw, function () { return visible && element.isConnected && !element.hidden && (!active || active()); });
    var observer = new root.IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      runner.sync();
    });
    observer.observe(element);
    return { sync: runner.sync, running: runner.running, dispose: function () { observer.disconnect(); runner.dispose(); } };
  }

  function byteCache(budget) {
    var entries = new Map(), pending = new Map(), bytes = 0;
    var hits = 0, misses = 0, loads = 0, evicted = 0;
    function load(key, fetch) {
      if (entries.has(key)) {
        var entry = entries.get(key); entries.delete(key); entries.set(key, entry);
        hits++; return Promise.resolve(entry);
      }
      if (pending.has(key)) { hits++; return pending.get(key); }
      misses++;
      var result;
      try { result = fetch(); } catch (error) { result = Promise.reject(error); }
      var request = Promise.resolve(result).then(function (data) {
        pending.delete(key); loads++;
        if (data.byteLength <= budget) {
          entries.set(key, data); bytes += data.byteLength;
          while (bytes > budget) {
            var old = entries.keys().next().value;
            bytes -= entries.get(old).byteLength; entries.delete(old); evicted++;
          }
        }
        return data;
      }, function (error) { pending.delete(key); throw error; });
      pending.set(key, request);
      return request;
    }
    return { load: load, stats: function () {
      return { hits: hits, misses: misses, loads: loads, evicted: evicted, entries: entries.size, pending: pending.size, bytes: bytes, budget: budget };
    } };
  }

  var views = Object.create(null);
  root.__minest3d = { snapshot: function () {
    var data = { quality: tier.name, views: {} };
    Object.keys(views).forEach(function (name) { data.views[name] = views[name](); });
    return data;
  } };
  root.MinestRenderRuntime = { tier: tier, dpr: dpr, loop: loop, visibleLoop: visibleLoop, byteCache: byteCache, observe: function (name, stats) { views[name] = stats; } };
})(window);
