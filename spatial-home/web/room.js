
window.__SPATIAL_HOME_EMBEDDED__ = true;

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

/* Minest · Spatial Home — the Santorini Atelier (environment "santorini").
   A 6 × 5 m whitewashed room with a deep arched window over the caldera. Everything is built from boxes (voxel.js).
   Coordinates: x right, y up, z towards the door; the window wall is z = -D. Units are metres.
   The room only builds the place and the furniture; the seven interactive things live in objects.js and are put on
   the anchors returned here (so another environment can offer the same anchors later — Phase 4). */
(function (root) {
  'use strict';
  var THREE = root.THREE, SV = root.SpatialVoxel, VB = SV.VB, MAT = SV.MAT;
  var W = 3, D = 2.5, H = 3, T = 0.3;
  var WIN = { a: 1.25, y0: 0.95, y1: 1.75, b: 0.75 };            // half width, sill, spring line, arch rise

  /* furniture can be rebuilt in another environment's materials: TH maps palette names to that environment's colours */
  var TH = null;
  function themed(v, th) {
    if (!th) return v;
    var box = v.box;
    v.box = function (x0, y0, z0, x1, y1, z1, colour, jit) { return box.call(v, x0, y0, z0, x1, y1, z1, (typeof colour === 'string' && th[colour]) || colour, jit); };
    return v;                                                          // cb and ball go through box
  }
  function mk(seed) { return themed(new VB(seed), TH); }
  function archTop(x) { var k = 1 - (x * x) / (WIN.a * WIN.a); return WIN.y1 + (k > 0 ? WIN.b * Math.sqrt(k) : 0); }
  function q(v) { return Math.round(v * 20) / 20; }

  function shell(g) {
    var v = new VB(11), x, z;
    /* floor: stone tiles on a grout bed */
    v.box(-W - T, -0.2, -D - T, W + T, -0.02, D + T, 'grout');
    for (x = -W; x < W - 0.01; x += 0.5) for (z = -D; z < D - 0.01; z += 0.5)
      v.box(x + 0.01, -0.02, z + 0.01, x + 0.49, 0, z + 0.49, ((x * 2 + z * 2) & 1) ? 'stone' : 'stone2', 0.07);
    /* side walls, door wall, ceiling */
    v.box(-W - T, 0, -D - T, -W, H, D + T, 'plaster', 0);
    v.box(W, 0, -D - T, W + T, H, D + T, 'plaster', 0);
    v.box(-W, 0, D, W, H, D + T, 'plaster', 0);
    v.box(-W - T, H, -D - T, W + T, H + 0.25, D + T, 'plaster', 0);
    /* window wall: two solid ends, a sill block, and stepped columns over the arch */
    v.box(-W, 0, -D - T, -WIN.a, H, -D, 'plaster');
    v.box(WIN.a, 0, -D - T, W, H, -D, 'plaster');
    v.box(-WIN.a, 0, -D - T, WIN.a, WIN.y0 - 0.05, -D, 'plaster');
    v.box(-WIN.a - 0.05, WIN.y0 - 0.05, -D - T - 0.04, WIN.a + 0.05, WIN.y0, -D + 0.06, 'stone', 0.04);   // sill slab
    var detail = root.MinestRenderRuntime ? root.MinestRenderRuntime.tier.detail : 1, archStep = 0.05 / detail;
    for (x = -WIN.a; x < WIN.a - 0.001; x += archStep) {
      var top = q(archTop(x + archStep / 2)), edge = Math.min(x + archStep, WIN.a);
      v.box(x, top, -D - T, edge, H, -D, 'plaster');
      var low = Math.min(top, q(archTop(x - archStep / 2)), q(archTop(x + archStep * 1.5)));              // no gaps where the arch is steep
      v.box(x, Math.max(WIN.y1, low - 0.06), -D - 0.2, edge, top, -D - 0.1, 'blue');                      // arched frame
    }
    v.box(-WIN.a, WIN.y0, -D - 0.2, -WIN.a + 0.06, WIN.y1 + 0.05, -D - 0.1, 'blue');                     // jambs
    v.box(WIN.a - 0.06, WIN.y0, -D - 0.2, WIN.a, WIN.y1 + 0.05, -D - 0.1, 'blue');
    v.box(-WIN.a, WIN.y1 - 0.025, -D - 0.18, WIN.a, WIN.y1 + 0.025, -D - 0.12, 'blue');                  // transom
    /* blue skirting, the Santorini way */
    v.box(-W, 0, -D, -W + 0.03, 0.12, D, 'blue'); v.box(W - 0.03, 0, -D, W, 0.12, D, 'blue');
    v.box(-W, 0, D - 0.03, W, 0.12, D, 'blue');
    v.box(-W, 0, -D, -1.05, 0.12, -D + 0.03, 'blue'); v.box(1.05, 0, -D, W, 0.12, -D + 0.03, 'blue');
    /* ceiling beams */
    for (x = -2.4; x <= 2.41; x += 1.2) v.box(x - 0.07, H - 0.16, -D, x + 0.07, H, D, 'wood', 0.08);
    v.box(-W, H - 0.1, -0.06, W, H, 0.06, 'woodDark');
    /* the door (decor) with a small arch light over it */
    v.box(1.0, 0, D - 0.06, 1.9, 2.05, D, 'blue'); v.box(1.06, 0.12, D - 0.08, 1.42, 0.95, D - 0.05, 'blueDeep');
    v.box(1.48, 0.12, D - 0.08, 1.84, 0.95, D - 0.05, 'blueDeep'); v.box(1.06, 1.05, D - 0.08, 1.42, 1.95, D - 0.05, 'blueDeep');
    v.box(1.48, 1.05, D - 0.08, 1.84, 1.95, D - 0.05, 'blueDeep'); v.box(1.08, 0.98, D - 0.11, 1.13, 1.03, D - 0.06, 'brass');
    v.box(0.94, 0, D - 0.05, 1.0, 2.11, D, 'plaster2'); v.box(1.9, 0, D - 0.05, 1.96, 2.11, D, 'plaster2');
    v.box(0.94, 2.05, D - 0.05, 1.96, 2.11, D, 'plaster2');
    g.add(v.mesh());
  }

  function rug(g) {
    var v = mk(21), z, i = 0;
    for (z = -1.45; z < 0.35; z += 0.15, i++) v.box(-1.15, 0, z, 1.15, 0.018, z + 0.15, i % 3 === 1 ? 'blue' : (i % 3 === 2 ? 'blueSoft' : 'cream'), 0.05);
    for (var x = -1.12; x < 1.13; x += 0.09) { v.box(x, 0, -1.5, x + 0.04, 0.012, -1.45, 'cream'); v.box(x, 0, 0.35, x + 0.04, 0.012, 0.4, 'cream'); }
    var m = v.mesh(); m.castShadow = false; g.add(m);
  }

  function desk(g) {
    var v = mk(31), z0 = -2.38, z1 = -1.55;
    v.box(-1.05, 0.73, z0, 1.05, 0.78, z1, 'woodLight', 0.03);                    // top
    for (var x = -1.05; x < 1.04; x += 0.3) v.box(x, 0.781, z0, x + 0.004, 0.782, z1, 'wood');
    v.box(-1.0, 0.63, z0 + 0.04, 1.0, 0.73, z1 - 0.04, 'wood');                   // apron
    [[-0.98, z0 + 0.04], [0.92, z0 + 0.04], [-0.98, z1 - 0.1], [0.92, z1 - 0.1]].forEach(function (p) { v.box(p[0], 0, p[1], p[0] + 0.06, 0.63, p[1] + 0.06, 'wood', 0.05); });
    v.box(0.45, 0.33, z0 + 0.06, 0.92, 0.63, z1 - 0.06, 'woodLight');             // drawer unit
    v.box(0.48, 0.5, z1 - 0.065, 0.89, 0.61, z1 - 0.05, 'wood'); v.box(0.48, 0.36, z1 - 0.065, 0.89, 0.47, z1 - 0.05, 'wood');
    v.box(0.66, 0.54, z1 - 0.05, 0.71, 0.57, z1 - 0.035, 'brass'); v.box(0.66, 0.4, z1 - 0.05, 0.71, 0.43, z1 - 0.035, 'brass');
    /* desk lamp (brass arm, blue shade) at the far left corner */
    v.cb(-0.86, 0.78, -2.2, 0.12, 0.02, 0.12, 'brass'); v.cb(-0.86, 0.8, -2.2, 0.025, 0.3, 0.025, 'brass');
    v.box(-0.87, 1.08, -2.21, -0.7, 1.105, -2.19, 'brass'); v.cb(-0.7, 1.0, -2.2, 0.16, 0.03, 0.16, 'blueDeep');
    v.cb(-0.7, 1.03, -2.2, 0.12, 0.05, 0.12, 'blue'); v.cb(-0.7, 1.08, -2.2, 0.07, 0.03, 0.07, 'blue');
    /* mug and a pencil pot — small, to the back, the working area stays free */
    v.cb(0.12, 0.78, -2.22, 0.07, 0.08, 0.07, 'plaster'); v.box(0.155, 0.8, -2.235, 0.18, 0.84, -2.205, 'plaster');
    v.cb(0.12, 0.855, -2.22, 0.05, 0.004, 0.05, 'woodDark');
    v.cb(0.96, 0.78, -2.24, 0.07, 0.09, 0.07, 'terracotta'); v.cb(0.95, 0.87, -2.245, 0.012, 0.07, 0.012, 'gold');
    v.cb(0.975, 0.87, -2.235, 0.012, 0.09, 0.012, 'blue'); v.cb(0.96, 0.87, -2.225, 0.012, 0.05, 0.012, 'red');
    g.add(v.mesh());
    var b = mk(32); b.cb(-0.7, 0.975, -2.2, 0.06, 0.025, 0.06, '#ffe9a8');
    g.add(b.mesh(MAT.glow(), true));
  }

  function chair(g) {
    var v = mk(41), cx = 0, cz = -1.18;
    [[-0.2, -0.2], [0.16, -0.2], [-0.2, 0.16], [0.16, 0.16]].forEach(function (p) { v.box(cx + p[0], 0, cz + p[1], cx + p[0] + 0.04, 0.43, cz + p[1] + 0.04, 'wood', 0.05); });
    v.box(cx - 0.22, 0.43, cz - 0.22, cx + 0.22, 0.47, cz + 0.22, 'woodLight');
    v.box(cx - 0.2, 0.47, cz - 0.2, cx + 0.2, 0.51, cz + 0.2, 'blue', 0.04);                          // cushion
    v.box(cx - 0.2, 0.47, cz + 0.16, cx - 0.16, 0.95, cz + 0.2, 'wood'); v.box(cx + 0.16, 0.47, cz + 0.16, cx + 0.2, 0.95, cz + 0.2, 'wood');
    v.box(cx - 0.2, 0.8, cz + 0.165, cx + 0.2, 0.92, cz + 0.195, 'woodLight'); v.box(cx - 0.2, 0.62, cz + 0.165, cx + 0.2, 0.68, cz + 0.195, 'woodLight');
    g.add(v.mesh());
  }

  function bookshelf(g) {
    var v = mk(51), x0 = 2.62, x1 = 3.0, z0 = -1.5, z1 = -0.1, ys = [0.06, 0.52, 0.98, 1.44, 1.9], r = v.r;
    v.box(x1 - 0.03, 0, z0, x1, 2.0, z1, 'blue');                                                     // painted back
    v.box(x0, 0, z0, x1, 2.0, z0 + 0.04, 'plaster2'); v.box(x0, 0, z1 - 0.04, x1, 2.0, z1, 'plaster2');
    v.box(x0 - 0.02, 1.96, z0 - 0.02, x1, 2.02, z1 + 0.02, 'woodLight');
    ys.forEach(function (y) { v.box(x0, y - 0.04, z0 + 0.04, x1 - 0.03, y, z1 - 0.04, 'woodLight', 0.04); });
    var cols = ['blue', 'cream', 'coral', 'ink', 'gold', 'leafDark', 'plaster', 'blueSoft', 'terracotta', 'woodDark'];
    function books(y, a, b) {
      for (var z = a; z < b - 0.03;) {
        var t = 0.03 + r() * 0.035, h = 0.24 + r() * 0.12, d = 0.2 + r() * 0.06;
        if (z + t > b) break;
        v.box(x1 - 0.04 - d, y, z, x1 - 0.04, y + h, z + t, cols[(r() * cols.length) | 0], 0.06);
        if (r() < 0.35) v.box(x1 - 0.045 - d, y + h * 0.7, z, x1 - 0.04 - d, y + h * 0.78, z + t, 'gold');
        z += t + (r() < 0.12 ? 0.03 : 0.004);
      }
    }
    books(ys[0], z0 + 0.06, z1 - 0.3); books(ys[1], z0 + 0.3, z1 - 0.06); books(ys[3], z0 + 0.06, z1 - 0.5);
    books(ys[2], z0 + 0.06, z0 + 0.36); books(ys[2], z1 - 0.4, z1 - 0.06);                            // the middle of this shelf is the album's place
    /* a storage box, a trailing plant and a little amphora */
    v.box(x0 + 0.04, ys[0], z1 - 0.28, x1 - 0.06, ys[0] + 0.2, z1 - 0.07, 'straw', 0.08);
    v.cb(x0 + 0.17, ys[1], z0 + 0.17, 0.14, 0.12, 0.14, 'terracotta');
    v.ball(x0 + 0.17, ys[1] + 0.19, z0 + 0.17, 0.12, 0.05, 'leaf', 0.25);
    v.box(x0 + 0.02, ys[1] - 0.12, z0 + 0.1, x0 + 0.06, ys[1] + 0.14, z0 + 0.14, 'leaf2'); v.box(x0 + 0.02, ys[1] - 0.2, z0 + 0.2, x0 + 0.06, ys[1] + 0.1, z0 + 0.24, 'leaf');
    v.cb(x0 + 0.18, ys[3], z1 - 0.3, 0.1, 0.05, 0.1, 'blue'); v.cb(x0 + 0.18, ys[3] + 0.05, z1 - 0.3, 0.15, 0.12, 0.15, 'plaster');
    v.cb(x0 + 0.18, ys[3] + 0.17, z1 - 0.3, 0.07, 0.07, 0.07, 'blue');
    v.cb(x0 + 0.2, 2.02, z0 + 0.3, 0.2, 0.16, 0.2, 'straw', 0.1); v.cb(x0 + 0.2, 2.02, z1 - 0.35, 0.16, 0.24, 0.16, 'blueSoft');
    g.add(v.mesh());
  }

  function cabinet(g) {
    var v = mk(61), x0 = 2.5, x1 = 3.0, z0 = 0.5, z1 = 1.9;
    v.box(x0 + 0.02, 0.08, z0 + 0.02, x1, 0.74, z1 - 0.02, 'plaster');
    v.box(x0 + 0.06, 0, z0 + 0.06, x1, 0.08, z1 - 0.06, 'plaster2');
    v.box(x0 - 0.02, 0.74, z0 - 0.02, x1, 0.8, z1 + 0.02, 'woodLight', 0.03);
    for (var i = 0; i < 3; i++) {
      var a = z0 + 0.06 + i * 0.44;
      v.box(x0, 0.13, a, x0 + 0.03, 0.7, a + 0.4, 'blue', 0.03); v.box(x0 - 0.01, 0.2, a + 0.05, x0, 0.63, a + 0.35, 'blueDeep');
      v.box(x0 - 0.03, 0.4, a + 0.33, x0 - 0.01, 0.45, a + 0.36, 'brass');
    }
    g.add(v.mesh());
  }

  function bench(g) {
    var v = mk(71), x0 = -3.0, x1 = -2.52, z0 = -1.0, z1 = 0.4;
    v.box(x0, 0, z0, x1, 0.36, z1, 'plaster'); v.box(x0, 0.36, z0, x1 - 0.02, 0.42, z1, 'blue', 0.03);
    v.box(x0, 0.42, z0 + 0.04, x0 + 0.1, 0.72, z0 + 0.42, 'gold', 0.05); v.box(x0, 0.42, z0 + 0.5, x0 + 0.1, 0.7, z0 + 0.88, 'cream', 0.05);
    v.box(x0, 0.42, z1 - 0.44, x0 + 0.1, 0.72, z1 - 0.06, 'blueSoft', 0.05);
    v.box(x1 - 0.2, 0.42, z0 + 0.6, x1 - 0.06, 0.45, z0 + 0.85, 'cream'); v.box(x1 - 0.19, 0.45, z0 + 0.62, x1 - 0.08, 0.47, z0 + 0.83, 'coral');
    g.add(v.mesh());
  }

  function plants(g) {
    var v = new VB(81), r = v.r, i;
    /* olive tree by the door wall */
    v.cb(-2.45, 0, 1.95, 0.42, 0.1, 0.42, 'terracotta'); v.cb(-2.45, 0.1, 1.95, 0.5, 0.3, 0.5, 'terracotta', 0.05);
    v.cb(-2.45, 0.38, 1.95, 0.4, 0.03, 0.4, 'woodDark');
    v.cb(-2.45, 0.4, 1.95, 0.07, 0.5, 0.07, 'wood'); v.cb(-2.42, 0.9, 1.93, 0.06, 0.4, 0.06, 'wood'); v.cb(-2.38, 1.3, 1.9, 0.05, 0.25, 0.05, 'wood');
    v.box(-2.42, 1.0, 1.93, -2.2, 1.04, 1.97, 'wood'); v.box(-2.62, 1.18, 1.9, -2.42, 1.22, 1.94, 'wood');
    function leaves(cx, cy, cz, rad) {
      v.ball(cx, cy, cz, rad, 0.08, null, 0.2, false, function (rr) { return rr() < 0.82 ? (rr() < 0.5 ? 'leaf' : (rr() < 0.6 ? 'leaf2' : 'leafDark')) : null; });
    }
    leaves(-2.36, 1.72, 1.9, 0.36); leaves(-2.12, 1.25, 1.96, 0.24); leaves(-2.66, 1.42, 1.94, 0.22); leaves(-2.4, 2.0, 2.0, 0.24);
    /* bougainvillea in a pot on the sill, right side, spilling over */
    v.cb(0.92, WIN.y0, -D - 0.14, 0.16, 0.14, 0.16, 'terracotta', 0.04);
    for (i = 0; i < 46; i++) {
      var a = r() * 6.28, rad = r() * 0.17, hh = r() * 0.3;
      v.cb(0.92 + Math.cos(a) * rad, WIN.y0 + 0.14 + hh, -D - 0.14 + Math.sin(a) * rad * 0.7, 0.05, 0.05, 0.05, r() < 0.6 ? (r() < 0.5 ? 'pink' : 'pink2') : 'leaf', 0.2);
    }
    /* a vine hanging over the arch from outside */
    for (i = 0; i < 90; i++) {
      var x = WIN.a - r() * 1.1, drop = r() * r() * 0.55 * (1 - (WIN.a - x) / 1.2);
      v.cb(x, q(archTop(Math.min(x, WIN.a - 0.03))) - 0.1 - drop, -D - T - 0.02 + r() * 0.1, 0.06, 0.06, 0.06, r() < 0.55 ? (r() < 0.5 ? 'pink' : 'pink2') : (r() < 0.5 ? 'leaf' : 'leafDark'), 0.2);
    }
    /* small pot on the bench side table and a hanging basket by the door */
    v.cb(-2.7, 0.42, -0.08, 0.1, 0.1, 0.1, 'blue'); v.ball(-2.7, 0.56, -0.08, 0.09, 0.045, 'leaf2', 0.25);
    v.box(-0.6, H - 0.5, D - 0.42, -0.59, H, D - 0.41, 'woodDark'); v.cb(-0.6, H - 0.66, D - 0.42, 0.24, 0.16, 0.24, 'straw', 0.1);
    v.ball(-0.6, H - 0.48, D - 0.42, 0.2, 0.06, null, 0.2, false, function (rr) { return rr() < 0.75 ? (rr() < 0.5 ? 'leaf' : 'leaf2') : null; });
    for (i = 0; i < 9; i++) v.cb(-0.6 + (r() - 0.5) * 0.32, H - 0.9 - r() * 0.35, D - 0.42 + (r() - 0.5) * 0.3, 0.04, 0.24, 0.04, 'leaf', 0.25);
    g.add(v.mesh());
  }

  function decor(g) {
    var v = new VB(91);
    /* pendant: cord, woven shade */
    v.box(-0.01, H - 0.75, -0.21, 0.01, H - 0.1, -0.19, 'woodDark');
    v.cb(0, H - 0.84, -0.2, 0.2, 0.09, 0.2, 'straw', 0.1); v.cb(0, H - 0.93, -0.2, 0.34, 0.09, 0.34, 'straw', 0.1); v.cb(0, H - 1.02, -0.2, 0.46, 0.09, 0.46, 'straw', 0.1);
    /* two framed pictures on the door wall: a dome and a boat */
    v.box(-2.2, 1.3, D - 0.03, -1.5, 2.1, D, 'woodLight'); v.box(-2.14, 1.36, D - 0.04, -1.56, 2.04, D - 0.03, 'blueSoft');
    v.box(-2.14, 1.36, D - 0.045, -1.56, 1.6, D - 0.04, 'blue'); v.box(-2.0, 1.6, D - 0.05, -1.7, 1.78, D - 0.04, 'plaster');
    v.box(-1.94, 1.78, D - 0.05, -1.76, 1.84, D - 0.04, 'blue'); v.box(-1.9, 1.84, D - 0.05, -1.8, 1.88, D - 0.04, 'blue');
    v.box(-1.2, 1.45, D - 0.03, -0.75, 1.95, D, 'blue'); v.box(-1.15, 1.5, D - 0.04, -0.8, 1.9, D - 0.03, 'cream');
    v.box(-1.08, 1.58, D - 0.045, -0.87, 1.62, D - 0.04, 'wood'); v.box(-0.99, 1.62, D - 0.045, -0.97, 1.82, D - 0.04, 'woodDark'); v.box(-0.97, 1.66, D - 0.045, -0.88, 1.8, D - 0.04, 'coral');
    /* hat and bag by the door */
    v.box(2.3, 1.62, D - 0.05, 2.34, 1.66, D, 'brass'); v.box(2.14, 1.44, D - 0.07, 2.5, 1.47, D - 0.01, 'straw', 0.08); v.box(2.23, 1.47, D - 0.07, 2.41, 1.58, D - 0.01, 'straw', 0.08);
    v.box(2.23, 1.5, D - 0.075, 2.41, 1.53, D - 0.07, 'blue');
    /* niche shelf on the left wall, towards the window: two jars */
    v.box(-W, 1.25, -2.25, -W + 0.2, 1.29, -1.55, 'woodLight'); v.cb(-W + 0.1, 1.29, -2.05, 0.1, 0.15, 0.1, 'blue'); v.cb(-W + 0.1, 1.44, -2.05, 0.05, 0.04, 0.05, 'blue');
    v.cb(-W + 0.1, 1.29, -1.78, 0.12, 0.1, 0.12, 'plaster'); v.cb(-W + 0.1, 1.39, -1.78, 0.07, 0.03, 0.07, 'gold');
    g.add(v.mesh());
    var b = new VB(92); b.cb(0, H - 1.06, -0.2, 0.14, 0.05, 0.14, '#fff0c2'); g.add(b.mesh(MAT.glow(), true));
  }

  /* ---- outside: terrace, the village stepping down the cliff, the caldera, the sea */
  function outside(g) {
    var v = new VB(101), r = v.r, i;
    function house(x, y, z, w, h, d, col, dome) {
      v.box(x - w / 2, y - 6, z - d / 2, x + w / 2, y + h, z + d / 2, col || 'plaster', 0.03);
      v.box(x - w / 2 - 0.08, y + h, z - d / 2 - 0.08, x + w / 2 + 0.08, y + h + 0.12, z + d / 2 + 0.08, 'plaster');
      v.box(x - 0.3, y + h * 0.3, z + d / 2, x + 0.3, y + h * 0.75, z + d / 2 + 0.05, 'blue');
      if (dome) v.ball(x, y + h + 0.1, z, Math.min(w, d) * 0.42, 0.25, 'blue', 0.05, true);
    }
    /* terrace under the window with a low parapet */
    v.box(-W - T, -0.4, -D - T - 2.2, W + T + 1.5, -0.05, -D - T, 'stone', 0.04);
    v.box(-W - T, -0.05, -D - T - 2.2, W + T + 1.5, 0.45, -D - T - 1.95, 'plaster'); v.box(-W - T - 0.05, 0.45, -D - T - 2.25, W + T + 1.55, 0.52, -D - T - 1.9, 'plaster2');
    v.cb(-2.2, -0.05, -D - T - 1.2, 0.4, 0.4, 0.4, 'terracotta'); v.ball(-2.2, 0.55, -D - T - 1.2, 0.34, 0.11, null, 0.2, false, function (rr) { return rr() < 0.8 ? (rr() < 0.5 ? 'pink' : 'leaf') : null; });
    /* the village: white cubes, blue domes, a bell tower, a windmill */
    house(-4.2, -2.2, -8.5, 3.2, 2.6, 3, 'plaster', true);
    house(-1.2, -3.6, -10.5, 2.6, 2.2, 2.6, '#f6e3cf');
    house(1.8, -2.8, -9.5, 2.8, 2.4, 2.6, 'plaster');
    house(4.6, -1.6, -8.2, 3, 2.8, 3, 'plaster', true);
    house(0.4, -5.6, -13.5, 3.4, 2.4, 3, 'plaster', true);
    house(-3.6, -6.2, -14.5, 3, 2.4, 3, '#f3d9d2');
    house(4.2, -6, -14, 3, 2.6, 3, 'plaster');
    house(-7.5, -4.4, -12, 3.2, 3, 3.2, 'plaster'); house(8, -4.8, -12.5, 3.2, 3, 3.2, '#f6e3cf', true);
    v.box(2.5, -0.4, -9.9, 3.1, 1.5, -9.3, 'plaster'); v.box(2.6, 0.7, -9.95, 3.0, 1.2, -9.25, 'blueDeep'); v.box(2.45, 1.5, -9.95, 3.15, 1.62, -9.25, 'plaster2');
    v.box(2.72, 1.62, -9.68, 2.88, 2.0, -9.52, 'plaster'); v.box(2.66, 1.78, -9.62, 2.94, 1.84, -9.58, 'plaster');
    v.box(-6.6, -1.4, -10.6, -5.4, 1.1, -9.4, 'plaster', 0.03); v.ball(-6, 1.1, -10, 0.72, 0.24, 'straw', 0.1, true);
    for (i = 0; i < 4; i++) { var a = i * Math.PI / 2 + 0.5; v.cb(-6 + Math.cos(a) * 0.8, 0.5 + Math.sin(a) * 0.8 - 0.06, -9.3, 0.12 + Math.abs(Math.cos(a)) * 1.3, 0.12 + Math.abs(Math.sin(a)) * 1.3, 0.04, 'cream'); }
    /* the cliff they stand on */
    for (i = 0; i < 26; i++) {
      var cx = -11 + r() * 22, cz = -7.5 - r() * 9, top = -2.5 - (-(cz) - 7.5) * 0.55 - r() * 1.2;
      v.box(cx - 2, -15, cz - 2, cx + 2, top, cz + 2, r() < 0.5 ? '#b89b82' : '#a88a74', 0.1);
    }
    /* the far rim of the caldera */
    for (i = 0; i < 34; i++) {
      var fx = -150 + i * 9 + r() * 4, fh = 5 + Math.sin(i * 0.45) * 4 + r() * 4;
      v.box(fx, -14, -190 - r() * 14, fx + 10, -14 + fh, -176, i % 5 === 0 ? '#7f93ad' : '#8fa3bd', 0.06);
      if (r() < 0.25) v.box(fx + 2, -14 + fh, -186, fx + 5, -14 + fh + 0.7, -180, 'plaster');
    }
    v.box(-34, -14, -92, -12, -9.5, -78, '#7c8ea6', 0.05); v.box(-30, -9.5, -90, -18, -7.6, -82, '#8a9bb3', 0.05);
    var m = v.mesh(null, true); g.add(m);

    /* sea */
    var c = document.createElement('canvas'); c.width = c.height = 64; var x2 = c.getContext('2d'), rr = SV.rng(77);
    x2.fillStyle = '#2f86cc'; x2.fillRect(0, 0, 64, 64);
    for (i = 0; i < 150; i++) { x2.fillStyle = rr() < 0.5 ? '#3d97da' : (rr() < 0.6 ? '#2877bb' : '#8fd0f6'); x2.fillRect((rr() * 64) | 0, (rr() * 64) | 0, 2 + ((rr() * 5) | 0), 1); }
    var tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(70, 70); tex.magFilter = THREE.NearestFilter; tex.encoding = THREE.sRGBEncoding;
    var sea = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshBasicMaterial({ map: tex }));
    sea.rotation.x = -Math.PI / 2; sea.position.set(0, -14, -150); g.add(sea);

    /* sky dome: vertical gradient */
    var sg = new THREE.SphereGeometry(420, 24, 12), col = [], P = sg.attributes.position, top = new THREE.Color('#6fb4ee').convertSRGBToLinear(), hor = new THREE.Color('#e6f4ff').convertSRGBToLinear(), t = new THREE.Color();
    for (i = 0; i < P.count; i++) { var k = Math.max(0, Math.min(1, P.getY(i) / 260)); t.copy(hor).lerp(top, Math.pow(k, 0.6)); col.push(t.r, t.g, t.b); }
    sg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })));

    /* clouds and a sailing boat */
    var cv = new VB(102), cr = cv.r;
    for (i = 0; i < 7; i++) {
      var ox = -90 + i * 30 + cr() * 10, oy = 16 + cr() * 14, oz = -150 - cr() * 30;
      for (var k2 = 0; k2 < 5; k2++) cv.box(ox + k2 * 4 - cr() * 2, oy + cr() * 1.5, oz, ox + k2 * 4 + 5 + cr() * 3, oy + 2 + cr() * 2.5, oz + 4, '#ffffff');
    }
    var clouds = cv.mesh(MAT.glow(0.92), true); g.add(clouds);
    var bv = new VB(103);
    bv.box(-1.6, 0, -0.5, 1.6, 0.5, 0.5, 'plaster'); bv.box(-1.9, 0.25, -0.35, -1.6, 0.5, 0.35, 'plaster'); bv.box(-1.6, 0.5, -0.5, 1.6, 0.58, 0.5, 'blue');
    bv.box(-0.05, 0.5, -0.05, 0.05, 3.6, 0.05, 'wood'); bv.box(0.05, 0.9, -0.03, 1.3, 1.5, 0.03, 'cream'); bv.box(0.05, 1.5, -0.03, 0.95, 2.2, 0.03, 'cream'); bv.box(0.05, 2.2, -0.03, 0.55, 2.9, 0.03, 'cream'); bv.box(0.05, 2.9, -0.03, 0.25, 3.4, 0.03, 'cream');
    bv.box(-0.9, 0.9, -0.03, -0.05, 1.6, 0.03, 'coral'); bv.box(-0.55, 1.6, -0.03, -0.05, 2.4, 0.03, 'coral');
    var boat = bv.mesh(null, true); boat.position.set(-14, -14, -52); boat.scale.setScalar(1.4); g.add(boat);

    return { sea: tex, clouds: clouds, boat: boat };
  }

  /* the third-person figure, jointed so it can walk, sit, reach, carry and wave (app.js drives it with rig.pose()).
     Front is +z. Joints: hips (whole body height), torso (waist), head (neck), arms (shoulders), thighs (hips), shins (knees). */
  function avatar() {
    var g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    function part(seed, fn) { var v = new VB(seed); fn(v); return v.mesh(); }
    var SKIN = '#e8b995';
    var hips = new THREE.Group(); hips.position.y = 0.62; body.add(hips);
    var torso = new THREE.Group(); hips.add(torso);
    torso.add(part(112, function (v) { v.box(-0.17, 0, -0.09, 0.17, 0.5, 0.09, 'plaster'); v.box(-0.17, 0, -0.095, 0.17, 0.08, 0.095, 'blue'); v.box(-0.05, 0.42, 0.09, 0.05, 0.5, 0.095, SKIN); }));
    var head = new THREE.Group(); head.position.y = 0.5; torso.add(head);
    head.add(part(113, function (v) {
      v.box(-0.13, 0, -0.12, 0.13, 0.26, 0.12, SKIN); v.box(-0.14, 0.18, -0.13, 0.14, 0.28, 0.13, 'woodDark'); v.box(-0.14, 0.03, -0.135, 0.14, 0.18, -0.115, 'woodDark'); v.box(-0.14, 0.08, -0.13, -0.12, 0.2, 0.0, 'woodDark'); v.box(0.12, 0.08, -0.13, 0.14, 0.2, 0.0, 'woodDark');
      v.box(-0.075, 0.13, 0.12, -0.035, 0.165, 0.125, '#1d2b4f'); v.box(0.035, 0.13, 0.12, 0.075, 0.165, 0.125, '#1d2b4f'); v.box(-0.03, 0.07, 0.12, 0.03, 0.085, 0.125, '#c98a6c');
      v.box(-0.26, 0.26, -0.26, 0.26, 0.29, 0.26, 'straw', 0.08); v.box(-0.15, 0.29, -0.15, 0.15, 0.38, 0.15, 'straw', 0.08); v.box(-0.155, 0.29, -0.155, 0.155, 0.32, 0.155, 'blue');
    }));
    function arm(x, seed) { var a = new THREE.Group(); a.position.set(x, 0.46, 0); torso.add(a); a.add(part(seed, function (v) { v.box(-0.04, -0.42, -0.06, 0.04, 0.02, 0.06, 'plaster'); v.box(-0.04, -0.5, -0.06, 0.04, -0.42, 0.06, SKIN); })); return a; }
    var armL = arm(-0.21, 114), armR = arm(0.21, 115);
    /* the knowledge watch on the left wrist: a dark band and a face that glows when it projects the nebula */
    var band = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.035, 0.13), new THREE.MeshStandardMaterial({ color: 0x1b1d2a, roughness: 0.5, metalness: 0.4 }));
    band.position.set(0, -0.4, 0); armL.add(band);
    var faceMat = new THREE.MeshStandardMaterial({ color: 0x0b2a3a, emissive: new THREE.Color(0x35d6ff).convertSRGBToLinear(), emissiveIntensity: 0.6, roughness: 0.3 });
    var face = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.06), faceMat); face.position.set(-0.05, -0.4, 0); armL.add(face);
    function leg(x, seed) {
      var th = new THREE.Group(); th.position.set(x, 0, 0); hips.add(th);
      th.add(part(seed, function (v) { v.box(-0.055, -0.31, -0.07, 0.055, 0, 0.07, 'blueDeep'); }));
      var sh = new THREE.Group(); sh.position.y = -0.31; th.add(sh);
      sh.add(part(seed + 10, function (v) { v.box(-0.055, -0.27, -0.07, 0.055, 0, 0.07, 'blueDeep'); v.box(-0.06, -0.31, -0.08, 0.06, -0.27, 0.1, '#3a2a22'); }));
      return { th: th, sh: sh };
    }
    var legL = leg(-0.075, 116), legR = leg(0.075, 117);
    /* a pose: { y, lean, headX, headY, aLx, aLz, aRx, aRz, tLx, tRx, sLx, sRx } — radians; negative x swings forward */
    g.userData.rig = {
      pose: function (P) {
        body.position.y = P.y || 0; torso.rotation.x = P.lean || 0; head.rotation.x = P.headX || 0; head.rotation.y = P.headY || 0;
        armL.rotation.x = P.aLx || 0; armL.rotation.z = -(P.aLz || 0); armR.rotation.x = P.aRx || 0; armR.rotation.z = P.aRz || 0;
        legL.th.rotation.x = P.tLx || 0; legR.th.rotation.x = P.tRx || 0; legL.sh.rotation.x = P.sLx || 0; legR.sh.rotation.x = P.sRx || 0;
        torso.scale.y = P.breath || 1;
      },
      watch: { face: face, glow: function (k) { faceMat.emissiveIntensity = 0.6 + k * 5; } }
    };
    return g;
  }



  /* ---------------------------------------------------------------- desk and chair styles (the same footprint: top 2.1 × 0.83 m
     at 0.78 m, chair centred at (0, -1.18)), so every thing on the desk keeps its place. Explicit colours: no theme recolours them. */
  /* Presidential: a double-pedestal mahogany desk, gilt edge, green leather top, a banker's lamp; a tall tufted leather chair */
  function deskPresident(g) {
    var v = new VB(3601), z0 = -2.38, z1 = -1.55, M = '#5a2a1c', MD = '#43201a', ML = '#74382a', G = '#c9a24a', i;
    v.box(-1.07, 0.725, z0 - 0.02, 1.07, 0.78, z1 + 0.02, M, 0.02);
    v.box(-1.07, 0.77, z0 - 0.02, 1.07, 0.78, z0 - 0.005, G); v.box(-1.07, 0.77, z1 + 0.005, 1.07, 0.78, z1 + 0.02, G);
    v.box(-1.07, 0.77, z0, -1.055, 0.78, z1, G); v.box(1.055, 0.77, z0, 1.07, 0.78, z1, G);
    v.box(-0.95, 0.78, z0 + 0.1, 0.95, 0.782, z1 - 0.1, '#2f5a3c');                                   // leather inlay
    v.box(-0.93, 0.782, z0 + 0.12, 0.93, 0.783, z0 + 0.13, G); v.box(-0.93, 0.782, z1 - 0.13, 0.93, 0.783, z1 - 0.12, G);
    [-1, 1].forEach(function (sg) {
      var x0 = sg < 0 ? -1.02 : 0.42, x1 = sg < 0 ? -0.42 : 1.02;
      v.box(x0 - 0.02, 0, z0 + 0.02, x1 + 0.02, 0.08, z1 - 0.02, MD);                                 // plinth
      v.box(x0, 0.08, z0 + 0.04, x1, 0.725, z1 - 0.04, M, 0.03);
      for (i = 0; i < 3; i++) { var y = 0.13 + i * 0.19; v.box(x0 + 0.04, y, z1 - 0.045, x1 - 0.04, y + 0.16, z1 - 0.035, ML); v.box((x0 + x1) / 2 - 0.05, y + 0.07, z1 - 0.035, (x0 + x1) / 2 + 0.05, y + 0.09, z1 - 0.02, G); }   // drawers
      v.box(x0 + 0.05, 0.14, z0 + 0.035, x1 - 0.05, 0.66, z0 + 0.045, ML); v.box(x0 + 0.1, 0.2, z0 + 0.025, x1 - 0.1, 0.6, z0 + 0.035, M);   // carved panel
    });
    v.box(-0.42, 0.55, z0 + 0.04, 0.42, 0.725, z0 + 0.08, M); v.box(-0.36, 0.58, z0 + 0.025, 0.36, 0.7, z0 + 0.04, ML);    // centre modesty panel
    v.box(-0.42, 0.62, z1 - 0.08, 0.42, 0.725, z1 - 0.04, ML); v.box(-0.06, 0.66, z1 - 0.04, 0.06, 0.68, z1 - 0.025, G);  // centre drawer
    /* banker's lamp (green glass shade) and a brass pen cup */
    v.cb(-0.86, 0.783, -2.2, 0.14, 0.02, 0.1, G); v.cb(-0.86, 0.8, -2.2, 0.02, 0.2, 0.02, G);
    v.box(-1.0, 0.98, -2.24, -0.72, 1.04, -2.16, '#1f6b46'); v.box(-0.99, 1.04, -2.23, -0.73, 1.05, -2.17, '#2a8a5c');
    v.cb(0.96, 0.783, -2.24, 0.07, 0.09, 0.07, G); v.cb(0.95, 0.87, -2.245, 0.012, 0.07, 0.012, '#1d2b4f'); v.cb(0.975, 0.87, -2.235, 0.012, 0.09, 0.012, '#7a2a2a');
    g.add(v.mesh());
    var b = new VB(3602); b.box(-0.98, 0.975, -2.23, -0.74, 0.98, -2.17, '#fff1c8'); g.add(b.mesh(MAT.glow(), true));
  }
  function chairPresident(g) {
    var v = new VB(3611), cx = 0, cz = -1.18, L = '#5a1e1a', LD = '#43150f', G = '#c9a24a', i, j;
    v.cb(cx, 0, cz, 0.62, 0.04, 0.62, '#2b2b2b'); v.cb(cx, 0.04, cz, 0.08, 0.32, 0.08, '#3a3a3a');           // swivel base
    v.box(cx - 0.3, 0.36, cz - 0.27, cx + 0.3, 0.5, cz + 0.27, L, 0.03); v.box(cx - 0.28, 0.5, cz - 0.25, cx + 0.28, 0.53, cz + 0.22, LD);
    v.box(cx - 0.3, 0.5, cz + 0.2, cx + 0.3, 1.38, cz + 0.32, L, 0.03);                                     // tall back
    for (i = 0; i < 4; i++) for (j = 0; j < 3; j++) v.cb(cx - 0.18 + j * 0.18, 0.66 + i * 0.17, cz + 0.195, 0.025, 0.025, 0.01, LD);   // tufts
    v.box(cx - 0.32, 1.32, cz + 0.18, cx + 0.32, 1.42, cz + 0.33, L);
    [-1, 1].forEach(function (sg) { v.box(cx + sg * 0.3 - (sg > 0 ? 0 : 0.08), 0.5, cz - 0.24, cx + sg * 0.3 + (sg > 0 ? 0.08 : 0), 0.72, cz + 0.3, L); v.box(cx + sg * 0.3 - (sg > 0 ? 0 : 0.09), 0.72, cz - 0.26, cx + sg * 0.3 + (sg > 0 ? 0.09 : 0), 0.76, cz + 0.3, LD); });   // rolled arms
    for (i = 0; i < 12; i++) { v.cb(cx - 0.3 + i * 0.055, 0.495, cz - 0.272, 0.012, 0.012, 0.006, G); }   // nail trim
    g.add(v.mesh());
  }
  /* Studio (an Apple-like setup, no logos): a white-oak top on aluminium legs, a slim display on its stand, a small aluminium
     desktop box, a white keyboard, an aluminium task light; a graphite mesh work chair */
  function deskStudio(g) {
    var v = new VB(3621), z0 = -2.38, z1 = -1.55, A = '#c9ccd1', AD = '#9fa3aa', O = '#e8d9bf', i;
    v.box(-1.05, 0.755, z0, 1.05, 0.78, z1, O, 0.02); v.box(-1.05, 0.752, z0, 1.05, 0.755, z1, '#d9c8aa');
    [-0.97, 0.91].forEach(function (x) { v.box(x, 0, z0 + 0.05, x + 0.06, 0.04, z1 - 0.05, A); v.box(x, 0.04, (z0 + z1) / 2 - 0.03, x + 0.06, 0.752, (z0 + z1) / 2 + 0.03, A); v.box(x, 0.71, z0 + 0.08, x + 0.06, 0.752, z1 - 0.08, A); });
    v.box(-0.85, 0.68, z0 + 0.06, 0.85, 0.71, z0 + 0.12, AD);                                                // cable tray
    /* the display: an aluminium stand, a black-bezel panel, behind the typewriter's place */
    v.box(0.05, 0.78, -2.36, 0.25, 0.79, -2.22, A); v.box(0.12, 0.79, -2.34, 0.18, 1.0, -2.31, A);
    v.box(-0.24, 0.92, -2.33, 0.54, 1.38, -2.3, '#1a1a1c'); v.box(-0.25, 0.915, -2.335, 0.55, 0.93, -2.295, A);
    /* the desktop box (ports on its front), the keyboard */
    v.box(0.8, 0.78, -2.36, 1.0, 0.875, -2.16, A); v.box(0.81, 0.875, -2.35, 0.99, 0.878, -2.17, AD);
    for (i = 0; i < 3; i++) v.box(0.83 + i * 0.03, 0.8, -2.161, 0.845 + i * 0.03, 0.81, -2.158, '#2b2b2b');
    v.box(-0.06, 0.78, -1.98, 0.3, 0.792, -1.86, '#f2f2f0'); for (i = 0; i < 4; i++) v.box(-0.05, 0.792, -1.97 + i * 0.027, 0.29, 0.793, -1.96 + i * 0.027, '#dcdcda');
    /* task light */
    v.cb(-0.86, 0.78, -2.2, 0.1, 0.012, 0.1, A); v.cb(-0.86, 0.79, -2.2, 0.014, 0.36, 0.014, A); v.box(-0.86, 1.14, -2.21, -0.64, 1.16, -2.19, A);
    g.add(v.mesh());
    var b = new VB(3622);
    var bands = ['#2d5bd6', '#4f6fe0', '#7a5fd8', '#b25fc4', '#e07aa0', '#f2a37a'];
    bands.forEach(function (c, k) { b.box(-0.22, 0.94 + k * 0.071, -2.299, 0.52, 0.94 + (k + 1) * 0.071, -2.298, c); });   // the screen, lit
    b.box(-0.72, 1.135, -2.205, -0.66, 1.14, -2.195, '#fff6e0');
    g.add(b.mesh(MAT.glow(0.95), true));
  }
  function chairStudio(g) {
    var v = new VB(3631), cx = 0, cz = -1.18, A = '#c9ccd1', GR = '#3a3d42', i;
    for (i = 0; i < 5; i++) { var a = i / 5 * Math.PI * 2; v.box(cx + Math.cos(a) * 0.04 - 0.02, 0.04, cz + Math.sin(a) * 0.04 - 0.02, cx + Math.cos(a) * 0.3 + 0.02, 0.07, cz + Math.sin(a) * 0.3 + 0.02, A); v.cb(cx + Math.cos(a) * 0.3, 0, cz + Math.sin(a) * 0.3, 0.05, 0.04, 0.05, '#222'); }
    v.cb(cx, 0.07, cz, 0.05, 0.36, 0.05, A);
    v.box(cx - 0.25, 0.43, cz - 0.24, cx + 0.25, 0.49, cz + 0.22, GR, 0.03);
    v.box(cx - 0.23, 0.55, cz + 0.2, cx + 0.23, 1.12, cz + 0.24, GR);
    for (i = 0; i < 9; i++) v.box(cx - 0.22, 0.58 + i * 0.06, cz + 0.239, cx + 0.22, 0.585 + i * 0.06, cz + 0.243, '#55595f');   // mesh weave
    v.box(cx - 0.02, 0.45, cz + 0.2, cx + 0.02, 0.6, cz + 0.24, A);
    [-1, 1].forEach(function (sg) { v.box(cx + sg * 0.27 - 0.02, 0.49, cz - 0.02, cx + sg * 0.27 + 0.02, 0.66, cz + 0.02, A); v.box(cx + sg * 0.27 - 0.035, 0.66, cz - 0.14, cx + sg * 0.27 + 0.035, 0.68, cz + 0.08, GR); });
    g.add(v.mesh());
  }
  var DESKS = { classic: [desk, chair], president: [deskPresident, chairPresident], studio: [deskStudio, chairStudio] }, DSTYLE = 'classic';
  function deskAny(g) { (DESKS[DSTYLE] || DESKS.classic)[0](g); }
  function chairAny(g) { (DESKS[DSTYLE] || DESKS.classic)[1](g); }

  function build(scene) {
    TH = null;
    var holder = new THREE.Group(); holder.name = 'env-santorini'; scene.add(holder);
    scene = holder;                                                   // lights and fog target below go into the holder
    var g = new THREE.Group(); g.name = 'santorini-atelier';
    shell(g); rug(g); deskAny(g); chairAny(g); bookshelf(g); cabinet(g); bench(g); plants(g); decor(g);
    var out = outside(g);
    scene.add(g);

    /* light: sky fill, sun through the window (the only shadow caster), a warm pendant */
    var hemi = new THREE.HemisphereLight(0xeaf4ff, 0xe9dcc4, 0.82); scene.add(hemi);
    var sun = new THREE.DirectionalLight(0xfff1d6, 1.15); sun.position.set(-2.6, 5.2, -8.5); sun.target.position.set(0.5, 0.4, 0.6);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    var sc = sun.shadow.camera; sc.left = -5; sc.right = 5; sc.top = 5; sc.bottom = -5; sc.near = 1; sc.far = 22;
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
    scene.add(sun); scene.add(sun.target);
    var lamp = new THREE.PointLight(0xffd9a0, 0.5, 7, 2); lamp.position.set(0, H - 1.15, -0.2); scene.add(lamp);
    var fill = new THREE.PointLight(0xfff4e2, 0.28, 9, 2); fill.position.set(0, 1.6, 1.4); scene.add(fill);
    holder.parent.fog = new THREE.Fog(0xd3e9fa, 60, 330); holder.parent.background = null;

    return {
      id: 'santorini', name: 'Santorini Atelier', group: g, holder: holder, far: 900,
      dispose: function () { disposeTree(holder); }, size: { W: W, D: D, H: H }, out: out,
      /* where the seven things go (position + quarter turn). Phase 4: every environment offers the same anchor names. */
      anchors: {
        'desk.left': { p: [-0.36, 0.78, -1.93], ry: 0 }, 'desk.right': { p: [0.5, 0.78, -1.86], ry: 0 },
        'corner.window': { p: [2.36, 0, -2.06], ry: 0 }, 'wall.left': { p: [-W + 0.005, 1.6, -0.3], ry: Math.PI / 2 },
        'shelf.mid': { p: [2.74, 0.98, -0.82], ry: -Math.PI / 2 }, 'cabinet.top': { p: [2.74, 0.8, 1.2], ry: -Math.PI / 2 },
        'sill.left': { p: [-0.82, WIN.y0, -D - 0.13], ry: 0 },
        /* entry update: the desk keeps a free middle — quill front-left, key front-middle, Mochi right of the planner, the book behind it */
        'desk.quill': { p: [-0.82, 0.78, -1.78], ry: 0.25 }, 'desk.key': { p: [0.1, 0.78, -1.7], ry: 0.3 },
        'desk.mochi': { p: [0.84, 0.78, -1.78], ry: -0.3 }, 'desk.book': { p: [0.6, 0.78, -2.2], ry: 0 },
        'cabinet.left': { p: [2.74, 0.8, 0.72], ry: -Math.PI / 2 }, 'cabinet.right': { p: [2.74, 0.8, 1.66], ry: -Math.PI / 2 },
        'wall.right': { p: [W - 0.005, 1.55, 1.66], ry: -Math.PI / 2 }, 'floor.pack': { p: [-1.45, 0, -1.85], ry: 0.45 }, 'floor.gramo': { p: [2.25, 0, 0.15], ry: -Math.PI / 2 }, 'floor.film': { p: [-1.8, 0, 0.3], ry: 0 },
        'floor.portal': { p: [2.26, 0, 2.4], ry: Math.PI },   // the Times Square archway on the door wall, right of the door
        'floor.window': { p: [-1.2, 0, 2.45], ry: Math.PI, w: 3.0, h: 2.7 },
        'floor.holo': { p: [1.6, 0, 1.05], ry: -Math.PI / 2 }   // the holo lab console, on the open floor right of the room
      },
      desk: { pos: [0, 1.34, -0.92], look: [0, 0.93, -2.2] },
      start: { pos: [0.75, 1.5, 1.75], yaw: 0.18, pitch: -0.1 },
      /* things you cannot walk through (x0, z0, x1, z1) */
      solids: [[-1.1, -2.5, 1.1, -1.5], [-0.26, -1.45, 0.26, -0.92], [2.55, -1.56, 3, -0.04], [2.45, 0.44, 3, 1.96], [-3, -1.06, -2.46, 0.46], [-2.8, 1.6, -2.1, 2.5], [1.9, -2.5, 3, -1.8]],
      avatar: avatar,
      tick: function (t) { out.sea.offset.x = t * 0.004; out.sea.offset.y = Math.sin(t * 0.2) * 0.02; out.clouds.position.x = (t * 0.35) % 40; out.boat.position.x = -14 + ((t * 0.25) % 60); out.boat.rotation.z = Math.sin(t * 0.9) * 0.03; }
    };
  }

  /* ---------------------------------------------------------------- environments (Phase 4)
     Every environment returns the same shape: anchors with the same names (the things are put on them), desk, start,
     solids, optional areas (walkable rectangles beyond the room, e.g. a terrace), avatar, tick(t), setTime(mode), dispose().
     The interior furniture keeps its footprint in every environment, so each thing lands in the same kind of place. */
  var retained = new WeakSet(), released = { geometries: 0, materials: 0, textures: 0, shadowMaps: 0 };
  function assetsOf(tree) {
    var assets = { geometries: new Set(), materials: new Set(), textures: new Set(), shadowMaps: new Set() };
    tree.traverse(function (m) {
      if (m.geometry) assets.geometries.add(m.geometry);
      if (m.shadow && (m.shadow.map || m.shadow.mapPass)) assets.shadowMaps.add(m.shadow);
      if (!m.material) return;
      [].concat(m.material).forEach(function (mat) {
        assets.materials.add(mat);
        Object.keys(mat).forEach(function (key) {
          if (mat[key] && mat[key].isTexture) assets.textures.add(mat[key]);
        });
      });
    });
    return assets;
  }
  function retainTree(o) {
    var assets = assetsOf(o);
    Object.keys(assets).forEach(function (key) { assets[key].forEach(function (a) { retained.add(a); }); });
  }
  function disposeTree(o) {
    if (o.parent) o.parent.remove(o);
    var assets = assetsOf(o);
    Object.keys(assets).forEach(function (key) {
      assets[key].forEach(function (a) {
        if (a === SV.grainMap || retained.has(a)) return;
        a.dispose(); released[key]++;
      });
    });
  }
  var ENVS = [{ id: 'santorini', name: 'Santorini Atelier', zh: '圣托里尼工作室', icon: '🏛', build: build }];
  function register(def) { ENVS = ENVS.filter(function (e) { return e.id !== def.id; }); ENVS.push(def); }
  /* the same day / night for every environment: 0 night … 1 noon, with dawn and dusk tints */
  function timeOfDay(mode) {
    var h;
    if (mode === 'day') h = 13; else if (mode === 'dusk') h = 18.6; else if (mode === 'night') h = 22.5;
    else { var d = new Date(); h = d.getHours() + d.getMinutes() / 60; }
    var sun = Math.sin((h - 6.5) / 13 * Math.PI);                    // > 0 between 6:30 and 19:30
    var light = Math.max(0, Math.min(1, sun * 1.6 + 0.15));
    var dusk = Math.max(0, 1 - Math.abs(sun - 0.08) / 0.32) * (light > 0.02 ? 1 : 0.4);
    return { h: h, light: light, dusk: dusk, night: 1 - light };
  }
  var PT0 = { theme: function (th) { TH = th || null; } };
  root.SpatialRoom = {
    build: function (scene, id) {
      var e = ENVS.filter(function (x) { return x.id === id; })[0] || ENVS[0], r;
      try { r = e.build(scene); if (typeof r.avatar !== 'function') throw new Error('incomplete environment'); }
      catch (err) {                                                     // never a blank room: fall back to the Atelier
        if (root.console) console.warn('Spatial Home: environment ' + e.id + ' failed, using santorini', err);
        for (var i = scene.children.length - 1; i >= 0; i--) if (/^env-/.test(scene.children[i].name || '') ) disposeTree(scene.children[i]);
        PT0.theme(null); e = ENVS[0]; r = e.build(scene);
      }
      r.envId = e.id; return r;
    },
    envs: function () { return ENVS.map(function (e) { return { id: e.id, name: e.name, zh: e.zh, icon: e.icon }; }); },
    register: register, timeOfDay: timeOfDay, disposeTree: disposeTree, retainTree: retainTree,
    releaseStats: function () { return Object.assign({}, released); },
    /* the shared pieces, in another environment's materials */
    parts: {
      theme: function (th) { TH = th || null; }, mk: mk,
      rug: rug, desk: function (g) { var th = TH; if (DSTYLE !== 'classic') TH = null; deskAny(g); TH = th; }, chair: function (g) { var th = TH; if (DSTYLE !== 'classic') TH = null; chairAny(g); TH = th; }, bookshelf: bookshelf,
      deskStyle: function (id) { DSTYLE = DESKS[id] ? id : 'classic'; }, deskStyles: function () { return [['classic', '原版（跟随环境）'], ['president', '总统桌椅'], ['studio', 'Mac Studio 苹果风']]; }, cabinet: cabinet, bench: bench, avatar: avatar,
      size: { W: W, D: D, H: H, T: T },
      anchors: function (sillY) {
        return {
          'desk.left': { p: [-0.36, 0.78, -1.93], ry: 0 }, 'desk.right': { p: [0.5, 0.78, -1.86], ry: 0 },
          'corner.window': { p: [2.36, 0, -2.06], ry: 0 }, 'wall.left': { p: [-W + 0.005, 1.6, -0.3], ry: Math.PI / 2 },
          'shelf.mid': { p: [2.74, 0.98, -0.82], ry: -Math.PI / 2 }, 'cabinet.top': { p: [2.74, 0.8, 1.2], ry: -Math.PI / 2 },
          'sill.left': { p: [-0.82, sillY, -D - 0.13], ry: 0 },
          'desk.quill': { p: [-0.82, 0.78, -1.78], ry: 0.25 }, 'desk.key': { p: [0.1, 0.78, -1.7], ry: 0.3 },
          'desk.mochi': { p: [0.84, 0.78, -1.78], ry: -0.3 }, 'desk.book': { p: [0.6, 0.78, -2.2], ry: 0 },
          'cabinet.left': { p: [2.74, 0.8, 0.72], ry: -Math.PI / 2 }, 'cabinet.right': { p: [2.74, 0.8, 1.66], ry: -Math.PI / 2 },
          'wall.right': { p: [W - 0.005, 1.55, 1.66], ry: -Math.PI / 2 },
          'floor.pack': { p: [-1.45, 0, -1.85], ry: 0.45 },   // the backpack, on the floor left of the desk
          'floor.gramo': { p: [2.25, 0, 0.15], ry: -Math.PI / 2 }, 'floor.film': { p: [-1.8, 0, 0.3], ry: 0 },   // gramophone by the shelf; projector + its screen towards the door wall
          'floor.portal': { p: [2.26, 0, 2.4], ry: Math.PI },
          'floor.window': { p: [-1.2, 0, 2.45], ry: Math.PI, w: 3.0, h: 2.7 },   // the Scenic Window, a wall of glass on the door wall, facing the room   // the Times Square archway on the door wall, right of the door
          'floor.holo': { p: [1.6, 0, 1.05], ry: -Math.PI / 2 }   // the holo lab console, on the open floor right of the room
        };
      },
      solids: function () { return [[-1.1, -2.5, 1.1, -1.5], [-0.26, -1.45, 0.26, -0.92], [2.55, -1.56, 3, -0.04], [2.45, 0.44, 3, 1.96], [-3, -1.06, -2.46, 0.46], [1.9, -2.5, 3, -1.8]]; },
      deskCam: { pos: [0, 1.34, -0.92], look: [0, 0.93, -2.2] }, start: { pos: [0.75, 1.5, 1.75], yaw: 0.18, pitch: -0.1 }
    }
  };
})(window);

/* Minest · Spatial Home — environment "manhattan": New York City — Manhattan Skyline Studio.
   A fictional penthouse studio high over Midtown (the floor is ~240 m up). Warm walnut, glass and stone inside; outside, a real
   3D city: Manhattan's grid of avenues (north–south) and streets (east–west), near / mid / far rings of buildings with setbacks
   and rooftop water tanks, the Empire State Building to the south, the Hudson to the west, traffic on the avenues, clouds,
   lit windows at night, and the sky following the local time (or the setting). Depth comes from geometry plus aerial fog —
   no picture is pasted behind the glass.
   Performance: every building ring is ONE merged mesh with one material (a shared window texture + a night emissive map),
   traffic is one InstancedMesh, nothing outside casts shadows, and lots outside the view wedge are never built. */
(function (root) {
  'use strict';
  var THREE = root.THREE, SV = root.SpatialVoxel, VB = SV.VB, MAT = SV.MAT, SR = root.SpatialRoom, PT = SR.parts;
  var W = PT.size.W, D = PT.size.D, H = 3.1, FLOOR = -240;
  var THEME = {
    woodLight: '#7a4f33', wood: '#5e3b26', woodDark: '#3e2819', blue: '#2b323c', blueDeep: '#1f252d', blueSoft: '#9aa3ad',
    plaster: '#e6e0d6', plaster2: '#d8d0c3', straw: '#b8996a', terracotta: '#8a5a3e', stone: '#cfc7ba', stone2: '#bfb6a8', cream: '#efe4cf',
    gold: '#b97a46', leafDark: '#3d6b3a', coral: '#a8553f'
  };

  /* ------------------------------------------------------------ a merged-box geometry with metre-based UVs (windows) */
  function CityGeo() { this.p = []; this.n = []; this.c = []; this.uv = []; this.i = []; }
  var FACES = [
    { n: [1, 0, 0], v: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], u: 2 }, { n: [-1, 0, 0], v: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], u: 2 },
    { n: [0, 0, 1], v: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], u: 0 }, { n: [0, 0, -1], v: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], u: 0 },
    { n: [0, 1, 0], v: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], top: 1 }, { n: [0, -1, 0], v: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], top: 1 }
  ];
  var SHADE = [0.86, 0.8, 0.94, 0.72, 1.0, 0.5];
  CityGeo.prototype.box = function (x0, y0, z0, x1, y1, z1, col, plain) {
    var c = SV.lin(col), lo = [x0, y0, z0], hi = [x1, y1, z1];
    for (var f = 0; f < 6; f++) {
      var F = FACES[f], base = this.p.length / 3, s = SHADE[f];
      if (f === 5 && y0 > FLOOR + 1) continue;                       // undersides are never seen
      for (var k = 0; k < 4; k++) {
        var q = F.v[k], P = [q[0] ? hi[0] : lo[0], q[1] ? hi[1] : lo[1], q[2] ? hi[2] : lo[2]];
        this.p.push(P[0], P[1], P[2]); this.n.push(F.n[0], F.n[1], F.n[2]); this.c.push(c[0] * s, c[1] * s, c[2] * s);
        if (F.top || plain) this.uv.push(0.004, 0.004);              // roofs and plain boxes sample the wall margin, not a window
        else this.uv.push(P[F.u] / 32, (P[1] - FLOOR) / 57.6);
      }
      this.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  };
  CityGeo.prototype.mesh = function (mat) {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i); g.computeBoundingSphere();
    return new THREE.Mesh(g, mat);
  };

  /* window textures: day (glass in a light frame, tinted by the building's colour) and night (some windows lit) */
  function windowTex(night, seed) {
    var c = document.createElement('canvas'); c.width = 128; c.height = 256; var x = c.getContext('2d'), r = SV.rng(seed), i, j;
    x.fillStyle = night ? '#000' : '#fff'; x.fillRect(0, 0, 128, 256);
    for (i = 0; i < 8; i++) for (j = 0; j < 16; j++) {
      if (night) { var lit = r(); if (lit < 0.42) { x.fillStyle = lit < 0.08 ? '#cfe6ff' : (lit < 0.3 ? '#ffd58f' : '#ffe9bf'); x.fillRect(i * 16 + 3, j * 16 + 3, 10, 11); } }
      else { var g = 90 + ((r() * 40) | 0); x.fillStyle = 'rgb(' + (g - 30) + ',' + (g - 12) + ',' + (g + 18) + ')'; x.fillRect(i * 16 + 3, j * 16 + 3, 10, 11); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(i * 16 + 3, j * 16 + 3, 10, 3); }
    }
    x.fillStyle = night ? '#000' : '#fff'; x.fillRect(0, 0, 2, 2);  // the margin roofs sample
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    return t;
  }

  /* ------------------------------------------------------------ the city */
  var PAL = ['#cfc3ae', '#c9bba2', '#9c5a44', '#8a5442', '#7d5848', '#7f93a8', '#5e6f82', '#4c5a6b', '#e2ddd3', '#bba98c', '#a8a29a', '#d9cbb0'];
  function city(holder) {
    var near = new CityGeo(), far = new CityGeo(), r = SV.rng(1904), i;
    var AVE = 265, ST = 80, ROAD_A = 30, ROAD_S = 18;            // avenue spacing / street spacing / road widths (m)
    var roads = { ave: [], st: [] };
    function tall(x, z) {                                             // Midtown is tall; it falls off to the south and the edges
      var d = Math.sqrt(x * x + z * z), core = Math.max(0, 1 - d / 2600), south = z < -2200 ? Math.max(0.35, 1 - (-z - 2200) / 2600) : 1;
      return core * south;
    }
    function building(G, x0, z0, x1, z1, h, col, detail) {
      var y0 = FLOOR + 0.4, w = x1 - x0, d = z1 - z0;
      if (h > 140 && detail) {                                        // setbacks: the 1916 zoning look
        var t1 = h * (0.45 + r() * 0.15), t2 = h * (0.75 + r() * 0.1);
        G.box(x0, y0, z0, x1, y0 + t1, z1, col);
        var i1 = Math.min(w, d) * 0.12; G.box(x0 + i1, y0 + t1, z0 + i1, x1 - i1, y0 + t2, z1 - i1, col);
        var i2 = Math.min(w, d) * 0.25; G.box(x0 + i2, y0 + t2, z0 + i2, x1 - i2, y0 + h, z1 - i2, col);
        if (r() < 0.35) G.box((x0 + x1) / 2 - 2, y0 + h, (z0 + z1) / 2 - 2, (x0 + x1) / 2 + 2, y0 + h + 14 + r() * 20, (z0 + z1) / 2 + 2, '#a8a29a', true);
      } else {
        G.box(x0, y0, z0, x1, y0 + h, z1, col);
        if (detail) {
          G.box(x0 - 0.5, y0 + h, z0 - 0.5, x1 + 0.5, y0 + h + 1.2, z1 + 0.5, col, true);              // cornice
          if (h < 120 && r() < 0.45) {                                                              // a wooden water tank on legs
            var tx = x0 + 4 + r() * (w - 10), tz = z0 + 4 + r() * (d - 10);
            G.box(tx, y0 + h + 1.2, tz, tx + 5, y0 + h + 4, tz + 5, '#5a4636', true); G.box(tx - 0.3, y0 + h + 4, tz - 0.3, tx + 5.3, y0 + h + 10, tz + 5.3, '#7b5a3e', true);
            G.box(tx + 0.5, y0 + h + 10, tz + 0.5, tx + 4.5, y0 + h + 12, tz + 4.5, '#4a3a2e', true);
          } else if (r() < 0.5) G.box(x0 + w * 0.3, y0 + h + 1.2, z0 + d * 0.3, x0 + w * 0.6, y0 + h + 5, z0 + d * 0.65, '#9a958e', true);
        }
      }
    }
    for (var ax = -14; ax <= 14; ax++) {
      var bx0 = ax * AVE + ROAD_A / 2 - 120, bx1 = bx0 + AVE - ROAD_A;
      roads.ave.push(bx0 - ROAD_A / 2);
      for (var sz = -62; sz <= -1; sz++) {
        var bz0 = sz * ST + ROAD_S / 2, bz1 = bz0 + ST - ROAD_S, cz = (bz0 + bz1) / 2, cx = (bx0 + bx1) / 2;
        if (Math.abs(cx) > -cz * 1.15 + 500) continue;                // outside the view wedge from the window
        if (ax === 0 && sz === -1) continue;                          // our own block
        var dist = Math.sqrt(cx * cx + cz * cz), G = dist < 1500 ? near : far, detail = dist < 1500;
        if (ax === 0 && sz === -14) { esb(near, bx0, bz0, bx1, bz1); continue; }
        G.box(bx0 - 3, FLOOR, bz0 - 3, bx1 + 3, FLOOR + 0.4, bz1 + 3, '#9b968e', true);                  // the block and its sidewalk
        var lots = dist < 1500 ? 3 + ((r() * 3) | 0) : (dist < 2800 ? 2 : 1), x = bx0, k = tall(cx, cz);
        for (i = 0; i < lots; i++) {
          var lw = i === lots - 1 ? bx1 - x : (bx1 - bx0) / lots * (0.7 + r() * 0.6), xa = x, xb = Math.min(bx1, x + lw) - 1; x = xb + 1;
          var hb = 25 + r() * 60 + k * k * (r() < 0.35 ? 260 + r() * 140 : 80 + r() * 80);
          if (r() < 0.06 && k > 0.4 && dist > 700) hb = 320 + r() * 140;                          // a slender supertall now and then, not next door
          /* the studio is ~240 m up: close by, the neighbours stay below it, so you look over their roofs and water tanks */
          if (dist < 900) hb = Math.min(hb, 60 + dist * 0.17 + r() * 30);
          else if (dist < 1400) hb = Math.min(hb, 170 + r() * 160);
          var col = PAL[(r() * PAL.length) | 0];
          if (r() < 0.5 || !detail) building(G, xa, bz0, xb, bz1, hb, col, detail);
          else { var zm = bz0 + (bz1 - bz0) * (0.4 + r() * 0.2); building(G, xa, bz0, xb, zm - 1, hb, col, detail); building(G, xa, zm, xb, bz1, hb * (0.5 + r() * 0.7), PAL[(r() * PAL.length) | 0], detail); }
        }
        if (ax === -14) roads.st.push(bz0 - ROAD_S / 2);
      }
    }
    /* the Hudson to the west, New Jersey low on the far bank */
    far.box(-14 * AVE - 900, FLOOR - 1, -5200, -14 * AVE - 140, FLOOR - 0.6, 600, '#3f5f78', true);
    for (i = 0; i < 40; i++) { var jz = -5000 + i * 130; far.box(-14 * AVE - 1500, FLOOR, jz, -14 * AVE - 950, FLOOR + 20 + r() * 50, jz + 100, '#8c8f94'); }
    var dayT = windowTex(false, 7), nightT = windowTex(true, 11);
    var mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: dayT, emissive: 0xffffff, emissiveMap: nightT, emissiveIntensity: 0 });
    var mNear = near.mesh(mat), mFar = far.mesh(mat); holder.add(mNear); holder.add(mFar);
    var ground = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000), new THREE.MeshLambertMaterial({ color: 0x45484d }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, FLOOR - 0.2, -2400); holder.add(ground);
    return { mat: mat, roads: roads, AVE: AVE };
  }
  /* the Empire State Building, two blocks wide in the grid, south of the studio: setbacks, the mast, the lit crown */
  var ESB = null;
  function esb(G, x0, z0, x1, z1) {
    var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, L = '#d6ccb6', y = FLOOR + 0.4;
    G.box(x0 - 3, FLOOR, z0 - 3, x1 + 3, FLOOR + 0.4, z1 + 3, '#9b968e', true);
    G.box(cx - 92, y, cz - 28, cx + 92, y + 25, cz + 28, L);
    G.box(cx - 70, y + 25, cz - 24, cx + 70, y + 85, cz + 24, L);
    G.box(cx - 46, y + 85, cz - 20, cx + 46, y + 250, cz + 20, L);
    G.box(cx - 36, y + 250, cz - 16, cx + 36, y + 265, cz + 16, L);
    G.box(cx - 28, y + 265, cz - 14, cx + 28, y + 320, cz + 14, L);
    G.box(cx - 20, y + 320, cz - 12, cx + 20, y + 345, cz + 12, L, true);
    G.box(cx - 14, y + 345, cz - 10, cx + 14, y + 362, cz + 10, L, true);
    G.box(cx - 9, y + 362, cz - 8, cx + 9, y + 381, cz + 8, '#cfc5b0', true);
    G.box(cx - 4, y + 381, cz - 4, cx + 4, y + 404, cz + 4, '#b9b2a4', true);
    G.box(cx - 1.2, y + 404, cz - 1.2, cx + 1.2, y + 443, cz + 1.2, '#8f8a82', true);
    ESB = { cx: cx, cz: cz, y: y };
  }
  function esbCrown(holder) {
    if (!ESB) return null;
    var v = new VB(2301), cx = ESB.cx, cz = ESB.cz, y = ESB.y;
    v.box(cx - 20.5, y + 320, cz - 12.5, cx + 20.5, y + 345, cz + 12.5, '#fff1c8'); v.box(cx - 14.5, y + 345, cz - 10.5, cx + 14.5, y + 362, cz + 10.5, '#fff6dc');
    v.box(cx - 9.5, y + 362, cz - 8.5, cx + 9.5, y + 381, cz + 8.5, '#ffffff'); v.box(cx - 1.5, y + 438, cz - 1.5, cx + 1.5, y + 444, cz + 1.5, '#ff4a3a');
    var m = new THREE.Mesh(v.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: true }));
    holder.add(m); return m;
  }

  /* ------------------------------------------------------------ traffic: one InstancedMesh, cars on the avenues and streets */
  function traffic(holder, C) {
    var N = 260, geo = new THREE.BoxGeometry(2.2, 1.6, 4.8), mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    var im = new THREE.InstancedMesh(geo, mat, N); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); holder.add(im);
    var r = SV.rng(55), cars = [], m4 = new THREE.Matrix4(), col = new THREE.Color(), DAY = ['#f3c21b', '#f3c21b', '#2b2f36', '#d9dde2', '#6e7681', '#1d3b6e', '#8e1f1f'];
    var aves = C.roads.ave.filter(function (x) { return Math.abs(x) < 2000; }), sts = C.roads.st.filter(function (z) { return z > -2400 && z < -150; });
    for (var i = 0; i < N; i++) {
      var onAve = i % 3 !== 0, dir = r() < 0.5 ? 1 : -1;
      cars.push(onAve ? { ave: 1, x: aves[(r() * aves.length) | 0] + (dir > 0 ? 6 : -6) + (r() - 0.5) * 6, z: -150 - r() * 2600, dir: dir, sp: 9 + r() * 7, day: DAY[(r() * DAY.length) | 0] }
        : { ave: 0, z: sts[(r() * sts.length) | 0] + (dir > 0 ? 3 : -3), x: -2000 + r() * 4000, dir: dir, sp: 7 + r() * 5, day: DAY[(r() * DAY.length) | 0] });
    }
    var lastNight = -1;
    function paint(night) {
      var n = night > 0.5 ? 1 : 0; if (n === lastNight) return; lastNight = n;
      cars.forEach(function (c, i) { col.set(n ? ((c.ave ? c.dir < 0 : c.dir > 0) ? '#fff2c6' : '#ff3b2f') : c.day); im.setColorAt(i, col); });
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
    }
    return {
      tick: function (dt, night) {
        paint(night);
        for (var i = 0; i < N; i++) {
          var c = cars[i];
          if (c.ave) { c.z += c.dir * c.sp * dt; if (c.z > -150) c.z = -2750; if (c.z < -2750) c.z = -150; m4.makeTranslation(c.x, FLOOR + 1.2, c.z); }
          else { c.x += c.dir * c.sp * dt; if (c.x > 2000) c.x = -2000; if (c.x < -2000) c.x = 2000; m4.makeRotationY(Math.PI / 2).setPosition(c.x, FLOOR + 1.2, c.z); }
          im.setMatrixAt(i, m4);
        }
        im.instanceMatrix.needsUpdate = true;
      }
    };
  }

  /* ------------------------------------------------------------ sky, clouds, light by the time of day */
  function sky(holder) {
    var sg = new THREE.SphereGeometry(4600, 24, 12), col = new Float32Array(sg.attributes.position.count * 3);
    sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    var m = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
    holder.add(m);
    var top = new THREE.Color(), hor = new THREE.Color(), t = new THREE.Color();
    return {
      set: function (a, b) {
        top.set(a).convertSRGBToLinear(); hor.set(b).convertSRGBToLinear(); var P = sg.attributes.position;
        for (var i = 0; i < P.count; i++) { var k = Math.max(0, Math.min(1, (P.getY(i) + 300) / 2400)); t.copy(hor).lerp(top, Math.pow(k, 0.55)); col[i * 3] = t.r; col[i * 3 + 1] = t.g; col[i * 3 + 2] = t.b; }
        sg.attributes.color.needsUpdate = true;
      }
    };
  }
  function clouds(holder) {
    var v = new VB(2401), r = v.r, i, k;
    for (i = 0; i < 16; i++) {
      var ox = -2600 + r() * 5200, oy = 120 + r() * 260, oz = -600 - r() * 3600, n = 4 + ((r() * 5) | 0);
      for (k = 0; k < n; k++) v.box(ox + k * 60 - r() * 40, oy + r() * 20, oz - r() * 50, ox + k * 60 + 90 + r() * 60, oy + 25 + r() * 35, oz + 60 + r() * 40, '#ffffff');
    }
    var mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false });
    var m = new THREE.Mesh(v.geometry(), mat); holder.add(m); return { mesh: m, mat: mat };
  }

  /* ------------------------------------------------------------ the studio */
  function shell(g) {
    var v = new VB(2001), x, z;
    /* walnut floor in long planks */
    v.box(-W - 0.3, -0.2, -D - 0.32, W + 0.3, -0.02, D + 0.3, '#3a261a');
    for (z = -D - 0.3; z < D; z += 0.18) for (x = -W - 0.3 + ((z * 37) % 1.2); x < W; x += 2.4) v.box(Math.max(-W - 0.3, x), -0.02, z + 0.004, Math.min(W + 0.3, x + 2.38), 0, z + 0.176, ((x * 13 + z * 7) & 1) ? '#6b4430' : '#74503a', 0.08);
    /* left: walnut panelling with grooves · right: travertine · door wall: warm grey */
    v.box(-W - 0.3, 0, -D - 0.3, -W, H, D + 0.3, '#5e3b26');
    for (z = -D; z < D; z += 0.6) v.box(-W, 0, z, -W + 0.006, H, z + 0.012, '#3e2819');
    v.box(W, 0, -D - 0.3, W + 0.3, H, D + 0.3, '#d9cdb9', 0.04);
    for (var y = 0.5; y < H; y += 0.5) v.box(W - 0.004, y, -D, W, y + 0.008, D, '#c9bba3');
    v.box(-W, 0, D, W, H, D + 0.3, '#cbc5bc');
    v.box(-W - 0.3, H, -D - 0.32, W + 0.3, H + 0.25, D + 0.3, '#ece8e1');
    v.box(-W, H - 0.04, -D - 0.3, W, H, -D + 0.1, '#2b2a28');                                      // a dark reveal over the glass
    /* the glass wall: bronze mullions, a transom, a walnut ledge for small things */
    for (x = -W; x <= W + 0.01; x += 1.2) v.box(x - 0.025, 0, -D - 0.3, x + 0.025, H, -D - 0.24, '#4a3b2c');
    v.box(-W, 2.78, -D - 0.3, W, 2.83, -D - 0.24, '#4a3b2c'); v.box(-W, 0, -D - 0.3, W, 0.06, -D - 0.2, '#4a3b2c');
    v.box(-1.62, 0.9, -D - 0.24, -0.08, 0.95, -D + 0.0, '#6b4430'); v.box(-1.62, 0.86, -D - 0.24, -1.57, 0.9, -D + 0.0, '#4a3b2c'); v.box(-0.13, 0.86, -D - 0.24, -0.08, 0.9, -D + 0.0, '#4a3b2c');
    g.add(v.mesh());
    var pane = new THREE.Mesh(new THREE.PlaneGeometry(2 * W, H), new THREE.MeshPhongMaterial({ color: 0xbfd6e6, transparent: true, opacity: 0.07, shininess: 160, specular: 0xffffff, depthWrite: false }));
    pane.position.set(0, H / 2, -D - 0.27); g.add(pane);
    /* ceiling light lines */
    var lv = new VB(2002); lv.box(-1.9, H - 0.02, -0.4, 1.9, H, -0.34, '#fff4dc'); lv.box(-1.9, H - 0.02, 1.2, 1.9, H, 1.26, '#fff4dc');
    g.add(lv.mesh(MAT.glow(), true));
  }
  function decor(g) {
    var v = new VB(2011), i;
    /* a linear pendant over the desk */
    v.box(-0.6, 2.18, -1.98, 0.6, 2.22, -1.92, '#2b2a28'); v.box(-0.4, 2.22, -1.96, -0.39, H, -1.95, '#2b2a28'); v.box(0.39, 2.22, -1.96, 0.4, H, -1.95, '#2b2a28');
    /* an arc floor lamp by the sofa, a fiddle-leaf fig in a stone pot */
    v.cb(-2.3, 0, 0.8, 0.28, 0.05, 0.28, '#cfc7ba'); v.box(-2.32, 0.05, 0.78, -2.28, 1.9, 0.82, '#2b2a28'); v.box(-2.32, 1.86, 0.78, -1.7, 1.9, 0.82, '#2b2a28');
    v.cb(-1.7, 1.66, 0.8, 0.22, 0.2, 0.22, '#e8e2d8');
    v.cb(-2.55, 0, 1.95, 0.4, 0.42, 0.4, '#cfc7ba', 0.04); v.box(-2.57, 0.42, 1.93, -2.53, 1.3, 1.97, '#5e3b26');
    v.ball(-2.55, 1.45, 1.95, 0.36, 0.09, null, 0.2, false, function (rr) { return rr() < 0.7 ? (rr() < 0.5 ? '#3d6b3a' : '#4f8247') : null; });
    /* a framed print of the grid on the door wall */
    v.box(-1.3, 1.25, D - 0.04, 0.3, 2.15, D, '#2b2a28'); v.box(-1.25, 1.3, D - 0.05, 0.25, 2.1, D - 0.04, '#efe9df');
    for (i = 0; i < 9; i++) v.box(-1.15 + i * 0.16, 1.4, D - 0.055, -1.1 + i * 0.16, 1.45 + ((i * 7) % 5) * 0.11, D - 0.05, i === 4 ? '#b97a46' : '#3a3f47');
    /* coffee-table books on the stone cabinet's free end */
    v.box(2.58, 0.8, 0.52, 2.92, 0.84, 0.6, '#1f252d'); v.box(2.6, 0.84, 0.53, 2.9, 0.87, 0.59, '#b97a46');
    g.add(v.mesh());
    var b = new VB(2012); b.box(-0.58, 2.17, -1.97, 0.58, 2.18, -1.93, '#fff1cf'); b.cb(-1.7, 1.64, 0.8, 0.16, 0.02, 0.16, '#fff1cf'); g.add(b.mesh(MAT.glow(), true));
  }

  function build(scene) {
    var holder = new THREE.Group(); holder.name = 'env-manhattan'; scene.add(holder);
    var g = new THREE.Group(); holder.add(g);
    PT.theme(THEME);
    shell(g); PT.rug(g); PT.desk(g); PT.chair(g); PT.bookshelf(g); PT.cabinet(g); PT.bench(g); decor(g);
    PT.theme(null);
    var out = new THREE.Group(); holder.add(out);
    var C = city(out), crown = esbCrown(out), cars = traffic(out, C), S = sky(out), CL = clouds(out);

    var hemi = new THREE.HemisphereLight(0xe6effa, 0x6b5a4a, 0.8); holder.add(hemi);
    var sun = new THREE.DirectionalLight(0xfff1d6, 1.0); sun.position.set(-4, 6, -8); sun.target.position.set(0.5, 0.4, 0.6);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -5; sc.right = 5; sc.top = 5; sc.bottom = -5; sc.near = 1; sc.far = 22;
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; holder.add(sun); holder.add(sun.target);
    var lamp = new THREE.PointLight(0xffd9a0, 0.3, 6, 2); lamp.position.set(0, 2.1, -1.95); holder.add(lamp);
    var floorLamp = new THREE.PointLight(0xffd9a0, 0.2, 5, 2); floorLamp.position.set(-1.7, 1.55, 0.8); holder.add(floorLamp);
    var fill = new THREE.PointLight(0xfff4e2, 0.25, 9, 2); fill.position.set(0, 2.6, 1.0); holder.add(fill);
    scene.fog = new THREE.Fog(0xd8e4ef, 260, 3400); scene.background = null;

    var mode = 'auto', lastApply = -99;
    function c3(a, b, k) { return new THREE.Color(a).lerp(new THREE.Color(b), k); }
    function apply() {
      var T = SR.timeOfDay(mode), L = T.light, K = T.dusk, N = T.night;
      var top = c3('#08102a', '#5b9be0', L), hor = c3('#1c2848', '#d9e8f5', L); top.lerp(new THREE.Color('#47568f'), K * 0.5); hor.lerp(new THREE.Color('#f6a77d'), K * 0.75);
      S.set(top, hor); scene.fog.color.copy(hor); scene.fog.far = 3400 - N * 900;
      sun.intensity = 0.15 + 0.95 * L; sun.color.copy(c3('#9fb4ff', '#fff1d6', L)).lerp(new THREE.Color('#ffb36b'), K * 0.7);
      hemi.intensity = 0.35 + 0.5 * L; hemi.color.copy(c3('#5a6a96', '#e6effa', L));
      C.mat.emissiveIntensity = Math.min(1, N * 1.3 + K * 0.25); C.mat.color.setScalar(0.45 + 0.55 * L);
      if (crown) crown.material.opacity = Math.min(1, N * 1.4);
      CL.mat.color.copy(c3('#2e3550', '#ffffff', L)).lerp(new THREE.Color('#ffc6a8'), K * 0.6);
      lamp.intensity = 0.25 + 0.6 * N; floorLamp.intensity = 0.15 + 0.6 * N; fill.intensity = 0.2 + 0.25 * N;
      return N;
    }
    var night = apply(), last = 0;
    return {
      id: 'manhattan', name: 'Manhattan Skyline Studio', group: g, holder: holder, far: 5200, size: { W: W, D: D, H: H },
      anchors: PT.anchors(0.95), desk: PT.deskCam, start: PT.start, solids: PT.solids(), avatar: PT.avatar,
      setTime: function (m) { mode = m || 'auto'; night = apply(); },
      tick: function (t) {
        var dt = Math.min(0.1, Math.max(0, t - last)); last = t;
        if (t - lastApply > 20) { lastApply = t; night = apply(); }        // the real clock moves slowly
        cars.tick(dt, night);
        CL.mesh.position.x = ((t * 4) % 1200) - 600;
      },
      dispose: function () { SR.disposeTree(holder); scene.fog = null; }
    };
  }
  SR.register({ id: 'manhattan', name: 'Manhattan Skyline Studio', zh: '纽约曼哈顿高层工作室', icon: '🏙', build: build });
})(window);

/* Minest · Spatial Home — environment "alpine": Alpine Meadow Chalet (阿尔卑斯高山草甸木屋).
   A Swiss chalet room in summer: log walls, ceiling beams, larch floor, a stone fireplace, and one wide horizontal window the
   desk looks through. Outside, three depths: the meadow right under the window (wildflowers, a split-rail fence, grass that
   moves), the middle distance (rolling slopes and pine forest), and far away a snow massif after the Eiger – Mönch – Jungfrau
   line. A small terrace through the glass door is walkable (areas). Day / night / dusk alpenglow from the local time.
   Performance: each depth is one merged mesh (no shadows outside), cell size grows with distance, the grass is one
   InstancedMesh swayed in its vertex shader, and the far range lives in aerial fog. */
(function (root) {
  'use strict';
  var THREE = root.THREE, SV = root.SpatialVoxel, VB = SV.VB, MAT = SV.MAT, SR = root.SpatialRoom, PT = SR.parts;
  var W = PT.size.W, D = PT.size.D, H = 3.1;
  var WIN = { x0: -1.75, x1: 2.5, y0: 0.95, y1: 2.62 }, DOOR = { x0: -2.75, x1: -1.95, y1: 2.15 };
  var THEME = {
    woodLight: '#c48a50', wood: '#9a6436', woodDark: '#6b4423', blue: '#a8322a', blueDeep: '#7a241e', blueSoft: '#e9dcc0',
    plaster: '#efe5d0', plaster2: '#e2d5bb', stone: '#b9b2a6', stone2: '#a69f93', cream: '#f3ead8', straw: '#d2ad6a', terracotta: '#9a5b3a',
    gold: '#c9a25a', coral: '#c7463a'
  };
  function hash(x, z) { var s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
  function noise(x, z) {                                             // smooth value noise
    var xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
    var a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  /* the land: d = distance out from the window wall. A meadow falling gently from the chalet, a valley, then the massif. */
  var PEAKS = [
    { x: -1150, d: 3300, h: 1150, s: 360, p: 0.5 },                  // a sharp, steep peak (after the Eiger)
    { x: 150, d: 3650, h: 1080, s: 380, p: 1.6 },                    // a rounded snow dome (after the Mönch)
    { x: 1350, d: 3950, h: 1280, s: 460, p: 0.75 },                   // a broad crowned summit with shoulders (after the Jungfrau)
    { x: 1950, d: 3700, h: 820, s: 300, p: 1.2 }, { x: -2100, d: 3500, h: 760, s: 420, p: 1.2 }
  ];
  function land(x, d) {
    var h = -0.8 - d * 0.035 + (noise(x / 14, d / 14) - 0.5) * 1.2;
    h += Math.max(0, d - 120) * 0.035 - Math.max(0, d - 450) * 0.02;   // the valley, then the far side rising
    h += (noise(x / 160, d / 160) - 0.4) * Math.min(1, d / 300) * 70;  // rolling slopes
    var ridge = 480 * Math.exp(-Math.pow((d - 3500) / 700, 2)) * (0.8 + 0.4 * noise(x / 400, 3));
    var m = 0; PEAKS.forEach(function (P) { var g = Math.exp(-((x - P.x) * (x - P.x) + (d - P.d) * (d - P.d)) / (2 * P.s * P.s)); m = Math.max(m, P.h * Math.pow(g, 1 / P.p)); });
    return h + Math.max(ridge, m) * Math.min(1, Math.max(0, (d - 1200) / 900)) + (d > 1500 ? (noise(x / 60, d / 60) - 0.5) * 60 : 0);
  }

  function terrain(holder) {
    /* three rings, cell size growing with distance; each one merged mesh */
    function ring(seed, d0, d1, cell, xmax, colour) {
      var v = new VB(seed), d, x;
      for (d = d0; d < d1; d += cell) {
        var half = Math.min(xmax, 40 + d * 1.15);                    // only what the window can see
        for (x = -half; x < half; x += cell) {
          var cx = x + cell / 2, cd = d + cell / 2, h = land(cx, cd), top = Math.round(h / (cell * 0.5)) * cell * 0.5;
          v.box(x, top - cell * 1.6 - 4, -D - 0.3 - d - cell, x + cell, top, -D - 0.3 - d, colour(h, cx, cd, v.r));
        }
      }
      var m = v.mesh(null, true); holder.add(m); return m;
    }
    function grassy(h, x, d, r) { var n = noise(x / 9, d / 9); return n < 0.33 ? '#6fa94f' : (n < 0.7 ? '#7cb85a' : '#8cc363'); }
    function hills(h, x, d) { return h > 260 ? '#8a9a7c' : (noise(x / 40, d / 40) < 0.5 ? '#5f9a48' : '#6aa652'); }
    function massif(h, x, d) {
      var snow = 520 + noise(x / 90, d / 90) * 160;
      if (h > snow) return h > snow + 120 ? '#f4f7fb' : '#e2e8f0';
      if (h > snow - 220) return noise(x / 30, d / 30) < 0.45 ? '#8d8f93' : '#7a7d82';
      return h > 160 ? '#6f8a63' : '#5d8d4a';
    }
    ring(3101, 0.5, 70, 1.5, 70, grassy);
    ring(3102, 70, 700, 10, 900, hills);
    ring(3103, 700, 5200, 45, 3600, massif);
  }
  /* wildflowers, the fence, pines: the near and middle life */
  function meadow(holder) {
    var v = new VB(3201), r = v.r, i, k, FL = ['#f6f2e8', '#f2cf3a', '#9b6fd0', '#e0483e', '#ffffff', '#f29ab8'];
    for (i = 0; i < 520; i++) {
      var x = (r() - 0.5) * 70, d = 1 + r() * 55, h = land(x, d), top = Math.round(h / 0.75) * 0.75, z = -D - 0.3 - d;
      v.box(x, top, z, x + 0.03, top + 0.18, z + 0.03, '#4f8a3c'); v.box(x - 0.04, top + 0.18, z - 0.04, x + 0.07, top + 0.24, z + 0.07, FL[(r() * FL.length) | 0]);
    }
    /* a split-rail fence across the meadow */
    for (i = 0; i < 26; i++) {
      var fx = -38 + i * 3, fd = 16 + Math.sin(i * 0.4) * 1.5, fh = land(fx, fd), ft = Math.round(fh / 0.75) * 0.75, fz = -D - 0.3 - fd;
      v.box(fx, ft - 0.2, fz, fx + 0.14, ft + 1.1, fz + 0.14, '#8a6a4a');
      if (i < 25) { var nh = Math.round(land(fx + 3, 16 + Math.sin((i + 1) * 0.4) * 1.5) / 0.75) * 0.75; for (k = 0; k < 2; k++) v.box(fx, Math.min(ft, nh) + 0.45 + k * 0.4, fz + 0.03, fx + 3, Math.min(ft, nh) + 0.53 + k * 0.4, fz + 0.11, '#9a7a56'); }
    }
    /* pines: stacked tiers, in bands on the slopes */
    for (i = 0; i < 340; i++) {
      var px = (r() - 0.5) * (300 + i * 3), pd = 45 + r() * 520; if (noise(px / 120, pd / 120) < 0.42) continue;
      if (Math.abs(px) < 30 + pd * 0.45 && pd < 260) continue;                // keep the line of sight to the peaks open
      var ph = land(px, pd), s = 5 + r() * 6, pz = -D - 0.3 - pd, top2 = ph + 1;
      v.box(px - s * 0.06, ph - 2, pz - s * 0.06, px + s * 0.06, top2 + s * 0.3, pz + s * 0.06, '#5b3f2a');
      for (k = 0; k < 4; k++) { var w2 = s * (0.42 - k * 0.09), y0 = top2 + s * (0.2 + k * 0.28); v.box(px - w2, y0, pz - w2, px + w2, y0 + s * 0.3, pz + w2, k % 2 ? '#2f5a34' : '#2a5030', 0.08); }
    }
    /* a hay barn and a far chalet for scale */
    function barn(x, d, s) { var h = land(x, d), z = -D - 0.3 - d; v.box(x - 4 * s, h - 1, z - 3 * s, x + 4 * s, h + 3.2 * s, z + 3 * s, '#8b5a32'); for (k = 0; k < 4; k++) v.box(x - 4.6 * s + k * 0.6 * s, h + 3.2 * s + k * 0.8 * s, z - 3.4 * s, x + 4.6 * s - k * 0.6 * s, h + 3.2 * s + (k + 1) * 0.8 * s, z + 3.4 * s, '#6b4628'); v.box(x - 1, h, z + 3 * s, x + 1, h + 2 * s, z + 3 * s + 0.05, '#4a2f1c'); }
    barn(-24, 34, 1); barn(60, 180, 2.2); barn(-140, 260, 2.4);
    var m = v.mesh(null, true); holder.add(m);
  }
  /* grass that moves: one InstancedMesh, swayed in the vertex shader (tips move, roots stay) */
  function grass(holder) {
    var N = 900, geo = new THREE.BoxGeometry(0.035, 0.32, 0.035); geo.translate(0, 0.16, 0);
    var mat = new THREE.MeshLambertMaterial({ color: 0x6fae4c }), U = { uTime: { value: 0 } };
    mat.onBeforeCompile = function (sh) {
      sh.uniforms.uTime = U.uTime;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n#ifdef USE_INSTANCING\n float ph = instanceMatrix[3].x * 0.9 + instanceMatrix[3].z * 0.6;\n transformed.x += sin(uTime * 1.6 + ph) * 0.06 * position.y / 0.32;\n transformed.z += cos(uTime * 1.1 + ph * 1.3) * 0.035 * position.y / 0.32;\n#endif');
    };
    var im = new THREE.InstancedMesh(geo, mat, N), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), r = SV.rng(3301), col = new THREE.Color();
    for (var i = 0; i < N; i++) {
      var x = (r() - 0.5) * 34, d = 2.6 + r() * 22, h = Math.round(land(x, d) / 0.75) * 0.75;
      p.set(x, h, -D - 0.3 - d); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6); sc.set(1, 0.6 + r() * 0.9, 1);
      im.setMatrixAt(i, m4.compose(p, q, sc)); im.setColorAt(i, col.setHSL(0.26 + r() * 0.05, 0.45, 0.32 + r() * 0.12));
    }
    holder.add(im); return U;
  }
  function sky(holder) {
    var sg = new THREE.SphereGeometry(7000, 24, 12), col = new Float32Array(sg.attributes.position.count * 3);
    sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    holder.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })));
    var top = new THREE.Color(), hor = new THREE.Color(), t = new THREE.Color();
    return { set: function (a, b) { top.copy(a).convertSRGBToLinear(); hor.copy(b).convertSRGBToLinear(); var P = sg.attributes.position; for (var i = 0; i < P.count; i++) { var k = Math.max(0, Math.min(1, (P.getY(i) + 200) / 3600)); t.copy(hor).lerp(top, Math.pow(k, 0.6)); col[i * 3] = t.r; col[i * 3 + 1] = t.g; col[i * 3 + 2] = t.b; } sg.attributes.color.needsUpdate = true; } };
  }
  function clouds(holder) {
    var v = new VB(3401), r = v.r, i, k;
    for (i = 0; i < 18; i++) { var ox = -4000 + r() * 8000, oy = 900 + r() * 700, oz = -1500 - r() * 4000, n = 4 + ((r() * 4) | 0); for (k = 0; k < n; k++) v.box(ox + k * 120 - r() * 60, oy + r() * 40, oz - r() * 80, ox + k * 120 + 180 + r() * 100, oy + 50 + r() * 70, oz + 120 + r() * 80, '#ffffff'); }
    var mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false });
    var m = new THREE.Mesh(v.geometry(), mat); holder.add(m); return { mesh: m, mat: mat };
  }

  /* ------------------------------------------------------------ the chalet room */
  function logs(v, x0, x1, z0, z1, y0, y1, along) {                // a log wall: courses of rounded logs, alternating tones
    for (var y = y0, i = 0; y < y1 - 0.001; y += 0.2, i++) {
      var t = Math.min(y1, y + 0.2), col = i % 2 ? '#a86d3c' : '#b47a45';
      v.box(x0, y, z0, x1, t, z1, col, 0.06);
      if (along === 'x') v.box(x0, y + 0.085, z0 - 0.012, x1, y + 0.115, z1 + 0.012, '#7d4f2b'); else v.box(x0 - 0.012, y + 0.085, z0, x1 + 0.012, y + 0.115, z1, '#7d4f2b');
    }
  }
  function shell(g) {
    var v = new VB(3001), x, z;
    v.box(-W - 0.3, -0.2, -D - 0.3, W + 0.3, -0.02, D + 0.3, '#7a5233');
    for (x = -W; x < W; x += 0.3) v.box(x + 0.006, -0.02, -D - 0.3, x + 0.294, 0, D + 0.3, ((x * 10) | 0) % 2 ? '#c99a62' : '#bf8f58', 0.07);
    logs(v, -W - 0.3, -W, -D - 0.3, D + 0.3, 0, H, 'z'); logs(v, W, W + 0.3, -D - 0.3, D + 0.3, 0, H, 'z'); logs(v, -W, W, D, D + 0.3, 0, H, 'x');
    /* window wall: logs around a wide opening and the terrace door */
    logs(v, -W, W, -D - 0.3, -D, WIN.y1, H, 'x');
    logs(v, WIN.x1, W, -D - 0.3, -D, WIN.y0, WIN.y1, 'x');
    logs(v, DOOR.x1, WIN.x0, -D - 0.3, -D, WIN.y0, WIN.y1, 'x');
    logs(v, -W, DOOR.x0, -D - 0.3, -D, WIN.y0, WIN.y1, 'x');
    g.add(v.mesh());
    /* the door opening: carve the logs below the window back out (a frame and a threshold over them) */
    var dv = new VB(3002);
    dv.box(DOOR.x0 - 0.08, 0, -D - 0.32, DOOR.x0, DOOR.y1 + 0.08, -D + 0.02, '#6b4423'); dv.box(DOOR.x1, 0, -D - 0.32, DOOR.x1 + 0.08, DOOR.y1 + 0.08, -D + 0.02, '#6b4423');
    dv.box(DOOR.x0 - 0.08, DOOR.y1, -D - 0.32, DOOR.x1 + 0.08, DOOR.y1 + 0.08, -D + 0.02, '#6b4423'); dv.box(DOOR.x0, 0, -D - 0.32, DOOR.x1, 0.02, -D + 0.02, '#6b4423');
    /* window frame, mullions, a deep larch sill */
    dv.box(WIN.x0 - 0.08, WIN.y0 - 0.05, -D - 0.32, WIN.x1 + 0.08, WIN.y0, -D + 0.08, '#c48a50');
    dv.box(WIN.x0 - 0.08, WIN.y1, -D - 0.32, WIN.x1 + 0.08, WIN.y1 + 0.08, -D + 0.02, '#6b4423');
    dv.box(WIN.x0 - 0.08, WIN.y0, -D - 0.32, WIN.x0, WIN.y1, -D + 0.02, '#6b4423'); dv.box(WIN.x1, WIN.y0, -D - 0.32, WIN.x1 + 0.08, WIN.y1, -D + 0.02, '#6b4423');
    for (x = WIN.x0 + 1.06; x < WIN.x1 - 0.2; x += 1.06) dv.box(x - 0.03, WIN.y0, -D - 0.26, x + 0.03, WIN.y1, -D - 0.2, '#6b4423');
    /* posts and ceiling beams, a ridge beam */
    [[-W, -D], [W - 0.2, -D], [-W, D - 0.2], [W - 0.2, D - 0.2]].forEach(function (p) { dv.box(p[0], 0, p[1], p[0] + 0.2, H, p[1] + 0.2, '#7d4f2b'); });
    for (z = -D + 0.4; z < D; z += 1.0) dv.box(-W, H - 0.22, z, W, H, z + 0.18, '#7d4f2b', 0.05);
    dv.box(-0.12, H - 0.3, -D, 0.12, H, D, '#6b4423');
    dv.box(-W - 0.3, H, -D - 0.3, W + 0.3, H + 0.25, D + 0.3, '#c99a62');
    g.add(dv.mesh());
    var glassM = new THREE.MeshPhongMaterial({ color: 0xd7ecff, transparent: true, opacity: 0.08, shininess: 160, specular: 0xffffff, depthWrite: false });
    var pane = new THREE.Mesh(new THREE.PlaneGeometry(WIN.x1 - WIN.x0, WIN.y1 - WIN.y0), glassM); pane.position.set((WIN.x0 + WIN.x1) / 2, (WIN.y0 + WIN.y1) / 2, -D - 0.24); g.add(pane);
  }
  /* the wall under the window, open where the terrace door is (and the logs over the door) */
  function lowerWall(g) { var v = new VB(3003); logs(v, -W, DOOR.x0, -D - 0.3, -D, 0, WIN.y0, 'x'); logs(v, DOOR.x1, W, -D - 0.3, -D, 0, WIN.y0, 'x'); logs(v, DOOR.x0, DOOR.x1, -D - 0.3, -D, DOOR.y1, WIN.y1, 'x'); g.add(v.mesh()); }
  function fireplace(g) {
    var v = new VB(3011), r = v.r, x, y;
    for (y = 0; y < H; y += 0.16) for (x = -0.85; x < 0.85; x += 0.28) {
      var w = 0.24 + r() * 0.06, inMouth = y < 0.75 && x > -0.5 && x < 0.45 && y > 0.12; if (inMouth) continue;
      if (y > 1.4 && (x < -0.55 || x > 0.5)) continue;                // the chimney breast narrows
      v.box(x + (y * 7 % 0.14), y, D - 0.45, x + w + (y * 7 % 0.14), y + 0.15, D - 0.02, r() < 0.5 ? '#a8a197' : (r() < 0.5 ? '#948d83' : '#b8b1a6'), 0.08);
    }
    v.box(-0.95, 0, D - 0.62, 0.95, 0.1, D - 0.02, '#8e877d');           // hearth
    v.box(-0.95, 0.8, D - 0.55, 0.95, 0.88, D - 0.02, '#7d4f2b');        // mantel beam
    v.box(-0.45, 0.12, D - 0.4, 0.4, 0.75, D - 0.38, '#2a2522');          // back of the firebox
    v.box(-0.3, 0.12, D - 0.32, 0.25, 0.2, D - 0.24, '#6b4423'); v.box(-0.25, 0.2, D - 0.3, 0.2, 0.27, D - 0.26, '#5b3a20');
    v.box(-0.7, 0.88, D - 0.3, -0.62, 1.05, D - 0.22, '#c9a25a'); v.box(0.5, 0.88, D - 0.3, 0.62, 0.98, D - 0.22, '#e9dcc0');   // a brass candlestick, a little clock
    g.add(v.mesh());
    var fv = new VB(3012); fv.box(-0.22, 0.2, D - 0.32, 0.18, 0.45, D - 0.28, '#ffb347'); fv.box(-0.12, 0.25, D - 0.31, 0.08, 0.58, D - 0.29, '#ffe08a');
    var fire = fv.mesh(MAT.glow(0.9), true); g.add(fire); return fire;
  }
  function decor(g) {
    var v = new VB(3021), i;
    /* a cowbell on a leather strap, a pair of old skis, a lantern by the door */
    v.box(-W + 0.02, 1.9, 1.2, -W + 0.05, 2.3, 1.26, '#5b3a20'); v.cb(-W + 0.12, 1.72, 1.23, 0.12, 0.18, 0.14, '#c9a25a');
    v.box(-W + 0.02, 0.4, 1.7, -W + 0.06, 2.2, 1.78, '#7d4f2b'); v.box(-W + 0.02, 0.4, 1.86, -W + 0.06, 2.2, 1.94, '#7d4f2b');
    v.cb(DOOR.x1 + 0.3, 0, -D + 0.25, 0.18, 0.04, 0.18, '#2a2522'); v.cb(DOOR.x1 + 0.3, 0.04, -D + 0.25, 0.14, 0.26, 0.14, '#3a3330');
    /* red-and-white checked cushions on the bench */
    for (i = 0; i < 6; i++) v.box(-2.98, 0.42, -0.9 + i * 0.2, -2.88, 0.66, -0.72 + i * 0.2, i % 2 ? '#c7463a' : '#f3ead8');
    /* heart cut-outs above the window (the chalet's own ornament) */
    for (i = 0; i < 4; i++) { var hx = -1.2 + i * 1.0; v.box(hx, WIN.y1 + 0.12, -D + 0.005, hx + 0.12, WIN.y1 + 0.22, -D + 0.02, '#7a241e'); }
    g.add(v.mesh());
    var lv = new VB(3022); lv.cb(DOOR.x1 + 0.3, 0.1, -D + 0.25, 0.08, 0.14, 0.08, '#ffd58a'); g.add(lv.mesh(MAT.glow(), true));
  }
  /* the terrace: larch deck, a railing with geraniums, two chairs and a small table */
  function terrace(g) {
    var v = new VB(3031), x, i, Z0 = -D - 0.3, Z1 = -D - 2.8, X0 = -3.5, X1 = 1.9;
    v.box(X0, -0.4, Z1, X1, -0.02, Z0, '#7a5233');
    for (x = X0; x < X1; x += 0.25) v.box(x + 0.005, -0.02, Z1, x + 0.245, 0, Z0, ((x * 8) | 0) % 2 ? '#c99a62' : '#bc8b53', 0.07);
    for (x = X0; x <= X1; x += 0.9) v.box(x, 0, Z1, x + 0.1, 1.05, Z1 + 0.1, '#7d4f2b');
    for (i = 0; i <= 3; i++) { var zz = Z0 - i * 0.9; v.box(X0, 0, zz - 0.1, X0 + 0.1, 1.05, zz, '#7d4f2b'); v.box(X1 - 0.1, 0, zz - 0.1, X1, 1.05, zz, '#7d4f2b'); }
    v.box(X0, 1.0, Z1, X1, 1.08, Z1 + 0.12, '#9a6436'); v.box(X0, 0.5, Z1, X1, 0.56, Z1 + 0.08, '#9a6436');
    v.box(X0, 1.0, Z1, X0 + 0.12, 1.08, Z0, '#9a6436'); v.box(X1 - 0.12, 1.0, Z1, X1, 1.08, Z0, '#9a6436');
    v.box(X0, 0.5, Z1, X0 + 0.08, 0.56, Z0, '#9a6436'); v.box(X1 - 0.08, 0.5, Z1, X1, 0.56, Z0, '#9a6436');
    /* flower boxes on the railing */
    for (i = 0; i < 3; i++) { var bx = X0 + 0.6 + i * 1.7; v.box(bx, 1.08, Z1 - 0.02, bx + 0.9, 1.26, Z1 + 0.22, '#8b5a32'); v.ball(bx + 0.45, 1.3, Z1 + 0.1, 0.24, 0.06, null, 0.2, true, function (rr) { return rr() < 0.55 ? (rr() < 0.6 ? '#d8352a' : '#e85a4f') : (rr() < 0.7 ? '#3f7a3c' : null); }); }
    /* two chairs and a table looking at the peaks */
    [[-2.6, -4.1], [-1.2, -4.1]].forEach(function (p) { v.box(p[0] - 0.25, 0, p[1] - 0.25, p[0] + 0.25, 0.42, p[1] + 0.25, '#9a6436'); v.box(p[0] - 0.25, 0.42, p[1] + 0.18, p[0] + 0.25, 0.9, p[1] + 0.25, '#9a6436'); v.box(p[0] - 0.22, 0.42, p[1] - 0.22, p[0] + 0.22, 0.47, p[1] + 0.18, '#c7463a'); });
    v.cb(-1.9, 0, -3.7, 0.5, 0.5, 0.5, '#7d4f2b'); v.cb(-1.9, 0.5, -3.7, 0.6, 0.04, 0.6, '#c48a50'); v.cb(-1.8, 0.54, -3.7, 0.08, 0.1, 0.08, '#f3ead8');
    g.add(v.mesh());
  }

  function build(scene) {
    var holder = new THREE.Group(); holder.name = 'env-alpine'; scene.add(holder);
    var g = new THREE.Group(); holder.add(g);
    PT.theme(THEME);
    shell(g); lowerWall(g); PT.rug(g); PT.desk(g); PT.chair(g); PT.bookshelf(g); PT.cabinet(g); PT.bench(g);
    PT.theme(null);
    var fire = fireplace(g); decor(g); terrace(g);
    var out = new THREE.Group(); holder.add(out);
    terrain(out); meadow(out); var G = grass(out), S = sky(out), CL = clouds(out);

    var hemi = new THREE.HemisphereLight(0xe9f2ff, 0x6a8a4a, 0.85); holder.add(hemi);
    var sun = new THREE.DirectionalLight(0xfff1d6, 1.1); sun.position.set(5, 7, -6); sun.target.position.set(0.2, 0.3, 0.3);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -6; sc.right = 6; sc.top = 6; sc.bottom = -6; sc.near = 1; sc.far = 26;
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; holder.add(sun); holder.add(sun.target);
    var hearth = new THREE.PointLight(0xffa04a, 0.6, 6, 2); hearth.position.set(0, 0.5, D - 0.6); holder.add(hearth);
    var lamp = new THREE.PointLight(0xffd9a0, 0.3, 7, 2); lamp.position.set(0, H - 0.6, -0.2); holder.add(lamp);
    scene.fog = new THREE.Fog(0xcfe0ef, 1800, 14000); scene.background = null;

    var mode = 'auto', lastApply = -99, last = 0;
    function c3(a, b, k) { return new THREE.Color(a).lerp(new THREE.Color(b), k); }
    function apply() {
      var T = SR.timeOfDay(mode), L = T.light, K = T.dusk, N = T.night;
      var top = c3('#0a1430', '#4f94dd', L), hor = c3('#1f2b4a', '#d6e8f7', L); top.lerp(new THREE.Color('#5a5e9a'), K * 0.4); hor.lerp(new THREE.Color('#f2b08f'), K * 0.7);
      S.set(top, hor); scene.fog.color.copy(hor);
      sun.intensity = 0.12 + 1.0 * L; sun.color.copy(c3('#8fa4ff', '#fff3dc', L)).lerp(new THREE.Color('#ff9a6b'), K * 0.75);   // alpenglow at dusk
      hemi.intensity = 0.3 + 0.55 * L; hemi.color.copy(c3('#4b5a86', '#e9f2ff', L)).lerp(new THREE.Color('#ffc4a8'), K * 0.4);
      CL.mat.color.copy(c3('#2e3550', '#ffffff', L)).lerp(new THREE.Color('#ffc9ad'), K * 0.6);
      lamp.intensity = 0.25 + 0.55 * N; hearth.userData.base = 0.45 + 0.6 * N;
    }
    apply();
    return {
      id: 'alpine', name: 'Alpine Meadow Chalet', group: g, holder: holder, far: 8000, size: { W: W, D: D, H: H },
      anchors: PT.anchors(WIN.y0), start: PT.start, avatar: PT.avatar,
      desk: { pos: PT.deskCam.pos, look: [0, 1.1, -2.2] },   // a little higher than elsewhere: the peaks are the point
      solids: PT.solids().concat([[-0.95, 2.0, 0.95, 2.5]]),
      /* walkable beyond the room: the doorway and the terrace (x0, z0, x1, z1) */
      areas: [[DOOR.x0 + 0.05, -D - 0.6, DOOR.x1 - 0.05, -D + 0.3], [-3.5 + 0.3, -D - 2.8 + 0.3, 1.9 - 0.3, -D - 0.3]],
      setTime: function (m) { mode = m || 'auto'; apply(); },
      tick: function (t) {
        var dt = Math.min(0.1, Math.max(0, t - last)); last = t;
        if (t - lastApply > 20) { lastApply = t; apply(); }
        G.uTime.value = t;
        CL.mesh.position.x = ((t * 6) % 2400) - 1200;
        var f = 0.75 + 0.25 * Math.sin(t * 9.3) * Math.sin(t * 5.1 + 1); fire.material.opacity = 0.75 + 0.25 * f; fire.scale.y = 0.9 + 0.2 * f; hearth.intensity = (hearth.userData.base || 0.5) * (0.8 + 0.3 * f);
      },
      dispose: function () { SR.disposeTree(holder); scene.fog = null; }
    };
  }
  SR.register({ id: 'alpine', name: 'Alpine Meadow Chalet', zh: '阿尔卑斯高山草甸木屋', icon: '🏔', build: build });
})(window);

/* Minest · Spatial Home — environment "train": Rocky Mountain Express · Banff (班夫 · 加拿大落基山脉豪华列车移动办公室).
   A private luxury carriage 12 × 3.2 m running east–west along x: a reading lounge (sofa, cabinet of curios) at the back,
   the office in the middle (desk facing the left windows), a collection end (bookshelf, display cases, the aquarium) and a
   glass-roofed panorama section. Both sides are windows.
   Outside is a real 3D landscape that never loops: the track is cut into 300 m stretches; each stretch's kind comes from its
   index (forest · emerald river · alpine lake · canyon bridge · tunnel) and the ground is ONE continuous height function of
   the track distance, so stretches join without seams. Stretches are built ahead as the train runs and dropped behind.
   Far ranges (snow peaks) are their own 2 km stretches. Parallax is just perspective: everything passes at train speed.
   The carriage itself never moves (so the things in it never drift); the world slides past, and the camera feels a
   very small sway. Day / night / dusk from the local time; lamps come up in tunnels. */
(function (root) {
  'use strict';
  var THREE = root.THREE, SV = root.SpatialVoxel, VB = SV.VB, MAT = SV.MAT, SR = root.SpatialRoom, PT = SR.parts;
  var LEN = 6, WID = 1.6, H = 2.5, RAIL = -1.05, SPEED = 17;           // half length, half width, wall height, rail top, m/s
  var THEME = {
    woodLight: '#8a5a3a', wood: '#6d4329', woodDark: '#4a2c1b', blue: '#20403a', blueDeep: '#173029', blueSoft: '#b9c8b8',
    plaster: '#ece4d4', plaster2: '#ddd3bf', straw: '#c8a46a', terracotta: '#8a4e33', stone: '#cbc2b2', stone2: '#b9b0a0', cream: '#f1e6cf',
    gold: '#c9a25a', coral: '#a8553f', leafDark: '#2f5a34'
  };
  function hash(a, b) { var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }
  function noise(x, z) { var xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf), a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }

  /* ------------------------------------------------------------ the route: what each 300 m stretch is */
  var L = 300, KINDS = ['forest', 'river', 'lake', 'bridge', 'tunnel'];
  var kindMemo = {};
  function kind(i) {
    if (kindMemo[i]) return kindMemo[i];
    var r = hash(i, 7), k = r < 0.34 ? 'forest' : (r < 0.58 ? 'river' : (r < 0.74 ? 'lake' : (r < 0.87 ? 'bridge' : 'tunnel')));
    if (i >= -2 && i <= 1) k = i === 1 ? 'river' : 'forest';            // a gentle start
    var p = i > -50 ? kind(i - 1) : 'forest';
    if (k !== 'forest' && k === p) k = 'forest';
    if ((k === 'tunnel' && p === 'bridge') || (k === 'bridge' && p === 'tunnel')) k = 'forest';
    return (kindMemo[i] = k);
  }
  function side(i) { return hash(i, 13) < 0.5 ? -1 : 1; }
  /* how much of a kind is at track distance X: sin² across its stretch, so it is 0 at both ends — no seams */
  function amt(X, k) { var i = Math.floor(X / L); if (kind(i) !== k) return 0; var s = Math.sin(Math.PI * (X - i * L) / L); return s * s; }
  function sideAt(X) { return side(Math.floor(X / L)); }
  /* the ground: valley floor by the track, slopes rising away, plus the river, lake, gorge and tunnel mountain */
  function ground(X, z) {
    var a = Math.abs(z), h = RAIL - 0.35 + Math.max(0, a - 6) * 0.03 + Math.max(0, a - 120) * 0.2 + (noise(X / 55, z / 55) - 0.5) * Math.min(1, a / 40) * 5;
    h += (noise(X / 260, z / 260) - 0.45) * Math.min(1, Math.max(0, a - 60) / 200) * 70;
    var s = sideAt(X), same = (z > 0 ? 1 : -1) === s;
    var rv = amt(X, 'river'); if (rv > 0 && same) h -= rv * 5.5 * Math.exp(-Math.pow((a - 19) / 6, 2));
    var lk = amt(X, 'lake'); if (lk > 0 && same && a > 22) h = h * (1 - Math.min(1, lk * 1.6)) + Math.min(1, lk * 1.6) * Math.min(h, -9 + Math.max(0, a - 320) * 0.4);
    var gz = amt(X, 'bridge'); if (gz > 0) h -= gz * 58 * Math.exp(-Math.pow(a / 70, 2));
    var tn = amt(X, 'tunnel'); if (tn > 0) h += Math.min(1, tn * 2.5) * 55 * Math.exp(-Math.pow(a / 60, 2));
    return h;
  }
  var WATER_RIVER = RAIL - 4.2, WATER_LAKE = -8, WATER_GORGE = RAIL - 52;

  /* ------------------------------------------------------------ one stretch of country (built ahead, dropped behind) */
  function stretch(i) {
    var g = new THREE.Group(), v = new VB(9000 + (i & 1023)), k = kind(i), X0 = i * L, r = v.r, x, z, c, s = side(i);
    function col(h, X, zz) { if (h > 70) return h > 95 ? '#eef2f6' : '#8a8d90'; var n = noise(X / 18, zz / 18); if (h < RAIL - 4) { var band = Math.floor(h / 3.5) & 3; return ['#7a6450', '#8c7560', '#6c5845', '#9a8470'][band]; } return n < 0.4 ? '#4f7a3e' : (n < 0.75 ? '#5b8a46' : '#6c9550'); }   // canyon walls in rock strata
    /* near: 4 m cells to 44 m, middle: 20 m cells to 420 m — both sides */
    [-1, 1].forEach(function (sg) {
      for (x = 0; x < L; x += 4) for (z = 4; z < 44; z += 4) { var X = X0 + x + 2, zz = sg * (z + 2), h = ground(X, zz), t = Math.round(h * 2) / 2; v.box(x, t - 7, sg > 0 ? z : -z - 4, x + 4, t, sg > 0 ? z + 4 : -z, col(h, X, zz)); }
      for (x = 0; x < L; x += 20) for (z = 44; z < 420; z += 20) { var X2 = X0 + x + 10, z2 = sg * (z + 10), h2 = ground(X2, z2), t2 = Math.round(h2); v.box(x, t2 - 30, sg > 0 ? z : -z - 20, x + 20, t2, sg > 0 ? z + 20 : -z, col(h2, X2, z2)); }
    });
    /* ballast and the embankment right under the train (the rails are one long mesh of their own) */
    v.box(0, RAIL - 1.2, -3.4, L, RAIL - 0.35, 3.4, '#8c8478');
    /* pines: thick in forests, along the shore elsewhere; never in water, never on the track */
    var nT = k === 'forest' ? 150 : (k === 'tunnel' ? 40 : 80);
    for (c = 0; c < nT; c++) {
      var tx = r() * L, tz = (r() < 0.5 ? -1 : 1) * (7 + Math.pow(r(), 1.6) * 260), th = ground(X0 + tx, tz);
      if (th < WATER_RIVER + 0.5 && Math.abs(tz) < 40 && amt(X0 + tx, 'river') > 0.05) continue;
      if ((amt(X0 + tx, 'lake') > 0.2 && Math.abs(tz) > 22 && th < WATER_LAKE + 1) || th > 80) continue;
      var sz = 4 + r() * 6;
      v.box(tx - 0.3, th - 1, tz - 0.3, tx + 0.3, th + sz * 0.25, tz + 0.3, '#5b3f2a');
      for (var q = 0; q < 4; q++) { var w2 = sz * (0.38 - q * 0.08), y0 = th + sz * (0.15 + q * 0.24); v.box(tx - w2, y0, tz - w2, tx + w2, y0 + sz * 0.28, tz + w2, q % 2 ? '#2a5030' : '#24472b', 0.08); }
    }
    /* the canyon bridge: a steel-and-timber trestle under the track */
    if (k === 'bridge') {
      for (x = 6; x < L - 6; x += 12) {
        var gh = ground(X0 + x, 0); if (gh > RAIL - 3) continue;
        v.box(x - 0.5, gh, -2.6, x + 0.5, RAIL - 1.1, -1.8, '#5a4636'); v.box(x - 0.5, gh, 1.8, x + 0.5, RAIL - 1.1, 2.6, '#5a4636');
        for (var yy = gh + 6; yy < RAIL - 2; yy += 8) v.box(x - 6, yy, -2.4, x + 6, yy + 0.5, 2.4, '#6b5240');
      }
      v.box(0, RAIL - 1.25, -2.7, L, RAIL - 0.9, 2.7, '#4a3a2e');
    }
    /* the tunnel: an arched tube with portals at both ends, under the mountain */
    var tunnel = null;
    if (k === 'tunnel') {
      var tv = new VB(9500 + (i & 255)), a0 = 70, a1 = L - 70;
      for (x = a0; x < a1; x += 3) { tv.box(x, RAIL - 0.4, -3.6, x + 3, 4.6, -3.1, '#4a4642'); tv.box(x, RAIL - 0.4, 3.1, x + 3, 4.6, 3.6, '#4a4642'); tv.box(x, 4.6, -3.6, x + 3, 5.2, 3.6, '#3f3b38'); if ((x / 3) % 8 === 0) { tv.box(x, 3.9, -3.1, x + 0.6, 4.1, -2.9, '#ffd58a'); tv.box(x, 3.9, 2.9, x + 0.6, 4.1, 3.1, '#ffd58a'); } }
      [a0, a1].forEach(function (px) { tv.box(px - 1.5, RAIL - 0.4, -5.5, px + 1.5, 7.2, -3.6, '#8a8178'); tv.box(px - 1.5, RAIL - 0.4, 3.6, px + 1.5, 7.2, 5.5, '#8a8178'); tv.box(px - 1.5, 5.2, -5.5, px + 1.5, 7.2, 5.5, '#8a8178'); });
      tunnel = { a0: X0 + a0, a1: X0 + a1 }; g.add(tv.mesh(null, true));
    }
    g.add(v.mesh(null, true));
    /* water: the emerald river and the lakes — the ground above them hides what is not water */
    var wm = new THREE.MeshLambertMaterial({ color: 0x14a394, emissive: 0x0a5e57, emissiveIntensity: 0.55, transparent: true, opacity: 0.94 });   // glacial emerald (rock flour), not a mirror
    if (k === 'river') { var rw = new THREE.Mesh(new THREE.PlaneGeometry(L, 26), wm); rw.rotation.x = -Math.PI / 2; rw.position.set(L / 2, WATER_RIVER, s * 19); g.add(rw); }
    if (k === 'lake') { var lw = new THREE.Mesh(new THREE.PlaneGeometry(L, 420), wm); lw.rotation.x = -Math.PI / 2; lw.position.set(L / 2, WATER_LAKE, s * 230); g.add(lw); }
    if (k === 'bridge') { var bw = new THREE.Mesh(new THREE.PlaneGeometry(L, 60), wm); bw.rotation.x = -Math.PI / 2; bw.position.set(L / 2, WATER_GORGE, 0); g.add(bw); }
    g.userData = { i: i, tunnel: tunnel };
    return g;
  }
  /* far ranges: 2 km stretches of snow peaks well off the track */
  function range(j) {
    var v = new VB(9800 + (j & 511)), FL = 2000, X0 = j * FL, x, z, sg;
    for (sg = -1; sg <= 1; sg += 2) for (x = 0; x < FL; x += 70) for (z = 700; z < 3600; z += 70) {
      var X = X0 + x + 35, d = z + 35, n = noise(X / 520, sg * d / 520 + 9), ridge = Math.pow(Math.max(0, n - 0.25) / 0.75, 1.6) * 1400 + noise(X / 140, d / 140) * 160;
      var h = -30 + Math.min(1, (d - 700) / 900) * ridge, snow = 650 + noise(X / 200, d / 90) * 180;
      v.box(x, h - 400, sg > 0 ? z : -z - 70, x + 70, h, sg > 0 ? z + 70 : -z, h > snow ? '#f2f5f9' : (h > snow - 250 ? '#7f8388' : '#4c6a4e'));
    }
    var m = v.mesh(null, true); m.userData = { j: j }; return m;
  }

  /* ------------------------------------------------------------ the carriage */
  function carriage(g, inner) {
    var v = new VB(8001), x, z;
    /* floor: a dark wood parquet and a runner down the aisle */
    v.box(-LEN, -0.2, -WID, LEN, -0.02, WID, '#3a261a');
    for (x = -LEN; x < LEN; x += 0.4) for (z = -WID; z < WID; z += 0.2) v.box(x + 0.005, -0.02, z + 0.005, x + 0.395, 0, z + 0.195, (((x * 5) | 0) + ((z * 10) | 0)) % 2 ? '#6b4430' : '#5e3b26', 0.06);
    v.box(-LEN + 0.3, 0, 0.35, LEN - 0.3, 0.012, 1.25, '#7a2a2a'); v.box(-LEN + 0.35, 0.012, 0.4, LEN - 0.35, 0.014, 0.45, '#c9a25a'); v.box(-LEN + 0.35, 0.012, 1.15, LEN - 0.35, 0.014, 1.2, '#c9a25a');
    /* walls: wainscot under the windows, pillars between them; the end walls with doors */
    [-1, 1].forEach(function (sg) {
      var z0 = sg > 0 ? WID : -WID - 0.15, z1 = sg > 0 ? WID + 0.15 : -WID;
      v.box(-LEN, 0, z0, LEN, 0.8, z1, '#5e3b26', 0.03); v.box(-LEN, 0.76, z0 - sg * 0.04, LEN, 0.82, z1 - sg * 0.04, '#c9a25a');
      for (x = -LEN; x <= LEN; x += 1.5) v.box(x - 0.08, 0.8, z0, x + 0.08, H, z1, '#4a2c1b');
      v.box(-LEN, H - 0.12, z0, LEN, H, z1, '#4a2c1b');
    });
    v.box(-LEN - 0.15, 0, -WID - 0.15, -LEN, H + 0.6, WID + 0.15, '#4a2c1b'); v.box(LEN, 0, -WID - 0.15, LEN + 0.15, H + 0.6, WID + 0.15, '#4a2c1b');
    v.box(-LEN + 0.004, 0, 0.75, -LEN + 0.02, 2.1, 1.45, '#6d4329'); v.box(LEN - 0.02, 0, 0.75, LEN - 0.004, 2.1, 1.45, '#6d4329');
    v.box(-LEN + 0.02, 1.0, 1.32, -LEN + 0.05, 1.08, 1.38, '#c9a25a'); v.box(LEN - 0.05, 1.0, 1.32, LEN - 0.02, 1.08, 1.38, '#c9a25a');
    /* roof: a panelled ceiling over the lounge, glass over the office and the panorama end */
    v.box(-LEN, H, -WID - 0.15, -2.6, H + 0.15, WID + 0.15, '#efe6d4');
    for (x = -2.6; x < LEN; x += 1.0) { v.box(x - 0.05, H, -WID - 0.15, x + 0.05, H + 0.55, -WID + 0.1, '#4a2c1b'); v.box(x - 0.05, H, WID - 0.1, x + 0.05, H + 0.55, WID + 0.15, '#4a2c1b'); v.box(x - 0.04, H + 0.55, -WID, x + 0.04, H + 0.62, WID, '#4a2c1b'); }
    /* the partition between lounge and office (the bulletin board hangs on it), a brass rail */
    v.box(-2.7, 0, -WID, -2.5, H, 0.0, '#6d4329', 0.03); v.box(-2.72, 1.0, 0.0, -2.48, 1.04, 0.05, '#c9a25a');
    /* window sills, wide enough to keep small things */
    v.box(-LEN, 0.8, -WID, LEN, 0.84, -WID + 0.12, '#8a5a3a'); v.box(-LEN, 0.8, WID - 0.12, LEN, 0.84, WID, '#8a5a3a');
    /* collection end: two glass display cases on the right wall, brass lamps */
    [3.3, 4.4].forEach(function (cx) { v.box(cx - 0.45, 0, WID - 0.5, cx + 0.45, 0.75, WID - 0.12, '#4a2c1b'); v.box(cx - 0.42, 0.75, WID - 0.47, cx + 0.42, 0.77, WID - 0.15, '#c9a25a'); v.cb(cx - 0.2, 0.77, WID - 0.3, 0.12, 0.14, 0.1, '#7f93ad'); v.cb(cx + 0.18, 0.77, WID - 0.32, 0.1, 0.2, 0.1, '#c8744a'); });
    /* little reading lamps on the pillars, a hat rack in the lounge */
    for (x = -4.5; x <= 4.5; x += 3) { v.box(x - 0.03, 1.9, -WID + 0.02, x + 0.03, 2.0, -WID + 0.14, '#c9a25a'); v.cb(x, 1.82, -WID + 0.18, 0.12, 0.1, 0.12, '#f1e6cf'); }
    v.box(-5.2, 0, 1.2, -5.15, 1.8, 1.25, '#c9a25a'); v.box(-5.35, 1.75, 1.1, -5.0, 1.8, 1.4, '#c9a25a');
    g.add(v.mesh());
    var lv = new VB(8002); for (x = -4.5; x <= 4.5; x += 3) lv.cb(x, 1.8, -WID + 0.18, 0.08, 0.02, 0.08, '#fff1cf');
    lv.box(-LEN + 0.2, H - 0.02, -0.05, -2.8, H, 0.05, '#fff1cf'); var lamps = lv.mesh(MAT.glow(0.9), true); g.add(lamps);
    /* the glass: side windows and the dome */
    var gm = new THREE.MeshPhongMaterial({ color: 0xcfe6f0, transparent: true, opacity: 0.07, shininess: 160, specular: 0xffffff, depthWrite: false, side: THREE.DoubleSide });
    [-1, 1].forEach(function (sg) { var p = new THREE.Mesh(new THREE.PlaneGeometry(2 * LEN, H - 0.8), gm); p.position.set(0, (H + 0.8) / 2, sg * (WID + 0.07)); g.add(p); });
    var dome = new THREE.Mesh(new THREE.PlaneGeometry(LEN + 2.6, 2 * WID), gm); dome.rotation.x = -Math.PI / 2; dome.position.set((LEN - 2.6) / 2, H + 0.6, 0); g.add(dome);
    return lamps;
  }
  /* the shared furniture, each piece moved into its place in the carriage (the anchors move with it) */
  var ZONE = {
    office: { t: [0, 0, 1.0], ry: 0 },
    shelf: { t: [3, 0, 0.8], ry: 0 },
    cabinet: { t: [-3, 0, 1.2], ry: Math.PI },
    sofa: { t: [-4.3, 0, 1.4], ry: -Math.PI / 2 }
  };
  function zone(g, name, fn) { var z = ZONE[name], sub = new THREE.Group(); sub.position.fromArray(z.t); sub.rotation.y = z.ry; g.add(sub); fn(sub); }
  function xf(name, a) {
    var z = ZONE[name], c = Math.cos(z.ry), s = Math.sin(z.ry), x = a.p[0], y = a.p[1], zz = a.p[2];
    return { p: [x * c + zz * s + z.t[0], y + z.t[1], -x * s + zz * c + z.t[2]], ry: a.ry + z.ry };
  }
  function anchors() {
    var A = PT.anchors(0.84), out = {};
    ['desk.left', 'desk.right', 'desk.quill', 'desk.key', 'desk.mochi', 'desk.book', 'floor.pack'].forEach(function (k) { out[k] = xf('office', A[k]); });
    out['shelf.mid'] = xf('shelf', A['shelf.mid']);
    ['cabinet.top', 'cabinet.left', 'cabinet.right', 'wall.right'].forEach(function (k) { out[k] = xf('cabinet', A[k]); });
    out['corner.window'] = { p: [3.85, 0, -1.08], ry: 0 };                      // the aquarium: collection end, by the left windows
    out['wall.left'] = { p: [-2.495, 1.6, -0.8], ry: Math.PI / 2 };             // the bulletin board on the partition
    out['sill.left'] = { p: [-1.75, 0.84, -WID + 0.06], ry: 0 };
    out['floor.gramo'] = { p: [5.05, 0, 0.2], ry: -Math.PI / 2 };                // the gramophone at the collection end
    out['floor.film'] = { p: [-4.0, 0, 0.05], ry: 0 };
    out['floor.portal'] = { p: [-5.86, 0, 0], ry: Math.PI / 2 };
    out['floor.window'] = { p: [0, 0.84, WID - 0.06], ry: Math.PI, w: 2.2, h: 1.5 };
    out['floor.holo'] = { p: [-3.0, 0, -0.95], ry: 0 };                            // the holo lab console in the lounge                  // the Times Square archway on the lounge end wall                            // the projector in the lounge, its screen towards the right windows               // the magic ornament on the window sill
    return out;
  }

  /* the long things that never change: two rails, a sleeper texture that runs */
  function rails(holder) {
    var c = document.createElement('canvas'); c.width = 64; c.height = 64; var x = c.getContext('2d');
    x.fillStyle = '#7d766b'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#4a3a2e'; x.fillRect(22, 0, 20, 64);   // one sleeper across the track
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1400, 1); t.encoding = THREE.sRGBEncoding;
    var bed = new THREE.Mesh(new THREE.PlaneGeometry(1400 * 0.7, 3.0), new THREE.MeshLambertMaterial({ map: t })); bed.rotation.x = -Math.PI / 2; bed.position.set(200, RAIL - 0.29, 0); holder.add(bed);
    var rv = new VB(8101); rv.box(-800, RAIL - 0.3, -0.78, 1200, RAIL, -0.7, 'metal'); rv.box(-800, RAIL - 0.3, 0.7, 1200, RAIL, 0.78, 'metal'); holder.add(rv.mesh(null, true));
    return t;
  }

  function sky(holder) {
    var sg = new THREE.SphereGeometry(5200, 24, 12), col = new Float32Array(sg.attributes.position.count * 3); sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    var m = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); holder.add(m);
    var top = new THREE.Color(), hor = new THREE.Color(), t = new THREE.Color();
    return { mesh: m, set: function (a, b) { top.copy(a).convertSRGBToLinear(); hor.copy(b).convertSRGBToLinear(); var P = sg.attributes.position; for (var i = 0; i < P.count; i++) { var k = Math.max(0, Math.min(1, (P.getY(i) + 200) / 2800)); t.copy(hor).lerp(top, Math.pow(k, 0.6)); col[i * 3] = t.r; col[i * 3 + 1] = t.g; col[i * 3 + 2] = t.b; } sg.attributes.color.needsUpdate = true; } };
  }
  function clouds(holder) {
    var v = new VB(8201), r = v.r, i, k;
    for (i = 0; i < 22; i++) { var ox = -3000 + r() * 6000, oy = 700 + r() * 500, oz = (r() < 0.5 ? -1 : 1) * (800 + r() * 2500), n = 4 + ((r() * 4) | 0); for (k = 0; k < n; k++) v.box(ox + k * 110 - r() * 50, oy + r() * 40, oz - r() * 70, ox + k * 110 + 170 + r() * 90, oy + 45 + r() * 60, oz + 110 + r() * 70, '#ffffff'); }
    var mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false }); var m = new THREE.Mesh(v.geometry(), mat); holder.add(m); return { mesh: m, mat: mat };
  }

  function build(scene) {
    var holder = new THREE.Group(); holder.name = 'env-train'; scene.add(holder);
    var g = new THREE.Group(); holder.add(g);
    var lamps = carriage(g);
    PT.theme(THEME);
    zone(g, 'office', function (s) { PT.desk(s); PT.chair(s); });
    zone(g, 'shelf', function (s) { PT.bookshelf(s); });
    zone(g, 'cabinet', function (s) { PT.cabinet(s); });
    zone(g, 'sofa', function (s) { PT.bench(s); });
    PT.theme(null);

    /* the world outside slides past in -x; it lives in "world" (moved every frame), the far ranges in "far" */
    var world = new THREE.Group(), far = new THREE.Group(); holder.add(world); holder.add(far);
    var sleeper = rails(holder), S = sky(holder), CL = clouds(holder);
    var JKEY = 'minest.spatialHome.train.v1', live = {}, liveFar = {}, dist = 0, savedAt = 0;
    try { var jd = JSON.parse(localStorage.getItem(JKEY) || 'null'); if (jd && isFinite(jd.dist)) dist = jd.dist; } catch (e) {}
    function keepJourney() { try { localStorage.setItem(JKEY, JSON.stringify({ dist: Math.round(dist) })); } catch (e) {} }
    function keep() {
      var i0 = Math.floor((dist - 700) / L), i1 = Math.floor((dist + 2300) / L), n = 0;
      Object.keys(live).forEach(function (k) { var i = +k; if (i < i0 || i > i1) { SR.disposeTree(live[k]); delete live[k]; } });
      for (var i = i0; i <= i1; i++) if (!live[i] && n < 1) { var m = stretch(i); m.position.x = i * L; world.add(m); live[i] = m; n++; }   // at most one new stretch a frame
      var j0 = Math.floor((dist - 2500) / 2000), j1 = Math.floor((dist + 4500) / 2000);
      Object.keys(liveFar).forEach(function (k) { var j = +k; if (j < j0 || j > j1) { SR.disposeTree(liveFar[k]); delete liveFar[k]; } });
      for (var j = j0; j <= j1; j++) if (!liveFar[j] && n < 1) { var f = range(j); f.position.x = j * 2000; far.add(f); liveFar[j] = f; n++; }
    }
    /* first fill: everything near is there before the room is shown */
    for (var w0 = 0; w0 < 14; w0++) keep();

    var hemi = new THREE.HemisphereLight(0xe6f0fb, 0x5b6a4a, 0.85); holder.add(hemi);
    var sun = new THREE.DirectionalLight(0xfff1d6, 1.0); sun.position.set(-3, 7, -5); sun.target.position.set(0, 0.3, 0);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -7; sc.right = 7; sc.top = 4; sc.bottom = -4; sc.near = 1; sc.far = 22;
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; holder.add(sun); holder.add(sun.target);
    var lamp1 = new THREE.PointLight(0xffd9a0, 0.3, 7, 2); lamp1.position.set(-3.5, 2.2, 0); holder.add(lamp1);
    var lamp2 = new THREE.PointLight(0xffd9a0, 0.3, 7, 2); lamp2.position.set(1.5, 2.2, 0); holder.add(lamp2);
    var lamp3 = new THREE.PointLight(0xffd9a0, 0.25, 6, 2); lamp3.position.set(4.6, 2.2, 0); holder.add(lamp3);
    scene.fog = new THREE.Fog(0xd6e6f2, 900, 4800); scene.background = null;

    var mode = 'auto', lastApply = -99, last = 0, tunnelK = 0, base = { sun: 1, hemi: 0.85, lamp: 0.3 }, fogFar = 4800, horC = new THREE.Color();
    function c3(a, b, k) { return new THREE.Color(a).lerp(new THREE.Color(b), k); }
    function apply() {
      var T = SR.timeOfDay(mode), Lt = T.light, K = T.dusk, N = T.night;
      var top = c3('#0a1430', '#4f94dd', Lt), hor = c3('#1f2b4a', '#d6e8f7', Lt); top.lerp(new THREE.Color('#5a5e9a'), K * 0.4); hor.lerp(new THREE.Color('#f2b08f'), K * 0.7);
      S.set(top, hor); horC.copy(hor);
      base.sun = 0.12 + 1.0 * Lt; sun.color.copy(c3('#8fa4ff', '#fff3dc', Lt)).lerp(new THREE.Color('#ff9a6b'), K * 0.7);
      base.hemi = 0.3 + 0.55 * Lt; hemi.color.copy(c3('#4b5a86', '#e6f0fb', Lt));
      base.lamp = 0.25 + 0.55 * N; CL.mat.color.copy(c3('#2e3550', '#ffffff', Lt)).lerp(new THREE.Color('#ffc9ad'), K * 0.6);
    }
    apply();
    function inTunnel(X) { var i = Math.floor(X / L), m = live[i]; var tn = m && m.userData.tunnel; if (!tn) return 0; var a = (X - tn.a0) / 12, b = (tn.a1 - X) / 12; return Math.max(0, Math.min(1, a, b)); }
    return {
      id: 'train', name: 'Rocky Mountain Express · Banff', group: g, holder: holder, far: 6000, size: { W: LEN, D: WID, H: H },
      anchors: anchors(), start: { pos: [0.9, 1.5, 0.9], yaw: 0.35, pitch: -0.08 }, avatar: PT.avatar,
      desk: { pos: [0, 1.34, 0.08], look: [0, 1.2, -1.6] },
      solids: [[-1.1, -1.5, 1.1, -0.5], [-0.26, -0.45, 0.26, 0.08], [5.55, -0.75, 6, 0.75], [-6, -0.75, -5.45, 0.75], [-4.75, -1.6, -3.25, -1.05], [-2.7, -1.6, -2.5, 0.0], [3.35, -1.6, 4.35, -0.75], [2.8, 1.05, 4.9, 1.6]],
      setTime: function (m) { mode = m || 'auto'; apply(); },
      /* a very small sway: the camera feels the rails, the carriage and its things stay put */
      shake: function (t) { return { y: Math.sin(t * 7.3) * 0.0025 + Math.sin(t * 2.1) * 0.0015, roll: Math.sin(t * 1.3) * 0.0022 }; },
      tick: function (t) {
        var dt = Math.min(0.1, Math.max(0, t - last)); last = t;
        dist += SPEED * dt; world.position.x = -dist; far.position.x = -dist; keep();
        sleeper.offset.x = (dist / 0.7) % 1;
        CL.mesh.position.x = -((dist * 0.08) % 3000) + 1500;                  // clouds are far: they barely move
        if (t - lastApply > 20) { lastApply = t; apply(); }
        if (t - savedAt > 10) { savedAt = t; keepJourney(); }
        var tk = inTunnel(dist); tunnelK += (tk - tunnelK) * Math.min(1, dt * 3);
        sun.intensity = base.sun * (1 - 0.92 * tunnelK); hemi.intensity = base.hemi * (1 - 0.8 * tunnelK);
        var lp = base.lamp + 0.7 * tunnelK; lamp1.intensity = lp; lamp2.intensity = lp; lamp3.intensity = lp * 0.8; lamps.material.opacity = 0.5 + 0.5 * Math.min(1, lp);
        scene.fog.color.copy(horC).lerp(new THREE.Color('#1a1a1c'), tunnelK); scene.fog.far = fogFar - 4700 * tunnelK; scene.fog.near = 900 - 890 * tunnelK; S.mesh.visible = tunnelK < 0.98;
      },
      /* for tests and for "skip ahead": the route ahead, and jumping to a distance (the stretches rebuild) */
      route: function (n) { var i0 = Math.floor(dist / L), out = []; for (var i = i0; i < i0 + (n || 12); i++) out.push(i + ':' + kind(i)); return out; },
      jump: function (d) { dist = d; Object.keys(live).forEach(function (k) { SR.disposeTree(live[k]); delete live[k]; }); Object.keys(liveFar).forEach(function (k) { SR.disposeTree(liveFar[k]); delete liveFar[k]; }); for (var q = 0; q < 16; q++) keep(); world.position.x = -dist; far.position.x = -dist; },
      state: function () { var i = Math.floor(dist / L); return { dist: Math.round(dist), stretch: i, kind: kind(i), live: Object.keys(live).length, far: Object.keys(liveFar).length }; },
      dispose: function () { keepJourney(); SR.disposeTree(holder); scene.fog = null; }
    };
  }
  SR.register({ id: 'train', name: 'Rocky Mountain Express · Banff', zh: '班夫 · 落基山脉豪华列车', icon: '🚂', build: build });
})(window);

/* The Study - an English classical private library (a room to live and read in, not a showpiece).
 * Dimensions and layout, shared by scene.js (geometry) and app.js (collision, ladder, seats).
 * Units: metres. x = west(-)..east(+), z = north(-)..south(+), y up. The window is in the north wall,
 * the door in the south wall, the sliding ladder runs along the east shelves.
 *
 * Sizes are chosen for a country-house study (8 x 6.4 x 3.9 m): shelves 0.36 m deep and 3.3 m high with
 * a brass rail at 2.62 m; the desk is 1.9 x 0.85 m; a ladder 2.7 m long leaning 13 degrees.
 * Exposes StudyWorld = { create() }.
 */
(function (root) {
  'use strict';
  function create() {
    const X0 = -4, X1 = 4, Z0 = -3.2, Z1 = 3.2, H = 3.9;
    const SH = { depth: 0.36, height: 3.3, board: 0.03, plinth: 0.2, pitch: 0.44, rows: 7, margin: 0.06 };
    const win = { x0: -1.1, x1: 1.1, y0: 0.95, y1: 3.0 };
    const door = { x0: -0.55, x1: 0.55, h: 2.3 };
    // wall units that carry shelves: axis 'z' = a wall along z (west/east), 'x' = along x (north/south)
    const units = [
      { id: 'W', wall: 'west', axis: 'z', fix: X0, side: +1, a: Z0 + 0.02, b: Z1 - 0.02 },
      { id: 'E', wall: 'east', axis: 'z', fix: X1, side: -1, a: Z0 + 0.02, b: Z1 - 0.02 },
      { id: 'NW', wall: 'north', axis: 'x', fix: Z0, side: +1, a: X0 + SH.depth, b: win.x0 - 0.1 },
      { id: 'NE', wall: 'north', axis: 'x', fix: Z0, side: +1, a: win.x1 + 0.1, b: X1 - SH.depth },
      { id: 'SW', wall: 'south', axis: 'x', fix: Z1, side: -1, a: X0 + SH.depth, b: door.x0 - 0.12 },
      { id: 'SE', wall: 'south', axis: 'x', fix: Z1, side: -1, a: door.x1 + 0.12, b: X1 - SH.depth }
    ];
    const ladder = {
      railY: 2.62,            // brass rail, mounted on the east shelves
      baseX: 2.86,            // foot of the ladder (x) at the floor
      topX: 3.59,             // where it hangs on the rail
      zMin: -2.55, zMax: 2.55, // the rail runs between the corner posts
      half: 0.28,             // half width
      z: 0.9                  // where it stands at the start
    };
    const desk = { x: 0, z: -1.78, w: 1.9, d: 0.85, h: 0.76 };
    const seats = [
      { id: 'desk', label: '书桌椅', x: 0, y: 0, z: -2.62, yaw: Math.PI, eye: 1.18, read: { x: 0, y: 0.84, z: -1.78 } },
      { id: 'arm', label: '皮扶手椅', x: -2.55, y: 0, z: 1.95, yaw: -Math.PI / 2 + 0.55, eye: 1.05, read: null }
    ];
    return {
      X0, X1, Z0, Z1, H, SH, win, door, units, ladder, desk, seats,
      spawn: { x: 0.2, y: 0, z: 2.35, yaw: 0 },
      tour: { dur: 70,
        cam: [[0.3, 1.65, 2.7], [-1.4, 1.7, 1.2], [-2.6, 1.7, -0.2], [-1.0, 1.6, -0.9], [1.2, 1.7, 0.2], [2.0, 1.7, 1.8]],
        tgt: [[0, 1.3, -2.0], [-3.8, 1.8, -0.8], [-1.0, 1.0, -1.9], [3.6, 2.0, 0.6], [3.8, 1.8, 1.6], [0, 1.4, -2.2]] }
    };
  }
  root.StudyWorld = { create };
})(typeof window !== 'undefined' ? window : globalThis);

/* The Study - procedural textures (canvas, no files, no network; nothing to attribute).
 * wood(dark|light), parquet, carpet, leather, damask, plaster, spine (generic book), and spineAtlas(books)
 * which paints the real spines (title, author) of the user's books into one atlas.
 * Exposes StudyTex = { wood, parquet, carpet, leather, damask, plaster, spine, spineAtlas, color }. */
(function (root) {
  'use strict';
  function rng(seed) { let a = seed | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function cv(w, h) { if (typeof document === 'undefined') return null; const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; }
  function tex(c, rep, srgb) {
    const T = root.THREE; if (!T || !c) return null;
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4;
    if (srgb !== false && T.sRGBEncoding !== undefined) t.encoding = T.sRGBEncoding;
    if (rep) t.repeat.set(rep[0], rep[1]); return t;
  }
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  // book cloth colours: oxblood, bottle green, navy, tan calf, black, burgundy, ochre, slate
  const CLOTH = ['#5a1a1c', '#1f4a33', '#1d2f55', '#7b5632', '#201a18', '#6e2230', '#8a6a2a', '#3d4752', '#4a2d1d', '#2c5446'];
  function color(id) { return CLOTH[hash(String(id)) % CLOTH.length]; }

  /* mahogany / walnut: long vertical grain with darker streaks. Grain runs along v. */
  function wood(kind) {
    const c = cv(512, 512), x = c.getContext('2d'), r = rng(kind === 'light' ? 11 : 7);
    const base = kind === 'light' ? [120, 78, 44] : [62, 36, 22];
    x.fillStyle = 'rgb(' + base.join(',') + ')'; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 420; i++) {
      const px = r() * 512, w = 0.6 + r() * 3.2, a = 0.05 + r() * 0.14, d = r() < 0.5 ? -1 : 1, k = 28 * d;
      x.fillStyle = 'rgba(' + (base[0] + k) + ',' + (base[1] + k * .7) + ',' + (base[2] + k * .5) + ',' + a + ')';
      let off = 0; for (let y = 0; y < 512; y += 16) { off += (r() - .5) * 1.4; x.fillRect(px + off, y, w, 17); }
    }
    for (let i = 0; i < 6; i++) { const cx = r() * 512, cy = r() * 512; for (let k = 1; k < 7; k++) { x.strokeStyle = 'rgba(20,10,4,' + (0.05 + 0.02 * k) + ')'; x.lineWidth = 1; x.beginPath(); x.ellipse(cx, cy, 5 + k * 5, 12 + k * 16, 0, 0, 7); x.stroke(); } }   // knots
    return tex(c);
  }
  /* herringbone parquet, tiles every 1.2 m */
  function parquet() {
    const c = cv(512, 512), x = c.getContext('2d'), r = rng(5), n = 6, L = 512 / n * 2, W = 512 / n / 2;
    x.fillStyle = '#6b4a2c'; x.fillRect(0, 0, 512, 512);
    for (let gy = -1; gy <= n * 2; gy++) for (let gx = -1; gx <= n; gx++) {
      const bx = gx * (512 / n) + (gy & 1 ? 512 / n / 2 : 0), by = gy * W;
      const sh = 88 + r() * 40; x.fillStyle = 'rgb(' + sh + ',' + (sh * .66 | 0) + ',' + (sh * .4 | 0) + ')';
      x.fillRect(bx, by, 512 / n, W - 1);
      x.fillStyle = 'rgba(30,15,5,.16)'; x.fillRect(bx, by + W - 1, 512 / n, 1);
    }
    return tex(c);
  }
  /* a Persian-style carpet: deep red field, indigo border, ivory medallions */
  function carpet() {
    const c = cv(512, 768), x = c.getContext('2d'), r = rng(23);
    x.fillStyle = '#6a1c22'; x.fillRect(0, 0, 512, 768);
    for (let i = 0; i < 9000; i++) { x.fillStyle = 'rgba(' + (r() < .5 ? '255,220,200' : '20,5,5') + ',' + (r() * .05) + ')'; x.fillRect(r() * 512, r() * 768, 2, 2); }
    function frame(i, col, w) { x.strokeStyle = col; x.lineWidth = w; x.strokeRect(i, i, 512 - 2 * i, 768 - 2 * i); }
    frame(14, '#d9c590', 5); frame(34, '#1f2e5c', 40); frame(60, '#d9c590', 4); frame(70, '#8a2d2f', 2);
    x.fillStyle = '#d9c590';
    for (let k = 0; k < 14; k++) { const yy = 60 + k * 49; x.beginPath(); x.moveTo(34, yy); x.lineTo(46, yy + 10); x.lineTo(34, yy + 20); x.lineTo(22, yy + 10); x.fill(); x.beginPath(); x.moveTo(478, yy); x.lineTo(490, yy + 10); x.lineTo(478, yy + 20); x.lineTo(466, yy + 10); x.fill(); }
    // central medallion + corner motifs
    function medallion(cx, cy, rr) {
      for (let k = 0; k < 5; k++) { x.fillStyle = ['#1f2e5c', '#d9c590', '#8a2d2f', '#e8ddc0', '#1f2e5c'][k]; x.beginPath(); x.ellipse(cx, cy, rr * (1 - k * .18), rr * 1.5 * (1 - k * .18), 0, 0, 7); x.fill(); }
      x.strokeStyle = '#d9c590'; x.lineWidth = 2; for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; x.beginPath(); x.moveTo(cx + Math.cos(a) * rr * .3, cy + Math.sin(a) * rr * .45); x.lineTo(cx + Math.cos(a) * rr * .9, cy + Math.sin(a) * rr * 1.35); x.stroke(); }
    }
    medallion(256, 384, 110);
    for (const [px, py] of [[130, 190], [382, 190], [130, 578], [382, 578]]) { x.fillStyle = '#b8a36c'; x.beginPath(); x.ellipse(px, py, 34, 44, 0, 0, 7); x.fill(); x.fillStyle = '#1f2e5c'; x.beginPath(); x.ellipse(px, py, 20, 28, 0, 0, 7); x.fill(); }
    for (let i = 0; i < 160; i++) { x.fillStyle = 'rgba(217,197,144,.35)'; x.fillRect(90 + r() * 330, 100 + r() * 570, 3, 3); }
    return tex(c);
  }
  /* desk-top leather: dark green with a gold-tooled border */
  function leather() {
    const c = cv(256, 256), x = c.getContext('2d'), r = rng(2);
    x.fillStyle = '#1f3a2a'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4000; i++) { x.fillStyle = 'rgba(0,0,0,' + (r() * .12) + ')'; x.fillRect(r() * 256, r() * 256, 1.5, 1.5); }
    x.strokeStyle = '#c9a24a'; x.lineWidth = 2; x.strokeRect(10, 10, 236, 236); x.lineWidth = 1; x.strokeRect(16, 16, 224, 224);
    return tex(c);
  }
  /* curtain damask: olive green with gold lozenges */
  function damask() {
    const c = cv(256, 256), x = c.getContext('2d');
    x.fillStyle = '#4f5a34'; x.fillRect(0, 0, 256, 256);
    for (let gy = 0; gy < 4; gy++) for (let gx = 0; gx < 4; gx++) {
      const cx = gx * 64 + (gy & 1 ? 32 : 0), cy = gy * 64 + 32;
      x.fillStyle = '#b79a4c'; x.beginPath(); x.moveTo(cx, cy - 26); x.quadraticCurveTo(cx + 14, cy, cx, cy + 26); x.quadraticCurveTo(cx - 14, cy, cx, cy - 26); x.fill();
      x.fillStyle = '#31391f'; x.beginPath(); x.arc(cx, cy, 6, 0, 7); x.fill();
      x.strokeStyle = 'rgba(183,154,76,.5)'; x.beginPath(); x.arc(cx + 32, cy + 32, 10, 0, 7); x.stroke();
    }
    return tex(c);
  }
  function plaster() {
    const c = cv(256, 256), x = c.getContext('2d'), r = rng(3);
    x.fillStyle = '#35402f'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5000; i++) { x.fillStyle = 'rgba(255,255,255,' + (r() * .035) + ')'; x.fillRect(r() * 256, r() * 256, 2, 2); }
    return tex(c);
  }
  /* one generic book spine, cloth colour comes from the instance; gold bands near top and bottom */
  function spine() {
    const c = cv(32, 128), x = c.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 32, 128);
    x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 0, 2, 128); x.fillRect(30, 0, 2, 128);
    x.fillStyle = '#c9a24a'; for (const y of [10, 14, 108, 112]) x.fillRect(0, y, 32, 2);
    x.fillStyle = 'rgba(201,162,74,.85)'; x.fillRect(5, 32, 22, 22);
    const t = tex(c); if (t) { t.wrapS = t.wrapT = root.THREE.ClampToEdgeWrapping; } return t;
  }
  /* the user's books: one atlas, a column per book. returns { texture, cols, rows, cw, ch, cell(i) -> uv rect } */
  const CW = 40, CH = 240, AW = 2048, AH = 1024;
  function spineAtlas(books) {
    const c = cv(AW, AH), x = c.getContext('2d'), perRow = Math.floor(AW / CW), rows = Math.floor(AH / CH);
    x.fillStyle = '#222'; x.fillRect(0, 0, AW, AH);
    const cap = perRow * rows, n = Math.min(books.length, cap), cells = [];
    for (let i = 0; i < n; i++) {
      const b = books[i], col = i % perRow, row = Math.floor(i / perRow), ox = col * CW, oy = row * CH, base = b.color || color(b.id || b.title);
      x.fillStyle = base; x.fillRect(ox, oy, CW, CH);
      const g = x.createLinearGradient(ox, 0, ox + CW, 0); g.addColorStop(0, 'rgba(0,0,0,.35)'); g.addColorStop(.25, 'rgba(255,255,255,.08)'); g.addColorStop(.75, 'rgba(0,0,0,.06)'); g.addColorStop(1, 'rgba(0,0,0,.4)');
      x.fillStyle = g; x.fillRect(ox, oy, CW, CH);
      x.fillStyle = '#c9a24a'; for (const y of [8, 13, CH - 13, CH - 8]) x.fillRect(ox + 1, oy + y, CW - 2, 2);
      x.save(); x.translate(ox + CW / 2, oy + CH / 2); x.rotate(Math.PI / 2);
      x.fillStyle = '#f0dfa8'; x.textAlign = 'center'; x.textBaseline = 'middle';
      let t = String(b.title || '?'); let fs = 17; x.font = '700 ' + fs + 'px Georgia,"Songti SC",serif';
      while (x.measureText(t).width > CH - 56 && fs > 10) { fs--; x.font = '700 ' + fs + 'px Georgia,"Songti SC",serif'; }
      if (x.measureText(t).width > CH - 56) { while (t.length > 3 && x.measureText(t + '…').width > CH - 56) t = t.slice(0, -1); t += '…'; }
      x.fillText(t, 0, -3);
      if (b.author) { x.font = '600 10px Georgia,"Songti SC",serif'; x.fillStyle = 'rgba(240,223,168,.75)'; let a = String(b.author); while (a.length > 2 && x.measureText(a).width > CH - 70) a = a.slice(0, -1); x.fillText(a, 0, 11); }
      x.restore();
      cells.push([ox / AW, 1 - (oy + CH) / AH, (ox + CW) / AW, 1 - oy / AH]);
    }
    const T = root.THREE, t = tex(c); if (t) { t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = 8; }
    return { texture: t, cells, count: n, capacity: cap };
  }
  root.StudyTex = { wood, parquet, carpet, leather, damask, plaster, spine, spineAtlas, color, hash, rng };
})(typeof window !== 'undefined' ? window : globalThis);

/* The Study - scene (three.js r128 meshes built in code).
 * A dark-wood English private library: shelves on every wall, a wide carved desk before the window, a brass rail with a
 * rolling ladder along the east shelves, a coffered ceiling with a chandelier, Persian carpet, leather chairs.
 * Static furniture is merged per material (few draw calls); the ladder is its own group so it can slide.
 * Books: ~4000 generic spines in ONE InstancedMesh, plus the user's own books in ONE merged mesh whose spines carry
 * their titles (atlas). Ids are stable: user books use their own id, generic ones "g-<unit>-<row>-<n>".
 * Exposes StudyScene = { build(world, THREE, tex, opts) -> { group, colliders, ladder, books, update(dt), stats } }.
 */
(function (root) {
  'use strict';
  function build(W, T, tex, opts) {
    opts = opts || {};
    const V3 = T.Vector3, M4 = T.Matrix4, group = new T.Group();
    const colliders = [];
    const SH = W.SH;
    function rng(seed) { let a = seed | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

    /* ---------------------------------------------------------------- materials */
    const lin = (h) => new T.Color(h).convertSRGBToLinear();   // r128 treats hex as linear; the output is sRGB, so convert
    const std = (o) => { o = Object.assign({ roughness: 0.7, metalness: 0 }, o); if (o.color != null) o.color = lin(o.color); if (o.emissive != null) o.emissive = lin(o.emissive); return new T.MeshStandardMaterial(o); };
    const woodT = tex.wood('dark'), woodL = tex.wood('light');
    const mat = {
      wood: std({ color: 0xb59a86, map: woodT, roughness: 0.55 }),
      woodL: std({ color: 0xd9bda0, map: woodL, roughness: 0.5 }),
      back: std({ color: 0x4a3322, map: woodT, roughness: 0.8 }),
      brass: std({ color: 0xc9a24a, metalness: 0.85, roughness: 0.32 }),
      leatherG: std({ color: 0xffffff, map: tex.leather(), roughness: 0.85 }),
      chair: std({ color: 0x3a1b17, roughness: 0.5 }),
      chairG: std({ color: 0x1f3a2a, roughness: 0.5 }),
      plaster: std({ color: 0xffffff, map: tex.plaster(), roughness: 0.95 }),
      ceil: std({ color: 0x5a4a38, roughness: 0.9 }),
      paper: std({ color: 0xe9dfc3, roughness: 0.9 }),
      shade: std({ color: 0xf1e3bf, emissive: 0xffd58a, emissiveIntensity: 0.55, roughness: 0.9, side: T.DoubleSide }),
      greenShade: std({ color: 0x1f6b43, emissive: 0x1a5a38, emissiveIntensity: 0.5, roughness: 0.4, side: T.DoubleSide }),
      bulb: new T.MeshBasicMaterial({ color: lin(0xfff1c9) }),
      glass: std({ color: 0xcfe1ff, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.18 }),
      stone: std({ color: 0x8a8378, roughness: 0.9 }),
      globe: std({ color: 0x4d6a78, roughness: 0.5 }),
      dark: std({ color: 0x1b1410, roughness: 0.8 })
    };
    const SCALE = { wood: 1 / 0.9, woodL: 1 / 0.9, back: 1 / 0.9, plaster: 1 / 1.4 };

    /* ---------------------------------------------------------------- batching: boxes etc. merged per material */
    const bins = {};
    const _m = new M4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new V3(), _s = new V3();
    function put(key, geo, m) { (bins[key] || (bins[key] = [])).push({ geo, m: m.clone() }); }
    const UNIT = new T.BoxGeometry(1, 1, 1);
    function box(key, cx, cy, cz, sx, sy, sz, ry, rx, rz) {
      _e.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(_e); _p.set(cx, cy, cz); _s.set(sx, sy, sz);
      put(key, UNIT, _m.compose(_p, _q, _s));
    }
    function shape(key, geo, cx, cy, cz, ry, rx, rz, sx, sy, sz) {
      _e.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(_e); _p.set(cx, cy, cz); _s.set(sx || 1, sy || 1, sz || 1);
      put(key, geo, _m.compose(_p, _q, _s));
    }
    function mergeBin(key, list) {
      const geos = list.map((e) => { const g = e.geo.index ? e.geo.toNonIndexed() : e.geo.clone(); g.applyMatrix4(e.m); return g; });
      let n = 0; geos.forEach((g) => { n += g.attributes.position.count; });
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), sc = SCALE[key] || 1;
      let o = 0;
      geos.forEach((g) => {
        const P = g.attributes.position, N = g.attributes.normal, c = P.count;
        let minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9, minz = 1e9, maxz = -1e9;
        for (let i = 0; i < c; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y; if (y > maxy) maxy = y; if (z < minz) minz = z; if (z > maxz) maxz = z; }
        const flat = Math.max(maxx - minx, maxz - minz) > (maxy - miny) * 1.8;   // horizontal member: grain runs along it
        for (let i = 0; i < c; i++) {
          const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i);
          pos[(o + i) * 3] = x; pos[(o + i) * 3 + 1] = y; pos[(o + i) * 3 + 2] = z; nor[(o + i) * 3] = nx; nor[(o + i) * 3 + 1] = ny; nor[(o + i) * 3 + 2] = nz;
          const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz); let u, v;
          if (ay >= ax && ay >= az) { u = x; v = z; } else if (ax >= az) { u = z; v = y; } else { u = x; v = y; }
          if (flat && !(ay >= ax && ay >= az)) { const t = u; u = v; v = t; }
          uv[(o + i) * 2] = u * sc; uv[(o + i) * 2 + 1] = v * sc;
        }
        o += c;
      });
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2));
      const mesh = new T.Mesh(g, mat[key]); mesh.castShadow = key !== 'plaster' && key !== 'glass'; mesh.receiveShadow = true; return mesh;
    }
    function flush() { Object.keys(bins).forEach((k) => { group.add(mergeBin(k, bins[k])); }); Object.keys(bins).forEach((k) => delete bins[k]); }
    const col = (x0, y0, z0, x1, y1, z1) => colliders.push({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });

    /* ---------------------------------------------------------------- room shell */
    const { X0, X1, Z0, Z1, H, win, door } = W, WL = X1 - X0, DL = Z1 - Z0;
    // floor (parquet) and carpet
    const floorTex = tex.parquet(); floorTex.repeat.set(WL / 1.2, DL / 1.2);
    const floor = new T.Mesh(new T.PlaneGeometry(WL, DL), std({ color: 0xd8c0a0, map: floorTex, roughness: 0.4 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; group.add(floor);
    const carpet = new T.Mesh(new T.PlaneGeometry(3.8, 5.0), std({ color: 0xffffff, map: tex.carpet(), roughness: 0.95 }));
    carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, 0.012, 0.15); carpet.receiveShadow = true; group.add(carpet);
    // ceiling: plaster panels between dark coffer beams
    const ceil = new T.Mesh(new T.PlaneGeometry(WL, DL), mat.ceil); ceil.rotation.x = Math.PI / 2; ceil.position.y = H; group.add(ceil);
    for (let i = -3; i <= 3; i++) box('wood', i * 1.25, H - 0.09, 0, 0.16, 0.18, DL, 0);
    for (let k = -2; k <= 2; k++) box('wood', 0, H - 0.09, k * 1.28, WL, 0.18, 0.16, 0);
    // walls: slabs with the window and the door cut out
    const wt = 0.2;
    box('plaster', (X0 - wt / 2), H / 2, 0, wt, H, DL + 0.4, 0); box('plaster', (X1 + wt / 2), H / 2, 0, wt, H, DL + 0.4, 0);
    // north wall around the window
    box('plaster', (X0 + win.x0) / 2 - 0.0, H / 2, Z0 - wt / 2, win.x0 - X0, H, wt, 0); box('plaster', (win.x1 + X1) / 2, H / 2, Z0 - wt / 2, X1 - win.x1, H, wt, 0);
    box('plaster', (win.x0 + win.x1) / 2, (win.y0) / 2, Z0 - wt / 2, win.x1 - win.x0, win.y0, wt, 0); box('plaster', (win.x0 + win.x1) / 2, (win.y1 + H) / 2, Z0 - wt / 2, win.x1 - win.x0, H - win.y1, wt, 0);
    // south wall around the door
    box('plaster', (X0 + door.x0) / 2, H / 2, Z1 + wt / 2, door.x0 - X0, H, wt, 0); box('plaster', (door.x1 + X1) / 2, H / 2, Z1 + wt / 2, X1 - door.x1, H, wt, 0);
    box('plaster', 0, (door.h + H) / 2, Z1 + wt / 2, door.x1 - door.x0, H - door.h, wt, 0);
    // the door: a panelled leaf with brass handle, a little inside the opening
    box('wood', 0, door.h / 2, Z1 - 0.05, door.x1 - door.x0 - 0.04, door.h, 0.06, 0);
    for (const [py, ph] of [[0.65, 0.8], [1.65, 0.9]]) box('wood', 0, py, Z1 - 0.09, 0.78, ph, 0.03, 0);
    box('brass', 0.42, 1.05, Z1 - 0.12, 0.05, 0.05, 0.08, 0);
    box('wood', -(door.x1 - door.x0) / 2 - 0.05, door.h / 2, Z1 - 0.07, 0.1, door.h, 0.12, 0); box('wood', (door.x1 - door.x0) / 2 + 0.05, door.h / 2, Z1 - 0.07, 0.1, door.h, 0.12, 0); box('wood', 0, door.h + 0.05, Z1 - 0.07, door.x1 - door.x0 + 0.2, 0.1, 0.12, 0);
    // window: frame, mullions, sheers, bright "outside"
    const wx = (win.x0 + win.x1) / 2, ww = win.x1 - win.x0, wh = win.y1 - win.y0;
    box('wood', win.x0 - 0.05, (win.y0 + win.y1) / 2, Z0 + 0.02, 0.1, wh + 0.2, 0.16, 0); box('wood', win.x1 + 0.05, (win.y0 + win.y1) / 2, Z0 + 0.02, 0.1, wh + 0.2, 0.16, 0);
    box('wood', wx, win.y1 + 0.05, Z0 + 0.02, ww + 0.2, 0.1, 0.16, 0); box('wood', wx, win.y0 - 0.05, Z0 + 0.1, ww + 0.3, 0.1, 0.3, 0);
    box('wood', wx, (win.y0 + win.y1) / 2, Z0 + 0.03, 0.05, wh, 0.06, 0); box('wood', wx, (win.y0 + win.y1) / 2 + 0.2, Z0 + 0.03, ww, 0.05, 0.06, 0);
    for (const dx of [-0.55, 0.55]) box('wood', wx + dx, (win.y0 + win.y1) / 2, Z0 + 0.03, 0.04, wh, 0.05, 0);
    const sky = new T.Mesh(new T.PlaneGeometry(ww + 1.5, wh + 1.5), new T.MeshBasicMaterial({ color: 0xe7f0ff }));
    sky.position.set(wx, (win.y0 + win.y1) / 2, Z0 - 0.6); group.add(sky);
    const sheer = new T.Mesh(new T.PlaneGeometry(ww, wh), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, side: T.DoubleSide }));
    sheer.position.set(wx, (win.y0 + win.y1) / 2, Z0 + 0.12); group.add(sheer);
    // curtains with pleats, pelmet and rod
    const damask = tex.damask(); damask.repeat.set(1, 3);
    function curtain(cx, w) {
      const g = new T.PlaneGeometry(w, 3.25, 22, 1), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin((P.getX(i) / w + 0.5) * 22) * 0.045);
      g.computeVertexNormals();
      const m = new T.Mesh(g, std({ color: 0xffffff, map: damask, roughness: 0.9, side: T.DoubleSide })); m.position.set(cx, 1.55, Z0 + 0.3); m.castShadow = true; group.add(m);
    }
    curtain(wx - ww / 2 - 0.18, 0.78); curtain(wx + ww / 2 + 0.18, 0.78);
    box('wood', wx, 3.2, Z0 + 0.28, ww + 1.5, 0.22, 0.22, 0); box('brass', wx, 3.3, Z0 + 0.3, ww + 1.6, 0.035, 0.035, 0);
    for (const sx of [-1, 1]) shape('brass', new T.SphereGeometry(0.06, 10, 8), wx + sx * (ww / 2 + 0.85), 3.3, Z0 + 0.3, 0, 0, 0);

    /* ---------------------------------------------------------------- shelves (merged) */
    const rowsDef = [];   // each: { unit, k, y, a, b }
    W.units.forEach((u) => {
      const d = SH.depth, len = u.b - u.a, mid = (u.a + u.b) / 2, f = u.fix + u.side * d / 2;
      const along = (c, thick, h, y, dep, mk) => u.axis === 'z' ? box(mk, f - u.side * (d / 2 - dep / 2), y, c, dep, h, thick, 0) : box(mk, c, y, f - u.side * (d / 2 - dep / 2), thick, h, dep, 0);
      // back panel + sides + plinth + boards
      if (u.axis === 'z') {
        box('back', u.fix + u.side * 0.02, SH.height / 2, mid, 0.04, SH.height, len, 0);
        for (const c of [u.a + 0.025, u.b - 0.025]) box('wood', f, SH.height / 2, c, d, SH.height, 0.05, 0);
        box('wood', u.fix + u.side * (d - 0.02), SH.plinth / 2, mid, 0.04, SH.plinth, len, 0);
        for (let k = 0; k <= SH.rows; k++) box('wood', f, SH.plinth + k * SH.pitch + SH.board / 2, mid, d, SH.board, len, 0);
        col(u.side > 0 ? u.fix : u.fix - d, 0, u.a, u.side > 0 ? u.fix + d : u.fix, H, u.b);
      } else {
        box('back', mid, SH.height / 2, u.fix + u.side * 0.02, len, SH.height, 0.04, 0);
        for (const c of [u.a + 0.025, u.b - 0.025]) box('wood', c, SH.height / 2, f, 0.05, SH.height, d, 0);
        box('wood', mid, SH.plinth / 2, u.fix + u.side * (d - 0.02), len, SH.plinth, 0.04, 0);
        for (let k = 0; k <= SH.rows; k++) box('wood', mid, SH.plinth + k * SH.pitch + SH.board / 2, f, len, SH.board, d, 0);
        col(u.a, 0, u.side > 0 ? u.fix : u.fix - d, u.b, H, u.side > 0 ? u.fix + d : u.fix);
      }
      // carved cornice: a crown band, dentils and corbel brackets at the ends (the look of the reference)
      const top = SH.height, front = u.fix + u.side * d;
      if (u.axis === 'z') {
        box('wood', u.fix + u.side * (d / 2 + 0.03), top + 0.1, mid, d + 0.06, 0.2, len + 0.04, 0);
        box('wood', u.fix + u.side * (d / 2 + 0.07), top + 0.27, mid, d + 0.14, 0.1, len + 0.08, 0);
        for (let c = u.a + 0.05; c < u.b - 0.04; c += 0.09) box('wood', front + u.side * 0.015, top - 0.04, c, 0.03, 0.06, 0.045, 0);
        for (const c of [u.a, u.b]) { box('wood', front + u.side * 0.02, top - 0.14, c, 0.1, 0.4, 0.12, 0); shape('wood', new T.SphereGeometry(0.075, 10, 8), front + u.side * 0.08, top - 0.36, c, 0, 0, 0); }
      } else {
        box('wood', mid, top + 0.1, u.fix + u.side * (d / 2 + 0.03), len + 0.04, 0.2, d + 0.06, 0);
        box('wood', mid, top + 0.27, u.fix + u.side * (d / 2 + 0.07), len + 0.08, 0.1, d + 0.14, 0);
        for (let c = u.a + 0.05; c < u.b - 0.04; c += 0.09) box('wood', c, top - 0.04, front + u.side * 0.015, 0.045, 0.06, 0.03, 0);
        for (const c of [u.a, u.b]) { box('wood', c, top - 0.14, front + u.side * 0.02, 0.12, 0.4, 0.1, 0); shape('wood', new T.SphereGeometry(0.075, 10, 8), c, top - 0.36, front + u.side * 0.08, 0, 0, 0); }
      }
      for (let k = 0; k < SH.rows; k++) rowsDef.push({ unit: u, k, y: SH.plinth + k * SH.pitch + SH.board, a: u.a + 0.06, b: u.b - 0.06 });
    });
    // the brass rail for the ladder, on the east shelves
    const L = W.ladder;
    box('brass', X1 - SH.depth - 0.055, L.railY, 0, 0.035, 0.035, L.zMax - L.zMin + 1.2, 0);
    for (const z of [L.zMin - 0.35, L.zMax + 0.35, 0]) box('brass', X1 - SH.depth - 0.03, L.railY, z, 0.05, 0.1, 0.035, 0);
    // a brass picture-light bar over the north-east shelves is skipped; the chandelier lights the room

    /* ---------------------------------------------------------------- desk */
    const D = W.desk, dx = D.x, dz = D.z;
    box('woodL', dx, D.h - 0.03, dz, D.w, 0.06, D.d, 0);                                          // top
    box('leatherG', dx, D.h + 0.001, dz, D.w - 0.22, 0.004, D.d - 0.2, 0);                          // leather inlay (textured box)
    box('woodL', dx, D.h - 0.075, dz + D.d / 2 - 0.02, D.w - 0.1, 0.07, 0.05, 0);                  // carved apron (front)
    for (const sx of [-1, 1]) {
      const px = dx + sx * (D.w / 2 - 0.3);
      box('woodL', px, (D.h - 0.06) / 2, dz, 0.55, D.h - 0.06, D.d - 0.08, 0);                       // pedestal
      for (let i = 0; i < 3; i++) {
        const y = 0.13 + i * 0.2; box('woodL', px, y, dz + D.d / 2 - 0.035, 0.46, 0.17, 0.03, 0);
        box('brass', px, y, dz + D.d / 2 - 0.01, 0.1, 0.02, 0.02, 0);
      }
      for (const fz of [-1, 1]) shape('woodL', new T.SphereGeometry(0.06, 10, 8), px + sx * 0.22, 0.05, dz + fz * (D.d / 2 - 0.1), 0, 0, 0);
      shape('woodL', new T.CylinderGeometry(0.1, 0.1, 0.02, 14), px, D.h - 0.17, dz + D.d / 2 + 0.002, 0, Math.PI / 2, 0);   // carved roundel
    }
    box('woodL', dx, 0.35, dz - D.d / 2 + 0.04, D.w - 0.9, 0.7, 0.04, 0);                           // kneehole back
    col(dx - D.w / 2, 0, dz - D.d / 2, dx + D.w / 2, D.h, dz + D.d / 2);
    // things on the desk
    const top = D.h + 0.004;
    shape('brass', new T.CylinderGeometry(0.07, 0.09, 0.03, 14), dx - 0.65, top + 0.015, dz - 0.08, 0, 0, 0);          // lamp base
    shape('brass', new T.CylinderGeometry(0.012, 0.012, 0.34, 8), dx - 0.65, top + 0.19, dz - 0.08, 0, 0, 0);
    shape('greenShade', new T.CylinderGeometry(0.1, 0.17, 0.12, 18, 1, true), dx - 0.65, top + 0.4, dz - 0.08, 0, 0, 0);
    shape('bulb', new T.SphereGeometry(0.03, 8, 6), dx - 0.65, top + 0.36, dz - 0.08, 0, 0, 0);
    shape('dark', new T.CylinderGeometry(0.035, 0.04, 0.05, 10), dx + 0.62, top + 0.025, dz - 0.18, 0, 0, 0);       // inkwell
    box('brass', dx + 0.62, top + 0.055, dz - 0.18, 0.02, 0.012, 0.02, 0);
    for (let i = 0; i < 4; i++) box(i % 2 ? 'chair' : 'chairG', dx + 0.7, top + 0.025 + i * 0.045, dz + 0.1, 0.26 - i * 0.012, 0.04, 0.19, 0.1 - i * 0.05);   // stack of books
    for (const sx of [-1, 1]) { shape('brass', new T.CylinderGeometry(0.02, 0.035, 0.2, 10), dx + sx * 0.3 + 0.05, top + 0.1, dz + 0.3, 0, 0, 0); shape('paper', new T.CylinderGeometry(0.012, 0.012, 0.09, 8), dx + sx * 0.3 + 0.05, top + 0.25, dz + 0.3, 0, 0, 0); }   // candlesticks on the far side   // candlesticks
    box('chairG', dx - 0.1, top + 0.012, dz + 0.06, 0.5, 0.024, 0.34, 0.12);                                    // the open book: covers and pages
    box('paper', dx - 0.22, top + 0.03, dz + 0.06, 0.23, 0.02, 0.31, 0.12, 0, 0.05); box('paper', dx + 0.02, top + 0.03, dz + 0.04, 0.23, 0.02, 0.31, 0.12, 0, -0.05);
    box('brass', dx + 0.3, top + 0.02, dz - 0.32, 0.12, 0.035, 0.06, 0.3);                                          // pen tray
    shape('brass', new T.CylinderGeometry(0.045, 0.045, 0.03, 18), dx - 0.35, top + 0.02, dz + 0.32, 0, Math.PI / 2, 0);   // little clock

    /* ---------------------------------------------------------------- chairs, side table, globe, floor lamp */
    function chair(cx, cz, yaw, big, key) {
      const c = Math.cos(yaw), s = Math.sin(yaw), at = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];
      const w = big ? 0.8 : 0.52, d = big ? 0.78 : 0.5, sh = big ? 0.43 : 0.46;
      let p = at(0, 0); box(key, p[0], sh, p[1], w, 0.16, d, yaw);                                   // seat
      p = at(0, -d / 2 + 0.04); box(key, p[0], sh + (big ? 0.42 : 0.3), p[1], w, big ? 0.82 : 0.6, 0.1, yaw, -0.12);   // back
      for (const sx of [-1, 1]) { p = at(sx * (w / 2 - 0.03), -0.02); box(key, p[0], sh + 0.2, p[1], 0.09, 0.2, d - 0.1, yaw); }   // arms
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { p = at(sx * (w / 2 - 0.05), sz * (d / 2 - 0.05)); box('wood', p[0], 0.18, p[1], 0.06, 0.36, 0.06, yaw); }
      return at;
    }
    chair(0, -2.62, Math.PI, false, 'chair');           // behind the desk, facing the room
    chair(0, -0.7, 0, false, 'chairG');                 // the visitor's chair
    chair(-2.55, 1.95, -Math.PI / 2 + 0.55, true, 'chair');   // wing armchair by the shelves
    col(-0.3, 0, -2.9, 0.3, 0.9, -2.34); col(-0.3, 0, -0.98, 0.3, 0.9, -0.42); col(-3.0, 0, 1.55, -2.1, 1.0, 2.4);
    shape('wood', new T.CylinderGeometry(0.28, 0.3, 0.04, 20), -1.9, 0.62, 2.85, 0, 0, 0); shape('wood', new T.CylinderGeometry(0.04, 0.07, 0.6, 10), -1.9, 0.3, 2.85, 0, 0, 0);   // side table
    box('chairG', -1.9, 0.67, 2.85, 0.2, 0.05, 0.15, 0.3); shape('paper', new T.CylinderGeometry(0.04, 0.035, 0.07, 10), -1.78, 0.68, 2.9, 0, 0, 0);
    col(-2.2, 0, 2.55, -1.6, 0.7, 3.15);
    shape('woodL', new T.TorusGeometry(0.3, 0.018, 8, 28), -3.15, 1.08, -2.6, 0.4, 0.4, 0); shape('globe', new T.SphereGeometry(0.26, 18, 14), -3.15, 1.08, -2.6, 0, 0, 0);   // globe
    shape('woodL', new T.CylinderGeometry(0.03, 0.14, 0.9, 10), -3.15, 0.45, -2.6, 0, 0, 0);
    col(-3.45, 0, -2.9, -2.85, 1.4, -2.3);
    shape('brass', new T.CylinderGeometry(0.015, 0.05, 1.5, 8), -3.2, 0.75, 2.75, 0, 0, 0); shape('shade', new T.CylinderGeometry(0.16, 0.26, 0.26, 18, 1, true), -3.2, 1.62, 2.75, 0, 0, 0);   // floor lamp
    shape('bulb', new T.SphereGeometry(0.04, 8, 6), -3.2, 1.58, 2.75, 0, 0, 0);
    col(-3.35, 0, 2.6, -3.05, 1.8, 2.9);

    /* ---------------------------------------------------------------- chandelier */
    shape('brass', new T.CylinderGeometry(0.012, 0.012, 0.6, 6), 0, H - 0.5, 0, 0, 0, 0);
    shape('brass', new T.SphereGeometry(0.1, 14, 10), 0, H - 0.84, 0, 0, 0, 0); shape('brass', new T.CylinderGeometry(0.035, 0.02, 0.28, 10), 0, H - 1.05, 0, 0, 0, 0);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2, rx = Math.cos(a) * 0.46, rz = Math.sin(a) * 0.46;
      box('brass', rx / 2, H - 0.86, rz / 2, 0.46, 0.02, 0.02, -a); shape('brass', new T.SphereGeometry(0.032, 8, 6), rx, H - 0.86, rz, 0, 0, 0);
      shape('brass', new T.CylinderGeometry(0.018, 0.018, 0.1, 6), rx, H - 0.8, rz, 0, 0, 0);
      shape('shade', new T.CylinderGeometry(0.075, 0.14, 0.18, 14, 1, true), rx, H - 0.66, rz, 0, 0, 0);
      shape('bulb', new T.SphereGeometry(0.03, 8, 6), rx, H - 0.74, rz, 0, 0, 0);
    }
    shape('brass', new T.TorusGeometry(0.46, 0.012, 6, 36), 0, H - 0.86, 0, 0, Math.PI / 2, 0);

    flush();

    /* ---------------------------------------------------------------- lights (set up by app.js too, here the local ones) */
    const lights = [];
    function pl(c, i, d, x, y, z, shadow) { const l = new T.PointLight(c, i, d, 1.6); l.position.set(x, y, z); group.add(l); lights.push(l); return l; }
    pl(0xffd9a0, 1.05, 15, 0, H - 1.0, 0.2); pl(0xffe0a8, 0.55, 6, -0.65 + D.x, 1.25, D.z - 0.08); pl(0xffd9a0, 0.5, 6, -3.2, 1.9, 2.75);

    /* ---------------------------------------------------------------- the ladder (own group, slides on the rail) */
    const ladder = new T.Group(); ladder.name = 'ladder';
    {
      const dxl = L.topX - L.baseX, ang = Math.atan2(dxl, L.railY), len = Math.hypot(dxl, L.railY);
      const lb = { wood: [], brass: [] };
      const lbox = (k, x, y, z, sx, sy, sz) => { _p.set(x, y, z); _q.identity(); _s.set(sx, sy, sz); lb[k].push({ geo: UNIT, m: new M4().compose(_p, _q, _s) }); };
      // built upright in local space (y up along the ladder), then leaned
      for (const sz of [-1, 1]) lbox('wood', 0, len / 2, sz * L.half, 0.055, len + 0.2, 0.045);
      for (let y = 0.25; y < len; y += 0.27) lbox('wood', 0, y, 0, 0.05, 0.035, L.half * 2);
      lbox('brass', 0.05, len + 0.1, -L.half, 0.07, 0.06, 0.07); lbox('brass', 0.05, len + 0.1, L.half, 0.07, 0.06, 0.07);   // hooks over the rail
      for (const sz of [-1, 1]) lbox('brass', -0.02, 0.02, sz * L.half, 0.07, 0.04, 0.07);                                       // brass shoes
      ['wood', 'brass'].forEach((k) => { if (!lb[k].length) return; const m = mergeBin(k === 'wood' ? 'woodL' : 'brass', lb[k]); m.material = mat[k === 'wood' ? 'woodL' : 'brass']; m.castShadow = true; ladder.add(m); });
      ladder.children.forEach((m) => { m.rotation.z = -ang; });
      ladder.userData = { ang, len };
      ladder.position.set(L.baseX, 0, L.z);
    }
    group.add(ladder);
    function setLadderZ(z) { L.z = Math.max(L.zMin, Math.min(L.zMax, z)); ladder.position.z = L.z; }

    /* ---------------------------------------------------------------- books */
    const bookGroup = new T.Group(); group.add(bookGroup);
    const B = { generic: null, user: null, ids: [], meta: {}, index: {}, taken: new Set(), userBooks: [], count: 0, userCount: 0, atlas: null, geoRange: [] };
    const spineTex = tex.spine();
    const genMat = std({ color: 0xffffff, map: spineTex, roughness: 0.75 });
    const BOX = new T.BoxGeometry(1, 1, 1);
    function normalOf(u) { return u.axis === 'z' ? (u.side > 0 ? 1 : -1) : 0; }
    function placeOf(u, c, w, h, d, y) {   // centre of a book standing at coordinate c along the unit, against the back panel
      const dep = SH.depth - 0.1;
      if (u.axis === 'z') return { x: u.fix + u.side * (0.045 + d / 2), y: y + h / 2, z: c, ry: u.side > 0 ? Math.PI / 2 : -Math.PI / 2 };
      return { x: c, y: y + h / 2, z: u.fix + u.side * (0.045 + d / 2), ry: u.side > 0 ? 0 : Math.PI };
    }
    function layout(userBooks) {
      // dispose the old books
      [B.generic, B.user].forEach((m) => { if (m) { bookGroup.remove(m); m.geometry.dispose(); } });
      if (B.atlas && B.atlas.texture) B.atlas.texture.dispose();
      B.ids = []; B.meta = {}; B.index = {}; B.taken = new Set(); B.generic = B.user = null;
      userBooks = (userBooks || []).slice(); const atlas = tex.spineAtlas(userBooks); B.atlas = atlas; userBooks = userBooks.slice(0, atlas.count); B.userBooks = userBooks;
      const r = rng(1859), order = [];
      // where the user's books go: a run of at most CAP per shelf, west wall at eye level and east wall up by the ladder rail first
      const ORDER = ['W3', 'E6', 'W2', 'E5', 'W4', 'E4', 'E3', 'W5', 'W1', 'E2', 'NW3', 'NE3', 'W6', 'E1', 'SW3', 'SE3'], CAP = 12;
      const pri = (rw) => { const i = ORDER.indexOf(rw.unit.id + rw.k); return i < 0 ? 100 + rw.k : i; };
      const rowsSorted = rowsDef.slice().sort((a, b) => pri(a) - pri(b));
      const slots = [], gen = [];
      let ui = 0;
      const bookDims = (userBook) => {
        const w = userBook ? 0.036 + (tex.hash(userBook.id || userBook.title) % 5) * 0.004 : 0.025 + r() * 0.035, h = userBook ? 0.26 + (tex.hash(String(userBook.id || userBook.title) + 'h') % 10) * 0.012 : 0.2 + r() * 0.17, d = userBook ? 0.21 : 0.17 + r() * 0.07;
        return { w, h: Math.min(h, SH.pitch - SH.board - 0.03), d };
      };
      rowsSorted.forEach((rw) => {
        let c = rw.a, n = 0, here = 0; const mine = ui < userBooks.length;
        const end = rw.b - (!mine && r() < 0.22 ? r() * (rw.b - rw.a) * 0.18 : 0);
        const from = (rw.a + rw.b) / 2 - CAP * 0.045 / 2;   // the user's run sits in the middle of the shelf (within the ladder's reach on the east wall)
        for (;;) {
          const ub = ui < userBooks.length && here < CAP && c >= from ? userBooks[ui] : null, bd = bookDims(ub);
          if (c + bd.w > end) break;
          const p = placeOf(rw.unit, c + bd.w / 2, bd.w, bd.h, bd.d, rw.y);
          if (ub) { slots.push({ b: ub, w: bd.w, h: bd.h, d: bd.d, p, rw, n }); ui++; here++; } else gen.push({ w: bd.w, h: bd.h, d: bd.d, p, rw, n, lean: r() < 0.015 });
          c += bd.w + 0.002; n++;
        }
      });
      // generic spines: one InstancedMesh, per-instance colour
      const gm = new T.InstancedMesh(BOX, genMat, gen.length), mm = new M4(), q = new T.Quaternion(), e = new T.Euler(), pos = new V3(), sc = new V3(), cc = new T.Color();
      gen.forEach((g, i) => {
        e.set(0, g.p.ry, g.lean ? (r() < .5 ? .22 : -.22) : 0); q.setFromEuler(e);
        const id = 'g-' + g.rw.unit.id + '-' + g.rw.k + '-' + g.n;
        // spine thickness is along the shelf (local x), height y, depth z: rotate the unit box into place
        pos.set(g.p.x, g.p.y, g.p.z); sc.set(g.w, g.h, g.d); mm.compose(pos, q, sc); gm.setMatrixAt(i, mm);
        cc.set(tex.color(id)); cc.offsetHSL(0, 0, (r() - .5) * .08); cc.convertSRGBToLinear(); gm.setColorAt(i, cc);
        B.ids.push(id);
      });
      gm.instanceMatrix.needsUpdate = true; if (gm.instanceColor) gm.instanceColor.needsUpdate = true; gm.castShadow = false; gm.receiveShadow = true; bookGroup.add(gm); B.generic = gm;
      // the user's books: one merged mesh, spines from the atlas
      const n = slots.length, P = new Float32Array(n * 36 * 3), N = new Float32Array(n * 36 * 3), U = new Float32Array(n * 36 * 2);
      B.userRange = [];
      const base = BOX.toNonIndexed(), bp = base.attributes.position, bn = base.attributes.normal, bu = base.attributes.uv, v = new V3(), nv = new V3(), nm = new T.Matrix3();
      slots.forEach((s, i) => {
        const cell = atlas.cells[i], m = new M4().compose(new V3(s.p.x, s.p.y, s.p.z), new T.Quaternion().setFromEuler(new T.Euler(0, s.p.ry, 0)), new V3(s.w, s.h, s.d));
        nm.getNormalMatrix(m);
        for (let j = 0; j < 36; j++) {
          v.fromBufferAttribute(bp, j).applyMatrix4(m); nv.fromBufferAttribute(bn, j).applyMatrix3(nm).normalize();
          const o = i * 36 + j; P[o * 3] = v.x; P[o * 3 + 1] = v.y; P[o * 3 + 2] = v.z; N[o * 3] = nv.x; N[o * 3 + 1] = nv.y; N[o * 3 + 2] = nv.z;
          if (j >= 24 && j < 30) { U[o * 2] = cell[0] + (cell[2] - cell[0]) * bu.getX(j); U[o * 2 + 1] = cell[1] + (cell[3] - cell[1]) * bu.getY(j); }   // +z face = the spine
          else { U[o * 2] = (cell[0] + cell[2]) / 2; U[o * 2 + 1] = cell[3] - 3 / 1024; }
        }
        const id = s.b.id != null ? String(s.b.id) : 'u-' + i;
        B.ids.push(id); B.index[id] = i; B.meta[id] = { i, title: s.b.title, author: s.b.author || '', ref: s.b.ref || null, text: s.b.text || '', unit: s.rw.unit.id, row: s.rw.k, base: [s.p.x, s.p.y, s.p.z], out: s.rw.unit.axis === 'z' ? [s.rw.unit.side, 0, 0] : [0, 0, s.rw.unit.side] };
        B.userRange.push(id);
      });
      const ug = new T.BufferGeometry(); ug.setAttribute('position', new T.BufferAttribute(P, 3)); ug.setAttribute('normal', new T.BufferAttribute(N, 3)); ug.setAttribute('uv', new T.BufferAttribute(U, 2));
      const um = new T.Mesh(ug, std({ color: 0xffffff, map: atlas.texture, roughness: 0.65 })); um.receiveShadow = true; um.visible = n > 0; bookGroup.add(um); B.user = um;
      B.count = gen.length + n; B.userCount = n;
    }
    function userIdAt(faceIndex) { const i = Math.floor(faceIndex / 12); return B.userRange[i] || null; }
    function take(id, on) {   // slide the book half out of the shelf (or push it back)
      const mta = B.meta[id]; if (!mta || !B.user) return null;
      if (on == null) on = !B.taken.has(id);
      const P = B.user.geometry.attributes.position, off = on ? 0.13 : -0.13;
      if (on === B.taken.has(id)) return on;
      for (let j = 0; j < 36; j++) { const o = mta.i * 36 + j; P.setX(o, P.getX(o) + mta.out[0] * off); P.setZ(o, P.getZ(o) + mta.out[2] * off); P.setY(o, P.getY(o) + (on ? 0.012 : -0.012)); }
      P.needsUpdate = true; B.user.geometry.computeBoundingSphere(); B.user.geometry.boundingBox = null;
      if (on) B.taken.add(id); else B.taken.delete(id);
      return on;
    }
    layout(opts.books || []);

    return {
      group, colliders, ladder, ladderCfg: L, setLadderZ,
      books: {
        get count() { return B.count; }, get userCount() { return B.userCount; }, ids: () => B.userRange.slice(), meta: (id) => B.meta[id] || null,
        get mesh() { return B.user; }, userIdAt, take, isTaken: (id) => B.taken.has(id), set: layout, capacity: () => (B.atlas ? B.atlas.capacity : 0), takenIds: () => Array.from(B.taken)
      },
      update(dt) { /* static room: nothing animates; the chandelier is steady */ },
      lights
    };
  }
  root.StudyScene = { build };
})(typeof window !== 'undefined' ? window : globalThis);

/* Minest · Spatial Home — environment "study": EC–6 Study Studio.
   Not a new room: it is THE STUDY (study/ on main, commit 8ba6e75 — an English private library: walnut shelves on every
   wall, a carved desk with a green leather top and a banker's lamp, coffered ceiling, chandelier, parquet, a Persian carpet,
   leather chairs, a rolling ladder), built by its own unchanged builder (js/study/world.js, textures.js, scene.js).
   This file only:
   · moves the ladder to the north end of its rail (layout data, not code) so a credenza fits in front of the east shelves;
   · adds three pieces in the Study's own walnut: an easel that carries the EC–6 board (the room's centre, in front of the
     west shelves), a credenza (projector, album, medals, car model) and a lectern by the armchair (the reading stand);
   · gives every thing of Spatial Home its place (the same anchor names as the other environments) without stacking
     anything on the Study's own desk things (lamp, inkwell, candlesticks, open book, pen tray, clock);
   · lets the window and the lights follow the time of day (the Living Window): the sky behind the glass and the daylight
     through it by day, the chandelier, banker's lamp and floor lamp warmer at night. */
(function (root) {
  'use strict';
  var THREE = root.THREE, SR = root.SpatialRoom, PT = SR && SR.parts;
  if (!SR || !root.StudyWorld || !root.StudyScene || !root.StudyTex) return;

  function walnut(TX) {
    var lin = function (h) { return new THREE.Color(h).convertSRGBToLinear(); };
    return {
      dark: new THREE.MeshStandardMaterial({ color: lin(0xb59a86), map: TX.wood('dark'), roughness: 0.55 }),
      light: new THREE.MeshStandardMaterial({ color: lin(0xd9bda0), map: TX.wood('light'), roughness: 0.5 }),
      brass: new THREE.MeshStandardMaterial({ color: lin(0xc9a24a), roughness: 0.32, metalness: 0.85 }),
      leather: new THREE.MeshStandardMaterial({ color: lin(0xffffff), map: TX.leather(), roughness: 0.6 })
    };
  }
  function box(g, m, x, y, z, w, h, d, ry) {
    var b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); if (ry) b.rotation.y = ry;
    b.castShadow = true; b.receiveShadow = true; g.add(b); return b;
  }

  /* the easel: two raked walnut posts, a cross rail, a ledge the board stands on; the board itself is the EC–6 board object */
  function easel(g, M, x, z) {
    var e = new THREE.Group(); e.position.set(x, 0, z); g.add(e);
    [-1.12, 1.12].forEach(function (dz) {
      var post = box(e, M.dark, 0.06, 1.25, dz, 0.07, 2.5, 0.07); post.rotation.z = -0.06;
      box(e, M.dark, 0.06, 0.03, dz, 0.5, 0.06, 0.12);                                     // foot
      box(e, M.brass, 0.1, 0.06, dz, 0.06, 0.03, 0.14);
    });
    box(e, M.dark, 0.18, 0.86, 0, 0.16, 0.05, 2.3);                                        // ledge
    box(e, M.light, 0.24, 0.9, 0, 0.04, 0.04, 2.3);                                        // lip
    box(e, M.dark, 0.0, 2.42, 0, 0.08, 0.08, 2.4);                                         // top rail
    box(e, M.brass, 0.05, 2.42, 0, 0.1, 0.1, 0.1);                                         // finial
    return e;
  }
  /* the credenza: three panelled doors, brass pulls, a leather top */
  function credenza(g, M, x0, z0, z1) {
    var d = 0.5, h = 0.78, cx = x0 + d / 2, cz = (z0 + z1) / 2, L = z1 - z0;
    box(g, M.dark, cx, h / 2, cz, d, h - 0.02, L);
    box(g, M.light, cx, h + 0.01, cz, d + 0.04, 0.03, L + 0.04);
    box(g, M.leather, cx, h + 0.027, cz, d - 0.08, 0.004, L - 0.1);
    for (var i = 0; i < 3; i++) {
      var a = z0 + 0.05 + i * (L - 0.1) / 3, b = a + (L - 0.1) / 3 - 0.03;
      box(g, M.light, x0 - 0.005, 0.42, (a + b) / 2, 0.02, 0.56, b - a);
      box(g, M.brass, x0 - 0.025, 0.5, b - 0.06, 0.02, 0.1, 0.02);
    }
    box(g, M.dark, cx, 0.03, cz, d - 0.04, 0.06, L - 0.04);
  }
  function lectern(g, M, x, z) {
    box(g, M.dark, x, 0.02, z, 0.42, 0.04, 0.42);
    box(g, M.light, x, 0.38, z, 0.1, 0.7, 0.1);
    box(g, M.dark, x, 0.75, z, 0.46, 0.04, 0.4);
    box(g, M.brass, x, 0.05, z, 0.12, 0.04, 0.12);
  }

  function build(scene) {
    var holder = new THREE.Group(); holder.name = 'env-study'; scene.add(holder);
    var W = root.StudyWorld.create();
    W.ladder.z = -1.6;                                   // layout data only: the ladder waits at the north end of its rail
    var built = root.StudyScene.build(W, THREE, root.StudyTex, { books: [] });
    holder.add(built.group);
    built.group.traverse(function (m) { if (m.isMesh && !m.isInstancedMesh) { m.receiveShadow = true; } });
    var M = walnut(root.StudyTex), g = new THREE.Group(); holder.add(g);

    var X0 = W.X0, X1 = W.X1, Z0 = W.Z0, Z1 = W.Z1, H = W.H, SHD = W.SH.depth;
    easel(g, M, X0 + SHD + 0.22, -0.3);
    credenza(g, M, X1 - SHD - 0.52, 0.95, 2.65);
    lectern(g, M, -1.25, 2.2);

    /* light: the Study's own warm room, daylight through the north window */
    var hemi = new THREE.HemisphereLight(0xffe9cc, 0x3b2a1c, 0.7); holder.add(hemi);
    var sun = new THREE.DirectionalLight(0xdbe6ff, 1.0); sun.position.set(0.5, 4.2, Z0 - 4); sun.target.position.set(0, 0.6, 0.5);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -5; sc.right = 5; sc.top = 5; sc.bottom = -5; sc.near = 0.5; sc.far = 14;
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; holder.add(sun); holder.add(sun.target);
    var bank = new THREE.PointLight(0x9fe0a8, 0.25, 2.2, 2); bank.position.set(W.desk.x - 0.65, W.desk.h + 0.35, W.desk.z - 0.08); holder.add(bank);   // the green banker's lamp
    var boardLight = new THREE.SpotLight(0xffe2b8, 0.55, 5, 0.6, 0.6, 1.5); boardLight.position.set(X0 + 1.9, H - 0.3, -0.3); boardLight.target.position.set(X0 + 0.5, 1.6, -0.3); holder.add(boardLight); holder.add(boardLight.target);
    scene.fog = null; scene.background = new THREE.Color(0x15100c);

    /* the window's sky (the Study draws it as a plain plane behind the glass) */
    var sky = null; built.group.traverse(function (m) { if (!sky && m.isMesh && m.material && m.material.isMeshBasicMaterial && m.material.color && m.material.color.getHex() === 0xe7f0ff) sky = m; });
    var sheer = null; built.group.traverse(function (m) { if (!sheer && m.isMesh && m.material && m.material.isMeshBasicMaterial && m.material.transparent && Math.abs(m.material.opacity - 0.45) < 0.01 && m.material.color.getHex() === 0xffffff) sheer = m; });
    var base = (built.lights || []).map(function (l) { return l.intensity; });
    var mode = 'auto', lastApply = -99;
    function c3(a, b, k) { return new THREE.Color(a).lerp(new THREE.Color(b), k); }
    function apply() {
      var T = SR.timeOfDay(mode), L = T.light, K = T.dusk, N = T.night;
      if (sky) sky.material.color.copy(c3('#101a35', '#e7f0ff', L)).lerp(new THREE.Color('#f6b48a'), K * 0.6);
      sun.intensity = 0.05 + 0.95 * L; sun.color.copy(c3('#8fa4ff', '#dbe6ff', L)).lerp(new THREE.Color('#ffb27a'), K * 0.6);
      hemi.intensity = 0.32 + 0.38 * L;
      (built.lights || []).forEach(function (l, i) { l.intensity = (base[i] || 0.5) * (0.75 + 0.6 * N); });
      bank.intensity = 0.15 + 0.5 * N; boardLight.intensity = 0.35 + 0.45 * N;
    }
    apply();

    /* anchors: where each thing of Spatial Home goes in the Study (y = the surface it stands on) */
    var top = W.desk.h + 0.004, dz = W.desk.z, PI = Math.PI;
    var anchors = {
      'desk.left': { p: [-0.15, top, dz - 0.24], ry: PI },              // typewriter: in front of the chair, between the lamp and the pen tray
      'desk.right': { p: [0.3, top, dz + 0.03], ry: PI },               // planner: beside the open book
      'desk.quill': { p: [-0.42, top, dz - 0.3], ry: PI + 0.25 },
      'desk.mochi': { p: [0.8, top, dz - 0.3], ry: PI - 0.3 },
      'desk.key': { p: [0.06, top, dz + 0.28], ry: PI + 0.3 },
      'desk.book': { p: [-1.25, 0.77, 2.2], ry: PI },                   // the reading stand on the lectern by the armchair
      'sill.left': { p: [-0.72, W.win.y0, Z0 + 0.12], ry: 0 },          // the magic ornament on the window sill
      'corner.window': { p: [1.8, 0, Z1 - SHD - 0.42], ry: PI },        // Octo's aquarium in front of the south-east shelves
      'wall.left': { p: [X0 + SHD + 0.26, 1.6, -0.3], ry: PI / 2 },      // the EC–6 board on the easel
      'cabinet.left': { p: [X1 - SHD - 0.27, 0.81, 1.15], ry: -PI / 2 },
      'shelf.mid': { p: [X1 - SHD - 0.27, 0.81, 1.6], ry: -PI / 2 },
      'cabinet.top': { p: [X1 - SHD - 0.27, 0.81, 2.04], ry: -PI / 2 },
      'cabinet.right': { p: [X1 - SHD - 0.27, 0.81, 2.43], ry: -PI / 2 },
      'wall.right': { p: [X1 - SHD - 0.005, 1.65, 1.8], ry: -PI / 2 },
      'floor.pack': { p: [-1.45, 0, W.desk.z + 0.1], ry: 0.45 },             // the backpack, on the floor left of the desk
      'floor.gramo': { p: [X1 - SHD - 0.4, 0, -0.35], ry: -PI / 2 },        // the gramophone in front of the east shelves
      'floor.film': { p: [-1.7, 0, 0.95], ry: 0 },                          // the film projector and its screen, on the open floor by the easel
      'floor.portal': { p: [X0 + SHD + 0.2, 0, 2.3], ry: PI / 2 },
      'floor.window': PT.anchors(W.win.y0)['floor.window'],
      'floor.holo': { p: [2.15, 0, 0.25], ry: -PI / 2 }                     // the holo lab console, open floor before the east shelves          // the Times Square archway, west side by the reading corner
    };
    /* what you cannot walk through: the Study's own colliders that reach the floor, and the pieces added here */
    var solids = (built.colliders || []).filter(function (c) { return c.min.y < 1 && c.max.y > 0.2; }).map(function (c) { return [c.min.x, c.min.z, c.max.x, c.max.z]; });
    solids.push([X0, -1.5, X0 + SHD + 0.55, 0.9], [X1 - SHD - 0.56, 0.9, X1, 2.7], [-1.5, 1.95, -1.0, 2.45], [1.35, Z1 - SHD - 0.66, 2.25, Z1]);

    return {
      id: 'study', name: 'EC–6 Study Studio', group: built.group, holder: holder, far: 60, size: { W: X1, D: Z1, H: H },
      anchors: anchors, avatar: PT.avatar, backdrop: [sky, sheer].filter(Boolean),   // the plain sky behind the glass and the sheer: hidden (sheer drawn back) when a window view is chosen (views.js)
      start: { pos: [0.7, 1.5, 2.2], yaw: 0.32, pitch: -0.08 },
      /* the desk chair, for the resident: it sits facing the desk and gets in and out from the east side */
      seat: { x: 0, z: W.desk.z - 0.84, yaw: 0, approach: [0.62, W.desk.z - 0.78], y: 0.46 },
      desk: { pos: [0, 1.5, W.desk.z - 1.05], look: [0, 0.78, W.desk.z + 1.1] },        // sitting in the desk chair, facing the room
      solids: solids,
      setTime: function (m) { mode = m || 'auto'; apply(); },
      tick: function (t) { if (t - lastApply > 20) { lastApply = t; apply(); } },
      dispose: function () { SR.disposeTree(holder); scene.background = null; }
    };
  }
  SR.register({ id: 'study', name: 'English Study', zh: '英式书房（原 EC–6 书房）', icon: '📚', build: build });   // 2026-11-13: the EC–6 room is now the Victorian Study
})(window);

/* Minest · Spatial Home — two rooms made from the interiors' GLBs (interiors-glb/assets, 2026-11-13):
   "kings-hall"  The King's Hall, Skokloster Castle (scan by Erik Lernestål, CC BY 4.0 — credited on screen)
   "victorian"   The Victorian Study (Fox Dev assets, published with the author's permission per the user)
   Each room gets an office corner with Spatial Home's own desk, chair, shelf and cabinet, so every thing keeps its usual
   place (the same anchor names as the other rooms); the EC–6 board stands on an easel. The rest of the hall is open to
   walk; what you cannot walk through comes from the model itself (triangles between knee and chest height, rasterised
   into a 20 cm grid once it has loaded — the same method as the walk-in viewer). The GLB loads in the background; the
   office corner is there at once. */
(function (root) {
  'use strict';
  var THREE = root.THREE, SR = root.SpatialRoom, PT = SR && SR.parts;
  if (!SR || !PT) return;

  function siteBase() {
    if (/^https?:$/.test(location.protocol)) return /\/spatial-home\//.test(location.pathname) ? '../' : '';
    return 'https://minest-app.vercel.app/';
  }
  var loaderP = null;
  function gltfLoader() {
    if (THREE.GLTFLoader && root.MeshoptDecoder) return Promise.resolve();
    function add(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = siteBase() + src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
    if (!loaderP) loaderP = Promise.all([THREE.GLTFLoader ? null : add('vendor/GLTFLoader.js'), root.MeshoptDecoder ? null : add('vendor/meshopt_decoder.js')]);   // the scans ship meshopt-compressed
    return loaderP;
  }
  /* 2026-11-26 打开快：模型的字节在房间一搭就开始下（或更早：开屏时 SpatialGLB.prefetch），不再等房间搭完、解码脚本 onload 之后 */
  var GLB_BYTES = root.MinestRenderRuntime.byteCache(root.MinestRenderRuntime.tier.modelCacheBytes), GLB_DEFS = {};
  function glbUrl(def) { return siteBase() + (def.lite && TEXCAP && TEXCAP <= 1024 ? def.lite : def.glb); }   // phones: the same model with its textures already at 1024² (a third of the bytes)
  function glbBytes(def) {
    var u = glbUrl(def);
    return GLB_BYTES.load(u, function () {
      return new Promise(function (res, rej) {
        var x = new XMLHttpRequest(); x.open('GET', u, true); x.responseType = 'arraybuffer';
        x.onload = function () { if ((x.status === 200 || x.status === 0) && x.response && x.response.byteLength) res(x.response); else rej(new Error('glb ' + x.status)); };
        x.onerror = function () { rej(new Error('glb network')); }; x.send();
      });
    });
  }
  var GLB_PENDING = 0;
  root.SpatialGLB = { prefetch: function (id) { var d = GLB_DEFS[id]; if (!d) return false; gltfLoader().catch(function () {}); glbBytes(d).catch(function () {}); return true; },
    warm: function () { gltfLoader().catch(function () {}); }, has: function (id) { return !!GLB_DEFS[id]; }, pending: function () { return GLB_PENDING > 0; },
    stats: GLB_BYTES.stats };
  function raw(attr, i, c) {
    var a = attr.isInterleavedBufferAttribute ? attr.data.array : attr.array, v = c === 0 ? attr.getX(i) : c === 1 ? attr.getY(i) : attr.getZ(i);
    if (!attr.normalized) return v;
    if (a instanceof Int16Array) return Math.max(v / 32767, -1); if (a instanceof Uint16Array) return v / 65535;
    if (a instanceof Int8Array) return Math.max(v / 127, -1); if (a instanceof Uint8Array) return v / 255; return v;
  }
  /* obstacles of a loaded model, in room coordinates: runs of blocked 20 cm cells → [x0, z0, x1, z1] boxes */
  function solidsOf(model, floorY, keepOut) {
    model.updateMatrixWorld(true);
    var CELL = 0.2, box = new THREE.Box3().setFromObject(model), x0 = box.min.x, z0 = box.min.z, nx = Math.ceil((box.max.x - x0) / CELL) + 1, nz = Math.ceil((box.max.z - z0) / CELL) + 1;
    var block = new Uint8Array(nx * nz), lo = floorY + 0.32, hi = floorY + 1.7, A = new THREE.Vector3();
    model.traverse(function (m) {
      if (!m.isMesh) return; var pos = m.geometry.attributes.position, idx = m.geometry.index, cnt = idx ? idx.count : pos.count, M = m.matrixWorld, P = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      for (var k = 0; k + 2 < cnt; k += 3) {
        for (var j = 0; j < 3; j++) { var i = idx ? idx.getX(k + j) : k + j; A.set(raw(pos, i, 0), raw(pos, i, 1), raw(pos, i, 2)).applyMatrix4(M); P[j * 3] = A.x; P[j * 3 + 1] = A.y; P[j * 3 + 2] = A.z; }
        var ymin = Math.min(P[1], P[4], P[7]), ymax = Math.max(P[1], P[4], P[7]); if (ymax < lo || ymin > hi) continue;
        var xa = Math.min(P[0], P[3], P[6]), xb = Math.max(P[0], P[3], P[6]), za = Math.min(P[2], P[5], P[8]), zb = Math.max(P[2], P[5], P[8]);
        if ((xb - xa) * (zb - za) > 2.5) continue;
        for (var gz = Math.floor((za - z0) / CELL); gz <= Math.floor((zb - z0) / CELL); gz++) for (var gx = Math.floor((xa - x0) / CELL); gx <= Math.floor((xb - x0) / CELL); gx++)
          if (gx >= 0 && gz >= 0 && gx < nx && gz < nz) block[gz * nx + gx] = 1;
      }
    });
    for (var e = 0; e < nx; e++) { block[e] = block[(nz - 1) * nx + e] = 1; } for (var f = 0; f < nz; f++) { block[f * nx] = block[f * nx + nx - 1] = 1; }
    var out = [];
    for (var z = 0; z < nz; z++) {
      var run = -1;
      for (var x = 0; x <= nx; x++) {
        var b = x < nx && block[z * nx + x];
        if (b && run < 0) run = x;
        if (!b && run >= 0) {
          var r = [x0 + run * CELL, z0 + z * CELL, x0 + x * CELL, z0 + (z + 1) * CELL];
          if (!keepOut || !(r[2] > keepOut[0] && r[0] < keepOut[2] && r[3] > keepOut[1] && r[1] < keepOut[3])) out.push(r);   // the office corner is ours
          run = -1;
        }
      }
    }
    return { solids: out, box: box };
  }
  /* an easel for the board (the hall has no wall where the board should hang) */
  function easel(g, x, z, ry) {
    var e = new THREE.Group(); e.position.set(x, 0, z); e.rotation.y = ry || 0; g.add(e);
    var wood = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.6 }), brass = new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.35, metalness: 0.8 });
    function b(m, px, py, pz, w, h, d) { var k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(px, py, pz); k.castShadow = true; e.add(k); return k; }
    [-1.12, 1.12].forEach(function (dx) { b(wood, dx, 1.25, -0.06, 0.07, 2.5, 0.07).rotation.x = 0.06; b(wood, dx, 0.03, -0.06, 0.12, 0.06, 0.5); });
    b(wood, 0, 0.86, -0.18, 2.3, 0.05, 0.16); b(wood, 0, 2.42, 0, 2.4, 0.08, 0.08); b(brass, 0, 2.42, -0.05, 0.1, 0.1, 0.1);
    return e;
  }

  /* take the scanned furniture out of the room mesh (it is fused in, full of holes): drop every triangle whose centre
     falls in a cut box [x0, y0, z0, x1, y1, z1] (room coordinates) — the floor under it stays */
  function cut(model, boxes) {
    if (!boxes || !boxes.length) return; model.updateMatrixWorld(true);
    var A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), q7 = boxes.some(function (q) { return q[6]; });
    model.traverse(function (m) {
      if (!m.isMesh) return; if (!m.geometry.index) { var nIdx = []; for (var ii = 0; ii < m.geometry.attributes.position.count; ii++) nIdx.push(ii); m.geometry.setIndex(nIdx); }
      var g = m.geometry, pos = g.attributes.position, idx = g.index, M = m.matrixWorld, keep = [];
      var get = function (i, v) { return v.set(raw(pos, i, 0), raw(pos, i, 1), raw(pos, i, 2)).applyMatrix4(M); };
      for (var k = 0; k + 2 < idx.count; k += 3) {
        var a = idx.getX(k), b = idx.getX(k + 1), c = idx.getX(k + 2); get(a, A); get(b, B); get(c, C);
        var x = (A.x + B.x + C.x) / 3, y = (A.y + B.y + C.y) / 3, z = (A.z + B.z + C.z) / 3;
        var e = q7 ? Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)) : 0;
        if (boxes.some(function (q) { return x > q[0] && x < q[3] && y > q[1] && y < q[4] && z > q[2] && z < q[5] && !(q[6] && e > q[6]); })) continue;   // q[6]: only pieces smaller than this (keeps the wall behind a bookcase)
        keep.push(a, b, c);
      }
      if (keep.length !== idx.count) { g = m.geometry = g.clone(); g.setIndex(keep); }   // on its own copy: a model's rooms share one geometry (the study's four quadrants do) — cutting the shared one cut all four
    });
  }
  /* Subtract a box from triangles, splitting boundary-crossing faces and interpolating UVs.
     Unlike centroid cuts, this opens large wall panels as well as shelf boards. */
  function carveNiches(model, boxes) {
    model.updateMatrixWorld(true);
    model.traverse(function (m) {
      if (!m.isMesh || !m.geometry.attributes.position) return;
      var src=m.geometry, attrs=Object.keys(src.attributes), pos=src.attributes.position, idx=src.index;
      var bounds=new THREE.Box3().setFromObject(m);
      var cuts=boxes.filter(function(q){return bounds.intersectsBox(new THREE.Box3(new THREE.Vector3(q[0],q[1],q[2]),new THREE.Vector3(q[3],q[4],q[5])));});
      if (!cuts.length) return;
      var out={}, groups=[], cursor=0, changed=false;
      attrs.forEach(function(k){out[k]=[];});
      function vertex(i){var a={};attrs.forEach(function(k){var at=src.attributes[k],v=[];for(var c=0;c<at.itemSize;c++){var v0=at.isInterleavedBufferAttribute?at.data.array[i*at.data.stride+at.offset+c]:at.array[i*at.itemSize+c];if(at.normalized){var ar=at.isInterleavedBufferAttribute?at.data.array:at.array;if(ar instanceof Int16Array)v0=Math.max(-1,v0/32767);else if(ar instanceof Uint16Array)v0/=65535;else if(ar instanceof Int8Array)v0=Math.max(-1,v0/127);else if(ar instanceof Uint8Array)v0/=255;}v.push(v0);}a[k]=v;});a.world=new THREE.Vector3().fromArray(a.position).applyMatrix4(m.matrixWorld).toArray();return a;}
      function mix(a,b,t){var v={};attrs.concat(['world']).forEach(function(k){v[k]=a[k].map(function(x,c){return x+(b[k][c]-x)*t;});});return v;}
      function partition(poly,axis,limit,sign){var inside=[],outside=[];for(var i=0;i<poly.length;i++){var a=poly[i],b=poly[(i+1)%poly.length],da=(a.world[axis]-limit)*sign,db=(b.world[axis]-limit)*sign,ia=da>=0,ib=db>=0;(ia?inside:outside).push(a);if(ia!==ib){var v=mix(a,b,da/(da-db));inside.push(v);outside.push(v);}}return [inside,outside];}
      function subtract(poly,q){var planes=[[0,q[0],1],[0,q[3],-1],[1,q[1],1],[1,q[4],-1],[2,q[2],1],[2,q[5],-1]],rem=poly,kept=[];for(var j=0;j<6&&rem.length>=3;j++){var p=planes[j],s=partition(rem,p[0],p[1],p[2]);if(s[1].length>=3)kept.push(s[1]);rem=s[0];}if(rem.length>=3)changed=true;return kept;}
      function emit(poly,mat){for(var j=1;j+1<poly.length;j++){[poly[0],poly[j],poly[j+1]].forEach(function(v){attrs.forEach(function(k){Array.prototype.push.apply(out[k],v[k]);});});var last=groups[groups.length-1];if(last&&last.materialIndex===mat)last.count+=3;else groups.push({start:cursor,count:3,materialIndex:mat});cursor+=3;}}
      var count=idx?idx.count:pos.count;
      for(var i=0;i+2<count;i+=3){var tri=[vertex(idx?idx.getX(i):i),vertex(idx?idx.getX(i+1):i+1),vertex(idx?idx.getX(i+2):i+2)],polys=[tri];cuts.forEach(function(q){var next=[];polys.forEach(function(p){var lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];p.forEach(function(v){for(var a=0;a<3;a++){lo[a]=Math.min(lo[a],v.world[a]);hi[a]=Math.max(hi[a],v.world[a]);}});if(hi[0]<=q[0]||lo[0]>=q[3]||hi[1]<=q[1]||lo[1]>=q[4]||hi[2]<=q[2]||lo[2]>=q[5])next.push(p);else Array.prototype.push.apply(next,subtract(p,q));});polys=next;});var sg=src.groups.find(function(gr){return i>=gr.start&&i<gr.start+gr.count;}),mat=sg?sg.materialIndex:0;polys.forEach(function(p){emit(p,mat);});}
      if(!changed)return;
      var dst=new THREE.BufferGeometry();attrs.forEach(function(k){dst.setAttribute(k,new THREE.Float32BufferAttribute(out[k],src.attributes[k].itemSize));});groups.forEach(function(g){dst.addGroup(g.start,g.count,g.materialIndex);});dst.computeBoundingBox();dst.computeBoundingSphere();m.geometry=dst;
    });
  }
  /* a twin of one bookcase bay (2026-11-19, the user: "the secret door must not look like a door"): every visible
     triangle of the room inside box q, clipped to it, in world space, moved dz along z and mirrored about the bay's
     middle (so it is not the bay beside it again). The rotating bookcase wears it as its face. */
  function liftBay(holder, q, dz) {
    holder.updateMatrixWorld(true);
    var out = new THREE.Group(), zc = (q[2] + q[5]) / 2, qb = new THREE.Box3(new THREE.Vector3(q[0], q[1], q[2]), new THREE.Vector3(q[3], q[4], q[5]));
    var A = new THREE.Vector3(), N = new THREE.Vector3(), nm = new THREE.Matrix3();
    holder.traverse(function (m) {
      if (!m.isMesh || !m.geometry || !m.geometry.attributes.position || !m.material || Array.isArray(m.material) && !m.geometry.groups.length) return;
      for (var o = m; o; o = o.parent) if (!o.visible) return;
      if (!m.isInstancedMesh) { if (new THREE.Box3().setFromObject(m).intersectsBox(qb)) lift(m, m.matrixWorld, null, m.material); return; }
      /* the shelves' own books are instanced: each one is lifted alone, its instance colour baked into its vertices */
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      var IM = new THREE.Matrix4(), W = new THREE.Matrix4(), col = new THREE.Color(), mat = null;
      for (var n = 0; n < m.count; n++) {
        m.getMatrixAt(n, IM); W.multiplyMatrices(m.matrixWorld, IM);
        if (!m.geometry.boundingBox.clone().applyMatrix4(W).intersectsBox(qb)) continue;
        if (m.instanceColor) { m.getColorAt(n, col); if (!mat) { mat = m.material.clone(); mat.vertexColors = true; } }
        lift(m, W.clone(), m.instanceColor ? col.clone() : null, mat || m.material);
      }
    });
    function lift(m, MW, tint, material) {
      var src = m.geometry, pos = src.attributes.position, nrm = src.attributes.normal, uv = src.attributes.uv, idx = src.index, multi = Array.isArray(material);
      nm.getNormalMatrix(MW);
      var P = [], NN = [], UV = [], groups = [], cursor = 0;
      function vtx(i) { A.set(raw(pos, i, 0), raw(pos, i, 1), raw(pos, i, 2)).applyMatrix4(MW); var v = { w: [A.x, A.y, A.z] };
        if (nrm) { N.set(raw(nrm, i, 0), raw(nrm, i, 1), raw(nrm, i, 2)).applyMatrix3(nm).normalize(); v.n = [N.x, N.y, N.z]; }
        if (uv) v.u = [raw(uv, i, 0), raw(uv, i, 1)]; return v; }
      function mix(a, b, t) { var v = { w: a.w.map(function (x, c) { return x + (b.w[c] - x) * t; }) }; if (a.n) v.n = a.n.map(function (x, c) { return x + (b.n[c] - x) * t; }); if (a.u) v.u = a.u.map(function (x, c) { return x + (b.u[c] - x) * t; }); return v; }
      function keep(poly, axis, limit, sign) { var r = []; for (var i = 0; i < poly.length; i++) { var a = poly[i], b = poly[(i + 1) % poly.length], da = (a.w[axis] - limit) * sign, db = (b.w[axis] - limit) * sign; if (da >= 0) r.push(a); if ((da >= 0) !== (db >= 0)) r.push(mix(a, b, da / (da - db))); } return r; }
      var count = idx ? idx.count : pos.count;
      for (var i = 0; i + 2 < count; i += 3) {
        var poly = [vtx(idx ? idx.getX(i) : i), vtx(idx ? idx.getX(i + 1) : i + 1), vtx(idx ? idx.getX(i + 2) : i + 2)];
        var planes = [[0, q[0], 1], [0, q[3], -1], [1, q[1], 1], [1, q[4], -1], [2, q[2], 1], [2, q[5], -1]];
        for (var j = 0; j < 6 && poly.length >= 3; j++) poly = keep(poly, planes[j][0], planes[j][1], planes[j][2]);
        if (poly.length < 3) continue;
        var sg = multi ? src.groups.find(function (gr) { return i >= gr.start && i < gr.start + gr.count; }) : null, mat = sg ? sg.materialIndex : 0;
        for (var k = 1; k + 1 < poly.length; k++) [poly[0], poly[k + 1], poly[k]].forEach(function (v) {   // mirrored, so the winding turns round
          P.push(v.w[0], v.w[1], 2 * zc - v.w[2] + dz); if (v.n) NN.push(v.n[0], v.n[1], -v.n[2]); if (v.u) UV.push(v.u[0], v.u[1]);
          var last = groups[groups.length - 1]; if (last && last.materialIndex === mat) last.count++; else groups.push({ start: cursor, count: 1, materialIndex: mat }); cursor++;
        });
      }
      if (!P.length) return;
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      if (NN.length === P.length) g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); else g.computeVertexNormals();
      if (uv && UV.length * 3 === P.length * 2) g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
      if (multi) groups.forEach(function (gr) { g.addGroup(gr.start, gr.count, gr.materialIndex); });
      if (tint) { var C3 = new Float32Array(P.length); for (var t = 0; t < P.length; t += 3) { C3[t] = tint.r; C3[t + 1] = tint.g; C3[t + 2] = tint.b; } g.setAttribute('color', new THREE.BufferAttribute(C3, 3)); }
      g.computeBoundingBox(); g.computeBoundingSphere();
      var c = new THREE.Mesh(g, material); c.castShadow = m.castShadow; c.receiveShadow = true; c.name = 'twin:' + (m.name || ''); out.add(c);
    }
    return out;
  }
  /* window glass out of a scan: inside each box, drop only the triangles whose texture is near-white (the blown-out
     glass and sheers); the frames and glazing bars, darker, stay — the view outside then shows through */
  function cutGlass(model, boxes, thr) {
    if (!boxes || !boxes.length) return; model.updateMatrixWorld(true);
    var A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), cv = document.createElement('canvas'), cx = cv.getContext('2d');
    model.traverse(function (m) {
      if (!m.isMesh || !m.geometry.index || !m.material || !m.material.map || !m.material.map.image || !m.geometry.attributes.uv) return;
      var g = m.geometry, pos = g.attributes.position, uv = g.attributes.uv, idx = g.index, M = m.matrixWorld, keep = [], img = m.material.map.image, D = null, w = 0, h = 0, fy = m.material.map.flipY;
      var get = function (i, v) { return v.set(raw(pos, i, 0), raw(pos, i, 1), raw(pos, i, 2)).applyMatrix4(M); };
      for (var k = 0; k + 2 < idx.count; k += 3) {
        var a = idx.getX(k), b = idx.getX(k + 1), c = idx.getX(k + 2); get(a, A); get(b, B); get(c, C);
        var x = (A.x + B.x + C.x) / 3, y = (A.y + B.y + C.y) / 3, z = (A.z + B.z + C.z) / 3;
        if (boxes.some(function (q) { return x > q[0] && x < q[3] && y > q[1] && y < q[4] && z > q[2] && z < q[5]; })) {
          if (!D) { w = Math.max(1, img.width / 4 | 0); h = Math.max(1, img.height / 4 | 0); cv.width = w; cv.height = h; cx.drawImage(img, 0, 0, w, h); D = cx.getImageData(0, 0, w, h).data; }
          var u = (raw(uv, a, 0) + raw(uv, b, 0) + raw(uv, c, 0)) / 3, v = (raw(uv, a, 1) + raw(uv, b, 1) + raw(uv, c, 1)) / 3;
          var px = Math.min(w - 1, Math.max(0, (u % 1) * w | 0)), py = Math.min(h - 1, Math.max(0, ((fy ? 1 - v : v) % 1) * h | 0)), o = (py * w + px) * 4;
          if ((D[o] + D[o + 1] + D[o + 2]) / 3 >= thr) continue;
        }
        keep.push(a, b, c);
      }
      if (keep.length !== idx.count) { g = m.geometry = g.clone(); g.setIndex(keep); }   // on its own copy: a model's rooms share one geometry (the study's four quadrants do) — cutting the shared one cut all four
    });
  }
  /* the royal garden outside the King's Hall windows (both sides): a sky, lawns, a broderie parterre with box hedges,
     topiary and a fountain, a canal between avenues of trees, bosquets, a rotunda at the end, woods on the horizon */
  function royalGarden(holder) {
    var root = new THREE.Group(), side = new THREE.Group(), G = -4.5, mats = [];   // the hall is on the upper floor: the garden is seen from above
    function L(h) { return new THREE.Color(h).convertSRGBToLinear(); }
    function lam(h, o) { var m = new THREE.MeshLambertMaterial(Object.assign({ color: L(h) }, o || {})); m.userData.base = m.color.clone(); mats.push(m); return m; }
    function cvs(w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; }
    var skyT = cvs(8, 512, function (x, w, h) { var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3f78c0'); g.addColorStop(0.38, '#86b4e0'); g.addColorStop(0.5, '#e4edf2'); g.addColorStop(1, '#cfd8c8'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
    var skyM = new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, depthWrite: false, fog: false }); skyM.userData.base = new THREE.Color(1, 1, 1); mats.push(skyM);
    var sky = new THREE.Mesh(new THREE.SphereGeometry(320, 32, 16), skyM); sky.renderOrder = -10; root.add(sky);
    var cl = cvs(1024, 256, function (x, w, h) { for (var i = 0; i < 70; i++) { var px = Math.random() * w, py = 40 + Math.random() * 150, r = 20 + Math.random() * 50, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(px, py, r * 1.8, r * 0.6, 0, 0, 6.3); x.fill(); } });
    cl.wrapS = THREE.RepeatWrapping; var clM = new THREE.MeshBasicMaterial({ map: cl, transparent: true, side: THREE.BackSide, depthWrite: false, fog: false }); clM.userData.base = new THREE.Color(1, 1, 1); mats.push(clM);
    var clouds = new THREE.Mesh(new THREE.CylinderGeometry(300, 300, 90, 32, 1, true), clM); clouds.position.y = 70; clouds.renderOrder = -9; root.add(clouds);
    var grassT = cvs(128, 128, function (x, w, h) { x.fillStyle = '#6b9a44'; x.fillRect(0, 0, w, h); for (var i = 0; i < 1600; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(40,80,30,.25)' : 'rgba(150,190,90,.25)'; x.fillRect(Math.random() * w, Math.random() * h, 1, 2); } });
    grassT.wrapS = grassT.wrapT = THREE.RepeatWrapping; grassT.repeat.set(160, 160);
    var ground = new THREE.Mesh(new THREE.PlaneGeometry(640, 640), lam(0xffffff, { map: grassT })); ground.rotation.x = -Math.PI / 2; ground.position.y = G; root.add(ground);
    /* one side's garden, built toward −z, then mirrored to the south windows */
    var parT = cvs(1024, 1024, function (x, w, h) {
      x.fillStyle = '#d6cbb0'; x.fillRect(0, 0, w, h);
      for (var i = 0; i < 6000; i++) { x.fillStyle = 'rgba(120,105,80,' + Math.random() * 0.2 + ')'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      function quad() {
        x.fillStyle = '#4c7a34'; x.fillRect(60, 60, 380, 380); x.fillStyle = '#d6cbb0'; x.fillRect(80, 80, 340, 340);
        x.strokeStyle = '#2f5a24'; x.lineWidth = 16; x.lineCap = 'round';
        for (var k = 0; k < 2; k++) { x.save(); if (k) { x.translate(500, 0); x.scale(-1, 1); }
          x.beginPath(); x.moveTo(250, 120); x.bezierCurveTo(140, 120, 120, 220, 190, 250); x.bezierCurveTo(250, 280, 230, 340, 160, 360); x.stroke();
          x.beginPath(); x.arc(150, 170, 34, 0.4, 5.6); x.stroke(); x.beginPath(); x.arc(170, 330, 26, 3.6, 2.6 + 6.28); x.stroke(); x.restore(); }
        x.fillStyle = '#b0303a'; for (var j = 0; j < 40; j++) { x.beginPath(); x.arc(92 + j * 8.2, 92, 4, 0, 6.3); x.arc(92 + j * 8.2, 408, 4, 0, 6.3); x.fill(); }
        x.fillStyle = '#4c7a34'; x.beginPath(); x.arc(250, 250, 40, 0, 6.3); x.fill(); x.fillStyle = '#d9a0b0'; x.beginPath(); x.arc(250, 250, 26, 0, 6.3); x.fill();
      }
      [[0, 0], [512, 0], [0, 512], [512, 512]].forEach(function (q) { x.save(); x.translate(q[0], q[1]); quad(); x.restore(); });
      x.fillStyle = '#d6cbb0'; x.beginPath(); x.arc(512, 512, 110, 0, 6.3); x.fill();
    });
    parT.anisotropy = 8;
    var parterre = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), lam(0xffffff, { map: parT })); parterre.rotation.x = -Math.PI / 2; parterre.position.set(0, G + 0.02, -34); side.add(parterre);
    var gravel = lam(0xd6cbb0), stone = lam(0xe8e2d4), water = new THREE.MeshLambertMaterial({ color: L(0x7aa8c8), transparent: true, opacity: 0.92 }); water.userData.base = water.color.clone(); mats.push(water);
    var walk = new THREE.Mesh(new THREE.PlaneGeometry(44, 3), gravel); walk.rotation.x = -Math.PI / 2; walk.position.set(0, G + 0.015, -11); side.add(walk);   // the walk along the façade
    var axis = new THREE.Mesh(new THREE.PlaneGeometry(8, 30), gravel); axis.rotation.x = -Math.PI / 2; axis.position.set(0, G + 0.015, -68); side.add(axis);
    var canal = new THREE.Mesh(new THREE.PlaneGeometry(14, 110), water); canal.rotation.x = -Math.PI / 2; canal.position.set(0, G + 0.03, -138); side.add(canal);
    var rim = lam(0xe8e2d4); [[-7.3, 0], [7.3, 0]].forEach(function (q) { var r = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.35, 110), rim); r.position.set(q[0], G + 0.17, -138); side.add(r); });
    /* the fountain in the parterre's heart */
    var f = new THREE.Group(); f.position.set(0, G, -34); side.add(f);
    var basin = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, 0.6, 40, 1, true), stone); basin.position.y = 0.3; f.add(basin);
    var wd = new THREE.Mesh(new THREE.CircleGeometry(4.15, 40), water); wd.rotation.x = -Math.PI / 2; wd.position.y = 0.45; f.add(wd);
    var tier = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.5, 0], [0.35, 0.6], [0.3, 1.2], [1.4, 1.5], [1.5, 1.65], [0.3, 1.7], [0.2, 2.4], [0.7, 2.6], [0.75, 2.7], [0.15, 2.75], [0.1, 3.3], [0, 3.4]].map(function (q) { return new THREE.Vector2(q[0], q[1]); }), 24), stone); f.add(tier);
    var jetM = new THREE.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.55, depthWrite: false }); jetM.userData.base = jetM.color.clone(); mats.push(jetM);
    var jet = new THREE.Mesh(new THREE.ConeGeometry(0.22, 2.4, 12, 1, true), jetM); jet.position.y = 4.4; jet.rotation.x = Math.PI; f.add(jet);
    /* box hedges round the parterre, cone topiary on its corners and edges */
    var hedgeM = lam(0x2f5a28), hb = [];
    [[0, -14, 40.6, 0.7], [0, -54, 40.6, 0.7], [-20, -34, 0.7, 40.6], [20, -34, 0.7, 40.6]].forEach(function (q) { hb.push(q); });
    hb.forEach(function (q) { var m = new THREE.Mesh(new THREE.BoxGeometry(q[2], 0.8, q[3]), hedgeM); m.position.set(q[0], G + 0.4, q[1]); side.add(m); });
    var topi = [], tr = [];
    for (var i = 0; i <= 8; i++) { var t = -20 + i * 5; topi.push([t, -14], [t, -54], [-20, -14 - i * 5], [20, -14 - i * 5]); }
    var coneG = new THREE.ConeGeometry(0.75, 2.6, 10), cones = new THREE.InstancedMesh(coneG, lam(0x2a5224), topi.length), M4 = new THREE.Matrix4();
    topi.forEach(function (q, k) { M4.makeTranslation(q[0], G + 1.3 + 0.4, q[1]); cones.setMatrixAt(k, M4); }); side.add(cones);
    /* avenues of clipped limes along the canal, bosquets behind them */
    for (var z = -16; z > -196; z -= 7) { tr.push([-26, z, 1], [26, z, 1], [-33, z - 3.5, 1], [33, z - 3.5, 1]); }
    for (var b = 0; b < 240; b++) { var bx = (Math.random() < 0.5 ? -1 : 1) * (40 + Math.random() * 60), bz = -12 - Math.random() * 180; tr.push([bx, bz, 0.8 + Math.random() * 0.6]); }
    var crownG = new THREE.SphereGeometry(3.2, 12, 8), trunkG = new THREE.CylinderGeometry(0.35, 0.45, 4, 6);
    var crowns = new THREE.InstancedMesh(crownG, lam(0xffffff), tr.length), trunks = new THREE.InstancedMesh(trunkG, lam(0x4a3626), tr.length), Q = new THREE.Quaternion(), S3 = new THREE.Vector3(), P3 = new THREE.Vector3(), col = new THREE.Color();
    tr.forEach(function (q, k) { var sc = q[2]; P3.set(q[0], G + 4 * sc + 2.4 * sc, q[1]); S3.set(sc, sc * 1.1, sc); M4.compose(P3, Q, S3); crowns.setMatrixAt(k, M4); col.setHSL(0.27 + Math.random() * 0.06, 0.45, 0.22 + Math.random() * 0.1).convertSRGBToLinear(); crowns.setColorAt(k, col);
      P3.set(q[0], G + 2 * sc, q[1]); S3.set(sc, sc, sc); M4.compose(P3, Q, S3); trunks.setMatrixAt(k, M4); });
    side.add(crowns); side.add(trunks);
    /* the rotunda at the canal's end */
    var rot = new THREE.Group(); rot.position.set(0, G, -200); side.add(rot);
    var base = new THREE.Mesh(new THREE.CylinderGeometry(7, 7.4, 1, 32), stone); base.position.y = 0.5; rot.add(base);
    for (var c = 0; c < 12; c++) { var a = c / 12 * Math.PI * 2, colm = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 7, 12), stone); colm.position.set(Math.cos(a) * 6, 4.5, Math.sin(a) * 6); rot.add(colm); }
    var ent = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 6.8, 1.2, 32), stone); ent.position.y = 8.6; rot.add(ent);
    var dome = new THREE.Mesh(new THREE.SphereGeometry(6.6, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), lam(0x6f8f88)); dome.position.y = 9.2; rot.add(dome);
    var lan = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, 2, 12), stone); lan.position.y = 16.4; rot.add(lan);
    /* woods all round the horizon */
    var ring = []; for (var r = 0; r < 420; r++) { var ra = Math.random() * Math.PI * 2, rr = 215 + Math.random() * 60; ring.push([Math.cos(ra) * rr, Math.sin(ra) * rr, 2 + Math.random() * 2]); }
    var woods = new THREE.InstancedMesh(crownG, lam(0xffffff), ring.length);
    ring.forEach(function (q, k) { P3.set(q[0], G + 4 * q[2], q[1]); S3.set(q[2], q[2] * 1.2, q[2]); M4.compose(P3, Q, S3); woods.setMatrixAt(k, M4); col.setHSL(0.28 + Math.random() * 0.05, 0.35, 0.2 + Math.random() * 0.08).convertSRGBToLinear(); woods.setColorAt(k, col); });
    root.add(woods);
    root.add(side); var south = side.clone(); south.rotation.y = Math.PI; south.position.z = -3.9; root.add(south);   // the south windows look on a mirror garden (walls at −8.7 and +4.8)
    root.traverse(function (o) { o.castShadow = false; o.receiveShadow = false; });
    holder.add(root);
    return { jet: jet, set: function (light, dusk) { var k = 0.12 + 0.88 * light; mats.forEach(function (m) { m.color.copy(m.userData.base).multiplyScalar(k); if (dusk > 0.05) m.color.lerp(new THREE.Color(1, 0.62, 0.42).multiply(m.userData.base), dusk * 0.35); }); } };
  }
  /* the surfaces of an outside model that things can stand on — so Spatial Home's things can be set out on it, not only
     on our own furniture: every horizontal face between 0.2 m and 2.3 m (table tops, cabinets, sills, mantels, shelves)
     plus one floor plane, as an invisible mesh the placing ray looks at (far fewer triangles than the model itself) */
  function surfacesOf(model, walk) {
    model.updateMatrixWorld(true);
    var A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3(), out = [];
    model.traverse(function (m) {
      if (!m.isMesh || !m.visible) return; var pos = m.geometry.attributes.position, idx = m.geometry.index, cnt = idx ? idx.count : pos.count, M = m.matrixWorld;
      var get = function (k, v) { var i = idx ? idx.getX(k) : k; return v.set(raw(pos, i, 0), raw(pos, i, 1), raw(pos, i, 2)).applyMatrix4(M); };
      for (var k = 0; k + 2 < cnt; k += 3) {
        get(k, A); get(k + 1, B); get(k + 2, C); var y = (A.y + B.y + C.y) / 3; if (y < 0.2 || y > 2.3) continue;
        e1.subVectors(B, A); e2.subVectors(C, A); n.crossVectors(e1, e2); var L = n.length(); if (L < 2e-4 || Math.abs(n.y / L) < 0.82) continue;
        out.push(A.x, A.y, A.z, B.x, B.y, B.z, C.x, C.y, C.z);
      }
    });
    var mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), grp = new THREE.Group(); grp.name = 'surfaces';
    if (out.length) { var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); geo.computeBoundingSphere(); var sm = new THREE.Mesh(geo, mat); sm.visible = false; grp.add(sm); }
    var fl = new THREE.Mesh(new THREE.PlaneGeometry(walk[2] - walk[0], walk[3] - walk[1]), mat); fl.rotation.x = -Math.PI / 2; fl.position.set((walk[0] + walk[2]) / 2, 0.001, (walk[1] + walk[3]) / 2); fl.visible = false; grp.add(fl);
    return { group: grp, tris: out.length / 9 };
  }
  /* the King's Hall chandelier, after the photograph of the room: a long red velvet rope from the ceiling sculpture, a gilt
     crown, and a cascade of crystal strands (clear, with blue glass beads) — narrow at the top, full in the middle,
     drawn to a point at the bottom — with candles inside. ~700 beads in one instanced mesh. */
  function chandelier(g, x, z, ceil) {
    var L = function (h) { return new THREE.Color(h).convertSRGBToLinear(); };
    var gold = new THREE.MeshStandardMaterial({ color: L(0xc9a24a), roughness: 0.28, metalness: 0.9 }), velvet = new THREE.MeshStandardMaterial({ color: L(0x8a1f2c), roughness: 0.85 });
    var wax = new THREE.MeshStandardMaterial({ color: L(0xf3ead6), roughness: 0.6 });
    var flame = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    var c = new THREE.Group(); c.name = 'chandelier'; c.position.set(x, 0, z); g.add(c);
    var top = 2.78, bottom = 1.72;
    var rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, ceil - top - 0.02, 12), velvet); rope.position.y = (ceil + top) / 2; c.add(rope);
    var tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.08, 12), velvet); tassel.position.y = top + 0.06; c.add(tassel);
    var crown = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.014, 8, 32), gold); crown.rotation.x = Math.PI / 2; crown.position.y = top; c.add(crown);
    var hoop = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.01, 8, 40), gold); hoop.rotation.x = Math.PI / 2; hoop.position.y = 2.2; c.add(hoop);
    /* the profile of the cascade: radius at height y */
    function rad(y) { var t = (top - y) / (top - bottom); return t < 0.55 ? 0.17 + (0.42 - 0.17) * Math.sin(t / 0.55 * Math.PI / 2) : 0.42 * Math.cos((t - 0.55) / 0.45 * Math.PI / 2) + 0.012; }
    var STR = 30, PER = 24, n = STR * PER, beadG = new THREE.OctahedronGeometry(0.016, 0);
    var beadM = new THREE.MeshPhongMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, shininess: 180, specular: 0xffffff, vertexColors: false });
    var inst = new THREE.InstancedMesh(beadG, beadM, n); inst.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), blue = new THREE.Color(0x5b7fe0), clear = new THREE.Color(0xf4f8ff), k = 0;
    for (var s2 = 0; s2 < STR; s2++) {
      var a0 = s2 / STR * Math.PI * 2;
      for (var j2 = 0; j2 < PER; j2++) {
        var y = top - 0.03 - j2 / (PER - 1) * (top - bottom - 0.03), r = rad(y), a = a0 + j2 * 0.035;   // the strands twist a little
        pos.set(Math.cos(a) * r, y, Math.sin(a) * r); var big = 0.8 + 0.5 * Math.sin(j2 * 1.7 + s2);
        sc.set(big, big * 1.5, big); m4.compose(pos, q, sc); inst.setMatrixAt(k, m4);
        var col = (j2 + s2) % 5 === 0 ? blue : clear; inst.instanceColor.setXYZ(k, col.r, col.g, col.b); k++;
      }
    }
    inst.instanceMatrix.needsUpdate = true; c.add(inst);
    var tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.03, 0), beadM); tip.scale.set(1, 2.2, 1); tip.position.y = bottom - 0.05; c.add(tip);
    var cupG = new THREE.CylinderGeometry(0.03, 0.02, 0.025, 12), candleG = new THREE.CylinderGeometry(0.011, 0.011, 0.1, 8), flameG = new THREE.SphereGeometry(0.013, 8, 6);
    for (var i2 = 0; i2 < 8; i2++) {                                          // candles inside the cascade
      var b = i2 / 8 * Math.PI * 2, cx = Math.cos(b) * 0.24, cz = Math.sin(b) * 0.24;
      var cup = new THREE.Mesh(cupG, gold); cup.position.set(cx, 2.2, cz); c.add(cup);
      var cd = new THREE.Mesh(candleG, wax); cd.position.set(cx, 2.26, cz); c.add(cd);
      var fl = new THREE.Mesh(flameG, flame); fl.scale.set(1, 1.7, 1); fl.position.set(cx, 2.33, cz); c.add(fl);
    }
    var light = new THREE.PointLight(0xffe2b0, 0.85, 7, 2); light.position.y = 2.25; c.add(light);
    return c;
  }
  /* deep embedding: an outside model's own furniture becomes Spatial Home furniture. Each named node in def.movable is
     taken out of the room, kept as a template (origin at the bottom centre of its box) and offered as a Magical Backpack
     fixture 'glb:<room>:<node>'; the room is furnished once with them where they stood (event 'spatialhome:furnish'),
     after that they move, turn, carry things and go into the backpack like any other furniture. */
  var TPL = {};
  function kindOf(env, node) { return 'glb:' + env + ':' + node; }
  function registerMovable(def) {
    var SF = root.SpatialFurniture = root.SpatialFurniture || {}, CAT = root.SpatialFurnitureCatalog = root.SpatialFurnitureCatalog || [];
    (def.movable || []).forEach(function (mv) {
      var k = kindOf(def.id, mv.node);
      SF[k] = function () { var t = TPL[k]; if (!t) return { group: new THREE.Group(), hb: [0.1, 0.1, 0.1], place: 'floor' };   // not loaded yet: nothing until the room has loaded
        return { group: t.group.clone(true), hb: t.hb.slice(), place: t.place }; };
      if (!CAT.some(function (c) { return c.id === k; })) CAT.push({ id: k, name: mv.name, en: mv.node, icon: '▣', place: mv.place || 'floor', size: [0.5, 0.5, 0.5], note: def.name + ' 的家具' });
    });
  }
  function takeMovables(def, model) {
    var items = [], box = new THREE.Box3(), c = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
    model.updateMatrixWorld(true);
    (def.movable || []).forEach(function (mv, i) {
      var n = model.getObjectByName(mv.node); if (!n) return; var k = kindOf(def.id, mv.node);
      box.setFromObject(n); box.getCenter(c); c.y = box.min.y; var size = box.getSize(new THREE.Vector3());
      var t = n.clone(true); n.matrixWorld.decompose(P, Q, S); t.position.copy(P).sub(c); t.quaternion.copy(Q); t.scale.copy(S);
      var g = new THREE.Group(); g.add(t); t.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      SR.retainTree(g);
      TPL[k] = { group: g, node: mv.node, hb: [size.x, size.y, size.z], place: c.y > 0.08 ? 'surface' : (mv.place || 'floor') };
      n.parent.remove(n);
      items.push({ kind: k, title: mv.name, p: [+c.x.toFixed(3), +c.y.toFixed(3), +c.z.toFixed(3)], ry: 0, uid: 9500 + i });
    });
    return items;
  }

  /* ───────── texture budget on phones and tablets (2026-11-13) ─────────
     The scanned rooms carry dozens of 2048² textures (the Victorian Study: 33 → ~550 MB once decoded). iOS kills the
     page's WebContent process well before that, so on iPhone / iPad every model texture is decoded straight to at most
     1024² (createImageBitmap's resize options, so the full size never exists in memory) and anything still larger
     after loading is drawn down on a canvas. Desktops keep the full textures. ?texcap=N forces a cap (0 = off). */
  var TEXCAP = (function () {
    var q = /[?&]texcap=(\d+)/.exec(location.search || ''); if (q) return +q[1];
    return root.MinestRenderRuntime.tier.textures;
  })();
  function capDecode(GL) {
    if (!TEXCAP || !GL.register) return;
    GL.register(function (parser) {
      var L = parser.textureLoader;
      if (L && L.isImageBitmapLoader && L.setOptions) L.setOptions(Object.assign({}, L.options || {}, { resizeWidth: TEXCAP, resizeHeight: TEXCAP, resizeQuality: 'high' }));
      return { name: 'MINEST_texture_cap' };
    });
  }
  function capLoaded(model) {
    if (!TEXCAP) return 0;
    var seen = [], n = 0, KEYS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'bumpMap', 'lightMap', 'specularMap'];
    model.traverse(function (o) {
      if (!o.isMesh || !o.material) return;
      [].concat(o.material).forEach(function (mt) {
        KEYS.forEach(function (k) {
          var t = mt && mt[k], im = t && t.image; if (!im || seen.indexOf(t) >= 0) return; seen.push(t);
          var w = im.width || 0, h = im.height || 0; if (w <= TEXCAP && h <= TEXCAP) return;
          var sc = TEXCAP / Math.max(w, h), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(w * sc)); c.height = Math.max(1, Math.round(h * sc));
          try { c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); } catch (e) { return; }
          if (im.close) try { im.close(); } catch (e2) {}
          t.image = c; t.needsUpdate = true; n++;
        });
      });
    });
    return n;
  }
  root.SpatialTexCap = { cap: function () { return TEXCAP; } };

  /* ───────── the Victorian Study, finished as the EC–6 room (2026-11-13) ───────── */
  function lin(h) { return new THREE.Color(h).convertSRGBToLinear(); }
  /* the study's movable rugs come with a blurry texture: a Persian rug, painted (field, medallion, spandrels, a border
     with guard stripes and a vine), mapped flat over the rug's top */
  function rugTexture() {
    var c = document.createElement('canvas'); c.width = 1536; c.height = 1024; var x = c.getContext('2d'), W = c.width, H = c.height, i;
    x.fillStyle = '#1c2340'; x.fillRect(0, 0, W, H);
    function frame(m, col, lw) { x.strokeStyle = col; x.lineWidth = lw; x.strokeRect(m, m, W - 2 * m, H - 2 * m); }
    frame(14, '#c99a4a', 10); frame(30, '#7a1c22', 8);
    x.strokeStyle = '#d9b46a'; x.lineWidth = 5; x.beginPath();
    var P = 2 * (W - 160) + 2 * (H - 160);
    for (i = 0; i <= 1200; i++) { var d = i / 1200 * P, w = Math.sin(i / 1200 * 260) * 16, px, py;
      if (d < W - 160) { px = 80 + d; py = 80 + w; } else if ((d -= W - 160) < H - 160) { px = W - 80 + w; py = 80 + d; } else if ((d -= H - 160) < W - 160) { px = W - 80 - d; py = H - 80 + w; } else { d -= W - 160; px = 80 + w; py = H - 80 - d; }
      if (i) x.lineTo(px, py); else x.moveTo(px, py); }
    x.stroke();
    for (i = 0; i < 260; i++) { var t = i / 260 * P, q = t, qx, qy; if (q < W - 160) { qx = 80 + q; qy = 80; } else if ((q -= W - 160) < H - 160) { qx = W - 80; qy = 80 + q; } else if ((q -= H - 160) < W - 160) { qx = W - 80 - q; qy = H - 80; } else { q -= W - 160; qx = 80; qy = H - 80 - q; }
      x.fillStyle = i % 2 ? '#a8323a' : '#f0e2c0'; x.beginPath(); x.arc(qx, qy, 6, 0, 6.3); x.fill(); }
    frame(124, '#c99a4a', 10); frame(140, '#f0e2c0', 4);
    x.fillStyle = '#7a1c22'; x.fillRect(146, 146, W - 292, H - 292);
    x.strokeStyle = 'rgba(217,180,106,.35)'; x.lineWidth = 3;          // the field's lattice of small flowers
    for (var gx = 190; gx < W - 160; gx += 64) for (var gy = 190; gy < H - 160; gy += 64) { x.beginPath(); x.moveTo(gx - 10, gy); x.lineTo(gx, gy - 10); x.lineTo(gx + 10, gy); x.lineTo(gx, gy + 10); x.closePath(); x.stroke(); x.fillStyle = (gx + gy) % 128 ? 'rgba(28,35,64,.6)' : 'rgba(240,226,192,.45)'; x.beginPath(); x.arc(gx, gy, 3.5, 0, 6.3); x.fill(); }
    function loz(rx, ry, col) { x.fillStyle = col; x.beginPath(); x.moveTo(W / 2 - rx, H / 2); x.quadraticCurveTo(W / 2 - rx * 0.3, H / 2 - ry * 0.35, W / 2, H / 2 - ry); x.quadraticCurveTo(W / 2 + rx * 0.3, H / 2 - ry * 0.35, W / 2 + rx, H / 2); x.quadraticCurveTo(W / 2 + rx * 0.3, H / 2 + ry * 0.35, W / 2, H / 2 + ry); x.quadraticCurveTo(W / 2 - rx * 0.3, H / 2 + ry * 0.35, W / 2 - rx, H / 2); x.fill(); }
    loz(470, 330, '#c99a4a'); loz(440, 300, '#1c2340'); loz(330, 220, '#a8323a'); loz(200, 135, '#f0e2c0'); loz(140, 92, '#2f5a3a'); loz(60, 40, '#d9b46a');
    for (i = 0; i < 16; i++) { var a = i / 16 * Math.PI * 2; x.fillStyle = i % 2 ? '#d9b46a' : '#f0e2c0'; x.beginPath(); x.arc(W / 2 + Math.cos(a) * 265, H / 2 + Math.sin(a) * 175, 12, 0, 6.3); x.fill(); }
    [[146, 146, 1, 1], [W - 146, 146, -1, 1], [146, H - 146, 1, -1], [W - 146, H - 146, -1, -1]].forEach(function (q) {
      x.fillStyle = '#1c2340'; x.beginPath(); x.moveTo(q[0], q[1]); x.lineTo(q[0] + q[2] * 260, q[1]); x.quadraticCurveTo(q[0] + q[2] * 120, q[1] + q[3] * 120, q[0], q[1] + q[3] * 180); x.fill();
      x.fillStyle = '#c99a4a'; x.beginPath(); x.moveTo(q[0], q[1]); x.lineTo(q[0] + q[2] * 160, q[1]); x.quadraticCurveTo(q[0] + q[2] * 70, q[1] + q[3] * 70, q[0], q[1] + q[3] * 110); x.fill(); });
    var im = x.getImageData(0, 0, W, H), D = im.data;                   // wool: a little noise and the pile's lines
    for (i = 0; i < D.length; i += 4) { var n = (Math.random() - 0.5) * 18 - ((i / 4 / W | 0) % 3 === 0 ? 6 : 0); D[i] += n; D[i + 1] += n; D[i + 2] += n; }
    x.putImageData(im, 0, 0);
    var tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding; tx.anisotropy = 8; return tx;
  }
  /* flat UVs over a rug's top, from its own positions (the long side along u) */
  function rugUV(geo) {
    var p = geo.attributes.position, n = p.count, mn = [1e9, 1e9], mx = [-1e9, -1e9], i;
    for (i = 0; i < n; i++) { mn[0] = Math.min(mn[0], p.getX(i)); mx[0] = Math.max(mx[0], p.getX(i)); mn[1] = Math.min(mn[1], p.getZ(i)); mx[1] = Math.max(mx[1], p.getZ(i)); }
    var sw = (mx[0] - mn[0]) < (mx[1] - mn[1]), uv = new Float32Array(n * 2);
    for (i = 0; i < n; i++) { var u = (p.getX(i) - mn[0]) / (mx[0] - mn[0] || 1), v = (p.getZ(i) - mn[1]) / (mx[1] - mn[1] || 1); uv[2 * i] = sw ? v : u; uv[2 * i + 1] = sw ? u : v; }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }
  /* a Victorian coffered ceiling under the model's plain one: walnut beams on a 2.5 m grid (each chandelier hangs in the
     middle of a coffer), cream panels with a gilt fillet and a painted rosette, a stepped crown moulding, gilt medallions */
  function cofferTexture() {
    var c = document.createElement('canvas'); c.width = c.height = 512; var x = c.getContext('2d'), S = 512, m = S / 2, i;
    var g = x.createRadialGradient(m, m, 20, m, m, 330); g.addColorStop(0, '#f4ead2'); g.addColorStop(1, '#d9c8a0'); x.fillStyle = g; x.fillRect(0, 0, S, S);
    x.strokeStyle = '#b8903a'; x.lineWidth = 10; x.strokeRect(34, 34, S - 68, S - 68);
    x.strokeStyle = '#7a5a24'; x.lineWidth = 2; x.strokeRect(48, 48, S - 96, S - 96);
    x.strokeStyle = '#c9a24a'; x.lineWidth = 3; x.strokeRect(70, 70, S - 140, S - 140);
    [[70, 70], [S - 70, 70], [70, S - 70], [S - 70, S - 70]].forEach(function (q) { x.fillStyle = '#c9a24a'; x.beginPath(); x.arc(q[0], q[1], 12, 0, 6.3); x.fill(); x.fillStyle = '#5a7a6a'; x.beginPath(); x.arc(q[0], q[1], 5, 0, 6.3); x.fill(); });
    for (i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2; x.save(); x.translate(m, m); x.rotate(a); x.fillStyle = i % 2 ? '#8aa898' : '#6a8a7a';
      x.beginPath(); x.moveTo(0, 18); x.quadraticCurveTo(34, 70, 0, 118); x.quadraticCurveTo(-34, 70, 0, 18); x.fill();
      x.strokeStyle = '#c9a24a'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 26); x.lineTo(0, 108); x.stroke(); x.restore(); }
    x.strokeStyle = '#c9a24a'; x.lineWidth = 4; x.beginPath(); x.arc(m, m, 128, 0, 6.3); x.stroke(); x.lineWidth = 1.5; x.beginPath(); x.arc(m, m, 138, 0, 6.3); x.stroke();
    for (i = 0; i < 24; i++) { var b = i / 24 * Math.PI * 2; x.fillStyle = '#b8903a'; x.beginPath(); x.arc(m + Math.cos(b) * 133, m + Math.sin(b) * 133, 3, 0, 6.3); x.fill(); }
    x.fillStyle = '#c9a24a'; x.beginPath(); x.arc(m, m, 22, 0, 6.3); x.fill(); x.fillStyle = '#9a3a2a'; x.beginPath(); x.arc(m, m, 10, 0, 6.3); x.fill();
    var im = x.getImageData(0, 0, S, S), D = im.data; for (i = 0; i < D.length; i += 4) { var n = (Math.random() - 0.5) * 10; D[i] += n; D[i + 1] += n; D[i + 2] += n; } x.putImageData(im, 0, 0);
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  }
  function cofferedCeiling(holder) {
    var X0 = -8.45, X1 = 8.45, Z0 = -13.55, Z1 = 3.35, Y = 6.06, G = 2.5, gx0 = 1.25, gz0 = -0.65, g = new THREE.Group(); g.name = 'ceiling'; holder.add(g);
    var tex = cofferTexture(), geo = new THREE.BufferGeometry(), P = [X0, Y, Z0, X1, Y, Z0, X1, Y, Z1, X0, Y, Z1], U = [];
    for (var i = 0; i < 4; i++) U.push((P[3 * i] - gx0) / G, (P[3 * i + 2] - gz0) / G);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals();
    var panelM = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0 }); g.add(new THREE.Mesh(geo, panelM));
    var wood = new THREE.MeshStandardMaterial({ color: lin(0x4a2a18), roughness: 0.45, metalness: 0.05 }), gilt = new THREE.MeshStandardMaterial({ color: lin(0xc9a24a), roughness: 0.3, metalness: 0.85 });
    var BW = 0.24, BD = 0.26, box = new THREE.BoxGeometry(1, 1, 1), beams = [], beads = [];
    function beam(x, z, w, d) { beams.push([x, Y - BD / 2, z, w, BD, d]); beads.push([x, Y - BD - 0.012, z, Math.max(w > d ? w : 0.06, 0.06), 0.024, Math.max(d > w ? d : 0.06, 0.06)]); }
    for (var bx = gx0 - G * 4; bx <= X1; bx += G) if (bx > X0 + 0.3 && bx < X1 - 0.3) beam(bx, (Z0 + Z1) / 2, BW, Z1 - Z0);
    for (var bz = gz0 - G * 6; bz <= Z1; bz += G) if (bz > Z0 + 0.3 && bz < Z1 - 0.3) beam(0, bz, X1 - X0, BW);
    function inst(list, mat) { var im = new THREE.InstancedMesh(box, mat, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(); list.forEach(function (b, k) { M.compose(new THREE.Vector3(b[0], b[1], b[2]), q, new THREE.Vector3(b[3], b[4], b[5])); im.setMatrixAt(k, M); }); g.add(im); }
    inst(beams, wood); inst(beads, gilt);
    /* the crown moulding: three steps round the walls, a gilt fillet between */
    var crown = [], cg = [];
    [[0.34, 0.5, 0], [0.22, 0.3, 0.34], [0.12, 0.16, 0.56]].forEach(function (st) { var dpt = st[0], h = st[1], o = st[2];
      crown.push([(X0 + X1) / 2, Y - h / 2, Z0 + o + dpt / 2, X1 - X0, h, dpt], [(X0 + X1) / 2, Y - h / 2, Z1 - o - dpt / 2, X1 - X0, h, dpt], [X0 + o + dpt / 2, Y - h / 2, (Z0 + Z1) / 2, dpt, h, Z1 - Z0], [X1 - o - dpt / 2, Y - h / 2, (Z0 + Z1) / 2, dpt, h, Z1 - Z0]);
      cg.push([(X0 + X1) / 2, Y - h - 0.01, Z0 + o + dpt, X1 - X0, 0.02, 0.03], [(X0 + X1) / 2, Y - h - 0.01, Z1 - o - dpt, X1 - X0, 0.02, 0.03], [X0 + o + dpt, Y - h - 0.01, (Z0 + Z1) / 2, 0.03, 0.02, Z1 - Z0], [X1 - o - dpt, Y - h - 0.01, (Z0 + Z1) / 2, 0.03, 0.02, Z1 - Z0]); });
    inst(crown, wood); inst(cg, gilt);
    /* a gilt medallion over each chandelier: a turned rosette with a ring of leaves */
    var prof = [[0, 0], [0.62, 0], [0.62, -0.03], [0.55, -0.05], [0.5, -0.04], [0.42, -0.07], [0.3, -0.06], [0.22, -0.1], [0.12, -0.12], [0.08, -0.2], [0, -0.21]].map(function (q) { return new THREE.Vector2(q[0], q[1]); });
    var med = new THREE.LatheGeometry(prof, 40), leaf = new THREE.SphereGeometry(0.07, 10, 6), cream = new THREE.MeshStandardMaterial({ color: lin(0xf0e2c0), roughness: 0.6 });
    [[0, -9.4], [0, -1.9]].forEach(function (c) {
      var m = new THREE.Mesh(med, gilt); m.position.set(c[0], Y - 0.001, c[1]); g.add(m);
      var plate = new THREE.Mesh(new THREE.CircleGeometry(0.9, 40), cream); plate.rotation.x = Math.PI / 2; plate.position.set(c[0], Y - 0.003, c[1]); g.add(plate);
      for (var k = 0; k < 16; k++) { var a = k / 16 * Math.PI * 2, l = new THREE.Mesh(leaf, gilt); l.scale.set(0.6, 0.35, 1.6); l.position.set(c[0] + Math.cos(a) * 0.74, Y - 0.03, c[1] + Math.sin(a) * 0.74); l.rotation.y = -a + Math.PI / 2; g.add(l); }
    });
    return function () { tex.dispose(); panelM.dispose(); };
  }
  /* ───────── the study's own versions of Spatial Home's things: they stay the same things (same apps, same animation),
     the room dresses them — the EC–6 board stands in a carved three-leaf screen (no easel), Octo's tank sits in a mahogany
     cabinet under a Wardian glass roof */
  function damask(S) {
    var c = document.createElement('canvas'); c.width = c.height = 256; var x = c.getContext('2d');
    x.fillStyle = S.silk; x.fillRect(0, 0, 256, 256);
    function motif(cx, cy, s) { x.save(); x.translate(cx, cy); x.scale(s, s); x.fillStyle = S.motif;
      x.beginPath(); x.moveTo(0, -46); x.bezierCurveTo(26, -30, 30, 0, 0, 46); x.bezierCurveTo(-30, 0, -26, -30, 0, -46); x.fill();
      x.fillStyle = S.silk; x.beginPath(); x.moveTo(0, -26); x.bezierCurveTo(12, -14, 14, 4, 0, 24); x.bezierCurveTo(-14, 4, -12, -14, 0, -26); x.fill();
      x.fillStyle = S.motif; x.beginPath(); x.arc(0, 0, 6, 0, 6.3); x.fill();
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (q) { x.beginPath(); x.ellipse(q[0] * 22, q[1] * 30, 5, 11, q[0] * q[1] * 0.6, 0, 6.3); x.fill(); }); x.restore(); }
    motif(64, 64, 1); motif(192, 192, 1); motif(192, 64, 0.5); motif(64, 192, 0.5); motif(0, 128, 0.5); motif(256, 128, 0.5); motif(128, 0, 0.5); motif(128, 256, 0.5);
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  function vicMats(S) {
    return { wood: new THREE.MeshStandardMaterial({ color: lin(S.wood), roughness: 0.38 }), woodL: new THREE.MeshStandardMaterial({ color: lin(S.woodL), roughness: 0.34 }),
      gilt: new THREE.MeshStandardMaterial({ color: lin(0xc9a24a), roughness: 0.28, metalness: 0.88 }), brass: new THREE.MeshStandardMaterial({ color: lin(0xb8903a), roughness: 0.22, metalness: 0.92 }) };
  }
  function bx(g, m, x, y, z, w, h, d) { var b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; g.add(b); return b; }
  function finial(g, m, x, y, z) { var f = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.03, 0], [0.035, 0.02], [0.02, 0.04], [0.032, 0.07], [0.012, 0.1], [0.018, 0.12], [0, 0.14]].map(function (q) { return new THREE.Vector2(q[0], q[1]); }), 12), m); f.position.set(x, y, z); g.add(f); }
  function dressBoardOf(S) { return function (o) {
    var g = new THREE.Group(), M = vicMats(S), dm = damask(S), silk = new THREE.MeshStandardMaterial({ map: dm, roughness: 0.7 }), F = -o.group.position.y, TOP = 0.74;   // the board's centre is the origin; F is the floor
    function leaf(par, x0, x1, withBoard) {                 // one leaf of the screen: posts, rails, silk, gilt fillets
      var w = x1 - x0, cx = (x0 + x1) / 2;
      [x0, x1].forEach(function (px) { bx(par, M.wood, px, (F + TOP) / 2, 0, 0.07, TOP - F, 0.07); finial(par, M.gilt, px, TOP, 0); var ft = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), M.wood); ft.scale.y = 0.6; ft.position.set(px, F + 0.03, 0); par.add(ft); });
      bx(par, M.wood, cx, TOP - 0.03, 0, w, 0.06, 0.06); bx(par, M.wood, cx, F + 0.16, 0, w, 0.06, 0.06);
      var lowT = withBoard ? -0.68 : TOP - 0.1, lowB = F + 0.2;
      var pl = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.07, lowT - lowB), silk.clone()); pl.material.map = dm.clone(); pl.material.map.needsUpdate = true; pl.material.map.repeat.set((w - 0.07) / 0.22, (lowT - lowB) / 0.22); pl.position.set(cx, (lowT + lowB) / 2, -0.005); par.add(pl);
      var back = pl.clone(); back.rotation.y = Math.PI; back.position.z = -0.012; par.add(back);
      [[cx, lowT - 0.03, w - 0.16, 0.012], [cx, lowB + 0.03, w - 0.16, 0.012]].forEach(function (q) { bx(par, M.gilt, q[0], q[1], 0.004, q[2], q[3], 0.006); });
      [x0 + 0.08, x1 - 0.08].forEach(function (px) { bx(par, M.gilt, px, (lowT + lowB) / 2, 0.004, 0.012, lowT - lowB - 0.06, 0.006); });
      if (withBoard) bx(par, M.wood, cx, -0.66, 0, w, 0.06, 0.06);
    }
    leaf(g, -0.95, 0.95, true);
    [[-0.84, 0, 0.05, 1.22], [0.84, 0, 0.05, 1.22], [0, 0.59, 1.73, 0.05], [0, -0.59, 1.73, 0.05]].forEach(function (q) { bx(g, M.gilt, q[0], q[1], 0.03, q[2], q[3], 0.035); });   // a gilt frame round the board
    var crest = new THREE.Group(); crest.position.set(0, TOP, 0); g.add(crest);       // the crest: a scrolled pediment and a brass plaque
    var arch = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 8, 28, Math.PI), M.wood); arch.scale.y = 0.45; crest.add(arch);
    bx(crest, M.wood, 0, 0.06, 0, 0.6, 0.12, 0.05);
    var pc = document.createElement('canvas'); pc.width = 512; pc.height = 96; var px = pc.getContext('2d'); px.fillStyle = '#c9a24a'; px.fillRect(0, 0, 512, 96); px.strokeStyle = '#7a5a24'; px.lineWidth = 6; px.strokeRect(6, 6, 500, 84);
    px.fillStyle = '#3a2410'; px.font = 'bold 44px Georgia, "Times New Roman", serif'; var fs = Math.min(44, 44 * 452 / px.measureText(S.plaque).width); px.font = 'bold ' + fs.toFixed(1) + 'px Georgia, "Times New Roman", serif'; px.textAlign = 'center'; px.textBaseline = 'middle'; px.fillText(S.plaque, 256, 50);
    var pt = new THREE.CanvasTexture(pc); pt.encoding = THREE.sRGBEncoding; var plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.094), new THREE.MeshStandardMaterial({ map: pt, roughness: 0.3, metalness: 0.6 })); plaque.position.set(0, 0.06, 0.027); crest.add(plaque);
    if (S.crown) crown(crest, M, 0, 0.13, 0); else finial(crest, M.gilt, 0, 0.17, 0);
    [-1, 1].forEach(function (sd) { var h = new THREE.Group(); h.position.set(sd * 0.985, 0, 0); h.rotation.y = sd * -(S.fold || 0.55); g.add(h); leaf(h, sd > 0 ? 0 : -(S.leaf || 0.78), sd > 0 ? (S.leaf || 0.78) : 0, false);
      var bv = new THREE.Group(); bv.position.set(sd * 0.39, 0, 0); h.add(bv); });
    return { group: g };
  }; }
  function dressAquariumOf(S) { return function (o) {
    var g = new THREE.Group(), M = vicMats(S), X = 0.42, Z = 0.21, Y0 = 0.62, Y1 = 1.14, CX = X + 0.05, CZ = Z + 0.05;
    bx(g, M.wood, 0, 0.05, 0, 2 * CX + 0.06, 0.1, 2 * CZ + 0.06);                       // plinth
    bx(g, M.wood, 0, (0.1 + Y0 - 0.05) / 2, 0, 2 * CX, Y0 - 0.15, 2 * CZ);                // the cabinet round the old stand
    bx(g, M.woodL, 0, Y0 - 0.025, 0, 2 * CX + 0.06, 0.05, 2 * CZ + 0.06);                 // its top, moulded
    bx(g, M.gilt, 0, Y0 - 0.052, CZ + 0.031, 2 * CX + 0.06, 0.006, 0.004);
    [-1, 1].forEach(function (sd) { var cx = sd * CX / 2;                                // two panelled doors, brass knobs
      bx(g, M.woodL, cx, 0.34, CZ + 0.006, CX - 0.06, 0.38, 0.012); bx(g, M.wood, cx, 0.34, CZ + 0.014, CX - 0.14, 0.28, 0.008);
      [[0, 0.14], [0, -0.14]].forEach(function (q) { bx(g, M.gilt, cx, 0.34 + q[1], CZ + 0.019, CX - 0.14, 0.008, 0.004); });
      [-1, 1].forEach(function (k) { bx(g, M.gilt, cx + k * (CX - 0.14) / 2, 0.34, CZ + 0.019, 0.008, 0.28, 0.004); });
      var kb = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), M.brass); kb.position.set(sd * 0.04, 0.36, CZ + 0.025); g.add(kb); });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { var ft = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), M.wood); ft.scale.y = 0.55; ft.position.set(q[0] * (CX - 0.03), 0.0, q[1] * (CZ - 0.03)); g.add(ft);
      var col = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, Y1 - Y0 + 0.02, 10), M.brass); col.position.set(q[0] * (X + 0.006), (Y0 + Y1) / 2, q[1] * (Z + 0.006)); g.add(col); });
    [[0, -Z - 0.006, 2 * X + 0.03, 0.02], [0, Z + 0.006, 2 * X + 0.03, 0.02]].forEach(function (q) { bx(g, M.brass, 0, Y1 + 0.02, q[1], q[2], 0.03, q[3]); bx(g, M.brass, 0, Y0 + 0.01, q[1], q[2], 0.02, q[3]); });
    [-1, 1].forEach(function (sd) { bx(g, M.brass, sd * (X + 0.006), Y1 + 0.02, 0, 0.02, 0.03, 2 * Z + 0.03); });
    /* the Wardian roof: two glass slopes on brass ribs, gable ends, a ridge with cresting and finials */
    var RH = 0.2, glassM = new THREE.MeshStandardMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide });
    var slope = Math.hypot(Z + 0.01, RH), ang = Math.atan2(RH, Z + 0.01);
    [-1, 1].forEach(function (sd) { var pl = new THREE.Mesh(new THREE.PlaneGeometry(2 * X + 0.02, slope), glassM); pl.position.set(0, Y1 + 0.035 + RH / 2, sd * (Z + 0.01) / 2); pl.rotation.x = -Math.PI / 2 + sd * (Math.PI / 2 - ang); g.add(pl);
      for (var r = -X; r <= X + 0.001; r += X / 3) { var rib = bx(g, M.brass, r, Y1 + 0.035 + RH / 2, sd * (Z + 0.01) / 2, 0.008, slope, 0.008); rib.rotation.x = sd * -(Math.PI / 2 - ang); } });
    [-1, 1].forEach(function (sd) { var sh = new THREE.Shape(); sh.moveTo(-Z - 0.01, 0); sh.lineTo(Z + 0.01, 0); sh.lineTo(0, RH); sh.closePath();
      var gb = new THREE.Mesh(new THREE.ShapeGeometry(sh), glassM); gb.rotation.y = Math.PI / 2; gb.position.set(sd * (X + 0.01), Y1 + 0.035, 0); g.add(gb); });
    bx(g, M.brass, 0, Y1 + 0.04 + RH, 0, 2 * X + 0.04, 0.016, 0.016);
    for (var c = -X + 0.06; c < X; c += 0.08) { var fl = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.045, 6), M.gilt); fl.position.set(c, Y1 + 0.07 + RH, 0); g.add(fl); }
    finial(g, M.gilt, -X - 0.01, Y1 + 0.04 + RH, 0); finial(g, M.gilt, X + 0.01, Y1 + 0.04 + RH, 0);
    if (S.crown) crown(g, M, 0, Y1 + 0.06 + RH, 0, 0.6);
    return { group: g };
  }; }
  /* a small royal crown: a gilt band, five points with pearls, a crimson cap, an orb and cross */
  function crown(par, M, x, y, z, sc) {
    var c = new THREE.Group(); c.position.set(x, y, z); c.scale.setScalar(sc || 1); par.add(c);
    var band = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.05, 24, 1, true), M.gilt); band.position.y = 0.025; c.add(band);
    var cap = new THREE.Mesh(new THREE.SphereGeometry(0.095, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: lin(0x8a1f2c), roughness: 0.8 })); cap.position.y = 0.04; c.add(cap);
    var pearl = new THREE.MeshStandardMaterial({ color: 0xf6f0e4, roughness: 0.25 });
    for (var i = 0; i < 5; i++) { var a = i / 5 * Math.PI * 2, pnt = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.07, 6), M.gilt); pnt.position.set(Math.cos(a) * 0.105, 0.085, Math.sin(a) * 0.105); c.add(pnt);
      var pr = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), pearl); pr.position.set(Math.cos(a) * 0.105, 0.125, Math.sin(a) * 0.105); c.add(pr);
      var gem = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x1f5ad0 : 0xb0182a, roughness: 0.1, metalness: 0.3 })); gem.position.set(Math.cos(a + 0.63) * 0.108, 0.025, Math.sin(a + 0.63) * 0.108); c.add(gem); }
    var orb = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 8), M.gilt); orb.position.y = 0.15; c.add(orb);
    bx(c, M.gilt, 0, 0.19, 0, 0.01, 0.05, 0.01); bx(c, M.gilt, 0, 0.195, 0, 0.035, 0.01, 0.01);
  }
  var VIC_STYLE = { wood: 0x4a1f12, woodL: 0x6e3220, silk: '#1f4a34', motif: 'rgba(217,180,106,.38)', plaque: 'EC–6  STUDY BOARD' };
  var KH_STYLE = { wood: 0x2e1a10, woodL: 0x4a2a18, silk: '#6e1520', motif: 'rgba(222,184,96,.42)', plaque: 'EC–6 · THE KING’S BOARD', crown: true, leaf: 0.55, fold: 1.0 };
  /* the King's Hall, finished the same way: warm reflections, the crystal chandelier lit with candles */
  function kingsFinish(ctx) {
    var R = SR.renderer, scene = ctx.scene, envTex = null;
    if (R && THREE.PMREMGenerator) {
      var es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.BoxGeometry(12, 5, 12), new THREE.MeshBasicMaterial({ color: lin(0x6a5a4a), side: THREE.BackSide })));
      [[0, 2.4, -6, 0xfff4e0, 4], [-6, 2, -2, 0xe8e4ff, 3], [6, 2, -2, 0xe8e4ff, 3], [0, 3.4, 0, 0xffe0b0, 2]].forEach(function (q) { var p = new THREE.Mesh(new THREE.PlaneGeometry(q[4], q[4] * 0.6), new THREE.MeshBasicMaterial({ color: lin(q[3]), side: THREE.DoubleSide })); p.position.set(q[0], q[1], q[2]); p.lookAt(0, 1.5, 0); es.add(p); });
      var pm = new THREE.PMREMGenerator(R); envTex = pm.fromScene(es, 0.04).texture; pm.dispose(); scene.environment = envTex;
    }
    var cl = new THREE.PointLight(0xffd29a, 0.9, 9, 2); cl.position.set(0.01, 2.55, -1.765); ctx.holder.add(cl);
    /* a clean painted sash in each opening: it hides the scan's ragged edge and gives the glass its glazing bars */
    var paint = new THREE.MeshStandardMaterial({ color: lin(0xf1ece2), roughness: 0.5 }), pane = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, roughness: 0.05, metalness: 0.2, depthWrite: false });
    (KINGS.panes || []).forEach(function (q) { var x0 = q[0], x1 = q[1], z = q[2], y0 = 1.0, y1 = 3.38, cx = (x0 + x1) / 2, w = x1 - x0, h = y1 - y0, fw = 0.13, d = 0.12, n = z < 0 ? 1 : -1;
      var fg = new THREE.Group(); ctx.holder.add(fg);
      function b(x, y, bw, bh) { var m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, d), paint); m.position.set(x, y, z); fg.add(m); }
      b(cx, y1 - fw / 2, w + 0.04, fw); b(cx, y0 + fw / 2, w + 0.04, fw); b(x0 + fw / 2, (y0 + y1) / 2, fw, h); b(x1 - fw / 2, (y0 + y1) / 2, fw, h);
      b(cx, (y0 + y1) / 2, 0.05, h - fw); for (var k = 1; k < 4; k++) b(cx, y0 + h * k / 4, w - fw, 0.04);
      var gl = new THREE.Mesh(new THREE.PlaneGeometry(w - fw, h - fw), pane); gl.position.set(cx, (y0 + y1) / 2, z - n * 0.01); fg.add(gl); });
    var garden = royalGarden(ctx.holder), mode = 'auto';
    function apply() { var T = SR.timeOfDay(mode), N = T.night; cl.intensity = 0.6 + 0.7 * N; garden.set(T.light, T.dusk); }
    apply();
    return { tick: function (t) { cl.intensity = (0.6 + 0.7 * SR.timeOfDay(mode).night) * (0.95 + 0.05 * Math.sin(t * 6.3) * Math.sin(t * 2.9)); garden.jet.scale.set(1 + 0.06 * Math.sin(t * 7), 1 + 0.08 * Math.sin(t * 5.3), 1 + 0.06 * Math.sin(t * 7)); },
      setTime: function (m) { mode = m || 'auto'; apply(); },
      dispose: function () { if (scene.environment === envTex) scene.environment = null; if (envTex) envTex.dispose(); } };
  }
  /* the study's new French window (east wall, beside the desk, after the user's reference): the bookcase there is cut
     away, a walnut casement with glazing bars, reveals, a sill, green velvet drapes under a pelmet; outside, an English
     garden — lawn, a gravel walk, borders of roses, a yew hedge, a sundial, trees and soft hills under the sky */
  function studyWindow(holder) {
    var X = 8.38, Z0 = -4.6, Z1 = -2.6, Y0 = 0.25, Y1 = 3.3, ZC = (Z0 + Z1) / 2, g = new THREE.Group(), mats = []; holder.add(g);
    var wal = new THREE.MeshStandardMaterial({ color: lin(0x3a2214), roughness: 0.4 }), brass = new THREE.MeshStandardMaterial({ color: lin(0xb8903a), roughness: 0.25, metalness: 0.9 });
    function b(m, x, y, z, w, h, d) { var k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); g.add(k); return k; }
    b(wal, 7.95, (Y0 + Y1) / 2, Z0 - 0.06, 1.0, Y1 - Y0 + 0.12, 0.14); b(wal, 7.95, (Y0 + Y1) / 2, Z1 + 0.06, 1.0, Y1 - Y0 + 0.12, 0.14);   // reveals over the cut bookcase
    b(wal, 7.95, Y1 + 0.08, ZC, 1.0, 0.18, Z1 - Z0 + 0.26); b(wal, 7.95, Y0 - 0.05, ZC, 1.06, 0.1, Z1 - Z0 + 0.26);                        // head, sill
    var fw = 0.09, W = Z1 - Z0, H = Y1 - Y0;
    b(wal, X, Y1 - fw / 2, ZC, 0.08, fw, W); b(wal, X, Y0 + fw / 2, ZC, 0.08, fw, W); b(wal, X, (Y0 + Y1) / 2, Z0 + fw / 2, 0.08, H, fw); b(wal, X, (Y0 + Y1) / 2, Z1 - fw / 2, 0.08, H, fw);
    b(wal, X, (Y0 + Y1) / 2, ZC, 0.08, H, 0.07); var TR = Y1 - 0.75; b(wal, X, TR, ZC, 0.08, 0.07, W);                                    // the meeting stiles, the transom
    for (var r = 1; r < 4; r++) b(wal, X, Y0 + (TR - Y0) * r / 4, ZC, 0.05, 0.03, W - 0.1);
    [Z0 + W / 6, Z0 + W / 3 + 0.02, ZC + W / 6 - 0.02, Z1 - W / 6].forEach(function (z) { b(wal, X, (Y0 + TR) / 2, z, 0.05, TR - Y0, 0.03); });
    for (var t = 1; t < 4; t++) b(wal, X, (TR + Y1) / 2, Z0 + W * t / 4, 0.05, Y1 - TR, 0.03);
    [ZC - 0.07, ZC + 0.07].forEach(function (z) { b(brass, X - 0.06, (Y0 + TR) / 2, z, 0.03, 0.18, 0.02); });
    var glassM = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.06, roughness: 0.05, metalness: 0.2, depthWrite: false });
    var pane = new THREE.Mesh(new THREE.PlaneGeometry(W, H), glassM); pane.rotation.y = -Math.PI / 2; pane.position.set(X + 0.01, (Y0 + Y1) / 2, ZC); g.add(pane);
    /* drapes and a pelmet */
    var velC = document.createElement('canvas'); velC.width = 64; velC.height = 256; var vx = velC.getContext('2d'), vg = vx.createLinearGradient(0, 0, 64, 0);
    vg.addColorStop(0, '#173a26'); vg.addColorStop(0.5, '#2a5a3c'); vg.addColorStop(1, '#173a26'); vx.fillStyle = vg; vx.fillRect(0, 0, 64, 256);
    var velT = new THREE.CanvasTexture(velC); velT.encoding = THREE.sRGBEncoding; velT.wrapS = THREE.RepeatWrapping; velT.repeat.x = 6;
    var vel = new THREE.MeshStandardMaterial({ map: velT, roughness: 0.85, side: THREE.DoubleSide });
    [[Z0 - 0.45, 1], [Z1 + 0.45, -1]].forEach(function (q) { var geo = new THREE.PlaneGeometry(0.75, Y1 - 0.05 + 0.4, 18, 1), pp = geo.attributes.position;
      for (var i = 0; i < pp.count; i++) pp.setZ(i, Math.sin((pp.getX(i) + 0.375) * 26) * 0.05); geo.computeVertexNormals();
      var d = new THREE.Mesh(geo, vel); d.rotation.y = -Math.PI / 2; d.position.set(7.72, (Y1 + 0.4) / 2, q[0]); g.add(d);
      var tie = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 6, 16), brass); tie.rotation.y = Math.PI / 2; tie.scale.set(1, 0.4, 1); tie.position.set(7.66, 1.05, q[0]); g.add(tie); });
    b(wal, 7.68, Y1 + 0.35, ZC, 0.2, 0.32, W + 1.8); b(brass, 7.57, Y1 + 0.22, ZC, 0.01, 0.02, W + 1.8);
    var day = new THREE.PointLight(0xfff2dc, 0.7, 9, 2); day.position.set(7.0, 2.4, ZC); g.add(day);
    /* the garden */
    var out = new THREE.Group(), GY = -0.25; g.add(out);
    function L2(h) { return new THREE.Color(h).convertSRGBToLinear(); }
    function lam(h, o) { var m = new THREE.MeshLambertMaterial(Object.assign({ color: L2(h) }, o || {})); m.userData.base = m.color.clone(); mats.push(m); return m; }
    var skyC = document.createElement('canvas'); skyC.width = 8; skyC.height = 512; var sx = skyC.getContext('2d'), sg = sx.createLinearGradient(0, 0, 0, 512);
    sg.addColorStop(0, '#4a82c4'); sg.addColorStop(0.42, '#9cc2e2'); sg.addColorStop(0.5, '#e8eef0'); sg.addColorStop(1, '#c8d4c0'); sx.fillStyle = sg; sx.fillRect(0, 0, 8, 512);
    var skyT = new THREE.CanvasTexture(skyC); skyT.encoding = THREE.sRGBEncoding; var skyM = new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, depthWrite: false }); skyM.userData.base = new THREE.Color(1, 1, 1); mats.push(skyM);
    var sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16, Math.PI * 0.6, Math.PI * 0.8, 0, Math.PI * 0.5), skyM); sky.renderOrder = -10; sky.position.set(8.4, 0, ZC); out.add(sky);   // only the window's side: the room's own seams stay dark
    var lawn = new THREE.Mesh(new THREE.PlaneGeometry(300, 600), lam(0x6c9a46)); lawn.rotation.x = -Math.PI / 2; lawn.position.set(8.6 + 150, GY, ZC); out.add(lawn);
    var path = new THREE.Mesh(new THREE.PlaneGeometry(40, 2.2), lam(0xd2c6a8)); path.rotation.x = -Math.PI / 2; path.position.set(30, GY + 0.01, ZC); out.add(path);
    var hedge = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.8, 60), lam(0x2c5426)); hedge.position.set(34, GY + 0.9, ZC); out.add(hedge);
    var sd = new THREE.Group(); sd.position.set(16, GY, ZC); out.add(sd);
    var col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.0, 12), lam(0xd8d0bf)); col.position.y = 0.5; sd.add(col);
    var dial = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 20), lam(0x9a7a3a)); dial.position.y = 1.03; sd.add(dial);
    var rose = [], M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), C = new THREE.Color();
    for (var i = 0; i < 70; i++) { var side = i % 2 ? 1 : -1; rose.push([12 + (i >> 1) * 0.75, ZC + side * (1.6 + Math.random() * 0.4)]); }
    var bush = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 10, 8), lam(0xffffff), rose.length);
    rose.forEach(function (q, k) { P3.set(q[0], GY + 0.35, q[1]); S3.set(1, 0.8, 1); M4.compose(P3, Q, S3); bush.setMatrixAt(k, M4); C.set(k % 3 ? 0x3a6a2e : (k % 2 ? 0xc0304a : 0xe890a8)).convertSRGBToLinear(); bush.setColorAt(k, C); }); out.add(bush);
    var trees = []; for (var j = 0; j < 160; j++) { var tx = 14 + Math.random() * 150, tz = ZC + (Math.random() * 2 - 1) * (20 + tx * 0.9); if (Math.abs(tz - ZC) < 4 && tx < 40) continue; trees.push([tx, tz, 0.7 + Math.random() * 0.9]); }
    var crowns = new THREE.InstancedMesh(new THREE.SphereGeometry(3, 12, 8), lam(0xffffff), trees.length), trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.4, 4, 6), lam(0x4a3626), trees.length);
    trees.forEach(function (q, k) { var sc = q[2]; P3.set(q[0], GY + 6 * sc, q[1]); S3.set(sc, sc * 1.15, sc); M4.compose(P3, Q, S3); crowns.setMatrixAt(k, M4); C.setHSL(0.26 + Math.random() * 0.07, 0.42, 0.2 + Math.random() * 0.12).convertSRGBToLinear(); crowns.setColorAt(k, C);
      P3.set(q[0], GY + 2 * sc, q[1]); S3.set(sc, sc, sc); M4.compose(P3, Q, S3); trunks.setMatrixAt(k, M4); }); out.add(crowns); out.add(trunks);
    var hills = new THREE.Mesh(new THREE.CylinderGeometry(240, 240, 30, 48, 1, true, 0, Math.PI), lam(0x7a9a6a, { side: THREE.BackSide })); hills.position.set(8.4, GY + 5, ZC); hills.scale.y = 0.4; out.add(hills);
    out.traverse(function (o) { o.castShadow = false; o.receiveShadow = false; });
    return { set: function (light, dusk) { var k = 0.12 + 0.88 * light; mats.forEach(function (m) { m.color.copy(m.userData.base).multiplyScalar(k); if (dusk > 0.05) m.color.lerp(new THREE.Color(1, 0.62, 0.42).multiply(m.userData.base), dusk * 0.35); }); day.intensity = 0.15 + 0.6 * light; } };
  }
  /* an antique globe for the desk: a brass meridian on a turned stand, a sepia map of blobs for land */
  function globe() {
    var g = new THREE.Group(), brass = new THREE.MeshStandardMaterial({ color: lin(0xb8903a), roughness: 0.25, metalness: 0.9 }), wood = new THREE.MeshStandardMaterial({ color: lin(0x3a2214), roughness: 0.4 });
    var base = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.03, 20), wood); base.position.y = 0.015; g.add(base);
    var st = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.12, 10), brass); st.position.y = 0.09; g.add(st);
    var c = document.createElement('canvas'); c.width = 512; c.height = 256; var x = c.getContext('2d'); x.fillStyle = '#c9b48a'; x.fillRect(0, 0, 512, 256);
    x.fillStyle = '#7a5a34'; [[90, 80, 50, 40], [120, 170, 30, 50], [250, 90, 60, 45], [270, 170, 35, 45], [380, 90, 80, 45], [420, 180, 30, 20]].forEach(function (q) { x.beginPath(); x.ellipse(q[0], q[1], q[2], q[3], 0.3, 0, 6.3); x.fill(); });
    x.strokeStyle = 'rgba(80,50,20,.35)'; x.lineWidth = 1; for (var i = 1; i < 8; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, 256); x.stroke(); } for (var j = 1; j < 4; j++) { x.beginPath(); x.moveTo(0, j * 64); x.lineTo(512, j * 64); x.stroke(); }
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    var ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 28, 18), new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 })); ball.position.y = 0.27; ball.rotation.z = 0.41; g.add(ball);
    var mer = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.006, 6, 40), brass); mer.position.y = 0.27; mer.rotation.y = Math.PI / 2; mer.rotation.x = 0.41; g.add(mer);
    return { group: g, ball: ball };
  }
  /* v4: one carpet, wall to wall — the study's own Persian design (rugTexture: a red field with a lattice of small
     lozenges, a navy border with gold guards and a vine of red and ivory beads, a navy-gold-red medallion, navy spandrels)
     drawn at room size. Built in pieces so it stays sharp underfoot: the field is a repeated tile, the border a repeated
     band, the medallion and the corners are their own pieces. */
  function roomCarpet(holder, cx, cz, hw, hd) {
    var g = new THREE.Group(); g.position.set(cx, 0, cz); holder.add(g); var tex = [], mats = [], i, j;
    var C = { navy: '#1c2340', red: '#7a1c22', rose: '#a8323a', gold: '#c99a4a', goldL: '#d9b46a', ivory: '#f0e2c0', green: '#2f5a3a' };
    function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    function wool(x, w, h) { var im = x.getImageData(0, 0, w, h), D = im.data; for (var k = 0; k < D.length; k += 4) { if (D[k + 3] < 8) continue; var n = (Math.random() - 0.5) * 18 - (((k / 4 / w) | 0) % 3 === 0 ? 6 : 0); D[k] += n; D[k + 1] += n; D[k + 2] += n; } x.putImageData(im, 0, 0); }
    function texOf(c, rx, ry) { var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 16; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); tex.push(t); return t; }
    function plane(w, d, t, y, ox, oz, rz, transparent) { var m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, metalness: 0, transparent: !!transparent, polygonOffset: true, polygonOffsetFactor: -1 - y * 400, polygonOffsetUnits: -1 });
      mats.push(m); var me = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); me.rotation.x = -Math.PI / 2; me.rotation.z = rz || 0; me.position.set(ox || 0, y, oz || 0); me.receiveShadow = true; g.add(me); return me; }
    /* the field tile: 0.5 m, a lozenge in a lozenge with a navy heart (as on the study's rugs) */
    var T = 256, f = cv(T, T), x = f.getContext('2d');
    x.fillStyle = C.red; x.fillRect(0, 0, T, T);
    function dia(px, py, r, col, lw) { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.moveTo(px - r, py); x.lineTo(px, py - r); x.lineTo(px + r, py); x.lineTo(px, py + r); x.closePath(); x.stroke(); }
    [[T / 4, T / 4], [3 * T / 4, 3 * T / 4]].forEach(function (q) { dia(q[0], q[1], 30, 'rgba(217,120,110,.75)', 7); x.fillStyle = 'rgba(28,35,64,.85)'; x.beginPath(); x.moveTo(q[0] - 11, q[1]); x.lineTo(q[0], q[1] - 11); x.lineTo(q[0] + 11, q[1]); x.lineTo(q[0], q[1] + 11); x.fill(); });
    wool(x, T, T);
    var BW = 0.95, FW = 2 * (hw - BW), FD = 2 * (hd - BW);
    plane(FW + 0.02, FD + 0.02, texOf(f, FW / 0.5, FD / 0.5), 0.006);
    /* the border band: navy, gold and ivory guards, a red line, the vine of beads (1 m of it per repeat) */
    var bw = 1024, bh = 256, b = cv(bw, bh), y = b.getContext('2d');
    y.fillStyle = C.navy; y.fillRect(0, 0, bw, bh);
    y.fillStyle = C.goldL; y.fillRect(0, 10, bw, 10); y.fillStyle = C.rose; y.fillRect(0, 30, bw, 7);
    y.fillStyle = C.ivory; y.fillRect(0, bh - 46, bw, 6); y.fillStyle = C.goldL; y.fillRect(0, bh - 30, bw, 12);
    y.strokeStyle = C.goldL; y.lineWidth = 7; y.beginPath();
    for (j = 0; j <= 256; j++) { var t1 = j / 256, vx = t1 * bw, vy = bh * 0.52 + Math.sin(t1 * 6.283 * 4) * 30; if (j) y.lineTo(vx, vy); else y.moveTo(vx, vy); } y.stroke();
    for (i = 0; i < 32; i++) { var t2 = (i + 0.5) / 32, px2 = t2 * bw, py2 = bh * 0.52 + Math.sin(t2 * 6.283 * 4) * 30 + (i % 2 ? -14 : 14); y.fillStyle = i % 2 ? C.rose : C.ivory; y.beginPath(); y.arc(px2, py2, 12, 0, 6.3); y.fill(); }
    wool(y, bw, bh);
    [[0, -hd + BW / 2, 2 * hw, 0], [0, hd - BW / 2, 2 * hw, Math.PI], [-hw + BW / 2, 0, 2 * hd, -Math.PI / 2], [hw - BW / 2, 0, 2 * hd, Math.PI / 2]].forEach(function (q) {
      plane(q[2], BW, texOf(b, q[2] / 3.7, 1), 0.008, q[0], q[1], q[3]); });
    /* the medallion and the four spandrels, on a transparent sheet over the field */
    var M = 2048, md = cv(M, M), z = md.getContext('2d'), mc = M / 2; z.clearRect(0, 0, M, M);
    function loz(rx, ry, col) { z.fillStyle = col; z.beginPath(); z.moveTo(mc - rx, mc); z.quadraticCurveTo(mc - rx * 0.3, mc - ry * 0.35, mc, mc - ry); z.quadraticCurveTo(mc + rx * 0.3, mc - ry * 0.35, mc + rx, mc); z.quadraticCurveTo(mc + rx * 0.3, mc + ry * 0.35, mc, mc + ry); z.quadraticCurveTo(mc - rx * 0.3, mc + ry * 0.35, mc - rx, mc); z.fill(); }
    loz(940, 660, C.gold); loz(880, 600, C.navy); loz(660, 440, C.rose); loz(400, 270, C.ivory); loz(280, 184, C.green); loz(120, 80, C.goldL);
    for (i = 0; i < 20; i++) { var an = i / 20 * Math.PI * 2; z.fillStyle = i % 2 ? C.goldL : C.ivory; z.beginPath(); z.arc(mc + Math.cos(an) * 530, mc + Math.sin(an) * 350, 22, 0, 6.3); z.fill(); }
    wool(z, M, M);
    plane(6.4, 6.4, texOf(md, 1, 1), 0.01, 0, 0, 0, true);
    var sp = cv(512, 512), w2 = sp.getContext('2d'); w2.clearRect(0, 0, 512, 512);
    w2.fillStyle = C.navy; w2.beginPath(); w2.moveTo(0, 0); w2.lineTo(512, 0); w2.quadraticCurveTo(240, 240, 0, 360); w2.fill();
    w2.fillStyle = C.gold; w2.beginPath(); w2.moveTo(0, 0); w2.lineTo(320, 0); w2.quadraticCurveTo(140, 140, 0, 220); w2.fill();
    w2.fillStyle = C.navy; w2.beginPath(); w2.moveTo(0, 0); w2.lineTo(200, 0); w2.quadraticCurveTo(80, 80, 0, 130); w2.fill();
    wool(w2, 512, 512);
    var spT = texOf(sp, 1, 1), SS = 2.6;
    [[-1, -1, 0], [1, -1, -Math.PI / 2], [1, 1, Math.PI], [-1, 1, Math.PI / 2]].forEach(function (q) { plane(SS, SS, spT, 0.01, q[0] * (FW / 2 - SS / 2), q[1] * (FD / 2 - SS / 2), q[2], true); });
    return function () { tex.forEach(function (t) { t.dispose(); }); mats.forEach(function (m) { m.dispose(); }); g.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); holder.remove(g); };
  }

  /* ───────── the bookcases, filled (2026-11-13) ─────────
     The scan puts books (Books_* groups) on only part of its shelves. Every empty stretch of a bookcase row gets books:
     the rows are the scan's own (the bottoms of its books: 0.35 / 1.20 / 2.05 / 2.95 m), the bays are the bookcase
     boards (the horizontal faces at ~1.0 m that lie within half a metre of a wall), the spines stand flush with the
     scan's own books. Skipped: what already has books, the fireplace, the east wall behind the Scenic Window and the
     cut-away bookcase. Leather-bound volumes in a few deep colours, some with gilt bands, now and then a gap or a small
     stack lying flat. Two instanced meshes (the books, the gilt), no shadows. */
  function fillShelves(model, holder, opts) {
    opts = opts || {}; model.updateMatrixWorld(true);
    /* the scan's books stand 0.205 m above their shelf boards (the boards' tops are at 1.00 / 1.86 / 2.73 m, the books'
       bottoms at 1.21 / 2.07 / 2.94): they are set down onto the boards first, and the new books stand on the same rows */
    var DROP = 0.205, CX = 0, CZ = -5.1, ROWS = [0.34 - DROP, 1.21 - DROP, 2.07 - DROP, 2.94 - DROP], WALLS = ['W', 'E', 'N', 'S'], i;
    var _v = new THREE.Vector3(), _w = new THREE.Vector3();
    model.traverse(function (o) {
      if (!/^Books_\d+$/.test(o.name) || !o.parent) return;
      o.getWorldPosition(_v); if (_v.x < -7.3 && VSTORE.some(function (r) { return _v.z > r[0] && _v.z < r[1]; })) { o.visible = false; return; }
      if (_v.z < -11 && VNICHE.some(function (r) { return _v.x > r[0] && _v.x < r[1]; })) { o.visible = false; return; }
      _w.copy(_v); _w.y -= DROP; o.parent.worldToLocal(_v); o.parent.worldToLocal(_w); o.position.add(_w.sub(_v));
    });
    model.updateMatrixWorld(true);
    // Books are lowered onto their shelves above; trim them in their final pose as well.
    model.traverse(function(o) { if (/^Books_\d+$/.test(o.name) && o.visible) carveNiches(o, VICT.niches); });
    // Scanned book clusters have pivots outside their visible span. Clear by their final bounds.
    model.traverse(function(o) {
      if (!o.isMesh || !/Books_/.test(o.name + ' ' + (o.parent ? o.parent.name : ''))) return;
      var b = new THREE.Box3().setFromObject(o);
      if (b.min.x < -7.3 && [[-12.25,-9.85],[-7.65,-5.55]].some(function(z) { return b.max.z > z[0] && b.min.z < z[1]; })) o.visible=false;
    });
    var seed = 20261113; function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    function wallOf(x, z) { var dx = x - CX, dz = z - CZ; if (Math.abs(dx) >= Math.abs(dz)) return Math.abs(dx) > 7.0 ? (dx < 0 ? 'W' : 'E') : null; return Math.abs(dz) > 7.0 ? (dz < 0 ? 'N' : 'S') : null; }
    function along(w, x, z) { return (w === 'W' || w === 'E') ? z : x; }
    function depthOf(w, x, z) { return (w === 'W' || w === 'E') ? Math.abs(x - CX) : Math.abs(z - CZ); }   // distance from the room's centre line
    /* 1. the scan's books. Each Books_ group is a few books spread along a shelf, so what is taken is read from the books
       themselves (each small face's span along the wall), not from the group's box; the groups' spans, all rows together,
       say where the bookcases run; their depth says where the spines stand */
    var A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3();
    function tris(m, fn) {
      var pos = m.geometry.attributes.position, idx = m.geometry.index, cnt = idx ? idx.count : pos.count, M = m.matrixWorld;
      var get = function (k, v) { var j = idx ? idx.getX(k) : k; return v.set(raw(pos, j, 0), raw(pos, j, 1), raw(pos, j, 2)).applyMatrix4(M); };
      for (var k = 0; k + 2 < cnt; k += 3) { get(k, A); get(k + 1, B); get(k + 2, C); fn(A, B, C); }
    }
    var occ = {}, runs = {}, front = {}, back = {}, posts = {}; WALLS.forEach(function (w) { occ[w] = ROWS.map(function () { return []; }); runs[w] = []; front[w] = []; back[w] = []; posts[w] = []; });
    model.traverse(function (o) {
      if (!/^Books_\d+$/.test(o.name)) return;
      var b = new THREE.Box3().setFromObject(o); if (!isFinite(b.min.x)) return;
      var w = wallOf((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2); if (!w) return;
      var r = -1; ROWS.forEach(function (y, k) { if (Math.abs(b.min.y - y) < 0.15) r = k; }); if (r < 0) return;
      var a0 = along(w, b.min.x, b.min.z), a1 = along(w, b.max.x, b.max.z); runs[w].push([Math.min(a0, a1), Math.max(a0, a1)]);
      var d0 = depthOf(w, b.min.x, b.min.z), d1 = depthOf(w, b.max.x, b.max.z); front[w].push(Math.min(d0, d1)); back[w].push(Math.max(d0, d1));
      o.traverse(function (m) { if (m.isMesh) tris(m, function (P, Q, R) {
        var as = [along(w, P.x, P.z), along(w, Q.x, Q.z), along(w, R.x, R.z)], lo = Math.min.apply(null, as), hi = Math.max.apply(null, as);
        if (hi - lo < 0.2) occ[w][r].push([lo, hi]);
      }); });
    });
    function median(a, f) { if (!a.length) return f; a = a.slice().sort(function (p, q) { return p - q; }); return a[a.length >> 1]; }
    var F0 = median([].concat(front.W, front.E, front.N, front.S), 7.98), B0 = median([].concat(back.W, back.E, back.N, back.S), 8.33);
    var FR = {}, BK = {}; WALLS.forEach(function (w) { FR[w] = median(front[w].filter(function (v) { return v > 7.7; }), F0); BK[w] = median(back[w].filter(function (v) { return v > 7.9; }), B0); });
    /* 2. the posts between bookcases (tall faces that come forward to the spines) — no books in front of those */
    model.traverse(function (m) {
      if (!m.isMesh || /Books_|Chandelier|candle|Fireplace|fireplace/.test(m.name + ' ' + (m.parent ? m.parent.name : ''))) return;
      tris(m, function (P, Q, R) {
        var ylo = Math.min(P.y, Q.y, R.y), yhi = Math.max(P.y, Q.y, R.y); if (yhi < 0.4 || ylo > 3.3) return;
        var w = wallOf((P.x + Q.x + R.x) / 3, (P.z + Q.z + R.z) / 3); if (!w) return;
        var dd = (depthOf(w, P.x, P.z) + depthOf(w, Q.x, Q.z) + depthOf(w, R.x, R.z)) / 3; if (dd > FR[w] + 0.06 || dd < FR[w] - 0.25) return;
        e1.subVectors(Q, P); e2.subVectors(R, P); n.crossVectors(e1, e2); var L = n.length(); if (L < 1e-7) return;
        if (Math.abs(n.y / L) > 0.5) return;                                                            // upright faces only
        var as = [along(w, P.x, P.z), along(w, Q.x, Q.z), along(w, R.x, R.z)], lo = Math.min.apply(null, as), hi = Math.max.apply(null, as);
        if (yhi - ylo > 0.25 && hi - lo < 0.45) posts[w].push([lo - 0.015, hi + 0.015]);
      });
    });
    function merge(list, gap) { list = list.slice().sort(function (p, q) { return p[0] - q[0]; }); var out = []; list.forEach(function (r) { var l = out[out.length - 1]; if (l && r[0] <= l[1] + gap) l[1] = Math.max(l[1], r[1]); else out.push([r[0], r[1]]); }); return out; }
    function minus(base, cut) { var out = base.slice(); cut.forEach(function (c) { var nx = []; out.forEach(function (r) { if (c[1] <= r[0] || c[0] >= r[1]) { nx.push(r); return; } if (c[0] > r[0]) nx.push([r[0], c[0]]); if (c[1] < r[1]) nx.push([c[1], r[1]]); }); out = nx; }); return out; }
    var PS = opts.skip || {}, SKIP = { N: [[-1.95, 1.95]].concat(PS.N || []), E: (opts.skipE || []), W: (PS.W || []), S: (PS.S || []) }, bays = {};
    WALLS.forEach(function (w) { bays[w] = minus(merge(runs[w], 0.35), SKIP[w].concat(merge(posts[w], 0.02))); });
    /* 3. the books */
    var PAL = ['#5a1a14', '#71231a', '#3d1410', '#22382a', '#1d3226', '#1b2840', '#2a2f4a', '#4a2e1c', '#6a4626', '#8a6a3a', '#2a1f18', '#20201e', '#5c2436', '#3a3a2a', '#7a5226'];
    var books = [], gilt = [];
    function add(w, a, y, t, h, d, col, lay) {
      var dir = (w === 'W' || w === 'N') ? -1 : 1, f = FR[w], c = dir * (f + d / 2);                                 // flush with the spines, back towards the wall
      var p = (w === 'W' || w === 'E') ? [CX + c, y, a] : [a, y, CZ + c], s = (w === 'W' || w === 'E') ? [d, h, t] : [t, h, d];
      books.push({ p: p, s: s, c: col });
      if (!lay && rnd() < 0.5) [0.15, 0.85].forEach(function (k) {
        var fp = dir * (f - 0.0015), q = (w === 'W' || w === 'E') ? [CX + fp, y - h / 2 + h * k, a] : [a, y - h / 2 + h * k, CZ + fp];
        gilt.push({ p: q, s: (w === 'W' || w === 'E') ? [0.003, 0.012, t * 0.86] : [t * 0.86, 0.012, 0.003] });
      });
    }
    var filled = 0;
    WALLS.forEach(function (w) {
      var bayList = bays[w];
      ROWS.forEach(function (yb, r) {
        var free = minus(bayList, merge(occ[w][r].map(function (q) { return [q[0] - 0.006, q[1] + 0.006]; }), 0.01)).filter(function (q) { return q[1] - q[0] > 0.05; });
        free.forEach(function (iv) {
          var a = iv[0] + 0.02, end = iv[1] - 0.02, depth = Math.min(0.3, Math.max(0.18, (BK[w] - FR[w]) - 0.03));
          while (a < end - 0.02) {
            var roll = rnd();
            if (roll < 0.04) { a += 0.03 + rnd() * 0.05; continue; }                                                    // a gap
            if (roll < 0.075 && end - a > 0.3) {                                                                       // a small stack lying flat
              var L = 0.24 + rnd() * 0.06, k = 2 + Math.floor(rnd() * 3), yy = yb;
              for (var j = 0; j < k; j++) { var th = 0.03 + rnd() * 0.025; add(w, a + L / 2, yy + th / 2, L, th, depth * (0.85 + rnd() * 0.1), PAL[Math.floor(rnd() * PAL.length)], true); yy += th; }
              a += L + 0.02; filled += k; continue;
            }
            var t = 0.024 + rnd() * 0.03, h = 0.3 + rnd() * 0.16;
            if (a + t > end) break;
            add(w, a + t / 2, yb + h / 2, t, h, depth * (0.82 + rnd() * 0.18), PAL[Math.floor(rnd() * PAL.length)], false);
            a += t + 0.002; filled++;
          }
        });
      });
    });
    if (!books.length) return { count: 0 };
    var M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sx = new THREE.Vector3(), col = new THREE.Color();
    var bm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.02 }), books.length);
    books.forEach(function (b, k) {
      M4.compose(V.fromArray(b.p), Q, Sx.fromArray(b.s)); bm.setMatrixAt(k, M4);
      col.set(b.c).convertSRGBToLinear().multiplyScalar(0.85 + rnd() * 0.3); bm.setColorAt(k, col);
    });
    bm.instanceMatrix.needsUpdate = true; if (bm.instanceColor) bm.instanceColor.needsUpdate = true; bm.receiveShadow = true; bm.name = 'shelf-books'; holder.add(bm);
    if (gilt.length) {
      var gm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: new THREE.Color(0xc9a24a).convertSRGBToLinear(), roughness: 0.3, metalness: 0.85 }), gilt.length);
      gilt.forEach(function (b, k) { M4.compose(V.fromArray(b.p), Q, Sx.fromArray(b.s)); gm.setMatrixAt(k, M4); });
      gm.instanceMatrix.needsUpdate = true; gm.name = 'shelf-gilt'; holder.add(gm);
    }
    var info = { count: books.length, gilt: gilt.length, bays: {}, posts: {} }; WALLS.forEach(function (w) { info.bays[w] = bays[w].length; info.posts[w] = merge(posts[w], 0.02).length; });
    root.SpatialShelfBooks = info; return info;
  }

  /* ───────── over the mantel: Seurat, "A Sunday on La Grande Jatte" (1884; public domain, Wikimedia Commons) ─────────
     The scan's mirror over the fireplace makes way for the painting: the canvas 1.25 × 0.83 m in a deep gilt frame with
     a small inner fillet; 1.25 m wide, clear of the viola on the mantel; no picture light. */
  function mantelPainting(model, holder) {
    var mir = null; model.traverse(function (o) { if (!mir && o.name === 'Fireplace_Mirror') mir = o; });
    var cx = 0, cy = 2.92, z = -11.93;
    if (mir) { var b = new THREE.Box3().setFromObject(mir); if (isFinite(b.min.x)) { cx = (b.min.x + b.max.x) / 2; cy = (b.min.y + b.max.y) / 2; z = b.max.z + 0.005; } mir.visible = false; }
    var W = 1.25, H = W * 852 / 1280, F = 0.11, g = new THREE.Group(); g.position.set(cx, cy, z); g.name = 'mantel-painting'; holder.add(g);
    var tex = new THREE.TextureLoader().load(siteBase() + 'spatial-home/art/grande-jatte.jpg', function () { if (SR.renderer) tex.anisotropy = Math.min(8, SR.renderer.capabilities.getMaxAnisotropy()); });
    tex.encoding = THREE.sRGBEncoding;
    var canvasM = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.22 });
    var cv = new THREE.Mesh(new THREE.PlaneGeometry(W, H), canvasM); cv.position.z = 0.02; g.add(cv);
    var gilt = new THREE.MeshStandardMaterial({ color: lin(0xc89b45), roughness: 0.32, metalness: 0.85 }), giltD = new THREE.MeshStandardMaterial({ color: lin(0x8a6326), roughness: 0.45, metalness: 0.8 });
    function bar(x, y, w, h, d, zz, m) { var k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, zz); g.add(k); }
    [[0, (H + F) / 2, W + 2 * F, F], [0, -(H + F) / 2, W + 2 * F, F], [-(W + F) / 2, 0, F, H], [(W + F) / 2, 0, F, H]].forEach(function (q) {
      bar(q[0], q[1], q[2], q[3], 0.07, 0.035, gilt);                                                               // the frame
      var o = q[0] ? Math.sign(q[0]) : 0, v = q[1] ? Math.sign(q[1]) : 0;                                             // its outer bead, a step proud
      bar(q[0] + o * F * 0.38, q[1] + v * F * 0.38, q[2] === F ? F * 0.24 : q[2], q[3] === F ? F * 0.24 : q[3], 0.09, 0.045, gilt);
    });
    [[0, H / 2 + 0.012, W + 0.05, 0.024], [0, -H / 2 - 0.012, W + 0.05, 0.024], [-W / 2 - 0.012, 0, 0.024, H], [W / 2 + 0.012, 0, 0.024, H]].forEach(function (q) { bar(q[0], q[1], q[2], q[3], 0.035, 0.03, giltD); });   // the inner fillet
    return g;
  }

  /* ───────── 2026-11-13 (the user's marked-up screenshot): the window built into the bookcases, curtains, a study door ─────────
     Shared: a walnut with the bookcases' grain and tone, a deep green velvet with a gold fringe. */
  var VW = { z: -8.9, w: 6.8, h: 4.5, x: 8.45, face: 7.62 };            // the window: centre z, glass width / height, glass plane x, the bookcases' face x
  var VDOOR = { z: -3.6, x: 8.3 };
  var VNICHE = [[-6.7, -5.3], [5.3, 6.7]];
  var VSTORE = [[-4.85, -2.55], [-12.98, -9.27], [-7.06, -5.33]];   // west bookcases left bare: the shelf bay, bay C (the board), bay A (the rotating bookcase)   // two bays of the north bookcases left bare for the viola and vases
  function vicMats() {
    if (vicMats.m) return vicMats.m;
    var c = document.createElement('canvas'); c.width = 256; c.height = 512; var x = c.getContext('2d');
    x.fillStyle = '#4a2a17'; x.fillRect(0, 0, 256, 512);
    for (var i = 0; i < 140; i++) { var px = Math.random() * 256, w = 1 + Math.random() * 3; x.strokeStyle = 'rgba(' + (Math.random() < 0.5 ? '30,14,6' : '110,64,34') + ',' + (0.12 + Math.random() * 0.25) + ')'; x.lineWidth = w;
      x.beginPath(); x.moveTo(px, 0); for (var y = 0; y <= 512; y += 32) x.lineTo(px + Math.sin(y / 70 + i) * 4, y); x.stroke(); }
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    var v = document.createElement('canvas'); v.width = 128; v.height = 32; var y2 = v.getContext('2d'), gr = y2.createLinearGradient(0, 0, 128, 0);
    for (var k = 0; k <= 8; k++) gr.addColorStop(k / 8, k % 2 ? '#2c5a3e' : '#12301f'); y2.fillStyle = gr; y2.fillRect(0, 0, 128, 32);
    var vt = new THREE.CanvasTexture(v); vt.encoding = THREE.sRGBEncoding; vt.wrapS = THREE.RepeatWrapping;
    vicMats.m = {
      wood: new THREE.MeshStandardMaterial({ map: t, color: 0xffffff, roughness: 0.48, metalness: 0.02 }),
      woodD: new THREE.MeshStandardMaterial({ map: t, color: lin(0x9a8070), roughness: 0.5 }),
      woodL: new THREE.MeshStandardMaterial({ map: t, color: lin(0xffe2c8), roughness: 0.45 }),
      gilt: new THREE.MeshStandardMaterial({ color: lin(0xc8a050), roughness: 0.3, metalness: 0.85 }),
      velvet: new THREE.MeshStandardMaterial({ color: lin(0xffffff), map: vt, roughness: 0.82, side: THREE.DoubleSide }),
      fringe: new THREE.MeshStandardMaterial({ color: lin(0xb8913e), roughness: 0.6, metalness: 0.4 }),
      dark: new THREE.MeshStandardMaterial({ color: lin(0x0c0907), roughness: 0.9 })
    };
    return vicMats.m;
  }
  function bxv(g, m, x, y, z, w, h, d) { var k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.castShadow = true; k.receiveShadow = true; g.add(k); return k; }
  /* a raised panel on a face facing +z (a frame, a sunk field, a raised centre) */
  function vpanel(g, M, x, y, z, w, h) { bxv(g, M.woodD, x, y, z + 0.004, w, h, 0.008); bxv(g, M.wood, x, y, z + 0.012, w - 0.07, h - 0.07, 0.012); bxv(g, M.woodL, x, y, z + 0.02, w - 0.16, h - 0.16, 0.008); }
  /* curtains: a pleated velvet drape gathered at a tie-back, hung from the pelmet. side -1: its outer edge on the left */
  function vdrape(g, M, xOuter, side, z, top, w0, w1) {
    var tie = 1.15, geo = new THREE.PlaneGeometry(1, top, 40, 24), P = geo.attributes.position, U = [], Y = [], i;
    for (i = 0; i < P.count; i++) { U.push(P.getX(i) + 0.5); Y.push(P.getY(i) + top / 2); }
    var tb = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 20), M.fringe); tb.scale.set(1, 0.45, 1); tb.rotation.x = Math.PI / 2; g.add(tb);
    var tas = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.16, 10), M.fringe); g.add(tas);
    /* t = 0: drawn back and held at the tie-back; t = 1: drawn across the window */
    function set(t) {
      for (var i = 0; i < P.count; i++) {
        var u = U[i], y = Y[i];
        var wo = y < tie ? w0 * (0.42 + 0.3 * Math.pow((tie - y) / tie, 1.4)) : w0 * (0.42 + 0.58 * Math.pow((y - tie) / (top - tie), 0.8));
        var wd = wo + (w1 - wo) * t, ff = 13 * (1 + (w1 / 1.05 - 1) * t);
        var fold = Math.sin(u * Math.PI * ff) * 0.055 * (0.55 + wd / w0 * 0.6 * (1 - t) + 0.6 * t) + (y < 0.06 ? 0.02 : 0);
        P.setXYZ(i, xOuter + side * u * wd, y, z + fold + (1 - u) * 0.03);
      }
      P.needsUpdate = true; geo.computeVertexNormals();
      tb.position.set(xOuter + side * w0 * 0.2, tie, z + 0.05); tas.position.set(xOuter + side * w0 * 0.4, tie - 0.12, z + 0.09); tb.visible = tas.visible = t < 0.5;
    }
    var d = new THREE.Mesh(geo, M.velvet); d.castShadow = true; g.add(d);
    set(0);
    return { set: set };
  }
  /* the Scenic Window, built into the east bookcases: the glass sits back in a deep panelled reveal (soffit, jambs,
     threshold), French casements with glazing bars in front of it, a moulded architrave with plinth blocks and a corniced
     head on the bookcases' face, a velvet pelmet and two drapes. Local: x along the window, +z into the room, y up. */
  function dressVicWindow(o) {
    var M = vicMats(), g = new THREE.Group(), W = VW.w, H = VW.h, D = VW.x - VW.face, i;
    /* the reveal */
    [-1, 1].forEach(function (s) {
      bxv(g, M.wood, s * (W / 2 + 0.04), H / 2, D / 2, 0.08, H + 0.04, D);
      var g2 = new THREE.Group(); g2.position.set(s * (W / 2), 0, D / 2); g2.rotation.y = -s * Math.PI / 2; g.add(g2);
      vpanel(g2, M, 0, 0.75, 0, D - 0.16, 1.2); vpanel(g2, M, 0, 2.55, 0, D - 0.16, 2.1); vpanel(g2, M, 0, H - 0.42, 0, D - 0.16, 0.5);
    });
    bxv(g, M.wood, 0, H + 0.04, D / 2, W + 0.16, 0.08, D); bxv(g, M.woodD, 0, 0.015, D / 2, W, 0.03, D);
    /* the frame: an outer frame, two mullions, a transom — big clear panes */
    var FZ = 0.045, TR = H * 0.76;
    bxv(g, M.wood, 0, H - 0.05, FZ, W, 0.1, 0.09); bxv(g, M.wood, 0, 0.06, FZ, W, 0.12, 0.09);
    [-1, 1].forEach(function (s) { bxv(g, M.wood, s * (W / 2 - 0.05), H / 2, FZ, 0.1, H, 0.09); bxv(g, M.wood, s * W / 6, H / 2, FZ + 0.01, 0.11, H, 0.11); });
    bxv(g, M.wood, 0, TR, FZ + 0.01, W, 0.11, 0.11);
    /* clear glass: no glazing bars, no meeting stiles, no bottom panels (the user's mark-up) */
    /* the architrave on the bookcases' face */
    var AW = 0.24, AZ = D + 0.03;
    [-1, 1].forEach(function (s) {
      var ax = s * (W / 2 + 0.08 + AW / 2);
      bxv(g, M.wood, ax, (H + 0.3) / 2, AZ, AW, H + 0.3, 0.07); bxv(g, M.woodL, ax, (H + 0.3) / 2, AZ + 0.04, AW - 0.08, H + 0.1, 0.03);
      bxv(g, M.gilt, ax - s * (AW / 2 - 0.02), (H + 0.3) / 2, AZ + 0.04, 0.012, H + 0.3, 0.01);
      bxv(g, M.wood, ax, 0.18, AZ + 0.02, AW + 0.06, 0.36, 0.12);                                     // a plinth block
      bxv(g, M.wood, ax, H + 0.42, AZ + 0.02, AW + 0.08, 0.24, 0.12); bxv(g, M.gilt, ax, H + 0.42, AZ + 0.085, 0.09, 0.09, 0.01);   // a corner block, a rosette
    });
    bxv(g, M.wood, 0, H + 0.42, AZ, W + 0.16, 0.24, 0.07); bxv(g, M.woodL, 0, H + 0.42, AZ + 0.04, W + 0.04, 0.12, 0.03);
    bxv(g, M.wood, 0, H + 0.6, AZ + 0.05, W + 2 * AW + 0.5, 0.1, 0.2); bxv(g, M.woodD, 0, H + 0.68, AZ + 0.08, W + 2 * AW + 0.6, 0.06, 0.26);   // the cornice
    for (i = 0; i < 46; i++) bxv(g, M.woodL, -(W / 2 + AW + 0.2) + i * (W + 2 * AW + 0.4) / 45, H + 0.535, AZ + 0.12, 0.04, 0.04, 0.05);   // dentils
    /* the pelmet and the drapes, in front of the architrave */
    var PW = W + 2 * AW + 0.9, PZ = D + 0.24, PT = H + 0.62;
    bxv(g, M.velvet, 0, PT - 0.22, PZ, PW, 0.46, 0.05); bxv(g, M.fringe, 0, PT - 0.46, PZ + 0.01, PW, 0.05, 0.06); bxv(g, M.gilt, 0, PT + 0.02, PZ, PW + 0.04, 0.04, 0.07);
    [-1, 1].forEach(function (s) { bxv(g, M.velvet, s * PW / 2, PT - 0.22, PZ - 0.12, 0.04, 0.46, 0.24); });
    var dr = [-1, 1].map(function (s) { return vdrape(g, M, s * (PW / 2 - 0.02), -s, PZ - 0.08 + (s > 0 ? 0.03 : 0), PT - 0.2, 1.05, PW / 2 + 0.08); });
    /* the curtains: drawn across by default, a brass-and-silk cord by the window (vic-curtaincord) draws them back */
    var cur = 1, tgt = 1, run = 0;
    try { if (localStorage.getItem('minest.study.curtains') === '1') cur = tgt = 0; } catch (e) {}
    function drawn() { dr.forEach(function (d) { d.set(cur); }); }
    function step() { cur += Math.sign(tgt - cur) * Math.min(Math.abs(tgt - cur), 0.03); drawn(); if (cur !== tgt) run = requestAnimationFrame(step); else run = 0; }
    drawn();
    root.addEventListener('spatial:curtains', function (e) { tgt = e.detail && e.detail.on ? 0 : 1; if (!run) run = requestAnimationFrame(step); });
    return { group: g, alone: true };
  }
  /* the study board, built into the wall: a shallow gilt-and-walnut frame with a damask panel, flush with the bookcases */
  /* the study board (v22, after the user): a lecture-hall sliding board set into the west bookcases, bays C + D (the
     upright between them and the frieze above cut away, a carved header in its place). Brass rails carry three full
     panels, front to back: the live EC–6 board, blackboard 1, blackboard 2. Each slides down into the opening or up
     into the wall behind the panelling — a hand's breadth and its brass pull still showing under the header. A tap on
     the opening goes to the front panel that is down: the EC–6 board, or that blackboard's chalk. Drawn at half size and
     shown at twice (o.baseScale 2: the live picture keeps its shape). */
  var BS = 2.0;
  var CHALK = { W: 1824, H: 1216, boards: {} };
  function chalkBoard(n) {
    var b = CHALK.boards[n]; if (b) return b;
    b = CHALK.boards[n] = { key: 'minest.study.chalk.v' + n, canvas: document.createElement('canvas'), tex: null };
    b.canvas.width = CHALK.W; b.canvas.height = CHALK.H; slate(b.canvas.getContext('2d'));
    try { var d = localStorage.getItem(b.key); if (d) { var im = new Image(); im.onload = function () { b.canvas.getContext('2d').drawImage(im, 0, 0, CHALK.W, CHALK.H); if (b.tex) b.tex.needsUpdate = true; }; im.src = d; } } catch (e) {}
    return b;
  }
  function slate(x) {   // the bare board: dark green-black slate, a little grain, the ghost of old wiping
    var W = CHALK.W, H = CHALK.H, i; x.globalCompositeOperation = 'source-over'; x.fillStyle = '#1f2a25'; x.fillRect(0, 0, W, H);
    for (i = 0; i < 9000; i++) { x.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.025) + ')'; x.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
    for (i = 0; i < 14; i++) { var gx = Math.random() * W, gy = Math.random() * H, r = 120 + Math.random() * 260, gr = x.createRadialGradient(gx, gy, 0, gx, gy, r); gr.addColorStop(0, 'rgba(230,236,230,.045)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, W, H); }
  }
  function chalkLine(x, a, b, col, w) {   // a stroke of chalk: dry, broken at the edges
    var dx = b[0] - a[0], dy = b[1] - a[1], n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 2));
    x.fillStyle = col;
    for (var i = 0; i <= n; i++) { var t = i / n, px = a[0] + dx * t, py = a[1] + dy * t;
      for (var k = 0; k < 5; k++) { x.globalAlpha = 0.35 + Math.random() * 0.5; var rr = w * (0.25 + Math.random() * 0.35); x.fillRect(px + (Math.random() - 0.5) * w, py + (Math.random() - 0.5) * w, rr, rr); } }
    x.globalAlpha = 1;
  }
  /* the chalk panel: one blackboard full screen; chalk in four colours, the duster, clear, done. Kept on this device. */
  function chalkPanel(n) {
    return new Promise(function (done) {
      var B = chalkBoard(n), c = B.canvas, wrap = document.createElement('div'); wrap.id = 'vic-chalk';
      wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:rgba(10,8,6,.86);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;font:500 14px -apple-system,"PingFang SC",sans-serif;color:#f3eee4';
      var title = document.createElement('div'); title.textContent = '黑板 ' + n; title.style.cssText = 'opacity:.7;letter-spacing:.1em';
      var board = document.createElement('canvas'); board.width = CHALK.W; board.height = CHALK.H;
      board.style.cssText = 'max-width:calc(100vw - 32px);max-height:calc(100vh - 140px);aspect-ratio:3/2;border:14px solid #5a3a22;border-radius:6px;box-shadow:0 20px 60px rgba(0,0,0,.6),inset 0 0 40px rgba(0,0,0,.5);touch-action:none;cursor:crosshair;background:#1f2a25';
      var bx2 = board.getContext('2d'); bx2.drawImage(c, 0, 0);
      var bar = document.createElement('div'); bar.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;justify-content:center';
      var tool = { col: '#f4f1e8', w: 9, erase: false }, keys = [];
      function btn(label, fn, sw) { var b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.style.cssText = 'all:unset;cursor:pointer;padding:8px 14px;border-radius:10px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.2)' + (sw ? ';box-shadow:inset 0 -4px 0 ' + sw : ''); b.addEventListener('click', function (e) { e.stopPropagation(); fn(b); }); bar.appendChild(b); return b; }
      function pick(b, t) { keys.forEach(function (k) { k.style.background = 'rgba(255,255,255,.12)'; }); b.style.background = 'rgba(255,255,255,.3)'; tool = t; }
      [['白粉笔', '#f4f1e8'], ['黄', '#f6dd6a'], ['粉', '#f3a6b8'], ['蓝', '#9fd0f2']].forEach(function (q, i) { var b = btn(q[0], function (b) { pick(b, { col: q[1], w: 9, erase: false }); }, q[1]); keys.push(b); if (!i) b.style.background = 'rgba(255,255,255,.3)'; });
      keys.push(btn('黑板擦', function (b) { pick(b, { col: null, w: 70, erase: true }); }));
      btn('清空', function () { slate(bx2); });
      btn('完成', function () { finish(); });
      wrap.appendChild(title); wrap.appendChild(board); wrap.appendChild(bar); document.body.appendChild(wrap);
      var last = null;
      function at(e) { var r = board.getBoundingClientRect(), bw = parseFloat(getComputedStyle(board).borderLeftWidth) || 0; return [(e.clientX - r.left - bw) / (r.width - 2 * bw) * CHALK.W, (e.clientY - r.top - bw) / (r.height - 2 * bw) * CHALK.H]; }
      function wipe(p) { var gr = bx2.createRadialGradient(p[0], p[1], 0, p[0], p[1], tool.w); gr.addColorStop(0, 'rgba(31,42,37,.9)'); gr.addColorStop(1, 'rgba(31,42,37,0)'); bx2.fillStyle = gr; bx2.fillRect(p[0] - tool.w, p[1] - tool.w, tool.w * 2, tool.w * 2); }
      board.addEventListener('pointerdown', function (e) { e.preventDefault(); board.setPointerCapture(e.pointerId); last = at(e); if (tool.erase) wipe(last); else chalkLine(bx2, last, last, tool.col, tool.w); });
      board.addEventListener('pointermove', function (e) { if (!last) return; var p = at(e); if (tool.erase) wipe(p); else chalkLine(bx2, last, p, tool.col, tool.w); last = p; });
      ['pointerup', 'pointercancel'].forEach(function (t) { board.addEventListener(t, function () { last = null; }); });
      function key(e) { if (e.key === 'Escape') finish(); }
      document.addEventListener('keydown', key, true);
      function finish() {
        document.removeEventListener('keydown', key, true);
        c.getContext('2d').drawImage(board, 0, 0); if (B.tex) B.tex.needsUpdate = true;
        try { localStorage.setItem(B.key, c.toDataURL('image/jpeg', 0.85)); } catch (e) {}
        wrap.remove(); done(null);
      }
    });
  }
  /* the rails' sounds, made in the browser: a felt-lined run and the counterweight settling */
  var SLIDE_AC = null;
  function slideSound(len) {
    try { SLIDE_AC = SLIDE_AC || new (root.AudioContext || root.webkitAudioContext)(); var a = SLIDE_AC; if (a.state === 'suspended') a.resume();
      var b = a.createBuffer(1, Math.floor(a.sampleRate * (len + 0.4)), a.sampleRate), d = b.getChannelData(0), l = 0; for (var i = 0; i < d.length; i++) { l = (l + 0.05 * (Math.random() * 2 - 1)) / 1.05; d[i] = l * 3; }
      var n = a.createBufferSource(); n.buffer = b; var f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.7; var g = a.createGain(), t0 = a.currentTime;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.12); g.gain.setValueAtTime(0.16, t0 + len - 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
      n.connect(f); f.connect(g); g.connect(a.destination); n.start();
      var o = a.createOscillator(), og = a.createGain(); o.frequency.setValueAtTime(110, t0 + len - 0.08); o.frequency.exponentialRampToValueAtTime(55, t0 + len + 0.2);
      og.gain.setValueAtTime(0.0001, t0 + len - 0.08); og.gain.exponentialRampToValueAtTime(0.16, t0 + len - 0.06); og.gain.exponentialRampToValueAtTime(0.0001, t0 + len + 0.3); o.connect(og); og.connect(a.destination); o.start(t0 + len - 0.08); o.stop(t0 + len + 0.35);
    } catch (e) {}
    try { if (root.MinestNative && root.MinestNative.haptic) root.MinestNative.haptic('light'); } catch (e) {}
  }
  function dressVicBoard(o) {
    var S = VIC_STYLE, g = new THREE.Group(), M = vicMats(S), dm = damask(S), OW = 1.84, OH = 1.12, F = 0.055, DEP = 0.05;
    if (o.baseScale0 === undefined) o.baseScale0 = o.baseScale || 1; o.baseScale = BS;
    var UP = 1.06;   // local; the panel's bottom then shows 14 cm under the header (world 2.90 against 3.04)
    // the fixed parts: rails on the outer uprights, the carved header where the frieze was
    [-1, 1].forEach(function (sd) { var r = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.2, 12), M.gilt); r.position.set(sd * (OW / 2 + 0.012), 0.02, 0.07); g.add(r); });
    bx(g, M.woodD || M.wood, 0, 0.73, 0.055, OW + 0.06, 0.34, 0.04);
    bx(g, M.wood || M.woodD, 0, 0.575, 0.08, OW + 0.06, 0.03, 0.03);
    bx(g, M.gilt, 0, 0.6, 0.077, OW - 0.2, 0.008, 0.006);
    bx(g, M.woodD || M.wood, 0, 0.73, -0.16, OW, 0.34, 0.01);   // a dark back behind the header (where the panels go up)
    bx(g, M.woodD || M.wood, 0, 0, -0.155, OW, OH, 0.01);       // and behind the opening: walnut, when every panel is up
    // a panel: frame on its face, a hairline of gilt, a brass pull at its bottom edge
    function panel(z, face) {
      var p = new THREE.Group(); p.position.z = z; g.add(p);
      bx(p, M.woodD || M.wood, 0, 0, -DEP / 2, OW, OH, DEP - 0.01);
      [-1, 1].forEach(function (sd) { bx(p, M.wood || M.woodD, sd * (OW / 2 - F / 2), 0, 0.002, F, OH, 0.012); bx(p, M.wood || M.woodD, 0, sd * (OH / 2 - F / 2), 0.002, OW, F, 0.012);
        bx(p, M.gilt, sd * (OW / 2 - F - 0.004), 0, 0.006, 0.006, OH - 2 * F, 0.004); bx(p, M.gilt, 0, sd * (OH / 2 - F - 0.004), 0.006, OW - 2 * F, 0.006, 0.004); });
      var pull = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.006, 8, 20, Math.PI), M.gilt); pull.rotation.z = Math.PI; pull.position.set(0, -OH / 2 + 0.03, 0.02); p.add(pull);
      if (face) p.add(face);
      return p;
    }
    function slateFace(n) {
      var B = chalkBoard(n); B.tex = new THREE.CanvasTexture(B.canvas); B.tex.encoding = THREE.sRGBEncoding; B.tex.anisotropy = 8;
      var m = new THREE.Mesh(new THREE.PlaneGeometry(OW - 2 * F - 0.01, OH - 2 * F - 0.01), new THREE.MeshStandardMaterial({ map: B.tex, roughness: 0.92 })); m.position.z = 0.004;
      var f = new THREE.Group(); f.add(m);
      var ly = -OH / 2 + F + 0.02; bx(f, M.woodL || M.wood, 0, ly, 0.02, OW - 2 * F, 0.016, 0.035);   // the chalk ledge
      [[-0.55, '#f4f1e8'], [-0.47, '#f6dd6a'], [0.35, '#f3a6b8']].forEach(function (q) { var st = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.05, 8), new THREE.MeshStandardMaterial({ color: q[1], roughness: 0.9 })); st.rotation.z = Math.PI / 2; st.position.set(q[0], ly + 0.014, 0.026); f.add(st); });
      return f;
    }
    var back2 = panel(-0.115, slateFace(2)), back1 = panel(-0.06, slateFace(1));
    var silk = new THREE.Mesh(new THREE.PlaneGeometry(OW - 2 * F - 0.01, OH - 2 * F - 0.01), new THREE.MeshStandardMaterial({ map: dm.clone(), roughness: 0.7 }));
    silk.material.map.needsUpdate = true; silk.material.map.repeat.set(1.7 / 0.22, 1.0 / 0.22); silk.position.z = 0.0;
    var front = panel(0, silk);
    // the live EC–6 board (and the thing's own frame) ride on the front panel; given back when the room changes
    var moved = [];
    o.group.children.slice().forEach(function (c) { if (c === o.hit || c === g || /^(dress-|switch-)/.test(c.name || '')) return; moved.push({ c: c, y: c.position.y }); front.add(c); });
    var PANELS = [front, back1, back2], st = window.MinestStudyBoard = window.MinestStudyBoard || {};
    st.up = st.up || [false, true, true];   // the EC–6 board down, the blackboards up
    var ph = st.up.map(function (u) { return u ? 1 : 0; }), last = null, ec6 = o.panel;
    function sm(x) { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); }
    st.slide = function (i) { st.up[i] = !st.up[i]; slideSound(1.3); return st.up[i]; };
    st.flip = null;
    o.undress = function () { moved.forEach(function (m) { o.group.add(m.c); m.c.position.y = m.y; }); o.panel = ec6; };
    function tap(n) { return function () { return chalkPanel(n); }; }
    var none = function () { return Promise.resolve(null); };
    return { group: g, alone: true, tick: function (T) {
      var dt = last === null ? 0 : Math.min(0.1, T - last); last = T;
      PANELS.forEach(function (p, i) {
        var target = st.up[i] ? 1 : 0;
        if (ph[i] !== target) ph[i] = Math.max(0, Math.min(1, ph[i] + Math.sign(target - ph[i]) * dt / 1.3));
        var k = sm(ph[i]), settle = Math.sin(Math.PI * Math.max(0, Math.min(1, (ph[i] - (target ? 0.86 : 0)) / 0.14))) * 0.012 * (ph[i] !== target ? 1 : 0);
        p.position.y = UP * k + (target ? -settle : settle);
      });
      /* a tap on the opening: the front panel that is down */
      var tapTo = ph[0] < 0.02 ? ec6 : ph[1] < 0.02 ? tap(1) : ph[2] < 0.02 ? tap(2) : none;
      if (o.panel !== tapTo && !(tapTo === ec6 && o.panel === ec6)) o.panel = tapTo;
    } };
  }
  /* the study door, which is also the portal: an arched doorway the portal's opening fits, in a panelled walnut surround
     flush with the bookcases (pilasters, an entablature, a keystone), the door itself closed, its handle the one new, bright thing */
  function dressVicDoor(o) {
    var M = vicMats(), g = new THREE.Group(), R = 0.45, OH = 1.81, FZ = VDOOR.x - VW.face - 0.33, BZ = -0.45, i;   // FZ: the face (flush with the bookcases)
    function arch(sh, r, oh, w) { sh.moveTo(-w, 0); sh.lineTo(w, 0); sh.lineTo(w, oh); sh.absarc(0, oh, r, 0, Math.PI, false); sh.lineTo(-w, 0); return sh; }
    var wall = new THREE.Shape(); wall.moveTo(-1.0, 0); wall.lineTo(1.0, 0); wall.lineTo(1.0, 3.3); wall.lineTo(-1.0, 3.3); wall.lineTo(-1.0, 0);
    wall.holes.push(arch(new THREE.Path(), R, OH, R));
    var wg = new THREE.ExtrudeGeometry(wall, { depth: FZ - BZ, bevelEnabled: false, curveSegments: 24 }); var wm = new THREE.Mesh(wg, M.wood); wm.position.z = BZ; wm.receiveShadow = true; g.add(wm);
    var ring = new THREE.Shape(); arch(ring, R + 0.13, OH, R + 0.13); ring.holes.push(arch(new THREE.Path(), R, OH, R));
    var rm = new THREE.Mesh(new THREE.ExtrudeGeometry(ring, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 24 }), M.wood); rm.position.z = FZ; g.add(rm);
    var gl = new THREE.Shape(); arch(gl, R + 0.075, OH, R + 0.075); gl.holes.push(arch(new THREE.Path(), R + 0.06, OH, R + 0.06));
    var gm = new THREE.Mesh(new THREE.ExtrudeGeometry(gl, { depth: 0.064, bevelEnabled: false, curveSegments: 24 }), M.gilt); gm.position.z = FZ; g.add(gm);
    bxv(g, M.wood, 0, OH + R + 0.1, FZ + 0.06, 0.18, 0.28, 0.1); bxv(g, M.gilt, 0, OH + R + 0.1, FZ + 0.115, 0.07, 0.12, 0.01);   // the keystone
    [-1, 1].forEach(function (s) {
      var px = s * 0.82; bxv(g, M.wood, px, 1.45, FZ + 0.04, 0.2, 2.6, 0.08);                        // the pilasters, fluted
      for (i = -1; i <= 1; i++) bxv(g, M.woodD, px + i * 0.05, 1.45, FZ + 0.085, 0.02, 2.3, 0.01);
      bxv(g, M.wood, px, 0.12, FZ + 0.05, 0.26, 0.24, 0.1); bxv(g, M.wood, px, 2.8, FZ + 0.05, 0.26, 0.12, 0.1); bxv(g, M.gilt, px, 2.73, FZ + 0.1, 0.24, 0.02, 0.01);
      vpanel(g, M, s * 0.82, 3.06, FZ, 0.3, 0.32);
    });
    bxv(g, M.wood, 0, 2.95, FZ + 0.06, 2.0, 0.14, 0.12); bxv(g, M.woodD, 0, 3.05, FZ + 0.09, 2.04, 0.05, 0.18); vpanel(g, M, 0, 3.17, FZ, 1.2, 0.2);
    bxv(g, M.woodD, 0, 0.012, (FZ + BZ) / 2, 2 * R + 0.02, 0.024, FZ - BZ);                          // the threshold
    /* the door: arched, two raised panels a side, a brass knob, standing open into the room on its right-hand hinges */
    var leaf = new THREE.Shape(); arch(leaf, R - 0.01, OH, R - 0.01);
    var lg = new THREE.ExtrudeGeometry(leaf, { depth: 0.05, bevelEnabled: false, curveSegments: 20 }); lg.translate(-(R - 0.01), 0, -0.025);
    var hinge = new THREE.Group(); hinge.position.set(R - 0.01, 0.0, FZ - 0.045); g.add(hinge);   // closed: an elegant door, no glow — the portal is behind it
    var lm = new THREE.Mesh(lg, M.wood); lm.position.x = -(R - 0.01); lm.castShadow = true; hinge.add(lm);
    [[-0.44, 0.7, 1.0], [-0.44, 1.72, 0.7]].forEach(function (q) { [1, -1].forEach(function (f) { var pg = new THREE.Group(); pg.position.set(q[0], 0, f * 0.025); if (f < 0) pg.rotation.y = Math.PI; hinge.add(pg); vpanel(pg, M, f < 0 ? 0 : 0, q[1], 0, 0.62, q[2]); }); });
    /* the one bright thing: a brand-new polished brass lever handle on a backplate, a keyhole below */
    var shine = new THREE.MeshStandardMaterial({ color: lin(0xf6d27a), roughness: 0.08, metalness: 1.0, envMapIntensity: 1.6 });
    [1, -1].forEach(function (f) {
      var hg = new THREE.Group(); hg.position.set(-0.78, 1.02, f * 0.026); if (f < 0) hg.rotation.y = Math.PI; hinge.add(hg);
      var plate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.008), shine); plate.position.set(0, -0.03, 0.004); hg.add(plate);
      var pb = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.226, 0.004), shine); pb.position.set(0, -0.03, 0.01); hg.add(pb);
      var rose = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.02, 24), shine); rose.rotation.x = Math.PI / 2; rose.position.z = 0.02; hg.add(rose);
      var lev = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.13, 16), shine); lev.rotation.z = Math.PI / 2; lev.position.set(0.06, 0, 0.045); hg.add(lev);
      var neck = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.035, 12), shine); neck.rotation.x = Math.PI / 2; neck.position.set(0, 0, 0.032); hg.add(neck);
      var end = new THREE.Mesh(new THREE.SphereGeometry(0.014, 16, 12), shine); end.position.set(0.125, 0, 0.045); hg.add(end);
      var key = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.022, 0.004), M.dark); key.position.set(0, -0.1, 0.0135); hg.add(key);
    });
    [0.35, 1.7].forEach(function (y) { bxv(hinge, M.woodD, 0.0, y, 0, 0.02, 0.12, 0.06); });
    o.houseDoor = { hinge: hinge };
    return { group: g, alone: true, hideAll: true, tick: function () { hinge.rotation.y += ((o.houseOpening ? -1.65 : 0) - hinge.rotation.y) * 0.12; } };
  }
  /* the pale pilasters between the bookcases take the bookcases' walnut, and nothing is shelved over them */
  function vicPilasters(model) {
    var skip = { W: [], E: [], N: [], S: [] };
    model.traverse(function (o) {
      if (!/^Wall_Pilaster/.test(o.name)) return;
      var b = new THREE.Box3().setFromObject(o), cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2 + 5.1;
      if (Math.abs(cx) > Math.abs(cz)) skip[cx < 0 ? 'W' : 'E'].push([b.min.z - 0.03, b.max.z + 0.03]); else skip[cz < 0 ? 'N' : 'S'].push([b.min.x - 0.03, b.max.x + 0.03]);
      o.traverse(function (m) { if (m.isMesh) { m.material = m.material.clone(); m.material.color = lin(0x6b4329); } });
    });
    return skip;
  }
  function victorianFinish(ctx) {
    var holder = ctx.holder, model = ctx.model, scene = ctx.scene, R = SR.renderer, parts = [], lights = [];
    var rug = rugTexture(), rugM = new THREE.MeshStandardMaterial({ map: rug, roughness: 0.95, metalness: 0 });
    ctx.templates.forEach(function (t) { if (!/Rug/.test(t.node || '')) return; t.group.traverse(function (o) { if (o.isMesh) { o.geometry = o.geometry.clone(); rugUV(o.geometry); o.material = rugM; } }); });
    var ceilDispose = cofferedCeiling(holder), carpetDispose = roomCarpet(holder, 0, -5.1, 7.75, 7.7);
    model.traverse(function (o) { if (/Line002/.test(o.name)) o.visible = false; });   // the scan's four floor strips came through the carpet as black lines
    var pilSkip = { W: [], E: [], N: [], S: [] }; try { pilSkip = vicPilasters(model); } catch (e) {}
    try { mantelPainting(model, holder); } catch (e) { if (root.console) console.warn('Spatial Home: painting', e); }
    try { fillShelves(model, holder, { skipE: [[VW.z - VW.w / 2 - 0.6, VW.z + VW.w / 2 + 0.6], [-4.7, -2.5]].concat(pilSkip.E), skip: { W: pilSkip.W.concat(VSTORE), E: pilSkip.E, S: pilSkip.S, N: (pilSkip.N || []).concat(VNICHE) } }); } catch (e) { if (root.console) console.warn('Spatial Home: shelves', e); }   // the empty shelves get books (not behind the Scenic Window or the cut)
    /* the rotating bookcase in bay A wears bay B's books and shelves (mirrored): shut, it is just another bay */
    try { var st = root.MinestStudySecret = root.MinestStudySecret || { open: false, progress: 0 }; st.twin = liftBay(holder, [-9.2, 0.03, -9.01, -7.6, 3.02, -7.32], 1.97); st.twinZ = [-9.01, -7.32, -7.04, -5.35]; st.twinId = (st.twinId | 0) + 1; } catch (e) { if (root.console) console.warn('Spatial Home: bookcase twin', e); }
    /* reflections: a small warm room rendered once into an environment map */
    var envTex = null;
    if (R && THREE.PMREMGenerator) {
      var es = new THREE.Scene(), bx = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 12), new THREE.MeshBasicMaterial({ color: lin(0x3a2416), side: THREE.BackSide })); es.add(bx);
      [[0, 2.5, -5, 0xffc27a, 3], [0, 2.9, 0, 0xffe0b0, 2], [-5, 1.5, 0, 0x8a5a3a, 1.2], [5, 1.5, 2, 0x8a5a3a, 1.2]].forEach(function (q) { var p = new THREE.Mesh(new THREE.PlaneGeometry(q[4], q[4] * 0.6), new THREE.MeshBasicMaterial({ color: lin(q[3]), side: THREE.DoubleSide })); p.position.set(q[0], q[1], q[2]); p.lookAt(0, 1.5, 0); es.add(p); });
      var pm = new THREE.PMREMGenerator(R); envTex = pm.fromScene(es, 0.04).texture; pm.dispose(); scene.environment = envTex;
    }
    /* the chandeliers' candles: 10 below (r 1.18, tips at 4.65) and 5 above (r 0.75, at 5.01) on each; lit by the wall
       switch (vic-lightswitch → 'spatial:chandeliers', kept in minest.study.chandeliers). Lit: a flame and a soft halo on
       every candle, and the chandeliers' light comes up warm. */
    var CAND = [[1.18, 4.65, 0], [0.95, 4.65, 0.69], [0.36, 4.65, 1.12], [-0.36, 4.65, 1.12], [-0.95, 4.65, 0.69], [-1.18, 4.65, 0], [-0.95, 4.65, -0.69], [-0.36, 4.65, -1.12], [0.36, 4.65, -1.12], [0.95, 4.65, -0.69],
      [0.71, 5.01, 0.22], [0.01, 5.01, 0.73], [-0.71, 5.01, 0.23], [-0.44, 5.01, -0.61], [0.43, 5.01, -0.62]];
    var fc = document.createElement('canvas'); fc.width = 64; fc.height = 128; var fx = fc.getContext('2d'), fg = fx.createRadialGradient(32, 92, 2, 32, 78, 54);
    fg.addColorStop(0, 'rgba(255,255,235,1)'); fg.addColorStop(0.25, 'rgba(255,214,120,.95)'); fg.addColorStop(0.6, 'rgba(255,140,40,.45)'); fg.addColorStop(1, 'rgba(255,90,10,0)');
    fx.fillStyle = fg; fx.beginPath(); fx.moveTo(32, 4); fx.bezierCurveTo(50, 50, 54, 92, 32, 124); fx.bezierCurveTo(10, 92, 14, 50, 32, 4); fx.fill();
    var hc = document.createElement('canvas'); hc.width = hc.height = 64; var hx = hc.getContext('2d'), hg = hx.createRadialGradient(32, 32, 0, 32, 32, 32);
    hg.addColorStop(0, 'rgba(255,214,140,.9)'); hg.addColorStop(0.35, 'rgba(255,190,110,.35)'); hg.addColorStop(1, 'rgba(255,170,80,0)'); hx.fillStyle = hg; hx.fillRect(0, 0, 64, 64);
    var flameM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(fc), transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });   // normal blending: the flame reads against the pale ceiling
    var haloM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(hc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.8, side: THREE.DoubleSide }), cardG = new THREE.PlaneGeometry(1, 1);   // camera-facing cards (as the hearth's flames)
    var candleFlames = [], candleG = new THREE.Group(); candleG.name = 'chandelier-flames'; holder.add(candleG);
    [-9.4, -1.9].forEach(function (cz) { CAND.forEach(function (q) {
      var f = new THREE.Mesh(cardG, flameM); f.scale.set(0.075, 0.17, 1); f.position.set(q[0], q[1] + 0.09, cz + q[2]); candleG.add(f);
      var hl = new THREE.Mesh(cardG, haloM); hl.scale.set(0.6, 0.6, 1); hl.position.copy(f.position); candleG.add(hl);
      candleFlames.push({ f: f, h: hl, ph: Math.random() * 9 });
    }); });
    var LIT = false; try { LIT = localStorage.getItem('minest.study.chandeliers') === '1'; } catch (e) {}
    candleG.visible = LIT;
    function onLights(e) { LIT = !!(e.detail && e.detail.on); candleG.visible = LIT; }
    root.addEventListener('spatial:chandeliers', onLights);
    /* the chandeliers light the room: candle-warm, a slight flicker */
    [[0, 4.7, -9.4], [0, 4.7, -1.9]].forEach(function (p) { var l = new THREE.PointLight(0xffc98a, 1.1, 12, 2); l.position.fromArray(p); holder.add(l); lights.push({ l: l, base: 0.9, f: Math.random() * 9 }); });
    /* the fire in the hearth: logs, flames, embers, its light */
    var fire = new THREE.Group(); fire.position.set(0, 0.17, -12.3); holder.add(fire);
    var logM = new THREE.MeshStandardMaterial({ color: lin(0x3a2416), roughness: 0.9 }), emb = new THREE.MeshBasicMaterial({ color: 0xff6a20, toneMapped: false }), ash = new THREE.MeshStandardMaterial({ color: lin(0x2a2420), roughness: 1 });
    [[-0.12, 0.3], [0.14, -0.35]].forEach(function (q) { var lg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.8, 10), logM); lg.rotation.z = Math.PI / 2; lg.rotation.y = q[1]; lg.position.set(q[0] * 0.3, 0.08, q[0]); fire.add(lg); });
    var bed = new THREE.Mesh(new THREE.CircleGeometry(0.3, 20), ash); bed.rotation.x = -Math.PI / 2; bed.position.y = 0.006; fire.add(bed);
    var embers = []; for (var e = 0; e < 18; e++) { var eb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.018 + Math.random() * 0.02, 0), emb.clone()); var ea = Math.random() * 6.3, er = Math.random() * 0.24; eb.position.set(Math.cos(ea) * er, 0.015, Math.sin(ea) * er * 0.6); fire.add(eb); embers.push(eb); }
    var flameTex = (function () { var c = document.createElement('canvas'); c.width = 64; c.height = 128; var x = c.getContext('2d'), g = x.createRadialGradient(32, 96, 4, 32, 80, 60); g.addColorStop(0, 'rgba(255,240,180,1)'); g.addColorStop(0.35, 'rgba(255,170,60,0.85)'); g.addColorStop(0.7, 'rgba(230,80,20,0.35)'); g.addColorStop(1, 'rgba(120,20,0,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(32, 2); x.quadraticCurveTo(64, 70, 50, 120); x.lineTo(14, 120); x.quadraticCurveTo(0, 70, 32, 2); x.fill(); var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; })();
    var flames = []; for (var i = 0; i < 9; i++) { var fm = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.5), new THREE.MeshBasicMaterial({ map: flameTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide })); fm.position.set((i - 4) * 0.065, 0.27, (i % 3 - 1) * 0.06); fm.rotation.y = (i % 3 - 1) * 0.5; fire.add(fm); flames.push(fm); }
    var fireL = new THREE.PointLight(0xff8a3a, 1.4, 7, 2); fireL.position.set(0, 0.6, 0.5); fire.add(fireL);
    /* the desk: a green banker's lamp and the EC–6 study books */
    /* the desk's lamp, books and globe were laid out on the old desk (0, −1.9, turned π): they follow the desk to VD */
    var deskAt = new THREE.Group(); deskAt.position.set(VD.p[0], 0, VD.p[1]); deskAt.rotation.y = VD.ry - Math.PI; holder.add(deskAt);
    var desk = new THREE.Group(); desk.position.z = 1.9; deskAt.add(desk);
    var brass = new THREE.MeshStandardMaterial({ color: lin(0xc9a24a), roughness: 0.28, metalness: 0.9 }), shadeM = new THREE.MeshStandardMaterial({ color: lin(0x1f6b3a), roughness: 0.25, metalness: 0.1, emissive: lin(0x0a2a14), side: THREE.DoubleSide });
    var lamp = new THREE.Group(); lamp.position.set(-0.7, 0.78, -2.2); lamp.rotation.y = Math.PI; desk.add(lamp);
    var base = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.03, 20), brass); base.position.y = 0.015; lamp.add(base);
    var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 10), brass); stem.position.y = 0.19; lamp.add(stem);
    var shade = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.09, 24, 1, true, 0, Math.PI), shadeM); shade.rotation.z = Math.PI / 2; shade.rotation.y = Math.PI / 2; shade.position.set(0, 0.36, 0.04); shade.scale.set(1, 1.6, 1); lamp.add(shade);
    var lampL = new THREE.PointLight(0xfff0c8, 0.55, 2.4, 2); lampL.position.set(0.05, 0.3, 0.05); lamp.add(lampL);
    var bookCols = [0x7a1c22, 0x1c2340, 0x2f5a3a, 0x8a6a2a], bk = new THREE.Group(); bk.position.set(0.68, 0.78, -2.2); bk.rotation.y = 0.2; desk.add(bk);
    bookCols.forEach(function (col, i) { var b = new THREE.Mesh(new THREE.BoxGeometry(0.22 - i * 0.012, 0.035, 0.16 - i * 0.008), new THREE.MeshStandardMaterial({ color: lin(col), roughness: 0.7 })); b.position.y = 0.018 + i * 0.036; b.rotation.y = (i % 2 - 0.5) * 0.12; bk.add(b);
      var pg = new THREE.Mesh(new THREE.BoxGeometry(0.205 - i * 0.012, 0.028, 0.004), new THREE.MeshStandardMaterial({ color: lin(0xf0e6cf), roughness: 0.8 })); pg.position.set(0, 0.018 + i * 0.036, 0.08 - i * 0.004); bk.add(pg); });
    var gl = globe(); gl.group.position.set(0.66, 0.78, -1.62); desk.add(gl.group);
    var win = { set: function () {} };                                    // the east wall's small window is the study door now (dressVicDoor)
    var mode = 'auto';
    function apply() { var T = SR.timeOfDay(mode), N = T.night; win.set(T.light, T.dusk); lights.forEach(function (q) { q.base = 0.75 + 0.5 * N; }); lampL.intensity = 0.35 + 0.45 * N; ctx.hemi.intensity = 0.55 + 0.2 * (1 - N); }
    apply();
    return {
      tick: function (t) {
        var f = 0.85 + 0.15 * Math.sin(t * 9) * Math.sin(t * 3.7) + 0.08 * Math.sin(t * 23);
        fireL.intensity = 1.2 * f; flames.forEach(function (m, i) { var k = 0.8 + 0.3 * Math.sin(t * (6 + i) + i * 2); m.scale.set(1, k, 1); m.position.y = 0.12 + 0.13 * k; m.material.opacity = 0.75 + 0.25 * Math.sin(t * 11 + i); });
        embers.forEach(function (b, i) { b.material.color.setHSL(0.04 + 0.03 * Math.sin(t * 2 + i), 1, 0.45 + 0.12 * Math.sin(t * 3.1 + i * 1.7)); });
        lights.forEach(function (q) { q.l.intensity = q.base * (LIT ? 1.75 : 1) * (0.94 + (LIT ? 0.1 : 0.06) * Math.sin(t * 7 + q.f)); });
        if (LIT) candleFlames.forEach(function (c) { var k = 0.85 + 0.15 * Math.sin(t * 13 + c.ph) * Math.sin(t * 5.3 + c.ph * 2); c.f.scale.set(0.075 * (0.9 + 0.1 * k), 0.17 * k, 1); if (SR.camera) { c.f.quaternion.copy(SR.camera.quaternion); c.h.quaternion.copy(SR.camera.quaternion); } });
      },
      setTime: function (m) { mode = m || 'auto'; apply(); },
      dispose: function () { root.removeEventListener('spatial:chandeliers', onLights); if (scene.environment === envTex) scene.environment = null; if (envTex) envTex.dispose(); ceilDispose(); carpetDispose(); rug.dispose(); rugM.dispose(); }
    };
  }
  function makeEnv(def) {
    registerMovable(def); GLB_DEFS[def.id] = def;
    return function build(scene) {
      var holder = new THREE.Group(); holder.name = 'env-' + def.id; scene.add(holder);
      var g = new THREE.Group(); holder.add(g);
      PT.theme(null);
      if (!def.showroom) { PT.desk(g); PT.chair(g); PT.bookshelf(g); PT.cabinet(g); easel(g, -1.9, -2.42, 0); }   // the office corner: Spatial Home's own furniture
      else if (def.easel) easel(g, def.easel[0], def.easel[1], def.easel[2]);
      var hemi = new THREE.HemisphereLight(0xfff3e0, 0x3a2e24, def.lit ? 0.75 : 0.9); holder.add(hemi);
      var sun = new THREE.DirectionalLight(0xffe9c8, 0.8); sun.position.set(-2, 5, 3); sun.target.position.set(0, 0.6, -1.2);
      sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); var sc = sun.shadow.camera; sc.left = -4; sc.right = 4; sc.top = 4; sc.bottom = -4; sc.near = 0.5; sc.far = 14; sun.shadow.bias = -0.0006;
      holder.add(sun); holder.add(sun.target);
      if (def.lit) [[0, 3.6, 0], [-3.5, 3, 4], [3.5, 3, 4], [0, 3.4, 8]].forEach(function (p) { var l = new THREE.PointLight(0xffd9a6, 0.55, 12, 2); l.position.fromArray(p); holder.add(l); });
      scene.fog = null; scene.background = new THREE.Color(def.bg || 0x0e0b09);

      var A = PT.anchors(0.95), PI = Math.PI;
      A['sill.left'] = { p: [-0.85, 0.78, -2.3], ry: 0 };               // no window sill here: the ornament stands at the back of the desk
      A['wall.left'] = { p: [-1.9, 1.62, -2.4], ry: 0 };                // the EC–6 board, on the easel
      A['wall.right'] = { p: [1.6, 1.55, -2.45], ry: 0 };
      A['floor.portal'] = { p: [-2.4, 0, 1.6], ry: PI / 2 };            // the portal arch stands free in the hall
      A['floor.holo'] = { p: [1.6, 0, 1.05], ry: -PI / 2 };
      if (def.anchors) Object.keys(def.anchors).forEach(function (k) { A[k] = def.anchors[k]; });   // a showroom places every thing itself
      var solids = def.showroom ? [] : PT.solids().slice(), office = def.showroom ? null : [-3.1, -2.7, 3.1, 2.7];
      var areas = [def.walk.slice()], surfaces = [], fin = null, tmode = 'auto';
      if (def.chandelier) chandelier(g, def.chandelier[0], def.chandelier[1], def.chandelier[2]);                                   // the whole hall can be walked; the model's own obstacles stop you

      var envObj = null, bytes = glbBytes(def), pend = true; GLB_PENDING++;   // the download starts now, while the room is still being built
      function settle() { if (pend) { pend = false; GLB_PENDING--; } }
      function ready(ok) { settle(); if (!holder.parent || !envObj || envObj.ready) return; envObj.ready = true; envObj.failed = !ok; try { root.dispatchEvent(new CustomEvent('spatialhome:envready', { detail: { env: def.id, ok: !!ok } })); } catch (er) {} }
      function failed(e) { ready(false); if (root.console) console.warn('Spatial Home: ' + def.id + ' model could not load', e); }
      Promise.all([gltfLoader(), bytes]).then(function (got) {
        if (!holder.parent) return;
        var GL = new THREE.GLTFLoader(); if (root.MeshoptDecoder && GL.setMeshoptDecoder) GL.setMeshoptDecoder(root.MeshoptDecoder);
        capDecode(GL);                                                  // phones: decode every texture at most 1024²
        var url = glbUrl(def);
        GL.parse(got[1], url.replace(/[^/]*$/, ''), function (gl) {
          if (!holder.parent) { SR.disposeTree(gl.scene); return; }
          var m = gl.scene; capLoaded(m); m.position.fromArray(def.offset); m.rotation.y = def.ry || 0;
          m.traverse(function (o) { if (o.isMesh && o.material) { o.material.side = THREE.DoubleSide; o.receiveShadow = !!def.lit; if (o.material.map) o.material.map.anisotropy = 4; } });
          holder.add(m); cut(m, def.cut); if (def.niches) carveNiches(m, def.niches); if (def.glass) cutGlass(m, def.glass, def.glassThr != null ? def.glassThr : 232);
          var furn = takeMovables(def, m);
          var R = solidsOf(m, 0, office); R.solids.forEach(function (s) { solids.push(s); });
          var SF = surfacesOf(m, def.walk); holder.add(SF.group); surfaces.push(SF.group);      // things can stand on the model now
          if (def.finish) try { fin = def.finish({ holder: holder, model: m, scene: scene, hemi: hemi, templates: Object.keys(TPL).filter(function (k) { return k.indexOf('glb:' + def.id + ':') === 0; }).map(function (k) { return TPL[k]; }) }); if (fin && fin.setTime) fin.setTime(tmode); } catch (er) { if (root.console) console.warn('Spatial Home: finishing ' + def.id, er); }
          if (def.movable) try { root.dispatchEvent(new CustomEvent('spatialhome:furnish', { detail: { env: def.id, items: furn } })); } catch (er) {}
          ready(true);
        }, failed);
      }, failed);

      return (envObj = {
        ready: false, id: def.id, name: def.name, group: g, holder: holder, far: def.far || 80, size: { W: 3.0, D: 2.6, H: def.h },
        anchors: A, avatar: PT.avatar, start: def.start || PT.start, startV: def.startV || 0, bounds: def.walk ? def.walk.slice() : null, desk: def.deskCam || PT.deskCam, solids: solids, areas: areas, credit: def.credit,
        surfaces: surfaces, dress: def.dress || null, view: def.view || null, realistic: !!def.realistic, upgrade: def.upgrade || null, movable: !!def.movable,
        defaultLayout: def.layout ? function () { return JSON.parse(JSON.stringify(def.layout)); } : null,
        setTime: function (m) { tmode = m || 'auto'; if (fin && fin.setTime) fin.setTime(tmode); }, tick: function (t) { if (fin && fin.tick) fin.tick(t); },
        dispose: function () { settle(); if (fin && fin.dispose) fin.dispose(); SR.disposeTree(holder); scene.background = null; }
      });
    };
  }
  /* offset: where the model sits so the office corner (x −3…3, z −2.6…2.6, desk at the back) lands in an open part of the room */
  /* The King's Hall showroom: the hall's own long table (rebuilt clean, furniture.js) is the desk — the model sits so the
     table stands where the Spatial Home desk is (centre 0, −1.9); the scanned table and chairs are cut out of the mesh and
     the clean ones stand in their exact places. Things on the table top (0.80 m), the board on an easel, the rest on
     pedestals along the right — all movable, all furniture in the Magical Backpack. */
  var PI = Math.PI, TY = 0.805;
  /* The King's Hall as a state study (2026-11-13, after the oval-office arrangement): the presidential desk stands before
     the middle window with its one chair, two standards behind it, console tables with busts between the windows, a great
     oval carpet in front; the room's own things line the side walls so the middle stays clear; the royal garden outside */
  var DK = 0.792, KX = -0.15;
  var KH_ITEMS = [
    { kind: 'kh-desk', title: '总统大书桌', p: [KX, 0, -7.1], ry: 0, uid: 9130 }, { kind: 'kh-exec', title: '高背御座椅', p: [KX, 0, -8.0], ry: 0, uid: 9131 },
    { kind: 'kh-banner', title: '深红旗帜', p: [KX - 0.85, 0, -8.35], ry: 0, uid: 9132 }, { kind: 'kh-banner2', title: '藏蓝旗帜', p: [KX + 1.18, 0, -8.35], ry: PI, uid: 9133 },
    { kind: 'kh-console', title: '雕花边桌 · 铜像', p: [-1.8, 0, -8.28], ry: 0, uid: 9134 }, { kind: 'kh-console', title: '雕花边桌 · 铜像', p: [1.44, 0, -8.42], ry: 0, uid: 9135 },
    { kind: 'kh-oval', title: '椭圆国事地毯', p: [0, 0, -4.4], ry: 0, uid: 9120 },
    { kind: 'kh-girandole', title: '镀金烛台', p: [-4.7, 0, -7.9], ry: 0, uid: 9121 }, { kind: 'kh-girandole', title: '镀金烛台', p: [4.5, 0, -8.1], ry: 0, uid: 9122 },
    { kind: 'kh-plinth', p: [3.9, 0, -5.4], ry: -PI / 2, uid: 9111 }, { kind: 'kh-plinth', p: [3.9, 0, -4.5], ry: -PI / 2, uid: 9112 },
    { kind: 'kh-plinth', p: [3.9, 0, -3.6], ry: -PI / 2, uid: 9113 }, { kind: 'kh-plinth', p: [3.9, 0, -2.7], ry: -PI / 2, uid: 9114 },
    { kind: 'kh-plinth', p: [3.9, 0, -1.8], ry: -PI / 2, uid: 9115 }];
  var KINGS = { realistic: true, id: 'kings-hall', name: "The King's Hall · Skokloster", glb: 'interiors-glb/assets/kings_hall.glb', h: 4.5, showroom: true, far: 700,
    offset: [0.37, 1.3, -10.735], walk: [-5.6, -9.9, 5.6, 5.2],
    cut: [[-1.1, 0.06, -2.86, 1.2, 1.5, -0.93], [-0.52, 1.6, -2.3, 0.54, 3.42, -1.22],   // the scanned table and chairs; the chandelier (below the ceiling rosette)
          [-9, -2, -30, 9, 9, -8.92], [-9, -2, 5.3, 9, 9, 30]],                                // the scan's rough outer shell behind the window walls (it hid the garden)
    glass: [[-3.86, 1.0, -16, -2.79, 3.38, -8.45], [-0.8, 1.0, -16, 0.38, 3.38, -8.55], [2.5, 1.0, -16, 3.5, 3.38, -8.62],
            [-3.37, 1.0, 4.58, -2.36, 3.38, 12], [-0.31, 1.0, 4.52, 0.79, 3.38, 12], [2.69, 1.0, 4.42, 3.77, 3.38, 12]], glassThr: 0,
    panes: [[-3.86, -2.79, -8.58], [-0.8, 0.38, -8.68], [2.5, 3.5, -8.78], [-3.37, -2.36, 4.92], [-0.31, 0.79, 4.86], [2.69, 3.77, 4.74]],   // x0, x1, the glass plane
    chandelier: [0.01, -1.765, 3.42],
    easel: null, finish: kingsFinish,
    dress: { board: dressBoardOf(KH_STYLE), aquarium: dressAquariumOf(KH_STYLE) },
    /* v2: the state-study arrangement (the long table and its four chairs go; the things you had moved here go back to
       their new places once) */
    upgrade: { v: 3, fn: function (L) {
      var ex = (L.extras || []).filter(function (e) { return !(e.uid >= 9101 && e.uid <= 9105); });
      KH_ITEMS.forEach(function (n) { var e = ex.filter(function (x) { return x.uid === n.uid; })[0]; if (e) { e.kind = n.kind; e.p = n.p.slice(); e.ry = n.ry; if (n.title) e.title = n.title; } else ex.push(JSON.parse(JSON.stringify(n))); });
      L.extras = ex;
      Object.keys(L).forEach(function (k) { var v = L[k]; if (v && typeof v === 'object' && !Array.isArray(v) && v.p && !v.stashed) delete L[k]; });
    } },
    start: { pos: [0, 1.6, 3.0], yaw: 0, pitch: -0.08 }, deskCam: { pos: [KX, 1.5, -8.05], look: [KX, 0.8, -6.9] },
    anchors: {
      'desk.left': { p: [KX, DK, -7.3], ry: PI }, 'desk.right': { p: [KX - 0.55, DK, -7.3], ry: PI + 0.2 }, 'desk.quill': { p: [KX + 0.55, DK, -7.35], ry: PI - 0.3 },
      'desk.key': { p: [KX + 0.75, DK, -6.95], ry: PI }, 'desk.mochi': { p: [KX - 0.75, DK, -6.9], ry: PI + 0.4 }, 'desk.book': { p: [KX + 0.3, DK, -6.9], ry: PI },
      'wall.left': { p: [-3.8, 1.62, -5.3], ry: 1.32 }, 'wall.right': { p: [3.9, 0.92, -1.8], ry: -PI / 2 },
      'shelf.mid': { p: [3.9, 0.92, -5.4], ry: -PI / 2 }, 'cabinet.left': { p: [3.9, 0.92, -4.5], ry: -PI / 2 }, 'cabinet.top': { p: [3.9, 0.92, -3.6], ry: -PI / 2 },
      'cabinet.right': { p: [3.9, 0.92, -2.7], ry: -PI / 2 }, 'sill.left': { p: [3.9, 0.92, -1.8], ry: -PI / 2 },
      'corner.window': { p: [-3.95, 0, -2.3], ry: PI / 2 }, 'floor.pack': { p: [-2.6, 0, 3.8], ry: 0.4 }, 'floor.gramo': { p: [-3.9, 0, 0.3], ry: PI / 2 },
      'floor.film': { p: [3.8, 0, 1.3], ry: -PI / 2 }, 'floor.portal': { p: [-3.3, 0, 2.9], ry: PI / 2 }, 'floor.holo': { p: [3.7, 0, -6.6], ry: -PI / 2 },
      'floor.window': { p: [4.95, 0, 2.6], ry: -PI / 2, w: 4.4, h: 3.3 }
    },
    layout: { extras: JSON.parse(JSON.stringify(KH_ITEMS)) },
    credit: 'The King\u2019s Hall, Skokloster Castle — scan by Erik Lernestål, CC BY 4.0' };
  /* The Victorian Study, embedded deep: its south round table is the desk (things on its top), the north table carries
     the projector, album, medals, car and ornament, and its own armchairs, tables, vases, viola, rugs and ladders are
     movable furniture. The model's floor is 0.2 m up, so it sits 0.2 m down; the south table lands on the desk spot. */
  var VY = 0.725, DY = 0.78;
  /* v4 (2026-11-13, after the user's reference photo of a study): the fireplace on the left wall, bookcases and a tall
     window ahead on the right, the pedestal desk standing free in front of the window, turned a little to the room, its
     buttoned leather chair behind it (between desk and window), a rug under it, two leather armchairs in the left
     foreground — and the home view is that photograph's view (VSTART). The Scenic Window moves to the east wall for it. */
  /* v5 (2026-11-13, the user's second reference photo): the desk stands before the east window, square to it, its chair between
     desk and window; the home view looks from the south-west corner — fireplace on the left, bookcases, the window behind the desk */
  var VD = { p: [3.0, -8.6], ry: Math.PI / 2 }, VNT = [-4.6, -5.6];          // the desk (its drawers / chair side towards +z local); the north table's new place
  function vdesk(lx, lz) { var c = Math.cos(VD.ry), s = Math.sin(VD.ry); return [VD.p[0] + lx * c + lz * s, VD.p[1] - lx * s + lz * c]; }   // desk-local → world
  function vdA(lx, y, lz, dr) { var q = vdesk(lx, lz); return { p: [q[0], y, q[1]], ry: VD.ry + dr }; }
  function vnA(dx, y, dz) { return { p: [VNT[0] + dx, y, VNT[1] + dz], ry: 0 }; }
  /* v4: the reference-photo arrangement (VEXTRA); things left on the old desk / north table follow their anchors */
  /* v5: the executive desk and the tufted chair in place of the earlier pair; things left on the v4 desk follow their anchors */
  /* v12: the collection — the grand piano by the window, the Thinker left of the fireplace and the longcase clock right of
     it, the armour beside the study door, the floor globe by the desk (each can be moved or removed like any other thing) */
  var VDECO = [
    { uid: 9701, kind: 'vic-piano', title: '三角钢琴', p: [6.0, -11.6], ry: -Math.PI / 2 },
    { uid: 9702, kind: 'vic-thinker', title: '思想者（大理石复刻）', p: [-2.5, -12.5], ry: 0.35 },
    { uid: 9703, kind: 'vic-armour', title: '哥特式骑士盔甲', p: [7.5, -2.05], ry: -Math.PI / 2 },
    { uid: 9704, kind: 'vic-globe', title: '古典落地地球仪', p: [1.75, -6.75], ry: 0 },
    { uid: 9705, kind: 'vic-clock', title: '落地摆钟', p: [2.45, -12.72], ry: 0 },
    { uid: 9706, kind: 'vic-lightswitch', title: '吊灯开关', p: [1.56, -11.985], y: 1.3, ry: 0 },
    { uid: 9707, kind: 'vic-curtaincord', title: '窗帘拉绳', p: [7.6, -4.95], y: 1.85, ry: -Math.PI / 2 }];   // on the fireplace wall, right of the mantel
  /* v14: one armchair; the round tables and vases leave the floor; the viola stands in a bookcase bay; the board is built into the wall */
  function vicUp7(L) {
    var ex = L.extras = L.extras || [];
    L.extras = ex = ex.filter(function (e) { return [9501, 9502, 9503, 9504, 9505, 9506, 9507].indexOf(e.uid) < 0; });
    ex.forEach(function (e) { if (e.uid === 9508) { e.p = [-6.0, 1.12, -12.85]; e.ry = 0; } });
    delete L.board;
  }
  // v15: one music table, a flush noticeboard, and a set of clear display bays.
  function vicUp8(L) {
    var placements = {
      album: [-8.10, 1.005, -6.72], medals: [-8.10, 1.005, -5.54], carmodel: [-8.10, 1.005, -3.80],
      ornament: [-8.10, 1.865, -6.72], projector: [-8.10, 1.865, -5.45], mochi: [-8.10, 1.865, -3.75],
      bookstand: [-8.10, 2.735, -5.75], carkey: [-8.10, 2.735, -4.10], backpack: [-8.00, 0.135, -4.65],
      gramophone: [-5.65, 0.725, -5.65], board: [-7.95, 1.85, -9.1]
    };
    Object.keys(placements).forEach(function (id) { L[id] = { p: placements[id], ry: Math.PI / 2, stashed: false }; });
    L.projector16 = { p: [3.4, 0, -0.4], ry: 0, stashed: true };
    var ex = L.extras = (L.extras || []).filter(function (e) { return e.uid !== 9504 && e.uid !== 9506; });
    ex.push({ uid: 9504, kind: 'glb:victorian:Table_North', title: '红木留声机小桌', p: [-5.65, 0, -5.65], ry: 0 });
  }
  function vicUp9(L) {
    L.gramophone = { p: [-5.65, 0.725, -5.65], ry: Math.PI / 2, stashed: false };
    var ex = L.extras = L.extras || [];
    ex.forEach(function (e) { if (e.uid === 9504) e.p = [-5.65, 0, -5.65]; });
    if (!ex.some(function (e) { return e.uid === 9801; })) ex.push({ uid: 9801, kind: 'vic-secret-shelf', title: '红木书架', p: [7.98, 0, -0.65], ry: -Math.PI / 2 });
  }
  // v17: the reference-photo bays, and the armor beside the rotating bookcase.
  function vicUp10(L) {
    L.board = { p: [-7.95, 1.90, -11.05], ry: Math.PI / 2, stashed: false };
    var places = { album: [1.005,-4.45], medals: [1.005,-3.65], carmodel: [1.005,-2.95], ornament: [1.865,-4.45], projector: [1.865,-3.65], mochi: [1.865,-2.95], bookstand: [2.735,-4.25], carkey: [2.735,-3.15], backpack: [0.135,-3.65] };
    Object.keys(places).forEach(function (k) { L[k] = { p: [-8.10, places[k][0], places[k][1]], ry: Math.PI / 2, stashed: false }; });
    (L.extras || []).forEach(function (e) {
      if (e.uid === 9801) { e.p = [-7.98, 0, -6.60]; e.ry = Math.PI / 2; }
      if (e.kind === 'vic-armour') { e.p = [-7.35, 0, -5.22]; e.ry = Math.PI / 2; }
    });
  }
  // v18: place both working faces behind the surrounding casework, inside carved openings.
  function vicUp11(L) {
    L.board = { p: [-7.99, 1.90, -11.05], ry: Math.PI / 2, stashed: false };
    (L.extras || []).forEach(function(e) { if(e.uid===9801) { e.p=[-8.22,0,-6.60];e.ry=Math.PI/2; } });
  }
  // v20: the board and the rotating bookcase set into whole bays (C and A), flush with the bookcase front
  function vicUp12(L) {
    L.board = { p: [-8.39, 1.90, -10.135], ry: Math.PI / 2, stashed: false };
    (L.extras || []).forEach(function (e) { if (e.uid === 9801) { e.p = [-8.59, 0, -6.195]; e.ry = Math.PI / 2; } });
  }
  // v21: the board two bays wide (C + D) and taller, flush
  function vicUp13(L) { L.board = { p: [-8.53, 1.90, -11.125], ry: Math.PI / 2, stashed: false }; }
  // v22: the sliding board (same place); its panels start EC–6 down, blackboards up
  function vicUp14(L) { L.board = { p: [-8.53, 1.90, -11.125], ry: Math.PI / 2, stashed: false }; }
  // v23: the board's three levers, on the upright beside it (between bays B and C)
  function vicUp15(L) { var ex = L.extras = L.extras || []; [['布告栏', 0, 1.42], ['黑板 1', 1, 1.17], ['黑板 2', 2, 0.92]].forEach(function (q) { var u = 9811 + q[1]; ex = L.extras = ex.filter(function (e) { return e.uid !== u; }); ex.push({ uid: u, kind: 'vic-board-lever-' + q[1], title: q[0] + ' 推拉杆', p: [-8.355, q[2], -9.155], ry: Math.PI / 2 }); }); }
  function vicUp6(L) {
    var ex = L.extras = L.extras || [];
    VDECO.forEach(function (d) { if (ex.some(function (e) { return e.uid === d.uid; })) return; ex.push({ kind: d.kind, title: d.title, p: [d.p[0], d.y || 0, d.p[1]], ry: d.ry, uid: d.uid }); });
  }
  function vicUp5(L) {
    var ex = L.extras = L.extras || [];
    ex.forEach(function (e) {
      if (e.uid === 9601) { e.kind = 'vic-exec-desk'; e.title = '大班桌'; }
      if (e.uid === 9602) { e.kind = 'vic-tufted'; e.title = '拉扣高背大班椅'; }
    });
    Object.keys(L).forEach(function (k) { var v = L[k]; if (v && v.p && !v.stashed && Math.hypot(v.p[0] - 1.9, v.p[2] + 9.3) < 1.3 && v.p[1] > 0.6 && v.p[1] < 0.95) delete L[k]; });
  }
  function vicUp4(L) {
      var ex = L.extras = L.extras || [];
        Object.keys(VEXTRA).forEach(function (u) { var e = ex.filter(function (x) { return x.uid === +u; })[0], v = VEXTRA[u]; if (!e) return; e.p = [v.p[0], e.p[1] || 0, v.p[1]]; e.ry = v.ry; });
        Object.keys(L).forEach(function (k) { var v = L[k]; if (v && v.p && !v.stashed && ((Math.abs(v.p[0]) < 1.3 && v.p[2] < -0.8 && v.p[2] > -3.1) || (Math.abs(v.p[0]) < 1 && v.p[2] < -8.5 && v.p[2] > -10.5)) && v.p[1] > 0.6 && v.p[1] < 0.9) delete L[k]; });
        if (L.scenicWindow) delete L.scenicWindow;
        L.extras = ex = ex.filter(function (e) { return e.uid !== 9509 && e.uid !== 9510; });   // the two small rugs go: one carpet covers the room now
      }
  var VSTART = { pos: [5.152, 1.45, -6.457], yaw: 0.7561, pitch: -0.0189 };
  var VEXTRA = { 9601: { p: vdesk(0, 0), ry: VD.ry }, 9602: { p: vdesk(0, 1.0), ry: VD.ry + Math.PI },
9502: { p: [-0.85, -3.65], ry: -1.15 }, 9503: { p: [-0.35, -4.95], ry: -1.3 },                // two armchairs in the left foreground
9500: { p: [-3.2, -10.9], ry: -1.36 }, 9501: { p: [-1.8, -10.4], ry: -0.99 },   // the fireplace pair, in the left foreground facing the fire
    9504: { p: VNT, ry: 0 }, 9506: { p: VNT, ry: 0 } };                                         // the round tables; the pedestal desk
  var VICT = { realistic: true, id: 'victorian', name: 'EC–6 Victorian Study', finish: victorianFinish, glb: 'interiors-glb/assets/victorian_study.glb', lite: 'interiors-glb/assets/victorian_study_1k.glb', h: 6.5, lit: true, showroom: true,
    offset: [0, -0.2, -5.1], walk: [-8.4, -13.5, 8.4, 3.4], easel: null, far: 600,
    /* v20: each opening is one bay of the west bookcases, inside its uprights (bays: A −5.33…−7.06, B −7.29…−9.04,
       C −9.27…−11.00, D −11.23…−12.98; the front at x −8.36, the back at −8.85): A the rotating bookcase, C the board */
    niches: [[-11.0, 0.03, -7.04, -7.6, 3.02, -5.35], [-8.9, 0.76, -12.96, -7.6, 3.70, -9.29]],
    cut: [ [7.6, 0.02, -4.6, 14, 3.3, -2.6], [7.5, 0.02, VW.z - VW.w / 2 - 0.3, 14, VW.h, VW.z + VW.w / 2 + 0.3]],   // the doorway; the window's opening, through the bookcases and the wall                          // the east bookcase where the study window goes (the Scenic Window stands in front of the bookcase)
    start: VSTART, startV: 10, deskCam: (function () { var a = vdesk(0, 0.95), b = vdesk(0, -0.2); return { pos: [a[0], 1.5, a[1]], look: [b[0], 0.78, b[1]] }; })(),
    dress: { board: dressVicBoard, aquarium: dressAquariumOf(VIC_STYLE), scenicWindow: dressVicWindow, tsqPortal: dressVicDoor },
    /* v1: the round table makes way for the pedestal desk (and its chair); it goes to the west reading corner with its vase */
    /* v2 (after the user's reference): the desk turned to face the room, a buttoned leather chair behind it */
    upgrade: { v: 23, fn: function (L) { if ((L.up | 0) < 14) { VICT.upgrade3.fn(L); vicUp4(L); vicUp5(L); delete L.scenicWindow; delete L.tsqPortal; vicUp6(L); vicUp7(L); } if ((L.up | 0) < 15) vicUp8(L); if ((L.up | 0) < 16) vicUp9(L); vicUp10(L); vicUp11(L); vicUp12(L); vicUp13(L); vicUp14(L); vicUp15(L); } },
    upgrade3: { fn: function (L) {
      var ex = L.extras = L.extras || [];
      /* v3: the west wall is the Scenic Window's now — its library ladder goes to the north wall, beside the fireplace,
         a mirror of the other one (Ladder_North stands at x +3.6) */
      if ((L.up | 0) < 3) ex.forEach(function (e) { if (e.kind === 'glb:victorian:Ladder_West') { e.p = [-3.6, e.p[1] || 0, -12.82]; e.ry = -Math.PI / 2; } });
      if ((L.up | 0) >= 2) return;
      if ((L.up | 0) < 1) ex.forEach(function (e) { if (e.kind === 'glb:victorian:Table_South' || e.kind === 'glb:victorian:Vase_South') { e.p = [e.p[0] - 4.4, e.p[1], e.p[2] + 2.6]; } });
      var d = ex.filter(function (e) { return e.uid === 9601; })[0]; if (d) { d.p = [0, 0, -1.9]; d.ry = Math.PI; } else ex.push({ kind: 'vic-desk', title: '维多利亚书桌', p: [0, 0, -1.9], ry: Math.PI, uid: 9601 });
      var c = ex.filter(function (e) { return e.uid === 9602; })[0]; if (c) { c.kind = 'vic-exec'; c.title = '皮质高背椅'; c.p = [0, 0, -2.78]; c.ry = 0; } else ex.push({ kind: 'vic-exec', title: '皮质高背椅', p: [0, 0, -2.78], ry: 0, uid: 9602 });
      Object.keys(L).forEach(function (k) { var v = L[k]; if (v && v.p && !v.stashed && Math.abs(v.p[0]) < 1.2 && v.p[2] < -0.8 && v.p[2] > -3 && v.p[1] > 0.6 && v.p[1] < 0.9) delete L[k]; });   // things on the old desk go to its new places
    } },
    movable: [
      { node: 'Armchair_NE', name: '扶手椅' }, { node: 'Armchair_NW', name: '扶手椅' }, { node: 'Armchair_SE', name: '扶手椅' }, { node: 'Armchair_SW', name: '扶手椅' },
      { node: 'Table_North', name: '圆桌' }, { node: 'Table_South', name: '圆桌 · 书桌' }, { node: 'Vase_North', name: '花瓶' }, { node: 'Vase_South', name: '花瓶' },
      { node: 'Viola', name: '小提琴' }, { node: 'Rug_Hearth_North', name: '壁炉地毯' }, { node: 'Rug_Reading_South', name: '阅读地毯' },
      { node: 'Ladder_North', name: '图书梯' }, { node: 'Ladder_West', name: '图书梯' }
    ],
    anchors: {
      'desk.left': vdA(0, DY, 0.08, 0), 'desk.right': vdA(0.42, DY, 0.18, 0.2), 'desk.quill': vdA(-0.4, DY, 0.24, -0.3),
      'desk.key': vdA(-0.32, DY, -0.3, 0), 'desk.mochi': vdA(0.68, DY, -0.3, 0.3), 'desk.book': vdA(0.3, DY, -0.3, 0),
      'wall.left': { p: [-7.93, 1.7, -5.1], ry: Math.PI / 2 }, 'wall.right': vnA(0, VY, 0.6),
      'cabinet.top': vnA(-0.5, VY, 0.15), 'cabinet.left': vnA(0.5, VY, 0.15), 'cabinet.right': vnA(0, VY, 0.6),
      'shelf.mid': vnA(-0.45, VY, -0.4), 'sill.left': vnA(0.45, VY, -0.4),
      'corner.window': { p: [4.2, 0, -1.6], ry: -Math.PI / 2 }, 'floor.pack': { p: [-1.1, 0, 0.5], ry: 0.45 }, 'floor.gramo': { p: [-3.6, 0, -4.2], ry: Math.PI / 2 },
      'floor.film': { p: [3.4, 0, -0.4], ry: -Math.PI / 2 }, 'floor.portal': { p: [VDOOR.x, 0, VDOOR.z], ry: -Math.PI / 2 }, 'floor.holo': { p: [-6.3, 0, 0.9], ry: Math.PI / 2 },
      'floor.window': { p: [VW.x, 0, VW.z], ry: -Math.PI / 2, w: VW.w, h: VW.h }
    },
    credit: 'Victorian Study — Fox Dev assets, with the author\u2019s permission' };

  /* ───────── Outdoor offices (2026-11-14): argon's four painted 3D landscapes (outdoor-workspace) as places to work ─────────
     Each is argon's scene exactly as made — no stitching — seen from its own projection point (fitted from the mesh's UVs:
     the picture is what a camera there saw). The whole scene is scaled by K about your eye, which changes nothing you see
     from there but brings its painted ground to a few metres ahead: things can stand in it. The lens is never wider than
     the painting and the look never goes past its edges (room.view); you stand on a small spot (the parallax the
     painting holds). The Alpine Meadow: one stone at the bottom of the view; the Royal Garden: afternoon tea on the lawn;
     Lofoten and Plitvice: a terrace. Every other thing of the room waits in the backpack there. */
  var D2R = Math.PI / 180, OUT_EYE = [0, 1.5, 1.0];
  var OUT_HIDE = ['aquarium', 'backpack', 'bookstand', 'carkey', 'carmodel', 'gramophone', 'holoDesk', 'medals', 'mochi', 'projector16', 'tsqPortal', 'album', 'board', 'ornament', 'planner', 'projector', 'typewriter', 'scenicWindow'];
  function stoneTex(kind) {
    var c = document.createElement('canvas'); c.width = c.height = 512; var x = c.getContext('2d'), i, j;
    if (kind === 'flags') {                                               // irregular flagstones in warm grey
      x.fillStyle = '#8f877b'; x.fillRect(0, 0, 512, 512);
      for (j = 0; j < 4; j++) for (i = 0; i < 5; i++) {
        var w = 128, ox = (j % 2) * 64, px = i * w + ox - 64 + (Math.random() - 0.5) * 10, py = j * 128 + (Math.random() - 0.5) * 8, sh = 150 + Math.random() * 40;
        x.fillStyle = 'rgb(' + (sh + 18 | 0) + ',' + (sh + 10 | 0) + ',' + (sh - 4 | 0) + ')'; x.beginPath();
        x.moveTo(px + 6, py + 6); x.lineTo(px + w - 6 + Math.random() * 4, py + 5); x.lineTo(px + w - 5, py + 122); x.lineTo(px + 5, py + 121 + Math.random() * 3); x.closePath(); x.fill();
      }
    } else if (kind === 'boards') {                                       // weathered timber deck boards
      x.fillStyle = '#5e4a38'; x.fillRect(0, 0, 512, 512);
      for (i = 0; i < 8; i++) { var sh2 = 110 + Math.random() * 40; x.fillStyle = 'rgb(' + (sh2 + 20 | 0) + ',' + (sh2 | 0) + ',' + (sh2 - 22 | 0) + ')'; x.fillRect(i * 64 + 2, 0, 60, 512);
        for (j = 0; j < 30; j++) { x.strokeStyle = 'rgba(40,28,18,' + (0.08 + Math.random() * 0.12) + ')'; x.beginPath(); var gx = i * 64 + 4 + Math.random() * 56; x.moveTo(gx, 0); x.lineTo(gx + (Math.random() - 0.5) * 6, 512); x.stroke(); } }
    } else { x.fillStyle = '#c9c2b4'; x.fillRect(0, 0, 512, 512); }
    var im = x.getImageData(0, 0, 512, 512), D = im.data;
    for (i = 0; i < D.length; i += 4) { var n = (Math.random() - 0.5) * 22; D[i] += n; D[i + 1] += n; D[i + 2] += n; }
    x.putImageData(im, 0, 0);
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  }
  /* a terrace you look out from: a deck at your feet, raised, a railing along the front and the sides */
  function outTerrace(holder, style, disp, Z0, Z1) {
    var stone = style === 'stone', TX = 2.8, TZ0 = Z0, TZ1 = Z1;
    var topT = stoneTex(stone ? 'flags' : 'boards'); topT.repeat.set(stone ? 2.4 : 3, stone ? 2.4 : 3); disp.push(topT);
    var sideT = stoneTex(stone ? 'dressed' : 'boards'); sideT.repeat.set(2, 1); disp.push(sideT);
    var topM = new THREE.MeshStandardMaterial({ map: topT, roughness: 0.9 }), sideM = new THREE.MeshStandardMaterial({ map: sideT, roughness: 0.9, color: lin(stone ? 0xb8ae9e : 0xb0a090) });
    var railM = new THREE.MeshStandardMaterial({ map: sideT, roughness: 0.8, color: lin(stone ? 0xf2ece2 : 0xe8dccb) }); disp.push(topM, sideM, railM);
    function bx(m, x, y, z, w, h, d) { var k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; holder.add(k); return k; }
    var deck = new THREE.Mesh(new THREE.BoxGeometry(TX * 2, 0.24, TZ1 - TZ0), [sideM, sideM, topM, sideM, sideM, sideM]); deck.position.set(0, -0.12, (TZ0 + TZ1) / 2); deck.receiveShadow = true; holder.add(deck);
    bx(sideM, 0, -4.2, (TZ0 + TZ1) / 2, TX * 2 - 0.1, 8.0, TZ1 - TZ0 - 0.1);                      // what it stands on, going down out of sight
    var glassM = new THREE.MeshStandardMaterial({ color: 0xeaf4f8, transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.1, depthWrite: false }); disp.push(glassM);
    function rail(x0, z0, x1, z1, front) {
      var L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0);
      if (front) {                                                      // the side you look out over: clear glass, one slim rail, nothing in the view
        bx(glassM, (x0 + x1) / 2, 0.19, (z0 + z1) / 2, 0.02, 0.3, L).rotation.y = a;             // low: its rail stays down at the bottom of the view
        bx(railM, (x0 + x1) / 2, 0.36, (z0 + z1) / 2, 0.06, 0.035, L + 0.04).rotation.y = a;
        bx(railM, (x0 + x1) / 2, 0.04, (z0 + z1) / 2, 0.08, 0.06, L).rotation.y = a;
        return;
      }
      if (stone) {
        var n = Math.floor(L / 0.24), balG = new THREE.LatheGeometry([[0, 0], [0.065, 0], [0.065, 0.06], [0.042, 0.1], [0.038, 0.2], [0.07, 0.4], [0.038, 0.58], [0.048, 0.64], [0.07, 0.68], [0.07, 0.72], [0, 0.72]].map(function (q) { return new THREE.Vector2(q[0], q[1]); }), 14); disp.push(balG);
        bx(railM, (x0 + x1) / 2, 0.05, (z0 + z1) / 2, 0.22, 0.1, L).rotation.y = a; bx(railM, (x0 + x1) / 2, 0.86, (z0 + z1) / 2, 0.28, 0.09, L + 0.08).rotation.y = a;
        var IM = new THREE.InstancedMesh(balG, railM, n), M4 = new THREE.Matrix4();
        for (var i = 0; i < n; i++) { var k = (i + 0.5) / n; M4.makeTranslation(x0 + (x1 - x0) * k, 0.1, z0 + (z1 - z0) * k); IM.setMatrixAt(i, M4); }
        IM.castShadow = true; holder.add(IM);
      } else {
        bx(railM, (x0 + x1) / 2, 0.98, (z0 + z1) / 2, 0.12, 0.05, L + 0.1).rotation.y = a;              // the handrail
        [0.36, 0.66].forEach(function (y) { bx(railM, (x0 + x1) / 2, y, (z0 + z1) / 2, 0.04, 0.08, L).rotation.y = a; });
        for (var p = 0; p <= Math.ceil(L / 1.2); p++) { var kk = p / Math.ceil(L / 1.2); bx(railM, x0 + (x1 - x0) * kk, 0.5, z0 + (z1 - z0) * kk, 0.09, 1.0, 0.09); }
      }
    }
    rail(-TX + 0.12, TZ0 + 0.12, TX - 0.12, TZ0 + 0.12, true); rail(-TX + 0.12, TZ0 + 0.12, -TX + 0.12, TZ1 - 0.2); rail(TX - 0.12, TZ0 + 0.12, TX - 0.12, TZ1 - 0.2);
    if (stone) [[-TX + 0.12, TZ1 - 0.2], [TX - 0.12, TZ1 - 0.2]].forEach(function (q) {   // the urns at the back corners, out of the view
      bx(railM, q[0], 0.48, q[1], 0.32, 0.96, 0.32); bx(sideM, q[0], 0.99, q[1], 0.38, 0.06, 0.38);
      var urn = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.11, 0], [0.13, 0.05], [0.08, 0.1], [0.15, 0.22], [0.17, 0.3], [0, 0.3]].map(function (v) { return new THREE.Vector2(v[0], v[1]); }), 16), railM); urn.position.set(q[0], 1.02, q[1]); holder.add(urn);
      var red = new THREE.MeshLambertMaterial({ color: lin(0xd0302a) }), leaf = new THREE.MeshLambertMaterial({ color: lin(0x2f6a2a) }); disp.push(red, leaf);
      for (var f = 0; f < 9; f++) { var b2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05 + Math.random() * 0.03, 0), f % 3 ? red : leaf); var a2 = Math.random() * 6.3, r2 = Math.random() * 0.12; b2.position.set(q[0] + Math.cos(a2) * r2, 1.36 + Math.random() * 0.08, q[1] + Math.sin(a2) * r2); holder.add(b2); }
    });
  }
  /* a round stone dais in the garden for the tea table: a carved rim, its sides going down out of sight */
  function outDais(holder, disp, d) {
    var t = stoneTex('flags'); t.repeat.set(2, 2); var s2 = stoneTex('dressed'); s2.repeat.set(4, 1); disp.push(t, s2);
    var topM = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), sideM = new THREE.MeshStandardMaterial({ map: s2, roughness: 0.9, color: lin(0xd8d0c2) }); disp.push(topM, sideM);
    var top = new THREE.Mesh(new THREE.CylinderGeometry(d.r, d.r, 0.1, 64), [sideM, topM, sideM]); top.position.set(d.x, -0.05, d.z); top.receiveShadow = true; holder.add(top);
    var rim = new THREE.Mesh(new THREE.TorusGeometry(d.r, 0.06, 8, 64), sideM); rim.rotation.x = Math.PI / 2; rim.position.set(d.x, 0.0, d.z); holder.add(rim);
    var sides = new THREE.Mesh(new THREE.CylinderGeometry(d.r - 0.05, d.r + 0.6, 9, 64, 1, true), sideM); sides.position.set(d.x, -4.6, d.z); holder.add(sides);
    disp.push(top.geometry, rim.geometry, sides.geometry);
  }
  function outdoorEnv(o) {
    var HERO = [0, o.hero[0], o.hero[1]], K = o.k || 1, EYE = OUT_EYE, dir = 'scenic-environments/outdoor/' + o.scene + '/';
    /* argon's own walking range (x ±3.2, z 18…28.5 in the scene), 1:1 around the eye */
    var WZ0 = EYE[2] + (18 - HERO[2]) * K, WZ1 = EYE[2] + Math.min(28.5 - HERO[2], 2.5) * K, WX = 3.0 * K;
    function R(xs, ys, zs) { return [EYE[0] + K * (xs - HERO[0]), EYE[1] + K * (ys - HERO[1]), EYE[2] + K * (zs - HERO[2])]; }
    /* the painting's extent from the eye (yaw / pitch, radians): first from the fitted lens, then from the mesh itself */
    var ext = { y0: -o.half[0], y1: o.half[0], p0: o.pc - o.half[1], p1: o.pc + o.half[1] };
    var view = {
      fov: function (a) { var tY = Math.tan((ext.y1 - ext.y0) / 2), tP = Math.tan((ext.p1 - ext.p0) / 2); return 2 * Math.atan(Math.min(tP * 0.94, tY * 0.94 / Math.max(0.3, a))) / D2R; },
      clamp: function (a, f) { var hv = f * D2R / 2, hh = Math.atan(Math.tan(hv) * a), yc = (ext.y0 + ext.y1) / 2, pc = (ext.p0 + ext.p1) / 2;
        var Y = Math.max(0, (ext.y1 - ext.y0) / 2 - hh) * 0.96, Pm = Math.max(0, (ext.p1 - ext.p0) / 2 - hv) * 0.96; return { y0: yc - Y, y1: yc + Y, p0: pc - Pm, p1: pc + Pm }; } };
    function finish(ctx) {
      var holder = ctx.holder, model = ctx.model, scene = ctx.scene, disp = [];
      model.scale.setScalar(K); model.position.fromArray(R(0, 0, 0)); model.updateMatrixWorld(true);
      var tex = new THREE.TextureLoader().load(siteBase() + dir + 'albedo.jpg'); tex.flipY = false; tex.anisotropy = 8; disp.push(tex);
      var U = { uMap: { value: tex }, uT: { value: 0 } };
      var stageM = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform sampler2D uMap; varying vec2 vUv; void main(){ vec2 m = clamp(1.0 - abs(1.0 - abs(vUv)), 0.001, 0.999); gl_FragColor = vec4(texture2D(uMap, m).rgb, 1.0); }' });
      disp.push(stageM);
      /* the extent of the picture itself (the core, not the mirrored overscan), measured from the eye */
      var e = { y0: 9, y1: -9, p0: 9, p1: -9 }, V = new THREE.Vector3();
      model.traverse(function (m) {
        if (!m.isMesh) return; m.material = stageM; m.frustumCulled = false; m.castShadow = m.receiveShadow = false;
        var P = m.geometry.attributes.position, UV = m.geometry.attributes.uv; if (!UV) return;
        for (var i = 0; i < P.count; i += 7) { var u = UV.getX(i), v = UV.getY(i); if (u < 0.02 || u > 0.98 || v < 0.02 || v > 0.98) continue;
          V.set(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(m.matrixWorld).sub(new THREE.Vector3().fromArray(EYE));
          var yw = Math.atan2(-V.x, -V.z), pt = Math.atan2(V.y, Math.hypot(V.x, V.z)); if (yw < e.y0) e.y0 = yw; if (yw > e.y1) e.y1 = yw; if (pt < e.p0) e.p0 = pt; if (pt > e.p1) e.p1 = pt; }
      });
      if (e.y1 > e.y0 && e.p1 > e.p0) { var sy = (e.y1 - e.y0) * 0.03, sp = (e.p1 - e.p0) * 0.03; ext.y0 = e.y0 + sy; ext.y1 = e.y1 - sy; ext.p0 = e.p0 + sp; ext.p1 = e.p1 - sp; }
      var skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
        vertexShader: 'varying vec3 vD; void main(){ vD = normalize((modelMatrix * vec4(position,1.0)).xyz - cameraPosition); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position,1.0); }',
        uniforms: { uHor: { value: new THREE.Color(0.78, 0.89, 0.97) }, uTop: { value: new THREE.Color(0.33, 0.58, 0.86) } },
        fragmentShader: 'uniform vec3 uHor; uniform vec3 uTop; varying vec3 vD; void main(){ float y = clamp(vD.y, 0.0, 1.0); gl_FragColor = vec4(mix(uHor, uTop, pow(y, 0.7)), 1.0); }' });
      var sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 16), skyM); sky.renderOrder = -20; holder.add(sky); disp.push(skyM, sky.geometry);
      var img = new Image(); img.crossOrigin = 'anonymous'; img.onload = function () {
        try { var c = document.createElement('canvas'); c.width = 64; c.height = 64; var x = c.getContext('2d'); x.drawImage(img, 0, 0, img.width, img.height * 0.06, 0, 0, 64, 64);
          var d = x.getImageData(0, 0, 64, 64).data, r = 0, gg = 0, b = 0, n = 0; for (var i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; }
          skyM.uniforms.uHor.value.setRGB(r / n / 255, gg / n / 255, b / n / 255); skyM.uniforms.uTop.value.setRGB(r / n / 255 * 0.72, gg / n / 255 * 0.82, Math.min(1, b / n / 255 * 1.02)); } catch (er) {} };
      img.src = siteBase() + dir + 'albedo.jpg';
      if (o.terrace) outTerrace(holder, o.terrace, disp, o.deck[0], o.deck[1]);
      if (o.dais) outDais(holder, disp, o.dais);
      var sunL = holder.children.filter(function (q) { return q.isDirectionalLight; })[0];
      if (sunL) { sunL.position.set(-4, 7, 5); sunL.target.position.set(0, 0.5, -1.5); sunL.intensity = 1.05; var sc = sunL.shadow.camera; sc.left = -5; sc.right = 5; sc.top = 5; sc.bottom = -5; sc.far = 20; sc.updateProjectionMatrix(); }
      if (ctx.hemi) { ctx.hemi.color.set(0xeaf3ff); ctx.hemi.groundColor.set(0x6d7a4c); ctx.hemi.intensity = 0.95; }
      scene.background = new THREE.Color(0xbcd8ee);
      return { tick: function (t) { U.uT.value = t; }, dispose: function () { disp.forEach(function (d) { try { d.dispose(); } catch (er) {} }); } };
    }
    var base = o.base, items = o.items.map(function (q) { return { kind: q[0], title: q[1], p: [base[0] + q[2], base[1] + q[3], base[2] + q[4]], ry: q[5] || 0, uid: q[6] }; });
    var lo = Math.min.apply(null, items.map(function (i) { return i.uid; })), hi = Math.max.apply(null, items.map(function (i) { return i.uid; }));
    var q0 = o.quill || [0.34, base[1] + o.top, base[2] - 0.12];
    var def = { id: o.id, name: o.name, glb: dir + 'scene_mesh.glb', h: 6, showroom: true, far: 900, bg: 0xbcd8ee,
      offset: R(0, 0, 0), walk: o.deck ? [-2.4, o.deck[0] + 0.4, 2.4, o.deck[1] - 0.4] : [-WX, WZ0, WX, WZ1], view: view,   // a terrace: you walk on it
      start: { pos: EYE.slice(), yaw: 0, pitch: o.pitch || -0.12 }, startV: o.startV || 1,
      deskCam: { pos: EYE.slice(), look: [0, base[1] + o.top, base[2] - 0.3] },
      anchors: { 'desk.quill': { p: q0, ry: -0.3 } },
      layout: { extras: JSON.parse(JSON.stringify(items)) },
      upgrade: { v: o.upV || 1, fn: function (L) {
        L.extras = (L.extras || []).filter(function (e) { return e.uid < lo || e.uid > hi; }).concat(JSON.parse(JSON.stringify(items)));
        OUT_HIDE.forEach(function (id) { L[id] = { stashed: true }; });
      } },
      credit: o.credit + ' — painted 3D stage by argon (Minest Painterly 3D)', finish: finish };
    SR.register({ id: o.id, name: o.name, zh: o.zh, icon: o.icon, build: makeEnv(def) });
  }
  /* Alpine Meadow: the projection point (0, 6.5, 27) → (0, 4, −30), 41°. One flat-topped stone close in front, only its top
     at the bottom of the view; the MacBook, the cup, the notebook and the quill on it. */
  outdoorEnv({ id: 'meadow-office', name: 'Alpine Meadow · Outdoor Office', zh: '高山草甸 · 户外办公', icon: '⛰', scene: 'alpine-meadow', credit: 'Alpine Meadow',
    hero: [6.5, 27], half: [Math.atan(Math.tan(20.5 * D2R) * 1.49883), 20.5 * D2R], pc: Math.atan2(4 - 6.5, 57),
    base: [0, 0.83, -1.2], top: 0, pitch: -0.14, upV: 7, startV: 7,
    items: [['out-rock-tall', '平顶大石', 0, -0.83 - 6, 0, 0, 9801], ['out-macbook', 'MacBook', 0, 0, 0.04, 0, 9804], ['out-coffee', '咖啡杯', 0.42, 0, 0.2, 0.4, 9805], ['out-notebook', '皮面笔记本', -0.42, 0, 0.12, -0.25, 9806]],
    quill: [0.32, 0.83, -1.36] });
  /* the Royal Garden (Hampton Court): its own hero view (0, 5.5, 26) → (0, 4.2, −30) — its UVs are not one camera's, so the
     eye stands where argon looks from. Afternoon tea on the lawn: a white wrought-iron table with a lace cloth, two chairs,
     a three-tier stand, the teapot, two cups, roses — and the MacBook. */
  outdoorEnv({ id: 'garden-tea', name: 'Royal Garden · Afternoon Tea', zh: '皇家花园 · 下午茶', icon: '🫖', scene: 'royal-garden', credit: 'Royal Garden',
    hero: [5.5, 26], half: [Math.atan(Math.tan(18 * D2R) * 1.50147), 18 * D2R], pc: Math.atan2(4.2 - 5.5, 56),
    dais: { x: 0, z: -1.6, r: 2.0 }, base: [0, 0, -1.6], top: 0.74, pitch: -0.16, upV: 2, startV: 2,
    items: [['tea-table', '白铁艺茶桌', 0, 0, 0, 0, 9821], ['tea-chair', '白铁艺花园椅', -0.72, 0, 0.05, Math.PI / 2 - 0.25, 9822], ['tea-chair', '白铁艺花园椅', 0.72, 0, 0.05, -Math.PI / 2 + 0.25, 9823],
      ['tea-stand', '三层点心架', -0.12, 0.74, -0.12, 0, 9824], ['tea-pot', '骨瓷茶壶', 0.2, 0.74, -0.14, -0.6, 9825], ['tea-cup', '茶杯', -0.22, 0.74, 0.2, 0.3, 9826], ['tea-cup', '茶杯', 0.24, 0.74, 0.16, -0.2, 9827],
      ['tea-roses', '玫瑰小花瓶', 0.06, 0.74, -0.28, 0, 9828], ['out-macbook', 'MacBook', 0.02, 0.742, 0.17, 0, 9829]] });
  /* Lofoten (0, 6.5, 26) → (0, 4, −30), 40°, and Plitvice (0, 6.5, 27) → (0, 4, −30), 39°: a terrace, a table and a chair */
  outdoorEnv({ id: 'lofoten-terrace', name: 'Lofoten Fjord · Terrace', zh: '罗弗敦峡湾 · 露台', icon: '🏔', scene: 'lofoten-islands', credit: 'Lofoten Islands', terrace: 'timber',
    hero: [6.5, 26], half: [Math.atan(Math.tan(20 * D2R) * 1.77778), 20 * D2R], pc: Math.atan2(4 - 6.5, 56),
    deck: [-1.75, 3.8], base: [0, 0, -0.9], top: 0.75, pitch: -0.12, upV: 4, startV: 4,
    items: [['out-wood-table', '北欧木桌', 0, 0, 0, 0, 9841], ['out-wood-chair', '北欧木椅', 0, 0, 0.62, Math.PI, 9842], ['out-macbook', 'MacBook', 0, 0.75, 0.05, 0, 9843],
      ['out-coffee', '咖啡杯', 0.42, 0.75, 0.12, 0.4, 9844], ['out-notebook', '皮面笔记本', -0.4, 0.75, 0.05, -0.2, 9845]] });
  outdoorEnv({ id: 'plitvice-terrace', name: 'Plitvice Lakes · Terrace', zh: '十六湖瀑布森林 · 露台', icon: '💧', scene: 'plitvice-lakes', credit: 'Plitvice Lakes', terrace: 'stone',
    hero: [6.5, 27], half: [Math.atan(Math.tan(19.5 * D2R) * 1.79335), 19.5 * D2R], pc: Math.atan2(4 - 6.5, 57),
    deck: [-1.75, 3.8], base: [0, 0, -0.9], top: 0.75, pitch: -0.12, upV: 4, startV: 4,
    items: [['out-wood-table', '木桌', 0, 0, 0, 0, 9861], ['out-wood-chair', '木椅', 0, 0, 0.62, Math.PI, 9862], ['out-macbook', 'MacBook', 0, 0.75, 0.05, 0, 9863],
      ['out-coffee', '咖啡杯', 0.42, 0.75, 0.12, 0.4, 9864], ['out-notebook', '皮面笔记本', -0.4, 0.75, 0.05, -0.2, 9865]] });
  /* a stage point (ys, zs) of a scene seen from (hy, hz) and scaled by k about the eye, in the room */
  function R0(hy, hz, k, ys, zs) { return [0, OUT_EYE[1] + k * (ys - hy), OUT_EYE[2] + k * (zs - hz)]; }
  /* ───────── living pictures (2026-11-14) ─────────
     What makes a headset's environment feel like a place, for the picture-built outdoor scenes: the water in the picture
     ripples and glints, the sky has stars in the dark, windows light up, and each scene has a light and a dark (the
     room's 光线 setting), going from one to the other slowly. liveBackM is the picture's material; liveSkyM a sky dome
     that darkens with it; liveTime keeps the hour; nightLights dims a scene's sky and sun. */
  var NOISE_GLSL = 'float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }';
  var NIGHT_GLSL = 'vec3 nightOf(vec3 c){ return pow(c, vec3(1.25)) * vec3(0.10, 0.17, 0.34) + vec3(0.004, 0.008, 0.02); }';
  /* o: tex, IW, IH, HY; alpha / water / sky / lights: GLSL expressions over u, px, row (and c0 for water; c, lum for sky and lights); extra: GLSL statements on c; K, G: ripple and glint strength */
  function liveBackM(o) {
    var U = { uMap: { value: o.tex }, uT: { value: 0 }, uN: { value: 0 } }, IWf = o.IW + '.0', IHf = o.IH + '.0', HYf = o.HY.toFixed(1);
    var fs = ['uniform sampler2D uMap; uniform float uT; uniform float uN; varying vec2 vUv;', NOISE_GLSL, NIGHT_GLSL,
      'void main(){ float u = vUv.x, px = vUv.x * ' + IWf + ', row = (1.0 - vUv.y) * ' + IHf + '; vec2 uv = vUv; float w = 0.0, ph = 0.0;',
      o.water ? '  { vec3 c0 = texture2D(uMap, vUv).rgb; w = ' + o.water + '; float d = clamp((row - ' + HYf + ') / ' + (o.IH - o.HY).toFixed(1) + ', 0.0, 1.0);' +
        ' ph = 30.0 * log(d + 0.03) - uT * 0.8 + 6.0 * vn(vec2(u * 26.0, d * 9.0 + uT * 0.05)) + 3.0 * vn(vec2(u * 71.0 - uT * 0.03, d * 30.0));' +
        ' float amp = w * (0.0004 + 0.0026 * d) * ' + (o.K == null ? 1 : o.K).toFixed(2) + '; uv += vec2(cos(ph * 1.3 + u * 70.0) * amp * 0.5, sin(ph) * amp); }' : '',
      '  vec3 c = texture2D(uMap, uv).rgb;',
      o.water ? '  c += w * ' + (o.G == null ? 0.03 : o.G).toFixed(3) + ' * smoothstep(0.8, 1.0, sin(ph * 2.0 + u * 130.0)) * vn(vec2(u * 60.0 + uT * 0.1, row * 0.05));' : '',
      o.extra || '',
      '  float lum = dot(c, vec3(0.3, 0.59, 0.11)); vec3 nc = nightOf(c);',
      '  float sky = ' + (o.sky || '0.0') + ';',
      '  float s0 = h(floor(vec2(u * ' + (o.IW * 0.29).toFixed(1) + ', row * 0.55))); nc += vec3(0.9, 0.95, 1.0) * step(0.9965, s0) * (0.55 + 0.45 * sin(uT * (1.5 + s0 * 40.0) + s0 * 90.0)) * sky;',
      o.lights ? '  { float l0 = h(floor(vec2(u * ' + (o.IW / 5).toFixed(1) + ', row * 0.25))); nc += vec3(1.0, 0.72, 0.36) * step(' + (o.LT || 0.93).toFixed(3) + ', l0) * (0.8 + 0.2 * sin(uT * (0.5 + l0 * 3.0) + l0 * 50.0)) * (' + o.lights + '); }' : '',
      '  gl_FragColor = vec4(mix(c, nc, uN), ' + (o.alpha || '1.0') + '); }'].join('\n');
    return new THREE.ShaderMaterial({ uniforms: U, transparent: !!o.alpha, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: fs });
  }
  function liveSkyM(top) {
    return new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uC: { value: new THREE.Color(0.2, 0.5, 0.88) }, uLow: { value: new THREE.Color(0.55, 0.76, 0.93) }, uN: { value: 0 }, uT: { value: 0 } },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize((modelMatrix * vec4(position,1.0)).xyz - cameraPosition); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position,1.0); }',
      fragmentShader: ['uniform vec3 uC; uniform vec3 uLow; uniform float uN; uniform float uT; varying vec3 vD;', NOISE_GLSL,
        'void main(){ vec3 c = mix(uLow, uC, smoothstep(0.0, ' + top.toFixed(2) + ', vD.y)); vec3 n = mix(vec3(0.03, 0.05, 0.11), vec3(0.008, 0.014, 0.04), smoothstep(0.0, 0.6, vD.y));',
        '  float s0 = h(floor(vec2(atan(vD.x, -vD.z) * 150.0, asin(clamp(vD.y, -1.0, 1.0)) * 150.0))); n += vec3(0.9, 0.95, 1.0) * step(0.992, s0) * (0.55 + 0.45 * sin(uT * (1.5 + s0 * 40.0) + s0 * 90.0)) * step(0.02, vD.y);',
        '  gl_FragColor = vec4(mix(c, n, uN), 1.0); }'].join('\n') });
  }
  function liveTime(shade) {
    var nT = 0, nV = -1;
    function tod(m) { if (m === 'night') return 1; if (m === 'dusk') return 0.5; if (m === 'day') return 0; var hr = new Date().getHours() + new Date().getMinutes() / 60; return hr < 5.5 || hr >= 20.5 ? 1 : hr < 6.5 ? (6.5 - hr) : hr >= 19 ? (hr - 19) / 1.5 : 0; }
    return { set: function (m) { nT = tod(m || 'auto'); if (nV < 0) { nV = nT; shade(nV); } },
      step: function () { if (nV < 0) { nV = nT; shade(nV); } else if (Math.abs(nV - nT) > 0.002) { nV += Math.max(-0.006, Math.min(0.006, nT - nV)); shade(nV); } return nV; } };
  }
  function nightLights(hemi, sun) {
    var h0 = hemi.intensity, s0 = sun.intensity, hc = hemi.color.clone(), sc = sun.color.clone(), hn = new THREE.Color(0x5a78b8), sn = new THREE.Color(0x9ab4ff);
    return function (n) { hemi.intensity = h0 * (1 - 0.72 * n); hemi.color.copy(hc).lerp(hn, n); sun.intensity = s0 * (1 - 0.86 * n); sun.color.copy(sc).lerp(sn, n); };
  }
  /* ───────── Lake Bled · the lakeside deck (2026-11-14, after the user's picture) ─────────
     A timber boardwalk along the shore in the morning mist: the corner of a cabin on the left (a post, the eave, glass),
     lounge chairs with cushions looking out over the water, a round side table with the MacBook, a cup and the quill.
     The far view is the picture's own upper part (mountains, forest, the island and its church, the mist) on a wide arc
     far away; the water is real geometry and mirrors that view; a pletna drifts across. The lens and the look stay inside
     the picture (room.view). Everything else of the room waits in the backpack. */
  (function () {
    var IMG = 'scenic-environments/outdoor/bled-deck/backdrop.jpg', IW = 1408, IH = 768, X0 = 118, HY = 322, ARC = 96 * D2R, PPR = (IW - X0) / ARC, TOP = HY / PPR;
    var E0 = [3.6, 1.0], E1 = [-6.5, -14], EL = Math.hypot(E1[0] - E0[0], E1[1] - E0[1]), AL = [(E1[0] - E0[0]) / EL, (E1[1] - E0[1]) / EL], NW = [-AL[1], AL[0]];   // the deck's edge, along it, towards the water
    if (NW[0] < 0) NW = [-NW[0], -NW[1]];
    function onDeck(s, off) { return [E0[0] + AL[0] * s - NW[0] * off, E0[1] + AL[1] * s - NW[1] * off]; }
    var FACE = Math.atan2(NW[0], NW[1]);                                // a chair's ry so it looks at the water
    var T1 = onDeck(3.3, 0.95), ITEMS = [
      { kind: 'deck-lounge', title: '湖畔休闲椅', p: onDeck(2.0, 1.1), ry: FACE - 0.25, uid: 9881 }, { kind: 'deck-lounge', title: '湖畔休闲椅', p: onDeck(4.6, 1.05), ry: FACE + 0.2, uid: 9882 },
      { kind: 'deck-table', title: '小圆桌', p: T1, ry: 0, uid: 9883 },
      { kind: 'deck-lounge', title: '湖畔休闲椅', p: onDeck(8.5, 1.05), ry: FACE - 0.1, uid: 9884 }, { kind: 'deck-lounge', title: '湖畔休闲椅', p: onDeck(10.2, 1.05), ry: FACE + 0.35, uid: 9885 },
      { kind: 'deck-table', title: '小圆桌', p: onDeck(9.35, 0.9), ry: 0, uid: 9886 }, { kind: 'deck-lounge', title: '湖畔休闲椅', p: onDeck(12.4, 2.4), ry: FACE - 0.9, uid: 9887 }
    ].map(function (q) { return { kind: q.kind, title: q.title, p: [q.p[0], 0, q.p[1]], ry: q.ry, uid: q.uid }; }).concat([
      { kind: 'out-macbook', title: 'MacBook', p: [T1[0] - 0.05, 0.5, T1[1] + 0.03], ry: Math.atan2(-T1[0], 1.0 - T1[1]), uid: 9888 },
      { kind: 'out-coffee', title: '咖啡杯', p: [T1[0] + 0.24, 0.5, T1[1] + 0.13], ry: 0.5, uid: 9889 }]);
    var ext = { y: ARC / 2 * 0.97, top: TOP * 0.97 };
    var view = {
      fov: function (a) { return 2 * Math.atan(Math.min(Math.tan(25 * D2R), Math.tan(34 * D2R) / Math.max(0.3, a))) / D2R; },
      clamp: function (a, f) { var hv = f * D2R / 2, hh = Math.atan(Math.tan(hv) * a); return { y0: -Math.max(0, ext.y - hh), y1: Math.max(0, ext.y - hh), p0: -0.6, p1: Math.max(-0.5, ext.top - hv) }; } };
    function build(scene) {
      var holder = new THREE.Group(); holder.name = 'env-bled-deck'; scene.add(holder);
      var g = new THREE.Group(); holder.add(g); var disp = [], EYE = [0, 1.5, 1.0];
      PT.theme(null);
      var tex = new THREE.TextureLoader().load(siteBase() + IMG); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8; tex.minFilter = THREE.LinearFilter; disp.push(tex);
      /* the far view: the picture above its waterline, on an arc round where you stand; the cabin's eave in its corner and its edges fade into the sky */
      var RB = 520, NA = 96, NE = 24, bg = new THREE.BufferGeometry(), bp = [], bu = [], bi = [], i, j;
      for (j = 0; j <= NE; j++) for (i = 0; i <= NA; i++) {
        var az = (i / NA - 0.5) * ARC, el = -0.012 + (TOP + 0.012) * j / NE;
        bp.push(EYE[0] + Math.sin(az) * RB, EYE[1] + Math.tan(el) * RB, EYE[2] - Math.cos(az) * RB);
        bu.push((X0 + (i / NA) * (IW - X0)) / IW, 1 - (HY - el * PPR) / IH);
      }
      for (j = 0; j < NE; j++) for (i = 0; i < NA; i++) { var a0 = j * (NA + 1) + i; bi.push(a0, a0 + 1, a0 + NA + 1, a0 + 1, a0 + NA + 2, a0 + NA + 1); }
      bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); bg.setIndex(bi); disp.push(bg);
      var backM = new THREE.ShaderMaterial({ uniforms: { uMap: { value: tex } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: ['uniform sampler2D uMap; varying vec2 vUv;',
          'void main(){ vec3 c = texture2D(uMap, vUv).rgb; float px = vUv.x * ' + IW + '.0, row = (1.0 - vUv.y) * ' + IH + '.0;',
          '  float a = smoothstep(0.0, 34.0, row) * smoothstep(' + X0 + '.0, ' + (X0 + 40) + '.0, px) * smoothstep(' + IW + '.0, ' + (IW - 40) + '.0, px);',
          '  if (px < 330.0) a *= smoothstep(0.0, 16.0, row - 140.0 * (1.0 - (px - ' + X0 + '.0) / 205.0));',      // the photo's own eave, top left
          '  gl_FragColor = vec4(c, a); }'].join('\n') });
      disp.push(backM);
      var back = new THREE.Mesh(bg, backM); back.frustumCulled = false; back.renderOrder = -10; holder.add(back);
      /* the sky: the picture's own pale morning blue (read off its top), a little deeper overhead */
      var skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uC: { value: new THREE.Color(0.66, 0.77, 0.88) }, uMist: { value: new THREE.Color(0.83, 0.87, 0.9) } },
        vertexShader: 'varying vec3 vD; void main(){ vD = normalize((modelMatrix * vec4(position,1.0)).xyz - cameraPosition); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform vec3 uC; uniform vec3 uMist; varying vec3 vD; void main(){ float y = vD.y; vec3 c = mix(uC, uC * vec3(0.78, 0.87, 1.0), smoothstep(0.4, 1.0, y)); c = mix(uMist, c, smoothstep(-0.02, 0.2, y)); gl_FragColor = vec4(c, 1.0); }' });
      var sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), skyM); sky.renderOrder = -20; holder.add(sky); disp.push(skyM, sky.geometry);
      var waterU = { uMap: { value: tex }, uT: { value: 0 }, uMist: { value: new THREE.Color(0.83, 0.87, 0.9) }, uEye: { value: new THREE.Vector3().fromArray(EYE) } };
      var img = new Image(); img.crossOrigin = 'anonymous'; img.onload = function () {
        try { var c = document.createElement('canvas'); c.width = 64; c.height = 64; var x = c.getContext('2d');
          function avg(sx, sy, sw, sh) { x.drawImage(img, sx, sy, sw, sh, 0, 0, 64, 64); var d = x.getImageData(0, 0, 64, 64).data, r = 0, gg = 0, b = 0, n = 0; for (var k = 0; k < d.length; k += 4) { r += d[k]; gg += d[k + 1]; b += d[k + 2]; n++; } return [r / n / 255, gg / n / 255, b / n / 255]; }
          var s0 = avg(500, 0, 900, 30), m0 = avg(900, 300, 500, 26);
          skyM.uniforms.uC.value.setRGB(s0[0], s0[1], s0[2]); skyM.uniforms.uMist.value.setRGB(m0[0], m0[1], m0[2]); waterU.uMist.value.setRGB(m0[0], m0[1], m0[2]); } catch (er) {} };
      img.src = siteBase() + IMG;
      /* the lake: it mirrors the far view (the same picture, looked up as far above the horizon as you look below it), ripples, the mist far out */
      var waterM = new THREE.ShaderMaterial({ uniforms: waterU,
        vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: ['uniform sampler2D uMap; uniform float uT; uniform vec3 uMist; uniform vec3 uEye; varying vec3 vW;',
          'vec3 far(float az, float el){ float u = 0.5 + az / ' + ARC.toFixed(5) + '; float px = ' + X0 + '.0 + u * ' + (IW - X0) + '.0, row = ' + HY + '.0 - el * ' + PPR.toFixed(2) + ';',
          '  if (u < 0.02 || u > 0.98 || row < 6.0) return uMist; return texture2D(uMap, vec2(px / ' + IW + '.0, 1.0 - row / ' + IH + '.0)).rgb; }',
          'void main(){ vec3 d = vW - cameraPosition; float dist = length(d.xz), az = atan(d.x, -d.z), el = atan(-d.y, dist);',
          '  float rp = sin(vW.x * 1.7 + uT * 0.8) * sin(vW.z * 2.3 - uT * 0.6) + 0.5 * sin(vW.x * 5.1 - vW.z * 3.7 + uT * 1.4);',
          '  float k = 0.006 + 0.03 / (1.0 + dist * 0.08);',
          '  vec3 r = (far(az + rp * k * 0.6, el + rp * k) + far(az - rp * k * 0.4, el * 1.06 + 0.004)) * 0.5;',
          '  vec3 deep = vec3(0.20, 0.31, 0.40); float fr = pow(1.0 - clamp(el / 1.2, 0.0, 1.0), 3.0);',
          '  vec3 c = mix(deep, r * 0.92, 0.35 + 0.6 * fr); c += vec3(0.05) * smoothstep(0.75, 1.0, rp) * fr;',
          '  c = mix(c, uMist, smoothstep(70.0, 460.0, dist) * 0.92);',
          '  gl_FragColor = vec4(c, 1.0); }'].join('\n') });
      disp.push(waterM);
      var water = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400, 1, 1), waterM); water.rotation.x = -Math.PI / 2; water.position.set(0, -0.55, -300); holder.add(water); disp.push(water.geometry);
      /* the deck: boards running along the shore, a fascia down to the water, posts */
      var boardT = stoneTex('boards'); disp.push(boardT);
      var deckM = new THREE.MeshStandardMaterial({ map: boardT, roughness: 0.78, color: lin(0xd9b48a) }), woodD = new THREE.MeshStandardMaterial({ map: boardT, roughness: 0.85, color: lin(0x8a6a4a) }); disp.push(deckM, woodD);
      var bk = [E0[0] - AL[0] * 4.2, E0[1] - AL[1] * 4.2], sh = new THREE.Shape();
      [[-7.5, 4.6], [bk[0], 4.6], bk, E1, [-7.5, E1[1]]].forEach(function (q, k) { if (k) sh.lineTo(q[0], -q[1]); else sh.moveTo(q[0], -q[1]); });
      var dg = new THREE.ShapeGeometry(sh); dg.rotateX(-Math.PI / 2); var DP = dg.attributes.position, DU = dg.attributes.uv;
      for (i = 0; i < DP.count; i++) { var dx = DP.getX(i), dz = DP.getZ(i); DU.setXY(i, (dx * NW[0] + dz * NW[1]) / 1.2, (dx * AL[0] + dz * AL[1]) / 1.2); }
      var deck = new THREE.Mesh(dg, deckM); deck.receiveShadow = true; g.add(deck); disp.push(dg);
      function bx(m, x, y, z, w, h, d, ry) { var k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); if (ry) k.rotation.y = ry; k.castShadow = k.receiveShadow = true; holder.add(k); return k; }
      var eA = Math.atan2(AL[0], AL[1]), eL = Math.hypot(E1[0] - bk[0], E1[1] - bk[1]);
      bx(woodD, (bk[0] + E1[0]) / 2 + NW[0] * 0.02, -0.22, (bk[1] + E1[1]) / 2 + NW[1] * 0.02, 0.06, 0.44, eL, eA);
      for (var s = -3; s < EL; s += 2.4) { var pp = [E0[0] + AL[0] * s + NW[0] * 0.12, E0[1] + AL[1] * s + NW[1] * 0.12]; var po = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.6, 10), woodD); po.position.set(pp[0], -0.6, pp[1]); holder.add(po); }
      /* the cabin's corner: a post, a beam, the eave overhead, glass along the wall, a planter */
      var beamM = new THREE.MeshStandardMaterial({ map: boardT, roughness: 0.7, color: lin(0xc39a68) }), glassM = new THREE.MeshStandardMaterial({ color: lin(0x2a3338), roughness: 0.08, metalness: 0.5, transparent: true, opacity: 0.82 }); disp.push(beamM, glassM);
      bx(beamM, -3.3, 1.6, -0.9, 0.3, 3.2, 0.3); bx(beamM, -3.3, 0.14, 1.6, 0.34, 0.28, 5.2);
      bx(glassM, -3.36, 1.6, 1.7, 0.03, 2.7, 5.0); bx(beamM, -3.3, 3.12, 1.6, 0.3, 0.2, 5.4);
      var eave = bx(woodD, -3.9, 3.42, 0.8, 3.4, 0.1, 9.0); eave.rotation.z = -0.3;
      for (i = 0; i < 6; i++) { var rf = bx(beamM, -3.9, 3.32, -3.2 + i * 1.5, 3.3, 0.12, 0.1); rf.rotation.z = -0.3; }
      bx(woodD, -2.85, 0.22, 2.9, 0.5, 0.44, 0.5);
      var leafM = new THREE.MeshLambertMaterial({ color: lin(0x3b6b34) }); disp.push(leafM);
      for (i = 0; i < 14; i++) { var lf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.1 + Math.random() * 0.08, 0), leafM); lf.position.set(-2.85 + (Math.random() - 0.5) * 0.4, 0.55 + Math.random() * 0.5, 2.9 + (Math.random() - 0.5) * 0.4); holder.add(lf); }
      /* a pletna out on the lake */
      var boat = new THREE.Group(), hullM = new THREE.MeshLambertMaterial({ color: lin(0xb8763a) }), canM = new THREE.MeshLambertMaterial({ color: lin(0xe9e2d0) }); disp.push(hullM, canM);
      var hull = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.55, 6.4, 12, 1, false, 0, Math.PI), hullM); hull.rotation.set(Math.PI / 2, 0, Math.PI / 2); hull.scale.set(1, 1, 0.55); boat.add(hull);
      var can = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 3.6, 12, 1, true, 0, Math.PI), canM); can.rotation.set(-Math.PI / 2, 0, Math.PI / 2); can.position.y = 1.15; can.scale.set(1, 1, 0.5); can.material.side = THREE.DoubleSide; boat.add(can);
      [-1.6, 1.6].forEach(function (x) { [-0.7, 0.7].forEach(function (z) { var p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), hullM); p.position.set(x, 0.6, z); boat.add(p); }); });
      boat.position.set(-30, -0.5, -78); holder.add(boat);
      /* light: a low morning sun from the left over the lake, a soft sky */
      var hemi = new THREE.HemisphereLight(0xeaf2fb, 0x8a7458, 0.85); holder.add(hemi);
      var sun = new THREE.DirectionalLight(0xffe6c0, 1.15); sun.position.set(-7, 5.5, -4); sun.target.position.set(0.5, 0, -1.5);
      sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -9; sc.right = 9; sc.top = 9; sc.bottom = -9; sc.near = 0.5; sc.far = 30; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
      holder.add(sun); holder.add(sun.target);
      scene.fog = null; scene.background = new THREE.Color(0xc9d9e6);
      var A = PT.anchors(0.95); A['desk.quill'] = { p: [T1[0] + 0.02, 0.5, T1[1] - 0.2], ry: -0.3 };
      return {
        id: 'bled-deck', name: 'Lake Bled · Lakeside Deck', group: g, holder: holder, far: 2400, size: { W: 3.0, D: 2.6, H: 6 },
        anchors: A, avatar: PT.avatar, start: { pos: EYE.slice(), yaw: -0.12, pitch: -0.05 }, startV: 2, bounds: [-1.6, -0.6, 1.4, 3.2],
        desk: { pos: EYE.slice(), look: [T1[0], 0.6, T1[1]] }, solids: [], areas: [[-1.6, -0.6, 1.4, 3.2]], credit: 'Lake Bled · lakeside deck — after the user\'s picture',
        surfaces: [], dress: null, view: view, realistic: false, movable: false,
        upgrade: { v: 1, fn: function (L) { L.extras = (L.extras || []).filter(function (e) { return e.uid < 9881 || e.uid > 9899; }).concat(JSON.parse(JSON.stringify(ITEMS))); OUT_HIDE.forEach(function (id) { L[id] = { stashed: true }; }); } },
        defaultLayout: function () { return { extras: JSON.parse(JSON.stringify(ITEMS)) }; },
        setTime: function () {}, tick: function (t) { waterU.uT.value = t; boat.position.x = -30 + ((t * 0.35) % 120); boat.rotation.z = Math.sin(t * 0.7) * 0.015; },
        dispose: function () { disp.forEach(function (d) { try { d.dispose(); } catch (er) {} }); SR.disposeTree(holder); scene.background = null; }
      };
    }
    SR.register({ id: 'bled-deck', name: 'Lake Bled · Lakeside Deck', zh: '布莱德湖 · 湖畔木平台', icon: '🛶', build: build });
  })();
  /* ───────── Hobbiton · the garden by the pond (2026-11-14, after the user's pictures) ─────────
     A hobbit's garden on the near bank: a round green door in a grassy mound on the left (plaster front, timber ring, a
     lit round window, a brick chimney, stepping stones), a low picket fence, flowers, pumpkins, reeds at the water, and a
     round oak table with the MacBook, a teapot and a lantern. The far view is the picture itself (the hill, its doors,
     the great trees) on a wide arc; the pond is real geometry that mirrors it and melts into the picture's own water.
     The lens and the look stay inside the picture (room.view). Everything else of the room waits in the backpack. */
  (function () {
    var IMG = 'scenic-environments/outdoor/hobbiton/backdrop.jpg', IW = 1500, IH = 1000, WL = 902, ARC = 90 * D2R, PPR = IW / ARC, WLE = 0.035, HY = WL - WLE * PPR, TOP = HY / PPR, LOW = (IH - 6 - HY) / PPR;
    var T1 = [0.8, -1.3], TY = 0.75, WY = -0.45, MC = [-4.6, -8.45];      // the table, its top, the water, the mound
    var ITEMS = [
      { kind: 'hob-table', title: '橡木圆桌', p: [T1[0], 0, T1[1]], ry: 0, uid: 9901 },
      { kind: 'hob-stool', title: '三脚凳', p: [0.72, 0, -0.45], ry: 0.3, uid: 9902 }, { kind: 'hob-stool', title: '三脚凳', p: [1.72, 0, -1.5], ry: 1.1, uid: 9903 },
      { kind: 'out-macbook', title: 'MacBook', p: [T1[0] - 0.08, TY, T1[1] + 0.05], ry: Math.atan2(-T1[0], 1.0 - T1[1]), uid: 9904 },
      { kind: 'tea-pot', title: '茶壶', p: [T1[0] + 0.27, TY, T1[1] - 0.14], ry: 0.6, uid: 9905 }, { kind: 'tea-cup', title: '茶杯', p: [T1[0] + 0.24, TY, T1[1] + 0.2], ry: 0.2, uid: 9906 },
      { kind: 'hob-lantern', title: '铜提灯', p: [T1[0] - 0.3, TY, T1[1] - 0.26], ry: 0.4, uid: 9907 },
      { kind: 'hob-pumpkin', title: '南瓜', p: [2.5, 0, -3.3], ry: 0.2, uid: 9908 }, { kind: 'hob-pumpkin', title: '南瓜', p: [2.95, 0, -3.05], ry: 1.4, uid: 9909 },
      { kind: 'hob-pumpkin', title: '南瓜', p: [-1.7, 0, -3.5], ry: 2.2, uid: 9910 },
      { kind: 'hob-house', title: '霍比特洞屋', p: [MC[0], 0, MC[1]], ry: Math.atan2(0.3 - MC[0], 1.0 - MC[1]), uid: 9911 }].concat(
      [[[1.3, -3.85], [3.9, -3.95]], [[3.9, -3.95], [6.5, -4.05]], [[6.6, -4.02], [9.1, -3.3]], [[-2.95, -4.2], [-0.45, -3.9]]].map(function (r, k) {
        return { kind: 'hob-fence', title: '木栅栏与花', p: [(r[0][0] + r[1][0]) / 2, 0, (r[0][1] + r[1][1]) / 2], ry: Math.atan2(-(r[1][1] - r[0][1]), r[1][0] - r[0][0]), uid: 9912 + k }; }));
    function sm(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
    function shore(x) { return -5.0 + 0.35 * Math.sin(x * 0.5) - 5.6 * sm((-1 - x) / 2); }   // the bank's edge: across in front, falling away on the left round the mound
    var view = {
      fov: function (a) { return 2 * Math.atan(Math.min(Math.tan(25 * D2R), Math.tan(34 * D2R) / Math.max(0.3, a))) / D2R; },
      clamp: function (a, f) { var hv = f * D2R / 2, hh = Math.atan(Math.tan(hv) * a), Y = Math.max(0, ARC / 2 * 0.97 - hh); return { y0: -Y, y1: Y, p0: -0.6, p1: Math.max(-0.4, TOP * 0.97 - hv) }; } };
    function grassTex() {
      var c = document.createElement('canvas'); c.width = c.height = 512; var x = c.getContext('2d'), i;
      x.fillStyle = '#7fa832'; x.fillRect(0, 0, 512, 512);
      for (i = 0; i < 90; i++) { x.fillStyle = 'rgba(' + (60 + Math.random() * 110 | 0) + ',' + (120 + Math.random() * 80 | 0) + ',' + (20 + Math.random() * 40 | 0) + ',.3)'; x.beginPath(); x.ellipse(Math.random() * 512, Math.random() * 512, 30 + Math.random() * 60, 20 + Math.random() * 40, Math.random() * 3, 0, 6.3); x.fill(); }
      for (i = 0; i < 5200; i++) { var gx = Math.random() * 512, gy = Math.random() * 512, l = 4 + Math.random() * 9;
        x.strokeStyle = 'rgba(' + (60 + Math.random() * 110 | 0) + ',' + (120 + Math.random() * 90 | 0) + ',' + (20 + Math.random() * 40 | 0) + ',' + (0.25 + Math.random() * 0.4) + ')';
        x.lineWidth = 1 + Math.random(); x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + (Math.random() - 0.5) * 4, gy - l); x.stroke(); }
      var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
    }
    function build(scene) {
      var holder = new THREE.Group(); holder.name = 'env-hobbiton'; scene.add(holder);
      var g = new THREE.Group(); holder.add(g); var disp = [], EYE = [0, 1.5, 1.0], i, j;
      PT.theme(null);
      var tex = new THREE.TextureLoader().load(siteBase() + IMG); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8; tex.minFilter = THREE.LinearFilter; disp.push(tex);
      /* the far view: the whole picture on an arc round where you stand, its waterline a little below the horizon; top and sides fade into the sky */
      var RB = 520, NA = 96, NE = 28, bg = new THREE.BufferGeometry(), bp = [], bu = [], bi = [];
      for (j = 0; j <= NE; j++) for (i = 0; i <= NA; i++) {
        var az = (i / NA - 0.5) * ARC, el = -LOW + (TOP + LOW) * j / NE;
        bp.push(EYE[0] + Math.sin(az) * RB, EYE[1] + Math.tan(el) * RB, EYE[2] - Math.cos(az) * RB);
        bu.push(i / NA, 1 - (HY - el * PPR) / IH);
      }
      for (j = 0; j < NE; j++) for (i = 0; i < NA; i++) { var a0 = j * (NA + 1) + i; bi.push(a0, a0 + 1, a0 + NA + 1, a0 + 1, a0 + NA + 2, a0 + NA + 1); }
      bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); bg.setIndex(bi); disp.push(bg);
      var backM = liveBackM({ tex: tex, IW: IW, IH: IH, HY: HY, alpha: 'smoothstep(0.0, 40.0, row) * smoothstep(0.0, 40.0, px) * smoothstep(' + IW + '.0, ' + (IW - 40) + '.0, px)',
        sky: 'step(row, ' + (WL - 40) + '.0) * smoothstep(0.02, 0.14, c.b - max(c.r, c.g))' }), BKU = backM.uniforms;
      disp.push(backM);
      var back = new THREE.Mesh(bg, backM); back.frustumCulled = false; back.renderOrder = -10; holder.add(back);
      /* the sky: the picture's own blue (read off its top and off the sky by the hill) */
      var skyM = liveSkyM(0.75);
      var sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), skyM); sky.renderOrder = -20; holder.add(sky); disp.push(skyM, sky.geometry);
      var img = new Image(); img.crossOrigin = 'anonymous'; img.onload = function () {
        try { var c = document.createElement('canvas'); c.width = 64; c.height = 64; var x = c.getContext('2d');
          function avg(sx, sy, sw, sh) { x.drawImage(img, sx, sy, sw, sh, 0, 0, 64, 64); var d = x.getImageData(0, 0, 64, 64).data, r = 0, gg = 0, b = 0, n = 0; for (var k = 0; k < d.length; k += 4) { r += d[k]; gg += d[k + 1]; b += d[k + 2]; n++; } return [r / n / 255, gg / n / 255, b / n / 255]; }
          var s0 = avg(700, 0, 700, 24), m0 = avg(1320, 380, 170, 50);
          skyM.uniforms.uC.value.setRGB(s0[0], s0[1], s0[2]); skyM.uniforms.uLow.value.setRGB(m0[0], m0[1], m0[2]); } catch (er) {} };
      img.src = siteBase() + IMG;
      /* the pond: it mirrors the far bank (the same picture, as far above its waterline as you look below it), ripples, and
         far out it thins away into the picture's own water */
      var waterU = { uMap: { value: tex }, uT: { value: 0 }, uN: { value: 0 } };
      var waterM = new THREE.ShaderMaterial({ uniforms: waterU, transparent: true, depthWrite: false,
        vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: ['uniform sampler2D uMap; uniform float uT; uniform float uN; varying vec3 vW;', NIGHT_GLSL,
          'vec3 far(float az, float el){ float u = clamp(0.5 + az / ' + ARC.toFixed(5) + ', 0.03, 0.97); float row = clamp(' + HY.toFixed(1) + ' - el * ' + PPR.toFixed(2) + ', 44.0, ' + (WL - 3) + '.0);',
          '  return texture2D(uMap, vec2(u, 1.0 - row / ' + IH + '.0)).rgb; }',
          'void main(){ vec3 d = vW - cameraPosition; float dist = length(d.xz), az = atan(d.x, -d.z), el = atan(-d.y, dist);',
          '  float rp = sin(vW.x * 1.9 + uT * 0.7) * sin(vW.z * 2.6 - uT * 0.5) + 0.5 * sin(vW.x * 5.3 - vW.z * 3.9 + uT * 1.3);',
          '  float k = 0.004 + 0.035 / (1.0 + dist * 0.12), e = el - ' + (2 * WLE).toFixed(3) + ';',
          '  vec3 r = (far(az + rp * k * 0.6, e + rp * k) + far(az - rp * k * 0.4, e * 1.05 + 0.003)) * 0.5;',
          '  vec3 deep = vec3(0.20, 0.25, 0.08); float fr = pow(1.0 - clamp(el / 1.2, 0.0, 1.0), 3.0);',
          '  vec3 c = mix(deep, r * 0.9, 0.4 + 0.55 * fr); c += vec3(0.06, 0.07, 0.05) * smoothstep(0.8, 1.0, rp) * fr;',
          '  c = mix(c, nightOf(c), uN); gl_FragColor = vec4(c, smoothstep(' + (WLE + 0.003).toFixed(3) + ', ' + (WLE + 0.03).toFixed(3) + ', el)); }'].join('\n') });
      disp.push(waterM);
      var water = new THREE.Mesh(new THREE.PlaneGeometry(400, 400, 1, 1), waterM); water.rotation.x = -Math.PI / 2; water.position.set(0, WY, -60); water.renderOrder = -5; holder.add(water); disp.push(water.geometry);
      /* the near bank: turf, flat where you stand, rolling down into the water at its edge */
      var grassT = grassTex(); disp.push(grassT);
      var grassM = new THREE.MeshStandardMaterial({ map: grassT, roughness: 1, color: lin(0xe2eabc) }); disp.push(grassM);
      var NX = 140, NZ = 56, gg = new THREE.PlaneGeometry(1, 1, NX, NZ), GP = gg.attributes.position, GU = gg.attributes.uv;
      for (i = 0; i < GP.count; i++) {
        var u = GP.getX(i) + 0.5, v = GP.getY(i) + 0.5, gx = -42 + u * 84, gz = -15 + v * 26, dd = gz - shore(gx);
        var gy = dd > 1.3 ? 0 : -0.75 + 0.75 * sm((dd + 0.1) / 1.4);
        if (dd > 1.3) gy += 0.07 * sm((Math.hypot(gx - 0.2, gz - 0.6) - 4.5) / 4) * Math.sin(gx * 0.9) * Math.cos(gz * 0.7);
        GP.setXYZ(i, gx, gy, gz); GU.setXY(i, gx / 2.2, gz / 2.2);
      }
      gg.setIndex(Array.prototype.slice.call(gg.index.array).reverse()); gg.computeVertexNormals(); disp.push(gg);
      var ground = new THREE.Mesh(gg, grassM); ground.receiveShadow = true; g.add(ground);
      /* (the hobbit hole, the picket fence and its flowers are things of the layout now: hob-house, hob-fence) */
      var M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), SC = new THREE.Vector3(), C3 = new THREE.Color();
      var rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(4711);
      var buM = new THREE.MeshLambertMaterial({ color: lin(0x3d7426) }), rdM = new THREE.MeshLambertMaterial({ color: 0xffffff }); disp.push(buM, rdM);
      var BU = [];
      [[11, -2.6, 1.1], [12.5, -1.4, 1.5], [-7.5, -2.5, 1.3], [-9.5, -0.5, 1.7]].forEach(function (b) {
        for (var k = 0; k < 9; k++) BU.push([b[0] + (rnd() - 0.5) * b[2] * 1.3, b[2] * (0.25 + rnd() * 0.55), b[1] + (rnd() - 0.5) * b[2] * 1.3, b[2] * (0.45 + rnd() * 0.3)]); });
      var bu2 = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), buM, BU.length);
      BU.forEach(function (q, k) { M4.compose(V.set(q[0], q[1], q[2]), Q, SC.set(q[3], q[3] * 0.85, q[3])); bu2.setMatrixAt(k, M4); }); bu2.castShadow = bu2.receiveShadow = true; holder.add(bu2); disp.push(bu2.geometry);
      var RD = []; for (i = 0; i < 520; i++) { var rx = -12 + rnd() * 26, rz = shore(rx) + 0.35 + rnd() * 0.75; if (rx > -1.0 && rx < 1.1 && rnd() < 0.7) continue; RD.push([rx + (rnd() - 0.5) * 0.2, rz, 0.35 + rnd() * 0.6, rnd()]); }
      var rg = new THREE.ConeGeometry(0.022, 1, 4); rg.translate(0, 0.5, 0);
      var rd = new THREE.InstancedMesh(rg, rdM, RD.length), E3 = new THREE.Euler();
      RD.forEach(function (q, k) { Q.setFromEuler(E3.set((q[3] - 0.5) * 0.5, q[3] * 6, (Math.sin(k * 1.7)) * 0.25)); M4.compose(V.set(q[0], -0.42 + 0.3 * sm((q[1] - shore(q[0])) / 1.1), q[1]), Q, SC.set(1, q[2], 1)); rd.setMatrixAt(k, M4);
        rd.setColorAt(k, C3.setRGB(0.32 + q[3] * 0.3, 0.52 + q[3] * 0.22, 0.12).convertSRGBToLinear()); }); holder.add(rd); disp.push(rg);
      /* butterflies over the flower bed */
      var wgM = new THREE.MeshBasicMaterial({ color: 0xfff3b0, side: THREE.DoubleSide }), wg = new THREE.PlaneGeometry(0.05, 0.06); wg.translate(0.025, 0, 0); disp.push(wgM, wg);
      var flies = [[3.2, 0.7, -3.4], [4.6, 0.9, -3.5], [-1.8, 0.8, -3.6]].map(function (p, k) { var b = new THREE.Group(), l = new THREE.Mesh(wg, wgM), r = new THREE.Mesh(wg, wgM); r.scale.x = -1; b.add(l); b.add(r); b.userData = { p: p, l: l, r: r, k: k }; holder.add(b); return b; });
      /* fireflies, in the dark */
      var ffM = new THREE.MeshBasicMaterial({ color: 0xdcff7a }), ffG = new THREE.SphereGeometry(0.018, 6, 4); disp.push(ffM, ffG);
      var ffs = []; for (i = 0; i < 16; i++) { var ff = new THREE.Mesh(ffG, ffM); ff.userData = { x: -4 + rnd() * 9, z: -4.6 + rnd() * 3.6, y: 0.4 + rnd() * 0.9, o: rnd() * 20 }; ff.visible = false; holder.add(ff); ffs.push(ff); }
      /* light: a high afternoon sun from the left, as in the picture; the sky and the turf fill */
      var hemi = new THREE.HemisphereLight(0xdcecff, 0x7f9a4a, 0.8); holder.add(hemi);
      var sun = new THREE.DirectionalLight(0xfff2d8, 1.25); sun.position.set(-8, 12, 1); sun.target.position.set(-1.5, 0, -4);
      sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -12; sc.right = 12; sc.top = 12; sc.bottom = -12; sc.near = 0.5; sc.far = 40; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
      holder.add(sun); holder.add(sun.target);
      scene.fog = null; scene.background = new THREE.Color(0x8fbde8);
      var NL = nightLights(hemi, sun), TM = liveTime(function (n) { BKU.uN.value = n; waterU.uN.value = n; skyM.uniforms.uN.value = n; flies.forEach(function (f) { f.visible = n < 0.5; }); ffs.forEach(function (f) { f.visible = n > 0.5; }); NL(n); });
      back.onBeforeRender = function (r, s, cam) { window.SpatialAmbPan = { night: BKU.uN.value > 0.6 }; };
      var A = PT.anchors(0.95); A['desk.quill'] = { p: [T1[0] - 0.34, TY, T1[1] + 0.2], ry: -0.3 };
      var B = [-2.0, -0.6, 2.0, 3.2];
      return {
        id: 'hobbiton', name: 'Hobbiton · Garden by the Pond', group: g, holder: holder, far: 2400, size: { W: 3.0, D: 2.6, H: 6 },
        anchors: A, avatar: PT.avatar, start: { pos: EYE.slice(), yaw: -0.08, pitch: -0.06 }, startV: 1, bounds: B,
        desk: { pos: EYE.slice(), look: [T1[0], 0.8, T1[1]] }, solids: [], areas: [B], credit: 'Hobbiton · the garden by the pond — after the user\'s pictures',
        surfaces: [], dress: null, view: view, realistic: false, movable: false,
        upgrade: { v: 2, fn: function (L) { L.extras = (L.extras || []).filter(function (e) { return e.uid < 9901 || e.uid > 9919; }).concat(JSON.parse(JSON.stringify(ITEMS))); OUT_HIDE.forEach(function (id) { L[id] = { stashed: true }; }); } },
        defaultLayout: function () { return { extras: JSON.parse(JSON.stringify(ITEMS)) }; },
        setTime: function (m) { TM.set(m); }, tick: function (t) { waterU.uT.value = t; BKU.uT.value = t; skyM.uniforms.uT.value = t; TM.step();
          ffs.forEach(function (f) { var u = f.userData; f.position.set(u.x + Math.sin(t * 0.3 + u.o) * 0.6, u.y + Math.sin(t * 0.7 + u.o * 2) * 0.2, u.z + Math.cos(t * 0.25 + u.o) * 0.5); f.scale.setScalar(0.5 + 0.5 * Math.max(0, Math.sin(t * 1.3 + u.o * 3))); });
          flies.forEach(function (b) { var u = b.userData, a = t * 0.5 + u.k * 2.1; b.position.set(u.p[0] + Math.sin(a) * 0.9, u.p[1] + Math.sin(a * 2.3) * 0.18, u.p[2] + Math.cos(a * 1.3) * 0.35); b.rotation.y = a * 1.3; var f = Math.sin(t * 16 + u.k) * 1.0; u.l.rotation.y = -f; u.r.rotation.y = f; }); },
        dispose: function () { disp.forEach(function (d) { try { d.dispose(); } catch (er) {} }); SR.disposeTree(holder); scene.background = null; try { delete window.SpatialAmbPan; } catch (er) {} }
      };
    }
    SR.register({ id: 'hobbiton', name: 'Hobbiton · Garden by the Pond', zh: '霍比屯 · 池塘边的花园', icon: '🚪', build: build });
  })();
  /* ───────── Cambridge · the Backs by the Cam (2026-11-14, after the user's picture) ─────────
     The near bank of the river, on the grass behind an iron estate fence: a garden table with the MacBook, tea, books and
     a straw boater. The river runs away to the far left towards the bridge; across it a stone edge, a grass bank, the
     sandy path and the great lawn — and beyond the lawn the picture itself (Clare, King's College Chapel, the sky), the
     people painted out of it. One punt, empty, lies moored by the near bank. The water mirrors the far view.
     The lens and the look stay inside the picture (room.view). Everything else of the room waits in the backpack. */
  (function () {
    var IMG = 'scenic-environments/outdoor/cambridge-backs/backdrop.jpg', IW = 1500, IH = 660, HY = 588, ARC = 90 * D2R, PPR = IW / ARC, TOP = HY / PPR, LOW = (IH - 4 - HY) / PPR;
    var RA = -35 * D2R, Dv = [Math.sin(RA), -Math.cos(RA)], Nv = [Math.cos(RA), Math.sin(RA)], O = [4 * Nv[0], 1.0 + 4 * Nv[1]], RW = 16, WY = -0.5;   // the river: along Dv, across Nv, 4 m from where you stand, 16 m wide
    function W(t, s) { return [O[0] + Dv[0] * t + Nv[0] * s, O[1] + Dv[1] * t + Nv[1] * s]; }
    var T1 = [-0.55, -1.3], TY = 0.75, ITEMS = [
      { kind: 'out-wood-table', title: '花园木桌', p: [T1[0], 0, T1[1]], ry: 0, uid: 9921 },
      { kind: 'out-wood-chair', title: '木椅', p: [T1[0] + 0.05, 0, T1[1] + 0.78], ry: Math.PI, uid: 9922 }, { kind: 'out-wood-chair', title: '木椅', p: [T1[0] - 1.05, 0, T1[1] - 0.05], ry: Math.PI / 2, uid: 9923 },
      { kind: 'out-macbook', title: 'MacBook', p: [T1[0] + 0.1, TY, T1[1] + 0.05], ry: Math.atan2(-(T1[0] + 0.1), 1.0 - T1[1]), uid: 9924 },
      { kind: 'tea-pot', title: '茶壶', p: [T1[0] - 0.42, TY, T1[1] - 0.17], ry: 0.6, uid: 9925 }, { kind: 'tea-cup', title: '茶杯', p: [T1[0] + 0.46, TY, T1[1] + 0.18], ry: 0.2, uid: 9926 },
      { kind: 'cam-books', title: '一摞书', p: [T1[0] - 0.4, TY, T1[1] + 0.16], ry: 0.25, uid: 9927 }, { kind: 'cam-boater', title: '草编平顶帽', p: [T1[0] + 0.42, TY, T1[1] - 0.16], ry: 0.5, uid: 9928 },
      { kind: 'hob-lantern', title: '铜提灯', p: [T1[0] + 0.14, TY, T1[1] - 0.24], ry: 0.3, uid: 9929 },
      { kind: 'cam-punt', title: '撑篙船', p: [W(2.6, 1.5)[0], WY - 0.04, W(2.6, 1.5)[1]], ry: Math.atan2(Dv[0], Dv[1]), uid: 9930 }];
    var view = {
      fov: function (a) { return 2 * Math.atan(Math.min(Math.tan(25 * D2R), Math.tan(34 * D2R) / Math.max(0.3, a))) / D2R; },
      clamp: function (a, f) { var hv = f * D2R / 2, hh = Math.atan(Math.tan(hv) * a), Y = Math.max(0, ARC / 2 * 0.97 - hh); return { y0: -Y, y1: Y, p0: -0.6, p1: Math.max(-0.4, TOP * 0.97 - hv) }; } };
    function lawnTex(stripes) {
      var c = document.createElement('canvas'); c.width = c.height = 512; var x = c.getContext('2d'), i;
      x.fillStyle = '#5f9230'; x.fillRect(0, 0, 512, 512);
      for (i = 0; i < 70; i++) { x.fillStyle = 'rgba(' + (50 + Math.random() * 90 | 0) + ',' + (110 + Math.random() * 70 | 0) + ',' + (20 + Math.random() * 30 | 0) + ',.28)'; x.beginPath(); x.ellipse(Math.random() * 512, Math.random() * 512, 25 + Math.random() * 60, 18 + Math.random() * 40, Math.random() * 3, 0, 6.3); x.fill(); }
      if (stripes) for (i = 0; i < 4; i++) { x.fillStyle = 'rgba(150,200,70,.35)'; x.fillRect(0, i * 128, 512, 64); }
      for (i = 0; i < 4200; i++) { var gx = Math.random() * 512, gy = Math.random() * 512;
        x.strokeStyle = 'rgba(' + (60 + Math.random() * 90 | 0) + ',' + (120 + Math.random() * 80 | 0) + ',' + (20 + Math.random() * 40 | 0) + ',' + (0.18 + Math.random() * 0.3) + ')';
        x.lineWidth = 1 + Math.random(); x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + (Math.random() - 0.5) * 3, gy - 3 - Math.random() * 7); x.stroke(); }
      var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
    }
    function build(scene) {
      var holder = new THREE.Group(); holder.name = 'env-cambridge-backs'; scene.add(holder);
      var g = new THREE.Group(); holder.add(g); var disp = [], EYE = [0, 1.5, 1.0], i, j;
      PT.theme(null);
      var tex = new THREE.TextureLoader().load(siteBase() + IMG); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8; tex.minFilter = THREE.LinearFilter; disp.push(tex);
      /* the far view: the picture above the lawn's far edge, on an arc; top and sides fade into the sky */
      var RB = 1100, NA = 96, NE = 24, bg = new THREE.BufferGeometry(), bp = [], bu = [], bi = [];
      for (j = 0; j <= NE; j++) for (i = 0; i <= NA; i++) {
        var az = (i / NA - 0.5) * ARC, el = -LOW + (TOP + LOW) * j / NE;
        bp.push(EYE[0] + Math.sin(az) * RB, EYE[1] + Math.tan(el) * RB, EYE[2] - Math.cos(az) * RB);
        bu.push(i / NA, 1 - (HY - el * PPR) / IH);
      }
      for (j = 0; j < NE; j++) for (i = 0; i < NA; i++) { var a0 = j * (NA + 1) + i; bi.push(a0, a0 + 1, a0 + NA + 1, a0 + 1, a0 + NA + 2, a0 + NA + 1); }
      bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); bg.setIndex(bi); disp.push(bg);
      var backM = liveBackM({ tex: tex, IW: IW, IH: IH, HY: HY, alpha: 'smoothstep(0.0, 46.0, row) * smoothstep(0.0, 40.0, px) * smoothstep(' + IW + '.0, ' + (IW - 40) + '.0, px)',
        sky: 'step(row, 560.0) * smoothstep(0.02, 0.14, c.b - max(c.r, c.g))', LT: 0.9,
        lights: 'step(430.0, row) * step(row, 584.0) * smoothstep(0.26, 0.12, lum) * step(0.27, u) * (1.0 - step(0.735, u) * step(u, 0.8))' }), BU = backM.uniforms;   // in the dark some of the college windows are lit
      disp.push(backM);
      var back = new THREE.Mesh(bg, backM); back.frustumCulled = false; back.renderOrder = -10; holder.add(back);
      var skyM = liveSkyM(0.55);
      var sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), skyM); sky.renderOrder = -20; holder.add(sky); disp.push(skyM, sky.geometry);
      var img = new Image(); img.crossOrigin = 'anonymous'; img.onload = function () {
        try { var c = document.createElement('canvas'); c.width = 64; c.height = 64; var x = c.getContext('2d');
          function avg(sx, sy, sw, sh) { x.drawImage(img, sx, sy, sw, sh, 0, 0, 64, 64); var d = x.getImageData(0, 0, 64, 64).data, r = 0, gg = 0, b = 0, n = 0; for (var k = 0; k < d.length; k += 4) { r += d[k]; gg += d[k + 1]; b += d[k + 2]; n++; } return [r / n / 255, gg / n / 255, b / n / 255]; }
          var s0 = avg(880, 6, 220, 50), m0 = avg(320, 450, 70, 40);
          skyM.uniforms.uC.value.setRGB(s0[0], s0[1], s0[2]); skyM.uniforms.uLow.value.setRGB(m0[0], m0[1], m0[2]); } catch (er) {} };
      img.src = siteBase() + IMG;
      /* the river: blue under the sky, the far view mirrored in it, ripples */
      var waterU = { uMap: { value: tex }, uT: { value: 0 }, uN: { value: 0 } };
      var waterM = new THREE.ShaderMaterial({ uniforms: waterU,
        vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: ['uniform sampler2D uMap; uniform float uT; uniform float uN; varying vec3 vW;', NIGHT_GLSL,
          'vec3 far(float az, float el){ float u = clamp(0.5 + az / ' + ARC.toFixed(5) + ', 0.03, 0.97); float row = clamp(' + HY + '.0 - el * ' + PPR.toFixed(2) + ', 50.0, ' + (HY - 3) + '.0);',
          '  return texture2D(uMap, vec2(u, 1.0 - row / ' + IH + '.0)).rgb; }',
          'void main(){ vec3 d = vW - cameraPosition; float dist = length(d.xz), az = atan(d.x, -d.z), el = atan(-d.y, dist);',
          '  float rp = sin(vW.x * 2.3 + uT * 0.9) * sin(vW.z * 3.1 - uT * 0.7) + 0.6 * sin(vW.x * 6.1 - vW.z * 4.3 + uT * 1.6) + 0.3 * sin(vW.x * 11.0 + vW.z * 9.0 - uT * 2.2);',
          '  float k = 0.006 + 0.05 / (1.0 + dist * 0.1);',
          '  vec3 r = (far(az + rp * k * 0.6, el + rp * k) + far(az - rp * k * 0.4, el * 1.06 + 0.004)) * 0.5;',
          '  vec3 deep = vec3(0.10, 0.19, 0.33); float fr = pow(1.0 - clamp(el / 1.2, 0.0, 1.0), 3.0);',
          '  vec3 c = mix(deep, r * 0.85, 0.22 + 0.6 * fr); c += vec3(0.10, 0.13, 0.16) * smoothstep(0.9, 1.5, rp) * fr;',
          '  c = mix(c, nightOf(c), uN); gl_FragColor = vec4(c, 1.0); }'].join('\n') });
      disp.push(waterM);
      var water = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400, 1, 1), waterM); water.rotation.x = -Math.PI / 2; water.position.set(-300, WY, -500); holder.add(water); disp.push(water.geometry);
      /* the banks, laid out along the river: [t, s, y] corners */
      function quad(m, c, uk, shadow) {
        var gq = new THREE.BufferGeometry(), p = [], u = [];
        c.forEach(function (q) { var w = W(q[0], q[1]); p.push(w[0], q[2], w[1]); u.push(q[0] / uk, (q[1] + q[2] * 0.999) / uk); });
        gq.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); gq.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); gq.setIndex([0, 1, 2, 0, 2, 3]); gq.computeVertexNormals();
        var N = gq.attributes.normal; if (N.getY(0) < -0.01) { gq.setIndex([0, 2, 1, 0, 3, 2]); gq.computeVertexNormals(); }
        var k = new THREE.Mesh(gq, m); k.receiveShadow = shadow !== false; holder.add(k); disp.push(gq); return k;
      }
      var nearT = lawnTex(false), farT = lawnTex(true), stT = stoneTex('dressed'); disp.push(nearT, farT, stT);
      var nearM = new THREE.MeshStandardMaterial({ map: nearT, roughness: 1, color: lin(0xcdd6a8), side: THREE.DoubleSide }), farM = new THREE.MeshStandardMaterial({ map: farT, roughness: 1, color: lin(0xd6dfae), side: THREE.DoubleSide }),
        stM = new THREE.MeshStandardMaterial({ map: stT, roughness: 0.95, color: lin(0xb3a990), side: THREE.DoubleSide }), sandM = new THREE.MeshStandardMaterial({ color: lin(0xd9b97e), roughness: 1, side: THREE.DoubleSide });
      disp.push(nearM, farM, stM, sandM);
      var TA = -400, TB = 1000, FL = 0.85;
      quad(nearM, [[TA, -500, 0], [TB, -500, 0], [TB, 0, 0], [TA, 0, 0]], 2.4);
      quad(stM, [[TA, 0, 0.001], [TB, 0, 0.001], [TB, 0.28, 0.001], [TA, 0.28, 0.001]], 1.6); quad(stM, [[TA, 0.28, 0], [TB, 0.28, 0], [TB, 0.28, WY - 0.2], [TA, 0.28, WY - 0.2]], 1.6);
      quad(stM, [[TA, RW, WY - 0.2], [TB, RW, WY - 0.2], [TB, RW, 0.15], [TA, RW, 0.15]], 1.6); quad(stM, [[TA, RW, 0.15], [TB, RW, 0.15], [TB, RW + 0.4, 0.15], [TA, RW + 0.4, 0.15]], 1.6);
      quad(farM, [[TA, RW + 0.4, 0.15], [TB, RW + 0.4, 0.15], [TB, RW + 4.6, FL], [TA, RW + 4.6, FL]], 3.2);
      quad(farM, [[TA, RW + 4.6, FL], [TB, RW + 4.6, FL], [TB, 1200, FL], [TA, 1200, FL]], 6.4);
      quad(sandM, [[TA, RW + 5.6, FL + 0.006], [TB, RW + 5.6, FL + 0.006], [TB, RW + 7.3, FL + 0.006], [TA, RW + 7.3, FL + 0.006]], 3);
      /* the iron estate fence along the near bank */
      var ironM = new THREE.MeshStandardMaterial({ color: lin(0x23262a), roughness: 0.6, metalness: 0.6 }); disp.push(ironM);
      var FA = Math.atan2(Dv[0], Dv[1]), F0 = 6.4, F1 = 52, PN = Math.round((F1 - F0) / 2.2), posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.86, 0.01), ironM, PN + 1), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), FA), V = new THREE.Vector3(), SC = new THREE.Vector3(1, 1, 1);
      for (i = 0; i <= PN; i++) { var fp = W(F0 + (F1 - F0) * i / PN, -1.0); M4.compose(V.set(fp[0], 0.43, fp[1]), Q, SC); posts.setMatrixAt(i, M4); }
      posts.castShadow = true; holder.add(posts); disp.push(posts.geometry);
      var fm = W((F0 + F1) / 2, -1.0); [0.18, 0.38, 0.58, 0.72, 0.85].forEach(function (h, k) { var w = new THREE.Mesh(new THREE.BoxGeometry(k === 4 ? 0.018 : 0.008, k === 4 ? 0.018 : 0.008, F1 - F0), ironM); w.position.set(fm[0], h, fm[1]); w.rotation.y = FA; w.castShadow = true; holder.add(w); });
      /* (the punt is a thing of the layout now: cam-punt) */
      var var1 = new THREE.MeshStandardMaterial({ color: lin(0x9a5526), roughness: 0.45 }); disp.push(var1);
      var mp = W(6.4, 0.5), post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.5, 10), var1); post.position.set(mp[0], WY + 0.35, mp[1]); post.castShadow = true; holder.add(post);
      /* light: the afternoon sun high on the left, as in the picture */
      var hemi = new THREE.HemisphereLight(0xd8eaff, 0x86a050, 0.8); holder.add(hemi);
      var sun = new THREE.DirectionalLight(0xfff4de, 1.25); sun.position.set(-7, 12, 5); sun.target.position.set(1, 0, -3);
      sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -12; sc.right = 12; sc.top = 12; sc.bottom = -12; sc.near = 0.5; sc.far = 40; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
      holder.add(sun); holder.add(sun.target);
      scene.fog = null; scene.background = new THREE.Color(0x7fb4ea);
      var NL = nightLights(hemi, sun), TM = liveTime(function (n) { BU.uN.value = n; waterU.uN.value = n; skyM.uniforms.uN.value = n; NL(n); });
      back.onBeforeRender = function (r, s, cam) { window.SpatialAmbPan = { night: BU.uN.value > 0.6 }; };
      var A = PT.anchors(0.95); A['desk.quill'] = { p: [T1[0] - 0.12, TY, T1[1] - 0.22], ry: -0.3 };
      var B = [-2.2, -0.4, 1.4, 3.2];
      return {
        id: 'cambridge-backs', name: 'Cambridge · The Backs', group: g, holder: holder, far: 4000, size: { W: 3.0, D: 2.6, H: 6 },
        anchors: A, avatar: PT.avatar, start: { pos: EYE.slice(), yaw: 0, pitch: -0.06 }, startV: 1, bounds: B,
        desk: { pos: EYE.slice(), look: [T1[0], 0.8, T1[1]] }, solids: [], areas: [B], credit: 'Cambridge · the Backs by the Cam — after the user\'s picture',
        surfaces: [], dress: null, view: view, realistic: false, movable: false,
        upgrade: { v: 3, fn: function (L) { L.extras = (L.extras || []).filter(function (e) { return e.uid < 9921 || e.uid > 9939; }).concat(JSON.parse(JSON.stringify(ITEMS))); OUT_HIDE.forEach(function (id) { L[id] = { stashed: true }; }); } },
        defaultLayout: function () { return { extras: JSON.parse(JSON.stringify(ITEMS)) }; },
        setTime: function (m) { TM.set(m); }, tick: function (t) { waterU.uT.value = t; BU.uT.value = t; skyM.uniforms.uT.value = t; TM.step(); },
        dispose: function () { disp.forEach(function (d) { try { d.dispose(); } catch (er) {} }); SR.disposeTree(holder); scene.background = null; try { delete window.SpatialAmbPan; } catch (er) {} }
      };
    }
    SR.register({ id: 'cambridge-backs', name: 'Cambridge · The Backs', zh: '剑桥 · 康河后园', icon: '🎓', build: build });
  })();
  /* ───────── Santorini · a terrace above Oia (2026-11-14, after the user's panorama) ─────────
     A whitewashed terrace with a low rounded parapet, high over the caldera: a small white table with the MacBook and a
     coffee, two blue taverna chairs, bougainvillea in terracotta pots. Everything beyond the parapet is the panorama
     itself (the blue domes, the white town, the sea, the islands, the sun in the cloud) on a wide arc — 150° of it, so
     you can turn a long way. The lens and the look stay inside the picture (room.view). The rest of the room waits in the backpack. */
  (function () {
    var IMG = 'scenic-environments/outdoor/santorini-oia/backdrop.jpg', IW = 2906, IH = 1032, HY = 501, ARC = 150 * D2R, PPR = IW / ARC, TOP = HY / PPR, LOW = (IH - 2 - HY) / PPR;
    var T1 = [0.75, -0.75], TY = 0.72, RT = 3.2, ITEMS = [
      { kind: 'san-table', title: '白色小圆桌', p: [T1[0], 0, T1[1]], ry: 0, uid: 9941 },
      { kind: 'san-chair', title: '蓝色木椅', p: [T1[0] - 0.05, 0, T1[1] + 0.72], ry: Math.PI, uid: 9942 }, { kind: 'san-chair', title: '蓝色木椅', p: [T1[0] + 0.78, 0, T1[1] - 0.1], ry: -Math.PI / 2 - 0.3, uid: 9943 },
      { kind: 'out-macbook', title: 'MacBook', p: [T1[0] - 0.05, TY, T1[1] + 0.02], ry: Math.atan2(-T1[0], 1.0 - T1[1]), uid: 9944 },
      { kind: 'out-coffee', title: '咖啡杯', p: [T1[0] + 0.25, TY, T1[1] + 0.14], ry: 0.5, uid: 9945 },
      { kind: 'hob-lantern', title: '铜提灯', p: [T1[0] + 0.2, TY, T1[1] - 0.2], ry: 0.3, uid: 9946 },
      { kind: 'san-bougainvillea', title: '三角梅盆栽', p: [-1.7, 0, -1.55], ry: 0, uid: 9947 }, { kind: 'san-bougainvillea', title: '三角梅盆栽', p: [2.05, 0, -1.2], ry: 1.3, uid: 9948 }, { kind: 'san-bougainvillea', title: '三角梅盆栽', p: [-2.75, 0, -0.2], ry: 2.6, uid: 9949 }];
    var view = {
      fov: function (a) { return 2 * Math.atan(Math.min(Math.tan(24 * D2R), Math.tan(34 * D2R) / Math.max(0.3, a))) / D2R; },
      clamp: function (a, f) { var hv = f * D2R / 2, hh = Math.atan(Math.tan(hv) * a), Y = Math.max(0, ARC / 2 * 0.98 - hh), up = TOP * 0.98 - hv; return { y0: -Y, y1: Y, p0: Math.min(-0.5, up), p1: up }; } };
    function build(scene) {
      var holder = new THREE.Group(); holder.name = 'env-santorini-oia'; scene.add(holder);
      var g = new THREE.Group(); holder.add(g); var disp = [], EYE = [0, 1.5, 1.0], i, j;
      PT.theme(null);
      var tex = new THREE.TextureLoader().load(siteBase() + IMG); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; disp.push(tex);
      /* the panorama: the whole picture on an arc round where you stand, its sea horizon at eye level */
      var RB = 900, NA = 120, NE = 32, bg = new THREE.BufferGeometry(), bp = [], bu = [], bi = [];
      for (j = 0; j <= NE; j++) for (i = 0; i <= NA; i++) {
        var az = (i / NA - 0.5) * ARC, el = -LOW + (TOP + LOW) * j / NE;
        bp.push(EYE[0] + Math.sin(az) * RB, EYE[1] + Math.tan(el) * RB, EYE[2] - Math.cos(az) * RB);
        bu.push(i / NA, 1 - (HY - el * PPR) / IH);
      }
      for (j = 0; j < NE; j++) for (i = 0; i < NA; i++) { var a0 = j * (NA + 1) + i; bi.push(a0, a0 + 1, a0 + NA + 1, a0 + 1, a0 + NA + 2, a0 + NA + 1); }
      bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); bg.setIndex(bi); disp.push(bg);
      var backM = liveBackM({ tex: tex, IW: IW, IH: IH, HY: HY, K: 1.0, G: 0.07,
        water: 'step(' + (HY + 4) + '.0, row) * smoothstep(0.03, 0.12, c0.b - c0.r * 1.25) * (1.0 - step(length(vec2((u - 0.553) / 0.085, (row - 836.0) / 195.0)), 1.0)) * (1.0 - step(length(vec2((u - 0.427) / 0.03, (row - 700.0) / 62.0)), 1.0))',   // the sea, not the blue domes
        sky: 'step(row, ' + (HY - 8) + '.0) * smoothstep(0.0, 0.1, c.b - c.r * 1.15)', LT: 0.9,
        lights: 'smoothstep(0.72, 0.88, lum) * ((u < 0.25 || u > 0.7) ? step(270.0, row) : step(' + (HY + 50) + '.0, row)) * (1.0 - step(0.26, u) * step(u, 0.5) * step(row, 870.0))' }), BU = backM.uniforms;   // in the dark the town's lights come on
      disp.push(backM);
      var back = new THREE.Mesh(bg, backM); back.frustumCulled = false; back.renderOrder = -10; holder.add(back);
      /* the terrace: whitewash underfoot, a low rounded parapet round the front, the wall dropping away below it */
      var c = document.createElement('canvas'); c.width = c.height = 512; var x = c.getContext('2d');
      x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, 512, 512);
      for (i = 0; i < 260; i++) { x.fillStyle = 'rgba(' + (200 + Math.random() * 40 | 0) + ',' + (198 + Math.random() * 40 | 0) + ',' + (190 + Math.random() * 40 | 0) + ',.16)'; x.beginPath(); x.ellipse(Math.random() * 512, Math.random() * 512, 10 + Math.random() * 50, 8 + Math.random() * 30, Math.random() * 3, 0, 6.3); x.fill(); }
      for (i = 0; i < 30; i++) { x.strokeStyle = 'rgba(150,145,135,.12)'; x.beginPath(); var cx = Math.random() * 512, cy = Math.random() * 512; x.moveTo(cx, cy); x.lineTo(cx + (Math.random() - 0.5) * 120, cy + (Math.random() - 0.5) * 120); x.stroke(); }
      var wT = new THREE.CanvasTexture(c); wT.encoding = THREE.sRGBEncoding; wT.wrapS = wT.wrapT = THREE.RepeatWrapping; wT.repeat.set(3, 3); wT.anisotropy = 8; disp.push(wT);
      var whM = new THREE.MeshStandardMaterial({ map: wT, roughness: 0.95, color: lin(0xf6f3ec) }), whS = new THREE.MeshStandardMaterial({ roughness: 0.95, color: lin(0xf3f0e8), side: THREE.DoubleSide }); disp.push(whM, whS);
      var fgT = stoneTex('flags'); fgT.repeat.set(3.2, 3.2); disp.push(fgT); var flM = new THREE.MeshStandardMaterial({ map: fgT, roughness: 0.95, color: lin(0xfff8ea) }); disp.push(flM);
      var fl = new THREE.Mesh(new THREE.CircleGeometry(RT + 0.05, 72), flM); fl.rotation.x = -Math.PI / 2; fl.position.set(EYE[0], 0, EYE[2]); fl.receiveShadow = true; g.add(fl); disp.push(fl.geometry);
      var bk = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), flM); bk.rotation.x = -Math.PI / 2; bk.position.set(0, -0.001, EYE[2] + 5); bk.receiveShadow = true; g.add(bk); disp.push(bk.geometry);
      var pr = [[RT, 0], [RT, 0.26], [RT + 0.03, 0.32], [RT + 0.09, 0.355], [RT + 0.17, 0.355], [RT + 0.23, 0.32], [RT + 0.26, 0.26], [RT + 0.26, -6]].map(function (q) { return new THREE.Vector2(q[0], q[1]); });
      var par = new THREE.Mesh(new THREE.LatheGeometry(pr, 96, Math.PI - 105 * D2R, 210 * D2R), whS); par.position.set(EYE[0], 0, EYE[2]); par.castShadow = par.receiveShadow = true; holder.add(par); disp.push(par.geometry);
      [-1, 1].forEach(function (sd) {                                                                   // where the parapet ends: a square pier each side, a blue pot on it
        var a = sd * 105 * D2R, px = EYE[0] + Math.sin(a) * (RT + 0.13), pz = EYE[2] - Math.cos(a) * (RT + 0.13);
        var pier = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.7, 0.5), whS); pier.position.set(px, 0.25, pz); pier.rotation.y = -a; pier.castShadow = true; holder.add(pier); });
      /* (the bougainvillea pots are things of the layout now: san-bougainvillea) */
      /* light: the bright Aegean day; the sun where the picture has it, ahead on the left, so shadows fall towards you */
      var hemi = new THREE.HemisphereLight(0xeaf3ff, 0xd8d2c4, 0.95); holder.add(hemi);
      var sun = new THREE.DirectionalLight(0xfff3dc, 1.05); sun.position.set(-3.2, 5.2, -7.5); sun.target.position.set(0.3, 0, -0.5);
      sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -7; sc.right = 7; sc.top = 7; sc.bottom = -7; sc.near = 0.5; sc.far = 30; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
      holder.add(sun); holder.add(sun.target);
      scene.fog = null; scene.background = new THREE.Color(0x2f6fc0);
      var NL = nightLights(hemi, sun), TM = liveTime(function (n) { BU.uN.value = n; NL(n); });
      back.onBeforeRender = function (r, s, cam) { window.SpatialAmbPan = { night: BU.uN.value > 0.6 }; };
      var A = PT.anchors(0.95); A['desk.quill'] = { p: [T1[0] - 0.26, TY, T1[1] - 0.14], ry: -0.3 };
      var B = [-1.8, -0.9, 1.8, 3.0];
      return {
        id: 'santorini-oia', name: 'Santorini · Terrace above Oia', group: g, holder: holder, far: 3000, size: { W: 3.0, D: 2.6, H: 6 },
        anchors: A, avatar: PT.avatar, start: { pos: EYE.slice(), yaw: 0, pitch: -0.12 }, startV: 1, bounds: B,
        desk: { pos: EYE.slice(), look: [T1[0], 0.8, T1[1]] }, solids: [], areas: [B], credit: 'Santorini · a terrace above Oia — after the user\'s panorama',
        surfaces: [], dress: null, view: view, realistic: false, movable: false,
        upgrade: { v: 3, fn: function (L) { L.extras = (L.extras || []).filter(function (e) { return e.uid < 9941 || e.uid > 9959; }).concat(JSON.parse(JSON.stringify(ITEMS))); OUT_HIDE.forEach(function (id) { L[id] = { stashed: true }; }); } },
        defaultLayout: function () { return { extras: JSON.parse(JSON.stringify(ITEMS)) }; },
        setTime: function (m) { TM.set(m); }, tick: function (t) { BU.uT.value = t; TM.step(); },
        dispose: function () { disp.forEach(function (d) { try { d.dispose(); } catch (er) {} }); SR.disposeTree(holder); scene.background = null; try { delete window.SpatialAmbPan; } catch (er) {} }
      };
    }
    SR.register({ id: 'santorini-oia', name: 'Santorini · Terrace above Oia', zh: '圣托里尼 · 伊亚露台', icon: '⛪', build: build });
  })();
  /* ───────── Lauterbrunnen · a chalet balcony over the valley (2026-11-14, after the user's picture) ─────────
     A timber balcony high above the village: boards underfoot, a low rail with clear glass under it so nothing stands in
     the view, window boxes of red geraniums along the edge, a wooden table with the MacBook, a coffee and a cowbell.
     Everything beyond the rail is the picture itself (the cliffs, the Staubbach fall, the snow at the head of the valley,
     the village and the river below) on an arc — you look down into it. The lens and the look stay inside the picture
     (room.view). The rest of the room waits in the backpack. */
  (function () {
    var IMG = 'scenic-environments/outdoor/lauterbrunnen/backdrop.jpg', IW = 2048, IH = 1152, HY = 410, ARC = 100 * D2R, PPR = IW / ARC, TOP = HY / PPR, LOW = (IH - 2 - HY) / PPR;
    var T1 = [0.3, -0.9], TY = 0.75, ZF = -1.75, ITEMS = [
      { kind: 'out-wood-table', title: '木桌', p: [T1[0], 0, T1[1]], ry: 0, uid: 9961 }, { kind: 'out-wood-chair', title: '木椅', p: [T1[0], 0, T1[1] + 0.62], ry: Math.PI, uid: 9962 },
      { kind: 'out-macbook', title: 'MacBook', p: [T1[0], TY, T1[1] + 0.05], ry: 0, uid: 9963 }, { kind: 'out-coffee', title: '咖啡杯', p: [T1[0] + 0.42, TY, T1[1] + 0.12], ry: 0.4, uid: 9964 },
      { kind: 'swiss-bell', title: '牛铃', p: [T1[0] - 0.42, TY, T1[1] + 0.02], ry: -0.3, uid: 9965 }].concat(
      [-4.5, -2.7, -1.35, 2.25, 3.6, 5.4].map(function (cx, k) { return { kind: 'swiss-flowerbox', title: '天竺葵花箱', p: [cx, 0, ZF + 0.22], ry: 0, uid: 9966 + k }; }));
    var view = {
      fov: function (a) { return 2 * Math.atan(Math.min(Math.tan(24 * D2R), Math.tan(34 * D2R) / Math.max(0.3, a))) / D2R; },
      clamp: function (a, f) { var hv = f * D2R / 2, hh = Math.atan(Math.tan(hv) * a), Y = Math.max(0, ARC / 2 * 0.98 - hh), up = TOP * 0.98 - hv; return { y0: -Y, y1: Y, p0: Math.min(-0.5, up), p1: up }; } };
    function build(scene) {
      var holder = new THREE.Group(); holder.name = 'env-lauterbrunnen'; scene.add(holder);
      var g = new THREE.Group(); holder.add(g); var disp = [], EYE = [0, 1.5, 1.0], i, j;
      PT.theme(null);
      var tex = new THREE.TextureLoader().load(siteBase() + IMG); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; disp.push(tex);
      var RB = 900, NA = 96, NE = 40, bg = new THREE.BufferGeometry(), bp = [], bu = [], bi = [];
      for (j = 0; j <= NE; j++) for (i = 0; i <= NA; i++) {
        var az = (i / NA - 0.5) * ARC, el = -LOW + (TOP + LOW) * j / NE;
        bp.push(EYE[0] + Math.sin(az) * RB, EYE[1] + Math.tan(el) * RB, EYE[2] - Math.cos(az) * RB);
        bu.push(i / NA, 1 - (HY - el * PPR) / IH);
      }
      for (j = 0; j < NE; j++) for (i = 0; i < NA; i++) { var a0 = j * (NA + 1) + i; bi.push(a0, a0 + 1, a0 + NA + 1, a0 + 1, a0 + NA + 2, a0 + NA + 1); }
      bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); bg.setIndex(bi); disp.push(bg);
      var backM = liveBackM({ tex: tex, IW: IW, IH: IH, HY: HY, LT: 0.9,
        /* the Staubbach falls: the white of it streams down; low cloud drifts through the valley */
        extra: '  { float l1 = dot(c, vec3(0.333)); float wf = smoothstep(0.735, 0.755, u) * (1.0 - smoothstep(0.785, 0.805, u)) * (1.0 - smoothstep(430.0, 500.0, row)) * smoothstep(0.5, 0.75, l1);' +
          ' c += wf * 0.2 * (vn(vec2(u * 900.0, row * 0.035 - uT * 2.2)) - 0.45);' +
          ' float ws = vn(vec2(u * 5.0 - uT * 0.01, row * 0.006)) * vn(vec2(u * 11.0 + uT * 0.006, row * 0.012 + 3.0)); c = mix(c, vec3(0.93, 0.95, 0.97), smoothstep(250.0, 380.0, row) * (1.0 - smoothstep(480.0, 640.0, row)) * smoothstep(0.3, 0.62, ws) * 0.5); }',
        sky: 'step(row, 185.0) * smoothstep(0.62, 0.8, lum) * step(0.28, u) * step(u, 0.62)',
        lights: 'step(560.0, row) * step(row, 1040.0) * smoothstep(0.12, 0.3, lum) * max(smoothstep(0.0, 0.06, c.r - c.g * 0.97), smoothstep(0.7, 0.85, lum))' }), BU = backM.uniforms;   // in the dark the village's lights come on
      disp.push(backM);
      var back = new THREE.Mesh(bg, backM); back.frustumCulled = false; back.renderOrder = -10; holder.add(back);
      /* the balcony: boards, a fascia, a low rail on slim posts with clear glass under it */
      var bT = stoneTex('boards'); bT.repeat.set(7, 4); disp.push(bT); var sT = stoneTex('boards'); sT.repeat.set(1, 6); disp.push(sT);
      var deckM = new THREE.MeshStandardMaterial({ map: bT, roughness: 0.82, color: lin(0xc9a074) }), darkM = new THREE.MeshStandardMaterial({ map: sT, roughness: 0.8, color: lin(0x7a5234) }),
        glassM = new THREE.MeshStandardMaterial({ color: 0xeaf4f8, transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0.1, depthWrite: false }); disp.push(deckM, darkM, glassM);
      function bx(m, x, y, z, w, h, d) { var k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; holder.add(k); return k; }
      var HW = 7.5, deck = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, 8), deckM); deck.rotation.x = -Math.PI / 2; deck.position.set(0, 0, ZF + 4); deck.receiveShadow = true; g.add(deck); disp.push(deck.geometry);
      bx(darkM, 0, -0.5, ZF - 0.04, HW * 2, 1.0, 0.08);
      bx(darkM, 0, 0.38, ZF + 0.05, HW * 2, 0.05, 0.09); bx(darkM, 0, 0.03, ZF + 0.05, HW * 2, 0.06, 0.07);
      var gl = bx(glassM, 0, 0.2, ZF + 0.05, HW * 2, 0.3, 0.012); gl.castShadow = false;
      for (i = -4; i <= 4; i++) bx(darkM, i * 1.8 + 0.9, 0.2, ZF + 0.05, 0.05, 0.36, 0.05);
      /* (the window boxes of geraniums are things of the layout now: swiss-flowerbox) */
      /* light: a soft bright day under high cloud, as in the picture */
      var hemi = new THREE.HemisphereLight(0xf2f6ff, 0x9a8a6c, 0.95); holder.add(hemi);
      var sun = new THREE.DirectionalLight(0xfff6e6, 0.9); sun.position.set(4, 8, 3); sun.target.position.set(0, 0, -0.8);
      sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -8; sc.right = 8; sc.top = 8; sc.bottom = -8; sc.near = 0.5; sc.far = 30; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
      holder.add(sun); holder.add(sun.target);
      scene.fog = null; scene.background = new THREE.Color(0xcfdde8);
      var NL = nightLights(hemi, sun), TM = liveTime(function (n) { BU.uN.value = n; NL(n); });
      back.onBeforeRender = function (r, s, cam) { fv.set(140, 40, -270).applyMatrix4(cam.matrixWorldInverse); window.SpatialAmbPan = { fall: Math.max(-1, Math.min(1, fv.x / fv.length() * 1.4)), gain: fv.z > 0 ? 0.55 : 1, night: BU.uN.value > 0.6 }; };
      var fv = new THREE.Vector3();
      var A = PT.anchors(0.95); A['desk.quill'] = { p: [T1[0] + 0.36, TY, T1[1] - 0.2], ry: -0.3 };
      var B = [-2.6, -0.2, 2.6, 3.4];
      return {
        id: 'lauterbrunnen', name: 'Lauterbrunnen · Chalet Balcony', group: g, holder: holder, far: 3000, size: { W: 3.0, D: 2.6, H: 6 },
        anchors: A, avatar: PT.avatar, start: { pos: EYE.slice(), yaw: 0, pitch: -0.16 }, startV: 1, bounds: B,
        desk: { pos: EYE.slice(), look: [T1[0], 0.8, T1[1]] }, solids: [], areas: [B], credit: 'Lauterbrunnen · a chalet balcony over the valley — after the user\'s picture',
        surfaces: [], dress: null, view: view, realistic: false, movable: false,
        upgrade: { v: 2, fn: function (L) { L.extras = (L.extras || []).filter(function (e) { return e.uid < 9961 || e.uid > 9979; }).concat(JSON.parse(JSON.stringify(ITEMS))); OUT_HIDE.forEach(function (id) { L[id] = { stashed: true }; }); } },
        defaultLayout: function () { return { extras: JSON.parse(JSON.stringify(ITEMS)) }; },
        setTime: function (m) { TM.set(m); }, tick: function (t) { BU.uT.value = t; TM.step(); },
        dispose: function () { disp.forEach(function (d) { try { d.dispose(); } catch (er) {} }); SR.disposeTree(holder); scene.background = null; try { delete window.SpatialAmbPan; } catch (er) {} }
      };
    }
    SR.register({ id: 'lauterbrunnen', name: 'Lauterbrunnen · Chalet Balcony', zh: '劳特布龙嫩 · 木屋阳台', icon: '🏔', build: build });
  })();
  /* ───────── Maroon Bells · a deck on the lake shore (2026-11-14, after the user's picture) ─────────
     A timber platform at the water's edge in autumn: boards underfoot, no rail — only two mooring posts and a rope —
     a wooden table with the MacBook, a coffee and a lantern, a lounge chair turned to the lake, aspen leaves blown onto
     the boards. Everything beyond the edge is the picture itself (the snow peaks, the gold aspens, the still lake and the
     mountains mirrored in it) on an arc. The lens and the look stay inside the picture (room.view). */
  (function () {
    var IMG = 'scenic-environments/outdoor/maroon-bells/backdrop.jpg', IW = 2000, IH = 1205, HY = 640, ARC = 100 * D2R, PPR = IW / ARC, TOP = HY / PPR, LOW = (IH - 2 - HY) / PPR;
    var T1 = [0.45, -0.9], TY = 0.75, ZF = -1.75, ITEMS = [
      { kind: 'out-wood-table', title: '木桌', p: [T1[0], 0, T1[1]], ry: 0, uid: 9981 }, { kind: 'out-wood-chair', title: '木椅', p: [T1[0], 0, T1[1] + 0.62], ry: Math.PI, uid: 9982 },
      { kind: 'out-macbook', title: 'MacBook', p: [T1[0], TY, T1[1] + 0.05], ry: 0, uid: 9983 }, { kind: 'out-coffee', title: '咖啡杯', p: [T1[0] + 0.42, TY, T1[1] + 0.12], ry: 0.4, uid: 9984 },
      { kind: 'hob-lantern', title: '铜提灯', p: [T1[0] - 0.44, TY, T1[1] - 0.05], ry: 0.3, uid: 9985 },
      { kind: 'deck-lounge', title: '湖畔休闲椅', p: [-1.75, 0, -0.75], ry: Math.PI - 0.35, uid: 9986 }];
    var view = {
      fov: function (a) { return 2 * Math.atan(Math.min(Math.tan(24 * D2R), Math.tan(34 * D2R) / Math.max(0.3, a))) / D2R; },
      clamp: function (a, f) { var hv = f * D2R / 2, hh = Math.atan(Math.tan(hv) * a), Y = Math.max(0, ARC / 2 * 0.98 - hh), up = TOP * 0.98 - hv; return { y0: -Y, y1: Y, p0: Math.min(-0.5, up), p1: up }; } };
    function build(scene) {
      var holder = new THREE.Group(); holder.name = 'env-maroon-bells'; scene.add(holder);
      var g = new THREE.Group(); holder.add(g); var disp = [], EYE = [0, 1.5, 1.0], i, j;
      PT.theme(null);
      var tex = new THREE.TextureLoader().load(siteBase() + IMG); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; disp.push(tex);
      var RB = 900, NA = 96, NE = 40, bg = new THREE.BufferGeometry(), bp = [], bu = [], bi = [];
      for (j = 0; j <= NE; j++) for (i = 0; i <= NA; i++) {
        var az = (i / NA - 0.5) * ARC, el = -LOW + (TOP + LOW) * j / NE;
        bp.push(EYE[0] + Math.sin(az) * RB, EYE[1] + Math.tan(el) * RB, EYE[2] - Math.cos(az) * RB);
        bu.push(i / NA, 1 - (HY - el * PPR) / IH);
      }
      for (j = 0; j < NE; j++) for (i = 0; i < NA; i++) { var a0 = j * (NA + 1) + i; bi.push(a0, a0 + 1, a0 + NA + 1, a0 + 1, a0 + NA + 2, a0 + NA + 1); }
      bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); bg.setIndex(bi); disp.push(bg);
      var backM = liveBackM({ tex: tex, IW: IW, IH: IH, HY: HY, K: 0.75, G: 0.02,
        water: 'smoothstep(' + (HY + 6) + '.0, ' + (HY + 44) + '.0, row)',
        sky: 'step(row, ' + (HY - 60) + '.0) * smoothstep(0.2, 0.34, c.b - max(c.r, c.g))' }), BU = backM.uniforms;
      disp.push(backM);
      var back = new THREE.Mesh(bg, backM); back.frustumCulled = false; back.renderOrder = -10; holder.add(back);
      /* the platform: weathered boards to the water's edge, an edge beam, two mooring posts and a rope between them */
      var bT = stoneTex('boards'); bT.repeat.set(7, 4); disp.push(bT); var sT = stoneTex('boards'); sT.repeat.set(1, 6); disp.push(sT);
      var deckM = new THREE.MeshStandardMaterial({ map: bT, roughness: 0.88, color: lin(0xb49a7c) }), darkM = new THREE.MeshStandardMaterial({ map: sT, roughness: 0.85, color: lin(0x6b5038) }),
        ropeM = new THREE.MeshStandardMaterial({ color: lin(0xcbb78c), roughness: 0.95 }); disp.push(deckM, darkM, ropeM);
      function bx(m, x, y, z, w, h, d) { var k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; holder.add(k); return k; }
      var HW = 7.5, deck = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, 8), deckM); deck.rotation.x = -Math.PI / 2; deck.position.set(0, 0, ZF + 4); deck.receiveShadow = true; g.add(deck); disp.push(deck.geometry);
      bx(darkM, 0, -0.5, ZF - 0.04, HW * 2, 1.0, 0.08); bx(darkM, 0, 0.035, ZF + 0.07, HW * 2, 0.07, 0.14);
      var PX = [-2.9, 2.9]; PX.forEach(function (x) { var p = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.62, 12), darkM); p.position.set(x, 0.31, ZF + 0.12); p.castShadow = true; holder.add(p);
        var c = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.016, 6, 18), ropeM); c.rotation.x = Math.PI / 2; c.position.set(x, 0.42, ZF + 0.12); holder.add(c); });
      var pts = []; for (i = 0; i <= 24; i++) { var u = i / 24; pts.push(new THREE.Vector3(PX[0] + (PX[1] - PX[0]) * u, 0.42 - 0.3 * Math.sin(u * Math.PI), ZF + 0.12)); }
      var rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.014, 6), ropeM); rope.castShadow = true; holder.add(rope); disp.push(rope.geometry);
      /* aspen leaves blown onto the boards */
      var rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(1859);
      var lg = new THREE.CircleGeometry(0.028, 7); lg.rotateX(-Math.PI / 2); disp.push(lg);
      var lfM = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }); disp.push(lfM);
      var NL = 150, lf = new THREE.InstancedMesh(lg, lfM, NL), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E3 = new THREE.Euler(), V = new THREE.Vector3(), SC = new THREE.Vector3(), C3 = new THREE.Color(), golds = [0xf2b705, 0xe89a0c, 0xffd23a, 0xd9780f, 0xc9a227];
      for (i = 0; i < NL; i++) { var lx = (rnd() - 0.5) * 9, lz = ZF + 0.2 + rnd() * rnd() * 4.2, s = 0.7 + rnd() * 0.8; Q.setFromEuler(E3.set((rnd() - 0.5) * 0.5, rnd() * 6.28, (rnd() - 0.5) * 0.5));
        M4.compose(V.set(lx, 0.006 + rnd() * 0.008, lz), Q, SC.set(s, 1, s * (0.8 + rnd() * 0.4))); lf.setMatrixAt(i, M4); lf.setColorAt(i, C3.set(golds[rnd() * 5 | 0]).convertSRGBToLinear()); }
      holder.add(lf);
      /* light: early sun from the right, as on the aspens in the picture; a deep blue sky fills the shade */
      var hemi = new THREE.HemisphereLight(0xcfe0ff, 0x8a7a5c, 0.85); holder.add(hemi);
      var sun = new THREE.DirectionalLight(0xffe9c4, 1.05); sun.position.set(7, 6, 2); sun.target.position.set(0, 0, -0.8);
      sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -8; sc.right = 8; sc.top = 8; sc.bottom = -8; sc.near = 0.5; sc.far = 30; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
      holder.add(sun); holder.add(sun.target);
      scene.fog = null; scene.background = new THREE.Color(0x1f5fb0);
      var NL = nightLights(hemi, sun), TM = liveTime(function (n) { BU.uN.value = n; NL(n); });
      back.onBeforeRender = function (r, s, cam) { window.SpatialAmbPan = { night: BU.uN.value > 0.6 }; };
      var A = PT.anchors(0.95); A['desk.quill'] = { p: [T1[0] + 0.36, TY, T1[1] - 0.2], ry: -0.3 };
      var B = [-2.6, -0.2, 2.6, 3.4];
      return {
        id: 'maroon-bells', name: 'Maroon Bells · Lakeshore Deck', group: g, holder: holder, far: 3000, size: { W: 3.0, D: 2.6, H: 6 },
        anchors: A, avatar: PT.avatar, start: { pos: EYE.slice(), yaw: 0, pitch: 0.0 }, startV: 1, bounds: B,
        desk: { pos: EYE.slice(), look: [T1[0], 0.8, T1[1]] }, solids: [], areas: [B], credit: 'Maroon Bells · a deck on the lake shore — after the user\'s picture',
        surfaces: [], dress: null, view: view, realistic: false, movable: false,
        upgrade: { v: 1, fn: function (L) { L.extras = (L.extras || []).filter(function (e) { return e.uid < 9981 || e.uid > 9999; }).concat(JSON.parse(JSON.stringify(ITEMS))); OUT_HIDE.forEach(function (id) { L[id] = { stashed: true }; }); } },
        defaultLayout: function () { return { extras: JSON.parse(JSON.stringify(ITEMS)) }; },
        setTime: function (m) { TM.set(m); }, tick: function (t) { BU.uT.value = t; TM.step(); },
        dispose: function () { disp.forEach(function (d) { try { d.dispose(); } catch (er) {} }); SR.disposeTree(holder); scene.background = null; try { delete window.SpatialAmbPan; } catch (er) {} }
      };
    }
    SR.register({ id: 'maroon-bells', name: 'Maroon Bells · Lakeshore Deck', zh: '马龙钟山 · 湖畔木平台', icon: '🍂', build: build });
  })();
  /* ───────── Mt Hood · the shore of Trillium Lake at dawn (2026-11-14, after the user's picture) ─────────
     The gravel shore in the first light: a wooden table with the MacBook, a coffee and a lit lantern, a chair, a small
     campfire in a ring of stones. Everything else is the picture itself (the mountain, its mirror in the lake, the mist,
     the fir slopes, the shore rocks) on an arc; the ground at your feet is the picture's own dark gravel carried on,
     melting into it. The lens and the look stay inside the picture (room.view).
     The place is alive, after the way a headset's environment is: the lake ripples and glints, the mist drifts along the
     waterline, birds cross far off, the fire burns and throws sparks; it has a light and a dark (the room's 光线 setting:
     day is the picture's dawn, night is the same shore under stars and a moon, lit by the fire and the lantern), going
     from one to the other slowly; and its sound comes from where things are (the fire pans with your look). */
  (function () {
    var IMG = 'scenic-environments/outdoor/mt-hood/backdrop.jpg', IW = 3072, IH = 1836, HY = 932, ARC = 100 * D2R, PPR = IW / ARC, TOP = HY / PPR, LOW = (IH - 2 - HY) / PPR;
    var T1 = [0.5, -0.9], TY = 0.75, FP = [-1.7, -2.3], ITEMS = [
      { kind: 'out-wood-table', title: '木桌', p: [T1[0], 0, T1[1]], ry: 0, uid: 10001 }, { kind: 'out-wood-chair', title: '木椅', p: [T1[0], 0, T1[1] + 0.62], ry: Math.PI, uid: 10002 },
      { kind: 'out-macbook', title: 'MacBook', p: [T1[0], TY, T1[1] + 0.05], ry: 0, uid: 10003 }, { kind: 'out-coffee', title: '咖啡杯', p: [T1[0] + 0.42, TY, T1[1] + 0.12], ry: 0.4, uid: 10004 },
      { kind: 'hob-lantern', title: '铜提灯', p: [T1[0] - 0.44, TY, T1[1] - 0.05], ry: 0.3, uid: 10005 },
      { kind: 'camp-fire', title: '篝火', p: [FP[0], 0, FP[1]], ry: 0, uid: 10006 }];
    var view = {
      fov: function (a) { return 2 * Math.atan(Math.min(Math.tan(24 * D2R), Math.tan(34 * D2R) / Math.max(0.3, a))) / D2R; },
      clamp: function (a, f) { var hv = f * D2R / 2, hh = Math.atan(Math.tan(hv) * a), Y = Math.max(0, ARC / 2 * 0.98 - hh), up = TOP * 0.98 - hv; return { y0: -Y, y1: Y, p0: Math.min(-0.5, up), p1: up }; } };
    function build(scene) {
      var holder = new THREE.Group(); holder.name = 'env-mt-hood'; scene.add(holder);
      var g = new THREE.Group(); holder.add(g); var disp = [], EYE = [0, 1.5, 1.0], i, j;
      PT.theme(null);
      var tex = new THREE.TextureLoader().load(siteBase() + IMG); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; disp.push(tex);
      var RB = 900, NA = 96, NE = 40, bg = new THREE.BufferGeometry(), bp = [], bu = [], bi = [];
      for (j = 0; j <= NE; j++) for (i = 0; i <= NA; i++) {
        var az = (i / NA - 0.5) * ARC, el = -LOW + (TOP + LOW) * j / NE;
        bp.push(EYE[0] + Math.sin(az) * RB, EYE[1] + Math.tan(el) * RB, EYE[2] - Math.cos(az) * RB);
        bu.push(i / NA, 1 - (HY - el * PPR) / IH);
      }
      for (j = 0; j < NE; j++) for (i = 0; i < NA; i++) { var a0 = j * (NA + 1) + i; bi.push(a0, a0 + 1, a0 + NA + 1, a0 + 1, a0 + NA + 2, a0 + NA + 1); }
      bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); bg.setIndex(bi); disp.push(bg);
      var BU = { uMap: { value: tex }, uT: { value: 0 }, uN: { value: 0 } };
      var backM = new THREE.ShaderMaterial({ uniforms: BU, depthWrite: false, side: THREE.DoubleSide,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: ['uniform sampler2D uMap; uniform float uT; uniform float uN; varying vec2 vUv;',
          'float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
          'float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }',
          'void main(){ float u = vUv.x, row = (1.0 - vUv.y) * ' + IH + '.0;',
          /* the lake (between the far waterline and the near shore, which comes up higher at the rocks left and right): ripples that lengthen towards you, glints */
          '  float endR = 1400.0 - 70.0 * smoothstep(0.40, 0.20, u) - 140.0 * smoothstep(0.70, 0.80, u);',
          '  float w = smoothstep(' + (HY + 2) + '.0, ' + (HY + 46) + '.0, row) * (1.0 - smoothstep(endR - 70.0, endR, row));',
          '  float d = clamp((row - ' + HY + '.0) / ' + (IH - HY) + '.0, 0.0, 1.0);',
          '  float ph = 30.0 * log(d + 0.03) - uT * 0.8 + 6.0 * vn(vec2(u * 26.0, d * 9.0 + uT * 0.05)) + 3.0 * vn(vec2(u * 71.0 - uT * 0.03, d * 30.0)), amp = w * (0.0004 + 0.0026 * d);',
          '  vec3 c = texture2D(uMap, vUv + vec2(cos(ph * 1.3 + u * 70.0) * amp * 0.5, sin(ph) * amp)).rgb;',
          '  c += w * 0.03 * smoothstep(0.8, 1.0, sin(ph * 2.0 + u * 130.0)) * vn(vec2(u * 60.0 + uT * 0.1, d * 40.0));',
          /* the mist along the far waterline, drifting */
          '  float band = smoothstep(' + (HY - 46) + '.0, ' + (HY - 6) + '.0, row) * (1.0 - smoothstep(' + (HY + 10) + '.0, ' + (HY + 90) + '.0, row));',
          '  float m = vn(vec2(u * 9.0 - uT * 0.012, row * 0.012)) * 0.6 + vn(vec2(u * 23.0 + uT * 0.02, row * 0.03)) * 0.4;',
          '  c = mix(c, vec3(0.86, 0.89, 0.92), band * smoothstep(0.35, 0.8, m) * 0.55);',
          /* the dark: the same shore in deep blue, stars where the sky is, a moon and its halo */
          '  float lum = dot(c, vec3(0.3, 0.59, 0.11));',
          '  vec3 nc = pow(c, vec3(1.25)) * vec3(0.10, 0.17, 0.34) + vec3(0.004, 0.008, 0.02);',
          '  float sky = smoothstep(0.42, 0.62, lum) * step(row, (u > 0.25 && u < 0.9) ? 540.0 : ' + (HY - 30) + '.0);',
          '  float s0 = h(floor(vec2(u * 900.0, row * 0.55)));',
          '  nc += vec3(0.9, 0.95, 1.0) * step(0.9965, s0) * (0.55 + 0.45 * sin(uT * (1.5 + s0 * 40.0) + s0 * 90.0)) * sky;',
          '  float md = length(vec2((u - 0.2) * ' + IW + '.0, row - 190.0));',
          '  nc += vec3(0.92, 0.95, 1.0) * (smoothstep(30.0, 26.0, md) * 0.9 + 0.22 * exp(-md / 110.0));',
          '  gl_FragColor = vec4(mix(c, nc, uN), 1.0); }'].join('\n') });
      disp.push(backM);
      var back = new THREE.Mesh(bg, backM); back.frustumCulled = false; back.renderOrder = -10; holder.add(back);
      /* the ground at your feet: the picture's own dark gravel (its colour, read off its lower edge), with sprigs of green,
         fading out at its rim into the picture; a shadow-catcher over it */
      var GR = 3.4, c = document.createElement('canvas'); c.width = c.height = 1024; var x = c.getContext('2d');
      x.fillStyle = 'rgb(34,44,43)'; x.fillRect(0, 0, 1024, 1024);
      for (i = 0; i < 9000; i++) { var v = 20 + Math.random() * 50 | 0; x.fillStyle = 'rgba(' + v + ',' + (v + 8) + ',' + (v + 7) + ',' + (0.25 + Math.random() * 0.4) + ')'; x.beginPath(); x.ellipse(Math.random() * 1024, Math.random() * 1024, 1 + Math.random() * 3.5, 1 + Math.random() * 2.5, Math.random() * 3, 0, 6.3); x.fill(); }
      for (i = 0; i < 700; i++) { x.fillStyle = 'rgba(' + (40 + Math.random() * 30 | 0) + ',' + (70 + Math.random() * 40 | 0) + ',' + (40 + Math.random() * 20 | 0) + ',.55)'; x.beginPath(); x.ellipse(Math.random() * 1024, Math.random() * 1024, 1.5 + Math.random() * 3, 1 + Math.random() * 2, Math.random() * 3, 0, 6.3); x.fill(); }
      x.globalCompositeOperation = 'destination-in'; var rg = x.createRadialGradient(512, 512, 512 * 0.74, 512, 512, 510); rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = rg; x.fillRect(0, 0, 1024, 1024);
      var gT = new THREE.CanvasTexture(c); gT.encoding = THREE.sRGBEncoding; gT.anisotropy = 8; disp.push(gT);
      var gM = new THREE.MeshBasicMaterial({ map: gT, transparent: true, depthWrite: false }); disp.push(gM);
      var gd = new THREE.Mesh(new THREE.PlaneGeometry(GR * 2, GR * 2), gM); gd.rotation.x = -Math.PI / 2; gd.position.set(EYE[0], 0, EYE[2]); gd.renderOrder = -5; g.add(gd); disp.push(gd.geometry);
      var shM = new THREE.ShadowMaterial({ opacity: 0.45 }); disp.push(shM);
      var shd = new THREE.Mesh(new THREE.CircleGeometry(GR, 48), shM); shd.rotation.x = -Math.PI / 2; shd.position.set(EYE[0], 0.003, EYE[2]); shd.receiveShadow = true; shd.renderOrder = -4; holder.add(shd); disp.push(shd.geometry);
      /* birds far out over the lake (in the light only): two wings each, beating, on slow crossings */
      var bdM = new THREE.MeshBasicMaterial({ color: 0x1a1f22, side: THREE.DoubleSide }), wgG = new THREE.BufferGeometry(); disp.push(bdM, wgG);
      wgG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.5, 0, 0, 0.5, 2.2, 0, 0.1], 3));
      var birds = [0, 1, 2, 3, 4].map(function (k) { var b = new THREE.Group(), l = new THREE.Mesh(wgG, bdM), r = new THREE.Mesh(wgG, bdM); r.scale.x = -1; b.add(l); b.add(r); b.userData = { l: l, r: r, k: k, o: k * 37.7, el: 0.1 + (k % 3) * 0.035, sp: 0.011 + k * 0.0017, dir: k % 2 ? 1 : -1 }; b.frustumCulled = false; holder.add(b); return b; });
      /* light: before sunrise — a cool dim sky, the first warm light low from the right where the picture glows */
      var hemi = new THREE.HemisphereLight(0xc4d2e6, 0x3a403c, 0.6); holder.add(hemi);
      var sun = new THREE.DirectionalLight(0xffd9a8, 0.6); sun.position.set(6, 3.2, -5); sun.target.position.set(0, 0, -0.6);
      sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -7; sc.right = 7; sc.top = 7; sc.bottom = -7; sc.near = 0.5; sc.far = 30; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
      holder.add(sun); holder.add(sun.target);
      scene.fog = null; scene.background = new THREE.Color(0x222c2b);
      /* light and dark: the room's 光线 setting; it goes over slowly */
      var nT = 0, nV = 0, cD = [new THREE.Color(0xc4d2e6), new THREE.Color(0xffd9a8)], cN = [new THREE.Color(0x5a78b8), new THREE.Color(0x9ab4ff)], fv = new THREE.Vector3();
      function tod(m) { if (m === 'night') return 1; if (m === 'dusk') return 0.5; if (m === 'day') return 0; var hr = new Date().getHours() + new Date().getMinutes() / 60; return hr < 5.5 || hr >= 20.5 ? 1 : hr < 6.5 ? (6.5 - hr) : hr >= 19 ? (hr - 19) / 1.5 : 0; }
      function shade() { BU.uN.value = nV; gM.color.setRGB(1 - 0.84 * nV, 1 - 0.76 * nV, 1 - 0.6 * nV); shM.opacity = 0.45 * (1 - 0.5 * nV);
        hemi.intensity = 0.6 - 0.42 * nV; hemi.color.copy(cD[0]).lerp(cN[0], nV); sun.intensity = 0.6 - 0.5 * nV; sun.color.copy(cD[1]).lerp(cN[1], nV); }
      back.onBeforeRender = function (r, s, cam) { fv.set(FP[0], 0.3, FP[1]).applyMatrix4(cam.matrixWorldInverse); var dd = Math.max(0.5, fv.length());
        window.SpatialAmbPan = { fire: Math.max(-1, Math.min(1, fv.x / dd * 1.3)), gain: Math.max(0.25, Math.min(1, 2.4 / dd)) * (fv.z > 0 ? 0.6 : 1), night: nV > 0.6 }; };
      var A = PT.anchors(0.95); A['desk.quill'] = { p: [T1[0] + 0.36, TY, T1[1] - 0.2], ry: -0.3 };
      var B = [-1.2, 0.2, 1.2, 2.4];
      return {
        id: 'mt-hood', name: 'Mt Hood · Trillium Lake Shore', group: g, holder: holder, far: 3000, size: { W: 3.0, D: 2.6, H: 6 },
        anchors: A, avatar: PT.avatar, start: { pos: EYE.slice(), yaw: 0, pitch: -0.06 }, startV: 1, bounds: B,
        desk: { pos: EYE.slice(), look: [T1[0], 0.8, T1[1]] }, solids: [], areas: [B], credit: 'Mt Hood · the shore of Trillium Lake at dawn — after the user\'s picture',
        surfaces: [], dress: null, view: view, realistic: false, movable: false,
        upgrade: { v: 2, fn: function (L) { L.extras = (L.extras || []).filter(function (e) { return e.uid < 10001 || e.uid > 10019; }).concat(JSON.parse(JSON.stringify(ITEMS))); OUT_HIDE.forEach(function (id) { L[id] = { stashed: true }; }); } },
        defaultLayout: function () { return { extras: JSON.parse(JSON.stringify(ITEMS)) }; },
        setTime: function (m) { var first = nT === 0 && nV === 0 && !BU.uT.value; nT = tod(m || 'auto'); if (first) { nV = nT; shade(); } },
        tick: function (t) { BU.uT.value = t; if (Math.abs(nV - nT) > 0.002) { nV += Math.max(-0.006, Math.min(0.006, nT - nV)); shade(); }
          birds.forEach(function (b) { var u = b.userData, a = (((t * u.sp + u.o) % 2.4) - 1.2) * u.dir, R = 380, f = Math.sin(t * (5 + u.k * 0.6) + u.k) * 0.7;
            b.position.set(EYE[0] + Math.sin(a) * R, EYE[1] + Math.tan(u.el + Math.sin(t * 0.2 + u.k) * 0.01) * R, EYE[2] - Math.cos(a) * R); b.rotation.y = -a + (u.dir > 0 ? 0 : Math.PI); b.scale.setScalar(1.6);
            u.l.rotation.z = f; u.r.rotation.z = -f; b.visible = nV < 0.5; }); },
        dispose: function () { disp.forEach(function (d) { try { d.dispose(); } catch (er) {} }); SR.disposeTree(holder); scene.background = null; try { delete window.SpatialAmbPan; } catch (er) {} }
      };
    }
    SR.register({ id: 'mt-hood', name: 'Mt Hood · Trillium Lake Shore', zh: '胡德山 · 延龄湖畔晨光', icon: '🗻', build: build });
  })();
  /* ───────── Neuschwanstein · a stone lookout at sunset (2026-11-14, after the user's picture) ─────────
     A flagged lookout with a low stone parapet, across the gorge from the castle: a wooden table with the MacBook, a
     coffee and a lantern, a chair, a brass spyglass on its tripod. Everything beyond the parapet is the picture itself
     (the castle on its crag, the forest in the last sun, the rose-lit Alps, the second castle down in the valley) on a
     wide arc. A living picture: haze drifts in the valley; in the dark the sky has stars and the castles' windows are lit.
     The lens and the look stay inside the picture (room.view). */
  (function () {
    var IMG = 'scenic-environments/outdoor/neuschwanstein/backdrop.jpg', IW = 3840, IH = 1599, HY = 730, ARC = 120 * D2R, PPR = IW / ARC, TOP = HY / PPR, LOW = (IH - 2 - HY) / PPR;
    var T1 = [0.5, -0.9], TY = 0.75, ZF = -1.75, ITEMS = [
      { kind: 'out-wood-table', title: '木桌', p: [T1[0], 0, T1[1]], ry: 0, uid: 10021 }, { kind: 'out-wood-chair', title: '木椅', p: [T1[0], 0, T1[1] + 0.62], ry: Math.PI, uid: 10022 },
      { kind: 'out-macbook', title: 'MacBook', p: [T1[0], TY, T1[1] + 0.05], ry: 0, uid: 10023 }, { kind: 'out-coffee', title: '咖啡杯', p: [T1[0] + 0.42, TY, T1[1] + 0.12], ry: 0.4, uid: 10024 },
      { kind: 'hob-lantern', title: '铜提灯', p: [T1[0] - 0.44, TY, T1[1] - 0.05], ry: 0.3, uid: 10025 },
      { kind: 'spyglass', title: '黄铜望远镜', p: [-1.25, 0, -1.2], ry: 0.45, uid: 10026 }];
    var view = {
      fov: function (a) { return 2 * Math.atan(Math.min(Math.tan(24 * D2R), Math.tan(34 * D2R) / Math.max(0.3, a))) / D2R; },
      clamp: function (a, f) { var hv = f * D2R / 2, hh = Math.atan(Math.tan(hv) * a), Y = Math.max(0, ARC / 2 * 0.98 - hh), up = TOP * 0.98 - hv; return { y0: -Y, y1: Y, p0: Math.min(-0.5, up), p1: up }; } };
    function build(scene) {
      var holder = new THREE.Group(); holder.name = 'env-neuschwanstein'; scene.add(holder);
      var g = new THREE.Group(); holder.add(g); var disp = [], EYE = [0, 1.5, 1.0], i, j;
      PT.theme(null);
      var tex = new THREE.TextureLoader().load(siteBase() + IMG); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; disp.push(tex);
      var RB = 900, NA = 120, NE = 36, bg = new THREE.BufferGeometry(), bp = [], bu = [], bi = [];
      for (j = 0; j <= NE; j++) for (i = 0; i <= NA; i++) {
        var az = (i / NA - 0.5) * ARC, el = -LOW + (TOP + LOW) * j / NE;
        bp.push(EYE[0] + Math.sin(az) * RB, EYE[1] + Math.tan(el) * RB, EYE[2] - Math.cos(az) * RB);
        bu.push(i / NA, 1 - (HY - el * PPR) / IH);
      }
      for (j = 0; j < NE; j++) for (i = 0; i < NA; i++) { var a0 = j * (NA + 1) + i; bi.push(a0, a0 + 1, a0 + NA + 1, a0 + 1, a0 + NA + 2, a0 + NA + 1); }
      bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); bg.setIndex(bi); disp.push(bg);
      var backM = liveBackM({ tex: tex, IW: IW, IH: IH, HY: HY, LT: 0.9,
        /* evening haze drifting in the valley between the ridges */
        extra: '  { float ws = vn(vec2(u * 4.0 - uT * 0.008, row * 0.0026)) * vn(vec2(u * 9.0 + uT * 0.005, row * 0.0057 + 2.0)); c = mix(c, vec3(0.96, 0.84, 0.8), smoothstep(0.42, 0.6, u) * smoothstep(600.0, 760.0, row) * (1.0 - smoothstep(980.0, 1180.0, row)) * smoothstep(0.28, 0.6, ws) * 0.32); }',
        sky: 'step(row, 300.0) * step(0.13, u) * smoothstep(0.35, 0.55, lum)',
        lights: 'smoothstep(0.66, 0.8, lum) * step(max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)), 0.17) * (step(0.208, u) * step(u, 0.348) * step(440.0, row) * step(row, 840.0) + step(0.762, u) * step(u, 0.822) * step(1215.0, row) * step(row, 1350.0))' }), BU = backM.uniforms;   // in the dark the castles' windows are lit
      disp.push(backM);
      var back = new THREE.Mesh(bg, backM); back.frustumCulled = false; back.renderOrder = -10; holder.add(back);
      /* the lookout: flagstones, a low parapet of dressed stone with a coping, a pier at each end of the view */
      var fT = stoneTex('flags'); fT.repeat.set(6, 3.2); disp.push(fT); var dT = stoneTex('dressed'); dT.repeat.set(10, 1); disp.push(dT);
      var flM = new THREE.MeshStandardMaterial({ map: fT, roughness: 0.95, color: lin(0xe6dccb) }), stM = new THREE.MeshStandardMaterial({ map: dT, roughness: 0.95, color: lin(0xb9ad98) }); disp.push(flM, stM);
      function bx(m, x, y, z, w, h, d) { var k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; holder.add(k); return k; }
      var HW = 7.5, fl = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, 8), flM); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, ZF + 4); fl.receiveShadow = true; g.add(fl); disp.push(fl.geometry);
      bx(stM, 0, -0.35, ZF - 0.12, HW * 2, 1.3, 0.3); bx(stM, 0, 0.33, ZF - 0.12, HW * 2, 0.06, 0.38);
      [-3.6, 3.6].forEach(function (x) { bx(stM, x, 0.3, ZF - 0.12, 0.5, 0.6, 0.44); bx(stM, x, 0.63, ZF - 0.12, 0.58, 0.07, 0.52); });
      /* light: the last low sun from the left, warm, long shadows; a rose sky fills */
      var hemi = new THREE.HemisphereLight(0xf0d8e4, 0x6a5a4c, 0.8); holder.add(hemi);
      var sun = new THREE.DirectionalLight(0xffc890, 0.95); sun.position.set(-8, 3.6, -3); sun.target.position.set(0, 0, -0.6);
      sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -8; sc.right = 8; sc.top = 8; sc.bottom = -8; sc.near = 0.5; sc.far = 30; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
      holder.add(sun); holder.add(sun.target);
      scene.fog = null; scene.background = new THREE.Color(0x3a4a5a);
      var NL = nightLights(hemi, sun), TM = liveTime(function (n) { BU.uN.value = n; NL(n); });
      back.onBeforeRender = function () { window.SpatialAmbPan = { night: BU.uN.value > 0.6 }; };
      var A = PT.anchors(0.95); A['desk.quill'] = { p: [T1[0] + 0.36, TY, T1[1] - 0.2], ry: -0.3 };
      var B = [-2.6, -0.2, 2.6, 3.4];
      return {
        id: 'neuschwanstein', name: 'Neuschwanstein · Sunset Lookout', group: g, holder: holder, far: 3000, size: { W: 3.0, D: 2.6, H: 6 },
        anchors: A, avatar: PT.avatar, start: { pos: EYE.slice(), yaw: 0.3, pitch: -0.1 }, startV: 1, bounds: B,
        desk: { pos: EYE.slice(), look: [T1[0], 0.8, T1[1]] }, solids: [], areas: [B], credit: 'Neuschwanstein · a stone lookout at sunset — photo: Felix Mittermeier (Pexels)',
        surfaces: [], dress: null, view: view, realistic: false, movable: false,
        upgrade: { v: 1, fn: function (L) { L.extras = (L.extras || []).filter(function (e) { return e.uid < 10021 || e.uid > 10039; }).concat(JSON.parse(JSON.stringify(ITEMS))); OUT_HIDE.forEach(function (id) { L[id] = { stashed: true }; }); } },
        defaultLayout: function () { return { extras: JSON.parse(JSON.stringify(ITEMS)) }; },
        setTime: function (m) { TM.set(m); }, tick: function (t) { BU.uT.value = t; TM.step(); },
        dispose: function () { disp.forEach(function (d) { try { d.dispose(); } catch (er) {} }); SR.disposeTree(holder); scene.background = null; try { delete window.SpatialAmbPan; } catch (er) {} }
      };
    }
    SR.register({ id: 'neuschwanstein', name: 'Neuschwanstein · Sunset Lookout', zh: '新天鹅堡 · 日落观景台', icon: '🏰', build: build });
  })();
  SR.register({ id: 'kings-hall', name: "The King's Hall", zh: '斯科克洛斯特城堡 · 国王大厅', icon: '♛', build: makeEnv(KINGS) });
  SR.register({ id: 'victorian', name: 'EC–6 Victorian Study', zh: 'EC–6 备考书房 · 维多利亚', icon: '▤', build: makeEnv(VICT) });
})(window);



/* Minest · Spatial Home — the MacBook on the stone table (2026-11-14, the Alpine Meadow outdoor office).
   Tap the MacBook: its screen comes up over the meadow, about half the screen, the meadow still round it. On the screen,
   a desktop with the Magical Backpack as a grid — the apps (Minest's features) and the things in the backpack. Tap one and
   it opens on the screen itself: the Minest app runs in the screen (a frame of the app page, told which feature to open
   by ?mnLaptop=…, see bridge.js), so the work is done on the laptop, outdoors. ‹ 背包 goes back to the grid; ✕ or Esc
   (or a tap on the meadow round it) closes the lid. A thing that only lives in the room (the board, the window…) closes
   the laptop and is opened in the room as usual. */
(function (root) {
  'use strict';
  var el = null, kept = null, frame = null, frameFeature = null, view = 'grid';
  var APPS = [['kanban', '📋', 'Kanban 看板'], ['knowledge', '📚', 'Knowledge 知识'], ['drive', '🗂', 'Knowledge Drive'], ['routine', '🗓', 'Liquid Routine'],
    ['lists', '🌐', 'My World 清单'], ['type', '⌨️', 'Hermes 打字机'], ['type3d', '🪶', '3D Type 立体打字'], ['typingworlds', '🔤', 'Typing Worlds'],
    ['carplay', '🚗', '车载闪卡'], ['rings', '🏅', 'Rings 勋章'], ['pet', '🐾', '宠物养成'], ['portal', '🌆', '主题世界']];
  function B() { return root.SpatialBridge; }
  function api() { try { return root.MinestSpatialHome && root.MinestSpatialHome.api(); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function clock() { var d = new Date(); return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()] + ' ' + d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
  function appUrl() { var b = B(), u = b && b.appUrl ? b.appUrl() : location.href; return u.split('#')[0]; }
  function withParam(u, k, v) { return u + (u.indexOf('?') >= 0 ? '&' : '?') + k + '=' + encodeURIComponent(v); }

  /* the screen opens where the MacBook stands, about a quarter of the screen; seen in first person, a third (⤢ swaps) */
  var anchor = null, big = null;
  function firstPerson() { var a = api(); try { return !a || a.state().view !== '3p'; } catch (e) { return true; } }
  function size() {
    var W = root.innerWidth, H = root.innerHeight, frac = (big == null ? firstPerson() : big) ? 1 / 3 : 1 / 4;
    var sw = Math.sqrt(frac * W * H * 1.6), sh = sw / 1.6;
    if (sw > W * 0.96) { sw = W * 0.96; sh = sw / 1.6; } if (sh > H * 0.8) { sh = H * 0.8; sw = sh * 1.6; }
    return { w: Math.round(sw), h: Math.round(sh) };
  }
  function place() {
    if (!el) return; var S = size(), mac = el.querySelector('.lp-mac'), W = root.innerWidth, H = root.innerHeight;
    mac.style.width = (S.w + 24) + 'px'; el.querySelector('.lp-scr').style.height = S.h + 'px';
    var tw = S.w + 24, th = S.h + 40, ax = anchor ? anchor.x : W / 2, ay = anchor ? anchor.y : H / 2;
    var l = Math.max(10, Math.min(W - tw - 10, ax - tw / 2)), t = Math.max(10, H - th - 12);   // across from the MacBook, down at the bottom: the view stays open above it
    mac.style.left = l + 'px'; mac.style.top = t + 'px'; mac.style.transformOrigin = (ax - l) + 'px ' + (ay - t) + 'px';
  }
  function css() {
    if (document.getElementById('sh-laptop-css')) return;
    var st = document.createElement('style'); st.id = 'sh-laptop-css';
    st.textContent = [
      '.lp-ov{position:fixed;inset:0;z-index:2147483640;display:block;background:rgba(10,14,20,.06);opacity:0;transition:opacity .35s ease;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC",sans-serif}',
      '.lp-ov.on{opacity:1}',
      '.lp-mac{position:absolute;transform:scale(.18);transition:transform .5s cubic-bezier(.2,.9,.25,1)}',   // it grows out of the MacBook on the stone
      '.lp-ov.on .lp-mac{transform:none}',
      '.lp-lid{background:#0d0e10;border-radius:14px;padding:10px 10px 12px;box-shadow:0 30px 80px rgba(0,0,0,.45),inset 0 0 0 1.5px #3b3d42}',
      '.lp-notch{position:absolute;left:50%;top:10px;transform:translateX(-50%);width:84px;height:14px;background:#0d0e10;border-radius:0 0 10px 10px;z-index:3}',
      '.lp-scr{position:relative;overflow:hidden;border-radius:6px;background:linear-gradient(135deg,#2b5aa8,#7a4fb0 45%,#e0648a 75%,#f2a65a)}',
      '.lp-base{height:11px;margin:0 -18px;background:linear-gradient(#d7d9de,#a9adb4);border-radius:0 0 14px 14px;position:relative;box-shadow:0 18px 30px rgba(0,0,0,.35)}',
      '.lp-base:after{content:"";position:absolute;left:50%;top:0;transform:translateX(-50%);width:110px;height:6px;background:#9a9ea5;border-radius:0 0 8px 8px}',
      '.lp-bar{position:absolute;top:0;left:0;right:0;height:26px;display:flex;align-items:center;gap:14px;padding:0 14px 0 12px;color:#fff;font-size:12.5px;background:rgba(20,22,30,.35);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);z-index:2}',
      '.lp-bar b{font-weight:700}.lp-bar .sp{flex:1}.lp-bar span{opacity:.9}',
      '.lp-bar button{background:none;border:0;color:#fff;font:inherit;padding:2px 6px;border-radius:6px;cursor:pointer}',
      '.lp-bar button:hover{background:rgba(255,255,255,.16)}',
      '.lp-body{position:absolute;top:26px;left:0;right:0;bottom:0;overflow:auto;-webkit-overflow-scrolling:touch}',
      '.lp-win{margin:16px;border-radius:12px;background:rgba(246,246,248,.88);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);box-shadow:0 14px 40px rgba(0,0,0,.28);color:#1c1c1e;overflow:hidden}',
      '.lp-wh{display:flex;align-items:center;gap:8px;padding:9px 12px;border-bottom:1px solid rgba(0,0,0,.08);font-weight:600;font-size:13px}',
      '.lp-dots{display:flex;gap:6px;margin-right:6px}.lp-dots i{width:11px;height:11px;border-radius:6px;display:block}',
      '.lp-sec{padding:10px 14px 4px;font-size:11.5px;font-weight:600;color:#6e6e73;text-transform:none}',
      '.lp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:4px;padding:4px 8px 12px}',
      '.lp-it{display:flex;flex-direction:column;align-items:center;gap:5px;padding:9px 4px;border-radius:10px;border:0;background:none;cursor:pointer;color:#1c1c1e;font:12px/1.25 inherit;text-align:center}',
      '.lp-it:hover{background:rgba(0,0,0,.06)}.lp-it:active{background:rgba(0,0,0,.12)}',
      '.lp-ic{width:52px;height:52px;border-radius:13px;display:flex;align-items:center;justify-content:center;font-size:27px;background:linear-gradient(160deg,#fff,#e9e9ee);box-shadow:0 2px 6px rgba(0,0,0,.14);overflow:hidden}',
      '.lp-ic img{width:100%;height:100%;object-fit:cover}',
      '.lp-it small{display:block;max-width:92px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.lp-app{position:absolute;inset:26px 0 0 0;background:#fff;display:none}.lp-app.on{display:block}',
      '.lp-app iframe{border:0;width:100%;height:100%;display:block;background:#fff}',
      '.lp-load{position:absolute;inset:26px 0 0 0;display:none;align-items:center;justify-content:center;color:#fff;font-size:13px;background:rgba(20,22,30,.55)}',
      '.lp-load.on{display:flex}',
      '.lp-x{position:absolute;right:-14px;top:-14px;width:34px;height:34px;border-radius:17px;border:1px solid rgba(255,255,255,.35);background:rgba(20,22,30,.7);color:#fff;font-size:16px;cursor:pointer;z-index:4;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}',
      '.lp-note{padding:14px;font-size:13px;color:#3a3a3c;line-height:1.5}'
    ].join('\n');
    document.head.appendChild(st);
  }
  function items() {
    var a = api(), BP = root.MinestBackpack, cat = [];
    try { cat = a && a.backpack ? a.backpack() : (BP && BP.catalog ? BP.catalog(null) : []); } catch (e) { cat = []; }
    var F = (B() && B().FEATURES) || {}, apps = APPS.filter(function (q) { return F[q[0]]; });
    return {
      apps: apps.map(function (q) { return { key: 'app:' + q[0], icon: q[1], name: q[2], feature: q[0] }; }),
      tools: cat.filter(function (it) { return it.kind === 'function'; }).map(function (it) { return { key: it.key, icon: it.icon || '✦', name: it.name, fn: it.fn, feature: it.fn && it.fn.featureId }; }),
      mine: cat.filter(function (it) { return it.cat === 'creations' || it.cat === 'collections'; }).slice(0, 60).map(function (it) { return { key: it.key, icon: it.icon || '✦', name: it.name, item: it }; })
    };
  }
  function tile(t) { return '<button type="button" class="lp-it" data-k="' + esc(t.key) + '"><span class="lp-ic">' + esc(t.icon) + '</span><small>' + esc(t.name) + '</small></button>'; }
  function grid() {
    var I = items(), body = el.querySelector('.lp-body');
    body.innerHTML = '<div class="lp-win"><div class="lp-wh"><span class="lp-dots"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i></span>🎒 魔法背包</div>' +
      '<div class="lp-sec">应用 · 在这块屏幕上打开</div><div class="lp-grid">' + I.apps.map(tile).join('') + '</div>' +
      (I.tools.length ? '<div class="lp-sec">背包里的功能物件</div><div class="lp-grid">' + I.tools.map(tile).join('') + '</div>' : '') +
      (I.mine.length ? '<div class="lp-sec">作品与收藏</div><div class="lp-grid">' + I.mine.map(tile).join('') + '</div>' : '') + '</div>';
    el._items = [].concat(I.apps, I.tools, I.mine);
    showApp(false); setTitle('Finder');
  }
  function setTitle(t) { var b = el && el.querySelector('[data-title]'); if (b) b.textContent = t; var bk = el && el.querySelector('[data-back]'); if (bk) bk.style.visibility = view === 'app' ? 'visible' : 'hidden'; }
  function showApp(on) { view = on ? 'app' : 'grid'; var a = el.querySelector('.lp-app'); a.classList.toggle('on', !!on); el.querySelector('.lp-body').style.visibility = on ? 'hidden' : 'visible'; }
  function loading(on, text) { var l = el.querySelector('.lp-load'); l.classList.toggle('on', !!on); if (text) l.textContent = text; }
  /* open a feature on the screen: the app page in the screen's frame, told which feature (bridge.js answers ?mnLaptop / postMessage) */
  function openFeature(feature, name) {
    var host = el.querySelector('.lp-app');
    showApp(true); setTitle(name || feature);
    if (frame && frame._ready && frame.contentWindow) { try { frame.contentWindow.postMessage({ mnLaptop: feature }, '*'); } catch (e) {} frameFeature = feature; return; }
    if (!frame) {
      frame = document.createElement('iframe'); frame.setAttribute('allow', 'camera; microphone; fullscreen; autoplay; clipboard-write');
      frame.addEventListener('load', function () { frame._ready = true; loading(false); try { frame.contentWindow.postMessage({ mnLaptop: frameFeature }, '*'); } catch (e) {} });
      host.appendChild(frame);
    }
    frameFeature = feature; frame._ready = false; loading(true, '正在打开 ' + (name || feature) + '…');
    frame.src = withParam(withParam(appUrl(), 'home', '0'), 'mnLaptop', feature);
  }
  function openThing(it) {
    var body = el.querySelector('.lp-body'), x = it.item, pic = '';
    try { if (x && x.ref && x.ref.sid && root.MinestBackpack && root.MinestBackpack.thingPic) pic = root.MinestBackpack.thingPic(x.ref); } catch (e) {}
    body.innerHTML = '<div class="lp-win"><div class="lp-wh"><span class="lp-dots"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i></span>' + esc(it.name) + '</div>' +
      (pic ? '<img src="' + esc(pic) + '" style="display:block;max-width:100%;max-height:60vh;margin:12px auto;border-radius:8px">' : '<div style="font-size:64px;text-align:center;padding:18px 0 6px">' + esc(it.icon) + '</div>') +
      '<div class="lp-note"><b>' + esc(it.name) + '</b><br>' + esc((x && x.note) || '') + '</div></div>';
    view = 'app'; setTitle(it.name); el.querySelector('[data-back]').style.visibility = 'visible';
  }
  function pick(k) {
    var it = (el._items || []).filter(function (x) { return x.key === k; })[0]; if (!it) return;
    if (it.feature && B() && B().FEATURES && B().FEATURES[it.feature]) return openFeature(it.feature, it.name);
    if (it.fn) {                                                              // a thing that only lives in the room
      var A = api(); close(function () { if (A && A.activate) A.activate(it.fn.id); }); return;
    }
    if (it.item) return openThing(it);
  }
  function key(e) { if (e.key === 'Escape' && el) { e.stopPropagation(); close(); } }
  function open(opts) {
    anchor = (opts && opts.at) || null; big = null;
    if (el) return; css();
    var S = size();
    if (kept) {                                                               // the same laptop (the app in its frame keeps running)
      el = kept; kept = null; el.style.display = ''; root.addEventListener('keydown', key, true);
      el._clock = setInterval(function () { var c = el && el.querySelector('[data-clock]'); if (c) c.textContent = clock(); }, 15000);
      place(); if (view !== 'app' || !frame) grid(); requestAnimationFrame(function () { el.classList.add('on'); }); return;
    }
    el = document.createElement('div'); el.className = 'lp-ov';
    el.innerHTML = '<div class="lp-mac" style="width:' + (S.w + 24) + 'px"><button type="button" class="lp-x" data-x title="合上 MacBook">✕</button>' +
      '<div class="lp-lid"><div class="lp-notch"></div><div class="lp-scr" style="height:' + S.h + 'px">' +
      '<div class="lp-bar"><b></b><button type="button" data-back style="visibility:hidden">‹ 背包</button><b data-title>Finder</b><span>文件</span><span>编辑</span><span>显示</span><span class="sp"></span><button type="button" data-big title="放大 / 缩小屏幕">⤢</button><span data-clock>' + clock() + '</span></div>' +
      '<div class="lp-body"></div><div class="lp-app"></div><div class="lp-load">正在打开…</div></div></div><div class="lp-base"></div></div>';
    el.querySelector('.lp-bar b').textContent = '';
    document.body.appendChild(el);
    ['pointerdown', 'pointermove', 'wheel', 'touchstart', 'touchmove'].forEach(function (t) { el.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
    el.addEventListener('click', function (e) {
      if (e.target === el) return close();                                    // the meadow round it: close the lid
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.x != null) return close();
      if (b.dataset.back != null) { grid(); return; }
      if (b.dataset.big != null) { big = !(big == null ? firstPerson() : big); place(); return; }
      if (b.dataset.k) pick(b.dataset.k);
    });
    root.addEventListener('keydown', key, true);
    el._clock = setInterval(function () { var c = el && el.querySelector('[data-clock]'); if (c) c.textContent = clock(); }, 15000);
    place(); grid(); requestAnimationFrame(function () { el.classList.add('on'); });
  }
  function close(after) {
    if (!el) return; var e0 = el; el = null; clearInterval(e0._clock); root.removeEventListener('keydown', key, true);
    e0.classList.remove('on'); setTimeout(function () { e0.style.display = 'none'; kept = e0; if (typeof after === 'function') after(); }, 380);   // kept, not removed: the app in its frame stays loaded
  }
  root.addEventListener('resize', function () { place(); });
  root.SpatialLaptop = { open: open, close: close, isOpen: function () { return !!el; } };
})(window);

/* Minest · Spatial Home — the things, made real (2026-11-13). In the outside-model rooms (the King's Hall, the Victorian
   Study) the voxel look of Spatial Home's own things does not belong: each thing is dressed with a modelled, period
   version in wood, brass, leather, glass and paper, the same size and in the same place. Only the solid voxel blocks are
   hidden (app.js dress()); what is not voxel stays — the live board, the holo light, the portal's view, Octo, the record,
   the medals, the film beam — so every thing still works and still shows what it shows.
   SpatialRealistic.dress(o) → { group, hideVox: true, tick? } for a thing id, or null. */
(function (root) {
  'use strict';
  var T = root.THREE, M = null;
  function L(h) { return new T.Color(h).convertSRGBToLinear(); }
  function cvs(w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }
  function noise(x, w, h, a) { var im = x.getImageData(0, 0, w, h), D = im.data; for (var i = 0; i < D.length; i += 4) { var n = (Math.random() - 0.5) * a; D[i] += n; D[i + 1] += n; D[i + 2] += n; } x.putImageData(im, 0, 0); }
  function mats() {
    if (M) return M;
    var grain = cvs(256, 256, function (x, w, h) { x.fillStyle = '#7a4a2a'; x.fillRect(0, 0, w, h); for (var i = 0; i < 90; i++) { x.strokeStyle = 'rgba(40,20,10,' + (0.08 + Math.random() * 0.15) + ')'; x.lineWidth = 1 + Math.random() * 2; x.beginPath(); var y = Math.random() * h; x.moveTo(0, y); for (var k = 0; k <= 8; k++) x.lineTo(k * w / 8, y + Math.sin(k + i) * 3 + (Math.random() - 0.5) * 3); x.stroke(); } noise(x, w, h, 10); });
    grain.wrapS = grain.wrapT = T.RepeatWrapping;
    var leatherT = cvs(128, 128, function (x, w, h) { x.fillStyle = '#6a3a22'; x.fillRect(0, 0, w, h); for (var i = 0; i < 1200; i++) { x.fillStyle = 'rgba(0,0,0,' + Math.random() * 0.12 + ')'; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, Math.random() * 1.6, 0, 6.3); x.fill(); } noise(x, w, h, 12); });
    leatherT.wrapS = leatherT.wrapT = T.RepeatWrapping;
    var paperT = cvs(256, 256, function (x, w, h) { x.fillStyle = '#f2ead6'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(40,40,60,.55)'; for (var i = 0; i < 9; i++) x.fillRect(28, 40 + i * 20, 120 + Math.random() * 80, 3); noise(x, w, h, 8); });
    return (M = {
      walnut: new T.MeshStandardMaterial({ map: grain, color: L(0x8a6040), roughness: 0.42, metalness: 0.04 }),
      walnutD: new T.MeshStandardMaterial({ map: grain, color: L(0x4a2c1a), roughness: 0.4, metalness: 0.04 }),
      brass: new T.MeshStandardMaterial({ color: L(0xc9a24a), roughness: 0.24, metalness: 0.92 }),
      steel: new T.MeshStandardMaterial({ color: L(0xb8bcc4), roughness: 0.22, metalness: 0.95 }),
      black: new T.MeshStandardMaterial({ color: L(0x15161a), roughness: 0.28, metalness: 0.35 }),
      enamel: new T.MeshStandardMaterial({ color: L(0x7a1a22), roughness: 0.22, metalness: 0.2 }),
      leather: new T.MeshStandardMaterial({ map: leatherT, color: L(0xb08060), roughness: 0.55 }),
      leatherR: new T.MeshStandardMaterial({ map: leatherT, color: L(0xa04040), roughness: 0.5 }),
      leatherB: new T.MeshStandardMaterial({ map: leatherT, color: L(0x405a8a), roughness: 0.5 }),
      velvet: new T.MeshStandardMaterial({ color: L(0x6a1420), roughness: 0.9 }),
      paper: new T.MeshStandardMaterial({ map: paperT, roughness: 0.85 }),
      pages: new T.MeshStandardMaterial({ color: L(0xeee4cc), roughness: 0.9 }),
      ivory: new T.MeshStandardMaterial({ color: L(0xf3ead6), roughness: 0.35 }),
      marble: new T.MeshStandardMaterial({ color: L(0xe8e2d6), roughness: 0.18 }),
      stone: new T.MeshStandardMaterial({ color: L(0xd6cbb6), roughness: 0.7 }),
      glass: new T.MeshPhysicalMaterial ? new T.MeshPhysicalMaterial({ color: 0xeef8ff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.25, depthWrite: false }) : new T.MeshStandardMaterial({ color: 0xeef8ff, transparent: true, opacity: 0.25, depthWrite: false }),
      crystal: new T.MeshStandardMaterial({ color: L(0xcfe8ff), roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.55 }),
      ink: new T.MeshStandardMaterial({ color: L(0x101830), roughness: 0.1, metalness: 0.2 }),
      sand: new T.MeshStandardMaterial({ color: L(0xd9c69a), roughness: 0.95 }),
      rock: new T.MeshStandardMaterial({ color: L(0x7a7468), roughness: 0.8 }),
      weed: new T.MeshStandardMaterial({ color: L(0x3f7a3a), roughness: 0.7, side: T.DoubleSide }),
      canvas: new T.MeshStandardMaterial({ color: L(0xf4f1ea), roughness: 0.95 }),
      feather: new T.MeshStandardMaterial({ map: cvs(64, 256, function (x, w, h) { x.clearRect(0, 0, w, h); x.fillStyle = '#f6f2ea'; x.beginPath(); x.moveTo(32, 2); x.quadraticCurveTo(64, 120, 36, 254); x.lineTo(28, 254); x.quadraticCurveTo(0, 120, 32, 2); x.fill(); x.strokeStyle = 'rgba(150,140,120,.6)'; x.lineWidth = 2; x.beginPath(); x.moveTo(32, 4); x.lineTo(32, 254); x.stroke(); for (var i = 0; i < 40; i++) { x.strokeStyle = 'rgba(180,170,150,.35)'; x.beginPath(); x.moveTo(32, 10 + i * 6); x.lineTo(i % 2 ? 6 : 58, 20 + i * 6); x.stroke(); } }), transparent: true, alphaTest: 0.3, side: T.DoubleSide, roughness: 0.8 })
    });
  }
  function B(g, m, x, y, z, w, h, d) { var b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; g.add(b); return b; }
  function C(g, m, x, y, z, r0, r1, h, seg) { var c = new T.Mesh(new T.CylinderGeometry(r0, r1, h, seg || 20), m); c.position.set(x, y, z); c.castShadow = true; g.add(c); return c; }
  function lathe(g, m, pts, seg) { var l = new T.Mesh(new T.LatheGeometry(pts.map(function (q) { return new T.Vector2(q[0], q[1]); }), seg || 24), m); l.castShadow = true; g.add(l); return l; }
  function S(g, m, x, y, z, r) { var s = new T.Mesh(new T.SphereGeometry(r, 14, 10), m); s.position.set(x, y, z); g.add(s); return s; }

  var R = {};
  /* a 1920s black typewriter: a shaped frame, round glass-topped keys in four stepped rows, the type-bar basket, a platen
     with knobs and the return lever, paper in it */
  R.typewriter = function () {
    var m = mats(), g = new T.Group();
    var sh = new T.Shape(); sh.moveTo(-0.17, 0); sh.lineTo(0.17, 0); sh.lineTo(0.15, 0.05); sh.lineTo(0.12, 0.1); sh.lineTo(-0.12, 0.1); sh.lineTo(-0.15, 0.05); sh.closePath();
    var body = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 }), m.black); body.position.set(0, 0.006, -0.13); body.castShadow = true; g.add(body);
    B(g, m.black, 0, 0.03, 0.12, 0.34, 0.05, 0.1);                                          // the keyboard deck
    [[-0.15, -0.12], [0.15, -0.12], [-0.15, 0.15], [0.15, 0.15]].forEach(function (q) { C(g, m.walnutD, q[0], 0.004, q[1], 0.014, 0.016, 0.008, 10); });
    for (var r = 0; r < 4; r++) { var n = 10 - (r === 3 ? 1 : 0), z = 0.16 - r * 0.035, y = 0.058 + r * 0.014;
      for (var i = 0; i < n; i++) { var x = -0.135 + i * 0.03 + (r % 2) * 0.012; C(g, m.steel, x, y - 0.01, z, 0.0025, 0.0025, 0.02, 6); C(g, m.ivory, x, y + 0.003, z, 0.011, 0.011, 0.005, 14); var ring = new T.Mesh(new T.TorusGeometry(0.011, 0.0018, 4, 14), m.steel); ring.rotation.x = Math.PI / 2; ring.position.set(x, y + 0.003, z); g.add(ring); } }
    B(g, m.ivory, 0, 0.05, 0.19, 0.16, 0.008, 0.018);                                         // space bar
    var bask = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.03, 24, 1, true, Math.PI, Math.PI), m.steel); bask.rotation.x = Math.PI / 2; bask.position.set(0, 0.1, -0.02); g.add(bask);
    var plat = C(g, m.black, 0, 0.14, -0.1, 0.022, 0.022, 0.42, 18); plat.rotation.z = Math.PI / 2;
    [-0.225, 0.225].forEach(function (x) { var k = C(g, m.black, x, 0.14, -0.1, 0.02, 0.02, 0.02, 14); k.rotation.z = Math.PI / 2; });
    B(g, m.steel, 0, 0.162, -0.075, 0.4, 0.005, 0.008);
    var lev = new T.Mesh(new T.TorusGeometry(0.04, 0.004, 6, 16, Math.PI / 2), m.steel); lev.position.set(-0.22, 0.17, -0.08); lev.rotation.y = Math.PI / 2; g.add(lev);
    var paper = new T.Mesh(new T.PlaneGeometry(0.21, 0.2), m.paper); paper.position.set(0, 0.24, -0.105); paper.rotation.x = -0.12; g.add(paper);
    var badge = new T.Mesh(new T.PlaneGeometry(0.07, 0.016), m.brass); badge.position.set(0, 0.075, 0.068); badge.rotation.x = -0.6; g.add(badge);
    return g;
  };
  /* the planner: a leather-bound journal with gilt edges, a ribbon, a fountain pen beside it */
  R.planner = function () {
    var m = mats(), g = new T.Group();
    B(g, m.leatherB, 0, 0.016, 0, 0.24, 0.032, 0.32); B(g, m.pages, 0.004, 0.016, 0, 0.228, 0.024, 0.305);
    B(g, m.brass, -0.121, 0.016, 0, 0.003, 0.03, 0.31); B(g, m.brass, 0, 0.0325, 0.12, 0.22, 0.001, 0.004); B(g, m.brass, 0, 0.0325, -0.12, 0.22, 0.001, 0.004);
    B(g, m.enamel, 0.05, 0.02, 0.17, 0.012, 0.002, 0.04);
    var pen = C(g, m.black, 0.165, 0.008, 0.0, 0.007, 0.007, 0.15, 12); pen.rotation.x = Math.PI / 2; var cap = C(g, m.brass, 0.165, 0.008, -0.07, 0.0075, 0.0075, 0.02, 12); cap.rotation.x = Math.PI / 2;
    return g;
  };
  /* the album: a gilt-cornered leather album on a little walnut easel, leaning back */
  R.album = function () {
    var m = mats(), g = new T.Group();
    B(g, m.walnutD, 0, 0.01, 0, 0.34, 0.02, 0.16); B(g, m.walnutD, 0, 0.032, 0.06, 0.34, 0.025, 0.02);
    var back = B(g, m.walnutD, 0, 0.14, -0.06, 0.03, 0.26, 0.02); back.rotation.x = -0.2;
    var a = new T.Group(); a.position.set(0, 0.025, 0.035); a.rotation.x = -0.2; g.add(a);
    B(a, m.leatherR, 0, 0.16, -0.025, 0.27, 0.33, 0.04); B(a, m.pages, 0.004, 0.16, -0.025, 0.258, 0.315, 0.032);
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (q) { B(a, m.brass, q[0] * 0.122, 0.16 + q[1] * 0.152, -0.004, 0.026, 0.026, 0.003); });
    var oval = new T.Mesh(new T.CircleGeometry(0.06, 24), m.brass); oval.scale.y = 1.3; oval.position.set(0, 0.17, -0.004); a.add(oval);
    return g;
  };
  /* the holo projector: a walnut drum with a brass collar and a crystal lens — the holo light above it stays */
  R.projector = function () {
    var m = mats(), g = new T.Group();
    lathe(g, m.walnutD, [[0, 0], [0.15, 0], [0.155, 0.02], [0.14, 0.04], [0.13, 0.055], [0, 0.055]], 32);
    lathe(g, m.brass, [[0, 0.055], [0.13, 0.055], [0.125, 0.07], [0.11, 0.075], [0, 0.075]], 32);
    lathe(g, m.walnut, [[0, 0.075], [0.11, 0.075], [0.105, 0.1], [0.085, 0.105], [0, 0.105]], 32);
    var lens = new T.Mesh(new T.SphereGeometry(0.06, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), m.crystal); lens.position.y = 0.105; g.add(lens);
    var ring = new T.Mesh(new T.TorusGeometry(0.062, 0.006, 8, 28), m.brass); ring.rotation.x = Math.PI / 2; ring.position.y = 0.107; g.add(ring);
    B(g, m.brass, 0.0, 0.035, 0.15, 0.06, 0.016, 0.006);
    return g;
  };
  /* the ornament: a marble foot with a brass ring and a crystal heart — its own rings and glow keep turning */
  R.ornament = function () {
    var m = mats(), g = new T.Group();
    lathe(g, m.marble, [[0, 0], [0.08, 0], [0.082, 0.015], [0.07, 0.025], [0.05, 0.04], [0.045, 0.05], [0, 0.05]], 28);
    var r = new T.Mesh(new T.TorusGeometry(0.068, 0.005, 8, 28), m.brass); r.rotation.x = Math.PI / 2; r.position.y = 0.022; g.add(r);
    C(g, m.brass, 0, 0.08, 0, 0.008, 0.012, 0.06, 10);
    S(g, m.crystal, 0, 0.16, 0, 0.05);
    return g;
  };
  /* the backpack: a leather-and-brass steamer trunk with a domed lid, straps and corner caps */
  R.backpack = function () {
    var m = mats(), g = new T.Group(), W = 0.58, D = 0.5, H = 0.36;
    B(g, m.leather, 0, H / 2 + 0.02, 0.02, W, H, D);
    var lid = new T.Mesh(new T.CylinderGeometry(D / 2, D / 2, W, 24, 1, false, 0, Math.PI), m.leather); lid.rotation.z = Math.PI / 2; lid.rotation.y = Math.PI / 2; lid.scale.set(1, 1, 0.45); lid.position.set(0, H + 0.02, 0.02); g.add(lid);
    [-0.18, 0.18].forEach(function (x) { B(g, m.walnutD, x, H / 2 + 0.02, 0.02, 0.05, H + 0.004, D + 0.006); var st = new T.Mesh(new T.CylinderGeometry(D / 2 + 0.003, D / 2 + 0.003, 0.05, 24, 1, true, 0, Math.PI), m.walnutD); st.rotation.z = Math.PI / 2; st.rotation.y = Math.PI / 2; st.scale.set(1, 1, 0.45); st.position.set(x, H + 0.02, 0.02); g.add(st); B(g, m.brass, x, H - 0.05, D / 2 + 0.025, 0.04, 0.03, 0.006); });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { B(g, m.brass, q[0] * (W / 2 - 0.02), 0.04, 0.02 + q[1] * (D / 2 - 0.02), 0.045, 0.045, 0.045); });
    B(g, m.brass, 0, H - 0.01, D / 2 + 0.025, 0.07, 0.06, 0.008); C(g, m.walnutD, 0, 0.02, 0.02, 0.01, 0.01, 0.01).visible = false;
    var handle = new T.Mesh(new T.TorusGeometry(0.06, 0.012, 8, 16, Math.PI), m.leather); handle.position.set(0, H + 0.02 + D / 2 * 0.45, 0.02); g.add(handle);
    return g;
  };
  /* the gramophone: a walnut cabinet with a crank, a brass horn, the tone arm — the record and turntable stay */
  R.gramophone = function () {
    var m = mats(), g = new T.Group();
    B(g, m.walnut, 0.03, 0.22, 0, 0.52, 0.42, 0.4); B(g, m.walnutD, 0.03, 0.44, 0, 0.55, 0.035, 0.43); B(g, m.walnutD, 0.03, 0.02, 0, 0.55, 0.04, 0.43);
    [[-1, 1], [1, 1]].forEach(function (q) { B(g, m.brass, 0.03 + q[0] * 0.13, 0.22, 0.202, 0.16, 0.24, 0.004).material = m.walnutD; });
    var crank = C(g, m.brass, 0.3, 0.3, 0, 0.008, 0.008, 0.08, 8); crank.rotation.z = Math.PI / 2; B(g, m.brass, 0.34, 0.27, 0, 0.008, 0.07, 0.008); C(g, m.black, 0.345, 0.235, 0.0, 0.012, 0.012, 0.04, 10).rotation.x = Math.PI / 2;
    C(g, m.brass, 0.19, 0.49, -0.05, 0.022, 0.026, 0.06, 14);
    var arm = new T.Mesh(new T.CylinderGeometry(0.009, 0.012, 0.22, 10), m.brass); arm.rotation.z = Math.PI / 2 - 0.2; arm.rotation.y = 0.5; arm.position.set(0.1, 0.52, 0.01); g.add(arm);
    /* the horn: from the arm's back, up and forward, flaring like a lily */
    var pts = []; for (var i = 0; i <= 24; i++) { var t = i / 24; pts.push(new T.Vector2(0.018 + Math.pow(t, 3) * 0.24, t * 0.46)); }
    var horn = new T.Mesh(new T.LatheGeometry(pts, 32), new T.MeshStandardMaterial({ color: L(0xc9a24a), roughness: 0.22, metalness: 0.9, side: T.DoubleSide })); horn.position.set(0.06, 0.56, -0.12); horn.rotation.x = 0.75; g.add(horn);
    var neck = C(g, m.brass, 0.13, 0.53, -0.1, 0.018, 0.018, 0.14, 12); neck.rotation.z = 1.2;
    return g;
  };
  /* the film projector: a black-and-chrome machine on a walnut tripod, two spoked reels, a lens; the beam stays.
     Its screen stands in front: a walnut frame on feet, a white canvas */
  R.projector16 = function () {
    var m = mats(), g = new T.Group(), reels = [];
    [0, 1, 2].forEach(function (i) { var a = i / 3 * Math.PI * 2, leg = new T.Mesh(new T.CylinderGeometry(0.012, 0.018, 0.86, 8), m.walnutD); leg.position.set(Math.sin(a) * 0.14, 0.42, Math.cos(a) * 0.14); leg.rotation.set(Math.cos(a) * 0.32, 0, -Math.sin(a) * 0.32); g.add(leg); });
    C(g, m.brass, 0, 0.84, 0, 0.05, 0.06, 0.04, 16);
    B(g, m.black, 0, 0.94, 0.03, 0.16, 0.16, 0.3);
    var lensT = C(g, m.steel, 0, 0.95, 0.22, 0.035, 0.04, 0.1, 18); lensT.rotation.x = Math.PI / 2; var lg = C(g, m.crystal, 0, 0.95, 0.272, 0.032, 0.032, 0.006, 18); lg.rotation.x = Math.PI / 2;
    [[1.06, -0.08], [1.03, 0.12]].forEach(function (q) { var reel = new T.Group(); reel.position.set(-0.01, q[0], q[1]); g.add(reel); reels.push(reel);
      var disc = new T.Mesh(new T.TorusGeometry(0.1, 0.008, 6, 32), m.steel); disc.rotation.y = Math.PI / 2; reel.add(disc);
      for (var s = 0; s < 3; s++) { var sp = B(reel, m.steel, 0, 0, 0, 0.004, 0.19, 0.012); sp.rotation.x = s * Math.PI / 3; }
      var film = C(reel, m.black, 0, 0, 0, 0.07, 0.07, 0.014, 24); film.rotation.z = Math.PI / 2; C(reel, m.steel, 0, 0, 0, 0.015, 0.015, 0.03, 10).rotation.z = Math.PI / 2; });
    B(g, m.steel, -0.085, 0.94, 0.03, 0.006, 0.12, 0.24);
    /* the screen (its canvas sits just behind the old voxel screen's face) */
    var sc = new T.Group(); sc.position.set(0, 0, 1.32); g.add(sc);
    [-0.47, 0.47].forEach(function (x) { B(sc, m.walnutD, x, 0.78, 0, 0.04, 1.56, 0.04); B(sc, m.walnutD, x, 0.02, 0, 0.06, 0.04, 0.4); });
    B(sc, m.walnutD, 0, 1.54, 0, 0.98, 0.05, 0.05); B(sc, m.walnutD, 0, 0.4, 0, 0.98, 0.04, 0.04);
    var cv = new T.Mesh(new T.PlaneGeometry(0.9, 1.08), m.canvas); cv.position.set(0, 0.98, -0.012); cv.rotation.y = Math.PI; sc.add(cv);
    var cv2 = cv.clone(); cv2.rotation.y = 0; cv2.position.z = -0.016; sc.add(cv2);
    return { group: g, tick: function (t) { reels.forEach(function (r) { r.rotation.x = t * 1.6; }); } };
  };
  /* the portal: a carved stone archway with gilt mouldings, a keystone, on plinths — the view through it stays */
  R.tsqPortal = function () {
    var m = mats(), g = new T.Group(), RA = 0.6, CY = 1.66;
    [-1, 1].forEach(function (s) { B(g, m.stone, s * 0.6, 0.12, 0, 0.32, 0.24, 0.3); B(g, m.stone, s * 0.6, 0.9, 0, 0.24, 1.36, 0.24); B(g, m.brass, s * 0.6, 1.6, 0, 0.27, 0.04, 0.27); B(g, m.brass, s * 0.6, 0.25, 0, 0.27, 0.02, 0.27);
      for (var f = 0; f < 3; f++) B(g, m.marble, s * 0.6 + (f - 1) * 0.06, 0.92, 0.121, 0.02, 1.2, 0.004); });
    var arch = new T.Mesh(new T.TorusGeometry(RA, 0.12, 10, 32, Math.PI), m.stone); arch.position.y = CY; arch.scale.z = 1.1; g.add(arch);
    var gilt = new T.Mesh(new T.TorusGeometry(RA - 0.12, 0.012, 6, 32, Math.PI), m.brass); gilt.position.set(0, CY, 0.125); g.add(gilt);
    var gilt2 = new T.Mesh(new T.TorusGeometry(RA + 0.12, 0.012, 6, 32, Math.PI), m.brass); gilt2.position.set(0, CY, 0.125); g.add(gilt2);
    B(g, m.marble, 0, CY + RA + 0.02, 0.02, 0.16, 0.24, 0.3); B(g, m.brass, 0, CY + RA + 0.02, 0.172, 0.08, 0.12, 0.004);
    B(g, m.stone, 0, CY + RA + 0.2, 0, 1.6, 0.1, 0.34); B(g, m.brass, 0, CY + RA + 0.145, 0.172, 1.6, 0.012, 0.004);
    return g;
  };
  /* the holo console: a walnut writing-cabinet base with brass trim — the holo rings, globe and panes above stay */
  R.holoDesk = function () {
    var m = mats(), g = new T.Group();
    B(g, m.walnutD, 0, 0.04, 0, 0.82, 0.08, 0.6); B(g, m.walnut, 0, 0.38, 0, 0.76, 0.6, 0.54); B(g, m.walnutD, 0, 0.69, 0, 0.84, 0.03, 0.62);
    B(g, m.brass, 0, 0.672, 0, 0.845, 0.008, 0.625);
    [-0.2, 0.2].forEach(function (x) { B(g, m.walnutD, x, 0.38, 0.273, 0.32, 0.5, 0.012); B(g, m.brass, x, 0.42, 0.282, 0.06, 0.012, 0.006); });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { C(g, m.brass, q[0] * 0.38, 0.38, q[1] * 0.26, 0.018, 0.018, 0.6, 10); });
    return g;
  };
  /* the aquarium's inside: real sand, smooth stones, a broken column, swaying weed (the cabinet and roof are the room's) */
  R.aquarium = function () {
    var m = mats(), g = new T.Group(), Y0 = 0.62, weeds = [];
    var sand = new T.Mesh(new T.BoxGeometry(0.8, 0.05, 0.38), m.sand); sand.position.y = Y0 + 0.035; g.add(sand);
    [[-0.25, -0.06, 0.07], [-0.18, 0.06, 0.045], [0.22, -0.08, 0.06], [0.3, 0.05, 0.035], [0.05, 0.1, 0.03]].forEach(function (q) { var r = new T.Mesh(new T.DodecahedronGeometry(q[2], 1), m.rock); r.scale.y = 0.7; r.position.set(q[0], Y0 + 0.06 + q[2] * 0.4, q[1]); r.rotation.set(Math.random(), Math.random(), 0); g.add(r); });
    var col = C(g, m.marble, 0.1, Y0 + 0.13, -0.08, 0.025, 0.028, 0.14, 12); var col2 = C(g, m.marble, 0.17, Y0 + 0.07, -0.05, 0.025, 0.025, 0.06, 12); col2.rotation.z = 1.4;
    [[-0.32, 0.06], [-0.1, -0.12], [0.34, 0.08], [0.25, -0.12], [-0.02, 0.0]].forEach(function (p, j) {
      var w = new T.Group(); w.position.set(p[0], Y0 + 0.06, p[1]); g.add(w); weeds.push(w);
      for (var k = 0; k < 3; k++) { var pl = new T.Mesh(new T.PlaneGeometry(0.03, 0.2 + (j % 3) * 0.06), m.weed); pl.position.y = (0.2 + (j % 3) * 0.06) / 2; pl.rotation.y = k * 1.05; w.add(pl); } });
    return { group: g, tick: function (t) { weeds.forEach(function (w, j) { w.rotation.z = Math.sin(t * 1.1 + j) * 0.12; w.rotation.x = Math.sin(t * 0.8 + j * 2) * 0.06; }); } };
  };
  /* the quill: a crystal inkwell with a brass cap on a walnut tray, a white feather in it */
  R.quill = function () {
    var m = mats(), g = new T.Group();
    B(g, m.walnutD, 0, 0.008, 0, 0.24, 0.016, 0.2); B(g, m.brass, 0, 0.017, 0.098, 0.24, 0.004, 0.004);
    B(g, m.crystal, -0.06, 0.05, -0.02, 0.08, 0.07, 0.08); B(g, m.ink, -0.06, 0.035, -0.02, 0.06, 0.04, 0.06);
    lathe(g, m.brass, [[0, 0.085], [0.03, 0.085], [0.032, 0.095], [0.02, 0.1], [0.008, 0.11], [0, 0.11]], 20).position.set(-0.06, 0, -0.02);
    var f = new T.Mesh(new T.PlaneGeometry(0.05, 0.3), m.feather); f.position.set(-0.08, 0.22, -0.02); f.rotation.z = 0.28; f.rotation.y = 0.5; g.add(f);
    var f2 = f.clone(); f2.rotation.y = 0.5 + Math.PI / 2; g.add(f2);
    var pen = C(g, m.brass, 0.06, 0.024, 0.02, 0.005, 0.005, 0.12, 8); pen.rotation.z = Math.PI / 2; pen.rotation.y = 0.3;
    return g;
  };
  /* the car key: a brass key with a pierced bow on a ring, a stitched leather fob */
  R.carkey = function () {
    var m = mats(), g = new T.Group();
    var bow = new T.Mesh(new T.TorusGeometry(0.018, 0.006, 8, 20), m.brass); bow.rotation.x = Math.PI / 2; bow.position.set(-0.035, 0.006, 0); g.add(bow);
    B(g, m.brass, 0.02, 0.005, 0, 0.07, 0.004, 0.012); for (var i = 0; i < 4; i++) B(g, m.brass, 0.03 + i * 0.012, 0.005, 0.009, 0.006, 0.004, 0.008);
    var ring = new T.Mesh(new T.TorusGeometry(0.022, 0.002, 6, 24), m.steel); ring.rotation.x = Math.PI / 2; ring.position.set(-0.065, 0.004, 0); g.add(ring);
    var fob = B(g, m.leather, -0.105, 0.005, 0.0, 0.05, 0.008, 0.032); fob.rotation.y = 0.3; var cr = new T.Mesh(new T.CircleGeometry(0.009, 16), m.brass); cr.rotation.x = -Math.PI / 2; cr.position.set(-0.11, 0.01, 0.0); g.add(cr);
    return g;
  };
  /* the medal box: a walnut case lined with crimson velvet, its glazed lid standing open — the medals stay */
  R.medals = function () {
    var m = mats(), g = new T.Group();
    B(g, m.walnutD, 0, 0.025, 0, 0.32, 0.05, 0.21); B(g, m.velvet, 0, 0.052, 0, 0.29, 0.006, 0.18);
    var lid = new T.Group(); lid.position.set(0, 0.05, -0.105); lid.rotation.x = -1.9; g.add(lid);
    B(lid, m.walnutD, 0, 0.002, 0.105, 0.32, 0.02, 0.21); var gl = new T.Mesh(new T.PlaneGeometry(0.27, 0.16), m.glass); gl.rotation.x = Math.PI / 2; gl.position.set(0, -0.009, 0.105); lid.add(gl);
    B(g, m.brass, 0, 0.03, 0.106, 0.03, 0.018, 0.004);
    return g;
  };
  /* the book stand: a walnut lectern, a great open book on it, a ribbon */
  R.bookstand = function () {
    var m = mats(), g = new T.Group();
    B(g, m.walnutD, 0, 0.012, 0, 0.26, 0.024, 0.18);
    var top = new T.Group(); top.position.set(0, 0.03, 0.0); top.rotation.x = -0.45; g.add(top);
    B(top, m.walnutD, 0, 0.07, 0, 0.26, 0.012, 0.16); B(top, m.brass, 0, 0.078, 0.078, 0.26, 0.012, 0.008);
    [-1, 1].forEach(function (s) { var p = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 0.2, 16, 1, true, s > 0 ? 0 : Math.PI, Math.PI / 2), m.pages); p.rotation.x = Math.PI / 2; p.rotation.z = 0; p.scale.set(0.55, 1, 0.12); p.position.set(0, 0.082, 0); top.add(p); });
    var pg = new T.Mesh(new T.PlaneGeometry(0.24, 0.15), m.paper); pg.rotation.x = -Math.PI / 2; pg.position.set(0, 0.092, 0); top.add(pg);
    B(top, m.leatherR, 0, 0.078, 0, 0.255, 0.006, 0.165);
    B(top, m.enamel, 0.02, 0.09, 0.06, 0.008, 0.002, 0.07);
    B(g, m.walnutD, 0, 0.05, -0.05, 0.03, 0.08, 0.03);
    return g;
  };
  /* the vintage car: a maroon tourer with black wings, a chrome radiator, lamps, spoked wheels, a spare — it faces −x */
  R.carmodel = function () {
    var m = mats(), g = new T.Group();
    B(g, m.black, 0, 0.035, 0, 0.34, 0.012, 0.09);
    B(g, m.enamel, -0.08, 0.07, 0, 0.13, 0.06, 0.08); B(g, m.enamel, 0.06, 0.075, 0, 0.16, 0.07, 0.1);
    var hood = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.13, 16, 1, false, 0, Math.PI), m.enamel); hood.rotation.z = Math.PI / 2; hood.position.set(-0.08, 0.1, 0); g.add(hood);
    B(g, m.steel, -0.152, 0.08, 0, 0.012, 0.08, 0.075); B(g, m.black, 0.06, 0.135, 0, 0.12, 0.006, 0.1);
    [-0.04, 0.04].forEach(function (z) { B(g, m.steel, 0.0, 0.13, z, 0.004, 0.05, 0.004); });
    var ws = new T.Mesh(new T.PlaneGeometry(0.085, 0.045), m.glass); ws.rotation.y = Math.PI / 2; ws.position.set(-0.012, 0.13, 0); g.add(ws);
    [[-0.11, 0.055], [0.11, 0.055], [-0.11, -0.055], [0.11, -0.055]].forEach(function (q) {
      var w = new T.Group(); w.position.set(q[0], 0.035, q[1]); g.add(w);
      var tyre = new T.Mesh(new T.TorusGeometry(0.028, 0.008, 8, 20), m.black); w.add(tyre);
      for (var s = 0; s < 6; s++) { var sp = B(w, m.ivory, 0, 0, 0, 0.002, 0.05, 0.002); sp.rotation.z = s * Math.PI / 6; }
      var fw = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.024, 16, 1, true, -Math.PI / 2, Math.PI), m.black); fw.rotation.x = Math.PI / 2; fw.position.set(q[0], 0.04, q[1]); g.add(fw); });
    [-0.03, 0.03].forEach(function (z) { var lp = C(g, m.steel, -0.16, 0.105, z, 0.013, 0.013, 0.02, 12); lp.rotation.z = Math.PI / 2; var lg = new T.Mesh(new T.CircleGeometry(0.011, 12), m.crystal); lg.rotation.y = -Math.PI / 2; lg.position.set(-0.171, 0.105, z); g.add(lg); });
    var spare = new T.Mesh(new T.TorusGeometry(0.026, 0.008, 8, 20), m.black); spare.rotation.y = Math.PI / 2; spare.position.set(0.16, 0.08, 0); g.add(spare);
    return g;
  };
  /* the board: its own voxel frame and cork go; a walnut back behind the live board picture (the screen and the gilt frame
     are the room's) */
  R.board = function () { var m = mats(), g = new T.Group(); B(g, m.walnutD, 0, 0, 0.012, 1.6, 1.1, 0.024); return g; };

  root.SpatialRealistic = {
    dress: function (o) {
      var f = R[o.id]; if (!f || (o.id === 'medals' && o.anchor === 'wall.right')) return null;   // the medal board on the wall keeps its own look
      var r = f(); if (r && r.isObject3D) r = { group: r };
      r.hideVox = true; return r;
    },
    has: function (id) { return !!R[id]; }
  };
})(window);

/* Minest · Spatial Home — the Scenic Window (2026-11-13; reworked the same day: a whole wall of glass, a real view).
   A window the size of a wall (each room says how big, anchor 'floor.window' {p, ry, w, h}); an ultra-thin dark frame,
   glass, and behind it Lake Bled — not a picture: the two-layer 2.5D scene of scenic-core.js is rendered through the
   glass every frame with an off-axis projection from where your eyes are, the way a real window works. Walk along it
   and the near branch slides over the lake while the mountains hold still; step back and the frame crops more.
   The view is kept inside the photograph: when the glass would show more than the photo holds, the scene is seen from a
   little further back (only as much as needed), never stretched. Tap the glass: the camera goes to the window and
   Scenic World opens over it from the same view; Exit plays it back. Moments: backpack store 'scenic:moments'. */
(function (root) {
  'use strict';
  var THREE = root.THREE, KEY = 'scenic:moments', F = 0.03;
  function base() {
    if (/^https?:$/.test(location.protocol)) return /\/spatial-home\//.test(location.pathname) ? '../' : '';
    return 'https://minest-app.vercel.app/';
  }
  function L(h) { return new THREE.Color(h).convertSRGBToLinear(); }
  var libP = null, cores = {}, SKEY = 'scenic:scene', AKEY = 'scenic:ap', EKEY = 'scenic:envs', DKEY = 'scenic:envDef', IKEY = 'scenic:imm';
  function store() { return root.MinestBackpack && root.MinestBackpack.store; }
  function sget(k) { var s = store(), v = s ? s.get(k) : null; if (v == null) try { v = JSON.parse(localStorage.getItem('minest.' + k)); } catch (e) { v = null; } return v; }
  function sset(k, v) { var s = store(); if (s) s.set(k, v); try { localStorage.setItem('minest.' + k, JSON.stringify(v)); } catch (e) {} }
  function envs() { var v = sget(EKEY); return Array.isArray(v) ? v : []; }
  function defEnv() { var id = sget(DKEY); return id ? envs().filter(function (e) { return e.id === id; })[0] || null : null; }
  /* what the window shows: the default environment if there is one, else the scene last chosen inside */
  function sceneId() { var d = defEnv(), v = d ? d.scene : sget(SKEY); return v === 'alps' ? 'alps' : 'bled'; }
  function apId() { var d = defEnv(), v = d ? d.appearance : sget(AKEY); return typeof v === 'string' ? v : null; }
  function setSceneId(id, ap) { sset(SKEY, id); if (ap) sset(AKEY, ap); }
  function realAp(C, id, ap) { var sc = C.scenes[id]; if (ap === 'auto') ap = C.autoAppear(sc); return sc.appear[ap] ? ap : sc.appearDef; }
  function loadCore(id, ap) {
    id = id || sceneId();
    if (!libP) libP = new Promise(function (res, rej) {
      if (root.ScenicCore && root.ScenicCore.autoAppear) return res(root.ScenicCore);
      var s = document.createElement('script'); s.src = base() + 'scenic/scenic-core.js?v=20261113vp'; s.onload = function () { res(root.ScenicCore); }; s.onerror = rej; document.head.appendChild(s);
    });
    return libP.then(function (C) { var a = realAp(C, id, ap === undefined ? apId() : ap), key = id + '/' + a;
      return cores[key] || (cores[key] = C.load(id, { base: base() + 'scenic/', low: true, renderer: root.SpatialRoom && root.SpatialRoom.renderer, appearance: a })); });
  }
  /* ---- Scenic World · Collection 001 (scenic-environments/, made by argon): seven fixed-viewpoint photo scenes, each a
     photograph draped over a 32k-triangle depth mesh 39–50 m out, seen from the origin looking down −z (38° of photo
     vertically, a mirrored overscan round it). Through the window they are drawn like the other scenes: an off-axis
     view from your eye. Each room keeps its own choice (store 'scenic:winScene' {room: id}); 'core' is the older view. */
  var ENVS = [['alpine-valley', '瀑布山谷'], ['golden-oaks', '金色橡树'], ['highland-railway', '高地列车'], ['lost-city', '印加古城'],
    ['whitehaven-paradise', '白天堂沙洲'], ['alpine-meadow', '阿尔卑斯草甸'], ['little-venice', '科尔马运河']];
  var WKEY = 'scenic:winScene', ROOM_DEF = { victorian: 'alpine-valley' }, envCache = {};
  function roomId() { try { var a = root.MinestSpatialHome && root.MinestSpatialHome.api(); return (a && a.env() && a.env().id) || ''; } catch (e) { return ''; } }
  function winChoice() { var m = sget(WKEY) || {}, r = roomId(), v = m[r] || ROOM_DEF[r] || null; return v === 'core' ? null : (ENVS.some(function (q) { return q[0] === v; }) ? v : null); }
  function setWinChoice(v) { var m = sget(WKEY) || {}; if (typeof m !== 'object') m = {}; m[roomId()] = v; sset(WKEY, m); }
  function loadEnv(id) {
    if (envCache[id]) return envCache[id];
    var dir = base() + 'scenic-environments/' + id + '/';
    return (envCache[id] = Promise.all([
      fetch(dir + 'manifest.json').then(function (r) { return r.json(); }).catch(function () { return {}; }),
      new Promise(function (res, rej) { new THREE.GLTFLoader().load(dir + 'geometry/spatial_scene.glb', res, undefined, rej); }),
      new Promise(function (res, rej) { new THREE.TextureLoader().load(dir + 'textures/albedo.jpg', res, undefined, rej); })
    ]).then(function (r) {
      var man = r[0] || {}, gl = r[1], tex = r[2];
      tex.flipY = false; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true;
      var U = { uT: { value: 0 }, uMap: { value: tex }, uPx: { value: new THREE.Vector2(1 / ((tex.image && tex.image.width) || 1280), 1 / ((tex.image && tex.image.height) || 720)) } };
      var mat = new THREE.ShaderMaterial({ uniforms: U,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: ['uniform sampler2D uMap; uniform vec2 uPx; varying vec2 vUv;',
          'vec2 mir(vec2 p){ return 1.0 - abs(1.0 - mod(p, 2.0)); }',
          'void main(){ vec2 u = mir(vUv); vec3 c = texture2D(uMap, u).rgb;',
          '  vec3 b = (texture2D(uMap, mir(vUv + vec2(uPx.x, 0.0))).rgb + texture2D(uMap, mir(vUv - vec2(uPx.x, 0.0))).rgb + texture2D(uMap, mir(vUv + vec2(0.0, uPx.y))).rgb + texture2D(uMap, mir(vUv - vec2(0.0, uPx.y))).rgb) * 0.25;',
          '  gl_FragColor = vec4(clamp(c + (c - b) * 0.55, 0.0, 1.0), 1.0); }'].join('\n'),   // the photos are ~1000 px: a light unsharp mask
        side: THREE.DoubleSide });
      gl.scene.traverse(function (o) { if (o.isMesh) { o.material = mat; o.frustumCulled = false; } });
      var grp = new THREE.Group(); grp.add(gl.scene);
      var tv = Math.tan(19 * Math.PI / 180), asp = man.nativeAspect || 1.7778;
      return { group: grp, U: U, kind: 'env', id: id, appear: 'day', tanV: tv, tanH: tv * asp, P: new THREE.Vector3(0, 0, -44), yaw0: 0, pitch0: 0.12,   // tipped a little, as the lake: the photo's middle at eye level
        dispose: function () { tex.dispose(); mat.dispose(); gl.scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); } };
    }).catch(function (e) { delete envCache[id]; throw e; }));
  }
  var showScene = function () {}, applyView = function () {}, WIN = null, shownKey = null;
  /* ---- the view adjuster: turn and move what the window looks at, so the room gets its best view ---- */
  var VKEY = 'scenic:winView', SHIFT = 0.12, RANGE = { yaw: 1, pitch: 1, x: 1, y: 1 };
  function vget() { var v = sget(VKEY) || {}; function n(k, d) { var x = +v[k]; return isFinite(x) ? x : d; }
    return { yaw: n('yaw', 0), pitch: n('pitch', 0), x: n('x', 0), y: n('y', 0), zoom: Math.max(1, Math.min(2.5, n('zoom', 1))) }; }
  var ADJ = vget(), bar = null, barT = 0;
  function host() { var c = document.getElementById('sh-gl'); return c && c.parentNode; }
  function saveAdj() { sset(VKEY, ADJ); applyView(); }
  function clamp1(v) { return Math.max(-1, Math.min(1, v)); }
  /* drag on the glass: the view turns under your finger (left / right: the turn, up / down: the tilt); what a drag cannot
     do — near / far and sliding the view — is on a small bar that comes up while you adjust and hides itself again */
  function grab(ph, dx, dy) {
    if (ph === 'start') { dragging = true; showBar(true); return; }
    if (ph === 'end') { dragging = false; sset(VKEY, ADJ); barLater(); return; }
    var r = winRect(), w = r ? Math.max(120, r.r - r.l) : 400, h = r ? Math.max(120, r.b - r.t) : 300, k = 1.5 / ADJ.zoom;
    ADJ.yaw = clamp1(ADJ.yaw - dx / w * k); ADJ.pitch = clamp1(ADJ.pitch - dy / h * k); applyView(); syncBar(); showBar(true);
  }
  /* any press elsewhere puts the bar away at once (a thing's card or the edit bar may need that place) */
  root.addEventListener('pointerdown', function (e) { if (bar && bar.style.opacity === '1' && !bar.contains(e.target)) setTimeout(function () { if (!dragging) showBar(false); }, 0); }, true);
  var dragging = false;
  function barLater() { clearTimeout(barT); barT = setTimeout(function () { showBar(false); }, 3200); }
  function syncBar() { if (!bar) return; Array.prototype.forEach.call(bar.querySelectorAll('input'), function (i) { i.value = ADJ[i.dataset.k]; });
    var cur = winChoice() || 'core'; Array.prototype.forEach.call(bar.querySelectorAll('[data-scene]'), function (b) { var on = b.dataset.scene === cur; b.style.background = on ? '#d9a95b' : 'transparent'; b.style.color = on ? '#231a10' : 'inherit'; b.style.borderColor = on ? '#d9a95b' : 'rgba(255,255,255,.28)'; }); }
  function showBar(on) {
    var h = host(); if (!h) return;
    if (!bar) {
      bar = document.createElement('div');
      bar.style.cssText = 'position:absolute;z-index:31;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translate(-50%,12px);width:min(360px,calc(100% - 32px));box-sizing:border-box;padding:9px 12px 8px;border-radius:14px;background:rgba(24,22,20,.72);color:#f3ece2;font:12px/1.3 -apple-system,system-ui,sans-serif;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:0 8px 24px rgba(0,0,0,.3);opacity:0;pointer-events:none;transition:opacity .35s ease,transform .35s ease';
      var rows = [['zoom', '远近', 1, 2.5], ['x', '左右移', -1, 1], ['y', '上下移', -1, 1]];
      bar.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px"><span style="opacity:.8">窗外风景 · 在窗上拖动可转动</span><button type="button" data-a="reset" style="padding:3px 9px;border-radius:9px;border:1px solid rgba(255,255,255,.3);background:transparent;color:inherit;font-size:12px">恢复</button></div>' +
        '<div data-pick style="display:flex;gap:5px;overflow-x:auto;margin:4px 0 6px;padding-bottom:2px;-webkit-overflow-scrolling:touch">' +
        ENVS.concat([['core', '布莱德湖']]).map(function (q) { return '<button type="button" data-scene="' + q[0] + '" style="flex:none;padding:4px 9px;border-radius:999px;border:1px solid rgba(255,255,255,.28);background:transparent;color:inherit;font-size:12px;white-space:nowrap">' + q[1] + '</button>'; }).join('') + '</div>' +
        rows.map(function (r) { return '<label style="display:flex;align-items:center;gap:8px;margin:3px 0"><span style="width:40px;flex:none">' + r[1] + '</span><input type="range" data-k="' + r[0] + '" min="' + r[2] + '" max="' + r[3] + '" step="0.01" style="flex:1;accent-color:#d9a95b"></label>'; }).join('');
      ['pointerdown', 'pointermove', 'touchstart', 'touchmove', 'wheel', 'keydown'].forEach(function (t) { bar.addEventListener(t, function (e) { e.stopPropagation(); clearTimeout(barT); }, { passive: true }); });
      ['pointerup', 'touchend', 'change'].forEach(function (t) { bar.addEventListener(t, function () { barLater(); }); });
      bar.addEventListener('input', function (e) { var k = e.target.dataset && e.target.dataset.k; if (!k) return; ADJ[k] = +e.target.value; saveAdj(); });
      bar.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; e.stopPropagation(); if (b.dataset.scene) { setWinChoice(b.dataset.scene); showScene(); } ADJ = { yaw: 0, pitch: 0, x: 0, y: 0, zoom: 1 }; saveAdj(); syncBar(); barLater(); });
      h.appendChild(bar);
    }
    syncBar(); clearTimeout(barT);
    bar.style.opacity = on ? '1' : '0'; bar.style.transform = on ? 'translate(-50%,0)' : 'translate(-50%,12px)'; bar.style.pointerEvents = on ? 'auto' : 'none';
    if (on) barLater();
  }
  function make() {
    var g = new THREE.Group(), frameG = new THREE.Group(); g.add(frameG);
    var metal = new THREE.MeshStandardMaterial({ color: L(0x1b1d21), roughness: 0.32, metalness: 0.7 });
    var W = 3, H = 2.7;
    /* the glass shows a render target: the scene through the window, drawn from the eye's position each frame */
    var U = { tex: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uOk: { value: 0 }, uCam: { value: new THREE.Vector3() } };
    var paneMat = new THREE.ShaderMaterial({
      uniforms: U,
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: [
        'uniform sampler2D tex; uniform vec2 uRes; uniform float uOk; uniform vec3 uCam; varying vec3 vP;',
        'void main(){',
        '  vec3 d = normalize(vP - uCam);',
        '  if (uOk < 0.5 || d.z > -0.01) { gl_FragColor = vec4(0.15, 0.14, 0.13, 1.0); return; }',
        '  vec3 c = texture2D(tex, gl_FragCoord.xy / uRes).rgb;',
        '  float fr = pow(1.0 - abs(d.z), 3.0);',
        '  float ex = smoothstep(0.0, 0.045, 0.5 - abs(vP.x)), et = smoothstep(0.0, 0.09, 0.5 - vP.y), eb = smoothstep(0.0, 0.02, vP.y + 0.5);',
        '  c *= mix(0.62, 1.0, ex * et * eb);',                          // the reveal's shade on the view at the edges of the glass
        '  c += vec3(0.05, 0.036, 0.022) * (0.5 - vP.y) * 0.35;',        // a faint warm reflection of the room, lower on the glass                       // glass: a faint cool sheen at grazing angles
        '  c = mix(c, vec3(0.86, 0.9, 0.96), 0.025 + 0.16 * fr);',
        '  gl_FragColor = vec4(c, 1.0);',
        '}'].join('\n')
    });
    var pane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), paneMat); g.add(pane);
    var backM = new THREE.MeshStandardMaterial({ color: L(0x2a2d33), roughness: 0.2, metalness: 0.3 }), back = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), backM); back.rotation.y = Math.PI; g.add(back);
    var hit = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ visible: false })); g.add(hit);
    var light = new THREE.PointLight(0xffd2a0, 0.4, 7, 2); g.add(light);   // the sunset spills a little into the room
    function fit(w, h) {
      W = w || W; H = h || H;
      while (frameG.children.length) { var c = frameG.children.pop(); c.geometry.dispose(); }
      function bar(x, y, bw, bh, d) { var m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, d), metal); m.position.set(x, y, 0); m.castShadow = true; frameG.add(m); }
      bar(0, H - F / 2, W, F, 0.06); bar(0, F / 2, W, F, 0.06); bar(-W / 2 + F / 2, H / 2, F, H, 0.06); bar(W / 2 - F / 2, H / 2, F, H, 0.06);
      pane.scale.set(W - 2 * F, H - 2 * F, 1); pane.position.set(0, H / 2, 0);
      back.scale.set(W, H, 1); back.position.set(0, H / 2, -0.01);
      hit.scale.set(W, H, 0.12); hit.position.set(0, H / 2, 0.02);
      light.position.set(0, H * 0.6, Math.max(0.6, W * 0.25)); light.distance = Math.max(6, W * 1.6);
      o.label = [0, H + 0.12, 0];
      /* stand back far enough that the window is about three quarters of the view, the room round it: Scenic World opens
         out of that rectangle (Ambient keeps the room beyond it; Full goes past the screen's edges) */
      var ey = Math.min(1.6, Math.max(1.2, H * 0.5)), d = Math.max(1.6, Math.min(8, Math.max(W * 1.0, H * 1.45)));
      o.focusL = { pos: [0, ey, d], look: [0, Math.min(ey, H * 0.5), -3] };
    }

    /* ---- the view: Kooima's off-axis projection through the glass rectangle ---- */
    var view = null, rt = null, sScene = new THREE.Scene(), pCam = new THREE.PerspectiveCamera(), _e = new THREE.Vector3(), frus = new THREE.Frustum(), _m = new THREE.Matrix4();
    /* the window looks at the right ~70 % of the photograph — the island, the castle, the mountains — and leaves the
       near branch (and what had to be filled behind it) out of a view you stand and look at for a long time */
    var YAW = 0.14, tanHw = 0.3, tanVw = 0.3;
    var PITCH = 0.13;                                                    // the view tipped down a little: the island and the lake at eye level
    /* the window shows whichever scene was chosen last (Scenic World's Scenes): a 360° panorama stands round the glass at
       standing eye height; the Lake Bled spatial scene is tipped to its island, castle and peaks */
    showScene = function (id, ap) {
      var w = winChoice(); shownKey = w || 'core';
      (w ? loadEnv(w).catch(function () { return loadCore(id, ap); }) : loadCore(id, ap)).then(function (c) {
        if (shownKey !== (w || 'core')) return;                          // a newer choice came in while this one loaded
        if (view && view !== c) sScene.remove(view.group);
        view = c; c.group.rotation.order = 'YXZ';
        applyView();
        if (c.group.parent !== sScene) sScene.add(c.group); U.uOk.value = 1;
        light.color.setHex(c.appear === 'sunset' ? 0xffd2a0 : 0xf2f4ff);
      }).catch(function () {});
    };
    /* the view through the glass, as the user turned and moved it (the 🧭 on the window; store 'scenic:winView'):
       yaw / pitch turn the scene behind the glass, x / y slide it (a share of the scene's depth, so it means the same in
       every scene), zoom steps the scene's eye back (1 = as wide as the photograph allows). The photo's edge is still
       never shown: the turn and the slide come off the room the frame may open to. */
    applyView = function () {
      if (!view) return; var c = view, A = ADJ;
      function cl(v) { return Math.max(-1, Math.min(1, +v || 0)); }
      if (c.kind === 'pano') { c.group.rotation.set(cl(A.pitch) * 0.35, cl(A.yaw) * Math.PI, 0); c.group.position.set(0, 1.5 - H / 2, 0); tanHw = 99; tanVw = 99; return; }
      /* the sliders run −1…1; 0 is the composed view, ±1 as far as the photograph reaches with a window's width to spare */
      function span(v, def, max) { v = cl(v); return v >= 0 ? def + v * (max - def) : def + v * (max + def); }
      var aH = Math.atan(c.tanH), aV = Math.atan(c.tanV), yw = span(A.yaw, c.yaw0 != null ? c.yaw0 : YAW, aH - 0.16), pt = span(A.pitch, c.pitch0 != null ? c.pitch0 : PITCH, aV - 0.13);
      var MIN = 0.15, roomH = Math.max(0, Math.tan(aH - Math.abs(yw)) - MIN), roomV = Math.max(0, Math.tan(aV - Math.abs(pt)) - MIN);
      var sx = cl(A.x) * Math.min(SHIFT, roomH), sy = cl(A.y) * Math.min(SHIFT, roomV), D = Math.abs(c.P.z) || 100;
      c.group.rotation.y = yw; c.group.rotation.x = pt; c.group.position.set(-sx * D, -sy * D, 0); c._pt = pt;
      tanHw = Math.max(MIN, Math.tan(aH - Math.abs(yw)) - Math.abs(sx));
      tanVw = Math.max(MIN, Math.tan(aV - Math.abs(pt)) - Math.abs(sy));
    };
    showScene();
    function render(t) {
      if (shownKey !== null && (winChoice() || 'core') !== shownKey) showScene();   // another room, another view
      var R = root.SpatialRoom && root.SpatialRoom.renderer, cam = root.SpatialRoom && root.SpatialRoom.camera; if (!view || !R || !cam || !g.visible) return;
      view.U.uT.value = t;
      var dressed = false; for (var ci = 0; ci < g.children.length; ci++) if (/^dress-/.test(g.children[ci].name || '')) dressed = true;
      frameG.visible = !dressed && metal.opacity > 0.02;   // a room that dresses the window brings its own casing
      if (view.kind === 'pano') view.group.position.y = 1.5 - H / 2;   // standing eye height, whatever size the room made the window
      cam.updateMatrixWorld(); _m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frus.setFromProjectionMatrix(_m);
      if (!frus.intersectsObject(hit)) return;                             // off screen: nothing to draw
      var sz = R.getDrawingBufferSize(new THREE.Vector2()), rk = view.kind === 'env' ? 1 : 0.7, rw = Math.max(2, Math.round(sz.x * rk)), rh = Math.max(2, Math.round(sz.y * rk));
      if (!rt || rt.width !== rw || rt.height !== rh) { if (rt) rt.dispose(); rt = new THREE.WebGLRenderTarget(rw, rh, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); U.tex.value = rt.texture; }
      U.uRes.value.set(sz.x, sz.y);
      /* the eye in the window's frame (origin: the glass centre; x right, y up, z towards the room) */
      _e.copy(cam.position); pane.worldToLocal(_e); _e.x *= W - 2 * F; _e.y *= H - 2 * F;   // pane is scaled: back to metres
      U.uCam.value.set(_e.x / (W - 2 * F), _e.y / (H - 2 * F), _e.z);
      var hw = (W - 2 * F) / 2, hh = (H - 2 * F) / 2, ez = Math.max(0.05, _e.z);
      /* never more than the photograph holds: if the glass would open wider than the photo's frame, the scene's eye
         steps back just enough (the room's eye is where it is; the view behind the glass just narrows) */
      var m = Math.max(1, (Math.abs(_e.x) + hw) / (ez * tanHw * 0.97), (Math.abs(_e.y) + hh) / (ez * tanVw * 0.97)), zs = ez * m * ADJ.zoom;
      if (view.kind === 'env') {
        /* a photo scene fills the glass across (the photos are ~1000 px: never a magnified slice of one), and is tipped so
           its middle sits behind the middle of the glass from where your eye is (the mirrored overscan covers the rest) */
        zs = (hw + Math.abs(_e.x) * 0.5) / (Math.tan(Math.atan(view.tanH) - Math.abs(view.group.rotation.y)) * 0.96) * ADJ.zoom;
        view.group.rotation.x = (view._pt || 0) - Math.atan2(_e.y, zs);
      }
      var n = 0.5, l = (-hw - _e.x) * n / zs, r = (hw - _e.x) * n / zs, b = (-hh - _e.y) * n / zs, tp = (hh - _e.y) * n / zs;
      pCam.position.set(_e.x, _e.y, zs); pCam.quaternion.identity(); pCam.updateMatrixWorld(true);
      pCam.projectionMatrix.makePerspective(l, r, tp, b, n, 12000); pCam.projectionMatrixInverse.copy(pCam.projectionMatrix).invert();
      var prev = R.getRenderTarget(); R.setRenderTarget(rt); R.render(sScene, pCam); R.setRenderTarget(prev);
    }
    var o = {
      id: 'scenicWindow', name: '风景之窗', en: 'Scenic Window', icon: '🏞', feature: 'scenic', local: true, anchor: 'floor.window', group: g,
      hit: hit, label: [0, H + 0.12, 0], focusL: null,
      fit: function (a) { fit(a && a.w, a && a.h); },
      panel: function () { return winChoice() ? openEnv() : openScenic(); },
      set: function (k) { light.intensity = 0.4 + 0.4 * k; }, idle: function (t) { render(t); }, grab: grab,
      /* before the camera walks up: stand back along the window's axis as far as the plan wants, but stop 0.7 m short of
         the first thing in the way (furniture, a wall) — the room must stay round the window, never in front of the lens */
      aim: function () {
        if (!o.focus) return; var top = g; while (top.parent) top = top.parent;
        var eye = new THREE.Vector3().fromArray(o.focus.pos), look = new THREE.Vector3().fromArray(o.focus.look), from = new THREE.Vector3(0, eye.y - g.position.y, 0.05);
        g.localToWorld(from); var dir = eye.clone().sub(from); dir.y = 0; var want = dir.length(); dir.normalize();
        var rc = new THREE.Raycaster(from, dir, 0.3, want + 1), mine = {}; g.traverse(function (x) { mine[x.uuid] = 1; });
        var hits = rc.intersectObject(top, true).filter(function (h) { return !mine[h.object.uuid] && h.object.visible !== false && !(h.object.material && h.object.material.visible === false); });
        var d = hits.length ? Math.max(1.4, Math.min(want, hits[0].distance - 0.7)) : want;
        var p = from.clone().addScaledVector(dir, d); p.y = eye.y; o.focus = { pos: p.toArray(), look: look.toArray() };
      }
    };
    fit(3, 2.7);
    WIN = { pane: pane, frame: frameG, metal: metal, light: light, size: function () { return [W, H]; }, scene: function () { return view; }, sScene: sScene };
    return o;
  }

  /* ---- Scenic World over the room, at an immersion level (Vision Pro style) ----
     The overlay is masked to a soft-edged rectangle. Entering: the camera has already walked up to the glass; the frame
     fades, the scene appears exactly in the window's rectangle (opacity only once its first frame is drawn — no black, no
     flash, no placeholder) and opens out to the level chosen — Ambient (the office stays round the edges, turning with
     your look) or Full (the office is gone and stops rendering). The dial in Scenic World moves between them; Window and
     Exit play it all back into the glass. */
  var el = null, frame = null, done = null, M = null, anim = null, base0 = null, LV = { level: 'full', v: 1 };
  function src() {
    var d = defEnv(), im = sget(IKEY) || {}, lv = (d && d.immersion) || im.level || 'full', v = d && d.immV != null ? d.immV : im.v != null ? im.v : 1;
    LV = { level: lv === 'ambient' ? 'ambient' : 'full', v: lv === 'ambient' ? Math.min(0.96, Math.max(0.2, v)) : 1 };
    return base() + 'scenic/index.html?enter=1&scene=' + sceneId() + (apId() ? '&ap=' + apId() : '') + '&imm=' + LV.level + '&immv=' + LV.v + (d ? '&env=' + d.id : '');
  }
  function shots() { var v = sget(KEY); return Array.isArray(v) ? v : []; }
  function keep(list) { sset(KEY, list.slice(0, 24)); }
  function post(m) { m.scenic = 1; try { frame.contentWindow.postMessage(m, '*'); } catch (e) {} }
  function vw() { return root.innerWidth; } function vh() { return root.innerHeight; }
  /* the window's rectangle on screen, from the glass corners seen by the room camera */
  function winRect() {
    var cam = root.SpatialRoom && root.SpatialRoom.camera, R = root.SpatialRoom && root.SpatialRoom.renderer; if (!cam || !WIN || !R) return null;
    var cr = R.domElement.getBoundingClientRect(), xs = [], ys = [], v = new THREE.Vector3(); cam.updateMatrixWorld();
    for (var i = 0; i < 4; i++) { v.set(i & 1 ? 0.5 : -0.5, i & 2 ? 0.5 : -0.5, 0); WIN.pane.localToWorld(v); v.project(cam); if (v.z > 1) return null; xs.push(cr.left + (v.x + 1) / 2 * cr.width); ys.push(cr.top + (1 - v.y) / 2 * cr.height); }
    return { l: Math.min.apply(0, xs), t: Math.min.apply(0, ys), r: Math.max.apply(0, xs), b: Math.max.apply(0, ys), f: 3 };
  }
  /* a level as a rectangle on screen. Ambient is anchored to the window in the room (like a portal: turn away and it
     stays where it is) and reaches past it by the dial; Full goes past the screen's edges. */
  function levelRect(v) {
    var W = vw(), H = vh(), s = Math.min(W, H);
    if (v >= 0.97) return { l: -60, t: -60, r: W + 60, b: H + 60, f: 40, full: true };
    var k = Math.max(0, Math.min(1, (v - 0.2) / 0.77)), r = winRect() || { l: W * 2, t: H * 2, r: W * 2 + 1, b: H * 2 + 1 }, e = 0.32 * k * k * s, f = (0.05 + 0.08 * k) * s;
    return { l: r.l - e - f, t: r.t - e * 0.8 - f, r: r.r + e + f, b: r.b + e * 0.5 + f, f: f };
  }
  /* the mask is applied inside Scenic World, to the scene layer only: its controls and the Workspace window stay whole */
  function applyMask(q) { if (!el) return; M = q; post({ op: 'mask', q: { l: q.l, t: q.t, r: q.r, b: q.b, f: q.f, full: !!q.full } }); }
  function ease(k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  function tweenMask(to, dur) {
    var from = M && !M.full ? M : (M && M.full ? { l: -60, t: -60, r: vw() + 60, b: vh() + 60, f: 40 } : to);
    if (anim) anim.stop = true; var a = anim = { stop: false }, t0 = performance.now();
    return new Promise(function (res) {
      (function step() { if (a.stop) return res(false); var k = Math.min(1, (performance.now() - t0) / (dur * 1000)), e = ease(k), q = {};
        ['l', 't', 'r', 'b', 'f'].forEach(function (n) { q[n] = from[n] + (to[n] - from[n]) * e; }); applyMask(k >= 1 && to.full ? to : q);
        if (k < 1) requestAnimationFrame(step); else { a.done = true; res(true); } })();
    });
  }
  function frameFade(k) { if (!WIN) return; WIN.metal.transparent = k < 1; WIN.metal.opacity = k; WIN.frame.visible = k > 0.02; }
  function hold(on) {
    if (!root.SpatialRoom || !!root.SpatialRoom.hold === on) return;
    root.SpatialRoom.hold = on;
    root.dispatchEvent(new Event('spatialhome:visibility'));
  }
  /* ---- into a Scenic World photo scene (the one in the window): full screen, from the scene's own viewpoint ----
     The room stops drawing; the scene is drawn from the origin with a free look (drag), near / far (pinch, wheel),
     within the photograph. The strip at the bottom picks another scene — it is what the window will show after.
     ✕ (or Esc) goes back to the room. */
  var IMM = null;
  function openEnv() {
    return new Promise(function (res) {
      if (IMM) return res(null);
      var R = root.SpatialRoom && root.SpatialRoom.renderer; if (!R || !WIN || !WIN.scene) return res(null);
      var cam = new THREE.PerspectiveCamera(34, 1, 0.5, 400), st = { yaw: 0, pitch: 0, fov: 34, ptrs: {}, d0: 0, f0: 34 }, closing = false;
      var el = document.createElement('div'); el.style.cssText = 'position:fixed;inset:0;z-index:2147483600;opacity:0;transition:opacity .45s ease;touch-action:none;cursor:grab';
      el.innerHTML = '<div style="position:absolute;top:calc(14px + env(safe-area-inset-top));left:16px;right:16px;display:flex;justify-content:space-between;align-items:center;pointer-events:none">' +
        '<div data-t style="pointer-events:auto;padding:8px 14px;border-radius:14px;background:rgba(12,16,22,.55);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);color:#f5f8fc;font:600 14px -apple-system,system-ui,sans-serif"></div>' +
        '<button type="button" data-x style="pointer-events:auto;width:40px;height:40px;border-radius:20px;border:1px solid rgba(255,255,255,.3);background:rgba(12,16,22,.55);color:#fff;font-size:18px;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px)">✕</button></div>' +
        '<div data-d style="position:absolute;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);max-width:calc(100% - 24px);display:flex;gap:6px;overflow-x:auto;padding:6px;border-radius:999px;background:rgba(12,16,22,.6);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)">' +
        ENVS.map(function (q) { return '<button type="button" data-s="' + q[0] + '" style="flex:none;padding:7px 12px;border-radius:999px;border:1px solid transparent;background:transparent;color:rgba(235,242,250,.8);font:500 12.5px -apple-system,system-ui,sans-serif;white-space:nowrap">' + q[1] + '</button>'; }).join('') + '</div>';
      document.body.appendChild(el); IMM = el;
      function mark() { var c = winChoice(); el.querySelector('[data-t]').textContent = (ENVS.filter(function (q) { return q[0] === c; })[0] || ['', ''])[1] + ' · 拖动环顾，双指缩放';
        Array.prototype.forEach.call(el.querySelectorAll('[data-s]'), function (b) { var on = b.dataset.s === c; b.style.background = on ? 'rgba(255,217,125,.22)' : 'transparent'; b.style.color = on ? '#ffd97d' : 'rgba(235,242,250,.8)'; b.style.borderColor = on ? 'rgba(255,217,125,.45)' : 'transparent'; }); }
      mark();
      function limits() { var v = WIN.scene(); if (!v) return { y: 0, p: 0 }; var a = innerWidth / Math.max(1, innerHeight), tv = Math.tan(st.fov * Math.PI / 360), th = tv * a;
        return { y: Math.max(0, Math.atan(v.tanH * 1.2) - Math.atan(th)), p: Math.max(0, Math.atan(v.tanV * 1.2) - Math.atan(tv)) }; }
      function clampSt() { var L = limits(); st.yaw = Math.max(-L.y, Math.min(L.y, st.yaw)); st.pitch = Math.max(-L.p, Math.min(L.p, st.pitch)); }
      function draw() {
        var v = WIN.scene(); if (!v) return;
        var sz = R.getSize(new THREE.Vector2()); cam.aspect = sz.x / Math.max(1, sz.y); cam.fov = st.fov; cam.updateProjectionMatrix();
        cam.position.set(0, 0, 0); cam.rotation.set(st.pitch, st.yaw, 0, 'YXZ');
        var r0 = v.group.rotation.clone(), p0 = v.group.position.clone(); v.group.rotation.set(0, 0, 0); v.group.position.set(0, 0, 0);
        var prev = R.getRenderTarget(); R.setRenderTarget(null); R.render(WIN.sScene, cam); R.setRenderTarget(prev);
        v.group.rotation.copy(r0); v.group.position.copy(p0);
      }
      var loop = root.MinestRenderRuntime.visibleLoop(draw, el);
      function close() { if (closing) return; closing = true; el.style.opacity = '0'; setTimeout(function () { loop.dispose(); el.remove(); IMM = null; hold(false); res(null); }, 420); root.removeEventListener('keydown', key, true); }
      function key(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } }
      root.addEventListener('keydown', key, true);
      el.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; e.stopPropagation();
        if (b.dataset.x != null) return close();
        if (b.dataset.s) { setWinChoice(b.dataset.s); showScene(); st.yaw = 0; st.pitch = 0; st.fov = 34; mark(); } });
      el.addEventListener('pointerdown', function (e) { if (e.target.closest('button')) return; st.ptrs[e.pointerId] = [e.clientX, e.clientY]; var k = Object.keys(st.ptrs);
        if (k.length === 2) { var a = st.ptrs[k[0]], b = st.ptrs[k[1]]; st.d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); st.f0 = st.fov; } try { el.setPointerCapture(e.pointerId); } catch (er) {} });
      el.addEventListener('pointermove', function (e) { var p = st.ptrs[e.pointerId]; if (!p) return; var k = Object.keys(st.ptrs);
        if (k.length === 2) { st.ptrs[e.pointerId] = [e.clientX, e.clientY]; var a = st.ptrs[k[0]], b = st.ptrs[k[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (st.d0 > 0) st.fov = Math.max(22, Math.min(40, st.f0 * st.d0 / d)); clampSt(); return; }
        var s = st.fov / 34 * 0.0035; st.yaw += (e.clientX - p[0]) * s; st.pitch += (e.clientY - p[1]) * s; st.ptrs[e.pointerId] = [e.clientX, e.clientY]; clampSt(); });
      ['pointerup', 'pointercancel'].forEach(function (t) { el.addEventListener(t, function (e) { delete st.ptrs[e.pointerId]; st.d0 = 0; }); });
      el.addEventListener('wheel', function (e) { e.preventDefault(); st.fov = Math.max(22, Math.min(40, st.fov + e.deltaY * 0.02)); clampSt(); }, { passive: false });
      var cv0 = R.domElement, hidden = []; if (cv0.parentNode) Array.prototype.forEach.call(cv0.parentNode.children, function (c) { if (c !== cv0 && c.style.visibility !== 'hidden') { hidden.push(c); c.style.visibility = 'hidden'; } });   // the room's buttons and labels step aside
      var close0 = close; close = function () { hidden.forEach(function (c) { c.style.visibility = ''; }); hidden = []; close0(); };
      hold(true); loop.sync(); requestAnimationFrame(function () { el.style.opacity = '1'; });
    });
  }
  function setLevel(level, v, dur) {
    if (!el) return; hold(false);
    if (level !== 'full') LV.v = v; LV.level = level; if (level === 'full') LV.v = 1;
    sset(IKEY, { level: LV.level, v: LV.v });
    if (level === 'full') { tweenMask(levelRect(1), dur == null ? 1.2 : dur).then(function (ok) { if (ok && el && LV.level === 'full') hold(true); }); turn(0, 0); }
    else tweenMask(levelRect(LV.v), dur == null ? 0.9 : dur);
  }
  /* Ambient: the office round the scene turns with your look (the room camera turns about itself) */
  var _e = null, _q = null;
  function turn(lx, ly) {
    var cam = root.SpatialRoom && root.SpatialRoom.camera; if (!cam || !base0) return;
    _e = _e || new THREE.Euler(0, 0, 0, 'YXZ'); _q = _q || new THREE.Quaternion();
    _q.setFromEuler(_e.set(ly * 0.8, lx, 0, 'YXZ')); cam.quaternion.copy(base0).multiply(_q); cam.updateMatrixWorld();
  }
  function onMsg(e) {
    var m = e.data; if (!el || !frame || !m || m.scenic !== 1 || e.source !== frame.contentWindow) return;
    if (m.op === 'ready') { if (M) applyMask(M); el.style.opacity = '1'; frameFade(0); setTimeout(function () { if (el) setLevel(LV.level, LV.v, 1.5); }, 350); post({ op: 'imm', level: LV.level, v: LV.v }); }
    else if (m.op === 'list') { post({ op: 'shots', shots: shots() }); post({ op: 'envs', list: envs(), def: sget(DKEY) || null }); }
    else if (m.op === 'save' && m.shot) { var l = shots().filter(function (s) { return s.id !== m.shot.id; }); l.unshift(m.shot); keep(l); }
    else if (m.op === 'del' && m.id) keep(shots().filter(function (s) { return s.id !== m.id; }));
    else if (m.op === 'close') finish();
    else if (m.op === 'scene' && (m.id === 'alps' || m.id === 'bled')) { setSceneId(m.id, m.appearance); if (!defEnv()) showScene(m.id, m.appearance); }
    else if (m.op === 'immersion' && (m.level === 'ambient' || m.level === 'full')) setLevel(m.level, +m.v || 0.6);
    else if (m.op === 'look' && LV.level === 'ambient') { turn(+m.lx || 0, +m.ly || 0); if (!anim || anim.done) applyMask(levelRect(LV.v)); }
    else if (m.op === 'env-save' && m.env && m.env.id) { var E = envs().filter(function (x) { return x.id !== m.env.id; }), was = envs().map(function (x) { return x.id; }).indexOf(m.env.id); if (was >= 0) E.splice(was, 0, m.env); else E.unshift(m.env); sset(EKEY, E.slice(0, 30)); if (sget(DKEY) === m.env.id) showScene(m.env.scene, m.env.appearance); }
    else if (m.op === 'env-del' && m.id) sset(EKEY, envs().filter(function (x) { return x.id !== m.id; }));
    else if (m.op === 'env-def') { sset(DKEY, m.id || null); var d = defEnv(); showScene(d ? d.scene : sget(SKEY) || 'bled', d ? d.appearance : sget(AKEY)); }
  }
  function finish() {
    if (!el) return; root.removeEventListener('message', onMsg); var e0 = el, f0 = frame; hold(false); turn(0, 0);
    var r = winRect(), out = function () { el = null; e0.style.transition = 'opacity .55s ease'; e0.style.opacity = '0'; frameFade(1);
      setTimeout(function () { try { f0.src = 'about:blank'; } catch (er) {} e0.remove(); if (frame === f0) frame = null; }, 600); };   // the page and its GPU memory go with it
    if (r) tweenMask(r, 1.1).then(out); else out();
    var f = done; done = null; if (f) setTimeout(function () { f(null); }, r ? 1250 : 120);
  }
  function openScenic() {
    return new Promise(function (res) {
      if (el) return res(null); done = res;
      var cam = root.SpatialRoom && root.SpatialRoom.camera; base0 = cam ? cam.quaternion.clone() : null;
      el = document.createElement('div'); el.style.cssText = 'position:fixed;inset:0;z-index:2147483600;opacity:0;transition:opacity .7s ease;background:transparent';
      frame = document.createElement('iframe'); frame.title = 'Scenic World'; frame.setAttribute('allow', 'fullscreen; autoplay');
      frame.style.cssText = 'border:0;width:100%;height:100%;display:block;background:transparent'; frame.src = src();
      el.appendChild(frame); document.body.appendChild(el); root.addEventListener('message', onMsg);
      M = null; applyMask(winRect() || levelRect(0.5));                   // it starts as the window: the same rectangle, the same place
      setTimeout(function () { if (el && el.style.opacity !== '1') { el.style.opacity = '1'; frameFade(0); setLevel(LV.level, LV.v, 1.5); } }, 9000);   // never stuck behind a slow load
    });
  }
  root.addEventListener('resize', function () { if (el && LV) applyMask(levelRect(LV.v)); });

  root.SpatialScenic = { view: function (v) { if (v) { Object.keys(v).forEach(function (k) { if (k in ADJ) ADJ[k] = +v[k]; }); saveAdj(); } return JSON.parse(JSON.stringify(ADJ)); }, bar: showBar, make: function () { return [make()]; }, open: openScenic, close: finish, moments: shots, envs: envs, isOpen: function () { return !!el; }, level: function () { return el ? { level: LV.level, v: LV.v, mask: M } : null; }, focus: function (on) { if (frame) post({ op: 'focus', on: !!on }); } };
})(window);

/* Minest · Spatial Home — the things that are the apps (the fishing rod became the Octo aquarium in entries.js).
   Each one: a voxel model with its moving parts, set(k) (k = 0 at rest … 1 opened / in use, the short physical
   feedback), idle(t), a hit box, an anchor in the room, the camera's close-up, and the feature it stands for
   (bridge.js). Record shape kept by Phase 3: { id, feature, env, anchor, p, ry, s }. */
(function (root) {
  'use strict';
  var THREE = root.THREE, SV = root.SpatialVoxel, VB = SV.VB, MAT = SV.MAT;
  function ease(k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  function seg(k, a, b) { return Math.max(0, Math.min(1, (k - a) / (b - a))); }
  function hitBox(g, x0, y0, z0, x1, y1, z1) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), new THREE.MeshBasicMaterial({ visible: false }));
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.add(m); return m;
  }

  /* ---------------------------------------------------------------- typewriter (a mint portable, after the Hermes 3000) */
  function typewriter() {
    var g = new THREE.Group(), v = new VB(201), i, r;
    v.box(-0.18, 0, -0.15, 0.18, 0.045, 0.17, 'mintDark'); v.box(-0.17, 0.045, -0.15, 0.17, 0.11, 0.0, 'mint', 0.03);
    v.box(-0.17, 0.045, 0.0, 0.17, 0.085, 0.05, 'mint'); v.box(-0.17, 0.045, 0.05, 0.17, 0.068, 0.1, 'mint'); v.box(-0.17, 0.045, 0.1, 0.17, 0.052, 0.165, 'mint');
    v.box(-0.1, 0.11, -0.1, 0.1, 0.115, -0.02, 'dark'); v.box(-0.05, 0.085, 0.0, 0.05, 0.1, 0.012, 'plaster'); v.box(-0.04, 0.088, 0.012, 0.04, 0.097, 0.014, 'red');
    g.add(v.mesh());
    var rows = [];
    for (r = 0; r < 3; r++) {
      var kv = new VB(210 + r), z = 0.025 + r * 0.05, y = 0.088 - r * 0.018, n = r === 2 ? 8 : 9;
      for (i = 0; i < n; i++) { var x = -0.135 + i * 0.03 + (r === 1 ? 0.012 : 0) + (r === 2 ? 0.02 : 0); kv.box(x + 0.008, y - 0.01, z + 0.008, x + 0.016, y, z + 0.016, 'dark'); kv.box(x, y, z, x + 0.024, y + 0.008, z + 0.024, 'cream', 0.04); }
      if (r === 2) kv.box(-0.07, y - 0.012, z + 0.036, 0.07, y - 0.004, z + 0.052, 'cream');
      var km = kv.mesh(); g.add(km); rows.push(km);
    }
    var car = new THREE.Group(), cv = new VB(220);
    cv.box(-0.2, 0.11, -0.13, 0.2, 0.15, -0.07, 'dark'); cv.box(-0.23, 0.115, -0.115, -0.2, 0.145, -0.085, 'metal'); cv.box(0.2, 0.115, -0.115, 0.23, 0.145, -0.085, 'metal');
    cv.box(-0.2, 0.15, -0.075, 0.2, 0.156, -0.066, 'metal'); cv.box(-0.215, 0.13, -0.07, -0.205, 0.2, -0.06, 'metal'); cv.box(-0.24, 0.19, -0.07, -0.205, 0.2, -0.06, 'metal');
    car.add(cv.mesh());
    var paper = new THREE.Group(), pv = new VB(221);
    pv.box(-0.105, 0.13, -0.105, 0.105, 0.33, -0.1, 'paper');
    for (i = 0; i < 5; i++) pv.box(-0.085, 0.3 - i * 0.022, -0.1, 0.085 - ((i * 37) % 5) * 0.02, 0.305 - i * 0.022, -0.099, 'ink');
    paper.add(pv.mesh()); car.add(paper); g.add(car);
    return {
      id: 'typewriter', name: '打字机', en: 'Typewriter', icon: '⌨️', feature: 'type', anchor: 'desk.left', group: g,
      hit: hitBox(g, -0.24, 0, -0.16, 0.24, 0.36, 0.18), label: [0, 0.42, 0],
      focus: { pos: [-0.36, 1.2, -1.28], look: [-0.36, 0.9, -1.95] },
      set: function (k) {
        var t = seg(k, 0, 0.62), n = Math.floor(t * 6), f = t * 6 - n;
        for (var j = 0; j < 3; j++) rows[j].position.y = (t < 1 && n % 3 === j) ? -0.007 * Math.sin(f * Math.PI) : 0;
        car.position.x = t < 1 ? -0.012 * Math.min(6, n + (f > 0.5 ? 1 : 0)) : -0.072 * (1 - ease(seg(k, 0.62, 0.85)));
        paper.position.y = 0.012 * Math.min(6, t * 6) * 0.5 + 0.03 * ease(seg(k, 0.8, 1));
      }, idle: function () {}
    };
  }

  /* ---------------------------------------------------------------- planner: the cover really opens on its spine */
  function planner() {
    var g = new THREE.Group(), v = new VB(301), i;
    v.box(-0.118, 0, -0.158, 0.118, 0.006, 0.158, 'blueDeep'); v.box(-0.112, 0.006, -0.152, 0.112, 0.026, 0.152, 'paper');
    for (i = 0; i < 4; i++) v.box(-0.112, 0.009 + i * 0.004, -0.1525, 0.1125, 0.01 + i * 0.004, 0.1525, 'plaster2');
    v.box(-0.122, 0, -0.158, -0.112, 0.03, 0.158, 'blueDeep');                                          // spine
    /* the day inside: hour lines and three time blocks */
    for (i = 0; i < 9; i++) v.box(-0.09, 0.026, -0.125 + i * 0.03, 0.095, 0.0265, -0.123 + i * 0.03, 'grout');
    v.box(-0.06, 0.026, -0.12, 0.07, 0.0275, -0.068, 'blueSoft'); v.box(-0.06, 0.026, -0.06, 0.03, 0.0275, -0.036, 'gold'); v.box(-0.06, 0.026, 0.0, 0.09, 0.0275, 0.052, 'pink2');
    v.box(-0.06, 0.026, 0.09, 0.05, 0.0275, 0.114, 'leaf2');
    v.box(0.05, 0, 0.158, 0.064, 0.027, 0.2, 'red');                                                    // ribbon
    v.box(0.16, 0, -0.1, 0.172, 0.012, 0.08, 'ink'); v.box(0.16, 0, 0.08, 0.172, 0.012, 0.1, 'gold');   // pen beside it
    g.add(v.mesh());
    var piv = new THREE.Group(); piv.position.set(-0.118, 0.029, 0);
    var c = new VB(302);
    c.box(0, 0, -0.158, 0.236, 0.006, 0.158, 'blue', 0.03); c.box(0.19, 0.006, -0.158, 0.204, 0.008, 0.158, 'gold');
    c.box(0.05, 0.006, -0.07, 0.16, 0.0075, 0.0, 'cream'); c.box(0.065, 0.0075, -0.05, 0.145, 0.008, -0.042, 'ink'); c.box(0.065, 0.0075, -0.03, 0.12, 0.008, -0.022, 'ink');
    c.box(0, -0.001, -0.15, 0.228, 0, 0.15, 'paper');
    piv.add(c.mesh()); g.add(piv);
    return {
      id: 'planner', name: '日程本', en: 'Planner', icon: '📘', feature: 'routine', anchor: 'desk.right', group: g,
      hit: hitBox(g, -0.14, 0, -0.17, 0.19, 0.1, 0.2), label: [0, 0.2, 0],
      focus: { pos: [0.42, 1.28, -1.3], look: [0.42, 0.8, -1.88] },
      set: function (k) { var e = ease(k); piv.rotation.z = e * 3.02; piv.position.y = 0.029 + Math.sin(e * Math.PI) * 0.012; }, idle: function () {}
    };
  }

  /* ---------------------------------------------------------------- bulletin board: three columns, a card moves on */
  function board() {
    var g = new THREE.Group(), v = new VB(501), i, j;
    v.box(-0.8, -0.55, 0, 0.8, 0.55, 0.03, 'wood', 0.04); v.box(-0.76, -0.51, 0.03, 0.76, 0.51, 0.036, 'cork');
    for (i = 0; i < 60; i++) v.cb(-0.72 + v.r() * 1.44, -0.48 + v.r() * 0.94, 0.036, 0.03, 0.03, 0.001, v.r() < 0.5 ? '#c9a474' : '#e0c093');
    var heads = ['blue', 'gold', 'coral'], cols = [['paper', 'cream', '#dbe9fb'], ['paper', '#fde9b8'], ['#d8f0d2']], pins = ['red', 'blue', 'gold'];
    function card(b, cx, cy, col, pin) {
      b.box(cx - 0.19, cy - 0.075, 0, cx + 0.19, cy + 0.075, 0.008, col, 0.03);
      b.box(cx - 0.15, cy + 0.025, 0.008, cx + 0.1, cy + 0.04, 0.0095, 'ink'); b.box(cx - 0.15, cy - 0.01, 0.008, cx + 0.14, cy, 0.0095, 'grout'); b.box(cx - 0.15, cy - 0.04, 0.008, cx + 0.04, cy - 0.03, 0.0095, 'grout');
      b.box(cx + 0.12, cy + 0.03, 0.008, cx + 0.165, cy + 0.055, 0.0095, pin === 'red' ? 'gold' : 'coral');
      b.box(cx - 0.012, cy + 0.05, 0.008, cx + 0.012, cy + 0.074, 0.03, pin);
    }
    for (i = 0; i < 3; i++) {
      var cx = -0.5 + i * 0.5;
      v.box(cx - 0.2, 0.4, 0.036, cx + 0.2, 0.47, 0.044, heads[i]); v.box(cx - 0.15, 0.425, 0.044, cx + 0.02, 0.445, 0.046, 'paper');
      var b = new VB(510 + i);
      for (j = 0; j < cols[i].length - (i === 0 ? 1 : 0); j++) card(b, cx, 0.28 - j * 0.185, cols[i][j], pins[(i + j) % 3]);
      var m = b.mesh(); m.position.z = 0.037; g.add(m);
    }
    g.add(v.mesh());
    var mv = new VB(520); card(mv, 0, 0, '#dbe9fb', 'blue');
    var mover = mv.mesh(); g.add(mover);
    var A = [-0.5, 0.28 - 2 * 0.185], B = [0, 0.28 - 2 * 0.185];
    return {
      id: 'board', name: '布告栏', en: 'Bulletin board', icon: '📌', feature: 'kanban', anchor: 'wall.left', group: g,
      hit: hitBox(g, -0.8, -0.55, 0, 0.8, 0.55, 0.08), label: [0, 0.7, 0.05],
      focus: { pos: [-1.35, 1.56, -0.3], look: [-3, 1.58, -0.3] },
      set: function (k) {
        var e = ease(seg(k, 0.1, 0.9)), lift = Math.sin(e * Math.PI);
        mover.position.set(A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e + lift * 0.03, 0.037 + lift * 0.09); mover.rotation.z = lift * -0.12;
      }, idle: function () {}
    };
  }

  /* ---------------------------------------------------------------- collection album on its stand */
  function album() {
    var g = new THREE.Group(), body = new THREE.Group(), v = new VB(601), i, j;
    v.box(-0.17, 0, -0.09, 0.17, 0.02, 0.07, 'woodLight'); v.box(-0.17, 0.02, 0.05, 0.17, 0.045, 0.07, 'wood'); v.box(-0.02, 0.02, -0.09, 0.02, 0.26, -0.07, 'wood');
    g.add(v.mesh());
    body.position.set(0, 0.022, 0.035); body.rotation.x = -0.2; g.add(body);
    var bv = new VB(602), cols = ['coral', 'blueSoft', 'gold', 'leaf2', 'pink2', 'cyan'];
    bv.box(-0.13, 0, -0.045, 0.13, 0.32, -0.039, 'ink'); bv.box(-0.124, 0.006, -0.039, 0.124, 0.314, -0.006, 'paper'); bv.box(-0.135, 0, -0.045, -0.125, 0.32, 0.0, 'ink');
    bv.box(-0.136, 0.05, -0.046, -0.124, 0.065, 0.001, 'gold'); bv.box(-0.136, 0.255, -0.046, -0.124, 0.27, 0.001, 'gold');
    for (i = 0; i < 2; i++) for (j = 0; j < 3; j++) { var x = -0.085 + i * 0.105, y = 0.03 + j * 0.095; bv.box(x, y, -0.006, x + 0.075, y + 0.075, -0.005, 'plaster2'); bv.box(x + 0.008, y + 0.014, -0.005, x + 0.067, y + 0.067, -0.004, cols[i * 3 + j]); }
    body.add(bv.mesh());
    var piv = new THREE.Group(); piv.position.set(-0.13, 0, -0.004); body.add(piv);
    var cv = new VB(603);
    cv.box(0, 0, 0, 0.26, 0.32, 0.007, 'ink', 0.03); cv.box(0.005, 0.005, -0.001, 0.255, 0.315, 0, 'paper');
    [[0.012, 0.012], [0.218, 0.012], [0.012, 0.278], [0.218, 0.278]].forEach(function (p) { cv.box(p[0], p[1], 0.007, p[0] + 0.03, p[1] + 0.03, 0.009, 'gold'); });
    [[0.115, 0.2, 0.03, 0.03], [0.085, 0.17, 0.09, 0.03], [0.1, 0.14, 0.06, 0.03], [0.085, 0.11, 0.03, 0.03], [0.145, 0.11, 0.03, 0.03]].forEach(function (s) { cv.box(s[0], s[1], 0.007, s[0] + s[2], s[1] + s[3], 0.0095, 'gold'); });
    cv.box(0.07, 0.05, 0.007, 0.19, 0.062, 0.0085, 'gold');
    piv.add(cv.mesh());
    return {
      id: 'album', name: '收藏册', en: 'Collection album', icon: '📔', feature: 'lists', anchor: 'shelf.mid', group: g,
      hit: hitBox(g, -0.18, 0, -0.1, 0.18, 0.38, 0.12), label: [0, 0.46, 0],
      focus: { pos: [1.72, 1.28, -0.82], look: [2.8, 1.14, -0.82] },
      set: function (k) { var e = ease(k); body.position.z = 0.035 + 0.1 * ease(seg(k, 0, 0.45)); body.position.y = 0.022 + 0.02 * Math.sin(seg(k, 0, 0.45) * Math.PI); piv.rotation.y = -2.25 * ease(seg(k, 0.3, 1)); body.rotation.x = -0.2 + 0.08 * e; }, idle: function () {}
    };
  }

  /* ---------------------------------------------------------------- holographic projector */
  function projector() {
    var g = new THREE.Group(), v = new VB(701), i;
    [[-0.12, -0.12], [0.09, -0.12], [-0.12, 0.09], [0.09, 0.09]].forEach(function (p) { v.box(p[0], 0, p[1], p[0] + 0.03, 0.015, p[1] + 0.03, 'brass'); });
    v.cb(0, 0.015, 0, 0.3, 0.04, 0.3, 'ink', 0.03); v.cb(0, 0.055, 0, 0.26, 0.012, 0.26, 'brass'); v.cb(0, 0.067, 0, 0.22, 0.035, 0.22, 'ink'); v.cb(0, 0.102, 0, 0.17, 0.012, 0.17, 'brass');
    v.box(-0.05, 0.03, 0.15, 0.05, 0.05, 0.156, 'dark'); v.box(0.08, 0.028, 0.15, 0.1, 0.048, 0.16, 'brass');
    g.add(v.mesh());
    var lv = new VB(702); lv.cb(0, 0.114, 0, 0.12, 0.008, 0.12, 'cyan'); lv.box(-0.04, 0.036, 0.156, -0.02, 0.044, 0.158, 'cyan'); lv.box(-0.01, 0.036, 0.156, 0.01, 0.044, 0.158, '#9af7c6');
    var lens = lv.mesh(MAT.glow(1), true); lens.material.transparent = true; g.add(lens);
    var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.05, 0.5, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x63e6ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    beam.position.y = 0.37; g.add(beam);
    var holo = new THREE.Group(); holo.position.y = 0.3; g.add(holo);
    var hv = new VB(703);
    hv.cb(0, 0, 0, 0.2, 0.02, 0.2, '#3fc8ff'); hv.cb(-0.03, 0.02, 0.0, 0.09, 0.07, 0.09, '#d8fbff'); hv.cb(0.05, 0.02, -0.03, 0.06, 0.05, 0.06, '#bff4ff');
    hv.cb(-0.03, 0.09, 0, 0.07, 0.02, 0.07, '#3fa0ff'); hv.cb(-0.03, 0.11, 0, 0.045, 0.02, 0.045, '#3fa0ff'); hv.cb(0.05, 0.07, -0.03, 0.02, 0.05, 0.02, '#8fe8ff');
    hv.cb(0.06, 0.02, 0.06, 0.03, 0.03, 0.03, '#7dffb0'); hv.cb(-0.07, 0.02, 0.07, 0.025, 0.02, 0.025, '#7dffb0');
    var hm = hv.mesh(MAT.holo(0), true); holo.add(hm);
    var dots = new VB(704); for (i = 0; i < 14; i++) dots.cb((dots.r() - 0.5) * 0.26, dots.r() * 0.34, (dots.r() - 0.5) * 0.26, 0.008, 0.008, 0.008, 'cyan');
    var dm = dots.mesh(MAT.holo(0.25), true); dm.position.y = 0.14; g.add(dm);
    var kk = 0;
    /* 2026-11-13: the holo screen — your own words, typed in, always showing above the lens (seen from anywhere in the room) */
    var HS = holoScreen(g);
    return {
      id: 'projector', name: '全息投影仪', en: 'Holo projector', icon: '🔮', feature: 'holo', anchor: 'cabinet.top', group: g,
      hit: hitBox(g, -0.17, 0, -0.17, 0.17, 0.62, 0.17), label: [0, 0.7, 0],
      focus: { pos: [1.85, 1.3, 1.2], look: [2.8, 0.98, 1.2] },
      panel: function (ctx) { return HS.edit(ctx && ctx.container); },
      set: function (k) { kk = k; var e = ease(k), txt = HS.has(); beam.material.opacity = (txt ? 0.04 : 0) + (txt ? 0.06 : 0.2) * e; hm.material.opacity = txt ? 0 : 0.85 * e; holo.scale.setScalar(0.25 + 0.95 * e); holo.position.y = 0.14 + 0.22 * e; dm.material.opacity = 0.25 + 0.5 * e; },
      idle: function (t) {
        holo.rotation.y = t * (0.5 + kk * 0.8); dm.rotation.y = -t * 0.3; lens.material.opacity = 0.7 + 0.3 * Math.sin(t * 2.2);
        var txt = HS.has(); if (kk > 0 || txt) beam.material.opacity = (txt ? 0.04 + 0.06 * ease(kk) : 0.2 * ease(kk)) * (0.86 + 0.14 * Math.sin(t * 17));
        if (txt) hm.material.opacity = 0; else if (kk > 0) hm.material.opacity = 0.85 * ease(kk); HS.tick(t);
      }
    };
  }
  /* the holo screen: a pane of light above the projector, text drawn on a canvas (cyan scanlines, a typing reveal when the
     text changes). Kept on this device ('minest.holoScreen.v1'); the panel can fill it from today's board. */
  var HKEY = 'minest.holoScreen.v1', HCOL = { cyan: [99, 230, 255], green: [125, 255, 176], amber: [255, 196, 99], violet: [196, 150, 255] };
  function holoScreen(g) {
    var st = { text: '', color: 'cyan' }; try { var raw = JSON.parse(localStorage.getItem(HKEY) || 'null'); if (raw && typeof raw.text === 'string') st = { text: raw.text.slice(0, 160), color: HCOL[raw.color] ? raw.color : 'cyan' }; } catch (e) {}
    var cv = document.createElement('canvas'); cv.width = 640; cv.height = 400; var c = cv.getContext('2d');
    var tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
    var mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
    var pane = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.2875), mat); pane.position.set(0, 0.42, 0.02); pane.rotation.x = -0.12; g.add(pane);
    var shown = -1, revealFrom = 0, lastPaint = -1, t0 = 0;
    function lines(text, font, maxW) {
      c.font = font; var out = [];
      String(text).split('\n').forEach(function (para) {
        var cjk = /[\u3400-\u9fff]/.test(para), parts = cjk ? para.split('') : para.split(/(\s+)/), line = '';
        parts.forEach(function (w) { var tt = line + w; if (c.measureText(tt).width > maxW && line) { out.push(line.trim()); line = w.replace(/^\s+/, ''); } else line = tt; });
        out.push(line.trim());
      });
      return out;
    }
    function paint(t) {
      var W = cv.width, H = cv.height, col = HCOL[st.color] || HCOL.cyan, rgb = col.join(',');
      c.clearRect(0, 0, W, H);
      c.strokeStyle = 'rgba(' + rgb + ',0.75)'; c.lineWidth = 4;                                   // corner brackets
      [[14, 14, 1, 1], [W - 14, 14, -1, 1], [14, H - 14, 1, -1], [W - 14, H - 14, -1, -1]].forEach(function (q) { c.beginPath(); c.moveTo(q[0] + 46 * q[2], q[1]); c.lineTo(q[0], q[1]); c.lineTo(q[0], q[1] + 46 * q[3]); c.stroke(); });
      c.fillStyle = 'rgba(3,14,22,0.62)'; c.fillRect(14, 14, W - 28, H - 28); c.fillStyle = 'rgba(' + rgb + ',0.08)'; c.fillRect(14, 14, W - 28, H - 28);
      var text = st.text, n = Math.min(text.length, Math.floor((t - revealFrom) * 26)), vis = text.slice(0, Math.max(0, n));
      var fs = 64, L; do { L = lines(text, '600 ' + fs + 'px -apple-system,"PingFang SC",sans-serif', W - 80); if (L.length * fs * 1.22 <= H - 70) break; fs -= 4; } while (fs > 20);
      L = lines(vis, '600 ' + fs + 'px -apple-system,"PingFang SC",sans-serif', W - 80);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = 'rgba(' + rgb + ',0.9)'; c.shadowBlur = 18; c.fillStyle = 'rgba(' + col.map(function (v) { return Math.min(255, v + 60); }).join(',') + ',1)';
      var total = lines(text, c.font, W - 80).length, y0 = H / 2 - (total - 1) * fs * 0.61;
      L.forEach(function (ln, i) { c.fillText(ln, W / 2, y0 + i * fs * 1.22); });
      if (n < text.length && Math.floor(t * 4) % 2 === 0) { var last = L[L.length - 1] || ''; c.fillRect(W / 2 + c.measureText(last).width / 2 + 6, y0 + (L.length - 1) * fs * 1.22 - fs * 0.45, fs * 0.08, fs * 0.9); }
      c.shadowBlur = 0; c.fillStyle = 'rgba(0,0,0,0.16)'; for (var y = (t * 40) % 6; y < H; y += 6) c.fillRect(14, y, W - 28, 2);   // scanlines
      tex.needsUpdate = true;
    }
    function apply() { pane.visible = !!st.text; revealFrom = t0; shown = -1; }
    function save() { try { localStorage.setItem(HKEY, JSON.stringify(st)); } catch (e) {} }
    apply();
    var api = {
      has: function () { return !!st.text; },
      tick: function (t) {
        t0 = t; if (!st.text) return;
        mat.opacity = 0.88 + 0.12 * Math.sin(t * 23) * Math.sin(t * 3.1);
        var typing = (t - revealFrom) * 26 < st.text.length + 4;
        if (t - lastPaint > (typing ? 0.04 : 0.12)) { lastPaint = t; paint(t); }
        pane.position.y = 0.42 + Math.sin(t * 1.3) * 0.006;
      },
      set: function (text, color) { st.text = String(text || '').slice(0, 160); if (color && HCOL[color]) st.color = color; save(); apply(); },
      /* the panel: type your own words (it shows live on the screen behind), or take today's word / chart / countdown */
      edit: function (container) {
        return new Promise(function (res) {
          var box = document.createElement('div'); box.className = 'sh-holoed';
          box.innerHTML = '<style>.sh-holoed{position:absolute;z-index:9;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(440px,calc(100% - 24px));padding:12px;border-radius:18px;background:rgba(10,22,34,.86);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid rgba(99,230,255,.35);color:#dff8ff;font:14px/1.4 -apple-system,"PingFang SC",sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.35)}' +
            '.sh-holoed b{font-size:14px}.sh-holoed textarea{width:100%;box-sizing:border-box;margin:8px 0;min-height:64px;resize:none;border-radius:12px;border:1px solid rgba(99,230,255,.4);background:rgba(0,0,0,.35);color:#eaffff;font:16px/1.35 -apple-system,"PingFang SC",sans-serif;padding:8px 10px}' +
            '.sh-holoed .r{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.sh-holoed button{flex:1 1 auto;padding:8px 10px;border-radius:11px;border:1px solid rgba(99,230,255,.35);background:rgba(99,230,255,.1);color:#dff8ff;font:inherit;font-weight:600;cursor:pointer}' +
            '.sh-holoed button.pri{background:#2fa6d6;border-color:transparent;color:#fff}.sh-holoed .c{flex:0 0 30px;height:30px;padding:0;border-radius:50%}.sh-holoed .c.on{box-shadow:0 0 0 2px #fff}.sh-holoed small{opacity:.65}<\/style>' +
            '<b>全息屏</b> <small>打字就会显示在投影仪上方 · 最多 160 字</small><textarea maxlength="160" placeholder="在这里输入要投影的文字…"></textarea>' +
            '<div class="r" data-r="fill"><button type="button" data-f="word">今日单词</button><button type="button" data-f="chart">今日 Anchor Chart</button><button type="button" data-f="exam">考试倒计时</button></div>' +
            '<div class="r" data-r="col">' + Object.keys(HCOL).map(function (k) { return '<button type="button" class="c' + (k === st.color ? ' on' : '') + '" data-c="' + k + '" title="' + k + '" style="background:rgb(' + HCOL[k].join(',') + ')"></button>'; }).join('') + '<button type="button" data-a="clear">清空</button></div>' +
            '<div class="r"><button type="button" data-a="holo">打开全息展示</button><button type="button" class="pri" data-a="done">✓ 好了</button></div>';
          (container || document.body).appendChild(box);
          var ta = box.querySelector('textarea'); ta.value = st.text;
          ta.addEventListener('input', function () { api.set(ta.value); });
          ['keydown', 'keyup', 'keypress'].forEach(function (k) { ta.addEventListener(k, function (e) { e.stopPropagation(); if (k === 'keydown' && e.key === 'Escape') finish(null); }); });
          setTimeout(function () { try { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) {} }, 60);
          function finish(r) { box.remove(); res(r); }
          function fill(kind) {
            var E = root.SpatialEC6 && root.SpatialEC6._, txt = '';
            try {
              if (kind === 'word') { var w = E && E.wordState(); txt = w && w.card ? w.card.title + (w.card.meaning ? '\n' + w.card.meaning : '') : ''; if (!txt) return '今天还没有单词任务'; }
              else if (kind === 'chart') { var subs = ['ela', 'math', 'sci', 'ss', 'other']; for (var i = 0; i < subs.length && !txt; i++) { var h = E && E.pick(subs[i]); if (h && h.k) txt = h.k.title; } if (!txt) return '今天还没有选 Anchor Chart'; }
              else if (kind === 'exam') { var S = E && E.S(), d = E && E.daysLeft(); if (!S || !isFinite(d)) return '还没有设置考试日期'; txt = (S.exam && S.exam.name || '考试') + '\n还有 ' + d + ' 天'; }
            } catch (e) { return '没能读到布告栏的数据'; }
            ta.value = txt.slice(0, 160); api.set(ta.value); return '';
          }
          box.addEventListener('click', function (e) {
            var b = e.target.closest('button'); if (!b) return; e.stopPropagation();
            if (b.dataset.f) { var msg = fill(b.dataset.f); if (msg) { b.textContent = msg; setTimeout(function () { b.textContent = { word: '今日单词', chart: '今日 Anchor Chart', exam: '考试倒计时' }[b.dataset.f]; }, 1800); } return; }
            if (b.dataset.c) { st.color = b.dataset.c; save(); apply(); [].forEach.call(box.querySelectorAll('.c'), function (x) { x.classList.toggle('on', x === b); }); return; }
            if (b.dataset.a === 'clear') { ta.value = ''; api.set(''); return; }
            if (b.dataset.a === 'holo') { finish({ feature: 'holo' }); return; }
            if (b.dataset.a === 'done') finish(null);
          });
          ['pointerdown', 'touchstart', 'wheel'].forEach(function (k) { box.addEventListener(k, function (e) { e.stopPropagation(); }, { passive: true }); });
        });
      }
    };
    return api;
  }

  /* ---------------------------------------------------------------- magic ornament: a little world under glass, a ring round it */
  function ornament() {
    var g = new THREE.Group(), v = new VB(801), i;
    v.cb(0, 0, 0, 0.16, 0.025, 0.16, 'woodDark'); v.cb(0, 0.025, 0, 0.13, 0.02, 0.13, 'wood'); v.cb(0, 0.045, 0, 0.1, 0.008, 0.1, 'brass');
    g.add(v.mesh());
    var inner = new THREE.Group(); inner.position.y = 0.15; g.add(inner);
    var iv = new VB(802);
    iv.cb(0, -0.05, 0, 0.05, 0.02, 0.05, '#a88a74'); iv.cb(0, -0.03, 0, 0.09, 0.02, 0.09, '#b89b82'); iv.cb(0, -0.01, 0, 0.11, 0.012, 0.11, 'leaf2');
    iv.cb(-0.012, 0.002, 0, 0.045, 0.035, 0.045, 'plaster'); iv.cb(-0.012, 0.037, 0, 0.035, 0.012, 0.035, 'blue'); iv.cb(-0.012, 0.049, 0, 0.02, 0.01, 0.02, 'blue');
    iv.cb(0.035, 0.002, 0.02, 0.012, 0.03, 0.012, 'wood'); iv.cb(0.035, 0.028, 0.02, 0.035, 0.03, 0.035, 'leaf'); iv.cb(0.03, 0.002, -0.03, 0.02, 0.018, 0.02, 'plaster');
    inner.add(iv.mesh());
    var ring = new THREE.Group(); ring.position.y = 0.15; g.add(ring);
    var rv = new VB(803);
    for (i = 0; i < 16; i++) { var a = i / 16 * Math.PI * 2; rv.cb(Math.cos(a) * 0.088, Math.sin(a) * 0.088 - 0.007, 0, 0.014, 0.014, 0.014, i % 4 === 0 ? '#fff3b0' : 'gold'); }
    ring.add(rv.mesh(MAT.glow(), true));
    var glass = new THREE.Mesh(new THREE.IcosahedronGeometry(0.105, 1), new THREE.MeshPhongMaterial({ color: 0xdff3ff, transparent: true, opacity: 0.22, shininess: 120, specular: 0xffffff, flatShading: true, depthWrite: false }));
    glass.position.y = 0.15; g.add(glass);
    var glow = new THREE.Mesh(new THREE.IcosahedronGeometry(0.1, 1), new THREE.MeshBasicMaterial({ color: 0xb48cff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    glow.position.y = 0.15; g.add(glow);
    var kk = 0, spin = 0, last = 0;
    return {
      id: 'ornament', name: '魔法摆件', en: 'Magic ornament', icon: '🌀', feature: 'portal', anchor: 'sill.left', group: g,
      hit: hitBox(g, -0.12, 0, -0.12, 0.12, 0.28, 0.12), label: [0, 0.34, 0],
      focus: { pos: [-0.72, 1.3, -1.82], look: [-0.82, 1.08, -2.63] },
      set: function (k) { kk = k; glow.material.opacity = 0.16 * ease(k); glow.scale.setScalar(1 + 0.35 * ease(k)); },
      idle: function (t) { var dt = Math.min(0.1, t - last); last = t; spin += dt * (0.6 + kk * 9); ring.rotation.y = spin; inner.rotation.y = -spin * 0.3; inner.position.y = 0.15 + Math.sin(t * 1.3) * 0.006; }
    };
  }

  function build(room, scene, opts) {
    var list = [typewriter(), planner(), board(), album(), projector(), ornament()];
    if (root.SpatialEntries) list = list.concat(root.SpatialEntries.make(opts || {}));
    if (root.SpatialScenic) list = list.concat(root.SpatialScenic.make());          // the Scenic Window (scenic-window.js)
    if (root.SpatialEC6) list.forEach(function (o) { if (o.id === 'board') root.SpatialEC6.attach(o); });   // EC–6 Study Studio: the board is the daily hub
    if (root.SpatialMochiDay) list.forEach(function (o) { if (o.id === 'mochi') root.SpatialMochiDay.attach(o); });   // Mochi follows the EC–6 day
    list.forEach(function (o) {
      var a = room.anchors[o.anchor]; o.group.position.set(a.p[0], a.p[1], a.p[2]); o.group.rotation.y = a.ry;
      o.hit.userData.obj = o; o.k = 0; o.set(0); scene.add(o.group);
      o.group.updateMatrixWorld(true);
      o.labelAt = new THREE.Vector3(o.label[0], o.label[1], o.label[2]).applyMatrix4(o.group.matrixWorld);
      o.centre = new THREE.Box3().setFromObject(o.hit).getCenter(new THREE.Vector3());
      if (o.afterBuild) o.afterBuild();
    });
    return list;
  }
  root.SpatialObjects = { build: build, make: { typewriter: typewriter, planner: planner, board: board, album: album, projector: projector, ornament: ornament } };   // make: one thing's model alone (Clun 2.0 sets them out in its rooms)
})(window);

/* Minest · Spatial Home — the entry update (2026-11-12): Octo aquarium (replaces the fishing rod), magic quill → 3D Type (type3d/),
   Mochi on the desk → today's Liquid Routine card, a glass car key → Knowledge Drive (garage cut-scene), a medal box / medal
   board → Rings, a reading stand → Knowledge, a vintage car model → CarPlay (车载闪卡).
   Same contract as objects.js: { id, name, icon, feature, anchor, group, hit, label, focus, set(k), idle(t) } plus, where needed,
   focus2 (a second close-up before the cut), cine(ctx) (a short scene of its own) and card() (a card instead of a feature).
   Reuses what exists: the real Octo model (octopus-pet-raising-v6/models/*.glb, the one Pet Raising and the Aquarium load),
   Mochi's look from Liquid Routine (.mochi-fill / rim / eyes colours), the Routine's own store (liquid-routine.v1) and the
   Rings day record (minest.rewards.day.v1). Nothing here writes to them. */
(function (root) {
  'use strict';
  var THREE = root.THREE, SV = root.SpatialVoxel, VB = SV.VB, MAT = SV.MAT;
  function ease(k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  function seg(k, a, b) { return Math.max(0, Math.min(1, (k - a) / (b - a))); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function hitBox(g, x0, y0, z0, x1, y1, z1) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), new THREE.MeshBasicMaterial({ visible: false }));
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.add(m); return m;
  }
  function glass(color, opacity) { return new THREE.MeshPhongMaterial({ color: color, transparent: true, opacity: opacity, shininess: 140, specular: 0xffffff, depthWrite: false }); }
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  /* a page asset: next to the Minest page (embedded), one folder up (standalone), or the app's own resolver (iOS) */
  function asset(p) { if (root.minestPetAsset) { try { return root.minestPetAsset(p); } catch (e) {} } return (root.__SPATIAL_HOME_EMBEDDED__ ? '' : '../') + p; }

  /* ================================================================ Octo aquarium (Pet Raising) */
  function aquarium() {
    var g = new THREE.Group(), v = new VB(1101), i;
    var X = 0.42, Z = 0.21, Y0 = 0.62, Y1 = 1.14;            // tank half width / half depth, bottom, top
    /* a blue-and-white Santorini stand with brass feet, a cabinet door at the front */
    v.box(-X - 0.03, 0, -Z - 0.03, X + 0.03, 0.06, Z + 0.03, 'woodDark');
    v.box(-X, 0.06, -Z, X, Y0 - 0.04, Z, 'plaster', 0.03);
    v.box(-X - 0.03, Y0 - 0.04, -Z - 0.03, X + 0.03, Y0, Z + 0.03, 'woodLight', 0.03);
    v.box(-X + 0.04, 0.1, Z, -0.01, Y0 - 0.08, Z + 0.012, 'blue', 0.03); v.box(0.01, 0.1, Z, X - 0.04, Y0 - 0.08, Z + 0.012, 'blue', 0.03);
    v.box(-0.05, 0.3, Z + 0.012, -0.03, 0.36, Z + 0.024, 'brass'); v.box(0.03, 0.3, Z + 0.012, 0.05, 0.36, Z + 0.024, 'brass');
    /* frame: dark metal edges, a lid with a light strip */
    [[-X, -Z], [X - 0.02, -Z], [-X, Z - 0.02], [X - 0.02, Z - 0.02]].forEach(function (p) { v.box(p[0], Y0, p[1], p[0] + 0.02, Y1, p[1] + 0.02, 'dark'); });
    v.box(-X, Y0, -Z, X, Y0 + 0.02, Z, 'dark'); v.box(-X - 0.01, Y1, -Z - 0.01, X + 0.01, Y1 + 0.035, Z + 0.01, 'dark');
    /* sand, rocks, a little arch, kelp */
    v.box(-X + 0.02, Y0 + 0.02, -Z + 0.02, X - 0.02, Y0 + 0.06, Z - 0.02, 'straw', 0.12);
    for (i = 0; i < 26; i++) v.cb(-X + 0.05 + v.r() * (2 * X - 0.1), Y0 + 0.06, -Z + 0.04 + v.r() * (2 * Z - 0.08), 0.02, 0.008, 0.02, v.r() < 0.5 ? 'cream' : 'stone');
    v.cb(-0.26, Y0 + 0.06, -0.08, 0.12, 0.07, 0.1, 'stone2', 0.1); v.cb(-0.24, Y0 + 0.13, -0.08, 0.07, 0.05, 0.07, 'grout', 0.1);
    v.box(0.18, Y0 + 0.06, -0.12, 0.21, Y0 + 0.18, -0.09, 'stone'); v.box(0.31, Y0 + 0.06, -0.12, 0.34, Y0 + 0.18, -0.09, 'stone'); v.box(0.18, Y0 + 0.18, -0.12, 0.34, Y0 + 0.21, -0.09, 'stone');
    v.cb(0.05, Y0 + 0.06, 0.1, 0.06, 0.03, 0.05, 'coral', 0.1); v.cb(0.07, Y0 + 0.09, 0.1, 0.03, 0.03, 0.03, 'pink2');
    g.add(v.mesh());
    var kelp = [];
    [[-0.34, 0.08], [-0.12, -0.14], [0.36, 0.1], [0.26, -0.15]].forEach(function (p, j) {
      var kg = new THREE.Group(); kg.position.set(p[0], Y0 + 0.06, p[1]); g.add(kg);
      var kv = new VB(1110 + j), h = 0.22 + (j % 2) * 0.12;
      for (var y = 0; y < h; y += 0.04) kv.box(-0.008 + Math.sin(y * 18 + j) * 0.012, y, -0.008, 0.008 + Math.sin(y * 18 + j) * 0.012, y + 0.04, 0.008, j % 2 ? 'leaf' : 'leaf2');
      kg.add(kv.mesh()); kelp.push(kg);
    });
    /* water and glass */
    var water = new THREE.Mesh(new THREE.BoxGeometry(2 * X - 0.03, Y1 - Y0 - 0.07, 2 * Z - 0.03), glass(0x5fb4ea, 0.2));
    water.position.y = (Y0 + Y1 - 0.05) / 2 + 0.005; g.add(water);
    var surf = new THREE.Mesh(new THREE.PlaneGeometry(2 * X - 0.03, 2 * Z - 0.03), new THREE.MeshBasicMaterial({ color: 0x9fe0ff, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }));
    surf.rotation.x = -Math.PI / 2; surf.position.y = Y1 - 0.04; g.add(surf);
    var pane = new THREE.Mesh(new THREE.BoxGeometry(2 * X, Y1 - Y0, 2 * Z), glass(0xe6f7ff, 0.1)); pane.position.y = (Y0 + Y1) / 2; g.add(pane);
    var lv = new VB(1102); lv.box(-X + 0.04, Y1 - 0.002, -0.02, X - 0.04, Y1, 0.02, '#e9fbff');
    var lamp = lv.mesh(MAT.glow(0.9), true); g.add(lamp);
    var light = new THREE.PointLight(0x8fdcff, 0.25, 1.6, 2); light.position.set(0, Y1 - 0.06, 0); g.add(light);
    /* bubbles from the rock */
    var bubbles = [], bm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false });
    for (i = 0; i < 9; i++) { var b = new THREE.Mesh(new THREE.SphereGeometry(0.008 + (i % 3) * 0.003, 8, 6), bm); b.userData.ph = i / 9; g.add(b); bubbles.push(b); }
    /* Octo: the real model when it loads, a voxel stand-in until then (or if it cannot) */
    var octo = new THREE.Group(); octo.position.set(0, Y0 + 0.25, 0); g.add(octo);
    var stand = new THREE.Group(), sv = new VB(1103);
    sv.box(-0.05, 0.02, -0.045, 0.05, 0.1, 0.045, 'octo', 0.04); sv.box(-0.04, 0.1, -0.035, 0.04, 0.118, 0.035, 'octo');
    sv.box(-0.032, 0.048, 0.045, -0.014, 0.072, 0.051, 'ink'); sv.box(0.014, 0.048, 0.045, 0.032, 0.072, 0.051, 'ink');
    sv.box(-0.028, 0.062, 0.051, -0.022, 0.068, 0.053, 'paper'); sv.box(0.018, 0.062, 0.051, 0.024, 0.068, 0.053, 'paper');
    stand.add(sv.mesh());
    var arms = [];
    for (i = 0; i < 6; i++) {
      var a = i / 6 * Math.PI * 2, arm = new THREE.Group(); arm.position.set(Math.cos(a) * 0.035, 0.03, Math.sin(a) * 0.03); arm.rotation.y = -a;
      var av = new VB(1120 + i); av.box(0, -0.006, -0.007, 0.03, 0.006, 0.007, 'octo'); av.box(0.028, -0.005, -0.006, 0.055, 0.005, 0.006, 'octo');
      arm.add(av.mesh(null, true)); stand.add(arm); arms.push(arm);
    }
    stand.position.y = -0.06; octo.add(stand);
    var mixer = null, model = null, clips = {};
    function loadModel() {
      if (!THREE.GLTFLoader) return;
      var urls = [asset('octopus-pet-raising-v6/models/avatar_web_rigged_v23j.glb'), asset('octopus-pet-raising-v6/models/avatar_web_rigged_v23.glb')];
      (function next(j) {
        if (j >= urls.length) return;
        new THREE.GLTFLoader().load(urls[j], function (gl) {
          model = gl.scene; var box = new THREE.Box3().setFromObject(model), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
          var s = 0.17 / Math.max(size.x, size.y, size.z, 1e-3); model.scale.setScalar(s); model.position.set(-c.x * s, -c.y * s, -c.z * s);
          model.traverse(function (m) { if (m.isMesh) { m.castShadow = false; m.frustumCulled = false; } });
          var holder = new THREE.Group(); holder.add(model); octo.add(holder); stand.visible = false;
          try { if (root.MinestCosmetics && root.MinestCosmetics.watchModel) root.MinestCosmetics.watchModel(model, THREE); } catch (e) {}
          mixer = new THREE.AnimationMixer(model); (gl.animations || []).forEach(function (cl) { clips[cl.name] = cl; });
          var pickClip = clips.swim || clips.idle || gl.animations[0]; if (pickClip) mixer.clipAction(pickClip).play();
        }, undefined, function () { next(j + 1); });
      })(0);
    }
    /* swimming: a slow wander inside the glass, turning to where it goes */
    var at = new THREE.Vector3(0, Y0 + 0.25, 0), goal = new THREE.Vector3(), heading = 0, kk = 0, last = 0, wait = 0;
    function newGoal() { goal.set((Math.random() * 2 - 1) * (X - 0.12), Y0 + 0.14 + Math.random() * (Y1 - Y0 - 0.3), (Math.random() * 2 - 1) * (Z - 0.1)); }
    newGoal();
    var o = {
      id: 'aquarium', name: 'Octo 水族缸', en: 'Octo aquarium', icon: '🐙', feature: 'pet', anchor: 'corner.window', group: g,
      hit: hitBox(g, -X - 0.03, 0, -Z - 0.03, X + 0.03, Y1 + 0.04, Z + 0.03), label: [0, Y1 + 0.16, 0],
      focus: { pos: [2.1, 1.12, -1.15], look: [2.36, 0.88, -2.06] },
      set: function (k) {
        kk = k; light.intensity = 0.25 + 0.5 * ease(k); lamp.material.opacity = 0.9;
        if (k > 0) { var e = ease(seg(k, 0, 0.6)); octo.position.lerp(new THREE.Vector3(0, Y0 + 0.24, Z - 0.09), e * 0.35); }
      },
      idle: function (t) {
        var dt = clamp(t - last, 0, 0.1); last = t;
        if (mixer) mixer.update(dt);
        kelp.forEach(function (kg, j) { kg.rotation.z = Math.sin(t * 1.1 + j) * 0.12; kg.rotation.x = Math.sin(t * 0.8 + j * 2) * 0.06; });
        bubbles.forEach(function (b) { var p = (t * 0.22 + b.userData.ph) % 1; b.position.set(-0.24 + Math.sin(p * 9 + b.userData.ph * 6) * 0.015, Y0 + 0.18 + p * (Y1 - Y0 - 0.26), -0.08 + Math.cos(p * 7) * 0.01); b.visible = p < 0.97; });
        surf.position.y = Y1 - 0.04 + Math.sin(t * 1.6) * 0.002;
        if (kk > 0.02) { octo.rotation.y += (0 - octo.rotation.y) * Math.min(1, dt * 4); octo.position.y += Math.sin(t * 6) * 0.0008; }
        else {
          if (wait > 0) wait -= dt;
          else {
            var d = goal.clone().sub(at), l = d.length();
            if (l < 0.03) { newGoal(); wait = 0.6 + Math.random() * 1.6; }
            else { d.multiplyScalar(Math.min(l, dt * 0.07) / l); at.add(d); var want = Math.atan2(d.x, d.z); var dd = ((want - heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI; heading += dd * Math.min(1, dt * 2.2); }
          }
          octo.position.set(at.x, at.y + Math.sin(t * 1.7) * 0.012, at.z); octo.rotation.y = heading; octo.rotation.z = Math.sin(t * 1.3) * 0.08;
        }
        if (!mixer) { var pulse = Math.sin(t * 3.2); arms.forEach(function (arm, j) { arm.rotation.z = -0.35 - 0.3 * pulse + Math.sin(t * 2 + j) * 0.12; }); stand.scale.set(1 + 0.04 * pulse, 1 - 0.05 * pulse, 1 + 0.04 * pulse); }
      },
      afterBuild: function () {
        var done = false; function go() { if (done) return; done = true; root.removeEventListener('spatialhome:envready', soon); loadModel(); }
        function soon() { setTimeout(go, 500); }
        if (root.SpatialGLB && root.SpatialGLB.pending()) { root.addEventListener('spatialhome:envready', soon); setTimeout(go, 12000); } else setTimeout(go, 1200);   // 2026-11-26
      }
    };
    return o;
  }

  /* ================================================================ magic quill (3D Type) */
  function quill() {
    var g = new THREE.Group(), v = new VB(1201), i;
    /* a walnut base, a brass holder ring, an inkwell */
    v.cb(0, 0, 0, 0.2, 0.025, 0.12, 'woodDark', 0.03); v.cb(0, 0.025, 0, 0.18, 0.006, 0.1, 'brass');
    v.cb(0.05, 0.031, 0, 0.07, 0.05, 0.07, 'ink'); v.cb(0.05, 0.081, 0, 0.04, 0.012, 0.04, 'brass'); v.cb(0.05, 0.093, 0, 0.026, 0.004, 0.026, '#151a2c');
    v.cb(-0.05, 0.031, 0, 0.03, 0.02, 0.03, 'brass'); v.cb(-0.05, 0.051, 0, 0.012, 0.05, 0.012, 'brass'); v.cb(-0.05, 0.1, 0, 0.034, 0.008, 0.034, 'brass');
    g.add(v.mesh());
    /* the quill itself, pivoting at its nib */
    var q = new THREE.Group(); q.position.set(-0.05, 0.06, 0); g.add(q);
    var qv = new VB(1202);
    qv.box(-0.003, 0, -0.003, 0.003, 0.03, 0.003, 'gold'); qv.box(-0.002, -0.012, -0.002, 0.002, 0.0, 0.002, 'ink');
    for (i = 0; i < 12; i++) {
      var y = 0.03 + i * 0.018, w = 0.006 + Math.sin(i / 11 * Math.PI) * 0.028;
      qv.box(-0.0025, y, -0.0025, 0.0025, y + 0.018, 0.0025, 'paper');
      qv.box(0.0025, y + 0.002, -0.0015, 0.0025 + w, y + 0.016, 0.0015, i > 9 ? 'blueSoft' : (i % 3 ? 'paper' : 'cream'));
      qv.box(-0.0025 - w * 0.7, y + 0.004, -0.0015, -0.0025, y + 0.016, 0.0015, i > 9 ? 'blue' : 'plaster2');
    }
    var qm = qv.mesh(); q.add(qm); q.rotation.set(0.0, 0.4, 0.22);
    /* the glowing words it writes in the air */
    var cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; var cx = cv.getContext('2d');
    var tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding;
    var ink = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.11), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false }));
    ink.renderOrder = 5; ink.position.set(0.1, 0.25, 0.2); ink.visible = false; g.add(ink);
    var spark = new THREE.PointLight(0xffd98a, 0, 0.8, 2); g.add(spark);
    var drawn = -1;
    function draw(p) {
      var key = Math.round(p * 60); if (key === drawn) return; drawn = key;
      cx.clearRect(0, 0, 512, 128); if (p <= 0) { tex.needsUpdate = true; return; }
      cx.save(); cx.beginPath(); cx.rect(0, 0, 18 + p * 480, 128); cx.clip();
      cx.font = 'italic 600 64px "Snell Roundhand", "Apple Chancery", "Brush Script MT", Georgia, serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.shadowColor = 'rgba(214,120,20,.9)'; cx.shadowBlur = 24; cx.lineWidth = 7; cx.strokeStyle = 'rgba(120,60,10,.55)'; cx.strokeText('3D Type', 256, 66);
      cx.fillStyle = '#ffd25e'; cx.fillText('3D Type', 256, 66); cx.shadowBlur = 0; cx.fillStyle = '#fff6d8'; cx.fillText('3D Type', 256, 63);
      cx.restore(); tex.needsUpdate = true;
    }
    return {
      id: 'quill', name: '羽毛笔', en: 'Magic quill', icon: '🪶', feature: 'type3d', anchor: 'desk.quill', group: g,
      hit: hitBox(g, -0.11, 0, -0.07, 0.11, 0.3, 0.07), label: [0, 0.34, 0],
      focus: { pos: [-0.62, 1.16, -1.12], look: [-0.74, 0.98, -1.7] },
      set: function (k) {
        var up = ease(seg(k, 0, 0.3)), w = seg(k, 0.25, 0.95);
        q.position.set(-0.05 + 0.27 * w * up - 0.2 * up * (1 - w) * 0, 0.06 + 0.26 * up + Math.sin(w * Math.PI * 7) * 0.012 * (w > 0 && w < 1 ? 1 : 0), 0.06 * up);
        q.position.x = -0.05 + up * (-0.07 + 0.36 * w); q.position.y = 0.06 + 0.17 * up + Math.sin(w * Math.PI * 7) * 0.012 * (w > 0 && w < 1 ? 1 : 0); q.position.z = 0.2 * up;
        q.rotation.set(-0.35 * up, 0.4 * (1 - up), 0.22 + up * 0.35 + Math.sin(w * Math.PI * 9) * 0.08 * (w > 0 && w < 1 ? 1 : 0));
        ink.visible = k > 0.25; draw(w);
        spark.position.set(q.position.x, q.position.y + 0.01, q.position.z); spark.intensity = (w > 0 && w < 1) ? 0.6 : 0.15 * up;
        ink.material.opacity = 1 - seg(k, 0.97, 1) * 0.3;
      },
      idle: function (t) { if (!ink.visible) { q.rotation.z = 0.22 + Math.sin(t * 0.7) * 0.01; } }
    };
  }

  /* ================================================================ Mochi (today's Liquid Routine card) */
  /* the Routine's own record: liquid-routine.v1 → { tasks: [{ id, title, start (min), duration, repeat, date, days }], runs: { 'date/id': { status } } } */
  function routineData() {
    var d = lsGet('liquid-routine.v1');
    if (!d || !d.tasks) { var env = lsGet('liquid-routine.envelope.v2'); if (env) { var inner = env.data || env.routine || env.payload || env.value; if (typeof inner === 'string') { try { inner = JSON.parse(inner); } catch (e) { inner = null; } } if (inner && inner.tasks) d = inner; } }
    return d && Array.isArray(d.tasks) ? d : null;
  }
  function today() { var n = new Date(); return n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'); }
  function hm(m) { m = Math.round(m); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
  function routineCard() {
    var d = routineData();
    if (!d) return { title: '🫧 Mochi', text: '这台设备上还没有保存过 Liquid Routine 的日程。打开日程本可以开始安排今天。' };
    var day = today(), wd = new Date(day + 'T12:00:00').getDay(), now = new Date(), min = now.getHours() * 60 + now.getMinutes();
    var list = d.tasks.filter(function (t) { if (!t || !isFinite(t.start)) return false; if (t.repeat === false && t.date && t.date !== day) return false; if (t.days && t.days.length && t.days.indexOf(wd) < 0) return false; return true; })
      .sort(function (a, b) { return a.start - b.start; });
    if (!list.length) return { title: '🫧 Mochi', text: '今天没有安排任务。' };
    function st(t) { var r = d.runs && d.runs[day + '/' + t.id]; return r ? r.status : 'planned'; }
    var cur = list.filter(function (t) { return t.start <= min && min < t.start + (t.duration || 0) && st(t) !== 'completed' && st(t) !== 'skipped'; })[0]
      || list.filter(function (t) { return st(t) === 'running'; })[0];
    var next = list.filter(function (t) { return t.start > min && st(t) !== 'completed' && st(t) !== 'skipped'; })[0];
    var done = list.filter(function (t) { return st(t) === 'completed'; }).length;
    var L = { planned: '未开始', running: '进行中', paused: '已暂停', completed: '已完成', skipped: '已跳过' };
    function line(t) { return '<b>' + esc(t.title) + '</b><br><span style="opacity:.7">' + hm(t.start) + '–' + hm(t.start + (t.duration || 0)) + ' · ' + (L[st(t)] || st(t)) + '</span>'; }
    var html = cur ? '现在：' + line(cur) : '现在没有进行中的任务。';
    if (next) html += '<br><br>接下来：' + line(next);
    html += '<br><br><span style="opacity:.7">今天 ' + done + ' / ' + list.length + ' 项已完成</span>';
    return { title: '🫧 Mochi · 今天的日程', text: html };
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mochi() {
    var g = new THREE.Group(), R = 0.05;
    var body = new THREE.Group(); g.add(body);
    var blob = new THREE.Group(); body.add(blob);
    /* Liquid Routine's Mochi: milky glass (#ffffffd1 over a #cfe9fa → #a8d3f1 fill), a pale blue rim, a highlight, navy eyes with catchlights */
    var fill = new THREE.Mesh(new THREE.SphereGeometry(R, 28, 20), new THREE.MeshPhongMaterial({ color: 0xe4f3fd, emissive: 0x9fcff0, emissiveIntensity: 0.18, shininess: 110, specular: 0xffffff, transparent: true, opacity: 0.92 }));
    var rim = new THREE.Mesh(new THREE.SphereGeometry(R * 1.06, 28, 20), new THREE.MeshBasicMaterial({ color: 0x96d7ff, transparent: true, opacity: 0.35, side: THREE.BackSide, depthWrite: false }));
    var hi = new THREE.Mesh(new THREE.SphereGeometry(R * 0.32, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }));
    hi.scale.set(1.2, 0.55, 0.4); hi.position.set(-R * 0.42, R * 0.55, R * 0.62);
    blob.add(fill); blob.add(rim); blob.add(hi);
    var eyes = [], eyeM = new THREE.MeshBasicMaterial({ color: 0x12325a }), catchM = new THREE.MeshBasicMaterial({ color: 0xffffff });
    [-1, 1].forEach(function (s) {
      var e = new THREE.Group(); e.position.set(s * R * 0.34, R * 0.12, R * 0.9);
      var ball = new THREE.Mesh(new THREE.SphereGeometry(R * 0.14, 12, 10), eyeM); ball.scale.set(0.85, 1.25, 0.5); e.add(ball);
      var c = new THREE.Mesh(new THREE.SphereGeometry(R * 0.045, 8, 6), catchM); c.position.set(-R * 0.035, R * 0.07, R * 0.06); e.add(c);
      blob.add(e); eyes.push(e);
    });
    var shadow = new THREE.Mesh(new THREE.CircleGeometry(R * 0.9, 20), new THREE.MeshBasicMaterial({ color: 0x1d2b4f, transparent: true, opacity: 0.16, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.002; g.add(shadow);
    var hit = hitBox(body, -R * 1.2, -R, -R * 1.2, R * 1.2, R * 1.3, R * 1.2);
    blob.position.y = R;
    /* a small life on the desk: walk, hop, rest — inside its corner (local box), never over the planner */
    var AREA = { x0: -0.08, x1: 0.13, z0: -0.25, z1: 0.12 }, pos = new THREE.Vector2(0, 0), tgt = new THREE.Vector2(), face = 0;
    var state = 'rest', left = 1.5, ph = 0, last = 0, kk = 0, hopY = 0;
    function pick() {
      var r = Math.random();
      if (r < 0.5) { state = 'walk'; tgt.set(AREA.x0 + Math.random() * (AREA.x1 - AREA.x0), AREA.z0 + Math.random() * (AREA.z1 - AREA.z0)); left = 6; }
      else if (r < 0.75) { state = 'hop'; left = 0.55; ph = 0; }
      else { state = 'rest'; left = 2.5 + Math.random() * 3; }
    }
    return {
      id: 'mochi', name: 'Mochi', en: 'Mochi', icon: '🫧', feature: 'routine', anchor: 'desk.mochi', group: g,
      hit: hit, label: [0, 0.2, 0], follow: body,
      focus: { pos: [0.78, 1.12, -1.22], look: [0.84, 0.82, -1.78] },
      card: routineCard,
      set: function (k) { kk = k; var e = Math.sin(seg(k, 0, 1) * Math.PI); hopY = e * 0.07; },
      idle: function (t) {
        var dt = clamp(t - last, 0, 0.1); last = t; var sx = 1, sy = 1, y = 0;
        if (kk > 0) { state = 'rest'; left = 2; face += (0 - face) * Math.min(1, dt * 6); y = hopY; sy = 1 + hopY * 1.5; sx = 1 - hopY * 0.8; }
        else if (state === 'walk') {
          var d = tgt.clone().sub(pos), l = d.length();
          if (l < 0.01 || (left -= dt) < 0) pick();
          else { d.multiplyScalar(Math.min(l, dt * 0.05) / l); pos.add(d); var want = Math.atan2(d.x, d.y); face += (((want - face + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 5); }
          var b = Math.abs(Math.sin(t * 9)); y = b * 0.012; sy = 1 + (b - 0.5) * 0.12; sx = 1 - (b - 0.5) * 0.08;
        } else if (state === 'hop') {
          ph += dt / 0.55; var h = Math.sin(clamp(ph, 0, 1) * Math.PI); y = h * 0.06; sy = ph < 0.15 ? 0.8 : 1 + h * 0.15; sx = ph < 0.15 ? 1.15 : 1 - h * 0.08;
          if (ph >= 1) pick();
        } else {
          var br = Math.sin(t * 1.6); sy = 0.86 + br * 0.03; sx = 1.08 - br * 0.02;
          if ((left -= dt) < 0) pick();
        }
        body.position.set(pos.x, y, pos.y); body.rotation.y = face; blob.scale.set(sx, sy, sx); blob.position.y = R * sy;
        var sleepy = state === 'rest' && kk === 0 && left > 1.2;
        var blink = (t % 3.7) < 0.12 || sleepy;
        eyes.forEach(function (e) { e.scale.y = blink ? 0.15 : 1; });
        shadow.position.set(pos.x, 0.002, pos.y); shadow.scale.setScalar(1 - y * 4);
      }
    };
  }

  /* ================================================================ glass car key (Knowledge Drive) — original design */
  function carKey() {
    var g = new THREE.Group(), lift = new THREE.Group(); g.add(lift);
    /* a slim lozenge of smoked glass on a brushed aluminium spine, a warm light line inside, three touch dots */
    var gv = new VB(1301), i;
    for (i = 0; i < 9; i++) { var x = -0.06 + i * 0.015, w = 0.022 - Math.pow((i - 4) / 4, 2) * 0.008; gv.box(x, 0.006, -w, x + 0.015, 0.02, w, '#2a3442'); }
    var gm = gv.mesh(new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: 0.62, shininess: 160, specular: 0xffffff }), true); lift.add(gm);
    var av = new VB(1302); av.box(-0.066, 0, -0.024, 0.07, 0.006, 0.024, 'metal'); av.box(0.07, 0.002, -0.006, 0.09, 0.008, 0.006, 'metal'); av.cb(0.098, 0.0, 0, 0.022, 0.006, 0.022, 'metal');
    lift.add(av.mesh());
    var lv = new VB(1303); lv.box(-0.05, 0.012, -0.0025, 0.05, 0.016, 0.0025, '#ffd36b');
    [-0.03, 0, 0.03].forEach(function (x) { lv.box(x - 0.004, 0.02, 0.008, x + 0.004, 0.0215, 0.016, '#fff4d8'); });
    var glowM = lv.mesh(MAT.glow(0.85), true); lift.add(glowM);
    var flash = new THREE.PointLight(0xffc560, 0, 0.9, 2); flash.position.y = 0.05; lift.add(flash);
    lift.rotation.y = 0.15;
    var o = {
      id: 'carkey', name: '车钥匙', en: 'Car key', icon: '🔑', feature: 'drive', anchor: 'desk.key', group: g,
      hit: hitBox(g, -0.09, 0, -0.04, 0.13, 0.05, 0.04), label: [0, 0.12, 0],
      focus: { pos: [0.12, 1.08, -1.25], look: [0.1, 0.8, -1.7] },
      /* 拿起钥匙: it rises and turns to you · 车辆解锁: two pulses */
      set: function (k) {
        var up = ease(seg(k, 0, 0.45)); lift.position.set(0, up * 0.16, up * 0.08); lift.rotation.set(up * 1.1, 0.15 - up * 0.15, 0);
        var p = seg(k, 0.5, 1), pulse = p > 0 && p < 1 ? Math.max(0, Math.sin(p * Math.PI * 4)) : 0;
        flash.intensity = pulse * 1.2; glowM.material.opacity = 0.6 + 0.4 * pulse;
      },
      idle: function (t) { if (!flash.intensity) glowM.material.opacity = 0.62 + 0.12 * Math.sin(t * 1.4); },
      cine: garageCine
    };
    return o;
  }
  /* ----- the garage cut-scene: 起身 → Garage 门开启 → 走向车辆 → 上车. Built when first needed, its own scene. */
  var GARS = {};
  /* train: the same garage becomes the express's car-carrier wagon — ribbed steel, and the mountains running past the open door */
  function garageScene(train) {
    var key = train ? 'train' : 'home'; if (GARS[key]) return GARS[key];
    var s = new THREE.Scene(); s.background = new THREE.Color(0x0e1218); s.fog = new THREE.Fog(0x0e1218, 8, 30);
    var v = new VB(1401), i, W = 2.6, D = 4.2, H = 2.6;
    v.box(-W, -0.05, -D, W, 0, D, '#3a3f47', 0.04);
    for (i = -W; i < W; i += 0.5) v.box(i, 0, -D, i + 0.02, 0.002, D, '#4a5058');
    var WALL = train ? '#5d636b' : '#d9d4ca', ROOF = train ? '#4e545b' : '#cfcac0';
    v.box(-W - 0.2, 0, -D, -W, H, D, WALL); v.box(W, 0, -D, W + 0.2, H, D, WALL); v.box(-W, 0, D, W, H, D + 0.2, WALL);
    v.box(-W, H, -D, W, H + 0.2, D, ROOF);
    v.box(-W, 0, -D - 0.2, -1.6, H, -D, WALL); v.box(1.6, 0, -D - 0.2, W, H, -D, WALL); v.box(-1.6, 2.2, -D - 0.2, 1.6, H, -D, WALL);
    if (train) for (i = -D; i < D; i += 0.6) { v.box(-W, 0.3, i, -W + 0.06, H - 0.1, i + 0.08, '#71777f'); v.box(W - 0.06, 0.3, i, W, H - 0.1, i + 0.08, '#71777f'); v.box(-W, H - 0.08, i, W, H, i + 0.08, '#71777f'); }
    v.box(-W + 0.05, 0.9, 1.0, -W + 0.12, 1.6, 2.6, 'woodDark'); for (i = 0; i < 5; i++) v.box(-W + 0.12, 0.95 + i * 0.13, 1.05 + (i % 2) * 0.2, -W + 0.2, 1.0 + i * 0.13, 1.4 + (i % 2) * 0.2, i % 2 ? 'metal' : 'brass');
    v.box(W - 0.5, 0, 1.6, W, 0.9, 3.2, '#c8302c', 0.04); v.box(W - 0.52, 0.9, 1.6, W, 0.95, 3.2, 'metal');
    s.add(v.mesh());
    /* outside the door: the caldera in afternoon light */
    var runner = null;
    if (!train) {
      var ov = new VB(1402); ov.box(-30, -0.06, -40, 30, -0.05, -D - 0.2, '#d8d0c0'); ov.box(-30, -2, -60, 30, -1.5, -14, 'sea');
      for (i = 0; i < 14; i++) ov.cb(-12 + i * 1.9, -0.05, -16 - (i % 3) * 2, 1.2, 0.8 + (i % 4) * 0.4, 1.1, i % 5 === 0 ? 'blue' : 'plaster');
      s.add(ov.mesh());
    } else {
      /* the open door looks out sideways from the moving wagon: pines and a peak slide past (the ground is the track bed) */
      var tv = new VB(1403); tv.box(-80, -1.2, -40, 80, -1.1, -D - 0.2, '#5b8a46');
      for (i = 0; i < 40; i++) { var px = -80 + i * 4 + (i * 37 % 3), pz = -8 - (i * 53 % 14), ps = 2 + (i % 4); tv.box(px - 0.2, -1.1, pz - 0.2, px + 0.2, -1.1 + ps * 0.3, pz + 0.2, '#5b3f2a'); for (var q = 0; q < 3; q++) tv.box(px - ps * (0.35 - q * 0.09), -1.1 + ps * (0.25 + q * 0.27), pz - ps * (0.35 - q * 0.09), px + ps * (0.35 - q * 0.09), -1.1 + ps * (0.5 + q * 0.27), pz + ps * (0.35 - q * 0.09), q % 2 ? '#2a5030' : '#24472b'); }
      runner = tv.mesh(null, true); s.add(runner);
      var pk = new VB(1404); pk.box(-40, -2, -60, 40, 6, -50, '#6f8a63'); pk.box(-20, 6, -60, 25, 16, -52, '#8a8d90'); pk.box(-10, 16, -58, 12, 24, -53, '#eef2f6'); s.add(pk.mesh(null, true));
      runner.onBeforeRender = function () { runner.position.x = -((performance.now() / 1000 * 17) % 12); };   // 17 m/s, the same as the express
    }
    var sky = new THREE.Mesh(new THREE.PlaneGeometry(120, 40), new THREE.MeshBasicMaterial({ color: 0xbfe2ff, fog: false })); sky.position.set(0, 10, -58); s.add(sky);
    /* roll-up door: slats that wind up */
    var door = new THREE.Group(); s.add(door); var slats = [];
    for (i = 0; i < 11; i++) { var dv = new VB(1410 + i); dv.box(-1.6, 0, -0.03, 1.6, 0.2, 0.03, i % 2 ? '#e6e2da' : '#dcd7cd'); var m = dv.mesh(); m.position.set(0, i * 0.2, -D - 0.1); door.add(m); slats.push(m); }
    /* the car: a low grand tourer, original lines, yellow light signature */
    var car = new THREE.Group(); car.position.set(0, 0, -0.4); s.add(car);
    var cv = new VB(1420), BODY = '#f2c13d', BODY2 = '#e0ab25', GL = '#24303d', k;
    /* body: low and wide, a long nose that steps down, haunches over the rear wheels */
    cv.box(-0.88, 0.2, -1.9, 0.88, 0.5, 2.05, BODY, 0.02);
    for (k = 0; k < 4; k++) cv.box(-0.86 + k * 0.03, 0.2, -2.25 + k * 0.09, 0.86 - k * 0.03, 0.42 - k * 0.04 + 0.04, -1.9, BODY);
    cv.box(-0.92, 0.42, 0.9, 0.92, 0.58, 1.95, BODY); cv.box(-0.8, 0.58, 1.2, 0.8, 0.62, 2.0, BODY2);
    cv.box(-0.82, 0.5, -1.85, 0.82, 0.55, -0.75, BODY2);
    /* glass canopy: windscreen steps, roof, rear glass */
    for (k = 0; k < 4; k++) cv.box(-0.74 + k * 0.03, 0.5 + k * 0.09, -0.75 + k * 0.12, 0.74 - k * 0.03, 0.59 + k * 0.09, -0.6 + k * 0.12, GL);
    cv.box(-0.64, 0.86, -0.3, 0.64, 0.92, 0.6, GL); cv.box(-0.7, 0.55, -0.4, 0.7, 0.86, 0.95, GL);
    for (k = 0; k < 3; k++) cv.box(-0.66 + k * 0.04, 0.58, 0.95 + k * 0.1, 0.66 - k * 0.04, 0.86 - k * 0.1, 1.05 + k * 0.1, GL);
    cv.box(-0.9, 0.1, -2.2, 0.9, 0.2, 2.08, '#1d2128');                                                   // sill / diffuser
    [[-1.0, -1.35], [0.82, -1.35], [-1.0, 1.4], [0.82, 1.4]].forEach(function (p) {
      cv.box(p[0], 0, p[1] - 0.33, p[0] + 0.18, 0.64, p[1] + 0.33, '#121418');
      cv.box(p[0] + (p[0] < 0 ? -0.006 : 0.006), 0.14, p[1] - 0.2, p[0] + 0.186, 0.5, p[1] + 0.2, 'metal');
      cv.box(p[0] + (p[0] < 0 ? -0.008 : 0.008), 0.29, p[1] - 0.05, p[0] + 0.188, 0.35, p[1] + 0.05, '#e0ab25');
    });
    cv.box(-0.9, 0.34, -0.2, -0.88, 0.36, 0.8, '#121418'); cv.box(0.88, 0.34, -0.2, 0.9, 0.36, 0.8, '#121418');   // door lines
    car.add(cv.mesh());
    var lights = new VB(1421); lights.box(-0.78, 0.36, -2.26, -0.3, 0.39, -2.24, '#fff5d6'); lights.box(0.3, 0.36, -2.26, 0.78, 0.39, -2.24, '#fff5d6'); lights.box(-0.86, 0.52, 2.05, 0.86, 0.55, 2.07, '#ff3b30');
    var lm = lights.mesh(MAT.glow(0.3), true); car.add(lm);
    var head = new THREE.SpotLight(0xfff1cc, 0, 12, 0.6, 0.5, 1.2); head.position.set(0, 0.5, -2.3); head.target.position.set(0, 0, -8); car.add(head); car.add(head.target);
    /* driver door, hinged at the front edge */
    var dpiv = new THREE.Group(); dpiv.position.set(-0.9, 0.2, -0.45); car.add(dpiv);
    var ddv = new VB(1422); ddv.box(-0.04, 0, 0, 0, 0.36, 1.3, BODY); ddv.box(-0.035, 0.36, 0.1, 0.0, 0.66, 1.25, '#24303d'); dpiv.add(ddv.mesh());
    /* inside: seat and a lit cluster */
    var iv = new VB(1423); iv.box(-0.7, 0.22, 0.1, -0.15, 0.42, 0.6, '#3a2a22'); iv.box(-0.7, 0.42, 0.55, -0.15, 0.82, 0.68, '#3a2a22'); iv.box(-0.68, 0.5, -0.62, 0.68, 0.6, -0.42, '#20242b');
    car.add(iv.mesh());
    var dash = new VB(1424); dash.box(-0.6, 0.6, -0.45, -0.25, 0.66, -0.43, '#63e6ff'); dash.box(-0.08, 0.6, -0.45, 0.3, 0.65, -0.43, '#f2c13d'); var dm = dash.mesh(MAT.glow(0.2), true); car.add(dm);
    s.add(new THREE.HemisphereLight(0xdfe8f5, 0x3a3f47, 0.55));
    var lamp = new THREE.PointLight(0xfff0d0, 0.7, 10, 2); lamp.position.set(0, 2.3, 0.5); s.add(lamp);
    var day = new THREE.DirectionalLight(0xfff1d6, 0); day.position.set(-3, 6, -14); s.add(day);
    return (GARS[key] = { scene: s, slats: slats, lm: lm, head: head, dpiv: dpiv, dm: dm, day: day, car: car, D: D });
  }
  function garageCine(c) {
    var G = garageScene(c.env === 'train'), cam = c.camera, V3 = THREE.Vector3;
    function look(p, l) { cam.position.set(p[0], p[1], p[2]); cam.lookAt(l[0], l[1], l[2]); }
    function path(a, b, la, lb, dur, bob) {
      var A = new V3().fromArray(a), Bv = new V3().fromArray(b), LA = new V3().fromArray(la), LB = new V3().fromArray(lb), P = new V3(), L = new V3();
      return c.tw(dur, function (k) { var e = ease(k); P.lerpVectors(A, Bv, e); L.lerpVectors(LA, LB, e); if (bob) P.y += Math.sin(k * Math.PI * 6) * 0.025 * Math.sin(k * Math.PI); cam.position.copy(P); cam.lookAt(L); });
    }
    function reset() { G.slats.forEach(function (m, i) { m.position.set(0, i * 0.2, -G.D - 0.1); m.rotation.x = 0; }); G.lm.material.opacity = 0.3; G.head.intensity = 0; G.dpiv.rotation.y = 0; G.dm.material.opacity = 0.2; G.day.intensity = 0; }
    reset();
    /* 起身: from the desk, stand up and turn to the door (still in the room) */
    return c.standUp()
      .then(function () { return c.cut(G.scene); })
      .then(function () {
        look([-2.0, 1.62, 3.5], [0, 0.7, -0.6]);
        /* the car answers the key (unlocked): lights flash twice */
        return c.tw(0.7, function (k) { var on = Math.sin(k * Math.PI * 4) > 0; G.lm.material.opacity = on ? 1 : 0.3; G.head.intensity = on ? 1.6 : 0; });
      })
      /* Garage 门开启: the door winds up, daylight comes in */
      .then(function () {
        G.lm.material.opacity = 0.75; G.head.intensity = 0.9;
        return c.tw(1.1, function (k) { var e = ease(k); G.slats.forEach(function (m, i) { var y = i * 0.2 + e * 2.3; m.position.y = Math.min(y, 2.25 + i * 0.012); m.rotation.x = y > 2.2 ? -Math.PI / 2 * Math.min(1, (y - 2.2) * 3) : 0; }); G.day.intensity = e * 1.1; });
      })
      /* 走向车辆 (the driver's door opens on the way) */
      .then(function () {
        var walk = path([-2.0, 1.62, 3.5], [-1.7, 1.55, 0.6], [0, 0.7, -0.6], [-0.5, 0.7, -0.2], 1.3, true);
        var open = c.tw(1.3, function (k) { G.dpiv.rotation.y = -1.05 * ease(seg(k, 0.4, 1)); });
        return Promise.all([walk, open]);
      })
      /* 上车: into the seat, the cluster lights up, looking out at the open door */
      .then(function () {
        var sit = path([-1.7, 1.55, 0.6], [-0.42, 0.98, 0.2], [-0.5, 0.7, -0.2], [-0.42, 0.8, -6], 0.9, false);
        var lit = c.tw(0.9, function (k) { G.dm.material.opacity = 0.2 + 0.8 * k; G.dpiv.rotation.y = -1.05 * (1 - ease(seg(k, 0.5, 1))); });
        return Promise.all([sit, lit]);
      });
  }

  /* ================================================================ Rings: a wooden medal box (lid opens) or a wall medal board */
  function ringsDay() {
    var d = lsGet('minest.rewards.day.v1') || {}, day = today();
    var closed = d.day === day ? d : {};
    return { focus: !!closed.focus, check: !!closed.check, goal: !!closed.goal, day: d.day || null };
  }
  var RING_COL = { focus: 0xfa114f, check: 0x92e82a, goal: 0x1eeaef };
  function medals(group, y, z, s, flat) {
    var list = [], R = ringsDay();
    ['focus', 'check', 'goal'].forEach(function (k, i) {
      var on = R[k], col = RING_COL[k];
      var m = new THREE.Mesh(new THREE.TorusGeometry(0.035 * s, 0.009 * s, 10, 32), new THREE.MeshPhongMaterial({ color: col, emissive: col, emissiveIntensity: on ? 0.55 : 0.04, shininess: 90, transparent: !on, opacity: on ? 1 : 0.35 }));
      m.position.set((i - 1) * 0.085 * s, y, z); if (flat) m.rotation.x = -Math.PI / 2;
      var ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.02 * s, 0.003, 0.05 * s), new THREE.MeshLambertMaterial({ color: on ? 0xf2c13d : 0x8a8579 }));
      if (flat) { ribbon.position.set(m.position.x, y - 0.004, z - 0.045 * s); } else { ribbon.rotation.x = Math.PI / 2; ribbon.position.set(m.position.x, y + 0.055 * s, z); }
      group.add(m); group.add(ribbon); m.userData.on = on; list.push(m);
    });
    return list;
  }
  function medalBox() {
    var g = new THREE.Group(), v = new VB(1501);
    v.box(-0.16, 0, -0.1, 0.16, 0.06, 0.1, 'wood', 0.03); v.box(-0.15, 0.06, -0.09, 0.15, 0.061, 0.09, '#1b2a55');
    v.box(-0.16, 0.02, 0.1, 0.16, 0.026, 0.104, 'brass'); v.box(-0.012, 0.04, 0.1, 0.012, 0.058, 0.106, 'brass');
    g.add(v.mesh());
    var inside = new THREE.Group(); g.add(inside); var ms = medals(inside, 0.066, 0.0, 1, true);
    var piv = new THREE.Group(); piv.position.set(0, 0.06, -0.1); g.add(piv);
    var lv = new VB(1502); lv.box(-0.16, 0, 0, 0.16, 0.025, 0.2, 'woodLight', 0.03); lv.box(-0.06, 0.025, 0.07, 0.06, 0.028, 0.13, 'brass'); lv.box(-0.15, -0.002, 0.005, 0.15, 0, 0.195, '#1b2a55');
    piv.add(lv.mesh());
    var shine = new THREE.PointLight(0xfff0c0, 0, 0.7, 2); shine.position.set(0, 0.2, 0.05); g.add(shine);
    return {
      id: 'medals', name: '勋章盒', en: 'Medal box', icon: '🏅', feature: 'rings', anchor: 'cabinet.right', group: g, style: 'box',
      hit: hitBox(g, -0.17, 0, -0.11, 0.17, 0.12, 0.11), label: [0, 0.2, 0],
      focus: { pos: [2.05, 1.32, 1.66], look: [2.74, 0.84, 1.66] },
      set: function (k) { var e = ease(seg(k, 0, 0.6)); piv.rotation.x = -1.9 * e; shine.intensity = 0.8 * ease(seg(k, 0.4, 1)); ms.forEach(function (m, i) { m.position.y = 0.066 + 0.03 * ease(seg(k, 0.45 + i * 0.1, 0.8 + i * 0.07)); m.rotation.z = 0; }); },
      idle: function (t) { ms.forEach(function (m, i) { if (m.userData.on) m.material.emissiveIntensity = 0.45 + 0.15 * Math.sin(t * 2 + i); }); }
    };
  }
  function medalBoard() {
    var g = new THREE.Group(), v = new VB(1511);
    v.box(-0.3, -0.2, 0, 0.3, 0.2, 0.03, 'woodLight', 0.03); v.box(-0.27, -0.17, 0.03, 0.27, 0.17, 0.034, '#1b2a55');
    v.box(-0.12, 0.12, 0.034, 0.12, 0.15, 0.036, 'gold');
    g.add(v.mesh());
    var ms = medals(g, -0.02, 0.05, 1.6, false);
    var shine = new THREE.PointLight(0xfff0c0, 0, 0.9, 2); shine.position.set(0, 0, 0.3); g.add(shine);
    return {
      id: 'medals', name: '勋章板', en: 'Medal board', icon: '🏅', feature: 'rings', anchor: 'wall.right', group: g, style: 'wall',
      hit: hitBox(g, -0.3, -0.2, 0, 0.3, 0.2, 0.08), label: [0, 0.3, 0.05],
      focus: { pos: [2.0, 1.55, 1.66], look: [3.0, 1.52, 1.66] },
      set: function (k) { shine.intensity = 0.9 * ease(k); ms.forEach(function (m, i) { m.rotation.y = ease(seg(k, i * 0.12, 0.6 + i * 0.12)) * Math.PI * 2; }); },
      idle: function (t) { ms.forEach(function (m, i) { if (m.userData.on) m.material.emissiveIntensity = 0.45 + 0.15 * Math.sin(t * 2 + i); }); }
    };
  }

  /* ================================================================ reading stand + open book (Knowledge) */
  function bookstand() {
    var g = new THREE.Group(), v = new VB(1601);
    v.box(-0.13, 0, -0.06, 0.13, 0.015, 0.08, 'woodDark'); v.box(-0.012, 0.015, -0.05, 0.012, 0.12, -0.03, 'wood');
    g.add(v.mesh());
    var tilt = new THREE.Group(); tilt.position.set(0, 0.03, 0.03); tilt.rotation.x = -1.0; g.add(tilt);
    var bv = new VB(1602);
    bv.box(-0.13, 0, -0.008, 0.13, 0.17, 0, 'woodLight'); bv.box(-0.13, -0.012, -0.008, 0.13, 0.0, 0.03, 'wood');
    bv.box(-0.12, 0.005, 0, -0.004, 0.16, 0.012, 'paper'); bv.box(0.004, 0.005, 0, 0.12, 0.16, 0.012, 'paper'); bv.box(-0.004, 0.005, 0, 0.004, 0.16, 0.01, 'cream');
    for (var i = 0; i < 6; i++) { bv.box(-0.105, 0.13 - i * 0.02, 0.012, -0.03 - (i % 3) * 0.012, 0.135 - i * 0.02, 0.013, 'grout'); bv.box(0.02, 0.13 - i * 0.02, 0.012, 0.105 - (i % 2) * 0.02, 0.135 - i * 0.02, 0.013, 'grout'); }
    bv.box(0.03, 0.03, 0.012, 0.07, 0.07, 0.0135, 'blueSoft');
    bv.box(0.05, -0.04, 0.008, 0.058, 0.01, 0.01, 'red');
    tilt.add(bv.mesh());
    var page = new THREE.Group(); page.position.set(0, 0, 0.0125); tilt.add(page);
    var pv = new VB(1603); pv.box(0, 0.006, 0, 0.115, 0.158, 0.002, 'paper'); for (var j = 0; j < 5; j++) pv.box(0.015, 0.13 - j * 0.022, 0.002, 0.095, 0.134 - j * 0.022, 0.003, 'grout');
    var pm = pv.mesh(); page.add(pm);
    var lamp = new THREE.PointLight(0xffe2b0, 0, 0.6, 2); lamp.position.set(0, 0.25, 0.15); g.add(lamp);
    return {
      id: 'bookstand', name: '知识书架', en: 'Knowledge stand', icon: '📖', feature: 'knowledge', anchor: 'desk.book', group: g,
      hit: hitBox(g, -0.14, 0, -0.08, 0.14, 0.2, 0.1), label: [0, 0.26, 0],
      focus: { pos: [0.6, 1.08, -1.72], look: [0.6, 0.86, -2.2] },
      set: function (k) { page.rotation.y = -Math.PI * ease(seg(k, 0.15, 0.85)); lamp.intensity = 0.6 * ease(k); var c = Math.sin(seg(k, 0.15, 0.85) * Math.PI); pm.position.z = c * 0.01; },
      idle: function () {}
    };
  }

  /* ================================================================ vintage car model (CarPlay · 车载闪卡) */
  function carModel() {
    var g = new THREE.Group(), v = new VB(1701), C = 'cream', T = 'blue', s = 1;
    v.box(-0.16, 0.03, -0.06, 0.16, 0.075, 0.06, C, 0.03);                                // body
    v.box(-0.16, 0.075, -0.05, -0.02, 0.1, 0.05, C);                                        // hood
    v.box(-0.01, 0.075, -0.055, 0.12, 0.15, 0.055, C);                                      // cabin
    v.box(-0.005, 0.15, -0.058, 0.125, 0.158, 0.058, T);                                    // roof
    v.box(0.0, 0.095, -0.0565, 0.055, 0.14, -0.055, '#bfe3ff'); v.box(0.065, 0.095, -0.0565, 0.115, 0.14, -0.055, '#bfe3ff');
    v.box(0.0, 0.095, 0.055, 0.055, 0.14, 0.0565, '#bfe3ff'); v.box(0.065, 0.095, 0.055, 0.115, 0.14, 0.0565, '#bfe3ff');
    v.box(-0.0125, 0.085, -0.05, -0.0075, 0.145, 0.05, '#bfe3ff');                          // windscreen
    [[-0.11, -0.065], [-0.11, 0.045], [0.09, -0.065], [0.09, 0.045]].forEach(function (p) { v.box(p[0] - 0.028, 0.02, p[1] - 0.002, p[0] + 0.028, 0.06, p[1] + 0.022, T); v.cb(p[0], 0, p[1] + 0.01, 0.045, 0.045, 0.02, 'dark'); v.cb(p[0], 0.014, p[1] + 0.01, 0.018, 0.018, 0.022, 'metal'); });
    v.box(-0.12, 0.028, -0.068, 0.12, 0.034, -0.06, T); v.box(-0.12, 0.028, 0.06, 0.12, 0.034, 0.068, T);   // running boards
    v.box(-0.175, 0.035, -0.04, -0.16, 0.07, 0.04, 'metal'); for (var i = 0; i < 5; i++) v.box(-0.177, 0.04 + i * 0.006, -0.035, -0.175, 0.043 + i * 0.006, 0.035, 'dark');   // grille
    v.cb(0.17, 0.03, 0, 0.012, 0.06, 0.05, 'dark');                                         // spare wheel
    v.box(0.0, 0.08, -0.04, 0.012, 0.09, 0.04, 'woodDark'); v.cb(0.02, 0.09, -0.02, 0.004, 0.03, 0.004, 'dark');   // dashboard, column
    g.add(v.mesh());
    var wheel = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0025, 6, 16), new THREE.MeshLambertMaterial({ color: 0x2b2f36 })); wheel.position.set(0.028, 0.115, -0.02); wheel.rotation.y = Math.PI / 2; g.add(wheel);
    var hv = new VB(1702); hv.cb(-0.168, 0.07, -0.042, 0.016, 0.016, 0.016, '#fff7d8'); hv.cb(-0.168, 0.07, 0.042, 0.016, 0.016, 0.016, '#fff7d8');
    var headM = hv.mesh(MAT.glow(0.25), true); g.add(headM);
    var gv = new VB(1703); gv.box(0.013, 0.083, -0.03, 0.014, 0.093, -0.012, '#ffcf6b'); gv.box(0.013, 0.083, 0.0, 0.014, 0.093, 0.018, '#7fe0ff');
    var gaugeM = gv.mesh(MAT.glow(0.0), true); g.add(gaugeM);
    var beam = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    beam.rotation.z = Math.PI / 2; beam.position.set(-0.32, 0.07, 0); g.add(beam);
    return {
      id: 'carmodel', name: '老爷车', en: 'Vintage car', icon: '🚘', feature: 'carplay', anchor: 'cabinet.left', group: g,
      hit: hitBox(g, -0.19, 0, -0.08, 0.19, 0.17, 0.08), label: [0, 0.24, 0],
      focus: { pos: [2.22, 1.1, 0.86], look: [2.74, 0.88, 0.72] },
      /* the camera pushes into the cockpit, behind the little wheel, looking out over the bonnet */
      focus2: { pos: [2.76, 0.918, 0.8], look: [2.76, 0.86, -0.2] },
      set: function (k) {
        var on = ease(seg(k, 0, 0.35)); headM.material.opacity = 0.25 + 0.75 * on; beam.material.opacity = 0.22 * on;
        gaugeM.material.opacity = ease(seg(k, 0.3, 0.8));
      },
      idle: function () {}
    };
  }


  /* ================================================================ the Magical Backpack itself, on the floor by the desk
     Leather in three tones, stitched seams, a front pocket with a brass nameplate, side pockets, shoulder straps, a top
     handle, and a flap held by two straps with brass buckles. Tapped: the buckles let go, the flap swings open, warm light
     and a few sparks come out — and the backpack's inventory opens (app.js, o.local). */
  function backpack() {
    var g = new THREE.Group(), v = new VB(1801), L = '#8a5a36', LD = '#6e4426', LL = '#a8754a', ST = '#f1dfb8', BR = '#d8a94a', i;
    v.box(-0.215, 0, -0.135, 0.215, 0.035, 0.135, '#4f321c');
    v.box(-0.2, 0.035, -0.12, 0.2, 0.46, 0.12, L, 0.04); v.box(-0.185, 0.46, -0.11, 0.185, 0.5, 0.11, L);
    for (i = 0; i < 9; i++) { v.box(-0.2 + i * 0.05, 0.05, 0.12, -0.19 + i * 0.05, 0.052, 0.121, ST); }   // stitching along the base
    [-1, 1].forEach(function (sg) {
      v.box(sg > 0 ? 0.2 : -0.24, 0.07, -0.085, sg > 0 ? 0.24 : -0.2, 0.31, 0.085, LD, 0.05);
      v.box(sg > 0 ? 0.24 : -0.243, 0.29, -0.085, sg > 0 ? 0.243 : -0.24, 0.295, 0.085, ST);
      v.box(sg > 0 ? 0.205 : -0.245, 0.24, -0.02, sg > 0 ? 0.245 : -0.205, 0.26, 0.02, BR);                // side buckles
      v.box(sg * 0.13 - 0.03, 0.08, -0.15, sg * 0.13 + 0.03, 0.45, -0.12, LD);                             // shoulder straps
    });
    v.box(-0.145, 0.065, 0.12, 0.145, 0.28, 0.165, LL, 0.04);                                             // front pocket
    v.box(-0.135, 0.265, 0.165, 0.135, 0.268, 0.167, ST); v.box(-0.135, 0.075, 0.165, -0.132, 0.268, 0.167, ST); v.box(0.132, 0.075, 0.165, 0.135, 0.268, 0.167, ST);
    v.box(-0.055, 0.15, 0.165, 0.055, 0.19, 0.172, BR); v.box(-0.045, 0.158, 0.172, 0.045, 0.182, 0.174, '#7a5420');   // nameplate
    [-0.08, 0.08].forEach(function (x) { v.box(x - 0.02, 0.3, 0.12, x + 0.02, 0.33, 0.13, BR); });          // the catches the buckles close on
    v.box(-0.06, 0.5, -0.012, -0.045, 0.56, 0.012, LD); v.box(0.045, 0.5, -0.012, 0.06, 0.56, 0.012, LD); v.box(-0.06, 0.55, -0.012, 0.06, 0.565, 0.012, LD);   // handle
    g.add(v.mesh());
    /* warm light inside, shown when the flap opens */
    var gv = new VB(1802); gv.box(-0.17, 0.495, -0.1, 0.17, 0.5, 0.1, '#ffd98a');
    var glow = gv.mesh(MAT.glow(0), true); glow.material.transparent = true; g.add(glow);
    var lamp = new THREE.PointLight(0xffc970, 0, 1.2, 2); lamp.position.set(0, 0.62, 0.05); g.add(lamp);
    var sparks = [], sm = new THREE.MeshBasicMaterial({ color: 0xfff1c0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    for (i = 0; i < 7; i++) { var sp = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.012), sm); sp.userData.ph = i / 7; g.add(sp); sparks.push(sp); }
    /* the flap, hinged on the back of the top */
    var flap = new THREE.Group(); flap.position.set(0, 0.5, -0.115); g.add(flap);
    var fv = new VB(1803);
    fv.box(-0.195, 0, 0, 0.195, 0.028, 0.24, L, 0.03); fv.box(-0.195, -0.2, 0.235, 0.195, 0.028, 0.262, L, 0.03);
    fv.box(-0.185, 0.028, 0.012, 0.185, 0.03, 0.014, ST); fv.box(-0.185, -0.19, 0.262, 0.185, -0.188, 0.264, ST);
    fv.box(-0.04, 0.01, 0.1, 0.04, 0.03, 0.14, BR);                                                         // a small brass plate on top
    [-0.08, 0.08].forEach(function (x) { fv.box(x - 0.018, -0.235, 0.255, x + 0.018, 0.02, 0.268, LD); });   // straps down the front
    flap.add(fv.mesh());
    var bks = [];
    [-0.08, 0.08].forEach(function (x) { var b = new THREE.Group(), bv = new VB(1804); bv.box(-0.026, -0.022, 0, 0.026, 0.022, 0.012, BR); bv.box(-0.016, -0.012, 0.012, 0.016, 0.012, 0.014, '#7a5420'); b.add(bv.mesh()); b.position.set(x, -0.2, 0.268); flap.add(b); bks.push(b); });
    var kk = 0, last = 0;
    return {
      id: 'backpack', name: '魔法背包', en: 'Magical Backpack', icon: '🎒', feature: 'backpack', local: true, anchor: 'floor.pack', group: g,
      hit: hitBox(g, -0.25, 0, -0.16, 0.25, 0.58, 0.28), label: [0, 0.68, 0],
      focus: { pos: [-1.08, 1.02, -1.2], look: [-1.45, 0.3, -1.85] },
      set: function (k) {
        kk = k; var u = seg(k, 0, 0.3), o = ease(seg(k, 0.22, 0.8));
        bks.forEach(function (b, j) { b.rotation.x = -0.9 * ease(u); b.position.y = -0.2 + 0.02 * Math.sin(u * Math.PI); });   // unbuckled
        flap.rotation.x = -1.95 * o;
        var gl = seg(k, 0.45, 1); glow.material.opacity = gl; lamp.intensity = 0.9 * gl; sm.opacity = 0.9 * gl;
      },
      idle: function (t) {
        var dt = Math.min(0.1, Math.max(0, t - last)); last = t;
        sparks.forEach(function (sp, j) { var p = (t * 0.35 + sp.userData.ph) % 1; sp.position.set(Math.sin(j * 2.3 + t) * 0.09, 0.52 + p * 0.32 * kk, Math.cos(j * 1.7 + t) * 0.06); sp.scale.setScalar(1 - p); });
        if (kk > 0.4) lamp.intensity = 0.9 * seg(kk, 0.45, 1) * (0.9 + 0.1 * Math.sin(t * 6));
      }
    };
  }


  /* ================================================================ Gramophone (the room's music: ambience / classical / mute — media.js)
     A walnut cabinet, a turntable with a record that turns, a tonearm whose needle drops, a flared brass horn, a crank. */
  function gramophone() {
    var g = new THREE.Group(), v = new VB(1901), W = '#5e3b26', WD = '#43291a', BR = '#d8a94a', BD = '#a77c2c', i;
    v.box(-0.24, 0, -0.2, 0.24, 0.05, 0.2, WD); v.box(-0.22, 0.05, -0.18, 0.22, 0.42, 0.18, W, 0.03);
    v.box(-0.2, 0.08, 0.18, 0.2, 0.38, 0.185, '#74503a'); v.box(-0.02, 0.2, 0.185, 0.02, 0.26, 0.195, BR);   // front panel, knob
    v.box(-0.24, 0.42, -0.2, 0.24, 0.45, 0.2, WD);
    v.box(0.22, 0.25, -0.02, 0.26, 0.29, 0.02, BR); v.box(0.26, 0.2, -0.015, 0.275, 0.34, 0.015, BR); v.box(0.275, 0.2, -0.03, 0.3, 0.22, 0.03, '#2b2b2b');   // crank
    g.add(v.mesh());
    /* turntable + record */
    var plat = new THREE.Group(); plat.position.set(-0.04, 0.45, 0.02); g.add(plat);
    var disc = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.012, 40), new THREE.MeshPhongMaterial({ color: 0x141414, shininess: 90, specular: 0x666666 }));
    disc.position.y = 0.012; plat.add(disc);
    var lab = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.014, 24), new THREE.MeshLambertMaterial({ color: 0xc8463a })); lab.position.y = 0.013; plat.add(lab);
    var grooves = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.145, 40, 3), new THREE.MeshBasicMaterial({ color: 0x2a2a2a, side: THREE.DoubleSide })); grooves.rotation.x = -Math.PI / 2; grooves.position.y = 0.0185; plat.add(grooves);
    var shine = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 0.24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, depthWrite: false })); shine.rotation.x = -Math.PI / 2; shine.position.y = 0.019; plat.add(shine);
    /* tonearm: pivots at the back right, the needle drops onto the record */
    var arm = new THREE.Group(); arm.position.set(0.15, 0.47, -0.12); g.add(arm);
    var av = new VB(1902); av.cb(0, -0.02, 0, 0.04, 0.03, 0.04, BD); av.box(-0.006, 0.01, -0.006, 0.006, 0.02, 0.17, BR); av.box(-0.012, -0.005, 0.16, 0.012, 0.02, 0.2, BR); av.box(-0.003, -0.02, 0.18, 0.003, -0.005, 0.186, '#dcdcdc');
    arm.add(av.mesh()); arm.rotation.y = 0.55; arm.rotation.x = -0.18;
    /* horn: rings widening along a curve up and forward */
    var horn = new THREE.Group(); horn.position.set(0.1, 0.45, -0.12); g.add(horn);
    var hv = new VB(1903);
    for (i = 0; i < 14; i++) { var t = i / 13, r = 0.015 + Math.pow(t, 2.2) * 0.17, y = 0.03 + t * 0.4, z = -0.02 + t * t * 0.28; hv.cb(-0.05 * t, y, z, r * 2, 0.03, r * 2, i % 2 ? BR : BD, 0.03); }
    horn.add(hv.mesh()); horn.rotation.x = -0.25;
    var kk = 0, last = 0, spin = 0;
    return {
      id: 'gramophone', name: '留声机', en: 'Gramophone', icon: '🎶', feature: 'music', local: true, anchor: 'floor.gramo', group: g,
      hit: hitBox(g, -0.26, 0, -0.22, 0.3, 0.95, 0.24), label: [0, 1.0, 0],
      focus: { pos: [1.55, 1.15, 0.65], look: [2.25, 0.45, 0.15] },
      playing: false,
      set: function (k) { kk = k; arm.rotation.y = 0.55 - 0.5 * Math.min(1, k * 1.6); arm.rotation.x = -0.18 + 0.16 * Math.max(0, Math.min(1, k * 2 - 0.6)); },
      idle: function (t) {
        var dt = Math.min(0.1, Math.max(0, t - last)); last = t;
        var on = this.playing; spin += dt * (on ? 3.5 : 0); plat.rotation.y = spin;
        if (on) { arm.rotation.y += (0.05 - arm.rotation.y) * Math.min(1, dt * 4); arm.rotation.x += (-0.02 - arm.rotation.x) * Math.min(1, dt * 4); horn.scale.setScalar(1 + Math.sin(t * 9) * 0.004); }
        else if (kk === 0) { arm.rotation.y += (0.55 - arm.rotation.y) * Math.min(1, dt * 3); arm.rotation.x += (-0.18 - arm.rotation.x) * Math.min(1, dt * 3); }
      }
    };
  }

  /* ================================================================ Vintage film projector (the collection screening — media.js)
     Two reels on their arms that turn, a lens, a light beam, and a screen on a stand that unrolls. Faces +z: the screen stands 1.3 m in front. */
  function filmProjector() {
    var g = new THREE.Group(), v = new VB(2001), M = '#3a3d42', MD = '#2b2d31', BR = '#c9a24a', i;
    /* a small wooden stand */
    v.box(-0.2, 0, -0.2, 0.2, 0.04, 0.2, '#5e3b26'); v.box(-0.03, 0.04, -0.03, 0.03, 0.62, 0.03, '#5e3b26');
    [[-0.17, -0.17], [0.15, -0.17], [-0.17, 0.15], [0.15, 0.15]].forEach(function (q) { v.box(q[0], 0, q[1], q[0] + 0.02, 0.02, q[1] + 0.02, BR); });
    v.box(-0.16, 0.62, -0.16, 0.16, 0.65, 0.16, '#5e3b26');
    /* the body, lens, lamp housing vents */
    v.box(-0.1, 0.65, -0.14, 0.1, 0.84, 0.12, M, 0.03); v.box(-0.035, 0.7, 0.12, 0.035, 0.77, 0.24, MD); v.box(-0.03, 0.705, 0.24, 0.03, 0.765, 0.25, '#9fd6ff');
    for (i = 0; i < 4; i++) v.box(0.1, 0.68 + i * 0.035, -0.1, 0.105, 0.69 + i * 0.035, 0.05, '#1d1f22');
    v.box(-0.004, 0.84, -0.06, 0.004, 1.02, -0.05, MD); v.box(-0.004, 0.84, 0.03, 0.004, 1.0, 0.04, MD);   // reel arms
    v.box(-0.06, 0.8, 0.16, 0.06, 0.81, 0.17, BR);
    g.add(v.mesh());
    function reel(y, z, r) {
      var rg = new THREE.Group(); rg.position.set(-0.012, y, z); g.add(rg);
      var rv = new VB(2010 + Math.round(y * 100));
      rv.box(-0.006, -r, -r, 0.006, r, r, '#1d1f22'); rv.box(-0.008, -r * 0.82, -r * 0.82, 0.008, r * 0.82, r * 0.82, '#3f2f22');
      for (var k = 0; k < 3; k++) { var a = k / 3 * Math.PI; rv.box(-0.01, -0.006, -r * 0.9, 0.01, 0.006, r * 0.9, M); }
      rv.cb(0, -0.015, 0, 0.022, 0.03, 0.03, BR);
      var m = rv.mesh(); rg.add(m); return rg;
    }
    var r1 = reel(1.05, -0.08, 0.11), r2 = reel(1.0, 0.07, 0.09);
    r1.children[0].rotation.x = 0; r2.children[0].rotation.x = 0.4;
    /* the beam and the screen on its stand */
    var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.03, 1.25, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    beam.rotation.x = Math.PI / 2; beam.position.set(0, 0.95, 0.88); g.add(beam);
    var sv = new VB(2020);
    sv.box(-0.02, 0, 1.3, 0.02, 1.52, 1.34, '#2b2d31'); sv.box(-0.25, 0, 1.28, 0.25, 0.02, 1.36, '#2b2d31');
    sv.box(-0.48, 1.5, 1.29, 0.48, 1.55, 1.35, '#2b2d31');
    g.add(sv.mesh());
    var cloth = new THREE.Group(); cloth.position.set(0, 1.5, 1.31); g.add(cloth);
    var cv = document.createElement('canvas'); cv.width = 256; cv.height = 192; var cx = cv.getContext('2d');
    var tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding;
    var screen = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.66), new THREE.MeshBasicMaterial({ color: 0xffffff, map: tex, fog: false }));
    screen.position.y = -0.33; cloth.add(screen); cloth.scale.y = 0.02;
    function paint(t, on) {
      cx.fillStyle = on ? '#f4ecd6' : '#ece8de'; cx.fillRect(0, 0, 256, 192);
      if (!on) return;
      var f = 0.85 + 0.15 * Math.sin(t * 40) * Math.sin(t * 13);
      cx.fillStyle = 'rgba(30,24,16,' + (0.12 * f) + ')'; for (var k = 0; k < 40; k++) cx.fillRect((k * 53 + t * 900) % 256, (k * 97 + t * 700) % 192, 1, 1 + (k % 3));
      cx.strokeStyle = 'rgba(40,30,20,.25)'; cx.lineWidth = 1; cx.beginPath(); var x0 = (t * 60) % 256; cx.moveTo(x0, 0); cx.lineTo(x0 + 6, 192); cx.stroke();
      cx.fillStyle = 'rgba(40,30,20,' + (0.55 * f) + ')'; cx.font = 'italic 700 34px Georgia, serif'; cx.textAlign = 'center'; cx.fillText('MINEST', 128, 92); cx.font = '600 15px Georgia, serif'; cx.fillText('· COLLECTION ·', 128, 120);
      var gr = cx.createRadialGradient(128, 96, 40, 128, 96, 150); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.35)'); cx.fillStyle = gr; cx.fillRect(0, 0, 256, 192);
      tex.needsUpdate = true;
    }
    paint(0, false); tex.needsUpdate = true;
    var kk = 0, last = 0, spin = 0, paintT = 0;
    return {
      id: 'projector16', name: '老式放映机', en: 'Film projector', icon: '🎞', feature: 'cinema', local: true, anchor: 'floor.film', group: g,
      hit: hitBox(g, -0.2, 0, -0.2, 0.2, 1.18, 0.3), label: [0, 1.25, 0],
      focus: { pos: [-1.2, 1.3, 0.1], look: [-1.8, 1.0, 1.6] },
      showing: false,
      set: function (k) { kk = k; cloth.scale.y = 0.02 + 0.98 * Math.min(1, k * 1.4); beam.material.opacity = 0.16 * Math.max(0, k * 2 - 0.8); },
      idle: function (t) {
        var dt = Math.min(0.1, Math.max(0, t - last)), on = kk > 0.5 || this.showing; last = t;
        spin += dt * (on ? 4 : 0); r1.rotation.x = spin; r2.rotation.x = spin * 1.25;
        if (this.showing) { cloth.scale.y += (1 - cloth.scale.y) * Math.min(1, dt * 4); beam.material.opacity = 0.14 + 0.03 * Math.sin(t * 31); }
        else if (kk === 0) { cloth.scale.y += (0.02 - cloth.scale.y) * Math.min(1, dt * 3); beam.material.opacity *= 0.9; }
        if (t - paintT > 0.08 && cloth.scale.y > 0.3) { paintT = t; paint(t, on); }
      }
    };
  }

  /* the entries this update adds; medal style comes from the settings (box on the cabinet / board on the wall) */
  /* ================================================================ Times Square portal (Portal World — js/portal-tsq.js)
     Everyday Magic: an old brick archway against the wall. Its opening is not wall at all: a dusk street of bright screens
     and a scrolling ticker (today's words and charts from the board) shows through. Tap it to step into Times Square. */
  function tsqPortal() {
    var g = new THREE.Group(), v = new VB(2101), BK = '#8a4b3a', BD = '#6f3a2d', ST = '#b9ad98', BR = '#c9a24a', i;
    var OW = 0.9, OH = 1.75, R = OW / 2;                                 // the opening: OW wide, straight sides OH high, round top
    v.box(-0.72, 0, -0.14, 0.72, 0.06, 0.14, ST);                          // a stone step
    for (i = 0; i < 11; i++) { var y = 0.06 + i * 0.16; v.box(-0.72, y, -0.1, -R, y + 0.155, 0.1, i % 2 ? BK : BD, 0.02); v.box(R, y, -0.1, 0.72, y + 0.155, 0.1, i % 2 ? BD : BK, 0.02); }
    for (i = 0; i <= 12; i++) {                                            // the arch: voussoirs round the top
      var a = Math.PI * i / 12, cx = Math.cos(a) * (R + 0.11), cy = 0.06 + OH + Math.sin(a) * (R + 0.11);
      v.cb(cx, cy - 0.07, 0, 0.15, 0.15, 0.21, i === 6 ? ST : (i % 2 ? BK : BD), 0.02);
    }
    v.box(-0.74, 0.06 + OH + R + 0.18, -0.12, 0.74, 0.06 + OH + R + 0.26, 0.12, ST);
    g.add(v.mesh());
    /* the view through: a canvas painted like a dusk street of screens; redrawn a few times a second while in sight */
    var cv = document.createElement('canvas'); cv.width = 256; cv.height = 512; var c2 = cv.getContext('2d');
    var tex = new THREE.CanvasTexture(cv); if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace; else tex.encoding = THREE.sRGBEncoding;
    var sh = new THREE.Shape(); sh.moveTo(-R, 0); sh.lineTo(R, 0); sh.lineTo(R, OH); sh.absarc(0, OH, R, 0, Math.PI, false); sh.lineTo(-R, 0);
    var geo = new THREE.ShapeGeometry(sh, 24), pos = geo.attributes.position, uv = geo.attributes.uv, top = OH + R;
    for (i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + R) / OW, pos.getY(i) / top);
    var mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), view = new THREE.Mesh(geo, mat); view.position.set(0, 0.06, -0.02); g.add(view);
    var veil = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    veil.position.set(0, 0.06, 0.005); g.add(veil);
    var glow = new THREE.PointLight(0x9fc8ff, 0.35, 2.6); glow.position.set(0, 1.2, 0.5); g.add(glow);
    /* the screens, from back (high, small) to front; colours shift slowly */
    var B = [], words = 'TIMES SQUARE';
    for (i = 0; i < 9; i++) B.push({ x: (i % 3) * 86 + (i > 5 ? 6 : 0), w: 70 + (i % 2) * 20, h: 160 + ((i * 53) % 140), d: 0.4 + (i % 3) * 0.3 });
    var SCR = [[18, 70, 90, 64, '#ff3d6e'], [150, 40, 92, 120, '#2fd2ff'], [10, 170, 66, 92, '#ffd23f'], [176, 196, 66, 66, '#7cff6b'], [92, 140, 70, 46, '#b36bff'], [40, 290, 176, 60, '#ff8a3d']];
    function words0() {
      var s = root.SpatialTSQ && root.SpatialTSQ.snapshot ? root.SpatialTSQ.snapshot() : null, a = [];
      if (s) { if (s.words && s.words.cur) a.push(s.words.cur); (s.words && s.words.next || []).slice(0, 4).forEach(function (w) { a.push(w); }); s.charts.forEach(function (c) { a.push(c.name + ': ' + c.title); }); }
      words = (a.length ? a.join('  ·  ') : 'TIMES SQUARE  ·  时代广场') + '  ·  ';
    }
    var lastPaint = -1, lastWords = -99, kk = 0;
    function paint(t) {
      var gr = c2.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#1b1f4a'); gr.addColorStop(0.55, '#4a2f6a'); gr.addColorStop(1, '#0c0d16');
      c2.fillStyle = gr; c2.fillRect(0, 0, 256, 512);
      B.forEach(function (b, j) { c2.fillStyle = 'rgba(10,12,22,' + (0.55 + b.d * 0.4) + ')'; c2.fillRect(b.x, 512 - 120 - b.h - (2 - (j % 3)) * 30, b.w, b.h + 200); });
      SCR.forEach(function (s, j) {
        var k = 0.65 + 0.35 * Math.sin(t * (0.7 + j * 0.23) + j * 2); c2.globalAlpha = k; c2.fillStyle = s[4]; c2.fillRect(s[0], s[1], s[2], s[3]);
        c2.globalAlpha = 0.9; c2.fillStyle = '#fff'; c2.fillRect(s[0] + 6, s[1] + 8 + ((t * 18 + j * 20) % Math.max(8, s[3] - 16)), s[2] - 12, 3); c2.globalAlpha = 1;
      });
      for (var y = 120; y < 400; y += 9) for (var x = 4; x < 252; x += 11) if (((x * 7 + y * 13) % 29) < 6) { c2.fillStyle = 'rgba(255,214,140,0.55)'; c2.fillRect(x, y, 3, 4); }
      c2.fillStyle = '#05060a'; c2.fillRect(0, 418, 256, 30);                        // the ticker band
      c2.font = 'bold 20px -apple-system, Helvetica, Arial, sans-serif'; c2.fillStyle = '#ffcf4a'; c2.textBaseline = 'middle';
      var tw = c2.measureText(words).width || 200, off = -((t * 46) % tw);
      for (var q = off; q < 256; q += tw) c2.fillText(words, q, 434);
      c2.fillStyle = '#2a2b33'; c2.fillRect(0, 448, 256, 64); c2.fillStyle = '#e8e2c8'; for (var s2 = 0; s2 < 256; s2 += 24) c2.fillRect(s2, 478, 14, 5);   // the street
      tex.needsUpdate = true;
    }
    words0(); paint(0);
    var last = 0;
    return {
      id: 'tsqPortal', name: '传送门', en: 'Portal · Times Square & interiors', icon: '🌆', feature: 'portal', anchor: 'floor.portal', group: g,
      hit: hitBox(g, -0.74, 0, -0.16, 0.74, 2.45, 0.2), label: [0, 2.5, 0],
      focus: { pos: [2.1, 1.45, 0.75], look: [2.26, 1.25, 2.4] },
      panel: function (ctx) { return new Promise(function (res) { if (root.SpatialTSQ) root.SpatialTSQ.choose(res, ctx && ctx.container); else res(null); }); },
      set: function (k) { kk = k; veil.material.opacity = 0.55 * Math.sin(Math.PI * Math.min(1, k)) + 0.25 * k; glow.intensity = 0.35 + 1.2 * k; },
      idle: function (t) {
        var dt = Math.min(0.1, Math.max(0, t - last)); last = t;
        if (t - lastWords > 30) { lastWords = t; words0(); }
        if (t - lastPaint > 0.12) { lastPaint = t; paint(t); }
        if (kk === 0) veil.material.opacity = 0.06 + 0.05 * Math.sin(t * 1.6);
      }
    };
  }

  /* ================================================================ Holographic Typography Lab console (js/holo-lab.js)
     A metal-and-glass console; above the glass a blue projection — turning rings, three small floating screens, dust.
     It starts in the Magical Backpack: take it out to place it (it appears by the backpack), long-press to move it. */
  function holoDesk() {
    var g = new THREE.Group(), v = new VB(2201), i, STEEL = '#2b3038', STEEL2 = '#3c434d', EDGE = '#8fa3b5';
    v.cb(0, 0, 0, 0.62, 0.05, 0.46, STEEL, 0.02);                          // base plate
    v.cb(0, 0.05, 0, 0.18, 0.62, 0.14, STEEL2, 0.02);                       // column
    v.cb(0, 0.05, 0, 0.26, 0.04, 0.2, STEEL);
    v.cb(0, 0.64, 0, 0.78, 0.05, 0.56, STEEL, 0.02);                       // the desk top frame
    v.cb(0, 0.69, 0, 0.8, 0.012, 0.58, EDGE);
    for (i = -1; i <= 1; i += 2) v.cb(i * 0.36, 0.05, 0, 0.04, 0.6, 0.04, STEEL2);
    g.add(v.mesh());
    var glassTop = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.014, 0.5), new THREE.MeshPhongMaterial({ color: 0x9fdcff, transparent: true, opacity: 0.32, shininess: 140, specular: 0xffffff, depthWrite: false }));
    glassTop.position.y = 0.705; g.add(glassTop);
    var add = function (m) { m.blending = THREE.AdditiveBlending; m.transparent = true; m.depthWrite = false; m.fog = false; return m; };
    var emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.012, 32), add(new THREE.MeshBasicMaterial({ color: 0x5fd8ff, opacity: 0.9 })));
    emitter.position.y = 0.718; g.add(emitter);
    var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.09, 0.55, 32, 1, true), add(new THREE.MeshBasicMaterial({ color: 0x3fbfff, opacity: 0.07, side: THREE.DoubleSide })));
    beam.position.y = 0.72 + 0.275; g.add(beam);
    var proj = new THREE.Group(); proj.position.y = 1.0; g.add(proj);
    var rings = [];
    [[0.22, 0.004, 0.0], [0.17, 0.003, 0.9], [0.27, 0.0025, -0.5]].forEach(function (r, k) {
      var m = new THREE.Mesh(new THREE.TorusGeometry(r[0], r[1], 6, 64), add(new THREE.MeshBasicMaterial({ color: k === 1 ? 0x8ff0ff : 0x4fc8ff, opacity: 0.85 })));
      m.rotation.x = Math.PI / 2 + r[2] * 0.4; m.rotation.y = r[2]; proj.add(m); rings.push(m);
    });
    var core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 1), add(new THREE.MeshBasicMaterial({ color: 0x9ff4ff, wireframe: true, opacity: 0.9 }))); proj.add(core);
    /* three small screens with real words from Minest when it can read them */
    function screenTex(lines) {
      var cv = document.createElement('canvas'); cv.width = 256; cv.height = 160; var x = cv.getContext('2d');
      x.fillStyle = 'rgba(30,140,200,0.18)'; x.fillRect(0, 0, 256, 160); x.strokeStyle = 'rgba(120,220,255,0.9)'; x.lineWidth = 3; x.strokeRect(4, 4, 248, 152);
      x.fillStyle = 'rgba(160,235,255,1)'; x.font = '600 26px ui-monospace,Menlo,monospace'; x.textAlign = 'left';
      lines.forEach(function (l, j) { x.fillText(String(l).slice(0, 16), 16, 44 + j * 36); });
      x.fillStyle = 'rgba(120,220,255,.35)'; for (var y = 0; y < 160; y += 5) x.fillRect(0, y, 256, 1);
      var t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; return t;
    }
    var panes = [];
    [['HOLO LAB', 'TYPOGRAPHY', '◈ ◈ ◈'], ['WORD RINGS', '— — —', 'ORBIT'], ['STAR MAP', '• — •', 'LINKS']].forEach(function (ls, k) {
      var m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.125), add(new THREE.MeshBasicMaterial({ map: screenTex(ls), opacity: 0.9, side: THREE.DoubleSide })));
      var a = (k - 1) * 0.75; m.position.set(Math.sin(a) * 0.3, 0.05 + (k === 1 ? 0.12 : 0), Math.cos(a) * 0.3 - 0.06); m.rotation.y = a; proj.add(m); panes.push(m);
    });
    var dust = new VB(2202); for (i = 0; i < 24; i++) dust.cb((dust.r() - 0.5) * 0.6, 0.72 + dust.r() * 0.6, (dust.r() - 0.5) * 0.44, 0.006, 0.006, 0.006, 'cyan');
    var dm = dust.mesh(MAT.holo(0.5), true); g.add(dm);
    var light = new THREE.PointLight(0x4fc8ff, 0.5, 2.2); light.position.y = 1.0; g.add(light);
    var kk = 0, wordsT = -99;
    function realWords() {                                                  // the first screen shows today's word when there is one
      try { var E = root.SpatialEC6 && root.SpatialEC6._, w = E && E.wordState(); if (w && w.card) { var m0 = panes[0].material; if (m0.map) m0.map.dispose(); m0.map = screenTex(['TODAY', String(w.card.title).toUpperCase(), w.left + ' LEFT']); } } catch (e) {}
    }
    return {
      id: 'holoDesk', name: '全息操作台', en: 'Holo Typography Lab', icon: '◈', feature: 'holo', anchor: 'floor.holo', group: g, startStashed: true,
      hit: hitBox(g, -0.42, 0, -0.3, 0.42, 1.35, 0.3), label: [0, 1.45, 0],
      focus: { pos: [0.05, 1.72, 1.05], look: [1.6, 1.32, 1.05] },   // stood back: the console low in view, the projected cards above it
      /* 2026-11-19: the console projects the board's cards as light into the room (Holo Cards, MinestCoverModes.holo) —
         the room stays in view, a beam runs from the emitter into the cards; the Typography Lab is one tap away */
      panel: function (ctx) { return new Promise(function (res) {
        var CM = root.MinestCoverModes, lab = function () { if (root.SpatialHoloLab) root.SpatialHoloLab.open(res); else res(null); };
        if (!CM || !CM.holo || !ctx || !ctx.container) { lab(); return; }
        var V = new THREE.Vector3();
        CM.holo(ctx.container, {
          anchor: function () { var cam = root.SpatialRoom && root.SpatialRoom.camera; if (!cam) return null; V.set(0, 0.72, 0); g.localToWorld(V); V.project(cam); if (V.z > 1) return null;
            var r = ctx.container.getBoundingClientRect(); return { x: (V.x + 1) / 2 * r.width, y: (1 - V.y) / 2 * r.height }; },
          onPick: function (it) { res({ feature: 'kanban', after: function (w) { setTimeout(function () { try { w.MinestAI.openCard(it.id); } catch (e) {} }, 120); } }); },
          onLab: lab,
          onClose: function () { res(null); }
        });
      }); },
      /* opened, the console's own cone and rings fade: the projected cards take their place (the cone stood in the way) */
      set: function (k) { kk = k; var e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; beam.material.opacity = 0.07 * (1 - e); proj.visible = e < 0.6; proj.scale.setScalar(1 + 0.35 * e); dm.visible = e < 0.6; light.intensity = 0.5 + 1.5 * e; },
      idle: function (t) {
        rings[0].rotation.z = t * 0.6; rings[1].rotation.z = -t * 0.9; rings[2].rotation.z = t * 0.35; core.rotation.y = t * 0.8; core.rotation.x = t * 0.3;
        panes.forEach(function (p, k) { p.position.y = 0.05 + (k === 1 ? 0.12 : 0) + Math.sin(t * 1.4 + k * 2) * 0.012; p.material.opacity = 0.75 + 0.15 * Math.sin(t * 9 + k) * Math.sin(t * 2.1); });
        proj.rotation.y = Math.sin(t * 0.25) * 0.4; dm.rotation.y = t * 0.15; emitter.material.opacity = 0.75 + 0.2 * Math.sin(t * 3);
        if (t - wordsT > 20) { wordsT = t; realWords(); }
      }
    };
  }

  function make(opts) {
    var style = opts && opts.medal === 'wall' ? 'wall' : 'box';
    return [backpack(), gramophone(), filmProjector(), tsqPortal(), holoDesk(), aquarium(), quill(), mochi(), carKey(), style === 'wall' ? medalBoard() : medalBox(), bookstand(), carModel()];
  }
  root.SpatialEntries = { make: make, portal: tsqPortal, routineCard: routineCard, ringsDay: ringsDay };
})(window);

/* Minest · Spatial Home — EC–6 Study Studio · the smart bulletin board (V1.0, Phase 1).
   "The Room Is the Interface. The Bulletin Board Is the Daily Learning Hub."

   Nothing here is a copy of Minest's data. Every piece on the board REFERENCES what already exists:
   · Daily 5 Anchor Charts  → cards of the EC–6 Anchor Charts board (MinestAI.boards()), one per subject per day.
                              Tap = MinestAI.openCard(id) (the card itself, not the Kanban home).
                              ✓ 掌握 = the card's own star rating set to 5 (MinestAI.rateCard, the same 1–5 stars the card
                              editor uses) + a history row here; ↶ puts the previous rating back. Nothing is deleted.
   · Today's Big Three      → real cards in the Kanban list you choose (auto: a list called To-do / Today / 今日 / 待办).
                              Typing writes the card title (MinestAI.patchCard), ☐ writes card.complete, a new task is a
                              new card at the top of that list with date = today (MinestAI.updateBoard). Each day keeps its
                              own three; earlier days stay in the list and in the record.
   · Today's Words          → a Kanban word list (the one CarPlay / GPT Study used last, or the one you choose). Swipe ←
                              = Known: `learned` in the GPT Study record (minest.gptstudy.v1), the same mark as
                              "✓ Mark Learned" on CarPlay. Swipe → = only the order changes (the next word comes up);
                              no mark is written. The word you stopped on is kept.
   · Countdown              → the exam date you set (default 2027-02-28), kept here.
   Kept here (this device, 'minest.ec6board.v1'): sources, the exam, today's picks, the mastery history, the Big Three
   card ids per date, the word order and position, the layout.
   The board shows itself two ways from the same layout: a flat board to work on (DOM, front-on, text in real inputs)
   and a live picture of it on the 3D cork (canvas texture). Text is never edited on the tilted 3D surface. */
(function (root) {
  'use strict';
  var THREE = root.THREE, KEY = 'minest.ec6board.v1', GKEY = 'minest.gptstudy.v1';

  /* ================================================================ helpers */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function today(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dayNum(s) { var p = String(s).split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5; }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function plain(s) { return String(s || '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[#*_`>|~]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function clip(s, n) { s = plain(s); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  var DEF = {
    v: 1, exam: { name: 'TExES Core Subjects EC–6', date: '2027-02-28' },
    src: { charts: null, todo: null, words: null },       // board id · {b, c} · list key 'b:<board>:<list>'
    picks: {}, skip: {}, mastered: [], opened: {},        // picks[date][subject] = cardId · skip[date][subject] = [ids]
    big3: {}, words: {}, layout: null, pins: []
  };
  function load() {
    var d = null; try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    d = d && d.v === 1 ? d : JSON.parse(JSON.stringify(DEF));
    for (var k in DEF) if (d[k] === undefined) d[k] = JSON.parse(JSON.stringify(DEF[k]));
    return d;
  }
  var S = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  /* keep a few weeks of day-keyed records (history of mastery is kept whole) */
  (function trim() {
    var keep = dayNum(today()) - 60;
    ['picks', 'skip', 'opened'].forEach(function (k) { Object.keys(S[k]).forEach(function (d) { if (dayNum(d) < keep) delete S[k][d]; }); });
  })();

  /* ================================================================ the Minest side (this page, or the standalone page's frame) */
  var HW = function () { var B = root.SpatialBridge; return B && B.hostWindow ? B.hostWindow() : root; };
  function AI() { var w = HW(); return w && w.MinestAI && w.MinestAI.boards ? w.MinestAI : null; }
  function boards() { var a = AI(); try { return a ? (a.boards() || []) : []; } catch (e) { return []; } }
  function boardById(id) { return boards().filter(function (b) { return b.id === id; })[0] || null; }
  function findCard(id) {
    var out = null;
    boards().some(function (b) { return (b.columns || []).some(function (c) { return (c.cards || []).some(function (k) { if (k.id === id) { out = { b: b, c: c, k: k }; return true; } return false; }); }); });
    return out;
  }

  /* ---------------------------------------------------------------- subjects */
  var SUBJECTS = [
    { id: 'ela', name: 'Language Arts', zh: '语言艺术', glyph: '📚', ink: '#2f6fd6', re: /language\s*arts|\bela\b|英语语言|reading|writing/i },
    { id: 'math', name: 'Math', zh: '数学', glyph: '🔢', ink: '#d9463e', re: /math/i },
    { id: 'sci', name: 'Science', zh: '科学', glyph: '🔬', ink: '#2f9a5a', re: /science|科学/i },
    { id: 'ss', name: 'Social Studies', zh: '社会', glyph: '🗺️', ink: '#b8862b', re: /social\s*studies|社会|history|geograph/i },
    { id: 'other', name: 'Other', zh: '艺术 · 音乐 · 健康 · 体育', glyph: '🎨', ink: '#8a5ad0', re: null }
  ];
  function subjectOf(col) { for (var i = 0; i < 4; i++) if (SUBJECTS[i].re.test(col.title || '')) return SUBJECTS[i].id; return 'other'; }
  function chartsScore(b) {
    var hit = {}; (b.columns || []).forEach(function (c) { var s = subjectOf(c); if (s !== 'other') hit[s] = 1; });
    return Object.keys(hit).length * 10 + (/anchor|ec\s*[-–]?\s*6/i.test(b.title || '') ? 5 : 0);
  }
  function chartsBoard() {
    if (S.src.charts) { var b = boardById(S.src.charts); if (b) return b; }
    var best = null, sc = 0; boards().forEach(function (b) { var v = chartsScore(b); if (v > sc) { sc = v; best = b; } });
    return sc >= 30 ? best : null;
  }
  function crossed(id) { return S.mastered.some(function (m) { return m.id === id && !m.undone; }); }
  function candidates(sub, b) {
    var day = today(), list = [];
    (b.columns || []).forEach(function (c) { if (subjectOf(c) !== sub) return; (c.cards || []).forEach(function (k) { list.push({ k: k, c: c }); }); });
    var skip = (S.skip[day] && S.skip[day][sub]) || [];
    return list.filter(function (x) { return !crossed(x.k.id) && (x.k.mastery || 1) < 5 && skip.indexOf(x.k.id) < 0; })
      .sort(function (a, z) {
        return ((a.k.mastery || 1) - (z.k.mastery || 1)) || ((a.k.lastReviewed || 0) - (z.k.lastReviewed || 0)) || (hash(day + a.k.id) - hash(day + z.k.id));
      });
  }
  /* today's chart for a subject: kept for the day once chosen */
  function pick(sub) {
    var b = chartsBoard(); if (!b) return null;
    var day = today(), P = S.picks[day] || (S.picks[day] = {}), id = P[sub], hit = id ? findCard(id) : null;
    if (hit && hit.b.id === b.id) return hit;
    var c = candidates(sub, b)[0]; if (!c) return null;
    P[sub] = c.k.id; save();
    return findCard(c.k.id);
  }
  function replace(sub) {
    var day = today(), P = S.picks[day] || (S.picks[day] = {}), K = S.skip[day] || (S.skip[day] = {});
    if (P[sub]) (K[sub] = K[sub] || []).push(P[sub]);
    delete P[sub]; save();
    return pick(sub);
  }
  function master(id) {
    var a = AI(), h = findCard(id); if (!a || !h) return false;
    S.mastered.push({ id: id, at: Date.now(), day: today(), prev: h.k.mastery || 1, title: h.k.title || '' }); save();
    a.rateCard(id, 5); return true;
  }
  function unmaster(id) {
    var a = AI(), m = null; for (var i = S.mastered.length - 1; i >= 0; i--) if (S.mastered[i].id === id && !S.mastered[i].undone) { m = S.mastered[i]; break; }
    if (!a || !m) return false;
    m.undone = Date.now(); save(); a.patchCard(id, { mastery: m.prev }); return true;
  }
  function opened(id) { var d = today(); (S.opened[d] = S.opened[d] || {})[id] = Date.now(); save(); }

  /* ---------------------------------------------------------------- Big Three */
  var TODO_RE = /to\s*-?\s*do|today|daily|big\s*three|今日|今天|待办|每日/i;
  function todoList() {
    if (S.src.todo) { var b = boardById(S.src.todo.b), c = b && (b.columns || []).filter(function (x) { return x.id === S.src.todo.c; })[0]; if (c) return { b: b, c: c }; }
    var out = null; boards().some(function (b) { return (b.columns || []).some(function (c) { if (TODO_RE.test(c.title || '')) { out = { b: b, c: c }; return true; } return false; }); });
    return out;
  }
  function big3() {
    var d = today(), ids = S.big3[d] || [null, null, null], L = todoList();
    return ids.map(function (id) { var h = id ? findCard(id) : null; return h ? h.k : null; }).concat([null, null, null]).slice(0, 3).map(function (k, i) { return { slot: i, card: k, list: L }; });
  }
  function setTask(slot, text) {
    text = String(text || '').trim(); var a = AI(), d = today(), ids = S.big3[d] || (S.big3[d] = [null, null, null]);
    var h = ids[slot] ? findCard(ids[slot]) : null;
    if (h) { if (!text) return; if (text !== h.k.title) a.patchCard(h.k.id, { title: text }); return; }
    if (!text) return;
    var L = todoList(); if (!a || !L) return 'nolist';
    var card = { id: 'ec6-' + d + '-' + uid(), title: text, desc: '', labels: [], complete: false, mastery: 1, createdAt: Date.now(), date: d, checklistItems: [], background: '#fbfaf7' };
    a.updateBoard(L.b.id, function (b) { return Object.assign({}, b, { columns: (b.columns || []).map(function (c) { return c.id === L.c.id ? Object.assign({}, c, { cards: [card].concat(c.cards || []) }) : c; }) }); });
    ids[slot] = card.id; save();
  }
  function toggleTask(slot) { var a = AI(), id = (S.big3[today()] || [])[slot], h = id ? findCard(id) : null; if (a && h) a.patchCard(id, { complete: !h.k.complete }); }
  function unlinkTask(slot) { var ids = S.big3[today()]; if (ids) { ids[slot] = null; save(); } }   // off today's three; the card stays in Kanban

  /* ---------------------------------------------------------------- Today's Words */
  function gs() { try { var d = JSON.parse(localStorage.getItem(GKEY) || 'null'); return d && d.lists ? d : null; } catch (e) { return null; } }
  function listByKey(key) {
    var m = /^b:(.+?):(.+)$/.exec(key || ''); if (!m) return null;
    var b = boardById(m[1]); if (!b) return null; var c = (b.columns || []).filter(function (x) { return x.id === m[2]; })[0];
    return c ? { b: b, c: c, key: key } : null;
  }
  function wordsList() {
    if (S.src.words) { var x = listByKey(S.src.words); if (x) return x; }
    var g = gs(), best = null, last = -1;                              // the list CarPlay / GPT Study used last
    if (g) Object.keys(g.lists).forEach(function (k) { var L = g.lists[k]; if ((L.last || 0) > last && listByKey(k)) { last = L.last || 0; best = k; } });
    if (best) return listByKey(best);
    var v = null;                                                       // never used on CarPlay yet: a vocabulary list
    boards().some(function (b) { if (!/vocab|word|词汇|单词/i.test(b.title || '')) return false; return (b.columns || []).some(function (c) { if ((c.cards || []).length) { v = 'b:' + b.id + ':' + c.id; return true; } return false; }); });
    return v ? listByKey(v) : null;
  }
  function wordState() {
    var L = wordsList(); if (!L) return null;
    var g = gs(), rec = g && g.lists[L.key], cards = (L.c.cards || []).filter(function (k) { return k && k.title; });
    var learned = function (id) { return !!(rec && rec.cards && rec.cards[id] && rec.cards[id].learned); };
    var W = S.words[L.key] || (S.words[L.key] = { order: [], cur: null, known: {} });
    var ids = cards.map(function (k) { return k.id; });
    W.order = W.order.filter(function (id) { return ids.indexOf(id) >= 0; });
    ids.forEach(function (id) { if (W.order.indexOf(id) < 0) W.order.push(id); });                  // new words go to the end
    var open = W.order.filter(function (id) { return !learned(id); });
    if (!W.cur || open.indexOf(W.cur) < 0) W.cur = open[0] || null;
    var byId = {}; cards.forEach(function (k) { byId[k.id] = k; });
    var knownToday = Object.keys(W.known || {}).filter(function (id) { return W.known[id] === today(); }).length;
    return { L: L, card: W.cur ? byId[W.cur] : null, left: open.length, total: cards.length, knownToday: knownToday, W: W, open: open };
  }
  function wordKnown() {
    var st = wordState(); if (!st || !st.card) return;
    var g = gs() || { version: 1, lists: {} }, L = g.lists[st.L.key];
    if (!L) L = g.lists[st.L.key] = { name: st.L.c.title || '', round: 1, rounds: [{ n: 1, start: Date.now(), passed: {} }], cards: {}, current: null, last: 0, history: [], nativeSeq: 0, mode: 'continue' };
    var c = L.cards[st.card.id] || (L.cards[st.card.id] = {});
    c.learned = 1; c.learnedAt = Date.now();
    L.history = L.history || []; L.history.push({ at: Date.now(), ev: 'learned', id: st.card.id, round: L.round, via: 'ec6-board' }); if (L.history.length > 400) L.history.splice(0, L.history.length - 400);
    try { localStorage.setItem(GKEY, JSON.stringify(g)); root.dispatchEvent(new Event('minest:cloud-dirty')); } catch (e) {}
    st.W.known = st.W.known || {}; st.W.known[st.card.id] = today();
    var i = st.open.indexOf(st.card.id); st.W.cur = st.open[i + 1] || st.open[0] || null; if (st.W.cur === st.card.id) st.W.cur = null;
    save();
  }
  function wordLater() {                                                  // order only: this word goes to the back
    var st = wordState(); if (!st || !st.card || st.open.length < 2) return;
    var W = st.W, id = st.card.id, i = st.open.indexOf(id), next = st.open[(i + 1) % st.open.length];
    W.order.splice(W.order.indexOf(id), 1); W.order.push(id); W.cur = next; save();
  }

  /* ---------------------------------------------------------------- countdown */
  function daysLeft() { return dayNum(S.exam.date) - dayNum(today()); }

  /* ================================================================ the layout (shared by the flat board and the 3D picture) */
  /* units: % of the cork area (x, y, w, h); z order = array order */
  function defaultLayout() {
    var L = [{ id: 'title', x: 2.5, y: 3, w: 40, h: 11 }, { id: 'progress', x: 44, y: 4, w: 30, h: 9 }, { id: 'countdown', x: 77, y: 3, w: 20.5, h: 22 }];
    SUBJECTS.forEach(function (s, i) { L.push({ id: 'chart:' + s.id, x: 2.5 + i * 15, y: 28, w: 14, h: 36 }); });
    L.push({ id: 'big3', x: 2.5, y: 67, w: 44, h: 30 });
    L.push({ id: 'words', x: 77.5, y: 28, w: 20, h: 36 });
    L.push({ id: 'note', x: 49, y: 69, w: 26, h: 26, hidden: true });
    return L;
  }
  function layout() {
    if (!S.layout) S.layout = defaultLayout();
    defaultLayout().forEach(function (d) { if (!S.layout.some(function (x) { return x.id === d.id; })) S.layout.push(d); });
    return S.layout;
  }

  /* ================================================================ the flat board (DOM) */
  var CSS = [
    '#sh-ec6{position:absolute;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;padding:calc(10px + env(safe-area-inset-top)) 10px calc(10px + env(safe-area-inset-bottom));background:rgba(32,24,16,.38);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);opacity:0;transition:opacity .28s;font:13px/1.35 -apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC",sans-serif;color:#2b2218}',
    '#sh-ec6.e6-on{opacity:1}',
    '#sh-ec6.e6-scroll{overflow:auto;align-items:flex-start;justify-content:flex-start}',
    '#sh-ec6 .e6-fit{flex:none;position:relative}',
    '#sh-ec6 .e6-frame{position:absolute;left:0;top:0;width:1100px;height:680px;transform-origin:0 0;padding:14px;box-sizing:border-box;border-radius:10px;background:linear-gradient(135deg,#7a4f2e,#5a3820 60%,#6b4428);box-shadow:0 24px 60px rgba(0,0,0,.45),inset 0 0 0 2px #8f633c,inset 0 0 0 5px #4a2e1a}',
    '#sh-ec6 .e6-cork{position:relative;width:100%;height:100%;border-radius:4px;overflow:hidden;background-color:#c9a273;background-image:radial-gradient(rgba(90,60,30,.22) 1px,transparent 1.4px),radial-gradient(rgba(255,240,210,.25) 1px,transparent 1.5px);background-size:7px 7px,11px 11px;background-position:0 0,3px 5px;box-shadow:inset 0 2px 10px rgba(0,0,0,.35)}',
    '#sh-ec6 .e6-bar{position:absolute;z-index:5;right:16px;top:-2px;transform:translateY(-100%);display:flex;gap:6px}',
    '#sh-ec6 .e6-bar button,#sh-ec6 .e6-tool{border:0;border-radius:10px;padding:6px 11px;font:600 12px/1.2 inherit;font-family:inherit;background:#f6ecd8;color:#3a2a1a;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.2)}',
    '#sh-ec6 .e6-bar button.e6-on{background:#2f6fd6;color:#fff}',
    '#sh-ec6 .e6-pc{position:absolute;box-sizing:border-box;touch-action:manipulation}',
    '#sh-ec6.e6-edit .e6-pc{outline:2px dashed rgba(47,111,214,.75);outline-offset:2px;cursor:grab;touch-action:none}',
    '#sh-ec6.e6-edit .e6-pc *{pointer-events:none}',
    '#sh-ec6.e6-edit .e6-pc .e6-rz,#sh-ec6.e6-edit .e6-pc .e6-x,#sh-ec6.e6-edit .e6-pc .e6-rot,#sh-ec6.e6-edit .e6-pc .e6-crop{pointer-events:auto}',
    '#sh-ec6 .e6-rz,#sh-ec6 .e6-x{display:none}',
    '#sh-ec6.e6-edit .e6-rz{display:block;position:absolute;right:-8px;bottom:-8px;width:18px;height:18px;border-radius:50%;background:#2f6fd6;border:2px solid #fff;cursor:nwse-resize;z-index:3}',
    '#sh-ec6.e6-edit .e6-x{display:block;position:absolute;right:-8px;top:-8px;width:20px;height:20px;border-radius:50%;background:#d9463e;color:#fff;border:2px solid #fff;font:700 11px/16px inherit;text-align:center;cursor:pointer;z-index:3}',
    '#sh-ec6 .e6-pin{position:absolute;left:50%;top:-6px;width:12px;height:12px;margin-left:-6px;border-radius:50%;box-shadow:0 2px 3px rgba(0,0,0,.35),inset -2px -2px 0 rgba(0,0,0,.18);z-index:2}',
    '#sh-ec6 .e6-paper{position:absolute;inset:0;border-radius:3px;background:#fbf6ea;box-shadow:0 3px 8px rgba(40,25,10,.35);overflow:hidden;display:flex;flex-direction:column}',
    /* title */
    '#sh-ec6 .e6-ttl{position:absolute;inset:0;display:flex;align-items:center;gap:10px;padding:0 14px;border-radius:4px;background:linear-gradient(180deg,#1d2b4f,#24386a);color:#f6ecd8;box-shadow:0 3px 8px rgba(0,0,0,.35)}',
    '#sh-ec6 .e6-ttl b{font:800 26px/1 Georgia,"Times New Roman",serif;letter-spacing:.04em}',
    '#sh-ec6 .e6-ttl span{font-size:13px;opacity:.75}',
    /* progress */
    '#sh-ec6 .e6-prog{position:absolute;inset:0;display:flex;gap:6px;align-items:stretch}',
    '#sh-ec6 .e6-prog div{flex:1;background:#fbf6ea;border-radius:3px;box-shadow:0 2px 6px rgba(40,25,10,.3);padding:4px 6px;display:flex;flex-direction:column;justify-content:center}',
    '#sh-ec6 .e6-prog small{font-size:10px;opacity:.65;white-space:nowrap}',
    '#sh-ec6 .e6-prog b{font-size:17px}',
    /* countdown */
    '#sh-ec6 .e6-cal{position:absolute;inset:0;border-radius:4px;overflow:hidden;background:#fffaf0;box-shadow:0 4px 10px rgba(40,25,10,.4);display:flex;flex-direction:column;text-align:center;cursor:pointer}',
    '#sh-ec6 .e6-cal .e6-top{background:#c0392b;color:#fff;font:700 10px/1.4 inherit;padding:3px 4px;letter-spacing:.05em;text-transform:uppercase}',
    '#sh-ec6 .e6-cal .e6-n{font:800 48px/1 Georgia,serif;color:#1d2b4f;margin-top:auto}',
    '#sh-ec6 .e6-cal .e6-u{font-size:11px;opacity:.7}',
    '#sh-ec6 .e6-cal .e6-d{font-size:11px;margin:auto 0 5px;opacity:.85}',
    '#sh-ec6 .e6-cal input{font:inherit;font-size:12px;margin:2px auto 6px;width:90%}',
    /* charts */
    '#sh-ec6 .e6-chart .e6-band{height:5px;flex:none}',
    '#sh-ec6 .e6-chart .e6-sub{display:flex;justify-content:space-between;align-items:center;padding:5px 7px 2px;font:700 10px/1.1 inherit;text-transform:uppercase;letter-spacing:.04em}',
    '#sh-ec6 .e6-chart .e6-art{flex:1 1 30%;min-height:0;margin:2px 7px;border-radius:3px;background:#efe6d3 center/cover no-repeat;display:flex;align-items:center;justify-content:center;font-size:38px}',
    '#sh-ec6 .e6-chart h5{margin:3px 7px 2px;font:700 14px/1.2 Georgia,serif;cursor:pointer}',
    '#sh-ec6 .e6-chart p{margin:0 7px;font-size:11px;opacity:.75;overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}',
    '#sh-ec6 .e6-chart .e6-acts{display:flex;gap:4px;padding:4px 6px 6px;margin-top:auto}',
    '#sh-ec6 .e6-chart .e6-acts button{flex:1;border:1px solid rgba(43,34,24,.15);background:#fff;border-radius:7px;font:600 10px/1.2 inherit;padding:4px 2px;cursor:pointer;color:#2b2218}',
    '#sh-ec6 .e6-chart .e6-st{font-size:9px;font-weight:600;opacity:.75;text-transform:none;letter-spacing:0}',
    '#sh-ec6 .e6-chart.e6-done h5,#sh-ec6 .e6-chart.e6-done p{text-decoration:line-through;text-decoration-thickness:2px;opacity:.55}',
    '#sh-ec6 .e6-chart.e6-empty .e6-paper{align-items:center;justify-content:center;text-align:center;padding:8px;font-size:11px;opacity:.85}',
    /* big three */
    '#sh-ec6 .e6-b3 .e6-paper{background:#fff8c9;background-image:repeating-linear-gradient(180deg,transparent 0 27px,rgba(47,111,214,.14) 27px 28px);padding:6px 10px 6px 12px}',
    '#sh-ec6 .e6-b3 h4{margin:0 0 4px;font:800 16px/1.2 Georgia,serif;display:flex;justify-content:space-between;align-items:baseline}',
    '#sh-ec6 .e6-b3 h4 small{font:500 10px/1 inherit;opacity:.6;font-family:-apple-system,sans-serif}',
    '#sh-ec6 .e6-b3 .e6-row{display:flex;align-items:center;gap:8px;min-height:0;flex:1}',
    '#sh-ec6 .e6-b3 .e6-row input[type=checkbox]{width:18px;height:18px;flex:none;accent-color:#2f9a5a;cursor:pointer}',
    '#sh-ec6 .e6-b3 .e6-row input[type=text]{flex:1;min-width:0;border:0;background:transparent;font:500 15px/1.3 "Bradley Hand","Segoe Print","Kaiti SC",cursive;color:#1d2b4f;padding:2px 0;outline:none;border-bottom:1px dashed transparent}',
    '#sh-ec6 .e6-b3 .e6-row input[type=text]:focus{border-bottom-color:rgba(47,111,214,.6)}',
    '#sh-ec6 .e6-b3 .e6-row.e6-done input[type=text]{text-decoration:line-through;text-decoration-thickness:2px;opacity:.55}',
    '#sh-ec6 .e6-b3 .e6-row .e6-n{font:800 13px/1 Georgia,serif;color:#c0392b;width:12px}',
    '#sh-ec6 .e6-b3 .e6-row .e6-un{border:0;background:none;opacity:.35;cursor:pointer;font-size:12px;padding:0 2px}',
    '#sh-ec6 .e6-b3 .e6-src,#sh-ec6 .e6-words .e6-src{font-size:10px;opacity:.6;margin-top:2px;cursor:pointer;text-decoration:underline dotted}',
    /* words */
    '#sh-ec6 .e6-words .e6-stack{position:absolute;inset:0}',
    '#sh-ec6 .e6-words .e6-back{position:absolute;inset:0;border-radius:6px;background:#f3ead6;box-shadow:0 2px 5px rgba(40,25,10,.3)}',
    '#sh-ec6 .e6-words .e6-card{position:absolute;inset:0;border-radius:6px;background:#fffdf7;box-shadow:0 4px 10px rgba(40,25,10,.38);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:8px;cursor:grab;touch-action:pan-y;user-select:none;-webkit-user-select:none;transition:transform .28s,opacity .28s}',
    '#sh-ec6 .e6-words .e6-card .e6-k{font:600 10px/1 inherit;text-transform:uppercase;letter-spacing:.06em;opacity:.55;position:absolute;top:8px;left:0;right:0}',
    '#sh-ec6 .e6-words .e6-card .e6-w{font:800 28px/1.15 Georgia,serif;color:#1d2b4f;word-break:break-word}',
    '#sh-ec6 .e6-words .e6-card .e6-m{font-size:11px;opacity:.7;margin-top:4px}',
    '#sh-ec6 .e6-words .e6-card .e6-hint{position:absolute;bottom:7px;left:6px;right:6px;display:flex;justify-content:space-between;font-size:9px;opacity:.55}',
    '#sh-ec6 .e6-words .e6-card .e6-cnt{position:absolute;top:22px;font-size:9px;opacity:.5}',
    /* note */
    '#sh-ec6 .e6-note .e6-paper{background:#dff0ff;padding:8px}',
    '#sh-ec6 .e6-note textarea{flex:1;border:0;background:transparent;resize:none;font:500 13px/1.35 "Bradley Hand","Kaiti SC",cursive;color:#1d2b4f;outline:none}',
    /* sheets */
    '#sh-ec6 .e6-sheet{position:absolute;z-index:30;left:50%;top:50%;transform:translate(-50%,-50%);width:min(380px,92%);max-height:80%;overflow:auto;background:#fbf7ee;border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.4);padding:14px}',
    '#sh-ec6 .e6-sheet h4{margin:0 0 8px;font-size:15px}',
    '#sh-ec6 .e6-sheet input[type=search]{width:100%;box-sizing:border-box;padding:8px;border-radius:9px;border:1px solid rgba(0,0,0,.15);font:inherit;margin-bottom:8px}',
    '#sh-ec6 .e6-sheet ul{list-style:none;margin:0;padding:0}',
    '#sh-ec6 .e6-sheet li button{display:block;width:100%;text-align:left;border:0;border-bottom:1px solid rgba(0,0,0,.07);background:none;padding:8px 4px;font:inherit;cursor:pointer;color:inherit}',
    '#sh-ec6 .e6-sheet li small{opacity:.6;margin-left:6px}',
    '#sh-ec6 .e6-sheet .e6-end{margin-top:8px;width:100%}',
    /* craft: selection, rotation, crop, guides, tools, fixings, papers, decorations */
    '#sh-ec6 .e6-in{position:absolute;inset:0}',
    '#sh-ec6.e6-edit .e6-pc.e6-sel{outline:2px solid #2f6fd6;outline-offset:3px;z-index:50}',
    '#sh-ec6 .e6-rot,#sh-ec6 .e6-crop{display:none}',
    '#sh-ec6.e6-edit .e6-sel .e6-rot{display:block;position:absolute;left:50%;top:-34px;width:20px;height:20px;margin-left:-10px;border-radius:50%;background:#fff;border:2px solid #2f6fd6;cursor:grab;z-index:6;pointer-events:auto}',
    '#sh-ec6.e6-edit .e6-sel .e6-rot::after{content:"";position:absolute;left:8px;top:18px;width:2px;height:14px;background:#2f6fd6}',
    '#sh-ec6.e6-cropping .e6-sel .e6-crop{display:block;position:absolute;background:#f2c13d;border:2px solid #fff;z-index:6;border-radius:4px;pointer-events:auto;box-shadow:0 1px 4px rgba(0,0,0,.35)}',
    '#sh-ec6 .e6-crop[data-c=t]{left:50%;top:var(--ct);width:34px;height:12px;margin:-6px 0 0 -17px;cursor:ns-resize}',
    '#sh-ec6 .e6-crop[data-c=b]{left:50%;bottom:var(--cb);width:34px;height:12px;margin:0 0 -6px -17px;cursor:ns-resize}',
    '#sh-ec6 .e6-crop[data-c=l]{top:50%;left:var(--cl);width:12px;height:34px;margin:-17px 0 0 -6px;cursor:ew-resize}',
    '#sh-ec6 .e6-crop[data-c=r]{top:50%;right:var(--cr);width:12px;height:34px;margin:-17px -6px 0 0;cursor:ew-resize}',
    '#sh-ec6 .e6-guide{position:absolute;background:#e2569a;z-index:80;pointer-events:none}',
    '#sh-ec6 .e6-tools{position:absolute;z-index:90;display:flex;gap:3px;padding:4px;background:#1d2b4f;border-radius:10px;box-shadow:0 6px 16px rgba(0,0,0,.35);transform:translateY(-100%);white-space:nowrap}',
    '#sh-ec6 .e6-tools button{border:0;background:#2b3c66;color:#fff;border-radius:7px;font:600 11px/1 -apple-system,"PingFang SC",sans-serif;padding:6px 7px;cursor:pointer}',
    '#sh-ec6 .e6-tools button.e6-on{background:#f2c13d;color:#1d2b4f}',
    '#sh-ec6 .e6-tapeA,#sh-ec6 .e6-tapeB{position:absolute;top:-8px;width:46px;height:17px;background:repeating-linear-gradient(90deg,rgba(255,255,255,.25) 0 4px,transparent 4px 8px),var(--tape,rgba(242,193,61,.72));z-index:4;box-shadow:0 1px 2px rgba(0,0,0,.15)}',
    '#sh-ec6 .e6-tapeA{left:-12px;transform:rotate(-32deg)}#sh-ec6 .e6-tapeB{right:-12px;transform:rotate(32deg)}',
    '#sh-ec6 .e6-clip{position:absolute;top:-12px;left:16%;width:12px;height:32px;border:3px solid #a7b0ba;border-radius:7px;z-index:4;box-shadow:1px 1px 2px rgba(0,0,0,.25)}',
    '#sh-ec6 .e6-pp-white .e6-paper{background:#fffdf8}#sh-ec6 .e6-pp-kraft .e6-paper{background:#d8bd8f}#sh-ec6 .e6-pp-yellow .e6-paper{background:#fff2a0}#sh-ec6 .e6-pp-blue .e6-paper{background:#dcecfb}',
    '#sh-ec6 .e6-pp-grid .e6-paper{background:#fffdf8;background-image:linear-gradient(rgba(47,111,214,.14) 1px,transparent 1px),linear-gradient(90deg,rgba(47,111,214,.14) 1px,transparent 1px);background-size:14px 14px}',
    '#sh-ec6 .e6-dtape{position:absolute;inset:0;background:repeating-linear-gradient(45deg,rgba(255,255,255,.35) 0 6px,transparent 6px 12px),var(--c);opacity:.86;box-shadow:0 1px 3px rgba(0,0,0,.2)}',
    '#sh-ec6 .e6-dsticker{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:var(--fs,40px);filter:drop-shadow(0 2px 2px rgba(0,0,0,.3))}',
    '#sh-ec6 .e6-dtag{position:absolute;inset:0;background:#d8bd8f;border-radius:4px 14px 14px 4px;box-shadow:0 2px 5px rgba(0,0,0,.3);display:flex;align-items:center;padding:0 8px 0 18px}',
    '#sh-ec6 .e6-dtag::before{content:"";position:absolute;left:6px;top:50%;width:7px;height:7px;margin-top:-4px;border-radius:50%;background:#6b4428}',
    '#sh-ec6 .e6-dtag input{width:100%;border:0;background:transparent;font:600 13px/1.2 "Bradley Hand","Kaiti SC",cursive;color:#2b2218;outline:none}',
    '#sh-ec6 .e6-darrow{position:absolute;inset:0}',
    '#sh-ec6 .e6-toast{position:absolute;z-index:40;left:50%;bottom:24px;transform:translateX(-50%);background:rgba(29,43,79,.9);color:#fff;padding:7px 14px;border-radius:999px;font-size:12px;white-space:nowrap}',
    /* studio look (2026-11-19): natural cork, white sheets, pencil ink, black binder clips and muted pins */
    '#sh-ec6 .e6-frame{background:linear-gradient(135deg,#4a3526,#2f2219 60%,#3d2c20);box-shadow:0 24px 60px rgba(0,0,0,.45),inset 0 0 0 1px #5d4533,inset 0 0 0 4px #241911}',
    '#sh-ec6 .e6-cork{background-color:#c49a6b;background-image:radial-gradient(ellipse at 22% 18%,rgba(255,226,180,.30),transparent 55%),radial-gradient(ellipse at 50% 50%,transparent 55%,rgba(60,34,14,.36)),url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22240%22 height=%22240%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%22.85%22 numOctaves=%222%22 seed=%224%22/%3E%3CfeColorMatrix values=%220 0 0 0 .30 0 0 0 0 .18 0 0 0 0 .08 3.2 0 0 0 -1.45%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/%3E%3C/svg%3E"),url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22240%22 height=%22240%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%22.7%22 numOctaves=%222%22 seed=%229%22/%3E%3CfeColorMatrix values=%220 0 0 0 1 0 0 0 0 .92 0 0 0 0 .78 3 0 0 0 -1.5%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/%3E%3C/svg%3E");background-size:100% 100%,100% 100%,240px 240px,240px 240px;background-position:0 0;box-shadow:inset 0 2px 12px rgba(0,0,0,.35)}',
    '#sh-ec6 .e6-paper,#sh-ec6 .e6-prog div,#sh-ec6 .e6-cal{background:#fbfaf6;border-radius:1px;box-shadow:0 1px 1px rgba(0,0,0,.12),3px 8px 16px rgba(30,18,8,.30);color:#2c2a27}',
    '#sh-ec6 .e6-ttl{background:#fbfaf6;color:#2c2a27;border-radius:1px;box-shadow:0 1px 1px rgba(0,0,0,.12),3px 8px 16px rgba(30,18,8,.30)}',
    '#sh-ec6 .e6-ttl b{font:400 26px/1 Georgia,"Times New Roman",serif;letter-spacing:.06em}',
    '#sh-ec6 .e6-ttl span{font-style:italic;color:#7b766d;opacity:1}',
    '#sh-ec6 .e6-prog small{color:#7b766d;opacity:1;text-transform:uppercase;letter-spacing:.08em;font-size:9px}',
    '#sh-ec6 .e6-prog b{font:400 18px/1.1 Georgia,serif}',
    '#sh-ec6 .e6-cal .e6-top{background:transparent;color:#7b766d;font-weight:600;letter-spacing:.14em;margin:4px 10px 0;border-bottom:1px solid rgba(44,42,39,.16)}',
    '#sh-ec6 .e6-cal .e6-n{font:400 50px/1 Georgia,serif;color:#2c2a27}',
    '#sh-ec6 .e6-cal .e6-u,#sh-ec6 .e6-cal .e6-d{color:#7b766d;opacity:1}',
    '#sh-ec6 .e6-chart .e6-band{height:0!important}',
    '#sh-ec6 .e6-chart .e6-sub{color:#7b766d!important;letter-spacing:.1em;font-weight:600;padding-top:8px}',
    '#sh-ec6 .e6-chart .e6-art{background-color:#f1efe9;filter:grayscale(.9) contrast(.95);border-radius:0;box-shadow:inset 0 0 0 1px rgba(44,42,39,.08)}',
    '#sh-ec6 .e6-chart h5{font-weight:400;color:#2c2a27}',
    '#sh-ec6 .e6-chart p{color:#5d5952}',
    '#sh-ec6 .e6-chart .e6-acts button{background:transparent;border-color:rgba(44,42,39,.18);color:#3a3835;border-radius:2px}',
    '#sh-ec6 .e6-b3 .e6-paper{background:#fbfaf6;background-image:repeating-linear-gradient(180deg,transparent 0 27px,rgba(44,42,39,.10) 27px 28px)}',
    '#sh-ec6 .e6-b3 h4{font-weight:400}',
    '#sh-ec6 .e6-b3 .e6-row input[type=checkbox]{accent-color:#3a3835}',
    '#sh-ec6 .e6-b3 .e6-row input[type=text]{color:#2c2a27}',
    '#sh-ec6 .e6-b3 .e6-row .e6-n{color:#7b766d}',
    '#sh-ec6 .e6-words .e6-back{background:#f1eee6;border-radius:1px;box-shadow:2px 5px 10px rgba(30,18,8,.25)}',
    '#sh-ec6 .e6-words .e6-card{background:#fbfaf6;border-radius:1px;box-shadow:0 1px 1px rgba(0,0,0,.12),3px 8px 16px rgba(30,18,8,.30)}',
    '#sh-ec6 .e6-words .e6-card .e6-w{font-weight:400;color:#2c2a27}',
    '#sh-ec6 .e6-note .e6-paper{background:#f7f4ec}',
    '#sh-ec6 .e6-note textarea{color:#3a3835}',
    '#sh-ec6 .e6-pin{width:13px;height:13px;filter:saturate(.3) brightness(.85);box-shadow:1px 3px 3px rgba(0,0,0,.4),inset -2px -2px 0 rgba(0,0,0,.25),inset 2px 2px 0 rgba(255,255,255,.35)}',
    '#sh-ec6 .e6-pp-auto .e6-paper,#sh-ec6 .e6-pp-white .e6-paper{background:#fbfaf6}',
  ].join('\n');

  var el = null, closeFn = null, editMode = false, liveTimer = 0, ctx = null, sel = null, cropMode = false, UNDO = [];
  function paperName(p) { return { auto: '原样', white: '白纸', kraft: '牛皮纸', yellow: '便利贴', blue: '淡蓝', grid: '方格' }[p || 'auto']; }
  function fixName(it) { return { auto: '图钉', red: '红钉', blue: '蓝钉', gold: '金钉', green: '绿钉', tape: '胶带', clip: '回形针', none: '不固定' }[it.pin || 'auto']; }
  function cycle(list, v) { return list[(list.indexOf(v || list[0]) + 1) % list.length]; }
  function snap() { UNDO.push(JSON.stringify({ layout: S.layout, theme: S.theme || null })); if (UNDO.length > 40) UNDO.shift(); }
  function undo() { var u = UNDO.pop(); if (!u) return false; u = JSON.parse(u); S.layout = u.layout; S.theme = u.theme; save(); return true; }
  function byId(id) { return layout().filter(function (x) { return x.id === id; })[0] || null; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function tidy() {
    var G = 2, M = 2.5, items = layout().filter(function (it) { return !it.hidden && it.id.indexOf('deco:') !== 0; })
      .sort(function (a, b) { return (Math.floor(a.y / 12) - Math.floor(b.y / 12)) || (a.x - b.x); });     // read the board in bands, left to right
    var x = M, y = M, rowH = 0;
    items.forEach(function (it) {
      if (x + it.w > 100 - M + 0.01 && x > M) { x = M; y += rowH + G; rowH = 0; }
      it.x = x; it.y = Math.min(y, 100 - it.h); it.rot = 0; x += it.w + G; rowH = Math.max(rowH, it.h);
    });
  }
  function natural() {
    var fx = ['auto', 'auto', 'red', 'blue', 'gold', 'tape', 'clip'];
    layout().forEach(function (it) {
      if (it.hidden) return;
      if (it.id.indexOf('deco:') === 0) { it.rot = it.id.indexOf('deco:tape') === 0 ? rnd(-18, 18) : rnd(-10, 10); return; }
      it.rot = it.id === 'title' ? +(rnd(-0.8, 0.8)).toFixed(1) : +(rnd(-2.6, 2.6)).toFixed(1);
      if (it.id !== 'title' && it.id !== 'progress') it.pin = fx[Math.floor(Math.random() * fx.length)];
    });
  }
  var THEMES = [
    { id: 'classic', name: '经典软木', paper: 'auto', pin: 'auto', rot: 0 },
    { id: 'journal', name: '手账风', paper: ['kraft', 'yellow', 'white', 'grid'], pin: ['tape', 'tape', 'clip', 'red'], rot: 2.2 },
    { id: 'minimal', name: '极简', paper: 'white', pin: 'none', rot: 0 }
  ];
  function theme() {
    var i = (THEMES.map(function (t) { return t.id; }).indexOf(S.theme || 'classic') + 1) % THEMES.length, T = THEMES[i]; S.theme = T.id;
    layout().forEach(function (it, k) {
      if (it.hidden || it.id.indexOf('deco:') === 0 || it.id === 'title') return;
      it.paper = Array.isArray(T.paper) ? T.paper[k % T.paper.length] : T.paper;
      if (it.id !== 'progress') it.pin = Array.isArray(T.pin) ? T.pin[(k * 3) % T.pin.length] : T.pin;
      it.rot = T.rot ? +(rnd(-T.rot, T.rot)).toFixed(1) : 0;
    });
    return T.name;
  }
  function addDeco(kind, extra) {
    var n = layout().filter(function (x) { return x.id.indexOf('deco:') === 0; }).length;                 // each new one a little apart
    var id = 'deco:' + kind + ':' + uid(), it = { id: id, x: 40 + (n % 5) * 4, y: 34 + (n % 4) * 6, w: 12, h: 5, rot: 0 };
    if (kind === 'tape') { it.w = 11; it.h = 4.5; it.rot = +(rnd(-20, 20)).toFixed(1); it.color = extra || 'sun'; }
    if (kind === 'sticker') { it.w = 6; it.h = 9; it.text = extra || '⭐'; it.rot = +(rnd(-12, 12)).toFixed(1); }
    if (kind === 'tag') { it.w = 14; it.h = 6; it.text = ''; it.rot = +(rnd(-6, 6)).toFixed(1); }
    if (kind === 'arrow') { it.w = 12; it.h = 7; it.rot = +(rnd(-15, 15)).toFixed(1); }
    layout().push(it); sel = id; return it;
  }
  var STICKERS = ['⭐', '💡', '✅', '❤️', '🍎', '🎯', '🌱', '📌', '🔥', '🌈'];
  function ensureCss() { if (document.getElementById('sh-ec6-css')) return; var st = document.createElement('style'); st.id = 'sh-ec6-css'; st.textContent = CSS; document.head.appendChild(st); }
  function tip(s) { if (!el) return; var t = el.querySelector('.e6-toast'); if (!t) { t = document.createElement('div'); t.className = 'e6-toast'; el.appendChild(t); } t.textContent = s; t.hidden = false; clearTimeout(t._t); t._t = setTimeout(function () { t.hidden = true; }, 2600); }

  function coverOf(k) { var c = k && k.cover; if (!c) return null; if (typeof c === 'string') return /^(https?:|data:)/.test(c) ? { img: c } : null; if (c.type === 'image' && c.value) return { img: c.value }; if (c.type === 'color' && c.value) return { color: c.value }; return null; }
  function chartHTML(subId) {
    var sub = SUBJECTS.filter(function (s) { return s.id === subId; })[0], h = pick(subId), b = chartsBoard();
    if (!b) return '<div class="e6-paper"><b>' + sub.glyph + ' ' + sub.name + '</b><br>没有找到 EC–6 Anchor Charts 看板<br><span class="e6-src" data-a="src-charts">选择看板</span></div>';
    if (!h) return '<div class="e6-paper"><b>' + sub.glyph + ' ' + sub.name + '</b><br>这一科的海报都掌握了 🎉</div>';
    var k = h.k, done = crossed(k.id), cv = coverOf(k), m = k.mastery || 1, op = S.opened[today()] && S.opened[today()][k.id];
    var stat = done ? '已掌握' : (op ? '今天看过' : (m > 1 ? '★' + m : '待学习'));
    var art = cv && cv.img ? ' style="background-image:url(&quot;' + esc(cv.img) + '&quot;)"' : (cv && cv.color ? ' style="background:' + esc(cv.color) + '"' : '');
    return '<div class="e6-paper"><div class="e6-band" style="background:' + sub.ink + '"></div>' +
      '<div class="e6-sub" style="color:' + sub.ink + '"><span>' + sub.glyph + ' ' + esc(sub.name) + '</span><span class="e6-st">' + stat + '</span></div>' +
      '<div class="e6-art"' + art + '>' + (cv && cv.img ? '' : sub.glyph) + '</div>' +
      '<h5 data-a="open" data-id="' + esc(k.id) + '">' + esc(k.title || '') + '</h5>' +
      '<p>' + esc(clip(k.meaning || k.titleZh || k.desc || '', 110)) + '</p>' +
      '<div class="e6-acts"><button type="button" data-a="swap" data-s="' + subId + '" title="换一张">↻ 换</button>' +
      (done ? '<button type="button" data-a="unmaster" data-id="' + esc(k.id) + '" title="撤销">↶ 撤销</button>' : '<button type="button" data-a="master" data-id="' + esc(k.id) + '" title="已经掌握，划掉">✓ 掌握</button>') +
      '</div></div>';
  }
  function pinHTML(cardId) {
    var h = findCard(cardId); if (!h) return '<div class="e6-paper"><br>这张卡片已不在看板上</div>';
    var k = h.k, sub = SUBJECTS.filter(function (s) { return s.id === subjectOf(h.c); })[0] || SUBJECTS[4], cv = coverOf(k), done = crossed(k.id);
    var art = cv && cv.img ? ' style="background-image:url(&quot;' + esc(cv.img) + '&quot;)"' : '';
    return '<div class="e6-paper"><div class="e6-band" style="background:' + sub.ink + '"></div><div class="e6-sub" style="color:' + sub.ink + '"><span>📌 ' + esc(sub.name) + '</span><span class="e6-st">' + (done ? '已掌握' : '收藏') + '</span></div>' +
      '<div class="e6-art"' + art + '>' + (cv && cv.img ? '' : sub.glyph) + '</div><h5 data-a="open" data-id="' + esc(k.id) + '">' + esc(k.title || '') + '</h5><p>' + esc(clip(k.meaning || k.desc || '', 90)) + '</p></div>';
  }
  function big3HTML() {
    var L = todoList(), rows = big3();
    return '<div class="e6-paper"><h4>Today\'s Big Three <small>' + today() + '</small></h4>' +
      rows.map(function (r) {
        var k = r.card;
        return '<div class="e6-row' + (k && k.complete ? ' e6-done' : '') + '"><span class="e6-n">' + (r.slot + 1) + '</span>' +
          '<input type="checkbox" data-a="tick" data-slot="' + r.slot + '"' + (k && k.complete ? ' checked' : '') + (k ? '' : ' disabled') + ' aria-label="完成">' +
          '<input type="text" data-a="task" data-slot="' + r.slot + '" value="' + esc(k ? k.title : '') + '" placeholder="' + (L ? '写下今天第 ' + (r.slot + 1) + ' 件重要的事' : '先选择 Kanban 里的每日清单') + '"' + (L ? '' : ' disabled') + '>' +
          (k ? '<button type="button" class="e6-un" data-a="unlink" data-slot="' + r.slot + '" title="移出今天（卡片仍在 Kanban）">✕</button>' : '') + '</div>';
      }).join('') +
      '<div class="e6-src" data-a="src-todo">' + (L ? '同步到 ' + esc(L.b.title || '') + ' › ' + esc(L.c.title || '') : '选择每日清单') + '</div></div>';
  }
  function wordsHTML() {
    var st = wordState();
    if (!st) return '<div class="e6-stack"><div class="e6-card"><div class="e6-w" style="font-size:14px">Today\'s Words</div><div class="e6-m">还没有选单词清单</div><div class="e6-src" data-a="src-words">选择 Word List</div></div></div>';
    if (!st.card) return '<div class="e6-stack"><div class="e6-card"><span class="e6-k">Today\'s Words</span><div class="e6-w">🎉</div><div class="e6-m">这份清单都认识了（' + st.total + '）</div><div class="e6-src" data-a="src-words">换一份清单</div></div></div>';
    var k = st.card;
    return '<div class="e6-stack">' + (st.left > 2 ? '<div class="e6-back" style="transform:translate(6px,6px) rotate(2deg)"></div>' : '') + (st.left > 1 ? '<div class="e6-back" style="transform:translate(3px,3px) rotate(1deg)"></div>' : '') +
      '<div class="e6-card" data-a="word" data-id="' + esc(k.id) + '"><span class="e6-k">Today\'s Words</span><span class="e6-cnt">还剩 ' + st.left + ' · 今天认识 ' + st.knownToday + '</span>' +
      '<div class="e6-w">' + esc(k.title) + '</div>' + (k.titleZh || k.meaning ? '<div class="e6-m">' + esc(clip(k.titleZh || k.meaning, 40)) + '</div>' : '') +
      '<div class="e6-hint"><span>← 认识</span><span>点开详情</span><span>换顺序 →</span></div></div></div>';
  }
  function countdownHTML() {
    var n = daysLeft(), d = S.exam.date.split('-');
    return '<div class="e6-cal" data-a="cal"><div class="e6-top">EC–6 Exam</div><div class="e6-n">' + (n >= 0 ? n : 0) + '</div><div class="e6-u">' + (n > 0 ? 'days to go' : (n === 0 ? 'today!' : 'done')) + '</div><div class="e6-d">' + esc(d[1] + '/' + d[2] + '/' + d[0]) + '</div></div>';
  }
  function progressHTML() {
    var r = big3(), done = r.filter(function (x) { return x.card && x.card.complete; }).length, have = r.filter(function (x) { return x.card; }).length;
    var day = today(), charts = 0; SUBJECTS.forEach(function (s) { var id = S.picks[day] && S.picks[day][s.id]; if (id && (crossed(id) || (S.opened[day] && S.opened[day][id]))) charts++; });
    var st = wordState();
    return '<div class="e6-prog"><div><small>Big Three</small><b>' + done + ' / ' + (have || 3) + '</b></div><div><small>Anchor Charts</small><b>' + charts + ' / 5</b></div><div><small>Words</small><b>+' + (st ? st.knownToday : 0) + '</b></div></div>';
  }
  var PINS = { red: '#c0392b', blue: '#2f6fd6', gold: '#f2c13d', green: '#2f9a5a' };
  var PAPERS = ['auto', 'white', 'kraft', 'yellow', 'blue', 'grid'], FIXES = ['auto', 'red', 'blue', 'gold', 'green', 'tape', 'clip', 'none'];
  var TAPES = { sun: 'rgba(242,193,61,.75)', sea: 'rgba(99,170,230,.72)', rose: 'rgba(240,140,187,.72)', mint: 'rgba(127,200,160,.72)' };
  function decoHTML(it) {
    var p = it.id.split(':'), kind = p[1];
    if (kind === 'tape') return '<div class="e6-dtape" style="--c:' + (TAPES[it.color] || TAPES.sun) + '"></div>';
    if (kind === 'sticker') return '<div class="e6-dsticker" style="--fs:' + Math.round(Math.min(it.w * 11, it.h * 6.8) * 0.9) + 'px">' + esc(it.text || '⭐') + '</div>';
    if (kind === 'tag') return '<div class="e6-dtag"><input type="text" data-a="tag" data-p="' + esc(it.id) + '" value="' + esc(it.text || '') + '" placeholder="写点什么…"></div>';
    if (kind === 'arrow') return '<svg class="e6-darrow" viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M4 30 C 30 6, 60 6, 88 20" fill="none" stroke="#c0392b" stroke-width="4" stroke-linecap="round"/><path d="M76 10 L 90 20 L 74 28" fill="none" stroke="#c0392b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    return '';
  }
  function fixHTML(it, def) {
    var f = it.pin && it.pin !== 'auto' ? it.pin : null;
    if (f === 'none') return '';
    if (f === 'tape') return '<i class="e6-tapeA"></i><i class="e6-tapeB"></i>';
    if (f === 'clip') return '<i class="e6-clip"></i>';
    var c = f ? PINS[f] : def; return c ? '<i class="e6-pin" style="background:' + c + '"></i>' : '';
  }
  function pieceHTML(it) {
    var id = it.id, inner = '', pinC = null;
    if (id === 'title') inner = '<div class="e6-ttl"><b>EC–6 Exam</b><span>Study Studio · ' + today() + '</span></div>';
    else if (id === 'progress') inner = progressHTML();
    else if (id === 'countdown') inner = countdownHTML();
    else if (id === 'big3') { inner = big3HTML(); pinC = '#c0392b'; }
    else if (id === 'words') inner = wordsHTML();
    else if (id === 'note') { inner = '<div class="e6-paper"><textarea data-a="note" placeholder="便签…">' + esc(S.note || '') + '</textarea></div>'; pinC = '#2f6fd6'; }
    else if (id.indexOf('chart:') === 0) { inner = chartHTML(id.slice(6)); pinC = (SUBJECTS.filter(function (s) { return 'chart:' + s.id === id; })[0] || {}).ink; }
    else if (id.indexOf('pin:') === 0) { inner = pinHTML(id.slice(4)); pinC = '#f2c13d'; }
    else if (id.indexOf('deco:') === 0) inner = decoHTML(it);
    var cls = id.indexOf('chart:') === 0 || id.indexOf('pin:') === 0 ? 'chart' : (id === 'big3' ? 'b3' : (id.indexOf('deco:') === 0 ? 'deco' : id));
    if (it.paper && it.paper !== 'auto') cls += ' pp-' + it.paper;
    if (sel === id) cls += ' sel';
    if (id.indexOf('chart:') === 0) { var h = pick(id.slice(6)); if (h && crossed(h.k.id)) cls += ' done'; if (!h) cls += ' empty'; }
    cls = ('pc ' + cls).split(' ').map(function (c) { return 'e6-' + c; }).join(' ');
    var c = it.crop || [0, 0, 0, 0], clip = (c[0] || c[1] || c[2] || c[3]) ? 'clip-path:inset(' + c[0] + '% ' + c[1] + '% ' + c[2] + '% ' + c[3] + '% round 3px);' : '';
    var vars = '--ct:' + c[0] + '%;--cr:' + c[1] + '%;--cb:' + c[2] + '%;--cl:' + c[3] + '%;';
    return '<div class="' + cls + '" data-p="' + esc(id) + '" style="left:' + it.x + '%;top:' + it.y + '%;width:' + it.w + '%;height:' + it.h + '%;transform:rotate(' + (it.rot || 0) + 'deg);' + vars + '">' +
      '<div class="e6-in" style="' + clip + '">' + inner + '</div>' + fixHTML(it, pinC) +
      '<i class="e6-rot" data-rot="1" title="拖动旋转"></i><i class="e6-crop" data-c="t"></i><i class="e6-crop" data-c="r"></i><i class="e6-crop" data-c="b"></i><i class="e6-crop" data-c="l"></i>' +
      '<i class="e6-rz" data-rz="1"></i>' + (/^(title)$/.test(id) ? '' : '<i class="e6-x" data-hide="1" title="从布告栏拿下">✕</i>') + '</div>';
  }

  function render() {
    if (!el) return;
    var cork = el.querySelector('.e6-cork'), f = document.activeElement, keepId = f && f.dataset && f.dataset.a === 'task' ? f.dataset.slot : null, caret = keepId != null ? f.selectionStart : 0;
    cork.innerHTML = layout().filter(function (it) { return !it.hidden; }).map(pieceHTML).join('');
    el.classList.toggle('e6-edit', editMode);
    el.querySelector('[data-b="edit"]').classList.toggle('e6-on', editMode);
    el.querySelector('[data-b="edit"]').textContent = editMode ? '✓ 完成排版' : '✥ 排版';
    ['add', 'reset', 'deco', 'tidy', 'natural', 'theme', 'undo'].forEach(function (b) { var x = el.querySelector('[data-b="' + b + '"]'); if (x) x.hidden = !editMode; });
    var ub = el.querySelector('[data-b="undo"]'); if (ub) ub.disabled = !UNDO.length;
    if (!editMode) { sel = null; cropMode = false; }
    el.classList.toggle('e6-cropping', editMode && cropMode && !!sel);
    var it = sel && layout().filter(function (x) { return x.id === sel && !x.hidden; })[0];
    if (editMode && it) {
      var tb = document.createElement('div'); tb.className = 'e6-tools'; tb.style.left = clamp(it.x, 0, 62) + '%'; tb.style.top = Math.max(6, it.y - 6.5) + '%';
      var deco = it.id.indexOf('deco:') === 0;
      tb.innerHTML = '<button data-tool="rotL" title="左转 3°">↺</button><button data-tool="rotR" title="右转 3°">↻</button><button data-tool="straight" title="摆正">⟂</button>' +
        (deco ? '' : '<button data-tool="crop" class="' + (cropMode ? 'e6-on' : '') + '" title="拖动黄色手柄裁剪">✂ 裁剪</button><button data-tool="uncrop" title="取消裁剪">⤢</button><button data-tool="paper" title="换纸张">纸 · ' + paperName(it.paper) + '</button>') +
        '<button data-tool="fix" title="换固定方式">' + fixName(it) + '</button>' + (it.id.indexOf('deco:tape') === 0 ? '<button data-tool="tapecolor">换色</button>' : '') +
        (it.id.indexOf('deco:sticker') === 0 ? '<button data-tool="sticker">换贴纸</button>' : '') +
        '<button data-tool="front" title="放到最上面">置顶</button><button data-tool="back" title="放到最下面">置底</button><button data-tool="dup" title="复制一份">复制</button><button data-tool="del" title="从布告栏拿下">拿下</button>';
      cork.appendChild(tb);
    }
    if (keepId != null) { var nf = cork.querySelector('[data-a="task"][data-slot="' + keepId + '"]'); if (nf) { nf.focus(); try { nf.setSelectionRange(caret, caret); } catch (e) {} } }
    paint();
  }

  /* ---------------------------------------------------------------- sheets: pick a source, pin a chart */
  function sheet(title, items, onPick, search) {
    var sh = document.createElement('div'); sh.className = 'e6-sheet';
    sh.innerHTML = '<h4>' + esc(title) + '</h4>' + (search ? '<input type="search" placeholder="搜索…">' : '') + '<ul></ul><button type="button" class="e6-tool e6-end">取消</button>';
    var ul = sh.querySelector('ul');
    function fill(q) {
      q = (q || '').toLowerCase();
      ul.innerHTML = items.filter(function (it) { return !q || (it.label + ' ' + (it.sub || '')).toLowerCase().indexOf(q) >= 0; }).slice(0, 200)
        .map(function (it, i) { return '<li><button type="button" data-i="' + items.indexOf(it) + '">' + esc(it.label) + (it.sub ? '<small>' + esc(it.sub) + '</small>' : '') + '</button></li>'; }).join('') || '<li style="padding:8px;opacity:.6">没有可选的</li>';
    }
    fill('');
    if (search) sh.querySelector('input').addEventListener('input', function () { fill(this.value); });
    sh.addEventListener('click', function (e) {
      e.stopPropagation();
      var b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('e6-end')) { sh.remove(); return; }
      var it = items[+b.dataset.i]; sh.remove(); if (it) onPick(it);
    });
    el.appendChild(sh);
  }
  function allLists() { var out = []; boards().forEach(function (b) { (b.columns || []).forEach(function (c) { out.push({ label: c.title || '(未命名)', sub: (b.title || '') + ' · ' + (c.cards || []).length + ' 张', b: b.id, c: c.id }); }); }); return out; }
  function action(a, t) {
    if (a === 'src-charts') sheet('EC–6 Anchor Charts 看板', boards().map(function (b) { return { label: b.title || '(未命名)', sub: (b.columns || []).length + ' 列', b: b.id }; }), function (it) { S.src.charts = it.b; delete S.picks[today()]; save(); render(); });
    else if (a === 'src-todo') sheet('Today\'s Big Three 同步到哪个清单？', allLists(), function (it) { S.src.todo = { b: it.b, c: it.c }; save(); render(); tip('Big Three 会写进 ' + it.label); }, true);
    else if (a === 'src-words') sheet('Today\'s Words 用哪份 Word List？', allLists(), function (it) { S.src.words = 'b:' + it.b + ':' + it.c; save(); render(); }, true);
  }
  function addPin() {
    var b = chartsBoard(), items = [];
    (b ? [b] : boards()).forEach(function (bd) { (bd.columns || []).forEach(function (c) { (c.cards || []).forEach(function (k) { items.push({ label: k.title || '', sub: c.title || '', id: k.id }); }); }); });
    sheet('贴一张 Anchor Chart', items, function (it) {
      var id = 'pin:' + it.id; if (layout().some(function (x) { return x.id === id; })) { tip('已经在布告栏上'); return; }
      layout().push({ id: id, x: 40, y: 30, w: 14, h: 34 }); save(); render(); tip('已贴上 · 可以拖到合适的位置');
    }, true);
  }

  function decoSheet() {
    var items = [{ label: '🟨 和纸胶带 · 暖黄', k: 'tape', v: 'sun' }, { label: '🟦 和纸胶带 · 海蓝', k: 'tape', v: 'sea' }, { label: '🟪 和纸胶带 · 玫瑰', k: 'tape', v: 'rose' }, { label: '🟩 和纸胶带 · 薄荷', k: 'tape', v: 'mint' },
      { label: '🏷 手写标签', k: 'tag' }, { label: '➰ 手绘箭头', k: 'arrow' }].concat(STICKERS.map(function (s) { return { label: s + ' 贴纸', k: 'sticker', v: s }; }));
    sheet('＋ 装饰', items, function (it) { snap(); addDeco(it.k, it.v); save(); render(); tip('已贴上 · 拖到想要的位置'); });
  }

  /* ---------------------------------------------------------------- interaction */
  function bind() {
    var cork = el.querySelector('.e6-cork'), drag = null, swipe = null;
    el.querySelector('.e6-bar').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; var w = b.dataset.b;
      if (w === 'close') close(null);
      else if (w === 'edit') { editMode = !editMode; render(); if (!editMode) { save(); tip('布局已保存'); } }
      else if (w === 'add') { snap(); addPin(); }
      else if (w === 'reset') { snap(); S.layout = defaultLayout(); S.theme = null; sel = null; save(); render(); tip('已恢复默认五学科布局（可撤销）'); }
      else if (w === 'undo') { if (undo()) { render(); tip('已撤销'); } }
      else if (w === 'tidy') { snap(); tidy(); save(); render(); tip('已排整齐（可撤销）'); }
      else if (w === 'natural') { snap(); natural(); save(); render(); tip('随手贴好了 · 再点一次换个样子'); }
      else if (w === 'theme') { snap(); var nm = theme(); save(); render(); tip('风格：' + nm); }
      else if (w === 'deco') decoSheet();
      else if (w === 'kanban') close({ feature: 'kanban', after: function () {} });
    });
    el.addEventListener('click', function (e) { if (e.target === el) close(null); });
    cork.addEventListener('click', function (e) {
      if (editMode) {
        var tool = e.target.closest('[data-tool]');
        if (tool && sel) { tools(tool.dataset.tool); return; }
        var hx = e.target.closest('[data-hide]'); if (hx) { takeDown(hx.closest('.e6-pc').dataset.p); return; }
        return;
      }
      var t = e.target.closest('[data-a]'); if (!t) return; var a = t.dataset.a;
      if (a === 'open') { opened(t.dataset.id); var id = t.dataset.id; close({ feature: 'kanban', after: function (w) { setTimeout(function () { try { w.MinestAI.openCard(id); } catch (er) {} }, 120); } }); }
      else if (a === 'swap') { var h = replace(t.dataset.s); render(); tip(h ? '换成：' + (h.k.title || '') : '这一科没有别的可选了'); }
      else if (a === 'master') { if (master(t.dataset.id)) { render(); tip('已划掉 · 记为已掌握（卡片星级设为 5，原卡片保留）'); } }
      else if (a === 'unmaster') { if (unmaster(t.dataset.id)) { render(); tip('已撤销，星级恢复'); } }
      else if (a === 'unlink') { unlinkTask(+t.dataset.slot); render(); }
      else if (a === 'cal') editDate(t);
      else if (/^src-/.test(a)) action(a, t);
    });
    cork.addEventListener('change', function (e) {
      var t = e.target; if (editMode) return;
      if (t.dataset.a === 'tick') { toggleTask(+t.dataset.slot); setTimeout(render, 80); }
    });
    cork.addEventListener('keydown', function (e) { var t = e.target; if (t.dataset.a === 'task' && e.key === 'Enter') { e.preventDefault(); commitTask(t); t.blur(); } e.stopPropagation(); });
    cork.addEventListener('focusout', function (e) { var t = e.target; if (t.dataset.a === 'task') commitTask(t); if (t.dataset.a === 'note') { S.note = t.value; save(); } if (t.dataset.a === 'tag') { var g = byId(t.dataset.p); if (g) { g.text = t.value; save(); paint(); } } });
    function commitTask(t) { var r = setTask(+t.dataset.slot, t.value); if (r === 'nolist') { tip('先选择 Kanban 里的每日清单'); action('src-todo'); } setTimeout(function () { if (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.a === 'task') return; render(); }, 120); }

    /* drag / resize (layout mode) and swipe (the word card) — one pointer path, decided at pointerdown */
    cork.addEventListener('pointerdown', function (e) {
      if (editMode && e.target.closest('.e6-tools')) return;
      var pc = e.target.closest('.e6-pc');
      if (editMode && !pc) { if (sel) { sel = null; cropMode = false; render(); } return; }
      if (!pc) return;
      if (editMode) {
        if (e.target.closest('[data-hide]')) return;
        var it = byId(pc.dataset.p), r = cork.getBoundingClientRect(), pr = pc.getBoundingClientRect();
        var how = e.target.closest('[data-rot]') ? 'rot' : (e.target.closest('[data-c]') ? 'crop' : (e.target.closest('[data-rz]') ? 'rz' : 'move'));
        if (sel !== it.id) { sel = it.id; how = 'move'; cropMode = false; }
        drag = { it: it, pc: pc, how: how, side: how === 'crop' ? e.target.closest('[data-c]').dataset.c : null, sx: e.clientX, sy: e.clientY, x: it.x, y: it.y, w: it.w, h: it.h, W: r.width, H: r.height,
          cx: pr.left + pr.width / 2, cy: pr.top + pr.height / 2, rot0: it.rot || 0, crop0: (it.crop || [0, 0, 0, 0]).slice(), moved: false };
        drag.a0 = Math.atan2(e.clientY - drag.cy, e.clientX - drag.cx);
        [].forEach.call(cork.querySelectorAll('.e6-sel'), function (x) { if (x !== pc) x.classList.remove('e6-sel'); }); pc.classList.add('e6-sel');
        try { cork.setPointerCapture(e.pointerId); } catch (er) {} e.preventDefault(); return;
      }
      var card = e.target.closest('[data-a="word"]');
      if (card) { swipe = { card: card, sx: e.clientX, sy: e.clientY, dx: 0 }; try { card.setPointerCapture(e.pointerId); } catch (er) {} }
    });
    cork.addEventListener('pointermove', function (e) {
      if (drag) {
        var dx = (e.clientX - drag.sx) / drag.W * 100, dy = (e.clientY - drag.sy) / drag.H * 100, it = drag.it;
        if (!drag.moved) { if (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) < 4) return; drag.moved = true; snap(); var tb = el.querySelector('.e6-tools'); if (tb) tb.remove(); }
        if (drag.how === 'rz') { it.w = clamp(drag.w + dx, 3, 100 - it.x); it.h = clamp(drag.h + dy, 3, 100 - it.y); }
        else if (drag.how === 'rot') {
          var a = Math.atan2(e.clientY - drag.cy, e.clientX - drag.cx), deg = drag.rot0 + (a - drag.a0) * 180 / Math.PI;
          deg = ((deg + 540) % 360) - 180; [0, 90, -90, 180, -180].forEach(function (q) { if (Math.abs(deg - q) < 2.5) deg = q; });
          it.rot = +deg.toFixed(1); drag.pc.style.transform = 'rotate(' + it.rot + 'deg)'; return;
        }
        else if (drag.how === 'crop') {
          var c = drag.crop0.slice(), px = dx / drag.w * 100, py = dy / drag.h * 100;
          if (drag.side === 't') c[0] = clamp(drag.crop0[0] + py, 0, 90 - c[2]); if (drag.side === 'b') c[2] = clamp(drag.crop0[2] - py, 0, 90 - c[0]);
          if (drag.side === 'l') c[3] = clamp(drag.crop0[3] + px, 0, 90 - c[1]); if (drag.side === 'r') c[1] = clamp(drag.crop0[1] - px, 0, 90 - c[3]);
          it.crop = c.map(function (v) { return +v.toFixed(1); }); var inn = drag.pc.querySelector('.e6-in');
          inn.style.clipPath = 'inset(' + it.crop[0] + '% ' + it.crop[1] + '% ' + it.crop[2] + '% ' + it.crop[3] + '% round 3px)';
          ['t', 'r', 'b', 'l'].forEach(function (k, i) { drag.pc.style.setProperty('--c' + k, it.crop[i] + '%'); }); return;
        }
        else {
          var nx = clamp(drag.x + dx, 0, 100 - it.w), ny = clamp(drag.y + dy, 0, 100 - it.h), gx = null, gy = null, bx = 0.9, by = 0.9;
          layout().forEach(function (o) {
            if (o === it || o.hidden) return;
            [o.x, o.x + o.w, o.x + o.w / 2].forEach(function (v, qi) { [nx, nx + it.w, nx + it.w / 2].forEach(function (m, mi) { if ((qi === 2) !== (mi === 2)) return; var d = v - m; if (Math.abs(d) < bx) { bx = Math.abs(d); gx = { v: v, d: d }; } }); });
            [o.y, o.y + o.h, o.y + o.h / 2].forEach(function (v, qi) { [ny, ny + it.h, ny + it.h / 2].forEach(function (m, mi) { if ((qi === 2) !== (mi === 2)) return; var d = v - m; if (Math.abs(d) < by) { by = Math.abs(d); gy = { v: v, d: d }; } }); });
          });
          if (gx) nx += gx.d; else nx = Math.round(nx * 2) / 2; if (gy) ny += gy.d; else ny = Math.round(ny * 2) / 2;
          it.x = clamp(nx, 0, 100 - it.w); it.y = clamp(ny, 0, 100 - it.h);
          guides(gx && gx.v, gy && gy.v);
        }
        drag.pc.style.left = it.x + '%'; drag.pc.style.top = it.y + '%'; drag.pc.style.width = it.w + '%'; drag.pc.style.height = it.h + '%';
        return;
      }
      if (swipe) { swipe.dx = e.clientX - swipe.sx; swipe.card.style.transition = 'none'; swipe.card.style.transform = 'translateX(' + swipe.dx + 'px) rotate(' + (swipe.dx / 25) + 'deg)'; }
    });
    function up(e) {
      if (drag) { var was = drag.moved; drag = null; guides(null, null); if (was) save(); render(); return; }
      if (!swipe) return;
      var s = swipe; swipe = null; s.card.style.transition = '';
      if (e.type === 'pointercancel') { s.card.style.transform = ''; return; }
      if (s.dx < -70) { s.card.style.transform = 'translateX(-140%) rotate(-12deg)'; s.card.style.opacity = '0'; setTimeout(function () { wordKnown(); render(); tip('Known ✓ 已记为认识'); }, 220); }
      else if (s.dx > 70) { s.card.style.transform = 'translateX(140%) rotate(12deg)'; s.card.style.opacity = '0'; setTimeout(function () { wordLater(); render(); }, 220); }
      else if (Math.abs(s.dx) < 6) { s.card.style.transform = ''; var id = s.card.dataset.id; close({ feature: 'kanban', after: function (w) { setTimeout(function () { try { w.MinestAI.openCard(id); } catch (er) {} }, 120); } }); }
      else s.card.style.transform = '';
    }
    cork.addEventListener('pointerup', up); cork.addEventListener('pointercancel', up);
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !/INPUT|TEXTAREA/.test(e.target.tagName)) close(null);
      else if (!/INPUT|TEXTAREA/.test(e.target.tagName) && !editMode) { if (e.key === 'ArrowLeft') { wordKnown(); render(); } else if (e.key === 'ArrowRight') { wordLater(); render(); } }
      e.stopPropagation();
    });
  }
  function guides(vx, vy) {
    if (!el) return; var cork = el.querySelector('.e6-cork');
    [].forEach.call(cork.querySelectorAll('.e6-guide'), function (g) { g.remove(); });
    if (vx != null) { var a = document.createElement('i'); a.className = 'e6-guide'; a.style.cssText = 'left:' + vx + '%;top:0;bottom:0;width:1px'; cork.appendChild(a); }
    if (vy != null) { var b = document.createElement('i'); b.className = 'e6-guide'; b.style.cssText = 'top:' + vy + '%;left:0;right:0;height:1px'; cork.appendChild(b); }
  }
  function takeDown(pid) {
    var it = byId(pid); if (!it) return; snap();
    if (pid.indexOf('pin:') === 0 || pid.indexOf('deco:') === 0) S.layout = layout().filter(function (x) { return x.id !== pid; }); else it.hidden = true;
    if (sel === pid) sel = null; save(); render(); tip('已拿下 · ↶ 撤销 或「恢复默认」可以放回');
  }
  function tools(t) {
    var it = byId(sel); if (!it) return;
    if (t === 'crop') { cropMode = !cropMode; render(); if (cropMode) tip('拖动四边的黄色手柄裁剪'); return; }
    if (t === 'del') { takeDown(sel); return; }
    snap();
    if (t === 'rotL') it.rot = +((it.rot || 0) - 3).toFixed(1);
    else if (t === 'rotR') it.rot = +((it.rot || 0) + 3).toFixed(1);
    else if (t === 'straight') it.rot = 0;
    else if (t === 'uncrop') { it.crop = [0, 0, 0, 0]; cropMode = false; }
    else if (t === 'paper') it.paper = cycle(PAPERS, it.paper);
    else if (t === 'fix') it.pin = cycle(FIXES, it.pin);
    else if (t === 'tapecolor') it.color = cycle(Object.keys(TAPES), it.color);
    else if (t === 'sticker') it.text = cycle(STICKERS, it.text);
    else if (t === 'front') { var L = layout(); L.splice(L.indexOf(it), 1); L.push(it); }
    else if (t === 'back') { var L2 = layout(); L2.splice(L2.indexOf(it), 1); L2.unshift(it); }
    else if (t === 'dup') {
      if (it.id.indexOf('deco:') !== 0) { tip('布告栏上的内容只贴一份；装饰可以复制'); UNDO.pop(); return; }
      var c = JSON.parse(JSON.stringify(it)); c.id = it.id.replace(/:[^:]+$/, ':' + uid()); c.x = Math.min(100 - c.w, c.x + 3); c.y = Math.min(100 - c.h, c.y + 3); layout().push(c); sel = c.id;
    }
    save(); render();
  }
  function editDate(t) {
    if (t.querySelector('input')) return;
    var inp = document.createElement('input'); inp.type = 'date'; inp.value = S.exam.date; t.appendChild(inp); inp.focus();
    try { inp.showPicker && inp.showPicker(); } catch (e) {}
    inp.addEventListener('click', function (e) { e.stopPropagation(); });
    inp.addEventListener('change', function () { if (/^\d{4}-\d\d-\d\d$/.test(inp.value)) { S.exam.date = inp.value; save(); tip('考试日期：' + inp.value); } render(); });
    inp.addEventListener('blur', function () { setTimeout(render, 150); });
  }

  /* ---------------------------------------------------------------- open / close (the room's panel contract) */
  function open(c) {
    ctx = c || {}; ensureCss(); editMode = false;
    return new Promise(function (resolve) {
      el = document.createElement('div'); el.id = 'sh-ec6'; el.tabIndex = -1;
      el.innerHTML = '<div class="e6-fit"><div class="e6-frame"><div class="e6-bar"><button type="button" data-b="undo" hidden title="撤销上一步">↶ 撤销</button><button type="button" data-b="add" hidden>＋ 贴一张</button><button type="button" data-b="deco" hidden>＋ 装饰</button><button type="button" data-b="tidy" hidden title="排成整齐的行">✨ 自动整理</button><button type="button" data-b="natural" hidden title="像真实布告栏那样随手贴">🍃 随手贴</button><button type="button" data-b="theme" hidden title="换整体风格">🎨 风格</button><button type="button" data-b="reset" hidden>恢复默认</button><button type="button" data-b="edit">✥ 排版</button><button type="button" data-b="kanban">Kanban</button><button type="button" data-b="close">回到房间</button></div><div class="e6-cork"></div></div></div>';
      (ctx.container || document.body).appendChild(el);
      closeFn = resolve; bind(); fit(); root.addEventListener('resize', fit);
      var go = function () { render(); requestAnimationFrame(function () { el && el.classList.add('e6-on'); try { el.focus(); } catch (e) {} }); };
      if (ctx.host) { el.querySelector('.e6-cork').innerHTML = '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#3a2a1a;font-weight:600">正在读取 Minest…</div>'; el.classList.add('e6-on'); ctx.host().then(function (w) { if (w) HW = function () { return w; }; go(); }); }
      else go();
      clearInterval(liveTimer); var day = today();
      liveTimer = setInterval(function () { if (today() !== day) { day = today(); render(); } }, 30000);       // midnight: a new day, a new count
    });
  }
  /* the board is drawn at 1100 × 680 and scaled to the screen; below 0.6 it keeps that size and scrolls */
  function fit() {
    if (!el) return;
    var aw = el.clientWidth - 24, ah = el.clientHeight - 24, s = Math.min(aw / 1100, (ah - 36) / 680), small = s < 0.6;
    s = Math.max(s, 0.6);
    var fr = el.querySelector('.e6-frame'), f = el.querySelector('.e6-fit');
    fr.style.transform = 'scale(' + s + ')'; f.style.width = Math.round(1100 * s) + 'px'; f.style.height = Math.round(680 * s) + 'px';
    f.style.marginTop = Math.round(36 * s) + 'px'; el.classList.toggle('e6-scroll', small);
  }
  function close(result) {
    if (!el) return; clearInterval(liveTimer); root.removeEventListener('resize', fit);
    var a = document.activeElement; if (a && a.dataset && a.dataset.a === 'task') a.blur();
    var e0 = el; el = null; e0.classList.remove('e6-on'); setTimeout(function () { e0.remove(); }, 280);
    save(); paint(); var f = closeFn; closeFn = null; if (f) f(result || null);
  }

  /* ================================================================ the 3D picture (canvas texture on the cork) */
  var CW = 1536, CH = 1024, canvas = null, tex = null, plane = null;
  function wrap(g, text, x, y, w, lh, maxLines) {
    var words = String(text || '').split(/(\s+)/), line = '', n = 0, out = [];
    if (/[㐀-鿿]/.test(text)) words = String(text).split('');
    for (var i = 0; i < words.length; i++) { var t = line + words[i]; if (g.measureText(t).width > w && line) { out.push(line); line = words[i].replace(/^\s+/, ''); } else line = t; }
    out.push(line);
    out.slice(0, maxLines).forEach(function (l, i) { if (i === maxLines - 1 && out.length > maxLines) l = l.replace(/.{0,2}$/, '…'); g.fillText(l.trim(), x, y + i * lh); n++; });
    return n;
  }
  /* studio look: a pushpin and a black binder clip, as they sit on cork */
  var INK = '#2c2a27', LEAD = '#7b766d', MUTED = ['#3b3936', '#b8925a', '#e7e1d4', '#7c3b2e', '#55626b'];
  function hashOf(t) { var h = 7; t = String(t || ''); for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return Math.abs(h); }
  function pushpin(g, cx, cy, col) {
    g.save(); g.fillStyle = 'rgba(20,12,4,.35)'; g.beginPath(); g.ellipse(cx + 6, cy + 7, 10, 6, 0.5, 0, 6.3); g.fill();
    var gr = g.createRadialGradient(cx - 3, cy - 4, 1, cx, cy, 11); gr.addColorStop(0, 'rgba(255,255,255,.75)'); gr.addColorStop(0.25, col); gr.addColorStop(1, 'rgba(0,0,0,.55)');
    g.fillStyle = col; g.beginPath(); g.arc(cx, cy, 10, 0, 6.3); g.fill(); g.fillStyle = gr; g.globalAlpha = .55; g.fill(); g.restore();
  }
  function binder(g, cx, top, s) {
    s = s || 1; var w = 46 * s, h = 22 * s;
    g.save(); g.translate(cx, top);
    g.fillStyle = 'rgba(20,12,4,.32)'; g.fillRect(-w / 2 + 5, 6, w, h);                         // its shadow on the sheet
    g.strokeStyle = '#b9bcc0'; g.lineWidth = 3 * s; g.lineCap = 'round';                           // the steel handles, folded back
    g.beginPath(); g.moveTo(-w * 0.32, 2); g.lineTo(-w * 0.26, -20 * s); g.lineTo(w * 0.26, -20 * s); g.lineTo(w * 0.32, 2); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-w * 0.26, -21 * s); g.lineTo(w * 0.26, -21 * s); g.stroke();
    var gr = g.createLinearGradient(0, -2, 0, h); gr.addColorStop(0, '#3a3a3c'); gr.addColorStop(0.45, '#151516'); gr.addColorStop(1, '#0b0b0c');
    g.fillStyle = gr; g.beginPath(); g.moveTo(-w / 2, h); g.lineTo(-w / 2 + 5 * s, -2); g.lineTo(w / 2 - 5 * s, -2); g.lineTo(w / 2, h); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(-w / 2 + 6 * s, 0, w - 12 * s, 2);
    g.restore();
  }
  function grain(g, x, y, w, h, seed) {                                                         // a sheet is never flat white
    var r = SpatialVoxel.rng(seed || 3), n = Math.round(w * h / 260);
    for (var i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? 'rgba(120,110,95,.05)' : 'rgba(255,255,255,.35)'; g.fillRect(x + r() * w, y + r() * h, 2, 2); }
    var sh = g.createLinearGradient(x, y, x + w, y + h); sh.addColorStop(0, 'rgba(255,255,255,.18)'); sh.addColorStop(0.7, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(60,45,25,.07)');
    g.fillStyle = sh; g.fillRect(x, y, w, h);
  }
  var CUR = null, PAPERC = { white: '#fbfaf6', kraft: '#d8bd8f', yellow: '#fff2a0', blue: '#dcecfb', grid: '#fffdf8' };
  function paper(g, x, y, w, h, col, pin) {
    if (CUR && CUR.paper && PAPERC[CUR.paper]) col = PAPERC[CUR.paper];
    if (CUR && CUR.pin && CUR.pin !== 'auto') pin = null;              // the chosen fixing is drawn after the piece
    g.save(); g.shadowColor = 'rgba(30,18,8,.42)'; g.shadowBlur = 22; g.shadowOffsetX = 4; g.shadowOffsetY = 10; g.fillStyle = col || '#fbfaf6'; g.fillRect(x, y, w, h); g.restore();
    grain(g, x, y, w, h, (x * 7 + y) | 0);
    if (pin === 'clip') binder(g, x + w / 2, y + 2, Math.max(0.8, Math.min(1.3, w / 260)));
    else if (pin) pushpin(g, x + w / 2, y + 12, MUTED[hashOf(pin + x) % MUTED.length]);
  }
  function paint() {
    if (!canvas) return;
    var g = canvas.getContext('2d'), r = SpatialVoxel.rng(7);
    g.fillStyle = '#c49a6b'; g.fillRect(0, 0, CW, CH);
    var CORK = ['rgba(92,58,28,.30)', 'rgba(120,80,42,.26)', 'rgba(255,234,200,.30)', 'rgba(70,42,18,.22)', 'rgba(214,170,118,.45)'];
    for (var i = 0; i < 52000; i++) { g.fillStyle = CORK[(r() * 5) | 0]; var sz = r() < 0.9 ? 1.5 + r() * 1.5 : 3 + r() * 3; g.fillRect(r() * CW, r() * CH, sz, sz * (0.6 + r() * 0.8)); }
    var lamp = g.createRadialGradient(CW * 0.24, CH * 0.12, 30, CW * 0.3, CH * 0.2, CW * 0.8); lamp.addColorStop(0, 'rgba(255,224,170,.30)'); lamp.addColorStop(1, 'rgba(255,224,170,0)'); g.fillStyle = lamp; g.fillRect(0, 0, CW, CH);
    var vg = g.createRadialGradient(CW / 2, CH / 2, CH * 0.45, CW / 2, CH / 2, CW * 0.72); vg.addColorStop(0, 'rgba(50,28,10,0)'); vg.addColorStop(1, 'rgba(50,28,10,.42)'); g.fillStyle = vg; g.fillRect(0, 0, CW, CH);
    var serif = 'Georgia, "Times New Roman", serif', sans = '-apple-system, "PingFang SC", sans-serif';
    layout().filter(function (it) { return !it.hidden; }).forEach(function (it) {
      var x = it.x / 100 * CW, y = it.y / 100 * CH, w = it.w / 100 * CW, h = it.h / 100 * CH, id = it.id;
      CUR = it; g.save();
      /* the piece as it hangs: turned about its centre, cropped */
      var tilt = it.rot || (id.indexOf('deco:') === 0 ? 0 : ((hashOf(id) % 25) - 12) / (id === 'title' ? 30 : 6)); it._tilt = tilt;
      if (tilt) { g.translate(x + w / 2, y + h / 2); g.rotate(tilt * Math.PI / 180); g.translate(-(x + w / 2), -(y + h / 2)); }
      var cr = it.crop; if (cr && (cr[0] || cr[1] || cr[2] || cr[3])) { g.beginPath(); g.rect(x + w * cr[3] / 100, y + h * cr[0] / 100, w * (1 - (cr[1] + cr[3]) / 100), h * (1 - (cr[0] + cr[2]) / 100)); g.clip(); }
      try {
        if (id.indexOf('deco:') === 0) paintDeco(g, it, x, y, w, h);
        else if (id === 'title') { paper(g, x, y, w, h, '#fbfaf6'); g.fillStyle = INK; g.font = '400 ' + Math.round(h * 0.44) + 'px ' + serif; g.textBaseline = 'middle'; g.fillText('EC–6 Exam', x + 26, y + h / 2 + 2); g.textBaseline = 'alphabetic'; g.font = 'italic 400 ' + Math.round(h * 0.22) + 'px ' + serif; g.fillStyle = LEAD; g.fillText('Study Studio', x + w * 0.64, y + h * 0.6); g.strokeStyle = 'rgba(44,42,39,.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 26, y + h * 0.8); g.lineTo(x + w * 0.56, y + h * 0.8); g.stroke(); binder(g, x + w * 0.86, y + 2, 0.9); }
        else if (id === 'countdown') {
          paper(g, x, y, w, h, '#fbfaf6', 'k'); g.fillStyle = LEAD; g.font = '600 ' + Math.round(h * 0.075) + 'px ' + sans; g.textAlign = 'center'; g.fillText('E C – 6   E X A M', x + w / 2, y + h * 0.2);
          g.strokeStyle = 'rgba(44,42,39,.18)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + w * 0.2, y + h * 0.26); g.lineTo(x + w * 0.8, y + h * 0.26); g.stroke();
          var n = Math.max(0, daysLeft()); g.fillStyle = INK; g.font = '400 ' + Math.round(h * 0.42) + 'px ' + serif; g.fillText(String(n), x + w / 2, y + h * 0.68);
          g.font = '500 ' + Math.round(h * 0.08) + 'px ' + sans; g.fillStyle = LEAD; g.fillText('days · ' + S.exam.date, x + w / 2, y + h * 0.88); g.textAlign = 'left';
        }
        else if (id === 'progress') {
          var rr = big3(), dn = rr.filter(function (q) { return q.card && q.card.complete; }).length, hv = rr.filter(function (q) { return q.card; }).length;
          var labels = [['BIG THREE', dn + '/' + (hv || 3)], ['CHARTS', chartsDone() + '/5'], ['WORDS', '+' + ((wordState() || {}).knownToday || 0)]];
          labels.forEach(function (lb, j) { var bx = x + j * (w / 3) + 4, bw = w / 3 - 8; paper(g, bx, y, bw, h); g.fillStyle = LEAD; g.font = '600 ' + Math.round(h * 0.17) + 'px ' + sans; g.fillText(lb[0], bx + 12, y + h * 0.36); g.fillStyle = INK; g.font = '400 ' + Math.round(h * 0.38) + 'px ' + serif; g.fillText(lb[1], bx + 10, y + h * 0.8); });
        }
        else if (id.indexOf('chart:') === 0 || id.indexOf('pin:') === 0) {
          var sub, hk;
          if (id.indexOf('chart:') === 0) { sub = SUBJECTS.filter(function (s) { return 'chart:' + s.id === id; })[0]; hk = pick(sub.id); }
          else { hk = findCard(id.slice(4)); sub = hk ? (SUBJECTS.filter(function (s) { return s.id === subjectOf(hk.c); })[0] || SUBJECTS[4]) : SUBJECTS[4]; }
          paper(g, x, y, w, h, '#fbfaf6', (hashOf(id) % 2) ? 'clip' : sub.ink); g.fillStyle = LEAD;
          g.font = '600 ' + Math.round(w * 0.06) + 'px ' + sans; g.fillText(sub.name.toUpperCase().split('').join(String.fromCharCode(8202)), x + 12, y + 40);
          g.fillStyle = '#f1efe9'; g.fillRect(x + 12, y + 50, w - 24, h * 0.3); g.strokeStyle = 'rgba(44,42,39,.10)'; g.lineWidth = 1; g.strokeRect(x + 12.5, y + 50.5, w - 25, h * 0.3 - 1);
          g.save(); try { g.filter = 'grayscale(1) contrast(1.1)'; } catch (eF) {} g.globalAlpha = .8; g.font = Math.round(h * 0.14) + 'px ' + sans; g.textAlign = 'center'; g.fillText(sub.glyph, x + w / 2, y + 50 + h * 0.21); g.restore(); g.textAlign = 'left';
          if (hk) {
            var done = crossed(hk.k.id); g.fillStyle = INK; g.font = '400 ' + Math.round(w * 0.085) + 'px ' + serif;
            var ty = y + 60 + h * 0.3 + w * 0.08, nl = wrap(g, hk.k.title || '', x + 10, ty, w - 20, w * 0.1, 3);
            g.fillStyle = '#5d5952'; g.font = '400 ' + Math.round(w * 0.058) + 'px ' + sans; wrap(g, clip(hk.k.meaning || hk.k.desc || '', 90), x + 10, ty + nl * w * 0.1 + 8, w - 20, w * 0.075, 3);
            if (done) { g.strokeStyle = 'rgba(44,42,39,.75)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 8, ty - w * 0.03); g.lineTo(x + w - 8, ty + w * 0.05); g.stroke(); }
          } else { g.fillStyle = LEAD; g.font = '400 ' + Math.round(w * 0.065) + 'px ' + sans; wrap(g, chartsBoard() ? '都掌握了' : '未找到 Anchor Charts', x + 10, y + h * 0.55, w - 20, w * 0.08, 2); }
        }
        else if (id === 'big3') {
          paper(g, x, y, w, h, '#fbfaf6', 'clip'); g.strokeStyle = 'rgba(44,42,39,.10)'; g.lineWidth = 1.5;
          for (var ly = y + h * 0.3; ly < y + h - 6; ly += h * 0.22) { g.beginPath(); g.moveTo(x + 8, ly + 6); g.lineTo(x + w - 8, ly + 6); g.stroke(); }
          g.fillStyle = INK; g.font = 'italic 400 ' + Math.round(h * 0.13) + 'px ' + serif; g.fillText("Today's Big Three", x + 18, y + h * 0.2);
          big3().forEach(function (q, j) {
            var by = y + h * (0.38 + j * 0.22); g.strokeStyle = 'rgba(44,42,39,.7)'; g.lineWidth = 2; g.strokeRect(x + 18, by - h * 0.09, h * 0.1, h * 0.1);
            if (q.card && q.card.complete) { g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 20, by - h * 0.04); g.lineTo(x + 18 + h * 0.04, by); g.lineTo(x + 18 + h * 0.12, by - h * 0.12); g.stroke(); }
            g.fillStyle = q.card ? '#3a3835' : 'rgba(44,42,39,.3)'; g.font = '500 ' + Math.round(h * 0.11) + 'px "Bradley Hand","Kaiti SC",cursive';
            var tx = x + 30 + h * 0.12, txt = q.card ? q.card.title : '— ' + (j + 1) + ' —'; wrap(g, txt, tx, by, w - (tx - x) - 14, h * 0.12, 1);
            if (q.card && q.card.complete) { var tw = Math.min(g.measureText(txt).width, w - (tx - x) - 14); g.strokeStyle = 'rgba(44,42,39,.7)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(tx, by - h * 0.035); g.lineTo(tx + tw, by - h * 0.035); g.stroke(); }
          });
        }
        else if (id === 'words') {
          var st = wordState(); g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(0.05); paper(g, -w / 2 + 6, -h / 2 + 4, w, h, '#efece4'); g.rotate(-0.09); paper(g, -w / 2 + 2, -h / 2 + 2, w, h, '#f5f3ed'); g.restore(); paper(g, x, y, w, h, '#fbfaf6', 'k');
          g.textAlign = 'center'; g.fillStyle = LEAD; g.font = '600 ' + Math.round(w * 0.05) + 'px ' + sans; g.fillText("TODAY'S WORDS", x + w / 2, y + h * 0.12);
          g.fillStyle = INK; g.font = '400 ' + Math.round(w * 0.12) + 'px ' + serif;
          wrap(g, st && st.card ? st.card.title : (st ? '🎉' : 'Word List'), x + w / 2, y + h * 0.5, w - 24, w * 0.13, 2);
          if (st) { g.fillStyle = LEAD; g.font = '500 ' + Math.round(w * 0.05) + 'px ' + sans; g.fillText(st.left + ' left', x + w / 2, y + h * 0.9); }
          g.textAlign = 'left';
        }
        else if (id === 'note') { paper(g, x, y, w, h, '#f7f4ec', 'n'); g.fillStyle = '#3a3835'; g.font = '500 ' + Math.round(h * 0.09) + 'px "Bradley Hand",cursive'; wrap(g, S.note || '', x + 14, y + h * 0.2, w - 28, h * 0.11, 6); }
      } catch (e) {}
      g.restore(); g.save();
      if (it._tilt) { g.translate(x + w / 2, y + h / 2); g.rotate(it._tilt * Math.PI / 180); g.translate(-(x + w / 2), -(y + h / 2)); }
      if (false) { g.translate(x + w / 2, y + h / 2); g.rotate(it.rot * Math.PI / 180); g.translate(-(x + w / 2), -(y + h / 2)); }
      try { if (id.indexOf('deco:') !== 0) paintFix(g, it, x, y, w, h); } catch (e2) {}
      g.restore(); CUR = null;
    });
    if (tex) tex.needsUpdate = true;
  }
  function paintFix(g, it, x, y, w, h) {
    var f = it.pin; if (!f || f === 'auto' || f === 'none') return;
    if (f === 'tape') { g.fillStyle = 'rgba(242,193,61,.72)'; [[x - 6, -0.55], [x + w - 40, 0.55]].forEach(function (q) { g.save(); g.translate(q[0] + 23, y + 2); g.rotate(q[1]); g.fillRect(-26, -9, 52, 18); g.restore(); }); return; }
    if (f === 'clip') { binder(g, x + w / 2, y + 2, Math.max(0.8, Math.min(1.3, w / 260))); return; }
    var c = PINS[f]; if (!c) return; pushpin(g, x + w / 2, y + 12, { red: '#7c3b2e', blue: '#55626b', gold: '#b8925a', green: '#5d6b55' }[f] || c);
  }
  function paintDeco(g, it, x, y, w, h) {
    var kind = it.id.split(':')[1];
    if (kind === 'tape') { g.fillStyle = TAPES[it.color] || TAPES.sun; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,.25)'; for (var i = 0; i < w; i += 14) g.fillRect(x + i, y, 6, h); }
    else if (kind === 'sticker') { g.font = Math.round(Math.min(w, h) * 0.85) + 'px "Apple Color Emoji","Segoe UI Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(it.text || '⭐', x + w / 2, y + h / 2); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; }
    else if (kind === 'tag') { g.fillStyle = '#d8bd8f'; g.fillRect(x, y, w, h); g.fillStyle = '#6b4428'; g.beginPath(); g.arc(x + 12, y + h / 2, 5, 0, 6.3); g.fill(); g.fillStyle = '#2b2218'; g.font = '600 ' + Math.round(h * 0.42) + 'px "Bradley Hand","Kaiti SC",cursive'; g.textBaseline = 'middle'; g.fillText(it.text || '', x + 24, y + h / 2); g.textBaseline = 'alphabetic'; }
    else if (kind === 'arrow') { g.strokeStyle = 'rgba(44,42,39,.8)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + w * 0.04, y + h * 0.75); g.bezierCurveTo(x + w * 0.3, y + h * 0.15, x + w * 0.6, y + h * 0.15, x + w * 0.88, y + h * 0.5); g.stroke();
      g.beginPath(); g.moveTo(x + w * 0.76, y + h * 0.25); g.lineTo(x + w * 0.9, y + h * 0.5); g.lineTo(x + w * 0.74, y + h * 0.7); g.stroke(); }
  }
  function chartsDone() { var day = today(), n = 0; SUBJECTS.forEach(function (s) { var id = S.picks[day] && S.picks[day][s.id]; if (id && (crossed(id) || (S.opened[day] && S.opened[day][id]))) n++; }); return n; }

  /* the room's bulletin board object becomes the EC–6 board: bigger, the live picture on its cork, a panel instead of a feature */
  function attach(o, hostGetter) {
    if (hostGetter) HW = hostGetter;
    if (!canvas) { canvas = document.createElement('canvas'); canvas.width = CW; canvas.height = CH; }
    tex = new THREE.CanvasTexture(canvas); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8;
    plane = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 1.02), new THREE.MeshLambertMaterial({ map: tex }));
    /* the old placeholder cards and header bars would show through: only the frame + cork (the widest mesh) and the hit box stay */
    var frameMesh = null, wmax = 0;
    o.group.children.forEach(function (c) { if (!c.isMesh || c === o.hit || !c.geometry) return; c.geometry.computeBoundingBox(); var bb = c.geometry.boundingBox, w = bb.max.x - bb.min.x; if (w > wmax) { wmax = w; frameMesh = c; } });
    o.group.children.forEach(function (c) { if (c.isMesh && c !== o.hit && c !== frameMesh) c.visible = false; });
    plane.position.set(0, 0, 0.05); plane.receiveShadow = true; o.group.add(plane);
    o.group.scale.setScalar(1.3);
    o.name = 'EC–6 布告栏'; o.en = 'EC–6 bulletin board'; o.feature = 'ec6board';
    o.label = [0, 0.7, 0.05];
    o.panel = open;
    /* the close-up: straight in front of the board, ~1.9 m away, so the whole board fills the view */
    o.baseScale = 1.3;                                       // the room's hover easing keeps this size
    o.set = function () {};
    o.afterBuild = (function (prev) { return function () {
      if (prev) prev();
      var c = new THREE.Vector3(), nrm = new THREE.Vector3(0, 0, 1).applyQuaternion(o.group.getWorldQuaternion(new THREE.Quaternion()));
      o.group.getWorldPosition(c);
      o.focus = { pos: [c.x + nrm.x * 2.6, c.y + 0.02, c.z + nrm.z * 2.6], look: [c.x, c.y, c.z] };
      o.labelAt = new THREE.Vector3(o.label[0], o.label[1], o.label[2]).applyMatrix4(o.group.matrixWorld);
    }; })(o.afterBuild);
    paint();
    return o;
  }
  /* repaint the 3D picture now and then (Kanban edits made elsewhere show up on the cork) */
  setInterval(function () { if (canvas && !el && !document.hidden) paint(); }, 20000);
  root.addEventListener('spatialhome:host', function () { setTimeout(paint, 200); });

  root.SpatialEC6 = {
    attach: attach, open: open, paint: paint, version: '1.0',
    _: { S: function () { return S; }, pick: pick, big3: big3, wordState: wordState, wordKnown: wordKnown, wordLater: wordLater, todoList: todoList, chartsBoard: chartsBoard, daysLeft: daysLeft, setHost: function (f) { HW = f; } }
  };
})(window);

/* Minest · Spatial Home — Mochi and the EC–6 day (Living Objects, Phase 3).
   Mochi on the desk follows the day you already have. Every step is read from data that exists; nothing is made up:
     1 Morning Drive        GPT Study (minest.gptstudy.v1): a card was shown today (seenAt) — CarPlay, the phone or the widget
     2 ChatGPT report       GPT Study: a word got a mark from a pasted MINEST REPORT today (gptAt)
     3 Today's Big Three    the EC–6 board: today's three cards in your Kanban list, how many are complete
     4 Typing Worlds        Minest Knowledge (minest.knowledge.v1): a Typing Worlds entry saved today
                            ('typingworlds:entry:*', or the Type Workshop's 'mtw:item:*' where that build has it)
     5 Anchor Charts        the EC–6 board: today's five charts opened or crossed off
   How Mochi reminds you — gently:
     · no pop-ups, no sound, no timers on the screen: Mochi's own label in the room says the next step in a few words
       (and only for a step whose time has come: the report after 7:30, typing after 9:00 …);
     · tap Mochi: today's flow with what is done, one button for the next step, "稍后" (quiet for two hours) and
       "今天不提醒" (quiet until tomorrow); Liquid Routine's day card is still one tap away;
     · when everything is done, Mochi just says so. */
(function (root) {
  'use strict';
  var KEY = 'minest.mochi.v1';
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dayStart() { var d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function ls(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function st() { var s = ls(KEY); if (!s || s.day !== today()) s = { day: today(), snooze: {}, quiet: false }; return s; }
  function put(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function minutes() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }

  /* ---------------------------------------------------------------- what the data says about today */
  function gptToday() {
    var g = ls('minest.gptstudy.v1'), t0 = dayStart(), seen = 0, report = 0;
    if (g && g.lists) Object.keys(g.lists).forEach(function (k) {
      var C = g.lists[k].cards || {};
      Object.keys(C).forEach(function (id) { var c = C[id]; if ((c.seenAt || 0) >= t0) seen++; if ((c.gptAt || 0) >= t0) report++; });
    });
    return { seen: seen, report: report };
  }
  function typedToday() {
    var k = ls('minest.knowledge.v1'), t0 = dayStart(), n = 0;
    var x = k && k.x; if (!x) return 0;
    Object.keys(x).forEach(function (key) {
      if (!/^typingworlds:entry:|^mtw:item:/.test(key)) return;
      var v = x[key] && (x[key].v || x[key]); if (!v || v.deleted) return;
      if ((v.createdAt || v.at || x[key].at || 0) >= t0) n++;
    });
    return n;
  }
  function board() { var E = root.SpatialEC6; return E && E._ ? E._ : null; }
  function steps() {
    var G = gptToday(), b = board(), B3 = b ? b.big3() : [], have = B3.filter(function (r) { return r.card; }).length,
      done3 = B3.filter(function (r) { return r.card && r.card.complete; }).length, charts = b ? chartsDone(b) : 0, typed = typedToday();
    return [
      { id: 'drive', icon: '🚗', label: 'Morning Drive · CarPlay 单词', done: G.seen > 0, info: G.seen ? '今天看过 ' + G.seen + ' 张' : '今天还没有看过', from: 0, until: 11 * 60, go: null },
      { id: 'report', icon: '📥', label: '导入 ChatGPT 学习报告', done: G.report > 0, info: G.report ? '已导入（' + G.report + ' 个词有标记）' : '还没有导入', from: 7 * 60 + 30, go: { feature: 'report' }, nudge: '导入今天的学习报告？' },
      { id: 'big3', icon: '✅', label: "Today's Big Three", done: have >= 3 && done3 >= 3, info: have ? done3 + ' / ' + have + ' 完成' + (have < 3 ? ' · 还可以再写 ' + (3 - have) + ' 件' : '') : '还没有写下今天的三件事', from: 7 * 60, go: { board: true },
        nudge: have < 3 ? (have ? 'Big Three 还差 ' + (3 - have) + ' 件' : '写下今天的 Big Three？') : '还有 ' + (3 - done3) + ' 件 Big Three' },
      { id: 'typing', icon: '⌨️', label: 'Typing Worlds', done: typed > 0, info: typed ? '今天录入了 ' + typed + ' 个' : '今天还没有打字', from: 9 * 60, go: { feature: 'typingworlds' }, nudge: '去 Typing Worlds 打几个词？' },
      { id: 'charts', icon: '📌', label: 'Anchor Charts', done: charts >= 5, info: charts + ' / 5 今天看过或已掌握', from: 9 * 60, go: { board: true }, nudge: charts ? '还有 ' + (5 - charts) + ' 张 Anchor Chart' : '看一张今天的 Anchor Chart？' }
    ];
  }
  function chartsDone(b) {
    var S = b.S(), d = today(), n = 0;
    ['ela', 'math', 'sci', 'ss', 'other'].forEach(function (s) { var id = S.picks[d] && S.picks[d][s]; if (id && (S.opened[d] && S.opened[d][id] || S.mastered.some(function (m) { return m.id === id && !m.undone; }))) n++; });
    return n;
  }
  /* the step to suggest now: the first one not done whose time has come, not snoozed; the drive is never nagged about */
  function next(all) {
    var s = st(), m = minutes(), now = Date.now();
    if (s.quiet) return null;
    return (all || steps()).filter(function (x) { return x.nudge && !x.done && m >= x.from && !(s.snooze[x.id] > now); })[0] || null;
  }
  function snooze(id, ms) { var s = st(); s.snooze[id] = Date.now() + (ms || 2 * 3600e3); put(s); }
  function quietToday() { var s = st(); s.quiet = true; put(s); }

  /* ---------------------------------------------------------------- Mochi's card (shown by the room) */
  function card() {
    var all = steps(), n = next(all), done = all.filter(function (x) { return x.done; }).length;
    var rows = all.map(function (x) {
      return '<div style="display:flex;gap:8px;align-items:baseline;padding:3px 0;' + (x.done ? 'opacity:.6' : '') + '"><span style="width:16px">' + (x.done ? '✓' : (n && n.id === x.id ? '›' : '·')) + '</span>' +
        '<span style="flex:1">' + x.icon + ' ' + esc(x.label) + '<br><small style="opacity:.7">' + esc(x.info) + '</small></span></div>';
    }).join('');
    var head = n ? '下一步：<b>' + esc(n.label) + '</b>' : (done === all.length ? '今天的流程都完成了 🎉' : '现在没有要提醒的。');
    var buttons = [];
    if (n) buttons.push({ label: n.icon + ' ' + n.label, cls: 'pri', go: n.go, step: n.id });
    buttons.push({ label: '🫧 今天的日程（Liquid Routine）', go: { routineCard: true } });
    if (n) buttons.push({ label: '稍后提醒（2 小时）', run: function () { snooze(n.id); refresh(); } });
    if (n) buttons.push({ label: '今天不再提醒', run: function () { quietToday(); refresh(); } });
    buttons.push({ label: '回到房间', cls: 'ghost' });
    return { title: '🫧 Mochi · EC–6 的一天', text: head + '<div style="margin-top:8px;font-size:13px">' + rows + '</div>', buttons: buttons };
  }

  /* ---------------------------------------------------------------- the nudge on Mochi's label in the room */
  var mochiObj = null, timer = 0;
  function refresh() {
    if (!mochiObj || !mochiObj.lab) return;
    var n = next(), L = mochiObj.lab;
    L.classList.toggle('nudge', !!n);
    L.innerHTML = '<i>' + mochiObj.icon + '</i>' + esc(n ? n.nudge : mochiObj.name);
    L.title = n ? 'Mochi：' + n.label : 'Mochi';
  }
  function attach(o) {
    mochiObj = o;
    o.dayCard = card;
    clearInterval(timer); timer = setInterval(refresh, 60000);
    setTimeout(refresh, 400);
  }
  root.addEventListener('storage', function () { setTimeout(refresh, 50); });

  root.SpatialMochiDay = { attach: attach, refresh: refresh, steps: steps, next: next, snooze: snooze, quietToday: quietToday, card: card };
})(window);


/* Minest · Spatial Home — the gramophone's music and the film projector's screening (window.SpatialMedia).
   Music: everything is synthesised live with Web Audio — no recordings are downloaded or bundled.
     · Ambience per environment: Santorini waves and gulls, Manhattan city hum, Alpine wind and birds, the train's rails.
     · Classical: public-domain compositions (J. S. Bach circle: Minuet in G, BWV Anh. 114; Beethoven: Für Elise, WoO 59)
       played by a small piano-like synth through a soft "gramophone" filter with a little crackle.
     · Mute. Play / pause, volume. The state is the user's setting (app.js keeps it with the room's settings).
   Screening: a slide show of what the user really has — Type Workshop works (their real 3D models, rendered), display
   machines placed in the rooms, My World things (their own pictures) — with play / pause / previous / next / choose, and a
   detail card that opens the 3D preview in the backpack or places the thing with the backpack. No sample content. */
(function (root) {
  'use strict';
  var BP = function () { return root.MinestBackpack; };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ================================================================ audio */
  var AC = null, OUT = null, BUS = null, nodes = [], timers = [], st = { mode: 'ambient', vol: 0.55, playing: false, piece: 0 }, env = 'santorini', duck = 1, onState = null;
  function ac() {
    if (AC) return AC; var C = root.AudioContext || root.webkitAudioContext; if (!C) return null;
    AC = new C(); OUT = AC.createGain(); OUT.gain.value = 0; OUT.connect(AC.destination);
    BUS = AC.createGain(); BUS.connect(OUT); return AC;
  }
  /* browsers start audio only from a gesture: the first touch / click / key after a "playing" state resumes it */
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (t) { root.addEventListener(t, function () { if (st.playing && AC && AC.state === 'suspended') AC.resume(); }, true); });
  var NB = {};
  function noise(kind) {
    if (NB[kind]) return NB[kind];
    var n = AC.sampleRate * 4, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0), last = 0, b0 = 0, b1 = 0, b2 = 0;
    for (var i = 0; i < n; i++) {
      var w = Math.random() * 2 - 1;
      if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      else if (kind === 'pink') { b0 = 0.997 * b0 + w * 0.029591; b1 = 0.985 * b1 + w * 0.032534; b2 = 0.95 * b2 + w * 0.048056; d[i] = (b0 + b1 + b2 + w * 0.1) * 0.6; }
      else d[i] = w * 0.5;
    }
    return (NB[kind] = b);
  }
  function src(kind) { var s = AC.createBufferSource(); s.buffer = noise(kind); s.loop = true; s.start(); nodes.push(s); return s; }
  function filt(type, f, q) { var x = AC.createBiquadFilter(); x.type = type; x.frequency.value = f; if (q) x.Q.value = q; nodes.push(x); return x; }
  function gain(v) { var g = AC.createGain(); g.gain.value = v; nodes.push(g); return g; }
  function lfo(rate, depth, param, offset) { var o = AC.createOscillator(), g = gain(depth); o.frequency.value = rate; o.connect(g); g.connect(param); if (offset != null) param.value = offset; o.start(); nodes.push(o); }
  function every(ms, fn, jitter) { var id = { t: 0 }; (function next() { id.t = setTimeout(function () { try { fn(); } catch (e) {} next(); }, ms + Math.random() * (jitter || 0)); })(); timers.push(id); }
  function chirp(f0, f1, dur, vol, type) {
    var t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(BUS); o.start(t); o.stop(t + dur + 0.05);
  }
  function burst(fc, dur, vol) {
    var t = AC.currentTime, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
    s.buffer = noise('white'); f.type = 'bandpass'; f.frequency.value = fc; f.Q.value = 1.2;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(BUS); s.start(t, Math.random() * 3); s.stop(t + dur + 0.05);
  }
  function ambNight() { return !!(root.SpatialAmbPan || {}).night; }
  function ambWater(g0, fc, rate) { var w = src('brown'), lp = filt('lowpass', fc), g = gain(g0); w.connect(lp); lp.connect(g); g.connect(BUS); lfo(rate, g0 * 0.45, g.gain, g0); }
  function ambWind(g0, fc) { var f = src('pink'), bp = filt('bandpass', fc, 0.5), g = gain(g0); f.connect(bp); bp.connect(g); g.connect(BUS); lfo(0.05, g0 * 0.7, g.gain, g0); lfo(0.03, fc * 0.27, bp.frequency, fc); }
  function ambTone(f0, f1, dur, vol, p, type) { var t = AC.currentTime, o = AC.createOscillator(), e = AC.createGain(), sp = AC.createStereoPanner ? AC.createStereoPanner() : null; o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(vol, t + 0.02); e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(e); if (sp) { sp.pan.value = p || 0; e.connect(sp); sp.connect(BUS); } else e.connect(BUS); o.start(t); o.stop(t + dur + 0.05); }
  function ambBirds(ms, jit) { every(ms, function () { if (ambNight()) return; var p = Math.random() * 1.6 - 0.8, fq = 2400 + Math.random() * 1800, n = 2 + (Math.random() * 3 | 0);
    for (var k = 0; k < n; k++) (function (k) { setTimeout(function () { try { ambTone(fq * (1 + k * 0.04), fq * (1.25 - k * 0.05), 0.1 + Math.random() * 0.06, 0.028, p); } catch (e) {} }, k * 150); })(k); }, jit); }
  function ambCrickets() { every(1100, function () { if (!ambNight()) return; var p = Math.random() * 1.8 - 0.9, fq = 4100 + Math.random() * 500;
    for (var k = 0; k < 3; k++) (function (k) { setTimeout(function () { try { ambTone(fq, fq * 1.01, 0.045, 0.011, p); } catch (e) {} }, k * 70); })(k); }, 500); }
  function ambBell(fs, ms, jit, vol, dur, p) { every(ms, function () { var n = 3 + (Math.random() * 3 | 0); for (var k = 0; k < n; k++) (function (k) { setTimeout(function () { try { fs.forEach(function (f, i) { ambTone(f, f * 0.997, dur, vol / (i + 1), p, 'sine'); }); } catch (e) {} }, k * 1900); })(k); }, jit); }
  var AMB = {
    santorini: { label: '海浪与海鸥', build: function () {
      var w = src('brown'), lp = filt('lowpass', 520), g = gain(0.5); w.connect(lp); lp.connect(g); g.connect(BUS); lfo(0.11, 0.35, g.gain, 0.45);
      var f = src('pink'), hp = filt('highpass', 1800), g2 = gain(0.04); f.connect(hp); hp.connect(g2); g2.connect(BUS); lfo(0.11, 0.035, g2.gain, 0.04);
      every(6500, function () { chirp(1700, 1200, 0.35, 0.05, 'triangle'); setTimeout(function () { chirp(1650, 1150, 0.3, 0.04, 'triangle'); }, 380); }, 9000);
    } },
    manhattan: { label: '城市低鸣与远处车流', build: function () {
      var c = src('brown'), lp = filt('lowpass', 260), g = gain(0.55); c.connect(lp); lp.connect(g); g.connect(BUS);
      var t = src('pink'), bp = filt('bandpass', 900, 0.7), g2 = gain(0.05); t.connect(bp); bp.connect(g2); g2.connect(BUS); lfo(0.05, 0.03, g2.gain, 0.05);
      every(14000, function () { chirp(392, 392, 0.4, 0.015, 'square'); setTimeout(function () { chirp(330, 330, 0.5, 0.012, 'square'); }, 420); }, 16000);
    } },
    alpine: { label: '山风、鸟鸣与远处牛铃', build: function () {
      var w = src('white'), bp = filt('bandpass', 600, 0.8), g = gain(0.18); w.connect(bp); bp.connect(g); g.connect(BUS); lfo(0.07, 260, bp.frequency, 620); lfo(0.09, 0.1, g.gain, 0.16);
      every(5200, function () { var f = 2600 + Math.random() * 1400; chirp(f, f * 1.3, 0.12, 0.03); setTimeout(function () { chirp(f * 1.1, f * 0.9, 0.14, 0.025); }, 160); }, 7000);
      every(16000, function () { [523, 1046, 1568].forEach(function (f, i) { chirp(f, f * 0.995, 1.6, 0.012 / (i + 1), 'triangle'); }); }, 12000);
    } },
    'mt-hood': { label: '湖水、林间晨风、鸟鸣与篝火', build: function () {
      var w = src('brown'), lp = filt('lowpass', 420), g = gain(0.3); w.connect(lp); lp.connect(g); g.connect(BUS); lfo(0.17, 0.14, g.gain, 0.26);                                        // the lake lapping at the gravel
      var f = src('pink'), bp = filt('bandpass', 1100, 0.5), g2 = gain(0.05); f.connect(bp); bp.connect(g2); g2.connect(BUS); lfo(0.05, 0.035, g2.gain, 0.05); lfo(0.03, 300, bp.frequency, 1100);   // wind in the firs
      /* the fire is heard from where it burns: the room says where that is relative to your look (SpatialAmbPan) */
      var pan = AC.createStereoPanner ? AC.createStereoPanner() : null, fg = gain(0.7); if (pan) { nodes.push(pan); fg.connect(pan); pan.connect(BUS); } else fg.connect(BUS);
      var cr = src('pink'), cl = filt('lowpass', 900), cg = gain(0.05); cr.connect(cl); cl.connect(cg); cg.connect(fg);
      function pop() { var t = AC.currentTime, n = AC.createBufferSource(), q = AC.createBiquadFilter(), e = AC.createGain(); n.buffer = noise('white'); q.type = 'bandpass'; q.frequency.value = 1800 + Math.random() * 3500; q.Q.value = 2;
        e.gain.setValueAtTime(0.05 + Math.random() * 0.12, t); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.03 + Math.random() * 0.05); n.connect(q); q.connect(e); e.connect(fg); n.start(t, Math.random() * 3); n.stop(t + 0.15); }
      every(140, function () { if (Math.random() < 0.55) pop(); }, 260);
      every(250, function () { var P = root.SpatialAmbPan || {}; if (pan) pan.pan.setTargetAtTime(P.fire || 0, AC.currentTime, 0.15); fg.gain.setTargetAtTime(P.gain == null ? 0.7 : P.gain, AC.currentTime, 0.2); });
      function bird(f0, f1, dur, vol, p) { var t = AC.currentTime, o = AC.createOscillator(), e = AC.createGain(), sp = AC.createStereoPanner ? AC.createStereoPanner() : null;
        o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(vol, t + 0.02); e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(e); if (sp) { sp.pan.value = p; e.connect(sp); sp.connect(BUS); } else e.connect(BUS); o.start(t); o.stop(t + dur + 0.05); }
      every(4200, function () { if ((root.SpatialAmbPan || {}).night) return; var p = Math.random() * 1.6 - 0.8, fq = 2400 + Math.random() * 1800, n = 2 + (Math.random() * 3 | 0);
        for (var k = 0; k < n; k++) (function (k) { setTimeout(function () { try { bird(fq * (1 + k * 0.04), fq * (1.25 - k * 0.05), 0.1 + Math.random() * 0.06, 0.028, p); } catch (e) {} }, k * 150); })(k); }, 6000);   // dawn birds, each from its own side
      every(19000, function () { var p = Math.random() < 0.5 ? -0.7 : 0.7; bird(700, 520, 0.9, 0.02, p); setTimeout(function () { try { bird(690, 500, 1.1, 0.016, p); } catch (e) {} }, 1300); }, 20000);                 // a loon far out on the water
    } },
    /* the picture-built outdoor scenes: what you would hear there. In the dark the birds stop and crickets take over (the room says when: SpatialAmbPan.night). */
    hobbiton: { label: '池塘、微风与鸟鸣', build: function () { ambWater(0.14, 380, 0.13); ambWind(0.04, 900); ambBirds(3200, 4500); ambCrickets(); } },
    'cambridge-backs': { label: '康河水声、鸟鸣与远处的钟声', build: function () { ambWater(0.2, 420, 0.21); ambWind(0.03, 800); ambBirds(4500, 6000); ambCrickets(); ambBell([392, 784, 1176, 988], 45000, 30000, 0.02, 3.2, 0.5); } },
    'santorini-oia': { label: '崖下的海、海风、海鸥与教堂钟声', build: function () { ambWater(0.34, 520, 0.1); ambWind(0.035, 1700);
      every(9000, function () { if (ambNight()) return; var p = Math.random() * 1.6 - 0.8; ambTone(1700, 1200, 0.35, 0.04, p, 'triangle'); setTimeout(function () { try { ambTone(1650, 1150, 0.3, 0.032, p, 'triangle'); } catch (e) {} }, 380); }, 9000);
      ambCrickets(); ambBell([659, 1318, 1977], 50000, 30000, 0.018, 2.6, -0.2); } },
    lauterbrunnen: { label: '瀑布、山风、牛铃与鸟鸣', build: function () {
      var pan = AC.createStereoPanner ? AC.createStereoPanner() : null, fg = gain(1); if (pan) { nodes.push(pan); fg.connect(pan); pan.connect(BUS); } else fg.connect(BUS);
      var w = src('white'), bp = filt('bandpass', 1400, 0.4), g = gain(0.1); w.connect(bp); bp.connect(g); g.connect(fg); var w2 = src('brown'), lp = filt('lowpass', 300), g2 = gain(0.18); w2.connect(lp); lp.connect(g2); g2.connect(fg);   // the fall, from where it comes down
      every(250, function () { var P = root.SpatialAmbPan || {}; if (pan) pan.pan.setTargetAtTime(P.fall == null ? 0.5 : P.fall, AC.currentTime, 0.15); fg.gain.setTargetAtTime(P.gain == null ? 1 : P.gain, AC.currentTime, 0.2); });
      ambWind(0.04, 700); ambBirds(5000, 7000); ambCrickets();
      every(7000, function () { var p = Math.random() * 1.6 - 0.8, f = [523, 587, 659, 784][Math.random() * 4 | 0], n = 2 + (Math.random() * 4 | 0);
        for (var k = 0; k < n; k++) (function (k) { setTimeout(function () { try { ambTone(f, f * 0.995, 0.5, 0.014, p, 'triangle'); ambTone(f * 2.7, f * 2.69, 0.25, 0.006, p, 'sine'); } catch (e) {} }, k * (260 + Math.random() * 200)); })(k); }, 9000); } },
    neuschwanstein: { label: '山风、林间鸟鸣与山谷里的钟声', build: function () { ambWind(0.06, 650); ambBirds(4200, 6000); ambCrickets(); ambBell([440, 880, 1320, 1108], 40000, 30000, 0.016, 3.4, 0.6); } },
    'maroon-bells': { label: '静湖、白杨叶声与鸟鸣', build: function () { ambWater(0.1, 360, 0.09);
      var r = src('white'), hp = filt('highpass', 3500), g = gain(0.018); r.connect(hp); hp.connect(g); g.connect(BUS); lfo(0.19, 0.014, g.gain, 0.018);   // the aspen leaves
      ambWind(0.04, 800); ambBirds(5200, 7000); ambCrickets(); } },
    train: { label: '车轮与铁轨', build: function () {
      var r = src('brown'), lp = filt('lowpass', 140), g = gain(0.7); r.connect(lp); lp.connect(g); g.connect(BUS);
      var hiss = src('pink'), bp = filt('bandpass', 2400, 0.6), g2 = gain(0.02); hiss.connect(bp); bp.connect(g2); g2.connect(BUS);
      every(1150, function () { burst(320, 0.09, 0.28); setTimeout(function () { burst(300, 0.1, 0.24); }, 170); }, 90);
    } }
  };
  /* public-domain pieces: [midi, beats] (0 = rest); bass under the melody */
  var PIECES = [
    { name: '巴赫圈 · G 大调小步舞曲（BWV Anh. 114）', beat: 0.52,
      mel: [[74,1],[67,.5],[69,.5],[71,.5],[72,.5],[74,1],[67,1],[67,1],[76,1],[72,.5],[74,.5],[76,.5],[78,.5],[79,1],[67,1],[67,1],[72,1],[74,.5],[72,.5],[71,.5],[69,.5],[71,1],[72,.5],[71,.5],[69,.5],[67,.5],[66,1],[67,.5],[69,.5],[71,.5],[67,.5],[69,3],
            [74,1],[67,.5],[69,.5],[71,.5],[72,.5],[74,1],[67,1],[67,1],[76,1],[72,.5],[74,.5],[76,.5],[78,.5],[79,1],[67,1],[67,1],[72,1],[74,.5],[72,.5],[71,.5],[69,.5],[71,1],[72,.5],[71,.5],[69,.5],[67,.5],[69,1],[71,.5],[69,.5],[67,.5],[66,.5],[67,3]],
      bass: [[55,2],[57,1],[59,3],[60,3],[59,3],[57,3],[55,3],[62,2],[59,1],[62,1],[50,1],[54,1],[55,2],[57,1],[59,3],[60,3],[59,3],[57,3],[55,3],[60,1],[62,1],[50,1],[55,2],[43,1]] },
    { name: '贝多芬 · 致爱丽丝（WoO 59）', beat: 0.42,
      mel: [[76,.25],[75,.25],[76,.25],[75,.25],[76,.25],[71,.25],[74,.25],[72,.25],[69,.5],[0,.25],[60,.25],[64,.25],[69,.25],[71,.5],[0,.25],[64,.25],[68,.25],[71,.25],[72,.5],[0,.25],[64,.25],[76,.25],[75,.25],
            [76,.25],[75,.25],[76,.25],[71,.25],[74,.25],[72,.25],[69,.5],[0,.25],[60,.25],[64,.25],[69,.25],[71,.5],[0,.25],[64,.25],[72,.25],[71,.25],[69,1.25]],
      bass: [[0,1.5],[45,.25],[52,.25],[57,.25],[0,.75],[40,.25],[52,.25],[56,.25],[0,.75],[45,.25],[52,.25],[57,.25],[0,1.5],[45,.25],[52,.25],[57,.25],[0,.75],[40,.25],[52,.25],[56,.25],[0,.75],[45,1.5]] }
  ];
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function note(m, t, dur, vol) {
    if (!m) return;
    var o1 = AC.createOscillator(), o2 = AC.createOscillator(), g = AC.createGain(), f = hz(m);
    o1.type = 'triangle'; o2.type = 'sine'; o1.frequency.value = f; o2.frequency.value = f * 2;
    var g2 = AC.createGain(); g2.gain.value = 0.25; o2.connect(g2); g2.connect(g); o1.connect(g); g.connect(PIANO);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(vol * 0.35, t + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.3, dur * 1.6));
    o1.start(t); o2.start(t); o1.stop(t + dur * 1.7 + 0.1); o2.stop(t + dur * 1.7 + 0.1);
  }
  var PIANO = null;
  function classical() {
    PIANO = filt('bandpass', 1300, 0.35); var tone = gain(0.9); PIANO.connect(tone); tone.connect(BUS);
    var cr = src('white'), hp = filt('highpass', 3000), cg = gain(0.012); cr.connect(hp); hp.connect(cg); cg.connect(BUS);   // the record's crackle
    every(700, function () { if (Math.random() < 0.5) burst(4200, 0.02, 0.02); }, 900);
    var P = PIECES[st.piece % PIECES.length], tm = { mel: 0, bass: 0, mi: 0, bi: 0, t0: AC.currentTime + 0.15 };
    var id = { t: setInterval(function () {
      var ahead = AC.currentTime + 0.4, len = P.mel.reduce(function (a, n) { return a + n[1]; }, 0) * P.beat;
      while (tm.t0 + tm.mel * P.beat < ahead) { var n = P.mel[tm.mi]; note(n[0], tm.t0 + tm.mel * P.beat, n[1] * P.beat, 0.16); tm.mel += n[1]; tm.mi++; if (tm.mi >= P.mel.length) { tm.mi = 0; tm.t0 += len + P.beat * 2; tm.mel = 0; tm.bass = 0; tm.bi = 0; break; } }
      while (tm.bi < P.bass.length && tm.t0 + tm.bass * P.beat < ahead) { var b = P.bass[tm.bi]; note(b[0], tm.t0 + tm.bass * P.beat, b[1] * P.beat, 0.1); tm.bass += b[1]; tm.bi++; }
    }, 100) };
    timers.push({ t: id.t, iv: true });
  }
  function stopAll() {
    nodes.forEach(function (n) { try { if (n.stop) n.stop(); } catch (e) {} try { n.disconnect(); } catch (e) {} }); nodes = [];
    timers.forEach(function (t) { clearTimeout(t.t); clearInterval(t.t); }); timers = [];
  }
  function level() { return st.playing && st.mode !== 'mute' ? st.vol * duck : 0; }
  function apply() {
    if (!ac()) return;
    var want = st.playing && st.mode !== 'mute';
    stopAll();
    if (want) { if (AC.state === 'suspended') AC.resume(); if (st.mode === 'classical') classical(); else (AMB[env] || AMB.santorini).build(); }
    OUT.gain.cancelScheduledValues(AC.currentTime); OUT.gain.setTargetAtTime(level(), AC.currentTime, 0.25);
    if (onState) onState(st);
  }
  var audio = {
    state: function () { return JSON.parse(JSON.stringify(st)); },
    load: function (s) { if (s && typeof s === 'object') ['mode', 'vol', 'playing', 'piece'].forEach(function (k) { if (s[k] !== undefined) st[k] = s[k]; }); },
    set: function (p) { Object.keys(p).forEach(function (k) { st[k] = p[k]; }); apply(); },
    setVolume: function (v) { st.vol = Math.max(0, Math.min(1, v)); if (AC) OUT.gain.setTargetAtTime(level(), AC.currentTime, 0.1); if (onState) onState(st); },
    setEnv: function (id) { var changed = env !== id; env = id; if (changed && st.playing && st.mode === 'ambient') apply(); },
    duck: function (on) { duck = on ? 0.25 : 1; if (AC) OUT.gain.setTargetAtTime(level(), AC.currentTime, 0.3); },
    suspend: function () { if (AC) { stopAll(); OUT.gain.value = 0; } },
    resume: function () { if (st.playing) apply(); },
    onState: function (fn) { onState = fn; },
    ambience: function () { return (AMB[env] || AMB.santorini).label; }, pieces: function () { return PIECES.map(function (p) { return p.name; }); }
  };

  /* ================================================================ the gramophone's panel */
  function css() {
    if (document.getElementById('sh-media-css')) return;
    var s = document.createElement('style'); s.id = 'sh-media-css';
    s.textContent = [
      '#sh-music{position:fixed;z-index:2147483646;left:50%;bottom:calc(20px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(380px,calc(100vw - 24px));padding:14px;border-radius:20px;background:linear-gradient(180deg,#5e3b26,#43291a);color:#f6ead2;font:14px/1.4 -apple-system,"PingFang SC",sans-serif;box-shadow:0 20px 50px rgba(30,15,5,.45),inset 0 0 0 2px #d8a94a}',
      '#sh-music h4{margin:0 0 8px;font-size:15px;display:flex;justify-content:space-between;align-items:center}#sh-music small{opacity:.75}',
      '#sh-music .seg{display:flex;gap:4px;margin:6px 0}#sh-music .seg button,#sh-music .row button{flex:1;border:0;border-radius:10px;padding:8px 6px;font:inherit;font-weight:700;background:#74503a;color:#f6ead2;cursor:pointer}#sh-music .seg button.on{background:#d8a94a;color:#3a2412}',
      '#sh-music .row{display:flex;gap:8px;align-items:center;margin-top:8px}#sh-music input[type=range]{flex:2;accent-color:#d8a94a}#sh-music select{width:100%;margin-top:6px;padding:7px;border-radius:9px;border:0;background:#f6ead2;color:#3a2412;font:inherit}',
      '#sh-music .x{border:0;background:none;color:#f6ead2;font-size:18px;cursor:pointer}',
      '#sh-cinema{position:fixed;inset:0;z-index:2147483646;background:#0d0b09;color:#f1e6cf;font:14px/1.4 -apple-system,"PingFang SC",sans-serif;display:flex;flex-direction:column}',
      '#sh-cinema .film{position:relative;flex:1;min-height:0;margin:14px 46px 8px;border-radius:6px;overflow:hidden;background:#1a1612;box-shadow:0 0 60px rgba(255,220,150,.08)}',
      '#sh-cinema .sprk{position:absolute;top:0;bottom:0;width:30px;background:repeating-linear-gradient(180deg,#0d0b09 0 10px,#e9dcc0 10px 22px,#0d0b09 22px 34px);opacity:.75}#sh-cinema .sprk.l{left:10px}#sh-cinema .sprk.r{right:10px}',
      '#sh-cinema .frame{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:24px 40px 80px;animation:shFlick .14s infinite}',
      '@keyframes shFlick{0%{opacity:.96}50%{opacity:1}100%{opacity:.93}}',
      '#sh-cinema .frame img{max-width:100%;max-height:100%;object-fit:contain;filter:sepia(.35) contrast(1.05);border-radius:4px;box-shadow:0 10px 40px rgba(0,0,0,.5)}',
      '#sh-cinema .frame .word{font:italic 700 clamp(28px,8vw,72px) Georgia,serif;color:#f6e7c2;text-shadow:0 0 18px rgba(255,190,90,.5)}',
      '#sh-cinema .grain{position:absolute;inset:-50%;pointer-events:none;opacity:.14;background-image:radial-gradient(rgba(255,255,255,.6) 1px,transparent 1px),radial-gradient(rgba(0,0,0,.7) 1px,transparent 1px);background-size:3px 3px,5px 5px;animation:shGrain .4s steps(4) infinite}',
      '@keyframes shGrain{0%{transform:translate(0,0)}25%{transform:translate(-3%,2%)}50%{transform:translate(2%,-3%)}75%{transform:translate(-2%,-1%)}}',
      '#sh-cinema .vig{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 55%,rgba(0,0,0,.6) 100%)}',
      '#sh-cinema .cap{position:absolute;left:0;right:0;bottom:0;padding:14px 50px 16px;background:linear-gradient(transparent,rgba(0,0,0,.75));text-align:center}#sh-cinema .cap b{font-size:18px}#sh-cinema .cap small{display:block;opacity:.75}',
      '#sh-cinema .cap button{margin-top:6px;border:1px solid rgba(241,230,207,.5);background:rgba(241,230,207,.12);color:#f1e6cf;border-radius:999px;padding:5px 12px;font:inherit;cursor:pointer}',
      '#sh-cinema footer{display:flex;gap:8px;justify-content:center;align-items:center;padding:8px 12px calc(12px + env(safe-area-inset-bottom))}#sh-cinema footer button{border:0;border-radius:12px;padding:9px 14px;background:#2e2720;color:#f1e6cf;font:inherit;font-weight:700;cursor:pointer}#sh-cinema footer span{opacity:.7;min-width:64px;text-align:center}',
      '#sh-cinema .grid{position:absolute;inset:0;overflow:auto;padding:20px 50px;background:rgba(13,11,9,.94);display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:10px;align-content:start}#sh-cinema .grid[hidden]{display:none}',
      '#sh-cinema .grid button{border:1px solid #3a3128;background:#1a1612;color:#f1e6cf;border-radius:10px;padding:6px;font:inherit;font-size:12px;cursor:pointer}#sh-cinema .grid img{width:100%;height:80px;object-fit:contain;display:block;filter:sepia(.3)}',
      '#sh-cinema .detail{position:absolute;right:16px;top:16px;width:min(320px,calc(100% - 32px));padding:14px;border-radius:16px;background:#f1e6cf;color:#2b1d12}#sh-cinema .detail[hidden]{display:none}#sh-cinema .detail img{width:100%;max-height:200px;object-fit:contain;border-radius:8px;background:#e5d6b6}',
      '#sh-cinema .detail .acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}#sh-cinema .detail .acts button{flex:1 1 45%;border:0;border-radius:10px;padding:9px 6px;font:inherit;font-weight:700;background:#e0cfa8;color:#2b1d12;cursor:pointer}#sh-cinema .detail .acts button.pri{background:#2f6fd6;color:#fff}',
      '@media (max-width:600px){#sh-cinema .film{margin:10px 34px 6px}#sh-cinema .sprk{width:20px}#sh-cinema .frame{padding:16px 22px 90px}}'
    ].join('\n');
    document.head.appendChild(s);
  }
  var panel = null;
  function music(ctx) {
    css(); if (panel) panel.remove();
    panel = document.createElement('div'); panel.id = 'sh-music'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', '留声机');
    function draw() {
      var s = st;
      panel.innerHTML = '<h4><span>🎶 留声机</span><button type="button" class="x" data-m="close" aria-label="关上">✕</button></h4>' +
        '<div class="seg"><button type="button" data-m="mode" data-v="ambient" class="' + (s.mode === 'ambient' ? 'on' : '') + '">环境音</button><button type="button" data-m="mode" data-v="classical" class="' + (s.mode === 'classical' ? 'on' : '') + '">古典音乐</button><button type="button" data-m="mode" data-v="mute" class="' + (s.mode === 'mute' ? 'on' : '') + '">静音</button></div>' +
        (s.mode === 'ambient' ? '<small>这里的氛围：' + esc(audio.ambience()) + '（实时合成）</small>' : '') +
        (s.mode === 'classical' ? '<select data-m="piece">' + PIECES.map(function (p, i) { return '<option value="' + i + '"' + (i === s.piece ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select><small>公共领域乐曲，合成演奏</small>' : '') +
        '<div class="row"><button type="button" data-m="play">' + (s.playing ? '⏸ 暂停' : '▶ 播放') + '</button><input type="range" min="0" max="100" value="' + Math.round(s.vol * 100) + '" data-m="vol" aria-label="音量"></div>';
    }
    draw();
    panel.addEventListener('click', function (e) {
      var b = e.target.closest('[data-m]'); if (!b) return; var a = b.dataset.m;
      if (a === 'close') { close(); return; }
      if (a === 'mode') { audio.set({ mode: b.dataset.v, playing: b.dataset.v === 'mute' ? st.playing : true }); draw(); }
      if (a === 'play') { audio.set({ playing: !st.playing }); draw(); }
    });
    panel.addEventListener('input', function (e) { if (e.target.dataset.m === 'vol') audio.setVolume(e.target.value / 100); });
    panel.addEventListener('change', function (e) { if (e.target.dataset.m === 'piece') { audio.set({ piece: +e.target.value, playing: true }); draw(); } });
    document.body.appendChild(panel);
    function close() { if (!panel) return; panel.remove(); panel = null; if (ctx.onClose) ctx.onClose(); }
    music.close = close;
  }

  /* ================================================================ the screening */
  var cin = null;
  function reels(ctx) {
    var B = BP(); if (!B) return [];
    var T = root.THREE, all = B.catalog({ functionObjects: function () { return []; } }), out = [];
    all.filter(function (it) { return it.cat === 'creations'; }).forEach(function (it) { out.push({ item: it, kind: 'Type Workshop 作品', title: it.name, sub: it.note, img: B.thumb(T, it) }); });
    /* display machines standing in the rooms (any environment) */
    (root.SpatialRoom ? root.SpatialRoom.envs() : []).forEach(function (en) {
      var L = B.store.get('bp:home:' + en.id); ((L && L.extras) || []).forEach(function (e) {
        if (e.kind !== 'machine' || !e.mx) return;
        var it = all.filter(function (x) { return x.key === 'mc:' + e.mx.type; })[0]; if (!it) return;
        out.push({ item: it, kind: '陈列装置', title: it.name + (e.mx.title ? ' · ' + e.mx.title : ''), sub: '摆在 ' + en.name + (e.mx.title ? ' · 装着「' + e.mx.title + '」' : ''), img: B.thumb(T, it) });
      });
    });
    all.filter(function (it) { return it.cat === 'collections'; }).slice(0, 60).forEach(function (it) { out.push({ item: it, kind: 'My World 收藏', title: it.name, sub: it.note, img: B.thingPic ? B.thingPic(it.ref) : '' }); });
    return out;
  }
  function cinema(ctx) {
    css(); if (cin) cin.el.remove();
    var list = reels(ctx), el = document.createElement('div'); el.id = 'sh-cinema'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '收藏放映');
    el.innerHTML = '<div class="film"><div class="sprk l"></div><div class="sprk r"></div><div class="frame"></div><div class="grain"></div><div class="vig"></div><div class="cap"></div><div class="grid" hidden></div><div class="detail" hidden></div></div>' +
      '<footer><button type="button" data-c="prev" aria-label="上一个">◀</button><button type="button" data-c="play"></button><button type="button" data-c="next" aria-label="下一个">▶</button><span class="n"></span><button type="button" data-c="grid">▦ 选择</button><button type="button" data-c="close">✕ 关闭</button></footer>';
    document.body.appendChild(el);
    cin = { el: el, list: list, i: 0, playing: true, timer: 0 };
    function show() {
      var fr = el.querySelector('.frame'), cap = el.querySelector('.cap');
      el.querySelector('[data-c="play"]').textContent = cin.playing ? '⏸ 暂停' : '▶ 播放';
      if (!list.length) { fr.innerHTML = '<div class="word">空</div>'; cap.innerHTML = '<b>还没有可以放映的收藏</b><small>Type Workshop 作品、摆好的陈列装置和 My World 里的东西会出现在这里</small>'; el.querySelector('.n').textContent = '0 / 0'; return; }
      var r = list[cin.i];
      fr.innerHTML = r.img ? '<img alt="" src="' + esc(r.img) + '">' : '<div class="word">' + esc(r.title) + '</div>';
      cap.innerHTML = '<b>' + esc(r.title) + '</b><small>' + esc(r.kind) + (r.sub ? ' · ' + esc(r.sub) : '') + '</small><button type="button" data-c="detail">查看 · 3D 预览 · 放置</button>';
      el.querySelector('.n').textContent = (cin.i + 1) + ' / ' + list.length;
    }
    function tick() { clearTimeout(cin.timer); if (cin.playing && list.length > 1) cin.timer = setTimeout(function () { cin.i = (cin.i + 1) % list.length; show(); tick(); }, 4200); }
    function detail(r) {
      var d = el.querySelector('.detail'); cin.playing = false; tick(); show();
      d.innerHTML = (r.img ? '<img alt="" src="' + esc(r.img) + '">' : '') + '<h4 style="margin:8px 0 2px">' + esc(r.title) + '</h4><small>' + esc(r.kind) + (r.sub ? ' · ' + esc(r.sub) : '') + '</small>' +
        '<div class="acts"><button type="button" class="pri" data-c="d-preview">🎒 3D 预览</button><button type="button" data-c="d-place">放进房间</button><button type="button" data-c="d-close">返回放映</button></div>';
      d.hidden = false; d._r = r;
    }
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-c]'); if (!b) return; var a = b.dataset.c, r = list[cin.i];
      if (a === 'close') return close();
      if (a === 'prev' && list.length) { cin.i = (cin.i - 1 + list.length) % list.length; show(); tick(); }
      if (a === 'next' && list.length) { cin.i = (cin.i + 1) % list.length; show(); tick(); }
      if (a === 'play') { cin.playing = !cin.playing; show(); tick(); }
      if (a === 'grid') { var g = el.querySelector('.grid'); g.hidden = !g.hidden; if (!g.hidden) g.innerHTML = list.map(function (q, i) { return '<button type="button" data-c="pick" data-i="' + i + '">' + (q.img ? '<img alt="" src="' + esc(q.img) + '">' : '') + esc(q.title) + '</button>'; }).join('') || '<p>还没有可以放映的收藏</p>'; }
      if (a === 'pick') { cin.i = +b.dataset.i; el.querySelector('.grid').hidden = true; show(); detail(list[cin.i]); }
      if (a === 'detail' && r) detail(r);
      if (a === 'd-close') { el.querySelector('.detail').hidden = true; cin.playing = true; show(); tick(); }
      if (a === 'd-preview') { var it = el.querySelector('.detail')._r.item; close(true); if (ctx.preview) ctx.preview(it); }
      if (a === 'd-place') { var it2 = el.querySelector('.detail')._r.item; close(true); if (ctx.place) ctx.place(it2); }
    });
    function close(quiet) { if (!cin) return; clearTimeout(cin.timer); cin.el.remove(); cin = null; if (ctx.onClose) ctx.onClose(!!quiet); }
    cinema.close = close;
    show(); tick();
  }
  root.SpatialMedia = { audio: audio, music: music, cinema: cinema, reels: reels, isOpen: function () { return !!(panel || cin); } };
})(window);

/* Minest · Spatial Home — the Times Square portal (Portal World, V1).
   The portal in the room opens times-square/index.html full screen. That world shows the SAME content as the EC–6
   bulletin board — nothing is copied or invented here; this file only reads what the board and the backpack already read:
   · Today's Daily Anchor Charts  SpatialEC6._.pick(subject)   (the board's own pick of the day, per subject)
   · Today's Big Three           SpatialEC6._.big3()
   · Today's Words               SpatialEC6._.wordState()
   · progress / countdown        the board's own record + SpatialEC6._.daysLeft()
   · works                       MinestBackpack.works()  (Type Workshop words)
   and posts it to the world as one snapshot ({tsq:1, op:'content', data}). The world asks with {tsq:1, op:'ready'}.
   A theme building's door posts {tsq:1, op:'enter', target:'chart'|'words'|'works', sub}; the portal closes and the room
   opens the real thing (the Anchor Chart card itself, the word study, 3D Type). {op:'close'} goes back to the room. */
(function (root) {
  'use strict';
  var WEB = 'https://minest-app.vercel.app/times-square/index.html';
  var SUB = [
    { id: 'ela', name: 'Language Arts', zh: '语言艺术', glyph: '📚', ink: '#2f6fd6' }, { id: 'math', name: 'Math', zh: '数学', glyph: '🔢', ink: '#d9463e' },
    { id: 'sci', name: 'Science', zh: '科学', glyph: '🔬', ink: '#2f9a5a' }, { id: 'ss', name: 'Social Studies', zh: '社会', glyph: '🗺️', ink: '#b8862b' },
    { id: 'other', name: 'Other', zh: '艺术 · 音乐 · 健康 · 体育', glyph: '🎨', ink: '#8a5ad0' }];
  function plain(s) { return String(s || '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[#*_`>|~]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function clip(s, n) { s = plain(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

  /** the world's content: today's board, read the way the board reads it */
  function snapshot() {
    var E = root.SpatialEC6 && root.SpatialEC6._, d = today(), out = { date: d, exam: null, charts: [], big3: [], words: null, progress: null, works: [], custom: [], demo: false };
    if (E) {
      try { var S = E.S(), left = E.daysLeft(); out.exam = { name: S.exam && S.exam.name || '', date: S.exam && S.exam.date || '', daysLeft: left }; } catch (e) {}
      var chartsSeen = 0;
      SUB.forEach(function (s) {
        try {
          var h = E.pick(s.id); if (!h || !h.k) return; var k = h.k, S = E.S();
          var mastered = (S.mastered || []).some(function (m) { return m.id === k.id && !m.undone; });
          if (mastered || (S.opened && S.opened[d] && S.opened[d][k.id])) chartsSeen++;
          out.charts.push({ sub: s.id, name: s.name, zh: s.zh, glyph: s.glyph, ink: s.ink, title: clip(k.title, 80), text: clip(k.meaning || k.titleZh || k.desc || '', 160), mastered: mastered, id: k.id });
        } catch (e) {}
      });
      try { out.big3 = E.big3().filter(function (r) { return r.card; }).map(function (r) { return { title: clip(r.card.title, 60), done: !!r.card.complete }; }); } catch (e) {}
      try {
        var w = E.wordState();
        if (w) { var byId = {}; (w.L.c.cards || []).forEach(function (k) { byId[k.id] = k; });
          var i = w.open.indexOf(w.W.cur), next = w.open.slice(i + 1, i + 9).map(function (id) { return byId[id] && clip(byId[id].title, 40); }).filter(Boolean);
          out.words = { list: clip(w.L.c.title || w.L.b && w.L.b.title || '', 40), cur: w.card ? clip(w.card.title, 40) : '', next: next, left: w.left, total: w.total, knownToday: w.knownToday }; }
      } catch (e) {}
      out.progress = { big3Done: out.big3.filter(function (b) { return b.done; }).length, big3Have: out.big3.length, charts: chartsSeen, chartsOf: SUB.length, wordsToday: out.words ? out.words.knownToday : 0 };
    }
    try { var BP = root.MinestBackpack; if (BP && BP.works) out.works = BP.works().slice(-24).reverse().map(function (it) { return { title: clip(it.word, 40), kind: it.mode || 'neon' }; }); } catch (e) {}
    return out;
  }

  function src() {
    if (/^https?:$/.test(location.protocol)) return /\/spatial-home\//.test(location.pathname) ? '../times-square/index.html' : 'times-square/index.html';
    return WEB;                                         // the app's local pages: the world comes from the web, like Typing Worlds
  }

  var el = null, frame = null, done = null;
  function post(msg) { try { frame.contentWindow.postMessage(msg, '*'); } catch (e) {} }
  function finish(r) {
    if (!el) return; root.removeEventListener('message', onMsg);
    var e0 = el; el = null; frame = null; e0.style.opacity = '0'; setTimeout(function () { e0.remove(); }, 320);
    var f = done; done = null; if (f) f(r || null);
  }
  function onMsg(e) {
    var m = e.data; if (!el || !m || m.tsq !== 1 || !frame || e.source !== frame.contentWindow) return;
    if (m.op === 'ready') post({ tsq: 1, op: 'content', data: snapshot() });
    else if (m.op === 'close') finish(null);
    else if (m.op === 'enter') {
      if (m.target === 'chart') {
        var E = root.SpatialEC6 && root.SpatialEC6._, h = null; try { h = E && E.pick(m.sub); } catch (er) {}
        var id = h && h.k && h.k.id;
        finish({ feature: 'kanban', after: id ? function (w) { setTimeout(function () { try { w.MinestAI.openCard(id); } catch (er) {} }, 120); } : null });
      } else if (m.target === 'words') finish({ feature: 'carplay' });
      else if (m.target === 'works') finish({ feature: 'type3d' });
    }
  }
  /** open the world; cb(result) with null (back to the room) or { feature, after } (open that in Minest) */
  function open(cb) {
    if (el) return; done = cb;
    el = document.createElement('div');
    el.style.cssText = 'position:fixed;inset:0;z-index:2147483600;background:#05060a;opacity:0;transition:opacity .3s';
    frame = document.createElement('iframe'); frame.title = '时代广场 · Times Square';
    frame.setAttribute('allow', 'fullscreen; autoplay');
    frame.style.cssText = 'border:0;width:100%;height:100%;display:block';
    frame.src = src(); el.appendChild(frame); document.body.appendChild(el);
    root.addEventListener('message', onMsg);
    requestAnimationFrame(function () { if (el) el.style.opacity = '1'; });
  }
  /* the board's content changes while the world is open (a Kanban edit elsewhere): send it again now and then */
  setInterval(function () { if (el && frame && !document.hidden) post({ tsq: 1, op: 'content', data: snapshot() }); }, 30000);

  /* the archway is a portal to more than one place: Times Square, and every walk-in interior of My World (the King's
     Hall, the manor, the castle treasury, the library, Neuschwanstein…, from my-world-interiors/entry.js) */
  function interiorsBase() { return /^https?:$/.test(location.protocol) ? (/\/spatial-home\//.test(location.pathname) ? '../my-world-interiors/' : 'my-world-interiors/') : 'https://minest-app.vercel.app/my-world-interiors/'; }
  function loadInteriors(cb) {
    if (root.MinestInteriors) return cb(root.MinestInteriors);
    var s = document.createElement('script'); s.src = interiorsBase() + 'entry.js?v=20261113'; s.onload = function () { cb(root.MinestInteriors || null); }; s.onerror = function () { cb(null); };
    document.head.appendChild(s);
  }
  function choose(cb, container) {
    loadInteriors(function (I) {
      var list = [{ id: 'tsq', name: '时代广场 · Times Square', note: '真实尺度街道 · 大屏显示你的学习内容' }];
      if (I && I.kinds) I.kinds.forEach(function (k) { list.push({ id: k[0], name: String(k[2]).replace(/^一键进入/, ''), note: k[3] || '' }); });
      var box = document.createElement('div'); box.className = 'sh-portalpick';
      box.innerHTML = '<style>.sh-portalpick{position:absolute;z-index:9;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(420px,calc(100% - 24px));max-height:70vh;overflow:auto;padding:12px;background:rgba(198,198,198,.95);border:2px solid #111;box-shadow:inset 2px 2px 0 #fff,inset -2px -2px 0 #555;font:13px/1.35 ui-monospace,Menlo,"PingFang SC",monospace;color:#2a2a2a}' +
        '.sh-portalpick h4{margin:0 0 8px;color:#3f3f3f}.sh-portalpick button{display:block;width:100%;text-align:left;margin:0 0 6px;padding:9px 10px;border:2px solid #111;background:#8b8b8b;color:#fff;text-shadow:1px 1px 0 #3f3f3f;font:inherit;cursor:pointer;box-shadow:inset 2px 2px 0 rgba(255,255,255,.4),inset -2px -2px 0 rgba(0,0,0,.4)}' +
        '.sh-portalpick button small{display:block;opacity:.85;font-size:11px}.sh-portalpick button.first{background:#4f8f3a}.sh-portalpick button.x{text-align:center;background:rgba(0,0,0,.08);color:#3f3f3f;text-shadow:none;box-shadow:none}<\/style>' +
        '<h4>传送门 · 去哪里？</h4>' + list.map(function (d, i) { return '<button type="button" data-id="' + d.id + '"' + (i ? '' : ' class="first"') + '>' + d.name + (d.note ? '<small>' + d.note + '</small>' : '') + '</button>'; }).join('') +
        '<button type="button" class="x" data-id="">回到房间</button>';
      (container || document.body).appendChild(box);
      ['pointerdown', 'touchstart', 'wheel'].forEach(function (t) { box.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
      box.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return; e.stopPropagation(); box.remove(); var id = b.getAttribute('data-id');
        if (!id) return cb(null);
        if (id === 'tsq') return open(cb);
        try { I.open(id); } catch (er) {} cb(null);
      });
    });
  }
  root.SpatialTSQ = { open: open, choose: choose, close: function () { finish(null); }, isOpen: function () { return !!el; }, snapshot: snapshot, version: '1.0' };
})(window);

/* Minest · Spatial Home — the view out of the window, chosen per room (2026-11-13).
   'auto' keeps the room's own outside (Santorini's village, Manhattan's skyline, the train's line…). Any other view puts
   one painted panorama on a sphere that encloses the whole room, so through every window — and only there, the walls
   hide the rest — you see the sea, a lake, the aurora… The room's own far scenery is still there behind it, just covered.
   Panoramas are painted here on a canvas (equirectangular, horizon at eye level): no downloads, nothing copied. */
(function (root) {
  'use strict';
  var THREE = root.THREE;
  var LIST = [
    { id: 'auto', icon: '🏠', zh: '跟随环境', en: 'The room\'s own view' },
    { id: 'sea', icon: '🌊', zh: '海景 · 爱琴海', en: 'Sea' },
    { id: 'lake', icon: '🏞️', zh: '湖景 · 雪山湖', en: 'Lake' },
    { id: 'aurora', icon: '🌌', zh: '极光 · 冰湖', en: 'Aurora' },
    { id: 'snow', icon: '🏔️', zh: '雪山 · 草甸', en: 'Snow peaks' },
    { id: 'city', icon: '🌃', zh: '城市夜景', en: 'City at night' },
    { id: 'sakura', icon: '🌸', zh: '樱花 · 春湖', en: 'Cherry blossom' }
  ];
  var W = 2048, H = 1024, HZ = H / 2;
  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function grad(x, y0, y1, stops) { var g = x.createLinearGradient(0, y0, 0, y1); stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  /** a ridge line across the whole panorama (wraps), filled down to `base` */
  function ridge(x, r, y, amp, rough, fill, base, wraps) {
    var pts = [], n = 64, k, ph = r() * 6.28, ph2 = r() * 6.28;
    for (k = 0; k <= n; k++) { var t = k / n * Math.PI * 2 * (wraps || 3); pts.push(y - amp * (0.55 * Math.sin(t + ph) + 0.3 * Math.sin(t * 2.3 + ph2) + rough * (r() - 0.5))); }
    x.beginPath(); x.moveTo(0, base); for (k = 0; k <= n; k++) x.lineTo(k / n * W, pts[k]); x.lineTo(W, base); x.closePath(); x.fillStyle = fill; x.fill(); return pts;
  }
  function peaks(x, r, y, count, hMin, hMax, rock, snow) {
    for (var i = 0; i < count; i++) {
      var cx = r() * W, w = 140 + r() * 260, h = hMin + r() * (hMax - hMin);
      for (var dx = -W; dx <= W; dx += W) {
        var px = cx + dx; x.beginPath(); x.moveTo(px - w, y); x.lineTo(px - w * 0.15, y - h * 0.92); x.lineTo(px, y - h); x.lineTo(px + w * 0.2, y - h * 0.9); x.lineTo(px + w, y); x.closePath(); x.fillStyle = rock; x.fill();
        if (snow) { x.beginPath(); x.moveTo(px - w * 0.36, y - h * 0.62); x.lineTo(px - w * 0.15, y - h * 0.92); x.lineTo(px, y - h); x.lineTo(px + w * 0.2, y - h * 0.9); x.lineTo(px + w * 0.4, y - h * 0.6); x.lineTo(px + w * 0.12, y - h * 0.7); x.lineTo(px - w * 0.05, y - h * 0.58); x.lineTo(px - w * 0.2, y - h * 0.68); x.closePath(); x.fillStyle = snow; x.fill(); }
      }
    }
  }
  function pines(x, r, y, n, col, hMin, hMax) { x.fillStyle = col; for (var i = 0; i < n; i++) { var px = r() * W, h = hMin + r() * (hMax - hMin), w = h * 0.32; x.beginPath(); x.moveTo(px, y - h); x.lineTo(px + w, y + 2); x.lineTo(px - w, y + 2); x.closePath(); x.fill(); } }
  function stars(x, r, n, y1) { for (var i = 0; i < n; i++) { var a = 0.3 + r() * 0.7; x.fillStyle = 'rgba(255,255,255,' + a + ')'; var s = r() < 0.06 ? 2.2 : 1.1; x.fillRect(r() * W, r() * y1, s, s); } }
  function mirror(x, from, to, alpha, tint) {           // the lake: the band above the horizon, flipped below it
    x.save(); x.globalAlpha = alpha; x.translate(0, HZ * 2); x.scale(1, -1); x.drawImage(x.canvas, 0, from, W, HZ - from, 0, from, W, HZ - from); x.restore();
    x.fillStyle = tint; x.fillRect(0, HZ, W, to - HZ);
    x.strokeStyle = 'rgba(255,255,255,0.08)'; x.lineWidth = 1; for (var y = HZ + 4; y < to; y += 6) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
  }
  var PAINT = {
    sea: function (x, r) {
      x.fillStyle = grad(x, 0, HZ, [[0, '#2f74c4'], [0.55, '#78b6e8'], [1, '#d8ecf7']]); x.fillRect(0, 0, W, HZ);
      var sx = W * 0.62, sy = HZ - 170, g = x.createRadialGradient(sx, sy, 10, sx, sy, 260); g.addColorStop(0, 'rgba(255,250,225,1)'); g.addColorStop(0.12, 'rgba(255,244,200,0.85)'); g.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = g; x.fillRect(0, 0, W, HZ);
      for (var i = 0; i < 14; i++) { var cx = r() * W, cy = 80 + r() * 260, cw = 120 + r() * 220; x.fillStyle = 'rgba(255,255,255,' + (0.35 + r() * 0.35) + ')'; for (var j = 0; j < 6; j++) { x.beginPath(); x.ellipse(cx + (j - 3) * cw * 0.18, cy + r() * 14, cw * (0.18 + r() * 0.12), 16 + r() * 14, 0, 0, 6.3); x.fill(); } }
      x.fillStyle = 'rgba(120,150,175,0.85)'; [[0.15, 60, 420], [0.4, 34, 260], [0.86, 48, 360]].forEach(function (s) { x.beginPath(); x.ellipse(W * s[0], HZ, s[2] / 2, s[1], 0, Math.PI, 0); x.fill(); });
      x.fillStyle = grad(x, HZ, H, [[0, '#3b86c0'], [0.25, '#1f5f9b'], [1, '#0b2f5a']]); x.fillRect(0, HZ, W, HZ);
      for (i = 0; i < 2600; i++) { var px = r() * W, py = HZ + Math.pow(r(), 1.6) * HZ, near = Math.abs(px - sx) < 160 + (py - HZ) * 0.6; x.fillStyle = 'rgba(255,255,255,' + (near ? 0.55 : 0.12) * (1 - (py - HZ) / HZ * 0.6) + ')'; x.fillRect(px, py, 6 + r() * 18, 1.5); }
    },
    lake: function (x, r) {
      x.fillStyle = grad(x, 0, HZ, [[0, '#5d97cf'], [1, '#e3eef5']]); x.fillRect(0, 0, W, HZ);
      peaks(x, r, HZ - 30, 9, 140, 300, '#8796ab', '#f4f7fa');
      ridge(x, r, HZ - 60, 40, 0.5, '#5e7a6a', HZ - 10, 4);
      pines(x, r, HZ - 8, 420, '#22402f', 18, 48);
      x.fillStyle = '#2c4a37'; x.fillRect(0, HZ - 10, W, 10);
      mirror(x, 120, H, 0.55, 'rgba(40,90,120,0.45)');
      x.fillStyle = grad(x, HZ, H, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(10,40,60,0.6)']]); x.fillRect(0, HZ, W, HZ);
    },
    aurora: function (x, r) {
      x.fillStyle = grad(x, 0, HZ, [[0, '#02040c'], [0.6, '#06142a'], [1, '#0d2a3a']]); x.fillRect(0, 0, W, HZ);
      stars(x, r, 1400, HZ - 20);
      x.globalCompositeOperation = 'lighter';
      for (var b = 0; b < 4; b++) {
        var y0 = 230 + b * 55 + r() * 30, amp = 50 + r() * 70, ph = r() * 6.3, hue = b === 3 ? 'rgba(180,90,255,' : 'rgba(70,255,150,';
        for (var px = 0; px < W; px += 3) {
          var y = y0 + amp * Math.sin(px / W * Math.PI * 2 * (2 + b) + ph) + 20 * Math.sin(px / 61 + b), h = 140 + 90 * Math.sin(px / 173 + ph * 2) ;
          var g = x.createLinearGradient(0, y - h, 0, y + 10); g.addColorStop(0, hue + '0)'); g.addColorStop(0.65, hue + (0.16 + 0.12 * Math.sin(px / 37 + b)) + ')'); g.addColorStop(1, hue + '0.5)');
          x.fillStyle = g; x.fillRect(px, y - h, 3, h + 10);
        }
      }
      x.globalCompositeOperation = 'source-over';
      ridge(x, r, HZ - 30, 26, 0.6, '#0b1620', HZ, 3);
      peaks(x, r, HZ - 6, 7, 40, 95, '#121e2a', '#5f7286');
      pines(x, r, HZ - 2, 260, '#05090d', 14, 34);
      mirror(x, 60, H, 0.6, 'rgba(8,22,32,0.5)');
    },
    snow: function (x, r) {
      x.fillStyle = grad(x, 0, HZ, [[0, '#1f6fd0'], [0.7, '#8ec3f0'], [1, '#e6f1f8']]); x.fillRect(0, 0, W, HZ);
      peaks(x, r, HZ - 20, 7, 260, 420, '#7c8aa0', '#ffffff');
      peaks(x, r, HZ - 10, 8, 120, 220, '#6b7d72', '#eef3f6');
      ridge(x, r, HZ - 30, 30, 0.4, '#5f8a4a', HZ + 30, 5);
      pines(x, r, HZ - 20, 300, '#1f3a22', 20, 54);
      x.fillStyle = grad(x, HZ - 20, H, [[0, '#6f9a4e'], [0.4, '#4f7a38'], [1, '#2b4a20']]); x.fillRect(0, HZ - 20, W, H - HZ + 20);
      for (var i = 0; i < 900; i++) { x.fillStyle = ['#f6e27a', '#ffffff', '#c79bf2', '#f29bb5'][i % 4]; x.fillRect(r() * W, HZ + r() * HZ * 0.8, 3, 3); }
    },
    city: function (x, r) {
      x.fillStyle = grad(x, 0, HZ, [[0, '#0a0f2a'], [0.6, '#2a2552'], [1, '#c96a52']]); x.fillRect(0, 0, W, HZ);
      stars(x, r, 260, HZ - 200);
      for (var layer = 0; layer < 3; layer++) {
        var base = HZ + 4, col = ['#3a3a5a', '#24243a', '#121220'][layer], px = 0;
        while (px < W) {
          var bw = 30 + r() * (70 - layer * 10), bh = 60 + r() * (layer === 2 ? 260 : 180) + (r() < 0.06 ? 160 : 0);
          x.fillStyle = col; x.fillRect(px, base - bh, bw, bh + 4);
          if (layer > 0) for (var wy = base - bh + 8; wy < base - 4; wy += 9) for (var wx = px + 4; wx < px + bw - 4; wx += 7) if (r() < 0.38) { x.fillStyle = r() < 0.8 ? 'rgba(255,214,140,' + (0.5 + r() * 0.5) + ')' : 'rgba(170,210,255,0.8)'; x.fillRect(wx, wy, 3, 4); }
          if (r() < 0.05) { x.fillStyle = '#ff3b3b'; x.fillRect(px + bw / 2 - 1, base - bh - 10, 3, 10); }
          px += bw + (layer === 2 ? 2 : 6);
        }
      }
      x.fillStyle = '#05060c'; x.fillRect(0, HZ + 4, W, HZ);
      for (var i = 0; i < 1800; i++) { var lx = r() * W, ly = HZ + 8 + Math.pow(r(), 1.5) * HZ * 0.8; x.fillStyle = r() < 0.7 ? 'rgba(255,200,120,' + (0.15 + r() * 0.35) + ')' : 'rgba(150,200,255,0.3)'; x.fillRect(lx, ly, 2 + r() * 10, 1.5); }
    },
    sakura: function (x, r) {
      x.fillStyle = grad(x, 0, HZ, [[0, '#8fb8e8'], [0.7, '#f3d7e6'], [1, '#fbeef2']]); x.fillRect(0, 0, W, HZ);
      for (var dx = -W; dx <= W; dx += W) {             // one tall cone volcano with a snow cap
        var cx = W * 0.35 + dx, y = HZ - 20; x.fillStyle = '#7f8db0'; x.beginPath(); x.moveTo(cx - 520, y); x.lineTo(cx - 70, y - 330); x.lineTo(cx + 70, y - 330); x.lineTo(cx + 520, y); x.fill();
        x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(cx - 70, y - 330); x.lineTo(cx + 70, y - 330); x.lineTo(cx + 170, y - 210); x.lineTo(cx + 90, y - 230); x.lineTo(cx + 30, y - 200); x.lineTo(cx - 40, y - 235); x.lineTo(cx - 120, y - 205); x.closePath(); x.fill();
      }
      ridge(x, r, HZ - 24, 18, 0.5, '#6f8a76', HZ, 5);
      mirror(x, 150, H, 0.5, 'rgba(120,150,190,0.35)');
      for (var i = 0; i < 46; i++) {                    // cherry trees along the near shore
        var tx = r() * W, ty = HZ + 40 + r() * 30, s = 40 + r() * 50;
        x.fillStyle = '#4a3328'; x.fillRect(tx - 3, ty - s * 0.4, 6, s * 0.7);
        for (var j = 0; j < 14; j++) { x.fillStyle = ['#f7b6c8', '#f39ab4', '#fbd3df'][j % 3]; x.beginPath(); x.arc(tx + (r() - 0.5) * s * 1.4, ty - s * 0.5 - r() * s * 0.6, s * (0.18 + r() * 0.16), 0, 6.3); x.fill(); }
      }
      x.fillStyle = '#5d7d4c'; x.fillRect(0, HZ + 64, W, H); for (i = 0; i < 1500; i++) { x.fillStyle = 'rgba(247,182,200,0.7)'; x.fillRect(r() * W, HZ + 64 + r() * HZ, 3, 2); }
    }
  };
  var cache = {}, sphere = null, mat = null, curId = 'auto', scroll = 0;
  function texture(id) {
    if (cache[id]) return cache[id];
    var c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d');
    PAINT[id](x, rng(id.length * 7919 + 17));
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
    return (cache[id] = t);
  }
  /** show view `id` round `room` in `scene` (or the room's own view for 'auto') */
  function apply(scene, room, id) {
    curId = PAINT[id] ? id : 'auto';
    ((room && room.backdrop) || []).forEach(function (m) { m.visible = curId === 'auto'; });   // a room's own near backdrop (the Study's sky plane) would cover the view
    if (curId === 'auto') { if (sphere) sphere.visible = false; return curId; }
    if (!sphere) {
      mat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: true });
      sphere = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), mat); sphere.name = 'window-view'; sphere.renderOrder = -1;
    }
    if (sphere.parent !== scene) scene.add(sphere);
    var s = room && room.size || { W: 3, D: 2.5 }, R = Math.max(9, Math.hypot(s.W || 3, s.D || 2.5) + 4.5), cx = 0, cz = 0, b = room && room.bounds;
    if (b) { cx = (b[0] + b[2]) / 2; cz = (b[1] + b[3]) / 2; R = Math.max(R, Math.hypot((b[2] - b[0]) / 2, (b[3] - b[1]) / 2) + 6); }   // a big room (the Study, the King's Hall): round all of it, so it shows only through the windows
    sphere.scale.setScalar(R); sphere.position.set(cx, 1.5, cz); sphere.rotation.y = 0;
    mat.map = texture(curId); mat.needsUpdate = true; sphere.visible = true; scroll = 0;
    return curId;
  }
  /** each frame: the train's view slides past; the aurora drifts very slowly */
  function tick(t, dt, room) {
    if (!sphere || !sphere.visible || !mat.map) return;
    if (room && room.envId === 'train') { scroll += (dt || 0.016) * 0.012; mat.map.offset.x = scroll % 1; }
    else if (curId === 'aurora') mat.map.offset.x = (t * 0.0015) % 1; else mat.map.offset.x = 0;
  }
  root.SpatialViews = { list: function () { return LIST.slice(); }, apply: apply, tick: tick, current: function () { return curId; }, version: '1.0' };
})(window);

/* Minest · Holographic Typography Lab — the Minest side (2026-11-13).
   holo-lab/index.html is the lab itself (full screen, its own three.js scene). This file opens it — from the console
   object in Spatial Home, or from the ◈ button in My World's console — and is its only link to Minest's data:
   · lists      the vocabulary lists on the Kanban (boards titled vocab / word / 单词 / 词汇), and the list the board's
                Today's Words uses, with the GPT Study "learned" marks
   · charts     every card of the EC–6 Anchor Charts board (subject = its column), today's picks first
   · knowledge  cards of boards titled knowledge / 知识
   · works      Type Workshop works (MinestBackpack.works)
   · layout     the lab's own layout, kept in MinestKnowledge 'holo:layout' (and this device as a copy)
   Messages ({holo:1}): ready → content · save → keep the layout · edit → MinestAI.patchCard on the real card ·
   open → close the lab and open the original · close. Nothing here invents data; an edit is written only to the card
   whose id the lab sends back. */
(function (root) {
  'use strict';
  if (root.SpatialHoloLab) return;
  var WEB = 'https://minest-app.vercel.app/holo-lab-2/index.html', LKEY = 'minest.holoLab.layout.v1';
  function HW() { var B = root.SpatialBridge; try { var w = B && B.hostWindow && B.hostWindow(); if (w && w.MinestAI) return w; } catch (e) {} return root; }
  function AI() { var w = HW(); return w && w.MinestAI && w.MinestAI.boards ? w.MinestAI : null; }
  function KN() { var w = HW(); return (w && w.MinestKnowledge) || root.MinestKnowledge || null; }
  function boards() { var a = AI(); try { return a ? (a.boards() || []) : []; } catch (e) { return []; } }
  function plain(s) { return String(s || '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[#*_`>|~]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function clip(s, n) { s = plain(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  var FIELD = {};                                                       // card id → the field its text came from (for edits)
  function textOf(k) { var f = k.meaning ? 'meaning' : k.titleZh ? 'titleZh' : k.desc ? 'desc' : 'meaning'; FIELD[k.id] = f; return clip(k[f] || '', 220); }
  /* 构词拆解 data for the Lab: morphemes, sense groups, the sentence by group and word (tools/cover-modes/explode.js) */
  function bdOf(k) { try { return root.MinestExplode && root.MinestExplode.breakdown ? root.MinestExplode.breakdown(k) : null; } catch (e) { return null; } }
  function tagsOf(k) { return (k.labels || k.tags || []).map(function (t) { return typeof t === 'string' ? t : (t && (t.name || t.label || t.title)) || ''; }).filter(Boolean).slice(0, 6); }
  var SUBS = [['ela', /language\s*arts|\bela\b|英语语言|reading|writing/i, 'Language Arts', '#2f6fd6'], ['math', /math/i, 'Math', '#d9463e'], ['sci', /science|科学/i, 'Science', '#2f9a5a'], ['ss', /social\s*studies|社会|history|geograph/i, 'Social Studies', '#b8862b']];
  function subOf(title) { for (var i = 0; i < SUBS.length; i++) if (SUBS[i][1].test(title || '')) return SUBS[i]; return ['other', null, 'Other', '#8a5ad0']; }

  function snapshot() {
    var out = { lists: [], charts: [], knowledge: [], works: [], layout: null, demo: false }, B = boards(), E = root.SpatialEC6 && root.SpatialEC6._;
    /* lists */
    var gs = null; try { gs = JSON.parse(localStorage.getItem('minest.gptstudy.v1') || 'null'); } catch (e) {}
    var seen = {}, addList = function (b, c) {
      var key = 'b:' + b.id + ':' + c.id; if (seen[key] || out.lists.length >= 10) return; seen[key] = 1;
      var rec = gs && gs.lists && gs.lists[key], items = (c.cards || []).filter(function (k) { return k && k.title; }).slice(0, 80).map(function (k) {
        return { id: k.id, t: +k.createdAt || 0, bd: bdOf(k), title: clip(k.title, 60), text: textOf(k), learned: !!(rec && rec.cards && rec.cards[k.id] && rec.cards[k.id].learned), tags: tagsOf(k) }; });
      if (items.length) out.lists.push({ key: key, title: clip((c.title || '') + (b.title ? ' · ' + b.title : ''), 60), source: rec ? 'gptstudy' : 'kanban', items: items });
    };
    try { var ws = E && E.wordState(); if (ws && ws.L) addList(ws.L.b, ws.L.c); } catch (e) {}
    B.forEach(function (b) { if (/vocab|word|单词|词汇/i.test(b.title || '')) (b.columns || []).forEach(function (c) { addList(b, c); }); });
    /* Anchor Charts: today's picks first, then the rest of the board */
    var cb = null; try { cb = E && E.chartsBoard && E.chartsBoard(); } catch (e) {}
    if (!cb) cb = B.filter(function (b) { return /anchor/i.test(b.title || ''); })[0] || null;
    var picked = {}; ['ela', 'math', 'sci', 'ss', 'other'].forEach(function (s) { try { var h = E && E.pick(s); if (h && h.k) picked[h.k.id] = 1; } catch (e) {} });
    var S = null; try { S = E && E.S(); } catch (e) {}
    if (cb) (cb.columns || []).forEach(function (c) {
      var sub = subOf(c.title);
      (c.cards || []).forEach(function (k) { if (!k || !k.title || out.charts.length >= 120) return;
        out.charts.push({ id: k.id, t: +k.createdAt || 0, bd: bdOf(k), sub: sub[0], subName: sub[2], ink: sub[3], title: clip(k.title, 80), text: textOf(k), today: !!picked[k.id],
          mastered: !!(S && (S.mastered || []).some(function (m) { return m.id === k.id && !m.undone; })) }); });
    });
    out.charts.sort(function (a, b) { return (b.today ? 1 : 0) - (a.today ? 1 : 0); });
    /* knowledge */
    /* knowledge: the Knowledge tree is the Kanban itself (MinestKnowledge keeps each card's parents) — every board that is
       not a vocabulary list or the Anchor Charts board, boards titled knowledge / 知识 first */
    var K = KN(), kb = B.filter(function (b) { return !(cb && b.id === cb.id) && !/vocab|word|单词|词汇/i.test(b.title || ''); });
    kb.sort(function (a, b) { return (/knowledge|知识/i.test(b.title || '') ? 1 : 0) - (/knowledge|知识/i.test(a.title || '') ? 1 : 0); });
    kb.forEach(function (b) { (b.columns || []).forEach(function (c) { (c.cards || []).forEach(function (k) { if (!k || !k.title || out.knowledge.length >= 150) return;
      var par = []; try { par = (K && K.parentOf && K.parentOf(k.id)) || []; if (!Array.isArray(par)) par = par ? [par] : []; } catch (e) {}
      out.knowledge.push({ id: k.id, t: +k.createdAt || 0, bd: bdOf(k), title: clip(k.title, 80), text: textOf(k), tags: tagsOf(k).concat([plain(c.title)]).filter(Boolean), board: clip(b.title, 40), parents: par.slice(0, 6) }); }); }); });
    /* 3D Type works */
    try { var BP = root.MinestBackpack; if (BP && BP.works) out.works = BP.works().slice(-60).reverse().map(function (it) { return { id: it.id, word: clip(it.word, 40), mode: it.mode || 'neon', look: (it.look && it.look.gas) || it.gas || 'neon' }; }); } catch (e) {}
    out.layout = loadLayout();
    return out;
  }
  function loadLayout() { var K = KN(); try { var v = K && K.get && K.get('holo:layout'); if (v) return v; } catch (e) {} try { return JSON.parse(localStorage.getItem(LKEY) || 'null'); } catch (e) { return null; } }
  function saveLayout(l) { try { localStorage.setItem(LKEY, JSON.stringify(l)); } catch (e) {} var K = KN(); try { if (K && K.set) K.set('holo:layout', l); } catch (e) {} }

  function src() {
    if (/^https?:$/.test(location.protocol)) return /\/spatial-home\//.test(location.pathname) ? '../holo-lab-2/index.html' : 'holo-lab-2/index.html';
    return WEB;
  }
  var el = null, frame = null, done = null, saveT = 0;
  function post(m) { try { frame.contentWindow.postMessage(m, '*'); } catch (e) {} }
  /* the Holographic Workbench in 知识星图 keeps its links and groups in the Cognitive Toolkit's store — this page writes
     them (same records and write-time stamps as the toolkit, so its cloud sync carries them); boards are not touched */
  var TKP = 'minest.lab.kw.', TKM = 'minest.toolkit.meta', want = null, wiki = null;
  function wbAll() { var o = {}; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf(TKP) === 0) { var kk = k.slice(TKP.length); if (/^(kr|cc):/.test(kk)) o[kk] = JSON.parse(localStorage.getItem(k)); } } } catch (e) {} return o; }
  function wbWrite(k, v) { try { if (v == null) localStorage.removeItem(TKP + k); else localStorage.setItem(TKP + k, JSON.stringify(v)); var mt = JSON.parse(localStorage.getItem(TKM) || '{}'); mt[k] = Math.max(Date.now(), (mt[k] || 0) + 1); localStorage.setItem(TKM, JSON.stringify(mt)); } catch (e) {} }
  function finish(r) {
    if (!el) return; root.removeEventListener('message', onMsg);
    var e0 = el, watch = e0.classList.contains('from-watch'); el = null; frame = null;
    if (watch) e0.style.clipPath = 'circle(0 at var(--ox) var(--oy))'; else e0.style.opacity = '0';   // folds back into the watch
    setTimeout(function () { e0.remove(); try { root.dispatchEvent(new CustomEvent('minest:holo-closed')); } catch (er) {} }, watch ? 560 : 320);
    var f = done; done = null; if (f) f(r || null);
  }
  function onMsg(e) {
    var m = e.data; if (!el || !m || m.holo !== 1 || !frame || e.source !== frame.contentWindow) return;
    if (m.op === 'ready') { if (want) post({ holo: 1, op: 'mode', id: want }); if (wiki) post({ holo: 1, op: 'wiki', topic: wiki.topic, lang: wiki.lang }); post({ holo: 1, op: 'content', data: snapshot() }); if (el && (el.classList.contains('from-watch') || wiki)) post({ holo: 1, op: 'boot' }); }   // the watch or ◉ 全息概览 already was the tap
    else if (m.op === 'wb-get') post({ holo: 1, op: 'wb', data: wbAll() });
    else if (m.op === 'wb-write' && typeof m.key === 'string' && /^(kr|cc):[A-Za-z0-9_-]+$/.test(m.key)) wbWrite(m.key, m.value);
    else if (m.op === 'toolkit') { var tw = HW(), q = { input: String(m.input || '').slice(0, 200), card: m.card || null }; finish(null); setTimeout(function () { try { var O = tw.MinestOmni || root.MinestOmni; if (O) O.openCard(q.card || 'compass', q.input); else (tw.MinestToolkitHost || root.MinestToolkitHost).open(q); } catch (er) {} }, 360); }
    else if (m.op === 'close') finish(null);
    else if (m.op === 'save' && m.layout && typeof m.layout === 'object') { clearTimeout(saveT); var l = m.layout; saveT = setTimeout(function () { saveLayout(l); }, 400); }
    else if (m.op === 'edit' && m.id) {
      var a = AI(); if (!a || !a.patchCard) { post({ holo: 1, op: 'toast', text: 'Minest 还没准备好，没有保存' }); return; }
      var patch = {}; if (typeof m.title === 'string' && m.title.trim()) patch.title = m.title.trim().slice(0, 200);
      if (typeof m.text === 'string') patch[FIELD[m.id] || 'meaning'] = m.text.slice(0, 2000);
      try { a.patchCard(m.id, patch); post({ holo: 1, op: 'toast', text: '已写回原卡片' }); } catch (er) { post({ holo: 1, op: 'toast', text: '没能写回：' + (er && er.message || er) }); return; }
      setTimeout(function () { if (el) post({ holo: 1, op: 'content', data: snapshot() }); }, 400);
    }
    else if (m.op === 'open') {
      var id = m.id;
      if (m.kind === 'work') finish({ feature: 'type3d' });
      else if (m.kind === 'list' && m.key) { var p = String(m.key).split(':'); finish({ feature: 'kanban', after: function (w) { setTimeout(function () { try { w.MinestAI.showList(p[1], p[2]); } catch (er) {} }, 120); } }); }
      else finish({ feature: 'kanban', after: id ? function (w) { setTimeout(function () { try { w.MinestAI.openCard(id); } catch (er) {} }, 120); } : null });
    }
  }
  /** open the lab; cb(null) = back where you were, cb({feature, after}) = open that in Minest */
  /** opts.mode: start in that mode (e.g. 'stars' = 知识星图) · opts.from {x,y}: unfold from that point (the knowledge watch)
      opts.wiki {topic, lang}: show that concept's Wikipedia article as a bubble map in 知识星图 (the Knowledge Graph's ◉) */
  function open(cb, opts) {
    if (el) return; done = cb || null; opts = opts || {}; want = opts.mode || null;
    wiki = opts.wiki && typeof opts.wiki.topic === 'string' && opts.wiki.topic.trim() ? { topic: opts.wiki.topic.trim().slice(0, 120), lang: opts.wiki.lang === 'zh' || opts.wiki.lang === 'en' ? opts.wiki.lang : null } : null;
    if (wiki) want = 'stars';
    el = document.createElement('div'); el.id = 'mn-holo-lab';
    el.style.cssText = 'position:fixed;inset:0;z-index:2147483620;background:#02060a;opacity:0;transition:opacity .3s';   // above Spatial Home (2147483600)
    if (opts.from) { var fx = Math.max(0, Math.min(innerWidth, opts.from.x)), fy = Math.max(0, Math.min(innerHeight, opts.from.y)); el.classList.add('from-watch'); el.style.setProperty('--ox', fx + 'px'); el.style.setProperty('--oy', fy + 'px');
      el.style.opacity = '1'; el.style.clipPath = 'circle(0 at var(--ox) var(--oy))'; el.style.transition = 'clip-path .55s cubic-bezier(.3,.7,.2,1)'; requestAnimationFrame(function () { requestAnimationFrame(function () { if (el) el.style.clipPath = 'circle(150% at var(--ox) var(--oy))'; }); }); }
    frame = document.createElement('iframe'); frame.title = '全息文字操作台 · Holographic Typography Lab'; frame.setAttribute('allow', 'fullscreen; autoplay; clipboard-write');
    frame.style.cssText = 'border:0;width:100%;height:100%;display:block'; frame.src = src(); el.appendChild(frame); document.body.appendChild(el);
    ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach(function (t) { el.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
    root.addEventListener('message', onMsg);
    requestAnimationFrame(function () { if (el) el.style.opacity = '1'; });
  }

  /* My World: a ◈ 全息操作台 button in the console (the room has the console object itself) */
  function fromMyWorld(r) {
    if (!r) return; var a = root.MinestAI;
    try { if (root.MinestUniverse && root.MinestUniverse.close) root.MinestUniverse.close(); } catch (e) {}
    if (r.feature === 'type3d' && root.MinestType3D) { root.MinestType3D.open(); return; }
    if (r.after && a) setTimeout(function () { r.after(root); }, 200);
  }
  setInterval(function () {
    var acts = document.querySelector('aside.wf .wf-acts'); if (!acts || acts.querySelector('[data-holo-lab]')) return;
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-holo-lab', ''); b.title = '全息文字操作台 · Holographic Typography Lab';
    b.innerHTML = '<i>◈</i>全息操作台'; b.addEventListener('click', function (e) { e.stopPropagation(); open(fromMyWorld); });
    acts.appendChild(b);
  }, 900);

  root.SpatialHoloLab = { open: open, close: function () { finish(null); }, isOpen: function () { return !!el; }, snapshot: snapshot, version: '1.0' };
})(window);

/* Minest · Duo fold (2026-11-13) — the host side. The Duo script marks a half-open fold (html.duo-halfopen, from the
   native hinge). This turns it into a layout mode for everything new — Spatial Home, and the pages that open in frames
   (3D Type, Typing Worlds, Times Square, the Holo Lab):
     'top'  — held upright, the hinge runs across: the scene in the top half, controls / keyboard in the bottom half
     'book' — held sideways, the hinge runs down the middle: the scene on the left, controls on the right
   html gets mf-top / mf-book, a 'minest:fold' event fires, and every frame is told ({type:'minest:fold', mode}); a frame
   that loads later asks ({type:'minest:fold?'}). For trying it on a Mac: localStorage 'minest.fold.force' = top | book. */
(function (root) {
  'use strict';
  if (root.MinestFoldHost) return;
  var mode = null;
  function compute() {
    var f = null; try { f = localStorage.getItem('minest.fold.force'); } catch (e) {}
    if (f === 'top' || f === 'book') return f;
    if (!document.documentElement.classList.contains('duo-halfopen')) return null;
    return innerHeight > innerWidth ? 'top' : 'book';
  }
  function post(to) {
    var msg = { type: 'minest:fold', mode: mode };
    if (to) { try { to.postMessage(msg, '*'); } catch (e) {} return; }
    [].forEach.call(document.querySelectorAll('iframe'), function (f) { try { f.contentWindow.postMessage(msg, '*'); } catch (e) {} });
  }
  function apply() {
    var m = compute(); if (m === mode) return; mode = m;
    var R = document.documentElement; R.classList.toggle('mf-top', m === 'top'); R.classList.toggle('mf-book', m === 'book');
    post(); try { root.dispatchEvent(new CustomEvent('minest:fold', { detail: { mode: m } })); } catch (e) {}
  }
  new MutationObserver(apply).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  root.addEventListener('resize', apply);
  root.addEventListener('minest:hinge', function () { setTimeout(apply, 60); });
  root.addEventListener('message', function (e) { if (e.data && e.data.type === 'minest:fold?' && e.source) post(e.source); });
  apply();
  root.MinestFoldHost = { mode: function () { return mode; },
    force: function (m) { try { if (m) localStorage.setItem('minest.fold.force', m); else localStorage.removeItem('minest.fold.force'); } catch (e) {} apply(); } };
})(window);


/* Minest · Spatial Home — the default things of every room, set by you (2026-11-22).
   A room's defaults: 'sh:def:<room>' in the synced store (home-store.js) =
     { v: 1, at: <when set>, fn: { <thing id>: { on: 1 | 0, p: [x, y, z], ry } }, extras: [ { uid, kind, title, p, ry } ] }
     · fn      the things that are the apps (typewriter, board, planner …): in the room or not, and where
     · extras  the furniture and fittings (desk, piano, organ …) — templates, any number of each
   Rooms: every Spatial Home environment ('victorian', 'santorini', 'studio', 'church' …) and each room of the Clun house
   ('clun:drawing', 'clun:study' …). A room opens as its defaults say; what you move afterwards is your layout
   ('bp:home:<room>', synced too). When the defaults change (here or on another device), the room is set out by them again
   the next time it is shown: the furniture and the things become the defaults; your works, My World things and display
   machines stay where you put them (they are content, not furniture). No defaults set = the room's own furnishing.
   The editor is one panel for every room. A host gives it the room it shows (Spatial Home's app.js, Clun 2.0's
   v2-objects.js); the other rooms are edited as lists here and set out when they are next opened. */
(function (root) {
  'use strict';
  if (root.SpatialHomeDefaults) return;
  var PFX = 'sh:def:';
  function store() { return root.MinestHomeStore || null; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function clone(v) { return v == null ? null : JSON.parse(JSON.stringify(v)); }
  function r3(n) { return Math.round((+n || 0) * 1000) / 1000; }

  /* the rooms the editor knows even when this page cannot show them */
  var ROOMS2 = [['studio', '音乐工作室 · Studio', 'The Studio'], ['living', '会客室 · 维多利亚客厅', 'The Drawing Room'], ['yard', '前庭 · 花园与草坪', 'The Front Yard'], ['yard-back', '后院 · 泳池与菜园', 'The Back Yard'], ['church', '大教堂 · 巴黎圣母院式', 'The Cathedral']];
  var CLUN = [['drawing', '客厅', 'Drawing Room'], ['hall', '门厅', 'Entrance Hall'], ['dining', '餐厅', 'Dining Room'], ['corridor', '后走廊', 'Rear Hall'], ['wc', '卫生间', 'Cloakroom'], ['snug', '小起居室', 'Snug'],
    ['kitchen', '厨房', 'Kitchen'], ['sun', '阳光房', 'Sun Room'], ['landing', '二楼平台', 'Landing'], ['bed2', '卧室 2', 'Bedroom 2'], ['study', '书房', 'Study'], ['bed1', '卧室 1', 'Bedroom 1'], ['bath', '浴室', 'Bathroom'],
    ['ensuite', '主卫', 'En-suite'], ['atticHall', '阁楼平台', 'Attic Landing'], ['bed4', '卧室 4', 'Bedroom 4'], ['bed3', '卧室 3 · 儿童房', 'Bedroom 3'], ['atticBath', '阁楼浴室', 'Attic Bathroom']];
  /* the things that are the apps, and furniture names for rooms this page cannot build (the page's own catalog comes first) */
  var FN = [['typewriter', '打字机', '⌨️'], ['planner', '日程本', '📘'], ['board', '布告栏', '📌'], ['album', '收藏册', '📔'], ['projector', '全息投影仪', '🔮'], ['ornament', '魔法摆件', '🌀']];
  var KINDS = { 'vic-desk': ['维多利亚书桌', '▣'], 'vic-chair': ['维多利亚书桌椅', '▣'], 'vic-exec-desk': ['总统书桌', '▣'], 'kh-desk': ['书桌', '▭'], 'kh-table': ['巴洛克长桌', '▭'], 'kh-chair': ['高背椅', '♙'],
    'vic-piano': ['三角钢琴', '🎹'], 'church-organ': ['管风琴', '🎶'], 'vic-globe': ['地球仪', '🌐'], 'vic-clock': ['落地钟', '🕰'], 'vic-tufted': ['拉扣沙发', '🛋'], 'vic-thinker': ['思想者雕像', '🗿'], 'vic-armour': ['盔甲', '🛡'],
    'kh-plinth': ['大理石柱台', '🏛'], 'kh-carpet': ['地毯', '▦'], 'kh-girandole': ['烛台', '🕯'], pedestal: ['展示台', '🏛'], wallshelf: ['墙面置物架', '🪵'], vitrine: ['玻璃展柜', '🔲'], 'tea-table': ['茶桌', '☕'], 'tea-chair': ['茶椅', '🪑'] };
  function kindName(k) { var c = (root.SpatialFurnitureCatalog || []).filter(function (x) { return x.id === k; })[0]; return (c && c.name) || (KINDS[k] && KINDS[k][0]) || k; }
  function kindIcon(k) { var c = (root.SpatialFurnitureCatalog || []).filter(function (x) { return x.id === k; })[0]; return (KINDS[k] && KINDS[k][1]) || (c && c.icon) || '▫'; }
  function isContent(e) { return !!(e && (e.ref || /^(neon|thing|machine)$/.test(e.kind))); }

  /* ---------------------------------------------------------------- the records */
  var CACHE = {};
  if (store()) store().onChange(function () { CACHE = {}; });
  function get(room) { if (room in CACHE) return CACHE[room]; var s = store(), v = s ? s.get(PFX + room) : null; v = v && typeof v === 'object' && v.v ? v : null; CACHE[room] = v; return v; }
  function put(room, rec) {
    var s = store(); if (!s) return null;
    var v = rec ? { v: 1, at: Date.now(), fn: rec.fn || {}, extras: (rec.extras || []).map(function (e) { var o = { uid: e.uid || (Date.now() % 1e9 + Math.floor(Math.random() * 1e4)), kind: e.kind, p: e.p ? e.p.map(r3) : null, ry: r3(e.ry) }; if (e.title) o.title = e.title; return o; }) } : null;
    s.set(PFX + room, v); CACHE[room] = v; return v;
  }
  /* the room as it stands now → defaults (furniture and things; content stays out) */
  function capture(L, objects) {
    var fn = {}, ex = [];
    (objects || []).forEach(function (o) {
      var l = L[o.id], g = o.group, st = l ? !!l.stashed : !!o.startStashed;
      fn[o.id] = st ? { on: 0 } : { on: 1, p: [r3(g.position.x), r3(g.position.y), r3(g.position.z)], ry: r3(g.rotation.y) };
    });
    (L.extras || []).forEach(function (e) { if (!isContent(e)) ex.push({ uid: e.uid, kind: e.kind, title: e.title, p: e.p, ry: e.ry || 0 }); });
    return { fn: fn, extras: ex };
  }
  /* a layout set out by the defaults, when they are newer than it (or the room's own furnishing has run again since).
     ctx: { known(kind) the page can build it, spot(kind) where a thing without a place stands, upV the room's furnishing version, movable } */
  function apply(room, L, ctx) {
    var d = get(room); if (!d) return null;
    var upV = ctx && ctx.upV || 0;
    if ((L.defAt || 0) >= d.at && (!upV || L.defUp === upV)) return null;
    var N = clone(L) || {};
    Object.keys(d.fn || {}).forEach(function (id) {
      var r = d.fn[id];
      if (!r || !r.on) N[id] = { stashed: true }; else if (r.p) N[id] = { p: r.p.slice(), ry: r.ry || 0 }; else if (ctx && ctx.spotFn) N[id] = { p: ctx.spotFn(id), ry: 0 }; else delete N[id];
    });
    var keep = (L.extras || []).filter(isContent), mine = [];
    (d.extras || []).forEach(function (e) {
      if (ctx && ctx.known && !ctx.known(e.kind)) return;                 // a kind this page cannot build stays in the defaults, not in the room
      var o = { uid: e.uid, kind: e.kind, p: e.p ? e.p.slice() : (ctx && ctx.spot ? ctx.spot(e.kind) : [0, 0, 0]), ry: e.ry || 0 }; if (e.title) o.title = e.title; mine.push(o);
    });
    N.extras = mine.concat(keep); N.defAt = d.at; N.showroom = 1;
    if (upV) { N.up = upV; N.defUp = upV; }
    if (ctx && ctx.movable) N.furnished = 1;
    return N;
  }

  /* ---------------------------------------------------------------- the editor */
  var CSS = '#shd{position:fixed;z-index:2147483600;right:12px;top:calc(env(safe-area-inset-top,0px) + 56px);width:min(360px,calc(100vw - 24px));max-height:calc(100% - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px) - 140px);overflow:auto;' +
    'background:rgba(253,251,247,.97);color:#2a2622;border:1px solid rgba(60,50,40,.16);border-radius:16px;box-shadow:0 14px 44px rgba(30,20,10,.22);font:13px/1.45 -apple-system,"PingFang SC","Helvetica Neue",sans-serif;padding:12px 14px 14px;-webkit-user-select:none;user-select:none;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}' +
    '#shd[hidden]{display:none}#shd h3{margin:0;font:600 15px/1.3 "Iowan Old Style",Georgia,"Songti SC",serif;flex:1}#shd .hd{display:flex;align-items:center;gap:8px;margin-bottom:8px}' +
    '#shd h4{margin:12px 0 4px;font-size:11px;letter-spacing:.08em;color:#8a8178;font-weight:600}#shd select{width:100%;font:inherit;padding:6px 8px;border-radius:10px;border:1px solid rgba(60,50,40,.2);background:#fff;color:inherit}' +
    '#shd button{font:inherit;color:inherit;background:#fff;border:1px solid rgba(60,50,40,.18);border-radius:10px;padding:5px 10px;cursor:pointer}#shd button.pri{background:#b8553f;border-color:#b8553f;color:#fff}#shd button.x{border:0;background:none;font-size:16px;padding:2px 6px;color:#8a8178}' +
    '#shd ul{list-style:none;margin:0;padding:0}#shd li{display:flex;align-items:center;gap:8px;padding:5px 2px;border-bottom:1px solid rgba(60,50,40,.07)}#shd li label{display:flex;align-items:center;gap:8px;flex:1;min-width:0;cursor:pointer}' +
    '#shd li .nm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#shd li small{color:#8a8178;font-variant-numeric:tabular-nums;white-space:nowrap}#shd li input{accent-color:#b8553f;width:16px;height:16px;margin:0}#shd li.off .nm{color:#a59d94;text-decoration:line-through}' +
    '#shd .add{display:flex;gap:6px;margin-top:8px}#shd .add select{flex:1}#shd .btns{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}#shd .sync{margin:6px 0 0;padding:6px 9px;border-radius:9px;background:rgba(60,50,40,.05);color:#6f675f;font-size:12px}' +
    '#shd .sync.ok::before{content:"☁ ";color:#3c8c5a}#shd .sync.wait::before{content:"⏳ "}#shd .sync.local::before{content:"⌂ "}#shd .note{color:#8a8178;font-size:12px;margin:8px 0 0}#shd .tag{font-size:10.5px;padding:1px 6px;border-radius:8px;background:rgba(184,85,63,.12);color:#b8553f;margin-left:4px;white-space:nowrap}' +
    '@media (prefers-color-scheme: dark){#shd{background:rgba(32,30,28,.96);color:#eee6dc;border-color:rgba(255,255,255,.12)}#shd select,#shd button{background:#2c2926;color:#eee6dc;border-color:rgba(255,255,255,.16)}#shd .sync{background:rgba(255,255,255,.06);color:#c9c0b5}#shd li{border-color:rgba(255,255,255,.07)}}';
  var el = null, H = null, cur = null, away = false;   // away: hidden while a thing is being moved from here
  function fmtP(p) { return p ? '(' + (+p[0]).toFixed(1) + ', ' + (+p[2 - (H && H.zUp ? 1 : 0)]).toFixed(1) + ')' : '自动'; }
  function deg(r) { return Math.round(((+r || 0) * 180 / Math.PI % 360 + 360) % 360) + '°'; }
  function rooms() {
    var out = [], have = {};
    ((H && H.rooms && H.rooms()) || []).forEach(function (r) { have[r.id] = 1; out.push(r); });
    ROOMS2.forEach(function (q) { if (!have[q[0]]) out.push({ id: q[0], name: q[1], group: 'Spatial Home 2.0 房间', remote: 'rooms' }); });
    CLUN.forEach(function (q) { var id = 'clun:' + q[0]; if (!have[id]) out.push({ id: id, name: q[1] + ' · ' + q[2], group: 'Clun 住宅', remote: 'clun' }); });
    return out;
  }
  function roomOf(id) { return rooms().filter(function (r) { return r.id === id; })[0] || { id: id, name: id }; }
  function catalog() {
    var seen = {}, out = [];
    ((H && H.catalog && H.catalog()) || []).forEach(function (c) { if (!seen[c.kind]) { seen[c.kind] = 1; out.push(c); } });
    Object.keys(KINDS).forEach(function (k) { if (!seen[k]) { seen[k] = 1; out.push({ kind: k, name: KINDS[k][0], icon: KINDS[k][1], away: !(H && H.known && H.known(k)) }); } });
    return out;
  }
  function fnList(live) { return live && H.fnObjects ? H.fnObjects() : FN.map(function (q) { return { id: q[0], name: q[1], icon: q[2] }; }); }
  function syncLine() {
    var s = store(); if (!s) return '<p class="sync local">这个页面没有接上同步存储</p>';
    var t = s.status(), cls = !t.online || t.pending ? 'wait' : (t.user ? 'ok' : 'local');
    return '<p class="sync ' + cls + '">' + esc(t.text) + '</p>';
  }
  function render() {
    if (!el || el.hidden) return;
    var id = cur || (H && H.current && H.current()) || 'victorian', live = !!(H && H.current && H.current() === id && H.live), R = roomOf(id), d = get(id);
    var groups = {}, order = [];
    rooms().forEach(function (r) { var g = r.group || '这个页面的房间'; if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(r); });
    var sel = '<select data-a="room">' + order.map(function (g) { return '<optgroup label="' + esc(g) + '">' + groups[g].map(function (r) { return '<option value="' + esc(r.id) + '"' + (r.id === id ? ' selected' : '') + '>' + esc(r.name) + (get(r.id) ? ' ✓' : '') + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select>';
    var h = '<div class="hd"><h3>每个房间的默认物件</h3><button class="x" data-a="close" title="关闭">✕</button></div>' + sel + syncLine();
    var fn, ex;
    if (live) { var now = H.live.state(); fn = now.fn; ex = now.extras; }
    else { fn = (d && d.fn) || {}; ex = (d && d.extras) || []; }
    h += '<h4>功能物件</h4><ul>' + fnList(live).map(function (o) {
      var r = fn[o.id], on = r ? !!r.on : !o.startStashed;
      return '<li class="' + (on ? '' : 'off') + '"><label><input type="checkbox" data-a="fn" data-id="' + esc(o.id) + '"' + (on ? ' checked' : '') + '><span class="nm">' + (o.icon || '') + ' ' + esc(o.name) + '</span></label><small>' + (on && r && r.p ? fmtP(r.p) + ' ' + deg(r.ry) : '') + '</small>' +
        (live && on ? '<button data-a="movefn" data-id="' + esc(o.id) + '" title="在房间里挪">挪</button>' : '') + '</li>';
    }).join('') + '</ul>';
    h += '<h4>家具与摆设</h4>' + (ex.length ? '<ul>' + ex.map(function (e) {
      return '<li><span class="nm" style="flex:1">' + kindIcon(e.kind) + ' ' + esc(e.title || kindName(e.kind)) + (H && H.known && !H.known(e.kind) ? '<span class="tag">在别的页面显示</span>' : '') + '</span><small>' + fmtP(e.p) + ' ' + deg(e.ry) + '</small>' +
        (live ? '<button data-a="movex" data-uid="' + e.uid + '" title="在房间里挪">挪</button>' : '') + '<button class="x" data-a="delx" data-uid="' + e.uid + '" title="从默认里去掉">✕</button></li>';
    }).join('') + '</ul>' : '<p class="note">' + (d || live ? '没有家具。' : '还没有设过：这个房间用它原来的摆设。') + '</p>');
    var cat = catalog().filter(function (c) { return live ? !c.away : true; });
    h += '<div class="add"><select data-a="kind">' + cat.map(function (c) { return '<option value="' + esc(c.kind) + '">' + (c.icon || '') + ' ' + esc(c.name) + '</option>'; }).join('') + '</select><button data-a="add">＋ 添加</button></div>';
    h += '<div class="btns">' + (live ? '<button class="pri" data-a="save">把现在的摆放存为默认</button>' : '') + (d ? '<button data-a="apply">按默认重新摆放</button><button data-a="reset">恢复出厂默认</button>' : '') +
      (!live && R.remote === 'clun' && H && H.openClun ? '<button data-a="go">去 Clun 里摆</button>' : '') + (!live && R.remote === 'rooms' && H && H.openRooms ? '<button data-a="go">打开这个房间</button>' : '') + '</div>';
    h += '<p class="note">' + (live ? '勾选、添加、去掉会马上存为这个房间的默认。在房间里挪动位置后，点「把现在的摆放存为默认」。' : '这里改的是默认清单；位置留空的会摆在房间中间，打开那个房间后可以挪好再存。') + ' 默认和你挪过的位置都跟着账号同步，在 Duo、iPhone、iPad 和网页上都一样。</p>';
    el.innerHTML = h;
  }
  /* the room shown: change it there and keep the result as the defaults */
  function saveLive(silent) { var id = H.current(); var v = put(id, H.live.state()); if (H.live.stamp) H.live.stamp(v); if (!silent && H.toast) H.toast('已存为「' + roomOf(id).name + '」的默认'); render(); }
  function editList(id, fn) { var d = get(id) || { fn: {}, extras: [] }; d = clone(d); d.fn = d.fn || {}; d.extras = d.extras || []; fn(d); put(id, d); render(); }
  function onClick(e) {
    var b = e.target.closest('[data-a]'); if (!b || b.tagName === 'SELECT' || b.tagName === 'INPUT') return;
    var a = b.getAttribute('data-a'), id = cur || H.current(), live = H.current() === id && H.live;
    if (a === 'close') { close(); return; }
    if (a === 'save') { saveLive(); return; }
    if (a === 'movefn' && live) { away = true; el.hidden = true; H.live.move({ fn: b.getAttribute('data-id') }); return; }
    if (a === 'movex' && live) { away = true; el.hidden = true; H.live.move({ uid: +b.getAttribute('data-uid') }); return; }
    if (a === 'delx') { var uid = +b.getAttribute('data-uid'); if (live) { H.live.removeExtra(uid); saveLive(true); } else editList(id, function (d) { d.extras = d.extras.filter(function (x) { return x.uid !== uid; }); }); return; }
    if (a === 'add') {
      var k = el.querySelector('[data-a="kind"]').value; if (!k) return;
      if (live) { away = true; el.hidden = true; H.live.addExtra(k, kindName(k)); return; }
      editList(id, function (d) { d.extras.push({ kind: k, title: kindName(k), p: null, ry: 0 }); }); return;
    }
    if (a === 'apply') { if (live) H.live.reapply(); else if (H.toast) H.toast('下次打开这个房间时按默认摆放'); render(); return; }
    if (a === 'reset') { var nm = roomOf(id).name; if (!root.confirm('「' + nm + '」恢复出厂默认？\n你设的默认清单会去掉，房间回到它原来的摆设（你的作品和 My World 物品会回到背包）。')) return; put(id, null); if (live) H.live.restore(); render(); return; }
    if (a === 'go') { var R = roomOf(id); close(); if (R.remote === 'clun') H.openClun(id.slice(5)); else H.openRooms(id); }
  }
  function onChange(e) {
    var t = e.target, a = t.getAttribute('data-a'), id = cur || H.current(), live = H.current() === id && H.live;
    if (a === 'room') { cur = t.value; var r = roomOf(cur); if (H.go && !r.remote && cur !== H.current()) H.go(cur); render(); return; }
    if (a === 'fn') {
      var fid = t.getAttribute('data-id'), on = t.checked;
      if (live) { H.live.setFn(fid, on); saveLive(true); }
      else editList(id, function (d) { var r = d.fn[fid] || {}; r.on = on ? 1 : 0; d.fn[fid] = r; });
    }
  }
  function open(host, room) {
    H = host || H;
    if (!el) {
      if (!document.getElementById('shd-css')) { var s = document.createElement('style'); s.id = 'shd-css'; s.textContent = CSS; document.head.appendChild(s); }
      el = document.createElement('div'); el.id = 'shd'; el.hidden = true; (H.mount || document.body).appendChild(el);
      el.addEventListener('click', onClick); el.addEventListener('change', onChange);
      ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'wheel', 'keydown'].forEach(function (t) { el.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
      if (store()) store().onChange(function () { if (el && !el.hidden && !el.contains(document.activeElement)) render(); });
      setInterval(function () { if (el && !el.hidden && !el.contains(document.activeElement)) { var p = el.querySelector('.sync'), s = store(); if (p && s) p.textContent = s.status().text; } }, 3000);
    }
    cur = room || (H.current && H.current()) || null; el.hidden = false; render();
  }
  function close() { if (el) el.hidden = true; if (H && H.onClose) H.onClose(); }

  root.SpatialHomeDefaults = {
    version: '1.0', get: get, put: put, capture: capture, apply: apply, isContent: isContent, kindName: kindName, rooms: rooms, CLUN: CLUN,
    time: function (room) { var d = get(room); return d ? d.at : 0; },
    open: open, close: close, isOpen: function () { return !!(el && !el.hidden); }, refresh: render,
    /* the host's room changed under the editor (a thing was moved, the room was switched): show it again */
    edited: function (how) {
      if (away) { away = false; if (el) el.hidden = false; if (how === 'ok' || how === 'stash') saveLive(true); }   // a move begun here ends: kept as the defaults
      if (el && !el.hidden) render();
    }
  };
})(window);

/* Minest · Spatial Home — the bridge to the features that already exist.
   Nothing is re-made here. The Minest app (index.html, the same build the user already has) runs in one frame that
   stays loaded behind the room; a thing in the room calls that app's own entry function and shows the frame. Leaving
   only hides the frame, so whatever was open keeps its state.
   A target is { id, label, kind: 'host' | 'page', … }:
     host: test(w) → the entry exists in this build · open(w) · isOpen(w) · close(w)
     page: url (a page of this repo, shown in a second frame)
   Entries were read from the code, not guessed:
     MinestHermes / MinestKeyflow / MinestTypingWorlds / MinestRoutine  (main branch builds; not in the duo-v1 build)
     MinestPetRaising.open  ·  MinestUniverse.open/close/isOpen  ·  MinestOpenWorldsModal  ·  Kanban = the app itself */
(function (root) {
  'use strict';
  var APP_KEY = 'minest.spatialHome.app';

  function has(w, name, fn) { try { return !!(w[name] && typeof w[name][fn || 'open'] === 'function'); } catch (e) { return false; } }
  function mod(name, label, note) {
    return {
      id: name, label: label, kind: 'host', entry: 'window.' + name + '.open()', note: note,
      test: function (w) { return has(w, name); }, open: function (w) { w[name].open(); },
      isOpen: function (w) { return has(w, name, 'isOpen') ? !!w[name].isOpen() : true; },
      close: function (w) { if (has(w, name, 'close')) w[name].close(); }
    };
  }
  var PET_OV = 'minest-pet-raising-overlay', WORLDS_OV = 'mn-worlds-modal-69';
  /* Rings opens from the board's own button (React); a hidden copy still answers .click() */
  function ringsBtn(w) { try { var a = [].slice.call(w.document.querySelectorAll('button[aria-label="Activity Rings & Badges"]')); return a.filter(function (b) { return b.offsetWidth; })[0] || a[0] || null; } catch (e) { return null; } }

  var FEATURES = {
    /* entry update: the typewriter is the classic typewriter only (Hermes 3000); 3D typing moved to the quill */
    type: { title: 'Typewriter', targets: [mod('MinestHermes', 'Hermes 3000 经典打字机')],
      missing: '这个构建里没有经典打字机（window.MinestHermes）。' },
    /* the quill: Minest's 3D Type (window.MinestType3D, tools/type3d/patch_type3d.py) = the type3d/ worlds — Filament (the Westworld
       machine), Firework, Topiary, Saber, Quill, Neon, Book. A build without the module still gets the same page: next to the app
       when it ships type3d/, otherwise the live one (exactly what MinestType3D itself falls back to). Not Typing Worlds. */
    type3d: { title: '3D Type', targets: [mod('MinestType3D', '3D Type · 立体打字'),
      { id: 'type3d', label: '3D Type · 立体打字', kind: 'page', url: '../type3d/index.html', web: 'type3d/index.html', flat: 'https://minest-app.vercel.app/type3d/index.html', entry: 'type3d/index.html' },   // the iOS bundle has no type3d/: the live page
      { id: 'type3d-live', label: '3D Type · 立体打字', kind: 'page', abs: 'https://minest-app.vercel.app/type3d/index.html', fallback: true, entry: 'https://minest-app.vercel.app/type3d/index.html' }],
      missing: '没有找到 3D Type（window.MinestType3D 或 type3d/ 页面）。' },
    drive: { title: 'Knowledge Drive', targets: [{
      id: 'MinestDrive', label: 'Knowledge Drive', kind: 'host', entry: "window.MinestDrive.open({ source: { type: 'workspace' } })",
      test: function (w) { return has(w, 'MinestDrive'); },
      open: function (w) { if (!w.document.querySelector('.kd-root')) w.MinestDrive.open({ source: { type: 'workspace' } }); },
      isOpen: function (w) { return !!w.document.querySelector('.kd-root'); }, close: function (w) { w.MinestDrive.close(); }
    }], missing: '这个构建里没有 Knowledge Drive（window.MinestDrive）。' },
    rings: { title: 'Rings', targets: [{
      id: 'Rings', label: 'Activity Rings & Badges', kind: 'host', entry: 'the app\'s own “Activity Rings & Badges” button',
      test: function (w) { return !!ringsBtn(w); },
      open: function (w) { if (!w.document.querySelector('.minest-activity-modal-shell')) ringsBtn(w).click(); },
      isOpen: function (w) { return !!w.document.querySelector('.minest-activity-modal-shell'); },
      close: function (w) { var m = w.document.querySelector('.minest-activity-modal-shell'), c = m && m.querySelector('button[aria-label="Close"]'); if (c) c.click(); }
    }], missing: '没有找到 Rings（“Activity Rings & Badges” 按钮）。' },
    knowledge: { title: 'Knowledge', targets: [{
      id: 'MinestKnowledgeHub', label: 'Knowledge 知识', kind: 'host', entry: 'window.MinestKnowledgeHub.open()',
      test: function (w) { return has(w, 'MinestKnowledgeHub'); },
      open: function (w) { if (!w.document.querySelector('.kh')) w.MinestKnowledgeHub.open(); },
      isOpen: function (w) { return !!w.document.querySelector('.kh'); }, close: function (w) { if (w.document.querySelector('.kh')) w.MinestKnowledgeHub.close(); }
    }], missing: '这个构建里没有 Knowledge（window.MinestKnowledgeHub）。' },
    carplay: { title: 'CarPlay', targets: [{
      id: 'MinestCarFlash', label: '车载闪卡 · CarPlay', kind: 'host', entry: 'window.MinestCarFlash.open()',
      test: function (w) { return has(w, 'MinestCarFlash'); }, open: function (w) { if (!w.document.querySelector('.cf-ov')) w.MinestCarFlash.open(); },
      isOpen: function (w) { return !!w.document.querySelector('.cf-ov'); }, close: function (w) { w.MinestCarFlash.close(); }
    }], missing: '这个构建里没有车载闪卡（window.MinestCarFlash）。' },
    routine: { title: 'Liquid Routine', targets: [mod('MinestRoutine', 'Liquid Routine 日程')],
      missing: '这个构建里没有 Liquid Routine（window.MinestRoutine 只在 main 分支的构建里）。' },
    pet: { title: 'Pet Raising', targets: [{
      id: 'MinestPetRaising', label: '宠物养成', kind: 'host', entry: 'window.MinestPetRaising.open()',
      test: function (w) { return has(w, 'MinestPetRaising'); }, open: function (w) { w.MinestPetRaising.open(); },
      isOpen: function (w) { return !!w.document.getElementById(PET_OV); },
      close: function (w) { var o = w.document.getElementById(PET_OV); if (o) o.remove(); w.document.documentElement.classList.remove('pet-raising-open'); }
    }], missing: '这个构建里没有 MinestPetRaising。' },
    kanban: { title: 'Kanban', targets: [{
      id: 'Kanban', label: 'Kanban 看板', kind: 'host', entry: 'the app itself (#root), every overlay closed', base: true,
      test: function (w) { return !!w.document.getElementById('root'); }, open: function () {}, isOpen: function () { return true; }, close: function () {}
    }], missing: '没有找到看板（#root）。' },
    /* the EC–6 board opens its own panel in the room; what it opens from there is the Kanban (a card) */
    ec6board: { title: 'EC–6 Board', targets: [{
      id: 'MinestAI', label: 'EC–6 布告栏（读写 Kanban）', kind: 'host', entry: 'window.MinestAI (boards / openCard / patchCard / updateBoard / rateCard)', base: true,
      test: function (w) { return !!(w.MinestAI && w.MinestAI.boards); }, open: function () {}, isOpen: function () { return true; }, close: function () {}
    }], missing: '没有找到 Kanban 的数据接口（window.MinestAI）。' },
    /* Daily Typing (Mochi's step): Typing Worlds itself */
    typingworlds: { title: 'Typing Worlds', targets: [mod('MinestTypingWorlds', 'Typing Worlds')], missing: '这个构建里没有 Typing Worlds（window.MinestTypingWorlds）。' },
    /* the ChatGPT study report is pasted into the car flashcards' own 📥 panel (MinestGPTStudy.importReport) */
    report: { title: 'ChatGPT report', targets: [{
      id: 'MinestCarFlash', label: '导入 ChatGPT 学习报告', kind: 'host', entry: 'MinestCarFlash.open() → 📥 导入',
      test: function (w) { return has(w, 'MinestCarFlash'); },
      open: function (w) { w.MinestCarFlash.open(); setTimeout(function () { var b = w.document.querySelector('[data-cf-import-open]'); if (b) b.click(); }, 80); },
      isOpen: function (w) { return !!w.document.querySelector('.cf-ov'); },
      close: function (w) { if (has(w, 'MinestCarFlash', 'close')) w.MinestCarFlash.close(); }
    }], missing: '这个构建里没有车载闪卡（MinestCarFlash）——导入学习报告的面板在那里。' },
    lists: { title: 'Lists', targets: [{
      id: 'MinestUniverse', label: 'My World · 清单总览', kind: 'host', entry: 'window.MinestUniverse.open()',
      test: function (w) { return has(w, 'MinestUniverse'); }, open: function (w) { w.MinestUniverse.open(); },
      isOpen: function (w) { return !!w.MinestUniverse.isOpen(); }, close: function (w) { w.MinestUniverse.close(); }
    }], missing: '这个构建里没有 MinestUniverse。' },
    holo: { title: 'Hologram', targets: [
      { id: 'hologram', label: '全息展示（独立原型）', kind: 'page', url: '../hologram-2/index.html', web: 'hologram-2/index.html', flat: 'https://minest-app.vercel.app/hologram-2/index.html', entry: 'hologram-2/index.html' }   // the iOS bundle: the live page
    ], missing: '没有找到 hologram/ 原型。' },
    portal: { title: 'Worlds', targets: [{
      id: 'MinestOpenWorldsModal', label: '主题世界 · 传送门', kind: 'host', entry: 'window.MinestOpenWorldsModal()',
      test: function (w) { return typeof w.MinestOpenWorldsModal === 'function'; },
      open: function (w) { if (!w.document.getElementById(WORLDS_OV)) w.MinestOpenWorldsModal(); },
      sticky: true,   // a world opened from the modal replaces it; only ⌂ Home leaves
      isOpen: function (w) { return !!w.document.getElementById(WORLDS_OV); },
      close: function (w) { var o = w.document.getElementById(WORLDS_OV); if (o) o.remove(); }
    }, { id: 'worlds', label: '世界大厅 worlds.html', kind: 'page', url: '../worlds.html', web: 'worlds.html', flat: 'worlds.html', entry: 'worlds.html' }],
      missing: '没有找到世界入口。' }
  };

  /* Two ways to run:
     · embedded (inside the Minest page, put in by tools/spatial-home/patch_spatial_home.py): the app IS this window;
       a host target opens right here, Spatial Home hides itself over it, ⌂ Home brings it back.
     · standalone (spatial-home/index.html): the app is loaded once into a frame behind the room. */
  var EMBED = !!root.__SPATIAL_HOME_EMBEDDED__;
  var wrap, hostFrame, pageFrame, pill, hostState = EMBED ? 'ready' : 'idle', waiters = [], current = null, poll = 0, seenOpen = false, onLeave = null, onShow = null;

  function appUrl() {
    if (EMBED) return location.href.split('#')[0];
    var u = '../index.html';
    try { var q = new URLSearchParams(location.search).get('app') || localStorage.getItem(APP_KEY); if (q) u = q; } catch (e) {}
    try { var abs = new URL(u, location.href); if (abs.origin !== location.origin) return new URL('../index.html', location.href).href; return abs.href; } catch (e) { return '../index.html'; }
  }
  function hw() { if (EMBED) return root; try { return hostFrame && hostFrame.contentWindow; } catch (e) { return null; } }
  function hostReady() { var w = hw(); try { return !!(w && w.document && w.document.readyState === 'complete' && w.document.getElementById('root')); } catch (e) { return false; } }
  /* a page target's address: next to the app page on the web; the iOS bundle is flat (hologram.html, worlds.html) */
  function pageUrl(t) {
    if (t.abs) return t.abs;
    if (!EMBED) return new URL(t.url, location.href).href;
    var web = /^https?:$/.test(location.protocol);
    return new URL(web ? t.web : t.flat, location.href).href;
  }

  var reading = false, fullButton, exitButton, controlsTimer = 0, readingFocus = null, nativeReading = false, watchedDocuments = [];
  var readingSelectors = 'button,[role="button"],[role="toolbar"],header.iphone-topbar,.ios-bottom-tab-bar,.mn-bdock,#minest-mini-pet-p0,#cs-btn,#sh-top,#sh-labels,#sh-stick,#sh-hint,#sh-credit,#sh-pill,#sh-reading-enter,#sh-dock,#sh-settings,#sh-pack,#sh-edit,#sh-card,#sh-toast,#sh-skip';
  function readingDocument(doc, on, outer) {
    try {
      var style = doc.getElementById('sh-reading-style');
      if (!style) {
        style = doc.createElement('style'); style.id = 'sh-reading-style';
        style.textContent = readingSelectors.split(',').map(function (s) { return 'html.sh-reading ' + s; }).join(',') + '{visibility:hidden!important;pointer-events:none!important}' +
          'html.sh-reading body .mn-bdock.mn-bdock,html.sh-reading body .mn-bdock.mn-bdock::before,html.sh-reading body .mn-bdock.mn-bdock::after{display:none!important;visibility:hidden!important;pointer-events:none!important}' +
          (outer ? 'html.sh-reading #sh-reading-exit{display:block!important;visibility:visible!important;pointer-events:auto!important}' : '');
        doc.head.appendChild(style);
      }
      doc.documentElement.classList.toggle('sh-reading', on);
    } catch (e) {}
  }
  function syncReading() {
    readingDocument(document, reading, true);
    [hostFrame, pageFrame].forEach(function (f) { if (f) try { readingDocument(f.contentDocument, reading, false); } catch (e) {} });
  }
  function wakeControls() {
    if (!pill || pill.hidden || reading) return;
    pill.classList.remove('sh-control-idle'); fullButton.classList.remove('sh-control-idle');
    clearTimeout(controlsTimer);
    controlsTimer = setTimeout(function () {
      pill.classList.add('sh-control-idle'); fullButton.classList.add('sh-control-idle');
    }, 2400);
  }
  function watchActivity(doc) {
    if (!doc || watchedDocuments.indexOf(doc) !== -1) return;
    watchedDocuments.push(doc);
    ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'keydown', 'focusin'].forEach(function (event) {
      doc.addEventListener(event, wakeControls, { capture: true, passive: true });
    });
    doc.addEventListener('keydown', function (e) { if (reading && e.key === 'Escape') { e.preventDefault(); setReading(false); } }, true);
  }
  function watchFrame(frame) {
    frame.addEventListener('load', function () {
      try { watchActivity(frame.contentDocument); } catch (e) {}
      syncReading();
    });
  }
  function setReading(on) {
    on = !!on; if (reading === on) return;
    reading = on;
    if (on) readingFocus = document.activeElement;
    exitButton.hidden = !on; syncReading();
    if (on) {
      clearTimeout(controlsTimer); exitButton.focus({ preventScroll: true });
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        try {
          var request = document.documentElement.requestFullscreen();
          if (request && request.then) request.then(function () { nativeReading = true; if (!reading && document.exitFullscreen) document.exitFullscreen().catch(function () {}); }).catch(function () {});
        } catch (e) {}
      }
    } else {
      if (nativeReading && document.fullscreenElement && document.exitFullscreen) { try { document.exitFullscreen().catch(function () {}); } catch (e) {} }
      nativeReading = false; wakeControls();
      if (readingFocus && readingFocus.isConnected) try { readingFocus.focus({ preventScroll: true }); } catch (e) {}
    }
  }
  function init(o) {
    wrap = o.wrap; pill = o.pill; pill.setAttribute('aria-label', '回到 Spatial Home'); onLeave = o.onLeave; onShow = o.onShow;
    fullButton = document.createElement('button'); fullButton.id = 'sh-reading-enter'; fullButton.type = 'button';
    fullButton.textContent = '⛶'; fullButton.title = '全屏 · 纯净阅览'; fullButton.setAttribute('aria-label', fullButton.title); fullButton.hidden = true;
    exitButton = document.createElement('button'); exitButton.id = 'sh-reading-exit'; exitButton.type = 'button';
    exitButton.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h5V4M9 9 3 3M20 9h-5V4M15 9l6-6M4 15h5v5M9 15l-6 6M20 15h-5v5M15 15l6 6"/></svg>'; exitButton.title = '退出全屏'; exitButton.setAttribute('aria-label', '退出全屏'); exitButton.hidden = true;
    document.body.appendChild(fullButton); document.body.appendChild(exitButton);
    fullButton.addEventListener('click', function (e) { e.stopPropagation(); setReading(true); });
    exitButton.addEventListener('click', function (e) { e.stopPropagation(); setReading(false); });
    document.addEventListener('fullscreenchange', function () { if (reading && nativeReading && !document.fullscreenElement) setReading(false); });
    watchActivity(document);
    pill.addEventListener('click', function (e) { e.stopPropagation(); setReading(false); leave('home'); });
    pill.addEventListener('mouseenter', function () { pill.textContent = '⌂'; });
    pill.addEventListener('mouseleave', function () { if (pill.classList.contains('mini')) pill.textContent = '⌂'; });
  }
  /* load the app once (standalone only); resolve with its window (or null if it never comes up) */
  function load() {
    if (hostState === 'ready') return Promise.resolve(hw());
    return new Promise(function (res) {
      waiters.push(res);
      if (hostState === 'loading') return;
      hostState = 'loading';
      hostFrame = document.createElement('iframe'); hostFrame.className = 'sh-frame'; hostFrame.title = 'Minest'; hostFrame.setAttribute('allow', 'camera; microphone; fullscreen; autoplay; clipboard-write');
      watchFrame(hostFrame); hostFrame.src = appUrl(); wrap.appendChild(hostFrame);
      var t0 = Date.now(), iv = setInterval(function () {
        var ok = hostReady();
        if (ok || Date.now() - t0 > 45000) {
          clearInterval(iv); hostState = ok ? 'ready' : 'failed';
          var w = ok ? hw() : null; waiters.splice(0).forEach(function (f) { f(w); });
          if (!ok) { hostFrame.remove(); hostFrame = null; hostState = 'idle'; }
          root.dispatchEvent(new CustomEvent('spatialhome:host', { detail: { ready: ok } }));
        }
      }, 200);
    });
  }
  function state() { return hostState; }
  /* which targets of a feature exist in this build (needs the app loaded for host targets) */
  function available(feature) {
    var f = FEATURES[feature], w = hostState === 'ready' ? hw() : null;
    var ok = f.targets.filter(function (t) { if (t.kind === 'page') return pageOK(t); try { return !!(w && t.test(w)); } catch (e) { return false; } });
    var first = ok.filter(function (t) { return !t.fallback; });
    if (feature === 'type3d') return (first.length ? first : ok).slice(0, 1);        // one way in: the module, else its page
    return first.length ? first : ok;
  }
  /* a page target counts once the page is known to be there (a build may not ship it, e.g. hologram/ is not on main) */
  var probed = {};
  function pageOK(t) {
    if (t.abs) return true;                                           // another site: nothing to ask, it is the last resort
    var u = pageUrl(t);
    if (!/^https?:$/.test(location.protocol)) return true;          // the app bundle: no way to ask, the file list decides
    if (probed[u] === undefined) {
      probed[u] = null;
      try { fetch(u, { method: 'HEAD', cache: 'no-store' }).then(function (r) { probed[u] = r.ok; }, function () { probed[u] = false; }).then(function () { root.dispatchEvent(new CustomEvent('spatialhome:host', { detail: { ready: true } })); }); } catch (e) { probed[u] = false; }
    }
    return probed[u] !== false;
  }
  function needsHost(feature) { return !EMBED && FEATURES[feature].targets.some(function (t) { return t.kind === 'host'; }); }

  function allHost() { var a = []; Object.keys(FEATURES).forEach(function (k) { FEATURES[k].targets.forEach(function (t) { if (t.kind === 'host' && !t.base) a.push(t); }); }); return a; }
  function closeOthers(keep) {
    var w = hw(); if (!w) return;
    allHost().forEach(function (t) { if (t === keep) return; try { if (t.test(w) && t.isOpen(w) && (t.id !== 'MinestUniverse' || !keep || keep.id !== 'MinestUniverse')) t.close(w); } catch (e) {} });
    try { if (w.MinestOia && w.MinestOia.isOpen && w.MinestOia.isOpen() && (!keep || keep.id !== 'MinestOpenWorldsModal')) w.MinestOia.close(); } catch (e) {}
  }
  /* Duo build, outer-screen size: the app starts under its Glance page (.duo-gl), which would cover the feature.
     Its own "完整 App ›" button (.duo-full) is pressed, as a user would. */
  function clearGlance(w) {
    try { var g = w.document.querySelector('.duo-gl'); if (g && !g.hidden && w.getComputedStyle(g).display !== 'none') { var b = g.querySelector('.duo-full'); if (b) b.click(); } } catch (e) {}
  }
  /* show a target. Returns false if it could not be opened. */
  function show(t) {
    var w = hw();
    if (t.kind === 'host') {
      if (!w) return false;
      try { clearGlance(w); closeOthers(t); if (!t.isOpen(w) || t.base) t.open(w); } catch (e) { if (root.console) console.warn('Spatial Home: entry failed', t.id, e); return false; }
      if (pageFrame) pageFrame.classList.remove('on');
      if (EMBED) wrap.classList.remove('on');
      else { hostFrame.classList.add('on'); wrap.classList.add('on'); try { hostFrame.focus(); w.focus(); } catch (e2) {} }
    } else {
      if (!pageFrame) { pageFrame = document.createElement('iframe'); pageFrame.className = 'sh-frame'; pageFrame.setAttribute('allow', 'camera; microphone; fullscreen; autoplay; xr-spatial-tracking; accelerometer; gyroscope'); watchFrame(pageFrame); wrap.appendChild(pageFrame); }
      var abs = pageUrl(t);
      if (pageFrame.dataset.url !== abs) { pageFrame.dataset.url = abs; pageFrame.src = abs; }
      pageFrame.classList.add('on'); if (hostFrame) hostFrame.classList.remove('on'); wrap.classList.add('on');
    }
    current = t; seenOpen = false; pill.hidden = false; pill.classList.remove('mini'); pill.textContent = '⌂';
    clearTimeout(pill._mini); fullButton.hidden = false; wakeControls();
    if (onShow) onShow(t);
    clearInterval(poll);
    if (t.kind === 'host' && !t.base && !t.sticky) poll = setInterval(function () {          // the feature's own ✕ brings you home
      var open = false; try { open = t.isOpen(hw()); } catch (e) {}
      if (open) seenOpen = true; else if (seenOpen) leave('closed');
    }, 250);
    return true;
  }
  function isLive(t) { if (t.kind !== 'host' || t.base) return false; try { var w = hw(); return !!(w && t.test(w) && t.isOpen(w)); } catch (e) { return false; } }
  function leave(why) { if (!current) return; clearInterval(poll); var t = current; current = null; if (onLeave) onLeave(t, why); }
  function hide() { setReading(false); clearTimeout(controlsTimer); clearTimeout(pill._mini); pill.hidden = true; if (fullButton) fullButton.hidden = true; wrap.classList.remove('on'); if (hostFrame) hostFrame.classList.remove('on'); if (pageFrame) pageFrame.classList.remove('on'); }
  /* leave Spatial Home for the plain app (the board): what the room opened is put away the feature's own way */
  function release() { clearInterval(poll); current = null; closeOthers(null); hide(); }

  /* the MacBook in the Alpine Meadow office (laptop.js) runs this same app page in its screen, framed, and asks it for a
     feature: ?mnLaptop=<feature> on load, or a message { mnLaptop: <feature> } later. The framed page opens it on itself
     (a page target: the page itself goes there). */
  (function () {
    var framed = false; try { framed = root.top !== root; } catch (e) { framed = true; }
    if (!framed) return;
    function openHere(f) {
      if (!f || !FEATURES[f]) return; var tries = 0;
      (function go() {
        var av = []; try { av = available(f); } catch (e) {}
        if (!av.length || !document.getElementById('root')) { if (++tries < 160) setTimeout(go, 250); return; }
        var t = av[0];
        if (t.kind === 'page') { try { location.href = pageUrl(t); } catch (e) {} return; }
        try { clearGlance(root); closeOthers(t); if (!t.isOpen(root) || t.base) t.open(root); } catch (e) { if (root.console) console.warn('Spatial Home laptop: could not open', f, e); }
        [600, 1800, 4000].forEach(function (ms) { setTimeout(function () { try { clearGlance(root); } catch (e) {} }, ms); });   // the Duo's Glance page comes up after load: past it to the app
      })();
    }
    var q = null; try { q = new URLSearchParams(location.search).get('mnLaptop'); } catch (e) {}
    if (q) { if (document.readyState === 'complete') openHere(q); else root.addEventListener('load', function () { openHere(q); }); }
    root.addEventListener('message', function (e) { var m = e.data; if (m && typeof m.mnLaptop === 'string') openHere(m.mnLaptop); });
  })();
  root.SpatialBridge = { FEATURES: FEATURES, EMBED: EMBED, init: init, setReading: setReading, load: load, state: state, available: available, isLive: isLive, needsHost: needsHost, show: show, hide: hide, leave: leave, release: release, appUrl: appUrl, current: function () { return current; }, hostWindow: hw };
})(window);

/* Minest · Spatial Home V1.0 (Phase 1 + 2) — "The Room Is the Interface. Objects Are the Apps."
   Explore (walk, first / third person) and Desk (seated, fixed) modes; a thing is tapped → the camera goes to it →
   it answers (set(k)) → the existing feature opens over the room (bridge.js) → leaving brings back the exact view. */
(function () {
  'use strict';
  var THREE = window.THREE, B = window.SpatialBridge, KEY = 'minest.spatialHome.v1', EMBED = B.EMBED, API = null;
  if (window.MinestSpatialHome) return;
  var MARKUP =
    '<canvas id="sh-gl" tabindex="0" aria-label="Santorini Atelier"></canvas><div id="sh-loadcover" hidden aria-hidden="true"><b></b></div><div id="sh-labels" aria-hidden="true"></div>' +
    '<div id="sh-top"><div class="sh-brand"><strong>Minest</strong><span id="sh-brandName">Santorini Atelier</span></div>' +
    '<div class="sh-seg" id="sh-modeSeg" role="tablist" aria-label="模式"><button type="button" data-mode="explore" role="tab">Explore</button><button type="button" data-mode="desk" role="tab">Desk</button></div>' +
    '<button type="button" class="sh-ic" id="sh-packBtn" title="背包 · 布置">🎒</button><button type="button" class="sh-ic" id="sh-envBtn" title="切换环境">🌐</button><button type="button" class="sh-ic" id="sh-viewsBtn" title="窗外风景">🪟</button><button type="button" class="sh-ic" id="sh-sitBtn" title="坐下 / 起立（C）">🪑</button><button type="button" class="sh-ic" id="sh-viewBtn" title="第一 / 第三人称">👤</button><button type="button" class="sh-ic" id="sh-setBtn" title="设置">⚙</button><button type="button" class="sh-ic" id="sh-dockBtn" title="显示 Dock" aria-label="显示 Dock" aria-controls="mn-main-dock" aria-pressed="false">Dock</button><button type="button" class="sh-ic" id="sh-readingBtn" title="全屏 · 纯净阅览" aria-label="全屏 · 纯净阅览">⛶</button><button type="button" class="sh-ic" id="sh-menuBtn" title="显示 / 收起按钮" aria-expanded="false">≡</button>' +
    (EMBED ? '<button type="button" class="sh-ic" id="sh-exitBtn" title="进入完整的 Minest">✕</button>' : '') + '</div>' +
    '<button type="button" id="sh-skip" hidden>跳过动画 ›</button><div id="sh-dock" role="toolbar" aria-label="功能入口"></div><div id="sh-hint"></div><div id="sh-stick" aria-hidden="true"><i></i></div>' +
    '<div id="sh-settings" hidden><h3>Spatial Home</h3>' +
    '<label>默认进入<select id="sh-optDefault"><option value="last">上次离开时的模式</option><option value="explore">Explore · 行走探索</option><option value="desk">Desk · 办公桌前</option></select></label>' +
    (EMBED ? '<label class="row"><input type="checkbox" id="sh-optBoot"> 打开 Minest 时先进入这间房间</label>' : '') +
    '<label class="row"><input type="checkbox" id="sh-optMotion"> 减少动画（转场直接到位）</label>' +
    '<label>光线<select id="sh-optTime"><option value="auto">跟随本地时间</option><option value="day">白天</option><option value="dusk">黄昏</option><option value="night">夜晚</option></select></label>' +
    '<label>书桌椅<select id="sh-optDesk"><option value="classic">原版（跟随环境）</option><option value="president">总统桌椅</option><option value="studio">Mac Studio 苹果风</option></select></label>' +
    '<label>Rings 勋章<select id="sh-optMedal"><option value="box">桌边木质勋章盒</option><option value="wall">墙面勋章展示板</option></select></label>' +
    (EMBED ? '' : '<label class="row"><input type="checkbox" id="sh-optPreload"> 进入后在后台预载 Minest 功能</label>') +
    '<div class="sh-build"><span id="sh-hostDot"></span><span id="sh-hostText"></span></div><ul id="sh-featList"></ul>' +
    '<div class="sh-build"><span id="sh-syncText"></span></div><button type="button" class="sh-btn" id="sh-defaultsBtn">🏠 每个房间的默认物件…</button>' +
    '<button type="button" class="sh-btn ghost" id="sh-resetLayout">恢复这个环境的默认摆放</button><button type="button" class="sh-btn" id="sh-setClose">好</button>' + (EMBED ? '<button type="button" class="sh-btn ghost" id="sh-setExit">进入完整的 Minest</button>' : '') + '</div>' +
    '<div id="sh-edit" hidden><b id="sh-editName"></b><span id="sh-editHint"></span><div class="row"><button type="button" data-e="rot" title="转 90°">⟲90</button><button type="button" data-e="rot15" title="转 15°">↻15</button><button type="button" data-e="stash" class="del" title="从房间移除（可在背包里找回） · Delete">移除</button><button type="button" data-e="cancel" title="取消">✕</button><button type="button" data-e="ok" class="pri" title="放好了 (Enter)">✓</button></div></div>' +
    '<div id="sh-card" hidden></div><div id="sh-toast" hidden></div><div id="sh-credit"></div>';

  function mount() {
  if (API) return API;
  var body = document.createElement('div'); body.id = 'mn-sh'; body.hidden = true; body.innerHTML = MARKUP; document.body.appendChild(body);
  function made(tag, id, html) { var e = document.getElementById(id); if (!e) { e = document.createElement(tag); e.id = id; if (html) e.innerHTML = html; document.body.appendChild(e); } return e; }
  made('div', 'sh-host'); made('div', 'sh-veil');
  var pillEl = made('button', 'sh-pill', '⌂'); pillEl.type = 'button'; pillEl.title = '回到 Spatial Home'; pillEl.hidden = true;
  var $ = function (id) { return document.getElementById('sh-' + id); };
  var canvas = $('gl');

  /* ------------------------------------------------------------ settings (kept) */
  var S = { def: 'last', mode: 'explore', dockVisible: null, mainDockVisible: null, view: '1p', motion: null, preload: true, boot: null, pose: null, desk: null, medal: 'box', deskStyle: 'classic', audio: null, env: 'santorini', poses: {}, layouts: {}, tod: 'auto', wviews: {} };
  try { var raw = JSON.parse(localStorage.getItem(KEY) || 'null'); if (raw && typeof raw === 'object') for (var k0 in S) if (raw[k0] !== undefined) S[k0] = raw[k0]; } catch (e) {}
  if (S.motion === null) S.motion = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  /* EC–6 Study Studio (2026-11-13): it becomes the current room once; the 🌐 switcher still offers every other room */
  if (!S.ec6 && (window.SpatialRoom.envs() || []).some(function (e) { return e.id === 'study'; })) { S.env = 'study'; S.ec6 = 1; }
  /* 2026-11-13: the Victorian Study is now the EC–6 room the user works in most — it becomes the current room once */
  if (!S.vic && (window.SpatialRoom.envs() || []).some(function (e) { return e.id === 'victorian'; })) { S.env = 'victorian'; S.vic = 1; }
  var dirty = false;
  function save() {
    S.mode = mode; S.pose = { x: +P.x.toFixed(3), z: +P.z.toFixed(3), yaw: +P.yaw.toFixed(4), pitch: +P.pitch.toFixed(4) };
    S.env = room.envId; if (!S.poses || typeof S.poses !== 'object') S.poses = {}; S.poses[room.envId] = S.pose;
    if (LCACHE[room.envId]) saveLayout(room.envId, LCACHE[room.envId]); S.desk = { yaw: +DK.yaw.toFixed(4), pitch: +DK.pitch.toFixed(4) };
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    dirty = false;
  }

  /* ------------------------------------------------------------ scene */
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  window.SpatialRoom.renderer = renderer;   // rooms that want reflections (env-glb.js) make their environment map with it
  var runtime = window.MinestRenderRuntime;
  renderer.setPixelRatio(runtime.dpr());
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  var scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.05, 900);
  camera.rotation.order = 'YXZ';
  window.SpatialRoom.parts.deskStyle(S.deskStyle);
  window.SpatialRoom.camera = camera;                                              // the Scenic Window draws its view from the eye (scenic-window.js)
  var room = window.SpatialRoom.build(scene, S.env), objects = window.SpatialObjects.build(room, scene, { medal: S.medal });
  var avatar = room.avatar(); avatar.visible = false; scene.add(avatar);
  camera.far = room.far || 900; camera.updateProjectionMatrix(); if (room.setTime) room.setTime(S.tod);
  function wview() { if (window.SpatialViews) window.SpatialViews.apply(scene, room, (S.wviews || {})[room.envId] || 'auto'); }
  wview();
  /* a room can move its home view (room.startV): the saved pose there is dropped once, so the new view is what you see */
  function freshPose(env) { var v = room.startV | 0; if (!v) return; S.poseV = S.poseV || {}; if ((S.poseV[env] | 0) >= v) return; S.poseV[env] = v; if (S.poses) delete S.poses[env]; if (S.env === env) S.pose = null; }
  freshPose(room.envId);
  if (S.poses && S.poses[room.envId]) S.pose = S.poses[room.envId];
  var EYE = 1.5, RAD = 0.24, BASEFOV = 60;

  var mode = S.def === 'last' ? (S.mode === 'desk' ? 'desk' : 'explore') : S.def;
  var P = { x: room.start.pos[0], z: room.start.pos[2], yaw: room.start.yaw, pitch: room.start.pitch };
  if (S.pose && isFinite(S.pose.x) && isFinite(S.pose.z) && isFinite(S.pose.yaw)) { P.x = S.pose.x; P.z = S.pose.z; P.yaw = S.pose.yaw; P.pitch = S.pose.pitch || 0; }
  var DK = { yaw: 0, pitch: 0 };
  if (S.desk && isFinite(S.desk.yaw)) { DK.yaw = S.desk.yaw; DK.pitch = S.desk.pitch || 0; }
  var deskBase = (function () { var p = room.desk.pos, l = room.desk.look, dx = l[0] - p[0], dy = l[1] - p[1], dz = l[2] - p[2]; return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.sqrt(dx * dx + dz * dz)) }; })();
  var cineScene = null, skipRun = false, boom = 2.3, busy = false, camAuto = true, paused = false, inFeature = null, walkTo = null, hot = null;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  var eul = new THREE.Euler(0, 0, 0, 'YXZ'), m4 = new THREE.Matrix4(), v3a = new THREE.Vector3(), v3b = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  /* where the camera belongs right now, for the mode it is in */
  function autoPose(pos, quat) {
    if (mode === 'desk') {
      pos.set(room.desk.pos[0], room.desk.pos[1], room.desk.pos[2]);
      quat.setFromEuler(eul.set(deskBase.pitch + DK.pitch, deskBase.yaw + DK.yaw, 0, 'YXZ'));
    } else if (S.view === '3p') {
      var bx = Math.sin(P.yaw), bz = Math.cos(P.yaw), W = room.size.W - 0.22, D = room.size.D - 0.22;
      /* the boom shortens against a wall, and the camera then looks past the head instead of down on the hat */
      var tx = Math.abs(bx) > 1e-4 ? ((bx > 0 ? W : -W) - P.x) / bx : 9, tz = Math.abs(bz) > 1e-4 ? ((bz > 0 ? D : -D) - P.z) / bz : 9;
      boom = inRoom(P.x, P.z, 0) ? clamp(Math.min(2.3, tx, tz), 0, 2.3) : 2.3;   // out on a terrace: open air
      boom = Math.min(boom, clearBoom(bx, bz, boom));                                   // and in front of furniture behind the figure
      pos.set(P.x + bx * boom, 1.5 + 0.26 * boom - P.pitch * 0.5, P.z + bz * boom);
      v3a.set(P.x - bx * 1.6, 1.15 + P.pitch * 1.2, P.z - bz * 1.6);
      quat.setFromRotationMatrix(m4.lookAt(pos, v3a, UP));
    } else {
      /* a room with a set view (the Alpine Meadow: a painting seen from one point) keeps the lens and the look inside it */
      if (room && room.view) { var vf = room.view.fov(camera.aspect); if (Math.abs(camera.fov - vf) > 0.01) { camera.fov = vf; camera.updateProjectionMatrix(); }
        var vc = room.view.clamp(camera.aspect, vf); P.yaw = clamp(P.yaw, vc.y0, vc.y1); P.pitch = clamp(P.pitch, vc.p0, vc.p1); }
      else if (Math.abs(camera.fov - BASEFOV) > 0.01) { camera.fov = BASEFOV; camera.updateProjectionMatrix(); }
      pos.set(P.x, EYE, P.z); quat.setFromEuler(eul.set(P.pitch, P.yaw, 0, 'YXZ'));
    }
  }


  /* the third-person boom stops in front of furniture: walk it out from the figure, the first point that would sit in or
     right over an obstacle (the room's model furniture, the pieces you placed) ends it */
  var _cb = new THREE.Box3(), cbBoxes = [], cbT = -1;
  function clearBoom(bx, bz, max) {
    if (T - cbT > 0.5) { cbT = T; cbBoxes = (room.solids || []).slice(); XS.forEach(function (x) { if (x.place !== 'floor' || !x.hit) return; _cb.setFromObject(x.hit); if (_cb.max.y - _cb.min.y < 0.5) return; cbBoxes.push([_cb.min.x, _cb.min.z, _cb.max.x, _cb.max.z]); }); }
    for (var r = 0.45; r <= max; r += 0.1) { var x = P.x + bx * r, z = P.z + bz * r;
      for (var i = 0; i < cbBoxes.length; i++) { var b = cbBoxes[i]; if (x > b[0] - 0.22 && x < b[2] + 0.22 && z > b[1] - 0.22 && z < b[3] + 0.22) return Math.max(0.8, r - 0.12); } }
    return max;
  }

  /* ------------------------------------------------------------ tweens (every one can be skipped) */
  var tweens = [];
  function tw(dur, fn) {
    return new Promise(function (res) {
      if (S.motion || skipRun || dur <= 0) { fn(1); res(); return; }
      tweens.push({ t: 0, d: dur, fn: fn, res: res });
      roomLoop.sync();
    });
  }
  function stepTweens(dt) {
    for (var i = tweens.length - 1; i >= 0; i--) {
      var a = tweens[i]; a.t += dt; var k = Math.min(1, a.t / a.d); a.fn(k);
      if (k >= 1) { tweens.splice(i, 1); a.res(); }
    }
  }
  function skipAll() { tweens.forEach(function (a) { a.t = a.d; }); }
  function skipRunAll() { skipRun = true; skipAll(); }
  function ease(k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }

  function fly(pos, quat, dur) {
    var p0 = camera.position.clone(), q0 = camera.quaternion.clone(), p1 = pos.clone(), q1 = quat.clone();
    camAuto = false;
    return tw(dur, function (k) { var e = ease(k); camera.position.lerpVectors(p0, p1, e); THREE.Quaternion.slerp(q0, q1, camera.quaternion, e); });
  }
  function flyLook(pos, look, dur) {
    var p = new THREE.Vector3(pos[0], pos[1], pos[2]), q = new THREE.Quaternion().setFromRotationMatrix(m4.lookAt(p, v3a.set(look[0], look[1], look[2]), UP));
    return fly(p, q, dur);
  }
  function flyHome(dur) {
    var p = new THREE.Vector3(), q = new THREE.Quaternion(); autoPose(p, q);
    return fly(p, q, dur).then(function () { camAuto = true; });
  }
  function animK(o, to, dur) { var from = o.k; return tw(dur, function (k) { o.k = from + (to - from) * k; o.set(o.k); }); }

  /* ------------------------------------------------------------ veil (the cut between the room and a feature) */
  var veil = $('veil');
  function veilAt(o) {
    var p = v3b.copy(o.centre).project(camera);
    veil.style.setProperty('--vx', clamp((p.x * 0.5 + 0.5) * 100, 5, 95) + '%'); veil.style.setProperty('--vy', clamp((-p.y * 0.5 + 0.5) * 100, 5, 95) + '%');
  }
  function veilR(r) { veil.style.clipPath = veil.style.webkitClipPath = 'circle(' + r + 'vmax at var(--vx) var(--vy))'; }
  function veilIn() { veil.style.opacity = 1; return tw(0.42, function (k) { veilR(ease(k) * 150); }); }
  function veilOut() { return tw(0.45, function (k) { veilR((1 - ease(k)) * 150); }).then(function () { veil.style.opacity = 0; }); }
  function veilFade(to, dur) { var from = +veil.style.opacity || 0; veilR(150); return tw(dur, function (k) { veil.style.opacity = from + (to - from) * k; }); }

  /* ------------------------------------------------------------ cards, toast */
  var card = $('card'), toastEl = $('toast'), toastT = 0;
  function toast(s, undo) {                                                     // undo: a 撤销 button on the toast (a few seconds longer)
    toastEl.textContent = s;
    if (undo) {
      var u = document.createElement('button'); u.type = 'button'; u.textContent = '撤销';
      u.style.cssText = 'margin-left:10px;padding:3px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.6);background:rgba(255,255,255,.18);color:#fff;font:inherit;font-weight:600;cursor:pointer;pointer-events:auto';
      ['pointerdown', 'touchstart', 'mousedown'].forEach(function (t) { u.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
      u.addEventListener('click', function (e) { e.stopPropagation(); toastEl.hidden = true; clearTimeout(toastT); undo(); });
      toastEl.appendChild(u);
    }
    toastEl.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { toastEl.hidden = true; }, undo ? 7000 : 3200);
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  /* a small card over the room; resolves with the index of the button pressed */
  function ask(title, text, buttons) {
    return new Promise(function (res) {
      card.innerHTML = '<h4>' + title + '</h4>' + (text ? '<p>' + text + '</p>' : '') + '<div class="acts">' + buttons.map(function (b, i) { return '<button type="button" data-i="' + i + '" class="' + (b.cls || '') + '">' + esc(b.label) + '</button>'; }).join('') + '</div>';
      card.hidden = false; askOut = function () { askOut = null; card.hidden = true; card.onclick = null; res(-1); };   // a tap on the room outside the card closes it
      card.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; askOut = null; card.hidden = true; card.onclick = null; res(+b.dataset.i); };
    });
  }
  var askOut = null;
  function closeCard() { askOut = null; card.hidden = true; card.onclick = null; }

  /* ------------------------------------------------------------ the flow: tap → close-up → feedback → feature → back */
  /* a thing's own scene (the car key's garage): stand up in the room, cut to it, play, then the usual cut into the feature */
  function cineCtx(o) {
    return {
      camera: camera, tw: tw, env: room.envId,
      standUp: function () { var p = camera.position, d = new THREE.Vector3(); camera.getWorldDirection(d); return flyLook([p.x - d.x * 0.35, 1.62, p.z - d.z * 0.35 + 0.2], [p.x + 1.5, 1.4, p.z + 2.5], 0.7); },
      cut: function (sc) { return veilFade(1, 0.22).then(function () { cineScene = sc; camAuto = false; return veilFade(0, 0.25); }); }
    };
  }
  /* a thing with a panel of its own (the EC–6 board): it opens over the room; a card picked there opens in Minest,
     and leaving that card comes back to the panel, not to the room */
  function runPanel(o) {
    $('skip').hidden = true;
    return o.panel({ container: body, host: B.needsHost('kanban') ? function () { return B.load(); } : null }).then(function (r) {
      if (!r) return comeBack(o);
      var t = B.FEATURES[r.feature || 'kanban'].targets[0];
      return (B.state() === 'ready' ? Promise.resolve() : B.load()).then(function () {
        veilAt(o);
        return veilIn().then(function () {
          if (!B.show(t)) { toast('没能打开 ' + t.label); return veilOut().then(function () { return runPanel(o); }); }
          try { if (r.after) r.after(B.hostWindow()); } catch (e) {}
          inFeature = { o: o, t: t, panel: true }; paused = true; cineScene = null;
          return veilFade(0, 0.3);
        });
      });
    });
  }
  function activate(o) {
    if (busy || !o) return;
    if (room.envId === 'victorian' && o.id === 'tsqPortal') { busy = true; o.houseOpening = true; setTimeout(function () { busy = false; o.houseOpening = false; if (window.MinestSpatialHome.house) window.MinestSpatialHome.house(); else if (window.MinestSpatialHome.home) window.MinestSpatialHome.home(); }, S.motion ? 0 : 750); return; }
    if (o.panel) {
      busy = true; walkTo = null; setHot(null); body.classList.add('busy'); $('settings').hidden = true;
      if (o.aim) try { o.aim(); } catch (e) {}   // a thing may fit its close-up to the room first (the Scenic Window: stand back, short of the furniture)
      flyLook(o.focus.pos, o.focus.look, 0.8).then(function () { return animK(o, 1, 0.4); }).then(function () { return runPanel(o); });
      return;
    }
    if (third() && o.centre) { if (!AV.sitting) { P.yaw = Math.atan2(-(o.centre.x - P.x), -(o.centre.z - P.z)); dirty = true; } gesture('reach', 0.9); }
    if (o.local) return openLocal(o);
    busy = true; skipRun = false; walkTo = null; setHot(null); body.classList.add('busy'); $('settings').hidden = true; $('skip').hidden = false;
    var feature = o.feature, F = B.FEATURES[feature], needs = B.needsHost(feature), hostP = needs ? B.load() : null;
    var after = null, want = null;
    flyLook(o.focus.pos, o.focus.look, 0.8)
      .then(function () { return animK(o, 1, o.cine ? 0.9 : 0.65); })
      /* Mochi: today's Routine card first; the planner's full Routine only if asked */
      .then(function () {
        if (!o.card) return true;
        $('skip').hidden = true; var c = o.dayCard ? o.dayCard() : o.card();
        var btns = c.buttons || [{ label: '打开 Liquid Routine', cls: 'pri', go: {} }, { label: '回到房间', cls: 'ghost' }];
        return ask(c.title, c.text, btns).then(function (i) {
          var b = btns[i]; if (!b) return false;
          if (b.run) { b.run(); return false; }
          if (!b.go) return false;
          if (b.go.routineCard) { var rc = o.card(); return ask(rc.title, rc.text, [{ label: '打开 Liquid Routine', cls: 'pri' }, { label: '回到房间', cls: 'ghost' }]).then(function (j) { return j === 0; }); }
          if (b.go.board) { after = 'board'; return false; }
          if (b.go.feature) { feature = b.go.feature; F = B.FEATURES[feature]; needs = B.needsHost(feature); hostP = needs ? B.load() : null; want = b.go.target || null; }
          return true;
        });
      })
      .then(function (go) {
        if (!go) return false;
        if (o.focus2) return flyLook(o.focus2.pos, o.focus2.look, 0.7).then(function () { return true; });
        if (o.cine) return o.cine(cineCtx(o)).then(function () { return true; });
        return true;
      })
      .then(function (go) {
        if (!go) return false;
        if (!needs || B.state() === 'ready') return true;
        var cancelled = false;
        var w = ask('<span class="spin"></span>正在打开 Minest…', '第一次进入要载入整个应用，之后就是即时的。', [{ label: '取消', cls: 'ghost' }]).then(function () { cancelled = true; return false; });
        return Promise.race([w, hostP.then(function () { closeCard(); return !cancelled; })]);
      })
      .then(function (go) {
        if (!go) return null;
        var av = B.available(feature);
        if (!av.length) {
          var why = needs && B.state() !== 'ready' ? 'Minest 应用没有载入成功（' + esc(B.appUrl()) + '）。' : F.missing;
          return ask(o.name + ' · 还没有接上', why, [{ label: '回到房间', cls: 'pri' }]).then(function () { return null; });
        }
        if (want) { var w0 = av.filter(function (t) { return t.id === want; })[0]; if (w0) return w0; }
        if (av.length === 1) return av[0];
        av = av.filter(B.isLive).concat(av.filter(function (t) { return !B.isLive(t); }));   // the one you left open comes first
        return ask(o.name, '', av.map(function (t, i) { return { label: (B.isLive(t) ? '继续 · ' : '') + t.label, cls: i ? '' : 'pri' }; }).concat([{ label: '取消', cls: 'ghost' }])).then(function (i) { return av[i] || null; });
      })
      .then(function (t) {
        if (!t) return comeBack(o).then(function () { if (after === 'board') { var bo = objects.filter(function (x) { return x.id === 'board'; })[0]; if (bo) activate(bo); } });
        veilAt(o);
        return veilIn().then(function () {
          $('skip').hidden = true; skipRun = false;
          if (!B.show(t)) { toast('没能打开 ' + t.label); cineScene = null; return veilOut().then(function () { return comeBack(o); }); }
          inFeature = { o: o, t: t }; paused = true; cineScene = null;
          return veilFade(0, 0.3);
        });
      });
  }
  /* the backpack on the floor: the camera bends down, the buckles let go, the flap opens — and the inventory opens.
     Closing the inventory closes the flap; choosing something to place goes straight to placing it. */
  var packFrom = null;
  function openLocal(o) {
    busy = true; walkTo = null; setHot(null); body.classList.add('busy'); $('settings').hidden = true;
    flyLook(o.focus.pos, o.focus.look, 0.7).then(function () { return animK(o, 1, 0.75); }).then(function () {
      busy = false; body.classList.remove('busy'); packFrom = o;
      var M = window.SpatialMedia;
      if (o.id === 'gramophone' && M) M.music({ onClose: function () { closeLocal(false); } });
      else if (o.id === 'projector16' && M) { o.showing = true; M.cinema({ onClose: function (quiet) { o.showing = false; closeLocal(!!quiet); },
        preview: function (it) { setTimeout(function () { openPack(it.key); }, 400); }, place: function (it) { setTimeout(function () { host.place(it, false); }, 300); } }); }
      else openPack();
    });
  }
  function closeLocal(placing) {
    var o = packFrom; if (!o) return; packFrom = null;
    animK(o, 0, 0.45);
    if (placing) { flyHome(0.6); return; }                         // placing starts at once; the camera finds its way home meanwhile
    busy = true; body.classList.add('busy'); flyHome(0.7).then(function () { busy = false; body.classList.remove('busy'); showHint(); });
  }
  function comeBack(o) {
    if (window.SpatialMochiDay) setTimeout(window.SpatialMochiDay.refresh, 300);     // Mochi reads the day again when you are back
    cineScene = null; skipRun = false; $('skip').hidden = true;
    return Promise.all([animK(o, 0, 0.5), flyHome(0.75)]).then(function () { busy = false; body.classList.remove('busy'); showHint(); });
  }
  function onLeave() {
    if (mainDockReturn) { mainDockReturn = false; B.release(); body.hidden = false; paused = false; resize(); try { canvas.focus(); } catch (e) {} return; }
    var f = inFeature; if (!f) { B.hide(); return; }
    inFeature = null;
    veilFade(1, 0.2).then(function () {
      B.hide(); body.hidden = false; paused = false; resize(); try { canvas.focus(); } catch (e) {}
      veilAt(f.o); return veilOut();
    }).then(function () { return f.panel ? runPanel(f.o) : comeBack(f.o); });
  }
  B.init({ wrap: $('host'), pill: pillEl, onLeave: function (t, why) { if (window.SpatialMedia) window.SpatialMedia.audio.duck(false); onLeave(t, why); }, onShow: function () { body.hidden = true; if (window.SpatialMedia) window.SpatialMedia.audio.duck(true); } });

  /* ------------------------------------------------------------ modes */
  function setMode(m, quick) {
    if (busy || (m !== 'explore' && m !== 'desk')) return;
    mode = m; walkTo = null; body.classList.toggle('m-explore', m === 'explore'); body.classList.toggle('m-desk', m === 'desk');
    [].forEach.call($('modeSeg').children, function (b) { b.classList.toggle('on', b.dataset.mode === m); });
    $('viewBtn').style.display = m === 'explore' ? '' : 'none'; $('viewBtn').classList.toggle('on', S.view === '3p'); sitBtnShow();
    $('dock').classList.toggle('hide', m !== 'desk');
    updateDock();
    if (m === 'desk') { DK.yaw = 0; DK.pitch = 0; }                               // Desk always starts facing the desk
    dirty = true; showHint();
    if (quick) { camAuto = true; return; }
    busy = true; flyHome(0.85).then(function () { busy = false; });
  }
  var mainDockReturn = false;
  function updateDock() {
    var visible = S.mainDockVisible === true;
    var root = document.documentElement;
    root.classList.toggle('sh-main-dock-enabled', visible);
    root.classList.toggle('sh-main-dock-disabled', S.mainDockVisible === false);
    var main = document.querySelector('.mn-bdock');
    if (main) main.id = 'mn-main-dock';
    var b = $('dockBtn');
    b.classList.toggle('on', visible);
    b.setAttribute('aria-pressed', visible ? 'true' : 'false');
    b.title = visible ? '隐藏 Dock · Settings / Pet Raising' : '显示 Dock · Settings / Pet Raising';
    b.setAttribute('aria-label', visible ? '隐藏主 Dock' : '显示主 Dock');
  }
  $('dockBtn').addEventListener('click', function (e) {
    e.stopPropagation(); S.mainDockVisible = S.mainDockVisible !== true;
    updateDock(); save();
    if (!EMBED && S.mainDockVisible) {
      var url = new URL(B.appUrl(), location.href); url.searchParams.set('home', '1'); url.searchParams.set('clun', '0');
      location.href = url.href;
    }
  });
  // Use the original Dock and its original actions; Home returns to the same room.
  window.addEventListener('click', function (e) {
    var button = e.target.closest && e.target.closest('.mn-bdock .mn-bapp');
    if (!EMBED || !button || button.hasAttribute('data-spatial-home-dock') || body.hidden || !S.mainDockVisible) return;
    mainDockReturn = true; paused = true;
    B.show({ id: 'MainDock', label: 'Minest', kind: 'host', base: true, test: function () { return true; }, isOpen: function () { return true; }, open: function () {} });
  }, true);
  function setView(v) { if (busy) return; S.view = v; $('viewBtn').classList.toggle('on', v === '3p'); if (v !== '3p') AV.sitting = AV.wantSit = false; sitBtnShow(); dirty = true; busy = true; flyHome(0.5).then(function () { busy = false; }); }

  if ((navigator.maxTouchPoints || 0) > 0 && window.matchMedia && matchMedia('(pointer: coarse)').matches) body.classList.add('touch');
  var hint = $('hint'), hintT = 0;
  function showHint() {
    var touch = body.classList.contains('touch');
    hint.textContent = mode === 'desk' ? '拖动看向两侧 · 点物件或下方入口进入' : (touch ? '摇杆行走 · 拖动环顾 · 点物件进入 · 长按物件移动' : '拖动环顾 · WASD 行走 · 点物件进入 · 长按物件移动');
    hint.classList.toggle('hide', mode === 'desk'); clearTimeout(hintT);
    if (mode !== 'desk') hintT = setTimeout(function () { hint.classList.add('hide'); }, 7000);
  }

  /* ------------------------------------------------------------ labels, dock */
  /* block-style pixel icons (pixicons.js) instead of emoji, for the things and the buttons */
  var PX = window.SpatialPixIcons;
  function ico(o) { return PX && PX.has(o.id) ? PX.svg(o.id) : '<span class="em">' + o.icon + '</span>'; }
  [['packBtn', 'pack'], ['envBtn', 'env'], ['viewsBtn', 'views'], ['sitBtn', 'sit'], ['viewBtn', 'view'], ['setBtn', 'set'], ['menuBtn', 'menu'], ['exitBtn', 'exit']].forEach(function (q) {
    var b = $(q[0]); if (b && PX && PX.has(q[1])) b.innerHTML = PX.svg(q[1]); });
  var labels = $('labels'), dock = $('dock');
  objects.forEach(function (o) {
    var l = document.createElement('div'); l.className = 'sh-lab'; l.innerHTML = '<i>' + ico(o) + '</i>' + o.name; l.onclick = function () { activate(o); }; labels.appendChild(l); o.lab = l;
    var b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<b>' + ico(o) + '</b><span>' + o.name + '</span>'; b.title = o.en; b.onclick = function () { activate(o); }; dock.appendChild(b); o.chip = b;
  });
  function placeLabels() {
    var w = window.innerWidth, h = window.innerHeight;
    objects.forEach(function (o) {
      var p = v3b.copy(o.labelAt).project(camera), on = p.z < 1 && p.z > -1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.05;
      if (on && mode === 'explore' && S.view === '1p' && camera.position.distanceTo(o.labelAt) < 0.45) on = false;
      if (o.stashed || (edit && edit.o === o)) on = false;
      o.lab.style.opacity = on ? 1 : 0; o.lab.style.pointerEvents = on ? 'auto' : 'none';
      if (on) o.lab.style.transform = 'translate(-50%,-100%) translate(' + ((p.x * 0.5 + 0.5) * w).toFixed(1) + 'px,' + ((-p.y * 0.5 + 0.5) * h).toFixed(1) + 'px)';
    });
  }
  /* the entry objects carry no text: a small "new thing" sparkle twinkles on each one instead (one Points object for all) */
  var SPK = (function () {
    var cv = document.createElement('canvas'); cv.width = cv.height = 64; var g = cv.getContext('2d');
    var rg = g.createRadialGradient(32, 32, 0, 32, 32, 30); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.18, 'rgba(255,240,190,.9)'); rg.addColorStop(1, 'rgba(255,220,140,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(255,255,255,.95)'; g.fillRect(30, 4, 4, 56); g.fillRect(4, 30, 56, 4);
    var tex = new THREE.CanvasTexture(cv), K = 3, N = 32 * K, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    var pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.055, map: tex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false }));
    pts.frustumCulled = false; pts.renderOrder = 4; scene.add(pts);
    return function (t) {
      var n = 0;
      objects.forEach(function (o, i) {
        if (!o.centre || !o.labelAt) return;
        var off = o.stashed || (edit && edit.o === o), top = o.labelAt.y - 0.05;
        for (var k = 0; k < K && n < N; k++, n++) {
          var a = i * 1.7 + k * 2.1, r = 0.07 + (k % 2) * 0.05, ph = i * 0.9 + k * 2.4;
          pos[n * 3] = o.centre.x + Math.cos(a) * r; pos[n * 3 + 1] = Math.max(o.centre.y, top - k * 0.06) + 0.02; pos[n * 3 + 2] = o.centre.z + Math.sin(a) * r;
          var b = off ? 0 : Math.pow(Math.max(0, Math.sin(t * 1.9 + ph)), 7) * (o === hot ? 1.4 : 1);
          col[n * 3] = b; col[n * 3 + 1] = b * 0.93; col[n * 3 + 2] = b * 0.72;
        }
      });
      for (; n < N; n++) { col[n * 3] = col[n * 3 + 1] = col[n * 3 + 2] = 0; }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    };
  })();
  function setHot(o) {
    if (hot === o) return; if (hot) hot.lab.classList.remove('hot'); hot = o; if (o) o.lab.classList.add('hot');
    canvas.classList.toggle('point', !!o);
  }

  /* ------------------------------------------------------------ the figure (third person): walk, idle, sit / stand up, reach,
     carry, put down, wave. Target poses blend into each other, so every change of state is a short, smooth movement. */
  var RIG = avatar.userData.rig, AV = { holo: false, holoK: 0, beam: 0, cur: {}, sitting: false, sitK: 0, wantSit: false, standUntil: 0, g: null, g0: 0, gd: 1, carry: false, phase: 0, speed: 0, lx: null, lz: null, look: 0, lookT: 0, lookTo: 0 };
  var POSE0 = { y: 0, lean: 0, headX: 0, headY: 0, aLx: 0, aLz: 0.06, aRx: 0, aRz: 0.06, tLx: 0, tRx: 0, sLx: 0, sRx: 0, breath: 1 };
  Object.keys(POSE0).forEach(function (k) { AV.cur[k] = POSE0[k]; });
  function gesture(name, dur) { AV.g = name; AV.g0 = T; AV.gd = dur || 0.9; }
  function third() { return mode === 'explore' && S.view === '3p'; }
  function seatSpot() { var p = room.desk.pos; return { x: p[0], z: p[2] - 0.26, yaw: deskBase.yaw, bx: p[0], bz: p[2] + 0.24 }; }
  function sitBtnShow() { var b = $('sitBtn'); if (b) { b.style.display = third() ? '' : 'none'; b.classList.toggle('on', AV.sitting || AV.wantSit); } }
  function sitToggle() {
    if (busy || !third()) return;
    if (AV.sitting) { AV.sitting = false; AV.standUntil = T + 0.6; sitBtnShow(); return; }
    var st = seatSpot(); AV.wantSit = true; walkTo = { x: st.bx, z: st.bz, stuck: 0 }; sitBtnShow();
  }
  function poseNow(dt) {
    var t = {}, k; for (k in POSE0) t[k] = POSE0[k];
    /* walking: stride and arm swing follow the real speed */
    var px = avatar.position.x, pz = avatar.position.z, v = 0;
    if (AV.lx !== null && dt > 0) v = Math.hypot(px - AV.lx, pz - AV.lz) / dt; AV.lx = px; AV.lz = pz;
    AV.speed += (Math.min(v, 3) - AV.speed) * Math.min(1, dt * 8);
    var amp = Math.min(1, AV.speed / 2.1) * 0.6;
    if (amp > 0.02 && !AV.sitting) {
      AV.phase += dt * (5 + AV.speed * 2.2); var s1 = Math.sin(AV.phase);
      t.tLx = s1 * amp; t.tRx = -s1 * amp; t.sLx = Math.max(0, -s1) * amp * 1.3; t.sRx = Math.max(0, s1) * amp * 1.3;
      t.aLx = -s1 * amp * 0.8; t.aRx = s1 * amp * 0.8; t.y = Math.abs(Math.cos(AV.phase)) * 0.025 * amp; t.lean = 0.05 * amp;
    } else {
      /* idle: breathing, and now and then a look around */
      t.breath = 1 + Math.sin(T * 1.8) * 0.01;
      if (T > AV.lookT) { AV.lookT = T + 3 + Math.random() * 4; AV.lookTo = Math.random() < 0.5 ? 0 : (Math.random() - 0.5) * 1.1; }
      t.headY = AV.lookTo;
    }
    /* sitting: hips down to the seat, thighs forward, shins down, hands towards the desk */
    if (AV.sitting) { t.y = -0.12; t.tLx = t.tRx = -1.5; t.sLx = t.sRx = 1.45; t.lean = -0.06; t.aLx = t.aRx = -0.55; t.headX = 0.08; t.headY = 0; }
    /* carrying something while placing it */
    if (AV.carry) { t.aLx = t.aRx = -1.15; t.aLz = t.aRz = -0.12; t.lean = Math.max(t.lean, 0.04); }
    /* one-off gestures, faded in and out */
    if (AV.g) {
      var q = (T - AV.g0) / AV.gd; if (q >= 1) AV.g = null; else {
        var w = Math.sin(Math.PI * Math.min(1, q * 1.15));
        if (AV.g === 'reach') { t.aRx = t.aRx + (-1.4 - t.aRx) * w; t.aRz = 0.12; t.lean = t.lean - 0.18 * w; t.headX = 0.15 * w; }
        if (AV.g === 'place') { t.lean = -0.5 * w; t.aLx = t.aLx + (-1.35 - t.aLx) * w; t.aRx = t.aRx + (-1.35 - t.aRx) * w; if (!AV.sitting) { t.y = -0.07 * w; t.tLx = t.tRx = -0.45 * w; t.sLx = t.sRx = 0.85 * w; } t.headX = 0.3 * w; }
        if (AV.g === 'wave') { t.aRz = t.aRz + (2.6 - t.aRz) * w + Math.sin(T * 13) * 0.25 * w; t.aRx = 0; t.headY = 0.2 * w; }
      }
    }
    /* the knowledge watch: the left wrist comes up in front, the head looks at it — held while the nebula is out */
    AV.holoK += ((AV.holo ? 1 : 0) - AV.holoK) * Math.min(1, dt * 6);
    if (AV.holoK > 0.01) { var hk = AV.holoK; t.aLx = t.aLx + (-1.45 - t.aLx) * hk; t.aLz = t.aLz + (-0.55 - t.aLz) * hk; t.headX = t.headX + (0.32 - t.headX) * hk; t.headY = t.headY + (-0.3 - t.headY) * hk; }
    if (RIG.watch) RIG.watch.glow(AV.holoK * (0.7 + Math.sin(T * 9) * 0.3) + (AV.beam > 0 ? AV.beam : 0));
    var f = Math.min(1, dt * 10); for (k in t) AV.cur[k] += (t[k] - AV.cur[k]) * f;
    RIG.pose(AV.cur);
  }
  function placeFigure(dt) {
    /* getting to the chair: once there, turn to the desk and sit */
    if (AV.wantSit && !walkTo) {
      var st = seatSpot(), d = Math.hypot(P.x - st.bx, P.z - st.bz);
      if (d < 0.25) { AV.wantSit = false; AV.sitting = true; P.yaw = st.yaw; dirty = true; sitBtnShow(); } else { AV.wantSit = false; sitBtnShow(); }
    }
    AV.sitK += ((AV.sitting ? 1 : 0) - AV.sitK) * Math.min(1, dt * 5);
    var st2 = seatSpot(), k = AV.sitK;
    avatar.position.set(P.x + (st2.x - P.x) * k, 0, P.z + (st2.z - P.z) * k);
    avatar.rotation.y = (k > 0.01 ? st2.yaw * k + P.yaw * (1 - k) : P.yaw) + Math.PI;
  }


  /* ---- the figure has a life of its own (2026-11-13): left alone in third person it strolls — to a thing, a look, a
     touch, on to the next; now and then it sits at the desk or waves. Any touch or key stops it where it is.
     Tap the figure: a small menu of what it could go and do (it walks there itself and opens the thing). */
  function angTo(a, b) { var d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }
  var IDLE = 25, lastInput = 0, stroll = { on: false, next: 0, tgt: null, walking: false, face: null }, task = null, fmenu = null;
  function noteInput() { lastInput = T; if (stroll.on) { stroll.on = false; stroll.walking = false; stroll.face = null; if (walkTo && walkTo.stroll) walkTo = null; } }
  function free() { return third() && !busy && !edit && !inFeature && !paused && !document.hidden && $('settings').hidden && !(BP && BP.isOpen && BP.isOpen()); }
  function spotBy(o) {                                                             // somewhere to stand in front of a thing
    var hb = new THREE.Box3().setFromObject(o.hit), c = hb.getCenter(new THREE.Vector3()), sz = hb.getSize(new THREE.Vector3()), ry = o.group.rotation.y;
    for (var k = 0; k < 4; k++) { var a = ry + k * Math.PI / 2, r = 0.5 + (k % 2 ? sz.x : sz.z) / 2, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; if (inArea(x, z)) return { x: x, z: z, c: c }; }
    return { x: c.x, z: c.z + 0.8, c: c };
  }
  function goTo(o, why) { var sp = spotBy(o); walkPath(sp.x, sp.z, { face: true, slow: why === 'stroll', stroll: why === 'stroll' }); return sp; }
  function faceTo(c) { stroll.face = Math.atan2(-(c.x - P.x), -(c.z - P.z)); }
  function strollStep(dt) {
    if (stroll.face !== null) { var dd = angTo(stroll.face, P.yaw); P.yaw += dd * Math.min(1, dt * 3); dirty = true; if (Math.abs(dd) < 0.02) stroll.face = null; }
    if (task && !walkTo && !busy) {                                                // a job from the menu: there — face it — open it
      var tk = task; task = null; if (tk.c) faceTo(tk.c);
      setTimeout(function () { if (tk.sit) { if (!AV.sitting) return; } if (tk.o) activate(tk.o); }, tk.sit ? 900 : 450); return;
    }
    if (!third()) { stroll.on = false; return; }
    if (!stroll.on) { if (T - lastInput > IDLE && free() && !task) { stroll.on = true; stroll.next = T + 0.5; } return; }
    if (!free()) return;
    if (stroll.walking && !walkTo) { stroll.walking = false; if (stroll.tgt) { faceTo(stroll.tgt.c); if (Math.random() < 0.6) setTimeout(function () { gesture(Math.random() < 0.75 ? 'reach' : 'wave', 1.2); }, 600); } stroll.next = T + 3 + Math.random() * 4; return; }
    if (walkTo || T < stroll.next) return;
    if (AV.sitting) { AV.sitting = false; AV.standUntil = T + 0.6; sitBtnShow(); stroll.next = T + 1.5; return; }
    var r = Math.random(), list = objects.filter(function (o) { return !o.stashed && o.hit; });
    if (r < 0.12) { sitToggle(); stroll.next = T + 9 + Math.random() * 6; return; }                       // a rest at the desk
    if (r < 0.2) { gesture('wave', 1.6); stroll.next = T + 2.5; return; }
    if (r < 0.32) { var a = Math.random() * Math.PI * 2, x = P.x + Math.cos(a) * 2, z = P.z + Math.sin(a) * 2; if (inArea(x, z) && !blockedAt(x, z)) { walkPath(x, z, { face: true, slow: true, stroll: true }); stroll.walking = true; stroll.tgt = null; return; } }
    if (!list.length) { stroll.next = T + 3; return; }
    var o = list[Math.floor(Math.random() * list.length)], sp = goTo(o, 'stroll'); stroll.walking = true; stroll.tgt = { o: o, c: sp.c };
  }
  /* tapping the figure */
  var VERB = { typewriter: '去打字', planner: '看看日程', board: '看布告栏', album: '翻收藏册', projector: '看全息投影', ornament: '摸摸魔法摆件', backpack: '翻背包', gramophone: '放音乐', projector16: '看电影',
    tsqPortal: '穿过传送门', scenicWindow: '去窗前看风景', holoDesk: '去全息操作台', aquarium: '看看 Octo', quill: '用羽毛笔写字', mochi: '找 Mochi 玩', carkey: '拿车钥匙去兜风', medals: '看看勋章', bookstand: '去看书', carmodel: '看看老爷车' };
  function avatarHit(e) {
    if (!avatar.visible) return false; ndc.set(e.clientX / window.innerWidth * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    return ray.intersectObject(avatar, true).length > 0;
  }
  function closeFigureMenu() { if (fmenu) { fmenu.remove(); fmenu = null; } }
  /* ⌚ summon the knowledge nebula from the watch: wrist up → a beam of light → the workbench unfolds from the watch;
     closing it folds it back into the watch and the arm comes down (tools/toolkit/host.js does the unfolding) */
  function watchPoint() {
    var f = RIG.watch && RIG.watch.face; if (!f || !avatar.visible) return null;
    f.updateMatrixWorld(true); var v = new THREE.Vector3(); f.getWorldPosition(v); v.project(camera);
    var C = canvas.getBoundingClientRect(), x = C.left + (v.x + 1) / 2 * C.width, y = C.top + (1 - v.y) / 2 * C.height;
    if (!(v.z < 1) || x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) return null;   // behind the camera or off screen
    return { x: x, y: y };
  }
  function watchSummon() {
    var HLab = window.SpatialHoloLab; if ((!HLab && !window.MinestToolkitHost) || AV.holo) return;
    var wait = 520;
    if (!third()) { setMode('explore'); setView('3p'); wait = 1500; }   // the figure has to be in view to raise its wrist
    if (AV.sitting) sitToggle();
    AV.holo = true; noteInput();
    setTimeout(function () {
      var pt = watchPoint() || { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      beam(pt);
      setTimeout(function () {
        var from = watchPoint() || pt;
        if (HLab) HLab.open(function (r) { if (r && r.after && window.MinestAI) setTimeout(function () { r.after(window); }, 200); }, { mode: 'stars', from: from });   // 知识星图, unfolding from the watch
        else window.MinestToolkitHost.open({ nebula: true, only: true, from: from });
      }, 420);
    }, wait);
  }
  function beam(pt) {   // a column of light out of the watch face (screen space, above the canvas)
    AV.beam = 1; var t0 = performance.now(); (function fade() { AV.beam = Math.max(0, 1 - (performance.now() - t0) / 900); if (AV.beam > 0) setTimeout(fade, 30); })();
    var b = document.createElement('div'); b.className = 'sh-watchbeam'; b.style.left = pt.x + 'px'; b.style.top = pt.y + 'px'; document.body.appendChild(b);
    setTimeout(function () { b.remove(); }, 1100);
  }
  ['minest:toolkit-closed', 'minest:holo-closed'].forEach(function (ev) { window.addEventListener(ev, function () { if (AV.holo) { AV.holo = false; noteInput(); } }); });
  function figureMenu() {
    closeFigureMenu(); noteInput();
    var host = editBar.parentNode, el = document.createElement('div'); el.className = 'sh-fmenu'; fmenu = el;
    var acts = [{ k: 'sit', t: AV.sitting ? '站起来' : '坐到书桌前' }, { k: 'stroll', t: '随便逛逛' }, { k: 'wave', t: '挥挥手' }];
    if (window.SpatialHoloLab || window.MinestToolkitHost) acts.unshift({ k: 'holo', t: '⌚ 手表 · 展开知识星图' });
    objects.forEach(function (o) { if (!o.stashed && VERB[o.id]) acts.push({ k: 'o:' + o.id, t: VERB[o.id], o: o }); });
    el.innerHTML = '<b>要做什么？</b><div class="list">' + acts.map(function (a) { return '<button type="button" data-k="' + a.k + '">' + (a.o ? '<i>' + ico(a.o) + '</i>' : '') + a.t + '</button>'; }).join('') + '</div>';
    host.appendChild(el);
    ['pointerdown', 'pointermove', 'wheel', 'touchstart'].forEach(function (t) { el.addEventListener(t, function (ev) { ev.stopPropagation(); }, { passive: true }); });
    el.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return; var k = b.dataset.k; closeFigureMenu();
      if (k === 'sit') { sitToggle(); return; }
      if (k === 'wave') { gesture('wave', 1.6); return; }
      if (k === 'holo') { watchSummon(); return; }
      if (k === 'stroll') { lastInput = T - IDLE - 1; return; }
      var o = objects.filter(function (x) { return 'o:' + x.id === k; })[0]; if (!o) return;
      if (/^desk\./.test(o.anchor || '') && !AV.sitting) { sitToggle(); task = { o: o, sit: true }; return; }   // things on the desk: sit down first
      var sp = goTo(o, 'task'); task = { o: o, c: sp.c };
    });
    /* beside the figure's head, kept on screen */
    avatar.updateMatrixWorld(true); v3b.set(0, 1.75, 0).applyMatrix4(avatar.matrixWorld).project(camera);
    var R = host.getBoundingClientRect(), C = canvas.getBoundingClientRect(), x = C.left - R.left + (v3b.x + 1) / 2 * C.width, y = C.top - R.top + (1 - v3b.y) / 2 * C.height, w = el.offsetWidth, h = el.offsetHeight;
    el.style.left = Math.max(8, Math.min(R.width - w - 8, x + 24)) + 'px'; el.style.top = Math.max(8, Math.min(R.height - h - 8, y - h / 2)) + 'px';
    setTimeout(function () { document.addEventListener('pointerdown', function off(ev) { if (fmenu && !fmenu.contains(ev.target)) closeFigureMenu(); document.removeEventListener('pointerdown', off, true); }, true); }, 0);
  }


  /* walking round things: a 25 cm grid over the walkable area, blocked by the room's obstacles and the furniture placed in
     it; A* finds the way, then the corners that can be cut are cut. walkTo carries the rest of the way as waypoints. */
  function blockedAt(x, z) {
    if (!inArea(x, z)) return true;
    var sl = room.solids || [];
    for (var i = 0; i < sl.length; i++) { var b = sl[i]; if (x > b[0] - RAD && x < b[2] + RAD && z > b[1] - RAD && z < b[3] + RAD) return true; }
    for (var j = 0; j < XS.length; j++) { var q = XS[j]; if (q.place !== 'floor' || !q.hit) continue; _xb.setFromObject(q.hit); if (_xb.max.y - _xb.min.y < 0.15) continue;
      if (x > _xb.min.x - RAD && x < _xb.max.x + RAD && z > _xb.min.z - RAD && z < _xb.max.z + RAD) return true; }
    return false;
  }
  function lineClear(a, b) { var d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.12); for (var i = 1; i < n; i++) { var t = i / n; if (blockedAt(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)) return false; } return true; }
  function findPath(x0, z0, x1, z1) {
    var A = room.areas && room.areas.length ? room.areas : [[-room.size.W, -room.size.D, room.size.W, room.size.D]], minX = 1e9, minZ = 1e9, maxX = -1e9, maxZ = -1e9;
    A.forEach(function (a) { minX = Math.min(minX, a[0]); minZ = Math.min(minZ, a[1]); maxX = Math.max(maxX, a[2]); maxZ = Math.max(maxZ, a[3]); });
    minX = Math.min(minX, -room.size.W); maxX = Math.max(maxX, room.size.W); minZ = Math.min(minZ, -room.size.D); maxZ = Math.max(maxZ, room.size.D);
    var C = 0.25, nx = Math.ceil((maxX - minX) / C) + 1, nz = Math.ceil((maxZ - minZ) / C) + 1; if (nx * nz > 40000) return null;
    var cx = function (i) { return minX + i * C; }, cz = function (k) { return minZ + k * C; };
    var si = Math.round((x0 - minX) / C), sk = Math.round((z0 - minZ) / C), ti = Math.round((x1 - minX) / C), tk = Math.round((z1 - minZ) / C);
    var blk = new Uint8Array(nx * nz); for (var i = 0; i < nx; i++) for (var k = 0; k < nz; k++) blk[k * nx + i] = blockedAt(cx(i), cz(k)) ? 1 : 0;
    function near(i, k) { if (i >= 0 && k >= 0 && i < nx && k < nz && !blk[k * nx + i]) return [i, k]; for (var r = 1; r < 6; r++) for (var a = -r; a <= r; a++) for (var b = -r; b <= r; b++) { var ii = i + a, kk = k + b; if (ii >= 0 && kk >= 0 && ii < nx && kk < nz && !blk[kk * nx + ii]) return [ii, kk]; } return null; }
    var s0 = near(si, sk), t0 = near(ti, tk); if (!s0 || !t0) return null;
    var start = s0[1] * nx + s0[0], goal = t0[1] * nx + t0[0], g = new Float32Array(nx * nz).fill(1e9), from = new Int32Array(nx * nz).fill(-1), open = [start], inO = new Uint8Array(nx * nz), done = new Uint8Array(nx * nz);
    g[start] = 0; inO[start] = 1; var gx = t0[0], gz = t0[1], h = function (n) { var i2 = n % nx, k2 = (n / nx) | 0; return Math.hypot(i2 - gx, k2 - gz); }, it = 0;
    while (open.length && it++ < 20000) {
      var bi = 0, bf = 1e9; for (var o2 = 0; o2 < open.length; o2++) { var f = g[open[o2]] + h(open[o2]); if (f < bf) { bf = f; bi = o2; } }
      var n = open[bi]; open.splice(bi, 1); inO[n] = 0; if (n === goal) break; done[n] = 1;
      var ni = n % nx, nk = (n / nx) | 0;
      for (var dx = -1; dx <= 1; dx++) for (var dz = -1; dz <= 1; dz++) { if (!dx && !dz) continue; var mi = ni + dx, mk = nk + dz; if (mi < 0 || mk < 0 || mi >= nx || mk >= nz) continue; var m = mk * nx + mi; if (blk[m] || done[m]) continue;
        if (dx && dz && (blk[nk * nx + mi] || blk[mk * nx + ni])) continue;                // no squeezing past a corner
        var ng = g[n] + (dx && dz ? 1.414 : 1); if (ng < g[m]) { g[m] = ng; from[m] = n; if (!inO[m]) { open.push(m); inO[m] = 1; } } }
    }
    if (from[goal] < 0 && goal !== start) return null;
    var pts = [], c = goal; while (c >= 0) { pts.unshift({ x: cx(c % nx), z: cz((c / nx) | 0) }); c = from[c]; }
    pts[pts.length - 1] = blockedAt(x1, z1) ? pts[pts.length - 1] : { x: x1, z: z1 };
    var out = [], cur = { x: x0, z: z0 }, idx = 0;                                      // cut the corners that can be cut
    while (idx < pts.length) { var far = idx; for (var j2 = pts.length - 1; j2 > idx; j2--) if (lineClear(cur, pts[j2])) { far = j2; break; } out.push(pts[far]); cur = pts[far]; idx = far + 1; }
    return out;
  }
  function walkPath(x, z, extra) {
    var p = findPath(P.x, P.z, x, z), w = { stuck: 0 }; if (extra) for (var k in extra) w[k] = extra[k];
    if (p && p.length) { w.x = p[0].x; w.z = p[0].z; w.path = p.slice(1); } else { w.x = x; w.z = z; w.path = []; }
    walkTo = w; return w;
  }


  /* ---- switches on the things (2026-11-13): where a thing can carry a real control, it does — a brass button, a toggle,
     a pull lever, a red mushroom — and pressing it starts the thing directly (no text to tap). A faint ring pulses round
     each so it reads as pressable. Tapping the thing itself still opens it in full. */
  var SWSPEC = {
    gramophone: { p: [0.2, 0.3, 0.212], kind: 'push', act: 'music', tip: '留声机 · 播放 / 停' },
    projector16: { p: [0.12, 0.72, 0.262], kind: 'toggle', act: 'open', tip: '放映机 · 开' },
    projector: { p: [0, 0.05, 0.165], kind: 'push', act: 'open', tip: '全息投影 · 开' },
    holoDesk: { p: [0.3, 0.722, 0.2], kind: 'mush', up: true, act: 'open', tip: '全息操作台 · 启动' },
    tsqPortal: { p: [0.62, 1.0, 0.17], kind: 'lever', act: 'tsq', tip: '拉下 · 去时代广场' },
    backpack: { p: [0, 0.3, 0.3], kind: 'clasp', act: 'open', tip: '打开背包' },
    aquarium: { p: [0.37, 0.42, 0.3], kind: 'toggle', act: 'light', tip: '水族缸的灯' }
  };
  var SWS = [], SWHITS = [];
  (function () {
    function L(h) { return new THREE.Color(h).convertSRGBToLinear(); }
    var brass = new THREE.MeshStandardMaterial({ color: L(0xc9a24a), roughness: 0.25, metalness: 0.9 }), dark = new THREE.MeshStandardMaterial({ color: L(0x1a1410), roughness: 0.5, metalness: 0.3 });
    var red = new THREE.MeshStandardMaterial({ color: L(0xc0281e), roughness: 0.3, emissive: L(0x300404) }), ivory = new THREE.MeshStandardMaterial({ color: L(0xf1ead8), roughness: 0.35 });
    objects.forEach(function (o) {
      var sp = SWSPEC[o.id]; if (!sp) return;
      var g = new THREE.Group(); g.name = 'switch-' + o.id; g.position.fromArray(sp.p); if (sp.up) g.rotation.x = -Math.PI / 2; o.group.add(g);
      var mount = new THREE.Mesh(new THREE.BoxGeometry(0.07, sp.kind === 'lever' ? 0.16 : 0.07, 0.03), dark); mount.position.z = -0.012; g.add(mount);
      var bez = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.005, 8, 24), brass); bez.position.z = 0.004; g.add(bez);
      var mov = new THREE.Group(); g.add(mov);
      if (sp.kind === 'push' || sp.kind === 'mush') { var cap = new THREE.Mesh(sp.kind === 'mush' ? new THREE.SphereGeometry(0.026, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2) : new THREE.CylinderGeometry(0.018, 0.02, 0.016, 20), sp.kind === 'mush' ? red : (o.id === 'gramophone' ? ivory : red)); cap.rotation.x = Math.PI / 2; cap.position.z = 0.01; mov.add(cap); }
      else if (sp.kind === 'toggle') { var st = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.04, 8), brass); st.position.y = 0.018; mov.add(st); var tip = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), ivory); tip.position.y = 0.04; mov.add(tip); mov.rotation.x = 0.55; }
      else if (sp.kind === 'lever') { var arm = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.1, 8), brass); arm.position.y = 0.05; mov.add(arm); var knob = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 10), red); knob.position.y = 0.1; mov.add(knob); mov.rotation.x = 0.35; }
      else { var latch = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.012), brass); latch.position.z = 0.008; mov.add(latch); }
      var ring = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.036, 32), new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); ring.position.z = 0.006; g.add(ring);
      var hit = new THREE.Mesh(new THREE.SphereGeometry(sp.kind === 'lever' ? 0.09 : 0.065, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(0, sp.kind === 'lever' ? 0.05 : 0, 0.01); g.add(hit);
      var w = { o: o, sp: sp, g: g, mov: mov, ring: ring, t: -9, on: false }; hit.userData.sw = w; SWS.push(w); SWHITS.push(hit);
    });
  })();
  function swAt(e) {
    if (!SWHITS.length) return null; ndc.set(e.clientX / window.innerWidth * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    var h = ray.intersectObjects(SWHITS.filter(function (m) { var o = m.userData.sw.o; return !o.stashed && o.group.visible; }), false); return h.length ? h[0].object.userData.sw : null;
  }
  function pressSwitch(w) {
    var o = w.o, sp = w.sp; w.t = T; noteInput(); task = null;
    if (third() && o.centre && !AV.sitting) { P.yaw = Math.atan2(-(o.centre.x - P.x), -(o.centre.z - P.z)); gesture('reach', 0.8); dirty = true; }
    if (sp.act === 'music') { var M = window.SpatialMedia; if (!M) return activate(o); var on = !M.audio.state().playing; M.audio.set({ playing: on }); w.on = on; toast(on ? '留声机响起来了 · 再按一下停' : '留声机停了'); return; }
    if (sp.act === 'light') { var lit = null; o.group.traverse(function (m) { if (m.isPointLight && !lit) lit = m; }); w.on = !w.on; if (lit) lit.visible = !w.on; toast(w.on ? '水族缸的灯关了' : '水族缸的灯开了'); return; }
    if (sp.act === 'tsq' && window.SpatialTSQ) { var p0 = o.panel; o.panel = function () { o.panel = p0; return new Promise(function (res) { window.SpatialTSQ.open(res); }); }; setTimeout(function () { if (o.panel !== p0 && !busy) o.panel = p0; }, 4000); }
    w.on = !w.on; setTimeout(function () { activate(o); }, 260);
  }
  function tickSwitches() {
    for (var i = 0; i < SWS.length; i++) { var w = SWS[i], k = T - w.t, sp = w.sp;
      w.ring.material.opacity = 0.18 + 0.22 * (0.5 + 0.5 * Math.sin(T * 2.6 + i));
      var press = k < 0.35 ? Math.sin(k / 0.35 * Math.PI) : 0;
      if (sp.kind === 'push' || sp.kind === 'mush' || sp.kind === 'clasp') w.mov.position.z = -0.008 * press;
      else if (sp.kind === 'toggle') w.mov.rotation.x += ((w.on ? -0.55 : 0.55) - w.mov.rotation.x) * 0.25;
      else if (sp.kind === 'lever') w.mov.rotation.x = 0.35 + 1.1 * press;
    }
  }

  /* ------------------------------------------------------------ input */
  var ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hits = objects.map(function (o) { return o.hit; }), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function pick(e) {
    ndc.set(e.clientX / window.innerWidth * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    var h = ray.intersectObjects(hits, false); return h.length ? h[0].object.userData.obj : null;
  }
  var ptr = null, keys = {}, joy = { x: 0, y: 0, id: null };
  canvas.addEventListener('pointerdown', function (e) {
    noteInput();
    if (e.pointerType === 'touch' && !body.classList.contains('touch')) { body.classList.add('touch'); showHint(); }
    if (busy) { skipAll(); return; }
    if (askOut && !card.hidden) { askOut(); return; }                            // a thing's card is open: tapping the room only closes it
    if (!body.classList.contains('sh-fold')) fold(true);                         // touching the room folds the buttons away
    if (edit) {
      var ad = arrowAt(e);                                                         // a move arrow: nudge, and keep nudging while held
      if (ad) { ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, drag: false, edit: true, arrow: true }; try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
        nudge(ad); clearInterval(nudgeT); clearTimeout(nudgeD); nudgeD = setTimeout(function () { nudgeT = setInterval(function () { nudge(ad); }, 90); }, 380); return; }
      /* on the thing: drag it. On the empty room: a tap ends the editing (placed if it may stand there), a drag still moves it */
      ndc.set(e.clientX / window.innerWidth * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
      var onIt = ray.intersectObject(edit.g, true).length > 0;
      ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, drag: false, edit: true, blank: !onIt }; try { canvas.setPointerCapture(e.pointerId); } catch (er) {} if (onIt) editMove(e); return;
    }
    ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, drag: false }; try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
    /* a thing that takes a drag itself (o.grab: the Scenic Window turns its view): dragging on it moves it, not the look */
    if (mode === 'explore' || mode === 'desk') { var gr = pick(e); if (gr && gr.grab && !gr.stashed) ptr.grab = gr; }
    /* long press on a thing: pick it up to move it (then drag it, or tap the arrows round it) */
    var lpE = { clientX: e.clientX, clientY: e.clientY }, mine = ptr;
    ptr.lp = setTimeout(function () {
      if (ptr !== mine || ptr.drag || edit || busy || mode !== 'explore') return;
      var nl = nearestAt(lpE), o = nl.o || nl.x; if (!o) return;
      ptr.long = true; try { if (navigator.vibrate) navigator.vibrate(12); } catch (er) {}
      startEdit(o); toast('拖动它，或点周围的箭头微调 · 放好后点 ✓');
    }, 520);
  });
  canvas.addEventListener('pointermove', function (e) {
    if (busy) return;
    if (edit) { if (ptr && ptr.arrow) return;
      if (ptr && ptr.blank) { if (Math.abs(e.clientX - ptr.sx) + Math.abs(e.clientY - ptr.sy) > 7) ptr.blank = false; else return; }
      if ((ptr && ptr.id === e.pointerId) || (e.pointerType === 'mouse' && e.buttons)) editMove(e); return; }   // a mouse moves it only while pressed: hovering leaves it where it is, so the bar can be reached
    if (!ptr || ptr.id !== e.pointerId) { if (e.pointerType === 'mouse') setHot(pick(e)); return; }
    var dx = e.clientX - ptr.x, dy = e.clientY - ptr.y; ptr.x = e.clientX; ptr.y = e.clientY;
    if (!ptr.drag && Math.abs(e.clientX - ptr.sx) + Math.abs(e.clientY - ptr.sy) > 7) { ptr.drag = true; clearTimeout(ptr.lp); canvas.classList.add('drag'); walkTo = null; if (ptr.grab) try { ptr.grab.grab('start', 0, 0, e); } catch (er) {} }
    if (!ptr.drag) return;
    if (ptr.grab) { try { ptr.grab.grab('move', dx, dy, e); } catch (er) {} dirty = true; return; }
    var s = 0.0042 * (camera.fov / 60);
    if (mode === 'desk') { DK.yaw = clamp(DK.yaw + dx * s, -2.2, 2.2); DK.pitch = clamp(DK.pitch + dy * s, -0.45, 0.75); }
    else { P.yaw += dx * s; P.pitch = clamp(P.pitch + dy * s, -1.1, 1.1); }
    dirty = true;
  });
  function up(e) {
    if (!ptr || ptr.id !== e.pointerId) return;
    clearTimeout(ptr.lp); clearInterval(nudgeT); clearTimeout(nudgeD);
    var wasDrag = ptr.drag, wasEdit = ptr.edit, wasLong = ptr.long, grab = ptr.grab, blank = ptr.blank; ptr = null; canvas.classList.remove('drag');
    if (wasEdit && blank && edit && e.type !== 'pointercancel') { endEdit(edit.valid ? 'ok' : 'cancel'); return; }   // a tap on the empty room: done editing
    if (wasDrag && grab) { try { grab.grab('end', 0, 0, e); } catch (er) {} return; }
    if (wasEdit || wasLong || edit) return;
    if (wasDrag || busy || e.type === 'pointercancel') return;
    var swh = mode === 'explore' || mode === 'desk' ? swAt(e) : null; if (swh) { pressSwitch(swh); return; }
    if (third() && avatarHit(e)) { figureMenu(); return; }
    var nb = nearestAt(e), o = nb.o, x = nb.x;
    if (o) { activate(o); return; }
    if (x) { if (x.press) { try { var said = x.press(); if (said) toast(said); } catch (er) {} return; } extraCard(x); return; }   // a thing with its own control (the light switch) works on a tap
    if (mode !== 'explore') return;
    var hit = ray.ray.intersectPlane(floor, v3a);                                  // pick() has set the ray
    if (hit && inArea(hit.x, hit.z) && ray.ray.direction.y < -0.05) { if (third()) walkPath(hit.x, hit.z, { face: true }); else walkTo = { x: hit.x, z: hit.z, stuck: 0 }; }
  }
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('dblclick', function () { if (mode === 'desk' && !busy) { DK.yaw = 0; DK.pitch = 0; dirty = true; } });
  window.addEventListener('keydown', function (e) {
    if (inFeature || body.hidden) return;
    if (busy) { if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') skipRunAll(); return; }
    if (/^(INPUT|SELECT|TEXTAREA)$/.test((e.target && e.target.tagName) || '')) return;
    keys[e.code] = true; noteInput(); task = null;
    if (e.key === 'c' || e.key === 'C') sitToggle();
    if (e.key === '1') setMode('explore'); else if (e.key === '2') setMode('desk'); else if (e.key === 'v' || e.key === 'V') { if (mode === 'explore') setView(S.view === '1p' ? '3p' : '1p'); }
    else if (e.key === 'Escape') $('settings').hidden = true;
    if (/^Arrow|^Space$/.test(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { keys[e.code] = false; });
  window.addEventListener('blur', function () { keys = {}; });
  /* thumb stick (touch) */
  var stick = $('stick'), knob = stick.firstElementChild;
  function stickMove(e) { var r = stick.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2), l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } joy.x = x; joy.y = y; knob.style.transform = 'translate(' + x * 30 + 'px,' + y * 30 + 'px)'; }
  stick.addEventListener('pointerdown', function (e) { noteInput(); task = null; joy.id = e.pointerId; try { stick.setPointerCapture(e.pointerId); } catch (er) {} walkTo = null; stickMove(e); });
  stick.addEventListener('pointermove', function (e) { if (joy.id === e.pointerId) stickMove(e); });
  function stickUp(e) { if (joy.id !== e.pointerId) return; joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; }
  stick.addEventListener('pointerup', stickUp); stick.addEventListener('pointercancel', stickUp);

  /* inside the room box, or in one of the environment's walkable areas (a doorway, a terrace) */
  function inRoom(x, z, m) { return Math.abs(x) <= room.size.W - m && Math.abs(z) <= room.size.D - m; }
  function inArea(x, z) { if (inRoom(x, z, RAD + 0.03)) return true; return (room.areas || []).some(function (a) { return x >= a[0] && x <= a[2] && z >= a[1] && z <= a[3]; }); }
  function collide(px, pz) {
    if (!inArea(P.x, P.z)) {                                                       // slide along whichever axis still fits
      if (px !== undefined && inArea(P.x, pz)) P.z = pz; else if (px !== undefined && inArea(px, P.z)) P.x = px;
      else if (px !== undefined) { P.x = px; P.z = pz; }
      else { var W = room.size.W - RAD - 0.03, D = room.size.D - RAD - 0.03; P.x = clamp(P.x, -W, W); P.z = clamp(P.z, -D, D); }
    }
    room.solids.forEach(function (b) {
      var x0 = b[0] - RAD, z0 = b[1] - RAD, x1 = b[2] + RAD, z1 = b[3] + RAD;
      if (P.x <= x0 || P.x >= x1 || P.z <= z0 || P.z >= z1) return;
      var a = P.x - x0, c = x1 - P.x, d = P.z - z0, f = z1 - P.z, m = Math.min(a, c, d, f);
      if (m === a) P.x = x0; else if (m === c) P.x = x1; else if (m === d) P.z = z0; else P.z = z1;
    });
    XS.forEach(function (x) {                                                     // furniture you placed stands in the way too
      if (x.place !== 'floor' || !x.hit) return; _xb.setFromObject(x.hit); if (_xb.max.y - _xb.min.y < 0.15) return;   // a rug is walked on
      var x0 = _xb.min.x - RAD, z0 = _xb.min.z - RAD, x1 = _xb.max.x + RAD, z1 = _xb.max.z + RAD;
      if (P.x <= x0 || P.x >= x1 || P.z <= z0 || P.z >= z1) return;
      var a = P.x - x0, c = x1 - P.x, d = P.z - z0, f = z1 - P.z, m = Math.min(a, c, d, f);
      if (m === a) P.x = x0; else if (m === c) P.x = x1; else if (m === d) P.z = z0; else P.z = z1;
    });
  }
  var _xb = new THREE.Box3();
  /* an outside model's own furniture (env-glb.js): the room is furnished once with it where it stood; every load rebuilds
     the placed pieces with the real models */
  window.addEventListener('spatialhome:furnish', function (e) {
    var d = e.detail || {}; if (!room || room.envId !== d.env) return;
    var L = layout();
    if (!L.furnished) { L.extras = (L.extras || []).concat((d.items || []).filter(function (it) { return !(L.extras || []).some(function (x) { return x.uid === it.uid; }); })); L.furnished = 1; saveLayout(room.envId, L); }
    if (room.upgrade && (L.up | 0) < room.upgrade.v) { try { room.upgrade.fn(L); } catch (er) {} L.up = room.upgrade.v; saveLayout(room.envId, L); }   // the room's own refurnishing, once
    placeAll();
  });
  function move(dt) {
    if (mode !== 'explore' || busy) return;
    if (T < AV.standUntil) return;                                                  // getting up from the chair
    if (AV.sitting) {
      var want = keys.KeyW || keys.KeyS || keys.KeyA || keys.KeyD || keys.ArrowUp || keys.ArrowDown || joy.x || joy.y || walkTo;
      if (want) { AV.sitting = false; AV.standUntil = T + 0.6; sitBtnShow(); }
      return;
    }
    var f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y, r = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x;
    var turn = (keys.ArrowLeft || keys.KeyQ ? 1 : 0) - (keys.ArrowRight || keys.KeyE ? 1 : 0);
    if (turn) { P.yaw += turn * 1.9 * dt; dirty = true; }
    var px = P.x, pz = P.z, sp = 2.1 * dt;
    if (f || r) {
      walkTo = null; var l = Math.hypot(f, r); if (l > 1) { f /= l; r /= l; }
      P.x += (-Math.sin(P.yaw) * f + Math.cos(P.yaw) * r) * sp; P.z += (-Math.cos(P.yaw) * f - Math.sin(P.yaw) * r) * sp;
    } else if (walkTo) {
      var dx = walkTo.x - P.x, dz = walkTo.z - P.z, d = Math.hypot(dx, dz);
      if (walkTo.face && d > 0.2) { P.yaw += angTo(Math.atan2(-dx, -dz), P.yaw) * Math.min(1, dt * 3.5); }   // the figure turns to where it goes
      if (d < (walkTo.path && walkTo.path.length ? 0.14 : 0.06)) { if (walkTo.path && walkTo.path.length) { var nx2 = walkTo.path.shift(); walkTo.x = nx2.x; walkTo.z = nx2.z; walkTo.stuck = 0; } else walkTo = null; }
      else { var st = Math.min(d, sp * (walkTo.slow ? 0.55 : 1)); P.x += dx / d * st; P.z += dz / d * st; }
    } else return;
    collide(px, pz);
    if (walkTo && Math.hypot(P.x - px, P.z - pz) < sp * 0.2 && ++walkTo.stuck > 6) walkTo = null;
    dirty = true;
  }

  /* ------------------------------------------------------------ top bar, settings */
  $('modeSeg').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b && b.dataset.mode !== mode) setMode(b.dataset.mode); });
  $('viewBtn').addEventListener('click', function () { setView(S.view === '1p' ? '3p' : '1p'); sitBtnShow(); });
  $('sitBtn').addEventListener('click', sitToggle);
  var setEl = $('settings');
  function renderSync() { var t = $('syncText'), M = window.MinestHomeStore; if (t) t.textContent = M ? '摆放与默认物件 · ' + M.status().text : '摆放只存在本机'; }
  function renderSettings() {
    renderSync();
    $('optDefault').value = S.def; $('optDesk').value = S.deskStyle || 'classic'; $('optTime').value = S.tod || 'auto'; $('optMedal').value = S.medal === 'wall' ? 'wall' : 'box'; $('optMotion').checked = !!S.motion; if ($('optPreload')) $('optPreload').checked = !!S.preload; if ($('optBoot')) $('optBoot').checked = typeof S.boot === 'boolean' ? S.boot : window.__SPATIAL_HOME_BOOT_DEFAULT__ !== false;
    var st = B.state(), dot = $('hostDot');
    dot.className = st === 'ready' ? 'ok' : (st === 'loading' ? 'wait' : '');
    $('hostText').textContent = EMBED ? '就在这个 Minest 里 · ' + (location.pathname.split('/').pop() || 'index.html') : (st === 'ready' ? '已连接 ' : st === 'loading' ? '载入中 ' : '尚未载入 ') + B.appUrl().replace(location.origin, '');
    $('featList').innerHTML = objects.filter(function (o) { return !o.local; }).map(function (o) {
      var F = B.FEATURES[o.feature], av = B.available(o.feature), unknown = B.needsHost(o.feature) && st !== 'ready' && !av.length;
      return '<li class="' + (!av.length && !unknown ? 'no' : '') + '"><b>' + o.icon + ' ' + o.name + '</b><span>' + (av.length ? av.map(function (t) { return esc(t.label); }).join(' · ') : (unknown ? '载入后可知' : '未接上：' + esc(F.title))) + '</span></li>';
    }).join('');
  }
  function markAvailability() {
    if (B.state() !== 'ready') return;
    objects.forEach(function (o) { if (o.local) return; var off = !B.available(o.feature).length; o.lab.classList.toggle('off', off); o.chip.classList.toggle('off', off); });
    if (!setEl.hidden) renderSettings();
  }
  window.addEventListener('spatialhome:host', markAvailability);
  /* ------------------------------------------------------------ environments: the things stay theirs, only the place changes */
  /* ------------------------------------------------------------ Phase 3: the backpack and free placement
     A layout per environment: S.layouts[env] = { <thing id>: { p, ry, stashed }, extras: [ { uid, kind, p, ry, ref, title } ] }.
     Nothing is copied: a My World thing on display keeps only its ids (board / card / thing) and its title for the label.
     Every thing's close-up camera is stored relative to the thing, so it follows wherever the thing goes. */
  var PLACE = { scenicWindow: 'floor', board: 'wall', aquarium: 'floor', backpack: 'floor', gramophone: 'floor', projector16: 'floor', tsqPortal: 'floor', holoDesk: 'floor' }, REF = window.SpatialRoom.parts.anchors(0.95);
  function placeType(o) { return o.style === 'wall' ? 'wall' : (PLACE[o.id] || 'surface'); }
  function m4of(p, ry) { return new THREE.Matrix4().makeRotationY(ry).setPosition(p[0], p[1], p[2]); }
  function localize(o) {
    if (o.focusL !== undefined) return;
    var a = REF[o.anchor]; if (!a) { o.focusL = null; return; }
    var inv = m4of(a.p, a.ry).invert();
    function L(f) { return f ? { pos: new THREE.Vector3().fromArray(f.pos).applyMatrix4(inv).toArray(), look: new THREE.Vector3().fromArray(f.look).applyMatrix4(inv).toArray() } : null; }
    o.focusL = L(o.focus); o.focus2L = L(o.focus2);
  }
  function settle(o) {
    o.group.updateMatrixWorld(true);
    o.labelAt = new THREE.Vector3(o.label[0], o.label[1], o.label[2]).applyMatrix4(o.group.matrixWorld);
    o.centre = new THREE.Box3().setFromObject(o.hit).getCenter(new THREE.Vector3());
    var M = m4of([o.group.position.x, o.group.position.y, o.group.position.z], o.group.rotation.y);
    function Wf(f) { return { pos: new THREE.Vector3().fromArray(f.pos).applyMatrix4(M).toArray(), look: new THREE.Vector3().fromArray(f.look).applyMatrix4(M).toArray() }; }
    if (o.focusL) o.focus = Wf(o.focusL); if (o.focus2L) o.focus2 = Wf(o.focus2L);
  }
  /* layouts per environment: MinestKnowledge 'bp:home:<env>' (synced with the account, like the rest of My World); S.layouts is the local copy */
  var LCACHE = {}, LJSON = {}, DEFS = window.SpatialHomeDefaults;
  /* the room's defaults, when you set them (home-defaults.js): newer than the layout → the room is set out by them */
  function defCtx() { return { known: knownKind, spot: spotFor, upV: room.upgrade ? room.upgrade.v : 0, movable: !!room.movable }; }
  function layoutOf(env) {
    var v = layoutOf0(env);
    if (DEFS && room && room.envId === env) { var n = DEFS.apply(env, v, defCtx()); if (n) { LCACHE[env] = n; saveLayout(env, n); return n; } }
    return v;
  }
  function layoutOf0(env) {
    if (LCACHE[env]) return LCACHE[env];
    var BPs = window.MinestBackpack && window.MinestBackpack.store, v = BPs ? BPs.get('bp:home:' + env) : null;
    if (v && typeof v === 'object') LJSON[env] = JSON.stringify(v);
    if (!v || typeof v !== 'object') { if (!S.layouts || typeof S.layouts !== 'object') S.layouts = {}; v = S.layouts[env] || {}; }
    if (room && room.envId === env && room.defaultLayout && !v.showroom) {              // a showroom room is furnished once (later changes are yours)
      var d0 = room.defaultLayout(); v = JSON.parse(JSON.stringify(v)); v.extras = (v.extras || []).concat((d0.extras || []).filter(function (e) { return !(v.extras || []).some(function (x) { return x.uid === e.uid; }); }));
      v.showroom = 1; LCACHE[env] = v; saveLayout(env, v);
    }
    if (room && room.envId === env && room.upgrade && !room.movable && (v.up | 0) < room.upgrade.v) {   // the room's refurnishing, once (a room with its own model furniture does it when that has loaded)
      v = LCACHE[env] === v ? v : JSON.parse(JSON.stringify(v)); try { room.upgrade.fn(v); } catch (er) {} v.up = room.upgrade.v; LCACHE[env] = v; saveLayout(env, v); return v;
    }
    if (LCACHE[env] === v) return v;
    return (LCACHE[env] = JSON.parse(JSON.stringify(v)));
  }
  /* a layout goes to the synced store only when it changed: every save() passes here, and a fresh time on an unchanged
     layout would make a device that only looked round the room win over the moves made on another one */
  function saveLayout(env, v) {
    LCACHE[env] = v; if (!S.layouts || typeof S.layouts !== 'object') S.layouts = {}; S.layouts[env] = v;
    var BPs = window.MinestBackpack && window.MinestBackpack.store, js = JSON.stringify(v);
    if (BPs && LJSON[env] !== js) { LJSON[env] = js; BPs.set('bp:home:' + env, v); }
  }
  function knownKind(k) { return !!(window.SpatialFurniture && typeof window.SpatialFurniture[k] === 'function') || /^(pedestal|wallshelf|vitrine)$/.test(k); }
  function spotFor() { var s = room.start.pos; return [+(s[0] - Math.sin(room.start.yaw) * 1.4).toFixed(2), 0, +(s[2] - Math.cos(room.start.yaw) * 1.4).toFixed(2)]; }
  /* another device moved things, or changed the defaults (the store merged it in): the room shown follows */
  var DEFT = {};
  /* undo of a removal: the room's layout and its defaults as they were just before */
  function snapRoom() { var env = room.envId; return { env: env, L: JSON.stringify(layout()), d: DEFS ? JSON.stringify(DEFS.get(env)) : 'null' }; }
  function undoTo(sn) {
    if (!room || room.envId !== sn.env) { toast('已经换了房间，撤销不了'); return; }
    if (edit) endEdit('cancel');
    var L = JSON.parse(sn.L);
    if (DEFS && sn.d !== JSON.stringify(DEFS.get(sn.env))) {
      var d = JSON.parse(sn.d), nd = DEFS.put(sn.env, d ? { fn: d.fn, extras: d.extras } : null);
      L.defAt = nd ? nd.at : (L.defAt || 0); if (room.upgrade && nd) L.defUp = room.upgrade.v; DEFT[sn.env] = nd ? nd.at : 0;
    }
    delete LCACHE[sn.env]; saveLayout(sn.env, L); placeAll(); refreshHotbar(); if (DEFS) DEFS.edited(); toast('已撤销');
  }
  var remoteT = 0;
  function remoteCheck() {
    clearTimeout(remoteT);
    if (!room) return;
    if (edit || busy) { remoteT = setTimeout(remoteCheck, 800); return; }        // after the move or the transition
    var env = room.envId, BPs = window.MinestBackpack && window.MinestBackpack.store, v = BPs ? BPs.get('bp:home:' + env) : null, js = v && typeof v === 'object' ? JSON.stringify(v) : null;
    var dt = DEFS ? DEFS.time(env) : 0, d0 = DEFT[env]; DEFT[env] = dt;
    if ((js && LJSON[env] && js !== LJSON[env]) || (d0 !== undefined && dt !== d0)) { delete LCACHE[env]; placeAll(); refreshHotbar(); if (DEFS) DEFS.edited(); }
    if (!setEl.hidden) renderSync();
  }
  if (window.MinestHomeStore) window.MinestHomeStore.onChange(remoteCheck);
  function layout() { return layoutOf(room.envId); }
  function rebuildHits() { hits.length = 0; objects.forEach(function (o) { if (!o.stashed) hits.push(o.hit); }); }
  function placeAll() {
    var L = layout();
    objects.forEach(function (o) {
      localize(o);
      var l = L[o.id], a = room.anchors[o.anchor] || REF[o.anchor] || room.anchors['desk.left'];
      var p = l && l.p ? l.p : a.p, ry = l && isFinite(l.ry) ? l.ry : a.ry;
      if (o.fit) o.fit(a);                                                       // a thing sized by its room (the Scenic Window)
      o.group.position.set(p[0], p[1], p[2]); o.group.rotation.y = ry; o.stashed = l ? !!l.stashed : !!o.startStashed; o.group.visible = !o.stashed;   // some things start in the backpack
      o.chip.classList.toggle('stashed', o.stashed); settle(o);
    });
    rebuildHits(); buildExtras(); refreshHotbar(); dress();
  }
  /* a room can dress the things in its own style (env-glb.js: the Victorian Study's screen for the board, a cabinet for
     the aquarium); the things themselves are unchanged, the dress comes off when the room changes */
  var DRESSED = [], HIDDEN = [], DTICK = [], NOSHOW = new THREE.MeshBasicMaterial({ visible: false });
  function dress() {
    objects.forEach(function (o) { if (o.baseScale0 !== undefined) { o.baseScale = o.baseScale0; delete o.baseScale0; } if (o.undress) { try { o.undress(); } catch (e) {} o.undress = null; } });   // a room's dress may size a thing or change its tap: back to its own (first: it may have moved the thing's own parts into its dress)
    DRESSED.forEach(function (d) { if (d.parent) d.parent.remove(d); try { window.SpatialRoom.disposeTree(d); } catch (e) {} }); DRESSED = [];
    HIDDEN.forEach(function (h) { if (h.l) h.l.intensity = h.i; else h.m.material = h.mat; }); HIDDEN = []; DTICK = [];
    var real = room.realistic && window.SpatialRealistic;
    if (!room.dress && !real) return;
    objects.forEach(function (o) {
      var alone = false;                                                           // a room's own dress can stand alone (no realistic one over it)
      [room.dress && room.dress[o.id], real ? function (ob) { return window.SpatialRealistic.dress(ob); } : null].forEach(function (f, k) {
        if (!f || (k && alone)) return;
        try { var r = f(o); if (!r || !r.group) return; if (!k && r.alone) alone = true; r.group.name = 'dress-' + o.id + (k ? '-real' : ''); o.group.add(r.group); DRESSED.push(r.group); if (r.tick) DTICK.push(r.tick);
          if (r.hideAll) {                                                     // the room's dress replaces the thing's look entirely: its meshes and its lights go (the switch stays)
            var hl = []; o.group.traverse(function (m) {
              for (var p = m.parent; p && p !== o.group; p = p.parent) if (/^(dress-|switch-)/.test(p.name || '')) return;
              if (/^(dress-|switch-)/.test(m.name || '')) return;
              if (m.isLight) { HIDDEN.push({ l: m, i: m.intensity }); hl.push(m); m.intensity = 0; }
              else if (m.isMesh && m.material && m.material !== NOSHOW && m !== o.hit) { HIDDEN.push({ m: m, mat: m.material }); m.material = NOSHOW; }
            });
            DTICK.push(function () { hl.forEach(function (l) { l.intensity = 0; }); });   // a thing that brightens its light on use stays dark here
          }
          if (r.hideVox) o.group.traverse(function (m) {                      // the solid voxel blocks go (glow, holo, the live pictures stay)
            if (!m.isMesh || !m.material || m.material === NOSHOW || !m.material.vertexColors || m.material.type !== 'MeshLambertMaterial') return;
            for (var p = m.parent; p && p !== o.group; p = p.parent) if (/^dress-/.test(p.name || '')) return;
            HIDDEN.push({ m: m, mat: m.material }); m.material = NOSHOW; });
        } catch (e) { if (window.console) console.warn('Spatial Home: dressing ' + o.id, e); }
      });
    });
  }

  /* ---- display furniture, works, machines and collection things set out in the room (instances: layout().extras)
     The models and the operating views come from the Magical Backpack (backpack.js), which takes them from Minest's own
     modules; a layout keeps only ids and where things stand. */
  var XS = [], BP = window.MinestBackpack;
  var NAMES = { pedestal: '展示台', wallshelf: '墙面置物架', vitrine: '玻璃展柜', thing: '我的物品', neon: '作品', machine: '陈列装置' };
  function buildExtras() {
    XS.forEach(function (x) { scene.remove(x.group); }); XS = [];
    var Lb = layout(), OW = BP && BP.owned, n0 = (Lb.extras || []).length;
    if (OW) Lb.extras = (Lb.extras || []).filter(function (e) { if (!e.ref) return true; var o = OW.get(e.ref); return !o || (o.w === 'home' && o.env === room.envId && o.uid === e.uid); });
    if (Lb.extras && Lb.extras.length !== n0) saveLayout(room.envId, Lb);
    (Lb.extras || []).forEach(function (e) {
      var m = BP.model(THREE, e), hb = m.hb, hit = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.05, hb[0]), Math.max(0.05, hb[1]), Math.max(0.05, hb[2])), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.set(0, m.hbY != null ? m.hbY : hb[1] / 2, m.hbZ || 0); m.group.add(hit);
      m.group.position.fromArray(e.p); m.group.rotation.y = e.ry || 0; scene.add(m.group);
      if (room.envId === 'victorian' && e.kind === 'vic-armour') m.press = function () { var st = window.MinestStudySecret = window.MinestStudySecret || { open: false, progress: 0 }; st.reduced = !!S.motion; st.open = !st.open; return st.open ? '咔哒——书架正在转开。' : '机关书架正在合拢。'; };
      var x = { e: e, group: m.group, hit: hit, place: m.place, tick: m.tick, machine: m.machine, press: m.press }; hit.userData.extra = x; XS.push(x);
      if (m.piano) x.press = function () { pianoOpen(x, m.piano); return '🎹 魔法钢琴 · 弹起来吧'; };   // the study's grand: sit down and play
    });
  }
  /* ------------------------------------------------------------ the magic piano (2026-11-20, the user): sit at the
     study's grand and play it — the computer keyboard (two octaves: Z…/ and Q…P, [ ] for the octave), a tap on the
     3D keys, or the keys on the screen (several fingers, slides); each note sounds and the key throws up light */
  var PNO = null;
  var PKEY = { z: 0, s: 1, x: 2, d: 3, c: 4, v: 5, g: 6, b: 7, h: 8, n: 9, j: 10, m: 11, ',': 12, l: 13, '.': 14, ';': 15, '/': 16,
    q: 12, '2': 13, w: 14, '3': 15, e: 16, r: 17, '5': 18, t: 19, '6': 20, y: 21, '7': 22, u: 23, i: 24, '9': 25, o: 26, '0': 27, p: 28 };
  function pianoOpen(x, P) {
    if (PNO || busy) return;
    x.group.updateMatrixWorld(true);
    var eye = P.body.localToWorld(new THREE.Vector3(0, 1.36, 0.17 + 0.98)), look = P.body.localToWorld(new THREE.Vector3(0, 0.72, 0.1));
    PNO = { P: P, x: x, base: 48, held: {}, ptr: {}, pc: camera.position.clone(), pq: camera.quaternion.clone() };
    busy = true; walkTo = null; setHot(null); body.classList.add('busy');
    flyLook([eye.x, eye.y, eye.z], [look.x, look.y, look.z], 0.9).then(function () { if (PNO) pianoHud(true); });
  }
  function pianoClose() {
    if (!PNO) return; var st = PNO; PNO = null;
    Object.keys(st.held).forEach(function (k) { st.P.noteOff(st.held[k]); }); Object.keys(st.ptr).forEach(function (k) { st.P.noteOff(st.ptr[k]); });
    pianoHud(false);
    fly(st.pc, st.pq, 0.8).then(function () { camAuto = true; busy = false; body.classList.remove('busy'); });
  }
  var pHud = null, pHit = null;
  function pianoHud(on) {
    if (!on) { if (pHud) pHud.remove(); if (pHit) pHit.remove(); pHud = pHit = null; return; }
    pHit = document.createElement('div'); pHit.id = 'sh-pianohit'; body.appendChild(pHit);
    pHud = document.createElement('div'); pHud.id = 'sh-piano';
    var touch = body.classList.contains('touch');
    pHud.innerHTML = '<div class="pk" data-keys' + (touch ? '' : ' hidden') + '></div>' +
      '<div class="pb"><b>🎹 魔法钢琴</b><span class="ph">' + (touch ? '点下面的琴键，或直接点钢琴的键' : '电脑键盘弹：Z S X D C … / 与 Q 2 W 3 E … P · [ ] 换八度 · 也可以直接点琴键') + '</span>' +
      '<button type="button" data-oct="-1" aria-label="低八度">−</button><i data-octn></i><button type="button" data-oct="1" aria-label="高八度">＋</button>' +
      '<button type="button" data-kb aria-label="屏幕琴键">⌨︎</button><button type="button" data-x aria-label="离开钢琴">离开</button></div>';
    body.appendChild(pHud);
    function octLabel() { pHud.querySelector('[data-octn]').textContent = 'C' + (Math.floor(PNO.base / 12) - 1) + '–C' + (Math.floor(PNO.base / 12) + 1); }
    function keysPaint() {
      var k = pHud.querySelector('[data-keys]'), h = '';
      for (var n = 0; n < 25; n++) { var m = PNO.base + n, bl = [1, 3, 6, 8, 10].indexOf(m % 12) >= 0; if (!bl) h += '<i class="w" data-m="' + m + '">' + (m % 12 === 0 ? '<s>C' + (Math.floor(m / 12) - 1) + '</s>' : '') + '</i>'; }
      k.innerHTML = h; var ws = k.querySelectorAll('.w'), W = 100 / ws.length;
      for (var n2 = 0, wi = 0; n2 < 25; n2++) { var m2 = PNO.base + n2; if ([1, 3, 6, 8, 10].indexOf(m2 % 12) >= 0) { var b = document.createElement('i'); b.className = 'b'; b.dataset.m = m2; b.style.left = (wi * W - W * 0.3) + '%'; b.style.width = (W * 0.6) + '%'; k.appendChild(b); } else wi++; }
      octLabel();
    }
    keysPaint();
    pHud.querySelector('[data-x]').onclick = pianoClose;
    pHud.querySelector('[data-kb]').onclick = function () { var k = pHud.querySelector('[data-keys]'); k.hidden = !k.hidden; };
    [].forEach.call(pHud.querySelectorAll('[data-oct]'), function (b) { b.onclick = function () { PNO.base = clamp(PNO.base + 12 * b.dataset.oct, 21, 96); keysPaint(); }; });
    /* the screen's keys: every finger its own note, a slide plays the keys it crosses */
    var K = pHud.querySelector('[data-keys]');
    function keyAt(e) { var el = document.elementFromPoint(e.clientX, e.clientY); return el && el.closest && el.closest('[data-keys] [data-m]'); }
    function lit(m, on) { var el = K.querySelector('[data-m="' + m + '"]'); if (el) el.classList.toggle('on', on); }
    K.addEventListener('pointerdown', function (e) { e.preventDefault(); var el = keyAt(e); if (!el) return; try { K.setPointerCapture(e.pointerId); } catch (er) {} var m = +el.dataset.m; PNO.ptr['s' + e.pointerId] = m; PNO.P.noteOn(m); lit(m, true); });
    K.addEventListener('pointermove', function (e) { var id = 's' + e.pointerId; if (!(id in PNO.ptr)) return; var el = keyAt(e), m = el ? +el.dataset.m : null; if (m === PNO.ptr[id]) return; PNO.P.noteOff(PNO.ptr[id]); lit(PNO.ptr[id], false); if (m != null) { PNO.P.noteOn(m, 0.7); lit(m, true); PNO.ptr[id] = m; } else delete PNO.ptr[id]; });
    function kUp(e) { var id = 's' + e.pointerId; if (!(id in PNO.ptr)) return; PNO.P.noteOff(PNO.ptr[id]); lit(PNO.ptr[id], false); delete PNO.ptr[id]; }
    K.addEventListener('pointerup', kUp); K.addEventListener('pointercancel', kUp);
    /* the 3D keys: a ray from the finger onto the piano */
    var keyMeshes = PNO.P.keys.map(function (q) { return q.mesh; }), pr = new THREE.Raycaster(), pn = new THREE.Vector2();
    function key3d(e) { var r = canvas.getBoundingClientRect(); pn.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); pr.setFromCamera(pn, camera); var h = pr.intersectObjects(keyMeshes, false); return h.length ? h[0].object.userData.pianoKey : null; }
    pHit.addEventListener('pointerdown', function (e) { e.preventDefault(); var m = key3d(e); if (m == null) return; try { pHit.setPointerCapture(e.pointerId); } catch (er) {} PNO.ptr['d' + e.pointerId] = m; PNO.P.noteOn(m); });
    pHit.addEventListener('pointermove', function (e) { var id = 'd' + e.pointerId; if (!(id in PNO.ptr)) return; var m = key3d(e); if (m === PNO.ptr[id]) return; PNO.P.noteOff(PNO.ptr[id]); if (m != null) { PNO.P.noteOn(m, 0.7); PNO.ptr[id] = m; } else delete PNO.ptr[id]; });
    function dUp(e) { var id = 'd' + e.pointerId; if (!(id in PNO.ptr)) return; PNO.P.noteOff(PNO.ptr[id]); delete PNO.ptr[id]; }
    pHit.addEventListener('pointerup', dUp); pHit.addEventListener('pointercancel', dUp);
  }
  /* the computer keyboard while at the piano: notes, [ ], Esc — and nothing reaches the room (no walking off) */
  window.addEventListener('keydown', function (e) {
    if (!PNO || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (e.key === 'Escape') return pianoClose();
    if (e.key === '[' || e.key === ']') { PNO.base = clamp(PNO.base + (e.key === ']' ? 12 : -12), 21, 96); if (pHud) { var o = pHud.querySelector('[data-octn]'); pianoHud(false); pianoHud(true); } return; }
    var k = String(e.key).toLowerCase(); if (!(k in PKEY) || e.repeat || PNO.held[k] != null) return;
    var m = PNO.base + PKEY[k]; PNO.held[k] = m; PNO.P.noteOn(m);
  }, true);
  window.addEventListener('keyup', function (e) {
    if (!PNO) return; var k = String(e.key).toLowerCase(); if (PNO.held[k] == null) return;
    e.stopImmediatePropagation(); PNO.P.noteOff(PNO.held[k]); delete PNO.held[k];
  }, true);

  window.addEventListener('spatial:secret-enter', function () {
    if (room.envId !== 'victorian' || body.hidden) return;
    var st = window.MinestStudySecret; if (!st || !st.open || st.progress < 0.999) return;
    if (!window.SpatialTSQ) { toast('时代广场暂时无法打开'); return; }
    paused=true; body.hidden=true;
    window.SpatialTSQ.open(function (r) {
      paused=false; body.hidden=false; resize();
      if (r) { var target=B.FEATURES[r.feature||'kanban'].targets[0]; mainDockReturn=true; paused=true;
        if (B.show(target)) { try { if (r.after) r.after(B.hostWindow()); } catch (e) {} }
        else { mainDockReturn=false; paused=false; }
      }
    });
  });
  /* what is nearest along the ray wins: a piano in front of the window is the piano, not the window */
  function nearestAt(e) {
    var o = pick(e), od = o ? (ray.intersectObject(o.hit, false)[0] || {}).distance : Infinity;
    var x = pickExtra(e), xd = x ? (ray.intersectObject(x.hit, false)[0] || {}).distance : Infinity;
    if (x && (!o || xd < od)) return { x: x }; return { o: o };
  }
  function pickExtra(e) {
    if (!XS.length) return null;
    ndc.set(e.clientX / window.innerWidth * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    var h = ray.intersectObjects(XS.map(function (x) { return x.hit; }), false); return h.length ? h[0].object.userData.extra : null;
  }

  /* ---- Quick Place: a ghost follows the finger over the surfaces it may stand on, snaps, shows green / red, then it is placed */
  var edit = null, srf = new THREE.Raycaster(), nrm = new THREE.Vector3(), editBar = $('edit'), GHOST_OK = new THREE.Color(0x2fbf71), GHOST_NO = new THREE.Color(0xe0483e);
  function ghost(E, on) {
    if (on) {
      E.mats = [];
      var see = function (mt) { var c = mt.clone(); c.transparent = true; c.opacity = Math.min(c.opacity == null ? 1 : c.opacity, 0.62); c.depthWrite = false; return c; };
      E.g.traverse(function (m) { if (!m.isMesh || !m.material) return; var mt = m.material; if (!Array.isArray(mt) && mt.visible === false) return; E.mats.push([m, mt]); m.material = Array.isArray(mt) ? mt.map(see) : see(mt); });
      var box = new THREE.Box3().setFromObject(E.g), sz = box.getSize(new THREE.Vector3());
      E.ring = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(0.2, sz.x + 0.08), Math.max(0.2, sz.z + 0.08)), new THREE.MeshBasicMaterial({ color: GHOST_OK, transparent: true, opacity: 0.35, depthWrite: false }));
      E.ring.rotation.x = -Math.PI / 2; E.ring.position.y = 0.004; E.g.add(E.ring);
    } else {
      (E.mats || []).forEach(function (q) { [].concat(q[0].material).forEach(function (mt) { mt.dispose(); }); q[0].material = q[1]; }); E.mats = [];
      if (E.ring) { E.g.remove(E.ring); E.ring.geometry.dispose(); E.ring.material.dispose(); E.ring = null; }
    }
  }
  function setValid(ok, why) {
    if (!edit) return; edit.valid = ok;
    if (edit.ring) { edit.ring.material.color.copy(ok ? GHOST_OK : GHOST_NO); edit.ring.visible = edit.type !== 'wall'; }
    (edit.mats || []).forEach(function (q) { [].concat(q[0].material).forEach(function (mt) { if (mt.emissive) { mt.emissive.copy(ok ? GHOST_OK : GHOST_NO); mt.emissiveIntensity = 0.25; } }); });
    $('editHint').textContent = ok ? '吸附：' + (edit.snap || '…') + ' · 点箭头 / 方向键微调 · Enter 放好' : (why || '这里放不下');
    editBar.querySelector('[data-e="ok"]').disabled = !ok;
  }
  /* ---- move arrows round the thing being placed (long press, or 🎒 → place): tap one to nudge 5 cm, hold to keep going.
     Floor and surface things move along the room's axes and stay on whatever surface is under them; wall things move
     along the wall and up / down. */
  var arrows = null, arrowHits = [], nudgeT = 0, nudgeD = 0, _ab = new THREE.Box3(), _ac = new THREE.Vector3(), _as = new THREE.Vector3(), downRay = new THREE.Raycaster();
  function arrowGeo() {
    var s = new THREE.Shape(); s.moveTo(0, -0.035); s.lineTo(0.14, -0.035); s.lineTo(0.14, -0.08); s.lineTo(0.26, 0); s.lineTo(0.14, 0.08); s.lineTo(0.14, 0.035); s.lineTo(0, 0.035); s.closePath();
    return new THREE.ShapeGeometry(s);
  }
  function makeArrows() {
    killArrows(); arrows = new THREE.Group(); arrows.name = 'move-arrows'; arrowHits = []; var geo = arrowGeo();
    for (var i = 0; i < 4; i++) {
      var m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: i < 2 ? 0x2f6fd6 : 0x2fbf71, transparent: true, opacity: 0.92, depthTest: false, side: THREE.DoubleSide }));
      m.renderOrder = 20; m.userData.d = new THREE.Vector3(); arrows.add(m); arrowHits.push(m);
    }
    scene.add(arrows); placeArrows();
  }
  function killArrows() { if (!arrows) return; scene.remove(arrows); arrows.children.forEach(function (m) { m.material.dispose(); }); arrows.children[0].geometry.dispose(); arrows = null; arrowHits = []; }
  /* the edit bar floats with the thing: just above it on screen (below it when it is near the top), kept inside the view */
  var _bp = new THREE.Vector3();
  function placeBar() {
    var host = editBar.offsetParent || document.body, R = host.getBoundingClientRect(), C = canvas.getBoundingClientRect();
    _bp.set(_ac.x, _ab.max.y, _ac.z).project(camera); var top = _bp.z < 1;
    var x = C.left - R.left + (_bp.x + 1) / 2 * C.width, y = C.top - R.top + (1 - _bp.y) / 2 * C.height, w = editBar.offsetWidth, h = editBar.offsetHeight;
    _bp.set(_ac.x, _ab.min.y, _ac.z).project(camera); var yb = C.top - R.top + (1 - _bp.y) / 2 * C.height;
    var below = !top || y - h - 18 < 8, Y = below ? Math.min(R.height - h - 8, Math.max(yb, y) + 18) : y - h - 18;
    editBar.style.left = Math.max(8, Math.min(R.width - w - 8, x - w / 2)) + 'px'; editBar.style.top = Math.max(8, Y) + 'px';
  }
  function placeArrows() {
    if (!edit || !arrows) return; var hb = edit.x ? edit.x.hit : edit.o.hit; if (!hb) return;
    _ab.setFromObject(hb); _ab.getCenter(_ac); _ab.getSize(_as); placeBar(); var wall = edit.type === 'wall', t = Math.sin(T * 5) * 0.015;
    arrows.children.forEach(function (m, i) {
      var d = m.userData.d;
      if (wall) { var ry = edit.g.rotation.y; if (i < 2) d.set(Math.cos(ry), 0, -Math.sin(ry)).multiplyScalar(i ? -1 : 1); else d.set(0, i === 2 ? 1 : -1, 0); }
      else d.set(i === 0 ? 1 : i === 1 ? -1 : 0, 0, i === 2 ? -1 : i === 3 ? 1 : 0);
      var half = Math.abs(d.x) * _as.x / 2 + Math.abs(d.y) * _as.y / 2 + Math.abs(d.z) * _as.z / 2;
      m.position.copy(_ac).addScaledVector(d, half + 0.12 + t);
      if (wall) { m.position.y = d.y ? m.position.y : _ac.y; m.rotation.set(0, edit.g.rotation.y, 0); m.rotateZ(Math.atan2(d.y, i < 2 ? (i ? -1 : 1) : 0)); m.position.addScaledVector(new THREE.Vector3(Math.sin(edit.g.rotation.y), 0, Math.cos(edit.g.rotation.y)), 0.05); }
      else { m.position.y = _ab.min.y + 0.03; m.rotation.set(-Math.PI / 2, 0, Math.atan2(-d.z, d.x)); }
    });
  }
  function arrowAt(e) {
    if (!arrows) return null; ndc.set(e.clientX / window.innerWidth * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    var h = ray.intersectObjects(arrowHits, false); return h.length ? h[0].object.userData.d.clone() : null;
  }
  function nudge(d) {
    if (!edit) return; var g = edit.g, step = 0.05;
    g.position.addScaledVector(d, step);
    if (edit.type === 'wall') g.position.y = clamp(g.position.y, 0.9, 2.3);
    else {                                                                         // stay on whatever is under it now
      downRay.set(new THREE.Vector3(g.position.x, g.position.y + 0.5, g.position.z), new THREE.Vector3(0, -1, 0)); g.visible = false;
      var hs = downRay.intersectObjects([room.group].concat(room.surfaces || [], XS.filter(function (x) { return x !== edit.x; }).map(function (x) { return x.group; })), true); g.visible = true;
      var ok = hs.filter(function (h) { var m = h.object.material; return h.face && !(m && m.visible === false) && !(m && m.transparent && m.opacity < 0.3) && h.face.normal.clone().transformDirection(h.object.matrixWorld).y > 0.7; })[0];
      if (ok && (edit.type !== 'floor' || ok.point.y < 0.06 || snapIs(ok, 'pedestal'))) g.position.y = ok.point.y;
    }
    g.updateMatrixWorld(true); setValid(!overlaps(null) && inside(g.position.x, g.position.z));
  }
  /* ---- the screen stays clean: only ✕ and ≡; ≡ unfolds the rest, which fold away again after a while or when you touch the room */
  var foldT = 0;
  function fold(on) {
    body.classList.toggle('sh-fold', on); var mb = $('menuBtn'); mb.classList.toggle('on', !on); mb.setAttribute('aria-expanded', on ? 'false' : 'true');
    clearTimeout(foldT); if (!on) foldT = setTimeout(function () { if (!$('settings').hidden || (BP && BP.isOpen && BP.isOpen())) return fold(false); fold(true); }, 12000);
  }
  $('readingBtn').addEventListener('click', function (e) { e.stopPropagation(); B.setReading(true); });
  $('menuBtn').addEventListener('click', function (e) { e.stopPropagation(); fold(!body.classList.contains('sh-fold')); });
  ['top', 'dock'].forEach(function (id) { $(id).addEventListener('pointerdown', function (e) { if (e.target.closest('#sh-menuBtn')) return; if (!body.classList.contains('sh-fold')) fold(false); }); });
  fold(true);
  function startEdit(t, isNew) {
    if (busy) return;
    closeCard(); $('settings').hidden = true; if (BP && BP.isOpen()) BP.close();
    var g = t.group; edit = { o: t.lab ? t : null, x: t.lab ? null : t, g: g, p0: g.position.clone(), ry0: g.rotation.y, isNew: !!isNew, wasStashed: !!t.stashed, type: t.lab ? placeType(t) : t.place, valid: true, snap: '' };
    if (edit.o) { edit.o.stashed = false; g.visible = true; }
    $('editName').textContent = t.lab ? t.name : ((t.e.title || NAMES[t.e.kind] || '物品'));
    editBar.querySelector('[data-e="rot"]').style.display = edit.type === 'wall' ? 'none' : '';
    ghost(edit, true); setValid(true); $('editHint').textContent = { wall: '点墙面挂上去', floor: '点地面、展台或室外放下', surface: '点桌面、柜面、货架或展台放上去' }[edit.type] + '，或点周围的箭头微调 · R 旋转 · Enter 放好';
    editBar.hidden = false; editBar.classList.add('float'); body.classList.add('editing'); walkTo = null; refreshHotbar(); AV.carry = true;
    g.updateMatrixWorld(true); if (isNew && overlaps(null)) setValid(false, '先挪到空一点的地方');   // a new thing may appear on top of something
    makeArrows();
  }
  function inside(x, z) { return inRoom(x, z, -0.45) || (room.areas || []).some(function (a) { return x >= a[0] - 0.3 && x <= a[2] + 0.3 && z >= a[1] - 0.3 && z <= a[3] + 0.3; }); }
  /* does the ghost overlap something else (other things, other instances)? the thing it stands on does not count */
  function overlaps(support) {
    var me = new THREE.Box3().setFromObject(edit.x ? edit.x.hit : edit.o.hit).expandByScalar(-0.015), other = new THREE.Box3();
    var list = objects.filter(function (o) { return o !== edit.o && !o.stashed; }).map(function (o) { return o.hit; }).concat(XS.filter(function (x) { return x !== edit.x; }).map(function (x) { return x.hit; }));
    if (me.min.y < 0.3 && (room.solids || []).some(function (r) { return me.max.x > r[0] && me.min.x < r[2] && me.max.z > r[1] && me.min.z < r[3]; })) return true;
    return list.some(function (h) { if (support && (h === support || h.parent === support.parent)) return false; other.setFromObject(h); return other.intersectsBox(me) && other.min.y < me.max.y - 0.02 && me.min.y < other.max.y - 0.02; });
  }
  function snapName(h, y) {
    var x = null; XS.forEach(function (q) { var hit = false; q.group.traverse(function (m) { if (m === h.object) hit = true; }); if (hit) x = q; });
    if (x) return x.e.kind === 'pedestal' ? '展台' : (x.e.kind === 'wallshelf' ? '货架' : '展柜');
    if (edit.type === 'wall') return '墙面';
    if (!inRoom(h.point.x, h.point.z, 0)) return '室外';
    return y < 0.06 ? '地面' : (y > 0.7 && y < 0.85 ? '桌面' : '柜面 / 台面');
  }
  function editMove(e) {
    if (!edit) return;
    ndc.set(e.clientX / window.innerWidth * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1); srf.setFromCamera(ndc, camera);
    var targets = [room.group].concat(room.surfaces || [], XS.filter(function (x) { return x !== edit.x; }).map(function (x) { return x.group; }));   // + an outside model's surfaces
    var hs = srf.intersectObjects(targets, true);
    for (var i = 0; i < hs.length; i++) {
      var h = hs[i], m = h.object.material; if (!h.face || (m && m.transparent && m.opacity < 0.3) || (m && m.visible === false)) continue;
      nrm.copy(h.face.normal).transformDirection(h.object.matrixWorld);
      var P2 = h.point; if (!inside(P2.x, P2.z)) return setValid(false, '超出可放置的范围');
      if (edit.type === 'wall') {
        if (Math.abs(nrm.y) > 0.3) { setValid(false, '这件要挂在墙上'); return; }
        edit.g.position.set(P2.x + nrm.x * 0.004, clamp(P2.y, 0.9, 2.3), P2.z + nrm.z * 0.004); edit.g.rotation.y = Math.atan2(nrm.x, nrm.z);
      } else {
        if (nrm.y < 0.7) { if (edit.type === 'floor') continue; setValid(false, '前面是墙，没有可以站的面'); return; }
        if (edit.type === 'floor' && P2.y > 0.06 && !snapIs(h, 'pedestal')) continue;
        edit.g.position.set(Math.round(P2.x * 50) / 50, P2.y, Math.round(P2.z * 50) / 50);
      }
      edit.g.updateMatrixWorld(true); edit.snap = snapName(h, P2.y);
      var sup = null; XS.forEach(function (q) { if (q.hit && q.group !== edit.g) { var hit = false; q.group.traverse(function (mm) { if (mm === h.object) hit = true; }); if (hit) sup = q.hit; } });
      if (overlaps(sup)) setValid(false, '和旁边的东西撞在一起了'); else setValid(true);
      return;
    }
  }
  function snapIs(h, kind) { var r = false; XS.forEach(function (q) { if (q.e.kind === kind) q.group.traverse(function (m) { if (m === h.object) r = true; }); }); return r; }
  function endEdit(how) {
    if (!edit) return; if (how === 'ok' && !edit.valid) return; var E0 = edit;
    AV.carry = false; if (how === 'ok') gesture('place', 0.8); else if (how === 'stash') gesture('reach', 0.7);
    var sn = how === 'stash' && !(E0 && E0.isNew) ? snapRoom() : null;   // a removal can be taken back
    var E = edit, L = layout(); edit = null; killArrows(); ghost(E, false); editBar.hidden = true; body.classList.remove('editing');
    var g = E.g, pos = [+g.position.x.toFixed(3), +g.position.y.toFixed(3), +g.position.z.toFixed(3)], ry = +g.rotation.y.toFixed(4);
    if (how === 'cancel') {
      if (E.x && E.isNew) {
        var ue = E.x.e; L.extras = (L.extras || []).filter(function (e) { return e !== ue; });
        if (ue.ref && BP.owned && ue.uid in pendingReg) { var pr = pendingReg[ue.uid]; delete pendingReg[ue.uid]; if (pr) BP.owned.set(ue.ref, pr); else BP.owned.clear(ue.ref); }
        buildExtras(); save(); refreshHotbar(); if (DEFS) DEFS.edited(how); return;
      }
      g.position.copy(E.p0); g.rotation.y = E.ry0; if (E.o) { E.o.stashed = E.wasStashed; g.visible = !E.wasStashed; settle(E.o); } refreshHotbar(); if (DEFS) DEFS.edited(how); return;
    }
    if (E.o) {
      if (how === 'stash') { L[E.o.id] = { p: pos, ry: ry, stashed: true }; E.o.stashed = true; g.visible = false; toast(E.o.name + ' 已收回背包 · 功能仍可从下方入口进入', sn ? function () { undoTo(sn); } : null); }
      else { L[E.o.id] = { p: pos, ry: ry }; E.o.stashed = false; }
      E.o.chip.classList.toggle('stashed', E.o.stashed); settle(E.o); rebuildHits();
    } else {
      if (how === 'stash') { L.extras = (L.extras || []).filter(function (e) { return e !== E.x.e; }); if (E.x.e.ref && BP.owned) BP.owned.clear(E.x.e.ref); toast('已收回背包 · 原来的作品和 List 都没有改动', sn ? function () { undoTo(sn); } : null); }
      else { E.x.e.p = pos; E.x.e.ry = ry; delete pendingReg[E.x.e.uid]; if (E.x.e.ref && BP.owned) BP.owned.set(E.x.e.ref, { w: 'home', env: room.envId, uid: E.x.e.uid }); }
      buildExtras();
    }
    save(); refreshHotbar(); if (DEFS) DEFS.edited(how);
  }
  ['pointerdown', 'pointermove', 'wheel'].forEach(function (t) { editBar.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
  editBar.addEventListener('click', function (e) {
    var b = e.target.closest('[data-e]'); if (!b || !edit) return; var a = b.getAttribute('data-e');
    if (a === 'rot' || a === 'rot15') { edit.g.rotation.y += a === 'rot' ? Math.PI / 2 : -Math.PI / 12; edit.g.updateMatrixWorld(true); setValid(!overlaps(null) && inside(edit.g.position.x, edit.g.position.z)); return; }
    endEdit(a === 'ok' ? 'ok' : a);
  });
  window.addEventListener('keydown', function (e) {
    if (!edit || body.hidden) return;
    var k = e.key, step = e.shiftKey ? 0.1 : 0.02, used = true;
    if (k === 'r' || k === 'R') { if (edit.type !== 'wall') { edit.g.rotation.y += Math.PI / 2 * (e.shiftKey ? -1 : 1); edit.g.updateMatrixWorld(true); } }
    else if (k === 'ArrowLeft') edit.g.position.x -= step; else if (k === 'ArrowRight') edit.g.position.x += step;
    else if (k === 'ArrowUp') edit.g.position.z -= step; else if (k === 'ArrowDown') edit.g.position.z += step;
    else if (k === 'Enter') endEdit('ok'); else if (k === 'Escape') endEdit('cancel'); else if (k === 'Delete' || k === 'Backspace') endEdit('stash');
    else used = false;
    if (used) { e.preventDefault(); e.stopPropagation(); if (/^Arrow/.test(k)) { edit.g.updateMatrixWorld(true); setValid(!overlaps(null) && inside(edit.g.position.x, edit.g.position.z)); } }
  }, true);

  /* ---- a placed instance answers a tap */
  function extraCard(x) {
    var e = x.e, isTpl = !/^(neon|thing|dw)$/.test(e.kind), name = e.title || NAMES[e.kind] || '物品';
    var acts = [];
    if (e.kind === 'dw') acts.push({ label: '▶ 走进体验', cls: 'pri', a: 'play' });   /* a Dream Workshop experience: walk into it as its guest */
    if (e.kind === 'machine') acts.push({ label: e.mx && e.mx.list ? '🔍 走近操作' : '装载 List…', cls: 'pri', a: e.mx && e.mx.list ? 'operate' : 'load' });
    if (e.kind === 'machine' && e.mx && e.mx.list) acts.push({ label: '换一个 List…', a: 'load' });
    acts.push({ label: '移动', cls: e.kind === 'machine' || e.kind === 'dw' ? '' : 'pri', a: 'move' }, { label: '🎒 收回背包', a: 'stash' });
    if (isTpl) acts.push({ label: '复制一个', a: 'dup' });
    acts.push({ label: '好', cls: 'ghost', a: 'none' });
    var text = e.kind === 'dw' ? '梦工坊体验 · 走进去当观众' : e.kind === 'machine' ? (e.mx && e.mx.list ? '装着「' + esc(e.mx.title || '') + '」 · 引用 List，不复制内容' : '还是空的展架') : (e.kind === 'thing' ? '来自 My World · ' + esc(e.list || '') : (e.kind === 'neon' ? 'Type Workshop 作品 · 只有一件' : '陈列家具 · 可以放多个'));
    ask(name, text, acts).then(function (i) {
      var a = acts[i] && acts[i].a;
      if (a === 'play' && BP.playDream) BP.playDream(e.ref && e.ref.dw);
      else if (a === 'operate') BP.operate(e, function () { save(); buildExtras(); }, toast);
      else if (a === 'load') { openPack('mc:' + (e.mx && e.mx.type)); }
      else if (a === 'move') startEdit(x);
      else if (a === 'stash') { edit = { x: x, g: x.group, p0: x.group.position.clone(), ry0: x.group.rotation.y, type: x.place, valid: true }; endEdit('stash'); }
      else if (a === 'dup') { var c = JSON.parse(JSON.stringify(e)); delete c.uid; c.p = [e.p[0] + 0.3, e.p[1], e.p[2] + 0.1]; spawn(c, true); }
    });
  }
  /* a new instance appears in front of you (or on the desk), then Quick Place takes over */
  function spawn(e, keepPos) {
    var L = layout(); L.extras = L.extras || []; e.uid = Date.now() % 1e9 + Math.floor(Math.random() * 1000); var a = room.anchors['desk.book'];
    if (!keepPos) {
      e.p = [a.p[0], a.p[1], a.p[2] + 0.35]; e.ry = 0;
      var pl = BP.model(THREE, e).place;                               // where this kind may stand
      if (pl === 'floor') e.p = [P.x - Math.sin(P.yaw) * 1.2, 0, P.z - Math.cos(P.yaw) * 1.2];
      if (pl === 'wall') { var w = room.anchors['wall.left']; e.p = [w.p[0], 1.3, w.p[2] + 1.2]; e.ry = w.ry; }
      if (pl === 'floor' && !inArea(e.p[0], e.p[2])) e.p = [room.start.pos[0], 0, room.start.pos[2] - 1];
    }
    /* a one-of-a-kind thing is registered here at once (else the lazy check would drop it); cancelling gives it back */
    if (e.ref && BP.owned) { pendingReg[e.uid] = BP.owned.get(e.ref); BP.owned.set(e.ref, { w: 'home', env: room.envId, uid: e.uid }); }
    L.extras.push(e); buildExtras(); var x = XS.filter(function (q) { return q.e === e; })[0]; if (x) startEdit(x, true);
  }
  var pendingReg = {};

  /* ---- the Magical Backpack as this room's inventory (host adapter) */
  function envName(id) { var e = window.SpatialRoom.envs().filter(function (q) { return q.id === id; })[0]; return e ? e.name : id; }
  function findOwned(ref) {                                          // where a one-of-a-kind thing stands, in any environment or in My World
    var hit = null, reg = BP && BP.owned ? BP.owned.get(ref) : null;
    if (reg && reg.w === 'oia') return { oia: true, bid: reg.bid };
    window.SpatialRoom.envs().forEach(function (en) {
      var Lx = en.id === room.envId ? layout() : layoutOf(en.id);
      (Lx.extras || []).forEach(function (e) { if (hit) return; if ((ref.work && e.ref && e.ref.work === ref.work) || (ref.sid && e.ref && e.ref.sid === ref.sid) || (ref.dw && e.ref && e.ref.dw === ref.dw)) hit = { env: en.id, e: e }; });
    });
    return hit;
  }
  var host = {
    THREE: THREE, reduced: function () { return !!S.motion; }, toast: toast,
    hotbarVisible: function () { return !body.hidden && !inFeature && !edit && !busy; },
    functionObjects: function () { return objects.filter(function (o) { return o.id !== 'backpack'; }).map(function (o) { return { id: o.id, name: o.name, icon: o.icon, featureId: o.feature, feature: (B.FEATURES[o.feature] || {}).title || o.feature, place: placeType(o), group: o.group }; }); },
    onClose: function (placing) { closeLocal(placing); roomLoop.sync(); },
    status: function (it) {
      if (it.kind === 'function') { var o = objects.filter(function (q) { return q.id === it.ref.fn; })[0]; return o && o.stashed ? { badge: '在背包', cls: 'bag', text: '在背包里（功能仍可从下方入口进入）', placed: false } : { badge: '摆放中', cls: '', text: '摆在 ' + room.name, placed: true }; }
      if (it.kind === 'owned') { var f = findOwned(it.ref); if (f && f.oia) return { badge: '别处', cls: '', text: '摆在 My World 的岛上（放到这里会从那里移过来，不会多出一件）', placed: false }; return f ? { badge: f.env === room.envId ? '摆放中' : '别处', cls: '', text: '摆在 ' + envName(f.env) + (f.env === room.envId ? '' : '（放到这里会从那里移过来，不会多出一件）'), placed: f.env === room.envId } : { badge: '', cls: '', text: '在背包里', placed: false }; }
      var n = (layout().extras || []).filter(function (e) { return it.spec && e.kind === it.spec.kind && (e.kind !== 'machine' || (e.mx && e.mx.type === it.spec.mx.type)); }).length;
      return { badge: n ? '×' + n : '', cls: 'tpl', text: n ? '这里放了 ' + n + ' 个 · 模板，可以再放' : '模板，可以放多个', placed: false };
    },
    place: function (it, move) {
      if (it.kind === 'function') { var o = objects.filter(function (q) { return q.id === it.ref.fn; })[0]; if (!o) return; if (o.stashed) { var a = room.anchors[o.anchor] || room.anchors['desk.left']; o.group.position.fromArray(a.p); o.group.rotation.y = a.ry; } startEdit(o); return; }
      if (it.kind === 'owned') {
        var f = findOwned(it.ref);
        if (f && f.oia) toast('从 My World 移过来 · 放好后那座岛上的就会拿走');
        else if (f && f.env === room.envId) { var x = XS.filter(function (q) { return q.e === f.e; })[0]; if (x) startEdit(x); return; }
        if (f && !f.oia) { var Lo = layoutOf(f.env); Lo.extras = (Lo.extras || []).filter(function (e) { return e.uid !== f.e.uid; }); saveLayout(f.env, Lo); toast('从 ' + envName(f.env) + ' 移过来了'); }
      }
      spawn(JSON.parse(JSON.stringify(it.spec)));
    },
    stash: function (it) {
      if (it.kind === 'function') { var o = objects.filter(function (q) { return q.id === it.ref.fn; })[0]; if (o && !o.stashed) { startEdit(o); endEdit('stash'); } return; }
      var f = findOwned(it.ref || {}); if (!f) return;
      if (f.oia) { BP.owned.clear(it.ref); toast('🎒 收回背包了（那座岛下次打开时会把它拿走）'); return; }
      if (f.env === room.envId) { var x = XS.filter(function (q) { return q.e === f.e; })[0]; if (x) { edit = { x: x, g: x.group, p0: x.group.position.clone(), ry0: x.group.rotation.y, type: x.place, valid: true }; endEdit('stash'); } }
      else { var Lo = layoutOf(f.env); Lo.extras = (Lo.extras || []).filter(function (e) { return e.uid !== f.e.uid; }); saveLayout(f.env, Lo); if (BP.owned) BP.owned.clear(it.ref); toast('已收回背包'); }
    }
  };
  function openPack(selKey) { if (busy || edit || !BP) return; $('settings').hidden = true; if (!B.EMBED && B.state() !== 'ready') B.load().then(function () { if (BP.isOpen()) BP.open(host); }); BP.open(host); if (selKey) { /* jump to that item */ var el = document.querySelector('#mn-bp [data-key="' + selKey + '"]'); if (el) el.click(); } }
  function refreshHotbar() { if (BP) try { BP.hotbar(host); } catch (e) {} }
  $('packBtn').addEventListener('click', function () { if (BP && BP.isOpen()) { BP.close(); return; } var bag = objects.filter(function (o) { return o.local; })[0]; if (bag && !S.motion) activate(bag); else openPack(); });   // the shortcut goes through the backpack in the room

  function setEnv(id, force) {
    if (busy || (id === room.envId && !force)) return;
    save(); busy = true; body.classList.add('busy');
    veilFade(1, 0.25).then(function () {
      room.dispose(); window.SpatialRoom.parts.deskStyle(S.deskStyle); room = window.SpatialRoom.build(scene, id);
      camera.far = room.far || 900; camera.updateProjectionMatrix(); if (room.setTime) room.setTime(S.tod); wview();
      placeAll();
      freshPose(room.envId);
      var sp = S.poses && S.poses[room.envId];
      if (sp && isFinite(sp.x) && inArea(sp.x, sp.z)) { P.x = sp.x; P.z = sp.z; P.yaw = sp.yaw; P.pitch = sp.pitch || 0; }
      else { P.x = room.start.pos[0]; P.z = room.start.pos[2]; P.yaw = room.start.yaw; P.pitch = room.start.pitch; }
      deskBase = (function () { var p = room.desk.pos, l = room.desk.look, dx = l[0] - p[0], dy = l[1] - p[1], dz = l[2] - p[2]; return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.sqrt(dx * dx + dz * dz)) }; })();
      $('brandName').textContent = room.name; canvas.setAttribute('aria-label', room.name); $('credit').textContent = room.credit || '';
      if (window.SpatialMedia) window.SpatialMedia.audio.setEnv(room.envId);
      camAuto = true; autoPose(camera.position, camera.quaternion); S.env = room.envId; save(); cover();
      return veilFade(0, 0.35);
    }).then(function () { busy = false; body.classList.remove('busy'); });
  }
  function pickEnv() {
    if (busy) return;
    var list = window.SpatialRoom.envs(), home = !!(window.MinestSpatialHome && window.MinestSpatialHome.home), off = home ? 1 : 0;   /* 置顶：Home = 回到开屏（Clun 门前） */
    ask('选择环境', '物件、功能入口和收藏都会跟着你；每个环境的视角分别记住。', (home ? [{ label: '🏠 Home · 回到开屏', cls: 'pri' }] : []).concat(list.map(function (e) { return { label: e.name + ' · ' + e.zh + (e.id === room.envId ? '  ✓' : ''), cls: e.id === room.envId && !home ? 'pri' : '' }; })).concat([{ label: '取消', cls: 'ghost' }]))
      .then(function (i) { if (home && i === 0) { window.MinestSpatialHome.home(); return; } if (list[i - off]) setEnv(list[i - off].id); });
  }
  $('envBtn').addEventListener('click', pickEnv);
  /* the view out of the window, per room (views.js): sea, lake, aurora … or the room's own */
  function pickView() {
    if (busy || !window.SpatialViews) return;
    var list = window.SpatialViews.list(), cur = (S.wviews || {})[room.envId] || 'auto';
    ask('窗外风景', '只换窗外看到的景色，房间和摆设不变；每个环境分别记住。', list.map(function (v) { return { label: v.zh + (v.id === cur ? '  ✓' : ''), cls: v.id === cur ? 'pri' : 'ghost' }; }).concat([{ label: '取消', cls: 'ghost' }]))
      .then(function (i) { var v = list[i]; if (!v) return; if (!S.wviews || typeof S.wviews !== 'object') S.wviews = {}; S.wviews[room.envId] = v.id; save(); wview(); toast(v.zh); });
  }
  $('viewsBtn').addEventListener('click', pickView);
  $('optTime').addEventListener('change', function () { S.tod = this.value; save(); if (room.setTime) room.setTime(S.tod); });
  $('skip').addEventListener('click', function (e) { e.stopPropagation(); skipRunAll(); });
  /* Rings: the medal box on the cabinet or the board on the wall — the same entry, swapped in place */
  function setMedal(style) {
    S.medal = style === 'wall' ? 'wall' : 'box'; save();
    var i = -1; objects.forEach(function (o, j) { if (o.feature === 'rings') i = j; }); if (i < 0 || !window.SpatialEntries) return;
    var old = objects[i], nu = window.SpatialEntries.make({ medal: S.medal }).filter(function (o) { return o.feature === 'rings'; })[0];
    scene.remove(old.group); var a = room.anchors[nu.anchor]; nu.group.position.set(a.p[0], a.p[1], a.p[2]); nu.group.rotation.y = a.ry;
    nu.hit.userData.obj = nu; nu.k = 0; nu.set(0); scene.add(nu.group); nu.group.updateMatrixWorld(true);
    nu.labelAt = new THREE.Vector3(nu.label[0], nu.label[1], nu.label[2]).applyMatrix4(nu.group.matrixWorld); nu.centre = new THREE.Box3().setFromObject(nu.hit).getCenter(new THREE.Vector3());
    nu.lab = old.lab; nu.chip = old.chip; nu.lab.innerHTML = '<i>' + ico(nu) + '</i>' + nu.name; nu.lab.onclick = function () { activate(nu); };
    nu.chip.innerHTML = '<b>' + ico(nu) + '</b><span>' + nu.name + '</span>'; nu.chip.onclick = function () { activate(nu); };
    objects[i] = nu; placeAll();
  }
  var defHost = {
    mount: body, toast: toast,
    rooms: function () { return window.SpatialRoom.envs().map(function (e) { return { id: e.id, name: e.zh || e.name, group: '这个页面的房间' }; }); },
    current: function () { return room.envId; },
    go: function (id) { setEnv(id); },
    known: knownKind,
    fnObjects: function () { return objects.map(function (o) { return { id: o.id, name: o.name, icon: o.icon, startStashed: !!o.startStashed }; }); },
    catalog: function () { return (BP && BP.catalog ? BP.catalog(host) : []).filter(function (c) { return c.cat === 'fixtures' && c.kind === 'template' && c.spec && c.spec.kind !== 'machine'; }).map(function (c) { return { kind: c.spec.kind, name: c.name, icon: c.icon }; }); },
    openClun: function () { if (window.MinestSpatialHome && window.MinestSpatialHome.house) window.MinestSpatialHome.house(); else location.href = (/\/rooms\.html$/.test(location.pathname) ? '' : '') + 'clun-2/?scene=valley&inside=1'; },
    openRooms: function (id) { var u = 'spatial-home/rooms.html?room=' + encodeURIComponent(id); if (window.MinestV2Routes) window.MinestV2Routes.open(u, 'Spatial Home 2.0'); else location.href = (/spatial-home\//.test(location.pathname) ? '' : 'spatial-home/') + 'rooms.html?room=' + encodeURIComponent(id); },
    live: {
      state: function () { return DEFS.capture(layout(), objects); },
      stamp: function (d) { var L = layout(); L.defAt = d ? d.at : 0; if (room.upgrade) { L.defUp = room.upgrade.v; } DEFT[room.envId] = d ? d.at : 0; saveLayout(room.envId, L); },
      setFn: function (id, on) {
        var o = objects.filter(function (q) { return q.id === id; })[0]; if (!o) return; var sn = on ? null : snapRoom(), L = layout();
        if (sn) setTimeout(function () { toast(o.name + ' 已从房间移除', function () { undoTo(sn); }); }, 0);
        if (on) { var a = room.anchors[o.anchor] || REF[o.anchor] || room.anchors['desk.left'], l = L[id]; L[id] = l && l.p ? { p: l.p, ry: l.ry } : { p: a.p.slice(), ry: a.ry }; }
        else L[id] = { p: [o.group.position.x, o.group.position.y, o.group.position.z].map(function (n) { return +n.toFixed(3); }), ry: +o.group.rotation.y.toFixed(4), stashed: true };
        saveLayout(room.envId, L); placeAll(); refreshHotbar();
      },
      removeExtra: function (uid) { var sn = snapRoom(); setTimeout(function () { toast('已移除', function () { undoTo(sn); }); }, 0); var L = layout(); L.extras = (L.extras || []).filter(function (e) { return e.uid !== uid; }); saveLayout(room.envId, L); buildExtras(); },
      addExtra: function (kind, name) { spawn({ kind: kind, title: name }); },
      move: function (q) {
        if (q.fn) { var o = objects.filter(function (x) { return x.id === q.fn; })[0]; if (o) startEdit(o); return; }
        var x = XS.filter(function (z) { return z.e.uid === q.uid; })[0]; if (x) startEdit(x); else DEFS.edited('cancel');
      },
      reapply: function () { var L = layout(); L.defAt = 0; delete LCACHE[room.envId]; saveLayout(room.envId, L); delete LCACHE[room.envId]; placeAll(); refreshHotbar(); toast('已按默认重新摆放 ' + room.name); },
      restore: function () { saveLayout(room.envId, {}); delete LCACHE[room.envId]; placeAll(); refreshHotbar(); toast('已恢复 ' + room.name + ' 原来的摆设'); }
    }
  };
  if ($('defaultsBtn')) $('defaultsBtn').addEventListener('click', function () { if (!DEFS) { toast('默认物件设置没有载入'); return; } setEl.hidden = true; DEFS.open(defHost); });
  $('resetLayout').addEventListener('click', function () { if (busy || edit) return; saveLayout(room.envId, {}); placeAll(); refreshHotbar(); toast('已恢复 ' + room.name + ' 的默认摆放 · 收回的作品回到背包'); });
  /* the hotbar shows only over the room itself */
  setInterval(function () { var hb = document.getElementById('mn-hotbar'); if (hb && hb.childElementCount) hb.hidden = !host.hotbarVisible(); }, 400);
  $('optDesk').addEventListener('change', function () { S.deskStyle = this.value; save(); setEnv(room.envId, true); });
  $('optMedal').addEventListener('change', function () { setMedal(this.value); });
  $('setBtn').addEventListener('click', function () { setEl.hidden = !setEl.hidden; if (!setEl.hidden) renderSettings(); });
  $('setClose').addEventListener('click', function () { setEl.hidden = true; });
  $('optDefault').addEventListener('change', function () { S.def = this.value; save(); });
  $('optMotion').addEventListener('change', function () { S.motion = this.checked; save(); });
  if ($('optPreload')) $('optPreload').addEventListener('change', function () { S.preload = this.checked; save(); if (S.preload) B.load().then(renderSettings); renderSettings(); });
  if ($('optBoot')) $('optBoot').addEventListener('change', function () { S.boot = this.checked; save(); });
  function exitHome(force) { if (busy && force !== true) return; snapSave(); if (window.SpatialMedia) window.SpatialMedia.audio.suspend(); save(); setEl.hidden = true; if (askOut) askOut(); B.release(); inFeature = null; body.hidden = true; paused = true; }
  function exitRoom() {
    var core = window.MinestCoreNav;
    exitHome(!!core);
    if (core) core.showToday();
  }
  if ($('exitBtn')) {
    if (window.MinestCoreNav && window.MinestCoreNav.fixed) $('exitBtn').setAttribute('aria-label', 'Today · Return to daily tasks');
    $('exitBtn').addEventListener('click', exitRoom);
  }
  if ($('setExit')) $('setExit').addEventListener('click', exitHome);

  /* ------------------------------------------------------------ loop */
  function resize() {
    var w = window.innerWidth, h = window.innerHeight, a = w / h;
    renderer.setSize(w, h, false); camera.aspect = a; BASEFOV = a < 0.8 ? 76 : (a < 1.25 ? 68 : 60); camera.fov = room && room.view ? room.view.fov(a) : BASEFOV; camera.updateProjectionMatrix();
    /* Duo half-open (fold.js): the room sits in the top half (held upright) or the left half (sideways); the other half
       is the panel of things. The picture is shifted, not cut, so taps and labels still land where they show. */
    var R = document.documentElement;
    if (R.classList.contains('mf-top')) camera.setViewOffset(w, h, 0, h * 0.25, w, h);
    else if (R.classList.contains('mf-book')) camera.setViewOffset(w, h, w * 0.25, 0, w, h);
    else camera.clearViewOffset();
  }
  window.addEventListener('resize', resize); window.addEventListener('minest:fold', function () { resize(); dirty = true; }); resize();
  var T = 0, lastSave = 0, frames = 0;
  function roomVisible() {
    return !paused && !body.hidden && !(BP && BP.isOpen && BP.isOpen()) && !window.SpatialRoom.hold;
  }
  function frame(now, delta) {
    var dt = delta / 1000;
    stepTweens(dt);
    if (!roomVisible()) return;
    T += dt; move(dt); strollStep(dt);
    if (camAuto) { autoPose(camera.position, camera.quaternion); if (room.shake && !S.motion) { var sh = room.shake(T); camera.position.y += sh.y; camera.rotateZ(sh.roll); } }
    avatar.visible = mode === 'explore' && S.view === '3p' && boom > 0.7;
    if (avatar.visible) { placeFigure(dt); poseNow(dt); }
    XS.forEach(function (x) { if (x.tick) try { x.tick(T, performance.now()/1000); } catch (e) {} });
    if (window.SpatialViews) window.SpatialViews.tick(T, dt, room);
    if (edit && arrows) placeArrows();
    for (var di = 0; di < DTICK.length; di++) try { DTICK[di](T); } catch (e) {}
    tickSwitches();
    room.tick(T); objects.forEach(function (o) { o.idle(T); var s = (o === hot ? 1.035 : 1) * (o.baseScale || 1); o.group.scale.setScalar(o.group.scale.x + (s - o.group.scale.x) * Math.min(1, dt * 12)); });
    SPK(T); renderer.render(cineScene || scene, camera); frames++;
    if (dirty && T - lastSave > 2) { lastSave = T; save(); }
  }
  var roomLoop = runtime.visibleLoop(frame, document.documentElement, function () { return tweens.length > 0 || roomVisible(); });
  new MutationObserver(roomLoop.sync).observe(body, { attributes: true, attributeFilter: ['hidden'] });
  window.addEventListener('spatialhome:visibility', roomLoop.sync);
  runtime.observe('room', function () {
    return { id: room.envId, dpr: renderer.getPixelRatio(), running: roomLoop.running(), frames: frames,
      geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, calls: renderer.info.render.calls,
      released: window.SpatialRoom.releaseStats(), models: window.SpatialGLB ? window.SpatialGLB.stats() : null };
  });
  $('brandName').textContent = room.name; $('credit').textContent = room.credit || '';   // a scanned room's licence credit stays on screen
  setMode(mode, true); autoPose(camera.position, camera.quaternion);
  window.addEventListener('pagehide', save);
  if (!EMBED && S.preload) setTimeout(function () { B.load(); }, 1500);
  placeAll();
  var MA = window.SpatialMedia && window.SpatialMedia.audio, gram = objects.filter(function (o) { return o.id === 'gramophone'; })[0];
  if (MA) {
    MA.load(S.audio); MA.setEnv(room.envId);
    MA.onState(function (st) { S.audio = st; if (gram) gram.playing = !!(st.playing && st.mode !== 'mute'); dirty = true; });
    if (gram) gram.playing = !!(S.audio && S.audio.playing && S.audio.mode !== 'mute');
    if (S.audio && S.audio.playing) MA.resume();
  }
  markAvailability();
  roomLoop.sync();

  /* 2026-11-26 打开慢 / 黑边：扫描房间（维多利亚书房等）的模型还在路上时，画面只有桌上几件东西浮在一片黑里。现在先盖上
     上次离开这个房间时的画面（没有就用暖色底和转圈），模型画出来再淡掉；离开房间时存一张小图（每个房间、横竖屏各一张） */
  var LC = $('loadcover'), lcT = 0;
  if (!document.getElementById('sh-loadcover-css')) { var lcs = document.createElement('style'); lcs.id = 'sh-loadcover-css'; lcs.textContent = '#sh-loadcover{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;transition:opacity .45s ease;background:#24160f radial-gradient(130% 95% at 50% 62%,#7a4329 0%,#43271a 52%,#1d130d 100%) center/cover no-repeat}#sh-loadcover.on{opacity:1}#sh-loadcover.snap{background-color:#1d130d}#sh-loadcover b{position:absolute;left:50%;top:50%;width:30px;height:30px;margin:-15px 0 0 -15px;box-sizing:border-box;border-radius:50%;border:2.5px solid rgba(255,255,255,.26);border-top-color:rgba(255,255,255,.92);animation:shLoadSpin .9s linear infinite}#sh-loadcover.snap b{top:auto;bottom:calc(120px + env(safe-area-inset-bottom));width:22px;height:22px;margin:0 0 0 -11px;border-width:2px}@keyframes shLoadSpin{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){#sh-loadcover b{animation-duration:2.6s}}'; document.head.appendChild(lcs); }
  function snapKey() { return 'minest.sh.snap.' + room.envId + (window.innerWidth > window.innerHeight ? '.l' : '.p'); }
  function cover() {
    if (!LC) return; clearTimeout(lcT);
    if (!room || room.ready !== false) { LC.classList.remove('on'); LC.hidden = true; return; }
    var img = null; try { img = localStorage.getItem(snapKey()); } catch (e) {}
    LC.style.backgroundImage = img ? 'url("' + img + '")' : ''; LC.classList.toggle('snap', !!img); LC.hidden = false; LC.classList.add('on');
    lcT = setTimeout(uncover, 30000);                                       // never stay on: a model that never comes shows what there is
  }
  function uncover() { if (!LC || LC.hidden) return; clearTimeout(lcT); LC.classList.remove('on'); setTimeout(function () { if (!LC.classList.contains('on')) LC.hidden = true; }, 480); }
  function snapSave() {
    if (!room || room.ready !== true || document.hidden || !roomVisible()) return;
    try {
      renderer.render(scene, camera);
      var c = renderer.domElement, k = Math.min(1, 640 / Math.max(c.width, c.height, 1)), t = document.createElement('canvas');
      t.width = Math.max(1, Math.round(c.width * k)); t.height = Math.max(1, Math.round(c.height * k)); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
      var url = t.toDataURL('image/jpeg', 0.62); if (url.length > 2000 && url.length < 400000) localStorage.setItem(snapKey(), url);
    } catch (e) {}
  }
  window.addEventListener('spatialhome:envready', function (e) {
    if (!e.detail || !room || e.detail.env !== room.envId) return;
    if (!e.detail.ok) { uncover(); return; }
    requestAnimationFrame(function () { requestAnimationFrame(function () { requestAnimationFrame(uncover); }); });   // the model is drawn first
    setTimeout(function () { var k = snapKey(), has = null; try { has = localStorage.getItem(k); } catch (er) {} if (!has) snapSave(); }, 2000);   // a first picture
  });
  function open() {
    if (inFeature) { B.leave('home'); return; }                                   // a feature is up: the usual way back
    if (!body.hidden) return;
    body.hidden = false; paused = false; resize(); roomLoop.sync(); markAvailability(); cover();
    if (mode === 'desk') { DK.yaw = 0; DK.pitch = 0; }
    camAuto = true; try { canvas.focus(); } catch (e) {}
    if (third()) gesture('wave', 1.6);
    if (window.SpatialMedia) window.SpatialMedia.audio.resume();
  }
  API = {
    version: '1.0', objects: objects, open: open, close: exitHome, isOpen: function () { return !body.hidden || !!inFeature; },
    switches: { list: function () { return SWS.map(function (w) { return w.o.id; }); }, press: function (id) { var w = SWS.filter(function (q) { return q.o.id === id; })[0]; if (w) pressSwitch(w); return !!w; },
      screen: function (id) { var w = SWS.filter(function (q) { return q.o.id === id; })[0]; if (!w) return null; w.g.updateMatrixWorld(true); var v = w.g.getWorldPosition(new THREE.Vector3()).project(camera); return [(v.x + 1) / 2 * window.innerWidth, (1 - v.y) / 2 * window.innerHeight]; },
      at: function (x, y) { var w = swAt({ clientX: x, clientY: y }); return w ? w.o.id : null; } },
    figure: { watch: watchSummon, sit: sitToggle, gesture: function (n) { gesture(n, n === 'wave' ? 1.6 : 0.9); }, state: function () { return { sitting: AV.sitting, wantSit: AV.wantSit, carry: AV.carry, g: AV.g, speed: +AV.speed.toFixed(2), pos: avatar.position.toArray().map(function (n) { return +n.toFixed(2); }), pose: JSON.parse(JSON.stringify(AV.cur)) }; } },
    setEnv: setEnv, envs: function () { return window.SpatialRoom.envs(); }, env: function () { return room; }, look: function (yaw, pitch) { if (mode === 'desk') { DK.yaw = yaw; DK.pitch = pitch; } else { P.yaw = yaw; P.pitch = pitch; } dirty = true; }, layout: function () { return JSON.parse(JSON.stringify(layout())); },
    edit: { start: function (id) { var o = objects.filter(function (x) { return x.id === id; })[0]; if (o) startEdit(o); }, moveAt: function (x, y) { editMove({ clientX: x, clientY: y }); }, end: function (how) { endEdit(how || 'ok'); }, spawn: function (kind) { spawn({ kind: kind }); }, extras: function () { return XS.length; } },
    backpack: function () { return BP && BP.catalog ? BP.catalog(host) : []; },   // the laptop's grid (laptop.js)
    walkTo: function (x, z) { if (mode === 'explore' && inArea(x, z)) { walkTo = { x: x, z: z, stuck: 0 }; return true; } return false; },
    activate: function (id) { activate(objects.filter(function (o) { return o.id === id; })[0]); },
    setMode: setMode, setView: setView, leave: function () { B.leave('api'); }, skip: skipAll,
    piano: function (on) { var x = XS.filter(function (q) { return q.e && q.e.kind === 'vic-piano'; })[0]; if (on === false) return pianoClose(); if (x && x.press) return x.press(); return null; },   // sit at the study's grand (or leave it)
    playing: function () { return PNO ? { base: PNO.base, held: Object.keys(window.__mnPianoAudio && __mnPianoAudio.v || {}).map(Number) } : null; },   // at the piano: its octave and the notes sounding
    state: function () { return { shown: !body.hidden, mode: mode, view: S.view, busy: busy, inFeature: inFeature ? inFeature.t.id : null, host: B.state(), env: room.envId, envState: room.state ? room.state() : null, pose: { x: P.x, z: P.z, yaw: P.yaw, pitch: P.pitch }, desk: { yaw: DK.yaw, pitch: DK.pitch }, cam: camera.position.toArray().map(function (n) { return +n.toFixed(3); }), k: objects.map(function (o) { return +o.k.toFixed(2); }) }; }
  };
  return API;
  }

  function settings() { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch (e) { return {}; } }
  /* the user's choice when they made one (true / false); otherwise the build's default (window.__SPATIAL_HOME_BOOT_DEFAULT__, on unless set false) */
  function bootOn() { var b = settings().boot; return typeof b === 'boolean' ? b : window.__SPATIAL_HOME_BOOT_DEFAULT__ !== false; }
  /* will the room be the start screen of this launch? (Routine's own iOS start screen asks this and yields) */
  function bootsFirst() {
    if (!EMBED) return false;
    try { if (window.isStudentMode && window.isStudentMode()) return false; } catch (e) { return false; }
    var q = location.search, framed = false;
    try { framed = window.top !== window; } catch (e) { framed = true; }   // a Minest page inside a frame never opens a room of its own
    return /[?&]home=1\b/.test(q) || (!framed && bootOn() && !/[?&]home=0\b/.test(q));
  }
  var PUB = {
    version: '1.0', fastOpen: 'SpatialGLB = { prefetch',
    open: function () { document.documentElement.classList.remove('mn-mac-web'); var a = mount(); a.open(); return a; },
    close: function (force) { if (API) API.close(force === true); },
    isOpen: function () { return !!(API && API.isOpen()); },
    api: function () { return API; },
    bootsFirst: function () { return bootsFirst(); }
  };
  window.MinestSpatialHome = PUB;
  window.SpatialHome = PUB;                       // the console name used by the standalone page's tests
  if (!EMBED) return;

  /* ---------------------------------------------------------------- inside Minest: an entry in the Dock, and the room first if asked */
  var ICON = '🏛';
  var SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V11a8 8 0 0 1 16 0v9z"/><path d="M9 20v-5a3 3 0 0 1 6 0v5"/><path d="M3 20h18"/><path d="M12 3V1.8"/></svg>';
  /* the Clun opening may be up (it shows at start, with the Dock over it): go in through its own way in, so it fades and
     the Dock goes back; without it the room opens as before (Devin Review on #62) */
  function openFromDock() {
    var s = document.getElementById('mn-clun-splash');
    if (s) { s.dispatchEvent(new Event('minest:enter-room')); return; }
    PUB.open();
  }
  function entries() {
    if (!document.getElementById('mn-spatial-home-trigger')) {     // a hidden button the Dock / native side can press
      var t = document.createElement('button'); t.type = 'button'; t.id = 'mn-spatial-home-trigger'; t.style.display = 'none'; t.setAttribute('aria-label', 'Spatial Home');
      t.addEventListener('click', function () { PUB.open(); }); document.body.appendChild(t);
    }
    var side = document.querySelector('.mn-bdock');                  // the glass Dock the page shows (as CarFlash does)
    // its own mark: the system keys, page keys and 看板 key carry data-spatial-home-dock too (so the room stays open when they
    // are pressed), and as they come into the Dock first the tile used to think it was already there (2026-12-01)
    if (side && !side.querySelector('[data-spatial-home-entry]')) {
      var t2 = document.createElement('button'); t2.type = 'button'; t2.className = 'mn-bapp mdk-tile mdk-t'; t2.setAttribute('data-spatial-home-dock', ''); t2.setAttribute('data-spatial-home-entry', ''); t2.title = 'Spatial Home · 我的房间'; t2.setAttribute('aria-label', 'Spatial Home · 我的房间');
      t2.innerHTML = SVG; t2.addEventListener('click', function (e) { e.stopPropagation(); openFromDock(); });
      side.insertBefore(t2, side.firstChild);
    }
    var dock = document.querySelector('nav.ios-bottom-tab-bar');
    if (dock && !dock.querySelector('[data-spatial-home-entry]')) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'ios-tab-item'; b.setAttribute('data-spatial-home-dock', ''); b.setAttribute('data-spatial-home-entry', ''); b.title = 'Spatial Home · 我的房间';
      b.innerHTML = '<span class="ios-tab-icon" aria-hidden="true">' + ICON + '</span><span class="ios-tab-label">房间</span>'; b.onclick = function () { openFromDock(); }; dock.appendChild(b);
    }
  }
  var queued = false;
  new MutationObserver(function () { if (queued) return; queued = true; requestAnimationFrame(function () { queued = false; entries(); }); }).observe(document.body, { childList: true, subtree: true });
  entries();
  /* 开屏：先在 Clun（劳特布龙嫩山谷里的那栋房子）门前，点房门进屋、上二楼进书房，再进房间（书房暂时接到圣托里尼）。
     Clun 是单独的页面，放在一个全屏 iframe 里；iOS 包里没有它的文件，走线上地址。?clun=0 或载入失败时直接进房间。 */
  function clunSrc(inside) {
    var q = '?scene=valley&entry=1' + (window.MinestCoreNav ? '&core=1' : '') + (inside ? '&inside=1' : '');
    return location.protocol === 'file:' ? 'https://minest-app.vercel.app/spatial-home/clun-2/' + q : 'spatial-home/clun-2/index.html' + q;
  }
  function clunFirst(done, force, inside) {
    if (!force && /[?&]clun=0\b/.test(location.search)) { done(); return; }
    var f = document.createElement('iframe'), ready = false, opened = false, feature = null;
    f.id = 'mn-clun-splash'; f.src = clunSrc(inside); f.title = 'Clun';
    f.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;padding:0;border:0;z-index:2147483647;background:#9cc3e6 no-repeat;opacity:1';
    /* 2026-11-26：开屏页自己还没到之前，框里就先铺它的预览图，取景和开屏页一样（spatial-home/clun-2/index.html 的 fit），不再是一片空白 */
    var PST = (location.protocol === 'file:' ? 'https://minest-app.vercel.app/' : '') + 'spatial-home/clun/art/plate-poster.jpg?v=2', loaded = false, t0 = Date.now();
    if (!inside) f.style.backgroundImage = 'url("' + PST + '")';
    function poster(vw, vh) {
      if (inside) return; var W = 2576, H = 1438, A = W / H, HOUSE = [860, 868], va = vw / vh, k, r;
      k = !(navigator.maxTouchPoints > 0) ? 'normal' : (Math.min(vw, vh) >= 600 && Math.max(vw, vh) / Math.min(vw, vh) < 1.6) ? 'inner' : vw < vh ? 'outer' : 'normal';
      if (k === 'outer') { var ho = Math.min(H, Math.max(1100, 640 / va)); r = { cx: HOUSE[0], cy: HOUSE[1] - 30, w: ho * va, h: ho }; }
      else { var fw = va > A ? W : H * va; r = { cx: va > A ? W / 2 : (k === 'inner' ? 520 + fw / 2 : W / 2), cy: H / 2, w: fw, h: fw / va }; }
      var w = Math.min(r.w, W, H * r.w / r.h), h = w * r.h / r.w, x = Math.max(0, Math.min(W - w, r.cx - w / 2)), y = Math.max(0, Math.min(H - h, r.cy - h / 2)), s = vw / w;
      f.style.backgroundSize = (W * s).toFixed(1) + 'px ' + (H * s).toFixed(1) + 'px'; f.style.backgroundPosition = (-x * s).toFixed(1) + 'px ' + (-y * s).toFixed(1) + 'px';
    }
    f.addEventListener('load', function () { loaded = true; });
    document.body.appendChild(f);
    try { if (f.showPopover) { f.setAttribute('popover', 'manual'); f.showPopover(); } } catch (e) {}   /* 放进顶层，盖过页面里所有浮层（迷你宠物、速览页等） */
    /* Dock 也在开屏上面（2026-11-22，用户：开屏也要有 Dock）：跟在开屏后面进顶层，开屏走了再回原处。Dock 可能被重画，隔一会儿再确认一次 */
    function dockTop(up) {
      var d = document.querySelector('.mn-bdock'); if (!d || !d.showPopover) return;
      try {
        if (up) { if (d.getAttribute('popover') !== 'manual') d.setAttribute('popover', 'manual'); if (!d.matches(':popover-open')) d.showPopover(); }
        else if (d.hasAttribute('popover')) { if (d.matches(':popover-open')) d.hidePopover(); d.removeAttribute('popover'); }
      } catch (e) {}
    }
    dockTop(true); var dockT = setInterval(function () { dockTop(true); }, 700);
    var core = window.MinestCoreNav;
    if (core) core.attach(f);
    function fit() {                                                         /* 按看得见的区域（visualViewport）定大小：App 里页面的布局宽度可能比屏幕宽 */
      var v = window.visualViewport, w = v ? v.width : window.innerWidth, h = v ? v.height : window.innerHeight;
      f.style.left = (v ? v.offsetLeft : 0) + 'px'; f.style.top = (v ? v.offsetTop : 0) + 'px'; f.style.right = 'auto'; f.style.bottom = 'auto';
      f.style.width = Math.round(w) + 'px'; f.style.height = Math.round(h) + 'px'; poster(w, h);
    }
    fit(); window.addEventListener('resize', fit); if (window.visualViewport) { visualViewport.addEventListener('resize', fit); visualViewport.addEventListener('scroll', fit); }
    /* 9 秒还没加载好（离线等）：直接进房间。框里的页面已经到了、只是还在搭（手机慢、后台忙）就再等等，最多 30 秒 */
    var to = 0; (function wait(ms) { to = setTimeout(function () { if (ready) return; if (loaded && Date.now() - t0 < 30000) { wait(1500); return; } end(); }, ms); })(9000);
    function end(leaveOpening) {
      if (opened) return;
      opened = true;
      clearTimeout(to); window.removeEventListener('message', on); window.removeEventListener('resize', fit); if (window.visualViewport) { visualViewport.removeEventListener('resize', fit); visualViewport.removeEventListener('scroll', fit); }
      clearInterval(dockT); document.removeEventListener('keydown', keyWake, true);
      function remove() { f.remove(); dockTop(false); if (core) core.detach(f); }
      if (leaveOpening) { remove(); return; }
      if (core) core.detach(f);
      done(feature);
      setTimeout(function () { f.style.transition = 'opacity .7s ease'; f.style.opacity = '0'; setTimeout(remove, 800); }, 250);
    }
    f.addEventListener('minest:leave-opening', function () { end(true); });
    f.addEventListener('minest:open-web', function () { feature = '@mac-web'; end(); });
    f.addEventListener('minest:enter-room', function () { end(); });   // the Dock's Spatial Home key over the opening: in, as the door does
    function on(e) {
      if (e.source !== f.contentWindow || !e.data || typeof e.data.clun !== 'string') return;
      if (e.data.clun === 'ready') { ready = true; clearTimeout(to); if (!window.Minest3D) prefetchRoom(); }
      else if (e.data.clun === 'web') { feature = '@mac-web'; end(); }
      else if (e.data.clun === 'close' && core) core.closeOpening();
      else if (e.data.clun === 'enter') { feature = typeof e.data.feature === 'string' ? e.data.feature : (typeof e.data.action === 'string' && /^(pack|env|views|set)$/.test(e.data.action) ? '@' + e.data.action : null); end(); }   /* 进房间后打开某个功能，或按房间顶栏的同一个按钮（@pack 背包、@env 环境、@views 窗外、@set 设置） */   /* Clun 里点了 ≡ 的某项、或书桌上的打字机 / 羽毛笔：进房间后打开它 */
    }
    window.addEventListener('message', on);
    /* keys on this page before the opening has the focus (desktop): a movement key tells the opening it was touched and
       hands it the focus, so the next one walks; other keys (the Dock's) stay here */
    function keyWake(e) {
      if (!ready || opened || !/^(w|a|s|d|arrowup|arrowdown|arrowleft|arrowright)$/i.test(e.key || '')) return;
      if (e.target && e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
      try { f.contentWindow.postMessage({ clunWake: 1 }, '*'); f.focus(); } catch (er) {}
    }
    document.addEventListener('keydown', keyWake, true);
  }
  /* 开屏放着的时候，把要进的房间的模型先下好（扫描房间 8 MB，iOS App 里走网络） */
  function prefetchRoom() { try { var env = settings().env || 'victorian'; if (window.SpatialGLB) setTimeout(function () { SpatialGLB.prefetch(env); }, 600); } catch (e) {} }
  function boot() {
    if (window.Minest3D || !bootsFirst()) return;
    clunFirst(enterRoom);
  }
  /* 🌐 里的 Home：关掉房间（不再渲染），重新放一遍 Clun 开屏；点门进屋后照常回到房间 */
  PUB.home = function () {
    if (document.getElementById('mn-clun-splash')) return;
    try { PUB.close(true); } catch (e) {}                                    // the room stops rendering behind the opening, even mid-move
    clunFirst(enterRoom, true);
  };
  PUB.house = function () { if (document.getElementById('mn-clun-splash')) return; try { PUB.close(true); } catch (e) {} clunFirst(enterRoom, true, true); };
  if (window.Minest3D) PUB.enter = enterRoom;
  function enterRoom(feature) {
    if (feature === '@mac-web') {
      try { PUB.close(); if (window.SpatialBridge) SpatialBridge.release(); if (window.MinestStartControls) MinestStartControls.showBoardDock(); } catch (e) {}
      return;
    }
    var a = PUB.open(), requestedRoom = new URLSearchParams(location.search).get('room'), targetRoom = requestedRoom && a.envs().some(function (e) { return e.id === requestedRoom; }) ? requestedRoom : a.state().env;
    var t1 = Date.now(), iv1 = setInterval(function () {                     /* 从 Clun 进来：书房暂时是圣托里尼那间；要打开的功能等房间换好再开 */
      try {
        var st = a.state();
        if ((st.env === targetRoom && !st.busy) || Date.now() - t1 > 5000) { clearInterval(iv1); if (feature) setTimeout(function () { try { if (feature.charAt(0) === '@') { var btn = document.getElementById('sh-' + feature.slice(1) + 'Btn'); if (btn) btn.click(); } else if (a.activate) a.activate(feature); } catch (e) {} }, 400); }
        else if (!st.busy && st.env !== targetRoom) a.setEnv(targetRoom);
      } catch (e) { clearInterval(iv1); }
    }, 200);
    /* Liquid Routine's own iOS start screen (Day Flow) may open at the same launch: the room is the start screen, so it is put away */
    var t0 = Date.now(), iv = setInterval(function () {
      try { if (window.MinestRoutine && MinestRoutine.isOpen() && PUB.isOpen() && !(API && API.state().inFeature)) MinestRoutine.close(); } catch (e) {}
      if (Date.now() - t0 > 2500) clearInterval(iv);
    }, 150);
  }
  /* 2026-11-26：开屏不再等整页（几十 MB）的 load 事件，DOM 好了就放；页面 load 之后在后台把模型解码脚本预热 */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); }, { once: true }); else setTimeout(boot, 0);
  if (!window.Minest3D) (function () { function go() { setTimeout(function () { try { if (window.SpatialGLB) SpatialGLB.warm(); } catch (e) {} }, 2500); } if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true }); })();
})();
