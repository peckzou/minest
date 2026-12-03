/* 75 · the worlds whose engine is a closed, minified bundle (Giethoorn with its Hallstatt project, Lauterbrunnen with its Highclere project):
   the Santorini standard reached through a hook, not through source.
   tools/myworld/patch_closed_worlds.py puts ONE call into each bundle, where the world and the player already exist:
       window.__mnHook.scene({ id, kind, scene, camera, controls, renderer, world, player | state, ... })
   Everything below works on those live objects; the bundle's own scene code is not rewritten.
   · Registered buildings (world.buildings as Santorini: id, kind, name, x0..z1, y, floors, door, enter, movable): Giethoorn / Hallstatt
     from the bundle's own building records (bounds, door id, ceiling); Lauterbrunnen from the church and the chalet (the two enterable
     ones) and every house group of the valley; Highclere is one castle. Coordinates are shifted by (ox, oz) so they are never negative.
   · The building editor (MinestWorldBld, same API as voxel-shell/buildings.js): move, rotate 90, delete, restore, undo / redo, reset /
     restore, autosave in localStorage `minest.world.<project>.bld.v1`. Giethoorn / Hallstatt buildings are drawn as instances of a few
     big InstancedMeshes: the instances inside a building's box are moved with it, with its roof, doors and the bundle's collision record.
   · Enter: opens the door, goes to first person and puts the player just inside (Giethoorn / Hallstatt), or uses the bundle's own
     teleport handle (Lauterbrunnen / Highclere). The exhibition (exhibition.js) and the tour (tour.js) bind to the same engine object.
   · HUD: fps and draw calls, quality (auto / smooth / sharp, saved), minimap, time of day, fog, and a door chime.
   · 76: two more closed pages, hooked from their inline script: Hobbiton (kind 'blocks': a grid of blocks, world.data + set, the chunk meshes
     rebuilt by the page's own loop; the 13 hobbit holes move / turn / delete as blocks, the inn and the mill are landmarks) and Staubbach
     (kind 'pocket': a 2D isometric diorama drawn in workers; the editor rewrites the buildings of its SCENE data and restarts the workers,
     enter is a close-up plus a floor plan card, the exhibition cards are pinned to the buildings in the page).
   What cannot be done without the source is listed in DOCS/one-tap-worlds-closed-20261202.txt. The pure part also loads in node. */
/* caps giethoorn: registry enter edit move rotate delete undo autosave exhibit tour hud quality */
/* caps hallstatt: registry enter edit move rotate delete undo autosave exhibit tour hud quality */
/* caps lauterbrunnen: registry enter edit move rotate delete undo autosave exhibit tour hud quality */
/* caps highclere: registry enter exhibit tour hud quality */
/* caps hobbiton: registry enter edit move rotate delete undo autosave exhibit tour hud quality */
/* caps staubbach: registry enter edit move rotate delete undo autosave exhibit tour hud quality */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  if (root.MinestClosed) return;
  var me = typeof document !== 'undefined' && document.currentScript ? document.currentScript : null;
  var TAG = (me && me.getAttribute('data-world')) || '';
  root.__bldManual = true;   // exhibition.js and tour.js do not poll for __voxel: bind() below does it for every project
  var DEPTH = 60, HALF = Math.PI / 2;
  var CFG = {
    giethoorn: { reach: 8, edgeX: 44, edgeZ: 246, bank: 1.5, bankKeep: 3, floorH: 5, kind: 'house' },
    hallstatt: { reach: 3, edgeX: 52, edgeZ: 230, bank: 2, bankKeep: 1, floorH: 5, kind: 'house' },
    lauterbrunnen: { reach: 8, gap: 0.2, floorH: 4, kind: 'chalet' },
    highclere: { fixed: true, floorH: 8, kind: 'castle' },
    hobbiton: { reach: 6, gap: -0.5, floorH: 5, kind: 'hole', pad: 6 },
    staubbach: { reach: 8, gap: -0.5, floorH: 4, kind: 'house', cell: 2, pad: 6 }
  };

  /* ---------------------------------------------------------------- pure */
  function rot(u, v, r) { r &= 3; for (var i = 0; i < r; i++) { var t = u; u = v; v = -t; } return [u, v]; }   // quarter turns about the vertical axis, as THREE's rotation.y
  function cleanName(n) { return String(n || '').replace(/\s*[(（][^)）]*[)）]\s*/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 28); }
  function norm(r) {
    var m = {};
    Object.keys((r && r.m) || {}).forEach(function (id) {
      var s = r.m[id], o = { dx: s.dx | 0, dz: s.dz | 0, rot: (s.rot | 0) & 3 };
      if (s.gone) o.gone = 1;
      if (o.dx || o.dz || o.rot || o.gone) m[id] = o;
    });
    return { m: m, n: (r && r.n) | 0 };
  }
  function boxAfter(o, s) {   // the bounds { minX, maxX, minZ, maxZ } of a box after a record { dx, dz, rot }
    var cx = (o.minX + o.maxX) / 2, cz = (o.minZ + o.maxZ) / 2, hw = (o.maxX - o.minX) / 2, hd = (o.maxZ - o.minZ) / 2;
    if ((s.rot | 0) & 1) { var t = hw; hw = hd; hd = t; }
    var x = cx + (s.dx | 0), z = cz + (s.dz | 0);
    return { minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd };
  }
  function inRegion(e, o, M, y0, y1) {   // an instance { x, y, z, sx, sy, sz } wholly inside a building's box + margin M, from y0 up to y1
    return e.x - e.sx / 2 >= o.minX - M - 1e-3 && e.x + e.sx / 2 <= o.maxX + M + 1e-3 && e.z - e.sz / 2 >= o.minZ - M - 1e-3 && e.z + e.sz / 2 <= o.maxZ + M + 1e-3 &&
      e.y - e.sy / 2 >= y0 - 1e-3 && e.y - e.sy / 2 < y1;
  }
  function rayBox(o, d, b) {   // slab test: distance along a ray to a box { x0, x1, y0, y1, z0, z1 }, or -1
    var t0 = 0, t1 = 1e9, ax = [['x', 'x0', 'x1'], ['y', 'y0', 'y1'], ['z', 'z0', 'z1']];
    for (var i = 0; i < 3; i++) {
      var k = ax[i][0], p = o[k], q = d[k];
      if (Math.abs(q) < 1e-9) { if (p < b[ax[i][1]] || p > b[ax[i][2]]) return -1; continue; }
      var a = (b[ax[i][1]] - p) / q, c = (b[ax[i][2]] - p) / q;
      if (a > c) { var t = a; a = c; c = t; }
      t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) return -1;
    }
    return t0;
  }
  function recOf(r, ox, oz, c) {   // a bundle building record -> the registry entry
    var x0 = Math.floor(r.minX), x1 = Math.ceil(r.maxX) - 1, z0 = Math.floor(r.minZ), z1 = Math.ceil(r.maxZ) - 1;
    return { id: r.id, key: r.id, kind: c.kind || 'house', name: cleanName(r.name), x0: x0 + ox, x1: x1 + ox, z0: z0 + oz, z1: z1 + oz, y: Math.round(r.floorY || 0),
      floors: Math.max(1, Math.round(((r.ceilingY || 4) - (r.floorY || 0)) / (c.floorH || 5))), door: r.door ? [Math.floor(r.door[0]) + ox, Math.round(r.door[1]), Math.floor(r.door[2]) + oz] : null, enter: !!r.door, movable: !c.fixed && r.movable !== false };
  }
  function bankOk(o, n, c) {   // a building keeps to its own side of the canal / shore (x = bank), and does not go nearer than it was (or bankKeep)
    if (c.bank == null) return true;
    var side = (o.minX + o.maxX) / 2 > c.bank ? 1 : -1, was = side > 0 ? o.minX - c.bank : c.bank - o.maxX, now = side > 0 ? n.minX - c.bank : c.bank - n.maxX;
    return now >= Math.min(was, c.bankKeep || 0);
  }
  var pure = { rot: rot, cleanName: cleanName, norm: norm, boxAfter: boxAfter, inRegion: inRegion, rayBox: rayBox, recOf: recOf, bankOk: bankOk, CFG: CFG };

  /* ---------------------------------------------------------------- the live world */
  var ctx = null, bound = null, msg = '', rec = { m: {}, n: 0 }, stash = null, undo = [], redo = [], sel = null, pane = null, hl = null, T = null;

  function V3(c) { return c.camera.position.constructor; }
  function harvest(c) {   // the THREE constructors the shared modules need, taken from objects the bundle already made
    if (root.THREE && root.THREE.__mn !== true) return;
    var F = { __mn: true }, tex = null, mats = {};
    c.scene.traverse(function (o) {
      if (!F.Group && o.type === 'Group') F.Group = o.constructor;
      if (o.isMesh) {
        if (!F.Mesh) F.Mesh = o.constructor;
        var g = o.geometry; if (g && g.type === 'BoxGeometry' && !F.BoxGeometry) F.BoxGeometry = g.constructor; if (g && g.type === 'PlaneGeometry' && !F.PlaneGeometry) F.PlaneGeometry = g.constructor;
        [].concat(o.material || []).forEach(function (m) {
          if (m.isMeshLambertMaterial && !mats.l) mats.l = m.constructor; if (m.isMeshBasicMaterial && !mats.b) mats.b = m.constructor; if (m.isMeshStandardMaterial && !mats.s) mats.s = m.constructor;
          if (m.map && m.map.isTexture && !tex) tex = m.map;
        });
      }
    });
    if (c.scene.background && c.scene.background.isTexture && !tex) tex = c.scene.background;
    F.MeshBasicMaterial = mats.b || mats.l || mats.s; F.MeshLambertMaterial = mats.l || mats.s || mats.b;
    if (!F.PlaneGeometry && F.BoxGeometry) F.PlaneGeometry = function (w, h) { return new F.BoxGeometry(w, h, 0.01); };
    if (tex) { var Tx = tex.constructor; F.CanvasTexture = function (cv) { var t = new Tx(cv); t.needsUpdate = true; return t; }; }
    if (F.Group && F.Mesh && F.BoxGeometry && F.MeshBasicMaterial && F.CanvasTexture) root.THREE = F;
  }

  /* ---- the buildings of each project */
  function bboxOf(g, V) {   // the world box of a group of boxes (positions and BoxGeometry sizes, the group's own turn about y)
    var a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9], gy = g.rotation ? g.rotation.y : 0, c = Math.cos(gy), s = Math.sin(gy);
    g.updateMatrixWorld(true);
    g.traverse(function (o) {
      if (!o.isMesh || !o.geometry) return;
      var p = o.geometry.parameters || {}, w = (p.width || 1) / 2, h = (p.height || 1) / 2, d = (p.depth || 1) / 2, q = new V();
      o.getWorldPosition(q);
      var rz = o.rotation ? Math.abs(Math.sin(o.rotation.z || 0)) : 0, rx = o.rotation ? Math.abs(Math.sin(o.rotation.x || 0)) : 0;
      var ex = w + h * rz, ey = h + w * rz + d * rx, ez = d + h * rx;
      var ang = o.parent === g ? gy : 0, cc = Math.abs(Math.cos(ang)), ss = Math.abs(Math.sin(ang));
      var hx = ex * cc + ez * ss, hz = ex * ss + ez * cc;
      a[0] = Math.min(a[0], q.x - hx); b[0] = Math.max(b[0], q.x + hx); a[1] = Math.min(a[1], q.y - ey); b[1] = Math.max(b[1], q.y + ey); a[2] = Math.min(a[2], q.z - hz); b[2] = Math.max(b[2], q.z + hz);
    });
    return a[0] > b[0] ? null : { minX: a[0], maxX: b[0], minY: a[1], maxY: b[1], minZ: a[2], maxZ: b[2] };
  }

  function makeCtx(o) {
    var id = o.id, cfg = CFG[id] || {}, V = o.camera ? o.camera.position.constructor : null, c = { id: id, kind: o.kind, o: o, cfg: cfg, scene: o.scene, camera: o.camera, controls: o.controls, renderer: o.renderer, world: o.world, units: [], recs: [] };
    if (o.kind === 'voxel') voxelUnits(c, o, V); else if (o.kind === 'blocks') blockUnits(c, o); else if (o.kind === 'pocket') pocketUnits(c, o); else meshUnits(c, o, V);
    // shift every coordinate by (ox, oz) so the registry is never negative (the shared modules clamp to 0..W)
    var minX = 1e9, minZ = 1e9, maxX = -1e9, maxZ = -1e9;
    c.units.forEach(function (u) { minX = Math.min(minX, u.o.minX); minZ = Math.min(minZ, u.o.minZ); maxX = Math.max(maxX, u.o.maxX); maxZ = Math.max(maxZ, u.o.maxZ); });
    if (minX > maxX) { minX = -10; maxX = 10; minZ = -10; maxZ = 10; }
    c.ox = Math.ceil(60 - minX); c.oz = Math.ceil(60 - minZ);
    if (o.scene) {
      var Grp = o.scene.children.filter(function (x) { return x.type === 'Group'; })[0];
      c.group = new (Grp ? Grp.constructor : o.camera.constructor)();   // the exhibition and the editor draw in registry coordinates: this group shifts them back
      c.group.position.set(-c.ox, 0, -c.oz); o.scene.add(c.group);
    }
    c.gfx = o.kind === 'pocket' ? c.pocketGfx : {   // what the HUD asks of the drawing: pixel ratio, draw calls, fog, canvas
      ratio: function () { return c.renderer.getPixelRatio(); },
      setRatio: function (r) { var rd = c.renderer, el = rd.domElement.parentElement || rd.domElement; rd.setPixelRatio(r); rd.setSize(el.clientWidth || root.innerWidth, el.clientHeight || root.innerHeight, false); },
      calls: function () { var i = c.renderer.info; return i && i.render ? i.render.calls : 0; },
      fog: function () { var f = c.scene.fog; return f && f.density != null ? '雾 ' + (f.density * 1000).toFixed(1) : ''; },
      dom: c.renderer ? c.renderer.domElement : null
    };
    c.world2 = { W: Math.ceil(maxX - minX) + 120, D: Math.ceil(maxZ - minZ) + 120, H: 80, buildings: [], landmarks: [] };
    c.player = { get pos() { var p = c.playerPos(); return { x: p.x + c.ox, y: p.y, z: p.z + c.oz }; } };
    c.sync = function () {
      var list = c.world2.buildings, byId = {}; list.forEach(function (b) { byId[b.id] = b; });
      c.units.forEach(function (u, i) {
        var b = byId[u.id], r = u.reg();
        if (!b) { b = r; list.push(b); } else { var keep = b; Object.keys(r).forEach(function (k) { keep[k] = r[k]; }); }
        b.gone = u.gone || undefined; if (!b.gone) delete b.gone;
      });
      if (root.MinestWorldExhibit && root.MinestWorldExhibit.refresh) root.MinestWorldExhibit.refresh();   // the display slots follow their buildings
    };
    return c;
  }

  /* Giethoorn / Hallstatt: the bundle's own building records + its InstancedMeshes */
  function voxelUnits(c, o, V) {
    var w = o.world, cfg = c.cfg, doors = {}, inst = [];
    (o.doors || w.interactives || []).forEach(function (d) { if (d && d.id) doors[d.id] = d; });
    w.worldGroup.traverse(function (m) { if (m.isInstancedMesh && m.castShadow !== undefined && !(m.castShadow === false && m.receiveShadow === true)) inst.push(m); });   // not the far mountain (no cast, receives)
    var arr = w.buildings, orig = arr.slice(), origArr = inst.map(function (m) { return new Float32Array(m.instanceMatrix.array); });
    c.arr = arr; c.orig = orig; c.inst = inst; c.origArr = origArr;
    orig.forEach(function (r) {
      var d = doors[r.doorId], u = { id: r.id, r: r, d: d, fixedGrp: [], o: { minX: r.minX, maxX: r.maxX, minZ: r.minZ, maxZ: r.maxZ }, floorY: r.floorY || 0, ceil: r.ceilingY || 4, movable: cfg.fixed ? false : true, rotatable: true, claim: [], objs: [], inters: [], gone: false };
      u.cx = (r.minX + r.maxX) / 2; u.cz = (r.minZ + r.maxZ) / 2; u.doorOrig = d ? [d.position.x, d.position.y, d.position.z] : null; u.doorLive = d || null;
      u.reg = function () {
        var b = c.cur(u);
        return recOf({ id: u.id, name: r.name, minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ, floorY: u.floorY, ceilingY: u.ceil, door: u.doorLive && !u.gone ? [u.doorLive.position.x, u.floorY, u.doorLive.position.z] : (u.doorOrig ? [u.doorOrig[0], u.floorY, u.doorOrig[2]] : null), movable: u.movable }, c.ox || 0, c.oz || 0, cfg);
      };
      u.sub = r.subtitle;
      c.units.push(u);
    });
    // which instances belong to which building: wholly inside the box (+1.6) from its floor up; the first building that holds one keeps it
    inst.forEach(function (m, mi) {
      var a = origArr[mi], n = m.count;
      for (var i = 0; i < n; i++) {
        var e = a.subarray(i * 16, i * 16 + 16);
        if (e[1] || e[2] || e[4] || e[6] || e[8] || e[9]) continue;
        var q = { x: e[12], y: e[13], z: e[14], sx: e[0], sy: e[5], sz: e[10] };
        for (var k = 0; k < c.units.length; k++) {
          var u = c.units[k];
          if (inRegion(q, u.o, 1.6, u.floorY - 0.45, u.floorY + 60)) { u.claim.push(mi, i); break; }
        }
      }
    });
    c.units.forEach(function (u) {   // what hangs on the scene root with the building: its roof, its lamp, its door; the other interactives inside it
      var r = u.r, W = w.worldGroup;
      [r.roofGroup, r.interiorLight].forEach(function (g) { if (g && g.parent === W) u.objs.push(g); });
      if (u.doorLive && u.doorLive.pivotGroup && u.doorLive.pivotGroup.parent === W) u.objs.push(u.doorLive.pivotGroup);
      (w.interactives || []).forEach(function (it) { if (it !== u.doorLive && it.position && inRegion({ x: it.position.x, y: it.position.y, z: it.position.z, sx: 0, sy: 0, sz: 0 }, u.o, 0.5, u.floorY - 1, u.floorY + 60)) u.inters.push(it); });
      u.interOrig = u.inters.map(function (it) { return [it.position.x, it.position.y, it.position.z]; });
    });
    c.cur = function (u) { return boxAfter(u.o, u.s || {}); };
    c.playerPos = function () { return o.player.position; };
    c.hasEdit = true;
    c.wrap = {};   // building id -> wrapper group (made when the building first moves)
    c.apply = function (m) { applyVoxel(c, m); };
    c.enter = function (u) { enterVoxel(c, u); };
    c.units.forEach(function (u) { u.s = null; });
  }

  function applyVoxel(c, m) {
    var o = c.o, w = o.world, G = w.worldGroup, touched = {};
    c.inst.forEach(function (mesh, mi) { mesh.instanceMatrix.array.set(c.origArr[mi]); touched[mi] = 1; });
    var live = [];
    c.units.forEach(function (u) {
      var s = m[u.id] || { dx: 0, dz: 0, rot: 0 }; u.s = s; u.gone = !!s.gone;
      var cx = u.cx, cz = u.cz, r = s.rot & 3;
      for (var j = 0; j < u.claim.length; j += 2) {   // the instances
        var mi = u.claim[j], i = u.claim[j + 1], arr = c.inst[mi].instanceMatrix.array, e = i * 16;
        if (s.gone) { arr[e] = arr[e + 5] = arr[e + 10] = 0; continue; }
        var p = rot(arr[e + 12] - cx, arr[e + 14] - cz, r), sx = arr[e], sz = arr[e + 10];
        if (r & 1) { arr[e] = sz; arr[e + 10] = sx; }
        arr[e + 12] = cx + (s.dx | 0) + p[0]; arr[e + 14] = cz + (s.dz | 0) + p[1];
      }
      var moved = s.gone || s.dx || s.dz || r;
      if (moved && !c.wrap[u.id]) {   // the roof, the lamp and the door pivot move with the building: under a wrapper at the building's centre
        var W = new G.constructor(); G.add(W); c.wrap[u.id] = W;
        u.objs.forEach(function (g) { g.parent.remove(g); W.add(g); g.position.x -= cx; g.position.z -= cz; });
        W.position.set(cx, 0, cz);
      }
      var W2 = c.wrap[u.id];
      if (W2) { W2.position.set(cx + (s.dx | 0), 0, cz + (s.dz | 0)); W2.rotation.y = r * HALF; W2.visible = !s.gone; }
      u.inters.forEach(function (it, k) {   // the other interactives (bell, fireplace, chairs ...)
        var q = u.interOrig[k], p2 = rot(q[0] - cx, q[2] - cz, r);
        if (s.gone) it.position.set(q[0], -1000, q[2]); else it.position.set(cx + (s.dx | 0) + p2[0], q[1], cz + (s.dz | 0) + p2[1]);
      });
      if (u.doorLive && u.doorOrig) {   // the door's trigger point; a deleted building's door goes nowhere (and stays shut)
        var q2 = u.doorOrig, p3 = rot(q2[0] - cx, q2[2] - cz, r);
        if (s.gone) { u.doorLive.position.set(q2[0], -1000, q2[2]); u.doorLive.isOpenOrActive = false; u.doorLive.targetAngle = 0; }
        else u.doorLive.position.set(cx + (s.dx | 0) + p3[0], q2[1], cz + (s.dz | 0) + p3[1]);
      }
      if (!s.gone) {   // the collision record of the bundle: the building's own box
        var b = boxAfter(u.o, s); live.push(u);
        u.r.minX = b.minX; u.r.maxX = b.maxX; u.r.minZ = b.minZ; u.r.maxZ = b.maxZ;
      }
    });
    c.arr.length = 0; c.orig.forEach(function (r) { var u = c.units.filter(function (x) { return x.id === r.id; })[0]; if (u && !u.gone) c.arr.push(r); });
    c.inst.forEach(function (mesh) { mesh.instanceMatrix.needsUpdate = true; });
    c.sync();
  }

  function enterVoxel(c, u) {
    var o = c.o, r = u.r, b = boxAfter(u.o, u.s || {}), cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2, d = u.doorLive;
    if (d) { d.isOpenOrActive = true; d.targetAngle = -Math.PI * 0.54; }
    var px = d ? d.position.x : cx, pz = d ? d.position.z : cz, dx = cx - px, dz = cz - pz, L = Math.hypot(dx, dz) || 1, k = Math.min(3, L * 0.5);
    var x = px + dx / L * k, z = pz + dz / L * k, yaw = Math.atan2(-dx / L, -dz / L);
    var P = root.__voxelProxy; if (P) P.setMode('fly');
    setTimeout(function () { o.player.position.set(x, u.floorY + 0.05, z); if (o.setYaw) o.setYaw(yaw); chime(); }, 220);
  }

  /* Lauterbrunnen (church, chalet, the house groups of the valley) and Highclere (the castle): groups of boxes on the scene root */
  function meshUnits(c, o, V) {
    var w = o.world, root3 = o.rootGroup, cfg = c.cfg, at = {};
    (w.interactives || []).forEach(function (it) { at[it.id] = it; });
    c.root3 = root3; c.wrap = {}; c.hasEdit = !cfg.fixed;
    function unit(id, name, box, floorY, extra) {
      var u = { id: id, name: name, o: { minX: box.minX, maxX: box.maxX, minZ: box.minZ, maxZ: box.maxZ }, floorY: floorY, ceil: floorY + 4, movable: !cfg.fixed, rotatable: true, claim: [], objs: [], inters: [], gone: false, extra: extra || {}, s: null };
      u.cx = (box.minX + box.maxX) / 2; u.cz = (box.minZ + box.maxZ) / 2;
      u.reg = function () { var b = boxAfter(u.o, u.s || {}); return recOf({ id: id, name: name, minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ, floorY: floorY, ceilingY: u.ceil, door: u.door && !u.gone ? [u.door[0] + ((u.s && u.s.dx) | 0), floorY, u.door[2] + ((u.s && u.s.dz) | 0)] : u.door, movable: u.movable }, c.ox || 0, c.oz || 0, { kind: (u.extra && u.extra.kind) || cfg.kind, floorH: cfg.floorH }); };
      c.units.push(u); return u;
    }
    c.cur = function (u) { return boxAfter(u.o, u.s || {}); };
    if (c.id === 'highclere') {
      var d0 = at.door_front_main || { position: { x: 0, y: 0, z: 20 } }, y0 = Math.round(d0.position.y || 0);
      var u0 = unit('highclere_castle', '海克利尔城堡', { minX: -28, maxX: 28, minZ: -20, maxZ: 20 }, y0, { kind: 'castle' });
      u0.door = [0, y0, 20]; u0.ceil = y0 + 16; u0.movable = false; u0.rotatable = false;
      u0.inside = { p: [-0.8, 0.6, 10.5], yaw: 0 };
    } else {
      var ch = at.church_front_door, cp = ch ? ch.position : null;
      if (cp) {
        var ze = cp.x, be = cp.y - 1.5, uc = unit('lauterbrunnen_church', '劳特布龙嫩礼拜堂', { minX: ze - 2.6, maxX: ze + 2.6, minZ: -23.9, maxZ: -14.1 }, be, { kind: 'church' });
        uc.door = [ze, be, -14.5]; uc.ceil = be + 4.3; uc.rotatable = false; uc.inside = { p: [ze, be + 0.4, -17.2], yaw: Math.PI }; uc.region = true; uc.doorLive = ch;
      }
      var cc = at.chalet_1f_chair_0, cf = at.chalet_fireplace;
      if (cc) {
        var tt = cc.position.x + 0.6, it = cc.position.y - 0.75, uh = unit('lauterbrunnen_chalet', '阿尔卑斯木屋', { minX: tt - 3.4, maxX: tt + 3.4, minZ: 16.2, maxZ: 23.8 }, it, { kind: 'chalet' });
        uh.door = [tt - 3.4, it + 0.24, 20]; uh.ceil = it + 8; uh.rotatable = false; uh.inside = { p: [tt - 0.6, it + 0.45, 20], yaw: Math.PI / 2 }; uh.region = true; uh.fire = cf;
      }
      // the house groups of the valley: a Group on the scene root, about 2..14 across, with many boxes (not a train, car or sign)
      var moving = {}; (w.movingVehicles || []).forEach(function (v) { if (v.mesh) moving[v.mesh.uuid] = 1; });
      var n = 0;
      root3.children.forEach(function (g) {
        if (g.type !== 'Group' || moving[g.uuid] || g.children.length < 8 || g.visible === false) return;
        var bb = bboxOf(g, V); if (!bb) return;
        var wd = bb.maxX - bb.minX, dp = bb.maxZ - bb.minZ, ht = bb.maxY - bb.minY;
        if (wd < 2 || dp < 2 || wd > 14 || dp > 14 || ht < 2.4) return;
        if (g.position.x === 0 && g.position.z === 0) return;   // a Group of loose parts (roofs, doors), not a house placed at its own spot
        n++;
        var h = unit('lb_house_' + n, '山谷木屋 ' + n, bb, Math.round(bb.minY), { kind: 'chalet' });
        h.ceil = bb.maxY; h.grp = g; h.rotatable = true; h.unitGroup = true;
      });
      // the church and the chalet take the loose parts inside their box (meshes and groups at the origin)
      var parts = root3.children.filter(function (g) { return g.type === 'Group' ? (g.position.x === 0 && g.position.z === 0) : g.isMesh; });
      parts.forEach(function (g) {
        var q = new V(); if (g.isMesh) { q.set(g.position.x, g.position.y, g.position.z); } else { var bb = bboxOf(g, V); if (!bb) return; q.set((bb.minX + bb.maxX) / 2, (bb.minY + bb.maxY) / 2, (bb.minZ + bb.maxZ) / 2); }
        if (g.isMesh && g.geometry && g.geometry.parameters && Math.max(g.geometry.parameters.width || 0, g.geometry.parameters.depth || 0) > 14) return;
        c.units.forEach(function (u) { if (u.region && !g.__mnU && q.x >= u.o.minX && q.x <= u.o.maxX && q.z >= u.o.minZ && q.z <= u.o.maxZ && q.y >= u.floorY - 1.2 && q.y < u.floorY + 20) { u.objs.push(g); g.__mnU = u.id; } });
      });
      [w.floorZones, w.stairRamps].forEach(function (L) { (L || []).forEach(function (z) { c.units.forEach(function (u) { if (u.region && z.minX >= u.o.minX - 0.5 && z.maxX <= u.o.maxX + 0.5 && z.minZ >= u.o.minZ - 0.5 && z.maxZ <= u.o.maxZ + 0.5) { (u.zones = u.zones || []).push([z, z.minX, z.maxX, z.minZ, z.maxZ, z.startY, z.endY, z.elevation]); } }); }); });
      Object.keys(at).forEach(function (k) { var it = at[k]; if (!it.position) return; c.units.forEach(function (u) { if (u.region && it.position.x >= u.o.minX && it.position.x <= u.o.maxX && it.position.z >= u.o.minZ && it.position.z <= u.o.maxZ) (u.inters = u.inters || []).push([it, it.position.x, it.position.y, it.position.z, it.seatPosition ? [it.seatPosition.x, it.seatPosition.y, it.seatPosition.z] : null]); }); });
    }
    c.playerPos = function () { return o.state ? o.state.pos : o.root.position; };
    c.apply = function (m) { applyMesh(c, m); };
    c.enter = function (u) { enterMesh(c, u); };
    c.units.forEach(function (u) { if (u.grp) { u.gOrig = [u.grp.position.x, u.grp.position.y, u.grp.position.z, u.grp.rotation.y]; } });
  }

  function applyMesh(c, m) {
    var G = c.root3;
    c.units.forEach(function (u) {
      var s = m[u.id] || { dx: 0, dz: 0, rot: 0 }; u.s = s; u.gone = !!s.gone;
      var r = s.rot & 3, dx = s.dx | 0, dz = s.dz | 0;
      if (u.grp) {   // a house group: its own position and turn
        var o = u.gOrig, p = rot(o[0] - u.cx, o[2] - u.cz, r);
        u.grp.position.set(u.cx + dx + p[0], o[1], u.cz + dz + p[1]); u.grp.rotation.y = o[3] + r * HALF; u.grp.visible = !s.gone;
        return;
      }
      if (!u.objs.length && !u.movable) return;
      var moved = s.gone || dx || dz || r;
      if (moved && !c.wrap[u.id]) {
        var W = new G.constructor(); G.add(W); c.wrap[u.id] = W;
        u.objs.forEach(function (g) { g.parent.remove(g); W.add(g); g.position.x -= u.cx; g.position.z -= u.cz; });
        W.position.set(u.cx, 0, u.cz);
      }
      var W2 = c.wrap[u.id]; if (W2) { W2.position.set(u.cx + dx, 0, u.cz + dz); W2.rotation.y = r * HALF; W2.visible = !s.gone; }
      (u.zones || []).forEach(function (z) { var o = z[0]; o.minX = z[1] + dx; o.maxX = z[2] + dx; o.minZ = z[3] + dz; o.maxZ = z[4] + dz; if (s.gone) { o.minX = o.maxX = o.minZ = o.maxZ = -9999; } });
      (u.inters || []).forEach(function (q) { var it = q[0]; it.position.set(q[1] + dx, s.gone ? -1000 : q[2], q[3] + dz); if (q[4] && it.seatPosition) it.seatPosition.set(q[4][0] + dx, q[4][1], q[4][2] + dz); });
    });
    c.sync();
  }

  function enterMesh(c, u) {
    var h = c.o.handle && c.o.handle(), s = u.s || {}, ins = u.inside, d = c.cur(u);
    var x, y, z, yaw;
    if (ins) { x = ins.p[0] + (s.dx | 0); y = ins.p[1]; z = ins.p[2] + (s.dz | 0); yaw = ins.yaw; }
    else { x = (d.minX + d.maxX) / 2; z = d.maxZ + 3; y = u.floorY + 0.8; yaw = Math.PI; }   // a house you cannot go into: in front of it
    var P = root.__voxelProxy; if (P) P.setMode('fly');
    setTimeout(function () { if (h && h.teleportToPreset) { h.teleportToPreset({ playerPosition: [x, y, z], playerYaw: yaw, name: u.name, englishName: u.id }); chime(); } }, 220);
  }

  /* Hobbiton: a grid of blocks (world.data, get / set; the page's own loop rebuilds the chunk meshes of world.dirty). A hobbit hole is a region of
     11 x 11 blocks (9 or 7 where two are close) from its ground up: moved, turned or deleted it is cut out and written again, block by block, from
     a copy taken when the page was ready. Everything the editor changes is remembered cell by cell, so the next edit starts from the original world.
     Bag End, the inn and the mill are landmarks: registered and enterable, not editable. */
  var NO = { dx: 0, dz: 0, rot: 0 };
  function blockUnits(c, o) {
    var w = o.world, B = o.B || {}, info = o.info, W = w.W, H = w.H, cfg = c.cfg, AIR = B.AIR || 0, units = c.units;
    var DIR = { S: [0, 1], N: [0, -1], E: [1, 0], W: [-1, 0] };
    c.w = w; c.B = B; c.touched = new Map(); c.hasEdit = true;
    function at(x, y, z) { return w.data[(y * W + z) * W + x]; }
    function soft(v) { return v === AIR || v === B.LEAVES || v === B.TALLGRASS || v === B.FLOWER_RED || v === B.FLOWER_YELLOW || v === B.FLOWER_BLUE || v === B.CROP; }
    function topOf(x, z) { var y = H - 1; while (y > 0 && at(x, y, z) === AIR) y--; return y; }
    function groundOf(x, z) { for (var y = H - 1; y > 0; y--) { var v = at(x, y, z); if (!soft(v)) return { y: y, water: v === B.WATER }; } return { y: 0, water: false }; }
    function standY(x, z, from) { for (var y = from; y > 0; y--) if (!soft(at(Math.floor(x), y, Math.floor(z)))) return y + 1; return from; }
    function unit(id, name, kind, box, floorY, movable) {
      var u = { id: id, name: name, kind: kind, o: { minX: box.x0, maxX: box.x1 + 1, minZ: box.z0, maxZ: box.z1 + 1 }, floorY: floorY, ceil: floorY + 6, movable: movable, rotatable: movable, claim: [], objs: [], inters: [], gone: false, s: null };
      u.cx = (box.x0 + box.x1 + 1) / 2; u.cz = (box.z0 + box.z1 + 1) / 2;
      u.reg = function () {
        var b = boxAfter(u.o, u.s || NO), d = null;
        if (u.door && !u.gone) { if (u.snap) { var q = place(u, u.door[0], u.door[2]); d = [q[0], q[1]]; } else d = [u.door[0], u.door[2]]; }
        return recOf({ id: id, name: name, minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ, floorY: floorY, ceilingY: floorY + 6, door: d ? [d[0], u.door[1], d[1]] : null, movable: movable }, c.ox || 0, c.oz || 0, { kind: kind, floorH: cfg.floorH });
      };
      units.push(u); return u;
    }
    function place(u, x, z) { var s = u.s || NO, r = rot(x - u.ci[0], z - u.ci[1], s.rot); return [u.ci[0] + (s.dx | 0) + r[0], u.ci[1] + (s.dz | 0) + r[1]]; }
    var doors = info.doors || [], chims = info.chimneys || [];
    (info.holes || []).forEach(function (h, i) {
      var d = DIR[h.dir] || DIR.S, big = !!h.big, R = big ? 8 : 5, dep = big ? 3 : 4, ccx = h.x - dep * d[0], ccz = h.z - dep * d[1];
      var u = unit(big ? 'hb_bagend' : 'hb_hole_' + i, big ? '袋底洞 Bag End' : '霍比特洞屋 ' + i, 'hole', { x0: ccx - R, x1: ccx + R, z0: ccz - R, z1: ccz + R }, h.Y + 1, !big);
      u.ci = [ccx, ccz]; u.R = R; u.y0 = h.Y; u.door = [h.x, h.Y + 1, h.z]; u.dr = doors[i] || null; u.hole = h;
      u.chim = chims.filter(function (q) { return Math.floor(q[0]) >= ccx - R && Math.floor(q[0]) <= ccx + R && Math.floor(q[2]) >= ccz - R && Math.floor(q[2]) <= ccz + R; }).map(function (q) { return { a: q, x: q[0], y: q[1], z: q[2] }; });
      u.inside = { dir: [-d[0], -d[1]] };
    });
    function boxOf(u) { return u.cut || { x0: u.ci[0] - u.R, x1: u.ci[0] + u.R, z0: u.ci[1] - u.R, z1: u.ci[1] + u.R }; }
    function hit(a, b) { return a.x0 <= b.x1 && a.x1 >= b.x0 && a.z0 <= b.z1 && a.z1 >= b.z0; }
    function setBox(u, b) { u.o = { minX: b.x0, maxX: b.x1 + 1, minZ: b.z0, maxZ: b.z1 + 1 }; u.cx = (b.x0 + b.x1 + 1) / 2; u.cz = (b.z0 + b.z1 + 1) / 2; }
    for (var pass = 0; pass < 6; pass++) {   // two holes that touch both give up a ring of blocks; a landmark that touches a hole is cut back instead
      units.forEach(function (a, i) {
        units.forEach(function (b, j) {
          if (j <= i || !hit(boxOf(a), boxOf(b))) return;
          if (a.movable && b.movable) { if (a.R > 4) { a.R--; setBox(a, boxOf(a)); } if (b.R > 4) { b.R--; setBox(b, boxOf(b)); } return; }
          var f = a.movable ? b : a, m = a.movable ? a : b, fb = boxOf(f), mb = boxOf(m);
          if (!f.movable && !m.movable) return;
          var ox = Math.min(fb.x1, mb.x1) - Math.max(fb.x0, mb.x0), oz = Math.min(fb.z1, mb.z1) - Math.max(fb.z0, mb.z0);
          if (ox <= oz) { if (fb.x0 + fb.x1 < mb.x0 + mb.x1) fb.x1 = mb.x0 - 1; else fb.x0 = mb.x1 + 1; } else { if (fb.z0 + fb.z1 < mb.z0 + mb.z1) fb.z1 = mb.z0 - 1; else fb.z0 = mb.z1 + 1; }
          f.cut = fb; setBox(f, fb);
        });
      });
    }
    units.forEach(function (a, i) { units.forEach(function (b, j) { if (j > i && a.movable && b.movable && hit(boxOf(a), boxOf(b))) { b.movable = b.rotatable = false; } }); });   // still touching at the smallest size: the second one stays a landmark
    units.forEach(function (u) {   // the copy of each movable hole
      if (!u.movable) return;
      var R = u.R, n = 2 * R + 1, x0 = u.ci[0] - R, z0 = u.ci[1] - R, yt = u.y0 + 1, x, z, y;
      for (z = z0; z < z0 + n; z++) for (x = x0; x < x0 + n; x++) yt = Math.max(yt, topOf(x, z));
      u.yt = yt; u.snap = new Uint8Array(n * n * (yt - u.y0 + 1)); var k = 0;
      for (y = u.y0; y <= yt; y++) for (z = z0; z < z0 + n; z++) for (x = x0; x < x0 + n; x++) u.snap[k++] = at(x, y, z);
      u.ceil = Math.max(u.floorY + 6, yt + 1);
      u.dcells = u.dr ? u.dr.cells.map(function (q) { return q.slice(); }) : []; u.dcenter = u.dr ? u.dr.center.slice() : null;
      u.check = function (nb) {
        if (nb.minX < 8 || nb.minZ < 8 || nb.maxX > W - 8 || nb.maxZ > W - 8) return '到边了';
        var xs = [nb.minX, (nb.minX + nb.maxX - 1) >> 1, nb.maxX - 1], zs = [nb.minZ, (nb.minZ + nb.maxZ - 1) >> 1, nb.maxZ - 1];
        for (var a = 0; a < 3; a++) for (var b = 0; b < 3; b++) { var g = groundOf(xs[a], zs[b]); if (g.water) return '那里是水'; if (Math.abs(g.y - u.y0) > 9) return '地形太陡'; }
        return null;
      };
    });
    // the inn and the mill: landmarks you can walk into
    var Le = o.inn, mill = info.mill;
    if (Le) {
      var ui = unit('hb_inn', '绿龙酒馆 The Green Dragon', 'inn', { x0: Le.x0 - 2, x1: Le.x1 + 1, z0: Le.z0 - 2, z1: Le.z1 + 1 }, standY(153, Le.z0 + 2, 40), false);
      ui.door = [(Le.x0 + Le.x1 >> 1) + 1, ui.floorY, Le.z0]; ui.inside = { p: [(Le.x0 + Le.x1 >> 1) + 1, ui.floorY, Le.z0 + 2.5], dir: [0, 1] };
    }
    if (mill) {
      var gx = Math.round(mill.x - 0.5), gz = Math.round(mill.z - 0.5), um = unit('hb_mill', '霍比屯磨坊 The Mill', 'mill', { x0: gx - 4, x1: gx + 4, z0: gz - 9, z1: gz + 4 }, standY(gx + 1, gz - 6, 40), false);
      um.door = [gx + 1, um.floorY, gz - 8]; um.inside = { p: [gx + 1, um.floorY, gz - 5.5], dir: [0, 1] };
    }
    c.playerPos = function () { return o.player.pos; };
    c.apply = function (m) { applyBlocks(c, m, place); };
    c.enter = function (u) { enterBlocks(c, u, place); };
    c.teleport = function (v) {   // the tour: hover at v.p looking at v.t (registry coordinates), in fly mode
      var P = root.__voxelProxy, g = o.player, cam = c.camera; if (P) P.setMode('fly');
      setTimeout(function () {
        if (ctx !== c) return; g.pos.set(v.p[0] - c.ox, v.p[1] - 1.62, v.p[2] - c.oz); g.vel.set(0, 0, 0); g.fly = true; cam.position.set(v.p[0] - c.ox, v.p[1], v.p[2] - c.oz);
        cam.lookAt(v.t[0] - c.ox, v.t[1], v.t[2] - c.oz); root.__hobbitonActive = true;
      }, 90);
    };
  }

  function applyBlocks(c, m, place) {
    var w = c.w, B = c.B, W = w.W, T = c.touched, cols = {}, AIR = B.AIR || 0, moved = [];
    function put(x, y, z, v) { if (x < 0 || z < 0 || x >= W || y < 0 || z >= W || y >= w.H) return; var i = (y * W + z) * W + x; if (!T.has(i)) T.set(i, w.data[i]); w.data[i] = v; cols[z * W + x] = 1; }
    c.units.forEach(function (u) {   // a door that stands open is shut first: its blocks go back where they were
      var d = u.dr; if (d && d.open) { d.cells.forEach(function (q) { w.data[(q[1] * W + q[2]) * W + q[0]] = q[3]; cols[q[2] * W + q[0]] = 1; }); d.open = false; }
    });
    T.forEach(function (v, i) { w.data[i] = v; cols[i % (W * W)] = 1; }); T.clear();   // the original world
    c.units.forEach(function (u) { var s = m[u.id] || NO; u.s = s.gone || s.dx || s.dz || s.rot ? s : null; u.gone = !!s.gone; if (u.snap && u.s) moved.push(u); });
    moved.forEach(function (u) {   // the old ground: grass at the foot, air above
      var R = u.R, x, z, y;
      for (z = u.ci[1] - R; z <= u.ci[1] + R; z++) for (x = u.ci[0] - R; x <= u.ci[0] + R; x++) { for (y = u.y0 + 1; y <= u.yt; y++) put(x, y, z, AIR); put(x, u.y0, z, B.GRASS); }
    });
    moved.forEach(function (u) {   // the new place
      if (u.gone) return;
      var R = u.R, n = 2 * R + 1, x0 = u.ci[0] - R, z0 = u.ci[1] - R, k = 0, x, y, z, p, v, seen = {};
      for (y = u.y0; y <= u.yt; y++) for (z = 0; z < n; z++) for (x = 0; x < n; x++) {
        v = u.snap[k++]; p = place(u, x0 + x, z0 + z); put(p[0], y, p[1], v);
        if (y === u.y0 && !seen[p[1] * W + p[0]]) {   // no hole under it: the ground is filled down to what is there
          seen[p[1] * W + p[0]] = 1;
          for (var yy = u.y0 - 1; yy > u.y0 - 12; yy--) { var q = w.data[(yy * W + p[1]) * W + p[0]]; if (q === AIR || q === B.WATER) put(p[0], yy, p[1], B.DIRT); else break; }
        }
      }
    });
    c.units.forEach(function (u) {   // the round door and the chimney smoke follow the hole
      var d = u.dr; if (!d || !u.snap) return;
      if (u.gone) { d.cells = []; d.center = [-9999, -9999]; } else {
        d.cells = u.dcells.map(function (q) { var p = place(u, q[0], q[2]); return [p[0], q[1], p[1], q[3]]; });
        var pc = place(u, u.dcenter[0], u.dcenter[1]); d.center = [pc[0], pc[1]];
      }
      u.chim.forEach(function (q) { var p = place(u, Math.floor(q.x), Math.floor(q.z)); q.a[0] = p[0] + 0.5; q.a[2] = p[1] + 0.5; q.a[1] = u.gone ? -500 : q.y; });
    });
    Object.keys(cols).forEach(function (k) {
      var x = k % W, z = Math.floor(k / W), cx = Math.floor(x / 16), cz = Math.floor(z / 16), ox = x - cx * 16, oz = z - cz * 16;
      w.computeTop(x, z);
      for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) { if ((a === -1 && ox !== 0) || (a === 1 && ox !== 15) || (b === -1 && oz !== 0) || (b === 1 && oz !== 15)) continue; w.dirty.add((cx + a) + ',' + (cz + b)); }
    });
    c.sync();
  }

  function enterBlocks(c, u, place) {
    var o = c.o, w = c.w, B = c.B, AIR = B.AIR || 0, d = u.dr, x, y, z, dx, dz, ins = u.inside || { dir: [0, 1] };
    if (u.ci) {   // a hole (movable or fixed): its round door opens, the player stands two blocks inside
      var p0 = place(u, u.door[0], u.door[2]), pc = place(u, u.ci[0], u.ci[1]);
      dx = Math.sign(pc[0] - p0[0]); dz = Math.sign(pc[1] - p0[1]);
      if (d && !d.open && d.cells.length) { d.cells.forEach(function (q) { w.set(q[0], q[1], q[2], AIR); }); d.open = true; }
      x = p0[0] + 0.5 + dx * 1.5; z = p0[1] + 0.5 + dz * 1.5; y = u.floorY;
    } else { x = ins.p[0] + 0.5; z = ins.p[2]; y = u.floorY; dx = ins.dir[0]; dz = ins.dir[1]; }
    var P = root.__voxelProxy, g = o.player, cam = c.camera; if (P) P.setMode('walk');
    setTimeout(function () {
      g.pos.set(x, y + 0.05, z); g.vel.set(0, 0, 0); cam.position.set(x, y + 1.67, z); cam.lookAt(x + dx * 6, y + 1.67, z + dz * 6); root.__hobbitonActive = true; chime();
    }, 160);
  }

  /* Staubbach: a flat isometric diorama (Pocket City) drawn by workers from the text of its SCENE data. The registry is the 11 mapped buildings
     (1 cell = 2 m). Editing rewrites those buildings in SCENE (ring, obb), drops the trees under a new footprint, and restarts the drawing
     workers with the new text (the page's own function, debounced): the picture is the world, there is no second copy of it. */
  function inRing(p, r) {   // a point in a polygon ([[x, y], ...])
    var c = false;
    for (var i = 0, j = r.length - 1; i < r.length; j = i++) {
      if (((r[i][1] > p[1]) !== (r[j][1] > p[1])) && (p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0])) c = !c;
    }
    return c;
  }
  function hull(pts) {   // the convex hull of [[x, y], ...] (monotone chain)
    var a = pts.slice().sort(function (p, q) { return p[0] - q[0] || p[1] - q[1]; }), lo = [], up = [], i;
    function cr(o, p, q) { return (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]); }
    for (i = 0; i < a.length; i++) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], a[i]) <= 0) lo.pop(); lo.push(a[i]); }
    for (i = a.length - 1; i >= 0; i--) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], a[i]) <= 0) up.pop(); up.push(a[i]); }
    lo.pop(); up.pop(); return lo.concat(up);
  }
  function pocketProj(cam, W, H) {   // the page's orthographic view (projection.js: setCam, P, renderFrame): scene metres (x, y, z up) -> pixels of the canvas
    var yaw = cam.yaw * Math.PI / 180, pit = Math.max(6, Math.min(78, cam.pitch)) * Math.PI / 180, ct = Math.cos(yaw), st = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit);
    var K = Math.sqrt(1.5), R = [-st, ct, 0], D = [sp * ct, sp * st, -cp];
    var ppu = Math.min(W / 302, H / 202) * cam.zoom, vw = W / ppu, vh = H / ppu;
    function pr(x, y, z) { return [K * (x * R[0] + y * R[1] + z * R[2]), K * (x * D[0] + y * D[1] + z * D[2])]; }
    var ce = pr(cam.x, cam.y, cam.z);
    return function (x, y, z) { var q = pr(x, y, z || 0); return [(q[0] - ce[0] + vw * 0.5) * ppu, (q[1] - ce[1] + vh * 0.5) * ppu]; };
  }
  pure.inRing = inRing; pure.hull = hull; pure.pocketProj = pocketProj;

  function pocketUnits(c, o) {
    var cfg = c.cfg, CELL = cfg.cell || 2, txt0 = o.dataText(), i0 = txt0.indexOf('const SCENE=') + 12, j0 = txt0.indexOf(';\nconst CITY=');
    if (i0 < 12 || j0 < 0) throw new Error('no SCENE in the page');
    var json0 = txt0.slice(i0, j0), scene0 = JSON.parse(json0), pre = txt0.slice(0, i0), post = txt0.slice(j0), built = json0, timer = 0, seq = {};
    var names = { barn: ['谷仓', 1], farm: ['农舍', 2] }, streets = [];
    ['roads', 'paths', 'walk'].forEach(function (k) { (scene0[k] || []).forEach(function (rs) { ((rs && rs[0]) || []).forEach(function (q) { streets.push(q); }); }); });
    c.hasEdit = true; c.cell = CELL;
    scene0.buildings.forEach(function (b, bi) {
      var xs = b.ring.map(function (q) { return q[0]; }), ys = b.ring.map(function (q) { return q[1]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
      var cm = [(x0 + x1) / 2, (y0 + y1) / 2], k = names[b.type] || ['木屋', 2], n = (seq[k[0]] = (seq[k[0]] || 0) + 1);
      var sides = [[cm[0], y0 + 0.6], [cm[0], y1 - 0.6], [x0 + 0.6, cm[1]], [x1 - 0.6, cm[1]]], best = sides[1], bd = 1e12;   // the door: the side that looks at the nearest street
      sides.forEach(function (d) { streets.forEach(function (q) { var e = Math.hypot(q[0] - d[0], q[1] - d[1]); if (e < bd) { bd = e; best = d; } }); });
      var u = { id: b.id, name: k[0] + ' ' + n, o: { minX: x0 / CELL, maxX: x1 / CELL, minZ: y0 / CELL, maxZ: y1 / CELL }, floorY: 0, ceil: k[1] * cfg.floorH, movable: !b.cut, rotatable: !b.cut, claim: [], objs: [], inters: [], gone: false, s: null,
        cm: cm, ring: b.ring, bi: bi, door0: best, floors: k[1], obb: b.obb || null };
      u.reg = function () {
        var bb = boxAfter(u.o, u.s || NO), d = u.gone ? null : tf(u, u.door0[0], u.door0[1], u.s || NO);
        return recOf({ id: u.id, name: u.name, minX: bb.minX, maxX: bb.maxX, minZ: bb.minZ, maxZ: bb.maxZ, floorY: 0, ceilingY: u.ceil, door: d ? [d[0] / CELL, 0, d[1] / CELL] : null, movable: u.movable }, c.ox || 0, c.oz || 0, { kind: 'house', floorH: cfg.floorH });
      };
      u.check = function (nb) {
        var h = ((scene0.meta && scene0.meta.half) || 125) - 10;
        if (Math.abs(nb.minX * CELL) > h || Math.abs(nb.maxX * CELL) > h || Math.abs(nb.minZ * CELL) > h || Math.abs(nb.maxZ * CELL) > h) return '到边了';
        var mx = (nb.minX + nb.maxX) / 2 * CELL, my = (nb.minZ + nb.maxZ) / 2 * CELL, pts = [[nb.minX * CELL, nb.minZ * CELL], [nb.maxX * CELL, nb.minZ * CELL], [nb.minX * CELL, nb.maxZ * CELL], [nb.maxX * CELL, nb.maxZ * CELL], [mx, my]];
        for (var a = 0; a < pts.length; a++) for (var w = 0; w < (scene0.water || []).length; w++) { var rs = scene0.water[w]; if (inRing(pts[a], rs[0]) && !rs.slice(1).some(function (hh) { return inRing(pts[a], hh); })) return '那里是水'; }
        return null;
      };
      c.units.push(u);
    });
    function tf(u, x, y, s) { var r = rot(x - u.cm[0], y - u.cm[1], s.rot); return [u.cm[0] + r[0] + (s.dx | 0) * CELL, u.cm[1] + r[1] + (s.dz | 0) * CELL]; }
    function ringOf(u) { var s = u.s || NO; return u.ring.map(function (q) { return tf(u, q[0], q[1], s); }); }
    function r2(v) { return Math.round(v * 100) / 100; }
    function apply(m) {
      var sc = JSON.parse(json0), any = false, rings = [], list = [];
      c.units.forEach(function (u) { var s = m[u.id] || NO; u.s = s.gone || s.dx || s.dz || s.rot ? s : null; u.gone = !!s.gone; });
      c.units.forEach(function (u) {
        var b = sc.buildings[u.bi]; if (u.gone) { any = true; return; }
        if (u.s) {
          any = true; var s = u.s; b.ring = ringOf(u).map(function (q) { return [r2(q[0]), r2(q[1])]; });
          if (b.obb) { var c2 = tf(u, b.obb.c[0], b.obb.c[1], s), ax = rot(b.obb.ax[0], b.obb.ax[1], s.rot); b.obb.c = [r2(c2[0]), r2(c2[1])]; b.obb.ax = [r2(ax[0]), r2(ax[1])]; }
        }
        list.push(b); rings.push(b.ring);
      });
      sc.buildings = list;
      if (any) {   // nothing grows or stands under a house
        var under = function (x, y) { for (var i = 0; i < rings.length; i++) if (inRing([x, y], rings[i])) return true; return false; };
        sc.trees = (sc.trees || []).filter(function (t) { return !under(t[0], t[1]); });
        sc.furniture = (sc.furniture || []).filter(function (f) { return !under(f.x, f.y); });
      }
      var text = JSON.stringify(sc); if (!any) text = json0;
      if (text === built) return;
      built = text; if (timer) clearTimeout(timer);
      timer = setTimeout(function () { timer = 0; o.rebuild(pre + built + post); }, 350);   // a run of clicks is one redraw
    }
    c.apply = function (m) { apply(m); c.sync(); };   // the registry (list, door, HUD map) follows the moved buildings at once; the drawing follows after the debounce
    c.playerPos = function () { var g = o.view(); return { x: g.x / CELL, y: 0, z: g.y / CELL }; };
    c.enter = function (u) {
      var cc = tf(u, u.cm[0], u.cm[1], u.s || NO);
      o.go({ x: cc[0], y: cc[1], z: 0, yaw: -52, pitch: 28, zoom: o.iso().zoom * 3.4 }); chime();
      plan(c, u, ringOf(u), tf(u, u.door0[0], u.door0[1], u.s || NO));
    };
    c.teleport = function (v) { o.go({ x: (v.t[0] - c.ox) * CELL, y: (v.t[2] - c.oz) * CELL, z: 0, yaw: -52, pitch: 28, zoom: o.iso().zoom * 3.4 }); };
    var stamps = [];
    root.__mnFrame = function () { var t = (root.performance || Date).now(); stamps.push(t); if (stamps.length > 8) stamps.shift(); };
    c.pocketGfx = {
      ratio: function () { return root.__mnDpr || o.dpr(); },
      setRatio: function (r) { root.__mnDpr = r; o.redraw(); },
      calls: function () { return o.threads(); },
      fog: function () { return ''; },
      fps: function () {   // frames the workers deliver, as a share of the pace asked for (30 a second, 20 on a phone), scaled to 60; idle is fine
        var t = (root.performance || Date).now(); if (stamps.length < 4 || t - stamps[stamps.length - 1] > 1500) return 60;
        var dt = (stamps[stamps.length - 1] - stamps[0]) / (stamps.length - 1); return Math.min(60, 1000 / Math.max(1, dt) / (o.phone() ? 20 : 30) * 60);
      },
      dom: o.canvas
    };
    c.timeLabel = function () { return o.seasonLabel(); };
    var ov = null;
    function layer() {   // the page's overlay: the selected outline and the pinned cards
      if (ov || typeof document === 'undefined') return ov;
      try {
        var el = document.createElement('div'); el.id = 'mn-pocket-ov'; el.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:hidden;z-index:6';
        el.innerHTML = '<canvas style="position:absolute;left:0;top:0"></canvas><div data-cards></div>';
        (o.stage.parentElement && getComputedStyle(o.stage).position === 'static' ? o.stage.parentElement : o.stage).appendChild(el); ov = el;
      } catch (e) { ov = null; }
      return ov;
    }
    var selId = null, items = [], lastKey = '', cardsEl = {};
    function draw() {
      requestAnimationFrame(draw);
      if (!ov || document.hidden) return;
      var cv = ov.querySelector('canvas'), r = o.canvas.getBoundingClientRect(), orc = ov.getBoundingClientRect(), W = Math.round(r.width), H = Math.round(r.height);
      var cam = o.view(), key = [W, H, r.left - orc.left, r.top - orc.top, cam.yaw, cam.pitch, cam.zoom, cam.x, cam.y, selId, c.units.map(function (u) { return u.s ? u.s.dx + ',' + u.s.dz + ',' + u.s.rot + (u.gone ? 'x' : '') : ''; }).join(';'), items.length].join('|');
      if (key === lastKey) return; lastKey = key;
      var dx = r.left - orc.left, dy = r.top - orc.top, pj = pocketProj(cam, W, H);
      if (cv.width !== W * 2 || cv.height !== H * 2) { cv.width = W * 2; cv.height = H * 2; }
      cv.style.left = dx + 'px'; cv.style.top = dy + 'px'; cv.style.width = W + 'px'; cv.style.height = H + 'px';
      var g = cv.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, W, H);
      var u = selId && unitById(selId);
      if (u && !u.gone) {
        var ring = ringOf(u); g.lineWidth = 2.5; g.strokeStyle = '#ffd34d'; g.fillStyle = 'rgba(255,211,77,.16)';
        [0, 6].forEach(function (z) { g.beginPath(); ring.forEach(function (q, i) { var p = pj(q[0], q[1], z); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); if (!z) g.fill(); g.stroke(); });
        ring.forEach(function (q) { var a = pj(q[0], q[1], 0), b = pj(q[0], q[1], 6); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); });
      }
      var el = ov.querySelector('[data-cards]');
      items.forEach(function (it) {
        var d = cardsEl[it.id]; if (!d) return;
        var p = pj((it.x - c.ox) * CELL, (it.z - c.oz) * CELL, 3.2); d.style.transform = 'translate(' + Math.round(p[0] + dx - 60) + 'px,' + Math.round(p[1] + dy - 62) + 'px)';
      });
    }
    function unitById(id) { return c.units.filter(function (u) { return u.id === id; })[0]; }
    c.mark = function (b) { selId = b && !b.gone ? b.id : null; layer(); lastKey = ''; };
    function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }
    c.pocketApi = {   // the exhibition: a card pinned beside each building that has one
      show: function (list) {
        layer(); var el = ov && ov.querySelector('[data-cards]'); if (!el) return; items = list; var live = {};
        list.forEach(function (it) {
          live[it.id] = 1; var d = cardsEl[it.id], cd = it.card;
          if (!d) { d = cardsEl[it.id] = document.createElement('div'); d.style.cssText = 'position:absolute;left:0;top:0;width:120px;background:#fbfaf7;border-radius:6px;box-shadow:0 2px 8px rgba(0,0,0,.35);overflow:hidden;font:12px/1.35 system-ui,sans-serif;color:#1d2433'; el.appendChild(d); }
          var h = '<div style="background:' + esc(cd.color) + ';color:#fff;padding:2px 6px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(cd.list.slice(0, 12)) + '</div><div style="padding:4px 6px"><b>' + esc(cd.title.slice(0, 14)) + '</b><div style="color:#4a5568">' + esc(cd.text.slice(0, 36)) + '</div></div>';
          if (d.__h !== h) { d.innerHTML = h; d.__h = h; }
        });
        Object.keys(cardsEl).forEach(function (id) { if (!live[id]) { cardsEl[id].remove(); delete cardsEl[id]; } });
        lastKey = '';
      }
    };
    if (typeof document !== 'undefined') { layer(); requestAnimationFrame(draw); }
    c.pickAt = function (cx, cy) {
      var r = o.canvas.getBoundingClientRect(), pj = pocketProj(o.view(), r.width, r.height), p = [cx - r.left, cy - r.top], best = null, ba = 1e12;
      c.units.forEach(function (u) {
        if (u.gone) return; var ring = ringOf(u), pts = [];
        ring.forEach(function (q) { pts.push(pj(q[0], q[1], 0)); pts.push(pj(q[0], q[1], 7)); });
        var h = hull(pts); if (!inRing(p, h)) return;
        var a = 0; h.forEach(function (q, i) { var n = h[(i + 1) % h.length]; a += q[0] * n[1] - n[0] * q[1]; }); a = Math.abs(a) / 2;
        if (a < ba) { ba = a; best = u.id; }
      });
      return best;
    };
  }

  function plan(c, u, ring, door) {   // enter: the floor plan card of the building (its footprint, the door, floors, size)
    if (typeof document === 'undefined' || !document.body) return;
    var d = document.getElementById('mn-room'); if (d) d.remove();
    d = document.createElement('div'); d.id = 'mn-room'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', u.name);
    d.style.cssText = 'position:fixed;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:61;width:min(260px,70vw);background:rgba(251,250,247,.96);color:#1d2433;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.4);font:13px/1.45 system-ui,sans-serif;padding:10px 12px';
    var L = u.obb ? Math.round(u.obb.L) : 0, Wd = u.obb ? Math.round(u.obb.W) : 0;
    d.innerHTML = '<b>' + u.name + '</b> · ' + u.floors + ' 层' + (L ? ' · ' + L + ' × ' + Wd + ' 米' : '') + '<button type="button" aria-label="离开" style="float:right;border:0;background:none;font-size:18px;line-height:1;cursor:pointer">×</button><canvas width="480" height="320" style="width:100%;margin-top:6px;border-radius:8px;background:#efe6d2"></canvas><div style="color:#4a5568">平面图 · 黄点是门 · 拖动画面看它在谷里的位置</div>';
    var cv = d.querySelector('canvas'), g = cv.getContext('2d'), xs = ring.map(function (q) { return q[0]; }), ys = ring.map(function (q) { return q[1]; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), k = Math.min(420 / Math.max(1, x1 - x0), 260 / Math.max(1, y1 - y0)), ox = (480 - (x1 - x0) * k) / 2, oy = (320 - (y1 - y0) * k) / 2;
    function P(q) { return [ox + (q[0] - x0) * k, oy + (q[1] - y0) * k]; }
    g.beginPath(); ring.forEach(function (q, i) { var p = P(q); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); g.fillStyle = '#fbf5e6'; g.fill(); g.lineWidth = 8; g.strokeStyle = '#7a4e34'; g.stroke();
    if (u.floors > 1) { var m0 = P([(x0 + x1) / 2, y0]), m1 = P([(x0 + x1) / 2, y1]); g.lineWidth = 3; g.strokeStyle = '#b79a7d'; g.beginPath(); g.moveTo(m0[0], m0[1]); g.lineTo(m1[0], m1[1]); g.stroke(); }
    var dp = P(door); g.fillStyle = '#f5b800'; g.beginPath(); g.arc(dp[0], dp[1], 11, 0, 6.3); g.fill(); g.lineWidth = 3; g.strokeStyle = '#231e16'; g.stroke();
    d.querySelector('button').onclick = function () { d.remove(); };
    document.body.appendChild(d); setTimeout(function () { if (d.parentNode) d.remove(); }, 20000);
  }

  /* ---------------------------------------------------------------- the editor (MinestWorldBld, as voxel-shell/buildings.js) */
  function key() { return 'minest.world.' + (ctx ? ctx.id : TAG) + '.bld.v1'; }
  function storage() { try { return root.localStorage || null; } catch (e) { return null; } }
  function save() { var ls = storage(); try { if (ls) ls.setItem(key(), JSON.stringify({ v: 1, m: rec.m, n: rec.n, stash: stash })); } catch (e) {} }
  function load() {
    var ls = storage(), t = null; try { t = ls && ls.getItem(key()); } catch (e) {}
    rec = { m: {}, n: 0 }; stash = null; if (!t) return;
    try { var d = JSON.parse(t); rec = norm(d); stash = d.stash ? norm(d.stash) : null; } catch (e) { rec = { m: {}, n: 0 }; }
  }
  function unitOf(id) { return ctx && ctx.units.filter(function (u) { return u.id === id; })[0] || null; }
  function find(id) { var w = ctx && ctx.world2; return (w && w.buildings.filter(function (b) { return b.id === id; })[0]) || null; }
  function say(t) { msg = t || ''; paint(); }
  function applyRec() { if (ctx && ctx.apply) ctx.apply(rec.m); }
  function validate(r, id) {
    var u = unitOf(id), s = r.m[id], cfg = ctx.cfg; if (!u || !s || s.gone) return true;
    var n = boxAfter(u.o, s), reach = cfg.reach || 8;
    if (Math.abs(s.dx) > reach || Math.abs(s.dz) > reach) return '离原位最多 ' + reach + ' 格';
    if (cfg.edgeX && (Math.abs(n.minX) > cfg.edgeX || Math.abs(n.maxX) > cfg.edgeX || Math.abs(n.minZ) > cfg.edgeZ || Math.abs(n.maxZ) > cfg.edgeZ)) return '到边了';
    if (!bankOk(u.o, n, cfg)) return '那里是水';
    if (u.check) { var why = u.check(n, s); if (why) return why; }
    for (var i = 0; i < ctx.units.length; i++) {
      var v = ctx.units[i]; if (v === u || (r.m[v.id] && r.m[v.id].gone)) continue;
      var q = boxAfter(v.o, r.m[v.id] || {});
      var gap = cfg.gap == null ? 1 : cfg.gap;
      if (n.minX <= q.maxX + gap && n.maxX >= q.minX - gap && n.minZ <= q.maxZ + gap && n.maxZ >= q.minZ - gap) return '和别的建筑太近';
    }
    return true;
  }
  function commit(mut, id, ok) {
    if (!ctx || !ctx.hasEdit) { say('这个世界的建筑不能编辑'); return false; }
    var before = JSON.stringify({ m: rec.m, n: rec.n }), next = norm(rec); mut(next); next = norm(next);
    if (JSON.stringify({ m: next.m, n: next.n }) === before) { say('没有变化'); return false; }
    var why = id ? validate(next, id) : true;
    if (why !== true) { say('不能这样改：' + why); return false; }
    undo.push(before); if (undo.length > DEPTH) undo.shift(); redo.length = 0;
    next.n = (rec.n | 0) + 1; rec = next; applyRec(); save(); say(ok || '已修改 · 自动保存'); return true;
  }
  function entry(r, id) { return (r.m[id] = r.m[id] || { dx: 0, dz: 0, rot: 0 }); }
  function need() { var b = sel && find(sel); if (!b) { say('先点选一栋建筑'); return null; } return b; }
  function label(b) { return b ? b.name + ' · ' + b.id + (b.gone ? '（已删除）' : '') : '（没有选中）'; }
  var api = {
    select: function (id) { sel = id && find(id) ? id : null; paint(); return sel; },
    selected: function () { return sel; },
    list: function () { return ctx ? ctx.world2.buildings.filter(function (b) { return !b.gone; }) : []; },
    move: function (dx, dz) {
      var b = need(); if (!b) return false; var u = unitOf(b.id);
      if (!u.movable) { say('「' + b.name + '」是地标，不能移动'); return false; }
      if (u.gone) { say('先恢复这栋建筑'); return false; }
      return commit(function (r) { var s = entry(r, b.id); s.dx += dx; s.dz += dz; }, b.id, '「' + b.name + '」移动了一格');
    },
    rotate: function () {
      var b = need(); if (!b) return false; var u = unitOf(b.id);
      if (!u.movable || !u.rotatable) { say('「' + b.name + '」不能旋转'); return false; }
      if (u.gone) { say('先恢复这栋建筑'); return false; }
      return commit(function (r) { var s = entry(r, b.id); s.rot = ((s.rot | 0) + 1) & 3; }, b.id, '「' + b.name + '」旋转了 90°');
    },
    remove: function () {
      var b = need(); if (!b) return false; var u = unitOf(b.id);
      if (!u.movable) { say('「' + b.name + '」是地标，不能删除'); return false; }
      if (u.gone) { say('已经删除了 · 点「还原」可以恢复'); return false; }
      return commit(function (r) { entry(r, b.id).gone = 1; }, null, '已删除「' + b.name + '」 · ♻ 还原可以恢复');
    },
    restoreOne: function () {
      var b = need(); if (!b) return false; var s = rec.m[b.id];
      if (!s) { say('「' + b.name + '」没有修改'); return false; }
      if (s.gone) return commit(function (r) { delete r.m[b.id].gone; }, b.id, '已恢复「' + b.name + '」');
      return commit(function (r) { delete r.m[b.id]; }, null, '「' + b.name + '」回到原位');
    },
    undo: function () {
      if (!undo.length) { say('没有可撤销的操作'); return false; }
      redo.push(JSON.stringify({ m: rec.m, n: rec.n })); rec = norm(JSON.parse(undo.pop())); applyRec(); save(); say('已撤销'); return true;
    },
    redo: function () {
      if (!redo.length) { say('没有可重做的操作'); return false; }
      undo.push(JSON.stringify({ m: rec.m, n: rec.n })); rec = norm(JSON.parse(redo.pop())); applyRec(); save(); say('已重做'); return true;
    },
    reset: function () {
      if (!Object.keys(rec.m).length) { say('已经是原始场景'); return false; }
      var keep = norm(rec);
      if (!commit(function (r) { r.m = {}; }, null, '已重置为原始场景 · 点「恢复」找回之前的修改')) return false;
      stash = keep; save(); paint(); return true;
    },
    restore: function () {
      if (!stash) { say('没有可恢复的修改'); return false; }
      var back = stash;
      if (!commit(function (r) { r.m = JSON.parse(JSON.stringify(back.m)); }, null, '已恢复重置前的修改')) return false;
      stash = null; save(); paint(); return true;
    },
    state: function () { return JSON.parse(JSON.stringify({ m: rec.m, n: rec.n })); },
    canUndo: function () { return undo.length; }, canRedo: function () { return redo.length; }, hasStash: function () { return !!stash; },
    count: function () { return api.list().length; },
    message: function () { return msg; },
    bind: function (c) {   // a project is ready: replay what was saved
      ctx = c; undo = []; redo = []; sel = null; load();
      try { applyRec(); } catch (e) { rec = { m: {}, n: 0 }; try { applyRec(); } catch (x) {} }
      c.sync(); paint(); return api;
    },
    at: function (x, y, z) {
      var hit = null; if (!ctx) return null;
      ctx.world2.buildings.forEach(function (b) { if (b.gone || x < b.x0 || x > b.x1 + 1 || z < b.z0 || z > b.z1 + 1) return; if (!hit || (b.x1 - b.x0) * (b.z1 - b.z0) < (hit.x1 - hit.x0) * (hit.z1 - hit.z0)) hit = b; });
      return hit;
    },
    near: function (x, y, z, r) {   // the building whose door is nearest, within r blocks (the console's 🚪 prompt)
      var best = null, bd = r; if (!ctx) return null;
      ctx.world2.buildings.forEach(function (b) {
        if (b.gone || !b.enter || !b.door) return; var d = Math.hypot(x - (b.door[0] + 0.5), z - (b.door[2] + 0.5)); if (d < bd && Math.abs(y - (ctx.kind === 'voxel' || ctx.kind === 'blocks' ? b.door[1] : b.y)) < 6) { bd = d; best = b; }
      });
      return best;
    },
    enter: function (id) {
      var b = (id && find(id)) || (sel && find(sel)); if (!b || !ctx) { say('先选一栋建筑'); return false; }
      var u = unitOf(b.id); if (u.gone) { say('这栋建筑已删除'); return false; }
      ctx.enter(u); say('进入「' + b.name + '」'); return true;
    },
    pick: function (cx, cy) {   // a tap on the canvas: the nearest building box on the ray
      if (!ctx) return null;
      if (ctx.pickAt) return ctx.pickAt(cx, cy);   // a flat drawing: its own projection
      var cam = ctx.camera, cv = ctx.renderer.domElement, r = cv.getBoundingClientRect(); cam.updateMatrixWorld(true);
      var e = cam.matrixWorld.elements, nx = (cx - r.left) / r.width * 2 - 1, ny = -((cy - r.top) / r.height * 2 - 1), th = Math.tan((cam.fov || 50) * Math.PI / 360), px = nx * th * (cam.aspect || r.width / r.height), py = ny * th;
      var d = { x: e[0] * px + e[4] * py - e[8], y: e[1] * px + e[5] * py - e[9], z: e[2] * px + e[6] * py - e[10] }, L = Math.hypot(d.x, d.y, d.z); d.x /= L; d.y /= L; d.z /= L;
      var o = { x: e[12] + ctx.ox, y: e[13], z: e[14] + ctx.oz }, best = null, bt = 1e9;
      ctx.world2.buildings.forEach(function (b) {
        if (b.gone) return; var h = Math.max(4, b.floors * (ctx.cfg.floorH || 5) + 3), t = rayBox(o, d, { x0: b.x0, x1: b.x1 + 1, y0: b.y - 1, y1: b.y + h, z0: b.z0, z1: b.z1 + 1 });
        if (t >= 0 && t < bt) { bt = t; best = b.id; }
      });
      return best;
    },
    pure: pure,
    version: '75.1'
  };

  /* the 建筑 tool of the console */
  function $(s) { return pane && pane.querySelector(s); }
  function paint() {
    if (!pane) return;
    var b = sel && find(sel), has = !!b, u = b && unitOf(b.id), can = !!(u && u.movable && ctx.hasEdit);
    $('#oia-bld-sel').textContent = has ? label(b) + (b.floors ? ' · ' + b.floors + ' 层' : '') + (can ? '' : ' · 地标') : (ctx && !ctx.hasEdit ? '这个项目只有一座城堡，建筑不能编辑 · 可以「进入」' : '点选一栋建筑，或从下面的列表里选');
    $('#oia-bld-msg').textContent = msg;
    pane.querySelectorAll('[data-bld]').forEach(function (e) {
      var a = e.getAttribute('data-bld');
      if (a === 'undo') e.disabled = !undo.length; else if (a === 'redo') e.disabled = !redo.length; else if (a === 'restore') e.disabled = !stash; else if (a === 'reset') e.disabled = !Object.keys(rec.m).length;
      else if (a === 'enter') e.disabled = !(has && b.enter);
      else if (a === 'rotate') e.disabled = !(has && can && u.rotatable);
      else if (/^(move|remove)/.test(a)) e.disabled = !(has && can);
      else if (a === 'one') e.disabled = !has;
    });
    var list = $('#oia-bld-list'); if (list && ctx) {
      var p = ctx.player.pos, rows = ctx.world2.buildings.map(function (q) { return [Math.hypot((q.x0 + q.x1) / 2 - p.x, (q.z0 + q.z1) / 2 - p.z), q]; }).sort(function (a, c) { return a[0] - c[0]; }).slice(0, 10);
      var html = rows.map(function (r) { return '<button data-bld-pick="' + r[1].id + '"' + (r[1].id === sel ? ' class="on"' : '') + '>' + r[1].name + (r[1].gone ? ' ✕' : '') + '</button>'; }).join('');
      if (list.__html !== html) { list.innerHTML = html; list.__html = html; }
    }
    var n = $('#oia-bld-count'); if (n) n.textContent = api.count() + ' 栋建筑 · 修改自动保存';
    paintBox();
  }
  function paintBox() {
    if (ctx && ctx.mark) { ctx.mark(sel && find(sel)); return; }   // a flat drawing marks the building itself
    var Tt = root.THREE; if (!Tt || !ctx) return; var b = sel && find(sel);
    if (!b || b.gone) { if (hl) hl.visible = false; return; }
    if (!hl || hl.__ctx !== ctx) {
      hl = new Tt.Mesh(new Tt.BoxGeometry(1, 1, 1), new Tt.MeshBasicMaterial({ color: 0xffd34d, wireframe: true, depthTest: false, transparent: true }));
      hl.renderOrder = 999; hl.frustumCulled = false; hl.__ctx = ctx; ctx.group.add(hl);
    }
    var h = Math.max(4, b.floors * (ctx.cfg.floorH || 5) + 3);
    hl.visible = true; hl.scale.set(b.x1 - b.x0 + 3, h, b.z1 - b.z0 + 3); hl.position.set((b.x0 + b.x1 + 1) / 2, b.y + h / 2 - 1, (b.z0 + b.z1 + 1) / 2);
  }
  api.markup = function () {
    return '<h3>建筑</h3><p id="oia-bld-sel" role="status"></p>' +
      '<div class="camera-actions"><button data-bld="move:0:-1">▲ 北</button><button data-bld="move:0:1">▼ 南</button><button data-bld="move:-1:0">◀ 西</button><button data-bld="move:1:0">东 ▶</button><button data-bld="rotate">⟳ 旋转 90°</button><button data-bld="remove">🗑 删除</button><button data-bld="one">♻ 还原此栋</button><button data-bld="enter">🚪 进入</button></div>' +
      '<div class="camera-actions"><button data-bld="undo">↶ 撤销</button><button data-bld="redo">↷ 重做</button><button data-bld="reset">⟲ 重置场景</button><button data-bld="restore">⤾ 恢复修改</button></div>' +
      '<div id="oia-bld-list" class="o71-places"></div><p class="camera-help" id="oia-bld-msg"></p><p class="camera-help"><span id="oia-bld-count"></span></p>';
  };
  api.mount = function (el) {
    pane = el; if (!el.querySelector('#oia-bld-sel')) el.innerHTML = api.markup();
    if (!el.__bld) {
      el.__bld = 1;
      el.addEventListener('click', function (e) {
        var p = e.target.closest('[data-bld-pick]'); if (p) { e.stopPropagation(); api.select(p.getAttribute('data-bld-pick')); return; }
        var b = e.target.closest('[data-bld]'); if (!b || b.disabled) return; e.stopPropagation();
        var a = b.getAttribute('data-bld').split(':');
        if (a[0] === 'move') api.move(+a[1], +a[2]); else if (a[0] === 'one') api.restoreOne(); else if (api[a[0]]) api[a[0]]();
      });
    }
    paint();
  };
  api.wire = function () {   // taps on the world pick a building while the tool is open
    var cv = ctx && ctx.gfx.dom; if (!cv || cv.__bld) return; cv.__bld = 1; var down = null;
    cv.addEventListener('pointerdown', function (e) { down = [e.clientX, e.clientY, Date.now()]; });
    cv.addEventListener('pointerup', function (e) {
      if (!down || !(root.MinestOiaConsole && root.MinestOiaConsole.active() === 'bld')) return;
      var moved = Math.hypot(e.clientX - down[0], e.clientY - down[1]), dt = Date.now() - down[2]; down = null;
      if (moved > 6 || dt > 500) return;
      var id = api.pick(e.clientX, e.clientY); api.select(id); if (!id) say('没点到建筑');
    });
  };
  root.MinestWorldBld = api;

  /* ---------------------------------------------------------------- sound: a short chime at a door */
  var ac = null;
  function chime() {
    try {
      var AC = root.AudioContext || root.webkitAudioContext; if (!AC) return; ac = ac || new AC(); if (ac.state === 'suspended') ac.resume();
      var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = 'sine'; o.frequency.setValueAtTime(660, t); o.frequency.setValueAtTime(880, t + 0.09);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.08, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.32);
    } catch (e) {}
  }

  /* ---------------------------------------------------------------- the HUD: fps, draw calls, quality, minimap, time of day, fog */
  var hud = null, fps = 60, frames = 0, last = 0, slow = 0, fast = 0, qmode = 'auto', cap = 1;
  function qkey() { return 'minest.world.' + (ctx ? ctx.id : TAG) + '.quality'; }
  function setRatio(r) {
    if (!ctx) return;
    r = Math.max(0.75, Math.min(cap, r)); if (Math.abs(ctx.gfx.ratio() - r) < 0.01) return;
    ctx.gfx.setRatio(r);
  }
  function quality(mode) {
    qmode = /^(auto|smooth|sharp)$/.test(mode) ? mode : 'auto'; try { root.localStorage.setItem(qkey(), qmode); } catch (e) {}
    if (qmode === 'smooth') setRatio(0.75); else if (qmode === 'sharp') setRatio(cap); paintHud();
  }
  function timeOfDay() {   // which of the app's light presets is on
    var bs = document.querySelectorAll('#root button'), re = /晨曦|正午|晚霞|星夜|云雾|金辉|夕照|静谧/;
    for (var i = 0; i < bs.length; i++) { var t = (bs[i].textContent || '').trim(); if (re.test(t) && /bg-(amber|sky|emerald|indigo)-[45]00|bg-amber/.test(String(bs[i].className))) return t.replace(/\s*\(.*$/, '').slice(0, 8); }
    return '';
  }
  function paintHud() {
    if (!hud || !ctx) return;
    var wx = ctx.gfx.fog(), t = ctx.timeLabel ? ctx.timeLabel() : timeOfDay(), g = ctx.gfx;
    hud.querySelector('[data-hud="t"]').textContent = Math.round(g.fps ? g.fps() : fps) + ' fps · ' + g.calls() + (ctx.kind === 'pocket' ? ' 线程' : ' 绘制') + ' · ×' + g.ratio().toFixed(2) + (t ? ' · ' + t : '') + (wx ? ' · ' + wx : '');
    var q = hud.querySelector('[data-hud="q"]'); q.textContent = '画质：' + ({ auto: '自动', smooth: '流畅', sharp: '高清' }[qmode]);
    drawMap();
  }
  function drawMap() {
    var cv = hud && hud.querySelector('canvas'); if (!cv || !ctx) return; var g = cv.getContext('2d'), W = cv.width, H = cv.height, w2 = ctx.world2, bs = w2.buildings;
    var minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9; ctx.units.forEach(function (u) { minX = Math.min(minX, u.o.minX); maxX = Math.max(maxX, u.o.maxX); minZ = Math.min(minZ, u.o.minZ); maxZ = Math.max(maxZ, u.o.maxZ); });
    var pad = 6, sx = (W - pad * 2) / Math.max(1, maxX - minX), sz = (H - pad * 2) / Math.max(1, maxZ - minZ), s = Math.min(sx, sz);
    g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(14,20,30,.72)'; g.fillRect(0, 0, W, H);
    bs.forEach(function (b) { if (b.gone) return; g.fillStyle = b.enter ? '#f5c451' : '#8fb1d9'; g.fillRect(pad + (b.x0 - ctx.ox - minX) * s, pad + (b.z0 - ctx.oz - minZ) * s, Math.max(2, (b.x1 - b.x0 + 1) * s), Math.max(2, (b.z1 - b.z0 + 1) * s)); });
    var p = ctx.playerPos(); g.fillStyle = '#ff5a4d'; g.beginPath(); g.arc(pad + (p.x - minX) * s, pad + (p.z - minZ) * s, 3, 0, 6.3); g.fill();
  }
  function buildHud() {
    if (hud || typeof document === 'undefined' || !document.body) return;
    var st = document.createElement('style'); st.textContent = '#mn-hud{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:30;display:flex;flex-direction:column;gap:4px;font:600 11px/1.3 system-ui,sans-serif;color:#fff;pointer-events:none}#mn-hud canvas{width:112px;height:112px;border-radius:10px;border:1px solid rgba(255,255,255,.25)}#mn-hud [data-hud=t]{background:rgba(20,26,40,.72);padding:3px 8px;border-radius:8px;max-width:70vw}#mn-hud button{pointer-events:auto;align-self:flex-start;border:0;border-radius:8px;padding:3px 8px;background:rgba(20,26,40,.72);color:#fff;font:inherit}@media(max-width:640px){#mn-hud canvas{width:84px;height:84px}}';
    if (ctx && ctx.kind === 'pocket') st.textContent += '#mn-hud{left:auto;right:14px;bottom:auto;top:150px;align-items:flex-end}';   // the flat map keeps its legend at the bottom left
    document.head.appendChild(st);
    hud = document.createElement('div'); hud.id = 'mn-hud'; hud.setAttribute('aria-label', 'HUD');
    hud.innerHTML = '<canvas id="mn-minimap" width="224" height="224" aria-label="minimap"></canvas><span data-hud="t"></span><button type="button" data-hud="q"></button>';
    hud.querySelector('[data-hud="q"]').onclick = function () { quality({ auto: 'smooth', smooth: 'sharp', sharp: 'auto' }[qmode]); };
    document.body.appendChild(hud);
    function tick(now) {
      requestAnimationFrame(tick); frames++;
      if (now - last >= 1000) {
        fps = frames * 1000 / (now - last); frames = 0; last = now;
        if (qmode === 'auto' && ctx && !document.hidden) {   // slow for 3 s: a step down; fast for 8 s: a step up (never above the cap, never below 0.75)
          var cur = ctx.gfx.ratio(), cf = ctx.gfx.fps ? ctx.gfx.fps() : fps; if (cf < 20) { slow++; fast = 0; } else if (cf > 52) { fast++; slow = 0; } else { slow = fast = 0; }
          if (slow >= 3) { setRatio(cur - 0.25); slow = 0; } else if (fast >= 8) { setRatio(cur + 0.25); fast = 0; }
        }
      }
    }
    requestAnimationFrame(tick);
    setInterval(function () { if (!document.hidden && !root.__voxelPaused) paintHud(); }, 500);
  }

  /* ---------------------------------------------------------------- the hook and the engine object the shared modules bind to */
  var pending = null;
  root.__mnHook = {
    scene: function (o) {
      try { var c = makeCtx(o); c.sync(); pending = c; tryBind(); } catch (e) { if (root.console) console.warn('minest closed hook', e); }
      if (root.MinestClosedLook && c) c.look = root.MinestClosedLook.apply(c, o);   // 77 · visual v2 (closed-look.js)
    },
    current: function () { return ctx; }
  };
  function tryBind() {
    var E = root.__voxel, c = pending; if (!c || !E || !root.__voxelProxy) return false;
    pending = null; ctx = c; if (c.scene) harvest(c);
    cap = Math.min(c.gfx.ratio() || 1, (root.__voxelPerf && root.__voxelPerf.ratio) || 2);
    E.world = c.world2; E.scene = c.group || {}; E.camera = c.camera; E.canvas = c.gfx.dom; E.markDirty = function () {}; E.pocket = c.pocketApi || null;
    try { Object.defineProperty(E, 'player', { configurable: true, get: function () { return c.player; } }); } catch (e) {}
    E.teleport = function (v) {   // { p: [x, y, z], t: [x, y, z] } in registry coordinates, the bird's-eye camera over it (the tour)
      var go = function () {
        if (!ctx || ctx !== c) return;
        c.camera.position.set(v.p[0] - c.ox, v.p[1], v.p[2] - c.oz);
        if (c.controls) { c.controls.target.set(v.t[0] - c.ox, v.t[1], v.t[2] - c.oz); c.controls.update(); } else c.camera.lookAt(v.t[0] - c.ox, v.t[1], v.t[2] - c.oz);
      };
      var P = root.__voxelProxy; if (E.S && E.S.mode !== 'view' && P) { P.overview(); setTimeout(go, 220); } else go();
    };
    if (c.teleport) E.teleport = function (v) { if (ctx === c) c.teleport(v); };   // a world with its own camera: a block world's player, a flat drawing's view
    E.setMode = function (m) { var P = root.__voxelProxy; if (P) P.setMode(m === 'fly' ? 'fly' : 'walk'); };
    E.interact = function () { var b = api.near(c.player.pos.x, c.player.pos.y, c.player.pos.z, 6); if (b) api.enter(b.id); };
    if (root.MinestWorldExhibit) root.MinestWorldExhibit.bind(E, c.id);
    if (root.MinestWorldTour) root.MinestWorldTour.bind(E);
    api.bind(c); api.wire();
    var q = null; try { q = root.localStorage.getItem(qkey()); } catch (e) {}
    buildHud(); quality(q || 'auto');
    return true;
  }
  setInterval(function () { if (pending) tryBind(); }, 250);

  root.MinestClosed = { pure: pure, current: function () { return ctx; }, quality: quality, enter: api.enter, version: '75.1' };
  if (typeof module === 'object' && module.exports) module.exports = root.MinestClosed;
})();
