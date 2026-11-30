/* Philosophers' Island · Quest — the open world (window.PIWorldGame). Played on the island itself, not in a panel:
     · who you are    a name, a look for your figure and what you like; the island's people offer quests to match
     · materials      eight kinds of thought material lie near the halls they belong to; walk over one to pick it up
     · building       choose a blueprint, then put materials into its parts in the world, in front of you. Every part
                      needs one kind for a reason; test it — a wrong part falls out and says why. What you build IS a
                      tool of the Thought Toolbox, and it carries a concept and a line of your own
     · wisps          muddled sayings drift near the halls. Each gives way to one of your tools, by choosing among the
                      things that float round it. A cleared wisp becomes a crystal and drops materials
     · quests         offered by the philosophers or set by you: gather, build, inscribe, clear, talk; tracked on screen
   Kept in minest.pi.world.v1; every mistake, tool use and concept also goes to the learner's record (quest-core.js). */
(function (root) {
  'use strict';
  var P = root.PIQuest, WD = root.PIWorldData; if (!P || !WD || root.PIWorldGame) return;
  var Q = P.Q, D = P.D, el = P.el, btn = P.btn, add = P.add, say = P.say, V = null, T = null;
  var KEY = 'minest.pi.world.v1', W, ui = {}, spawns = [], wisps = [], made = [], fx = [], B = null, A = null, near = null, pending = null, asked = false;
  var ROBES = [0x2f6fb3, 0xb8493c, 0x2e7d5b, 0x7c3aed, 0xd97706, 0x334155], HAIRS = [0x4a3524, 0x18181b, 0xd4a24c, 0x9ca3af, 0x7c2d12], SKINS = [0xf0c8a0, 0xd9a577, 0xa9744f, 0x6b4630];
  function load() { try { W = JSON.parse(root.localStorage.getItem(KEY) || 'null'); } catch (e) { W = null; } if (!W || W.v !== 1) W = { v: 1, me: null, mats: {}, made: [], quests: [], active: null, picked: {}, solved: {}, seq: 0 }; }
  function save() { try { root.localStorage.setItem(KEY, JSON.stringify(W)); } catch (e) {} hud(); }
  function have(k) { return W.mats[k] || 0; }
  function hex(n) { return '#' + ('000000' + n.toString(16)).slice(-6); }
  function now() { return Date.now(); }
  function ground(x, z) { var w = V.world, ix = Math.max(0, Math.min(w.W - 1, Math.floor(x))), iz = Math.max(0, Math.min(w.D - 1, Math.floor(z))); return w.hm[ix + w.W * iz]; }
  /* open ground a person can stand on: above the water, outside every building, nothing solid at foot or head height
     (so never inside a trunk, a wall or a hedge) and not pressed against something on two sides */
  function open1(ix, iz) { var w = V.world; if (ix < 1 || iz < 1 || ix >= w.W - 1 || iz >= w.D - 1) return false; var i = ix + w.W * iz, h = w.hm[i]; return h > w.WATER_Y + 1.4 && !w.occ[i] && w.get(ix, h - 1, iz) !== 0 && w.get(ix, h, iz) === 0 && w.get(ix, h + 1, iz) === 0; }
  function dry(x, z) { var ix = Math.floor(x), iz = Math.floor(z); if (!open1(ix, iz)) return false; var n = 0, h = ground(x, z); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { if (open1(ix + d[0], iz + d[1]) && Math.abs(ground(ix + d[0], iz + d[1]) - h) <= 1) n++; }); return n >= 3; }
  function paved(x, z) { var w = V.world; return !!w.pathM[Math.floor(x) + w.W * Math.floor(z)]; }
  function phil(id) { return (V.world.PHILOSOPHERS || []).filter(function (p) { return p.id === id; })[0] || null; }
  function door(id) { var p = phil(id); if (!p) return null; return { x: p.x + 0.5, z: p.z + Math.floor((p.d || 14) / 2) + 3.5 }; }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  /* a place near (cx, cz): on a path or a paved court first, else any open ground; at about the same height, in the middle of its cell */
  function spot(cx, cz, seed, r0, r1) { var r = rng(seed), h0 = ground(cx, cz), alt = null;
    for (var i = 0; i < 60; i++) { var a = (r() - 0.5) * 2.6, d = r0 + r() * (r1 - r0), x = Math.floor(cx + Math.sin(a) * d) + 0.5, z = Math.floor(cz + Math.cos(a) * d) + 0.5; if (!dry(x, z) || Math.abs(ground(x, z) - h0) > 2) continue; if (taken[x + ',' + z]) continue; if (paved(x, z)) { taken[x + ',' + z] = 1; return [x, ground(x, z), z]; } if (!alt) alt = [x, ground(x, z), z]; }
    if (alt) taken[alt[0] + ',' + alt[2]] = 1; return alt; }
  var taken = {};
  function go(x, y, z, dz) { V.teleport({ mode: 'walk', p: [x, y, z + (dz || 3.2)], t: [x, y + 0.9, z] }); }
  function toast(t) { P.toast(t); }

  // ------------------------------------------------------------------ text in the world
  function label(text, o) {
    o = o || {}; var c = document.createElement('canvas'), x = c.getContext('2d'), fs = o.fs || 30, font = '600 ' + fs + 'px -apple-system,"PingFang SC","Noto Sans SC",sans-serif', maxW = o.w || 420;
    x.font = font; var lines = [], cur = ''; for (var i = 0; i < text.length; i++) { var t2 = cur + text[i]; if (x.measureText(t2).width > maxW && cur) { lines.push(cur); cur = text[i]; } else cur = t2; } lines.push(cur); if (lines.length > 3) { lines = lines.slice(0, 3); lines[2] = lines[2].slice(0, -1) + '…'; }
    var w = 0; lines.forEach(function (l) { w = Math.max(w, x.measureText(l).width); }); c.width = Math.ceil(w + 40); c.height = lines.length * (fs + 10) + 22; x = c.getContext('2d');
    x.fillStyle = o.bg || 'rgba(18,24,20,.86)'; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = o.bd || 'rgba(243,236,214,.7)'; x.lineWidth = 4; x.strokeRect(2, 2, c.width - 4, c.height - 4);
    x.font = font; x.fillStyle = o.fg || '#f3ecd6'; x.textBaseline = 'top'; x.textAlign = 'center'; lines.forEach(function (l, k) { x.fillText(l, c.width / 2, 12 + k * (fs + 10)); });
    var sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthTest: o.depth !== false })), h = (o.u || 0.34) * c.height / (fs + 10); sp.scale.set(c.width / c.height * h, h, 1); return sp;
  }
  function burst(x, y, z, color, n) { for (var i = 0; i < (n || 14); i++) { var m = new T.Mesh(new T.BoxGeometry(0.07, 0.07, 0.07), new T.MeshBasicMaterial({ color: color || 0xe9c46a, transparent: true })); m.position.set(x, y, z); V.scene.add(m); fx.push({ m: m, vx: (Math.random() - 0.5) * 2.4, vy: 1.6 + Math.random() * 2, vz: (Math.random() - 0.5) * 2.4, life: 1.1 }); } }

  // ------------------------------------------------------------------ materials lying about
  var GEO = null;
  function geo(shape) { if (!GEO) GEO = { tetra: new T.TetrahedronGeometry(0.3), sphere: new T.SphereGeometry(0.24, 14, 10), dodeca: new T.DodecahedronGeometry(0.26), cone: new T.ConeGeometry(0.2, 0.44, 8), box: new T.BoxGeometry(0.4, 0.26, 0.3), octa: new T.OctahedronGeometry(0.29), torus: new T.TorusGeometry(0.2, 0.08, 8, 16), icosa: new T.IcosahedronGeometry(0.27) }; return GEO[shape]; }
  function addSpawn(k, pos, id) { if (!pos) return; var mt = WD.mat(k), m = new T.Mesh(geo(mt.shape), new T.MeshLambertMaterial({ color: mt.color, emissive: mt.color, emissiveIntensity: 0.4 })); m.position.set(pos[0], pos[1] + 0.6, pos[2]); V.scene.add(m); spawns.push({ id: id, k: k, x: pos[0], y: pos[1], z: pos[2], m: m, ph: spawns.length }); }
  function buildSpawns() {
    WD.MATS.forEach(function (mt, mi) { mt.halls.forEach(function (h, hi) { var d = door(h); if (!d) return; for (var j = 0; j < 3; j++) addSpawn(mt.id, spot(d.x, d.z, mi * 1000 + hi * 37 + j * 7 + 11, 2.5, 9), mt.id + ':' + h + ':' + j); }); });
    WD.EXTRA.forEach(function (e, i) { for (var j = 0; j < 2; j++) addSpawn(e[0], spot(e[1], e[2], 9000 + i * 13 + j, 0.5, 4), e[0] + ':x' + i + ':' + j); });
  }
  function gain(k, n, why) { W.mats[k] = have(k) + (n || 1); var mt = WD.mat(k); pop('+' + (n || 1) + ' ' + mt.name + (why ? ' · ' + why : ''), mt.color); }
  function pop(text, color) { var d = el('div', 'piw-pop', text); if (color != null) d.style.borderColor = hex(color); ui.pops.appendChild(d); setTimeout(function () { d.classList.add('out'); }, 1500); setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 2100); }

  // ------------------------------------------------------------------ a thing built from a blueprint
  var WOOD = 0x8a6238, PI = Math.PI;
  /* how each part looks (in the order of the blueprint's slots), and what else the finished thing has.
     [kind, numbers…, { rot, sc, glass, glow, at }]: cyl rTop rBot h · sph r · cone r h · tor R tube arc · box w h d */
  var LOOK = {
    lantern: { parts: [['cyl', 0.06, 0.07, 0.9], ['sph', 0.16, { glow: 1 }], ['cone', 0.4, 0.26]], extra: [['cyl', 0.3, 0.3, 0.05, { at: [0, 0.9, 0] }], ['cyl', 0.22, 0.26, 0.08, { at: [0, 0.04, 0] }], ['cyl', 0.015, 0.015, 0.34, { at: [0.24, 1.08, 0.24] }], ['cyl', 0.015, 0.015, 0.34, { at: [-0.24, 1.08, 0.24] }], ['cyl', 0.015, 0.015, 0.34, { at: [0.24, 1.08, -0.24] }], ['cyl', 0.015, 0.015, 0.34, { at: [-0.24, 1.08, -0.24] }]] },
    lens: { parts: [['cyl', 0.05, 0.06, 0.6], ['tor', 0.36, 0.05, 2 * PI], ['cyl', 0.32, 0.32, 0.05, { rot: [PI / 2, 0, 0], glass: 1 }]], extra: [['cyl', 0.16, 0.2, 0.06, { at: [0, 0.03, 0] }]] },
    hammer: { parts: [['cyl', 0.05, 0.06, 0.9], ['cyl', 0.17, 0.17, 0.62, { rot: [0, 0, PI / 2] }]], extra: [['cyl', 0.2, 0.24, 0.07, { at: [0, 0.035, 0] }], ['cyl', 0.19, 0.19, 0.04, { at: [0.3, 1.02, 0], rot: [0, 0, PI / 2] }], ['cyl', 0.19, 0.19, 0.04, { at: [-0.3, 1.02, 0], rot: [0, 0, PI / 2] }]] },
    bridge: { parts: [['cyl', 0.2, 0.26, 0.6, { sc: [1, 1, 1.5] }], ['cyl', 0.2, 0.26, 0.6, { sc: [1, 1, 1.5] }], ['box', 1.86, 0.12, 0.56]], extra: [['box', 1.7, 0.04, 0.04, { at: [0, 0.98, 0.26] }], ['box', 1.7, 0.04, 0.04, { at: [0, 0.98, -0.26] }], ['cyl', 0.02, 0.02, 0.3, { at: [-0.62, 0.84, 0.26] }], ['cyl', 0.02, 0.02, 0.3, { at: [0.62, 0.84, 0.26] }], ['cyl', 0.02, 0.02, 0.3, { at: [-0.62, 0.84, -0.26] }], ['cyl', 0.02, 0.02, 0.3, { at: [0.62, 0.84, -0.26] }]] },
    ladder: { parts: [['cyl', 0.035, 0.035, 0.62, { rot: [0, 0, PI / 2] }], ['cyl', 0.035, 0.035, 0.62, { rot: [0, 0, PI / 2] }], ['cyl', 0.035, 0.035, 0.62, { rot: [0, 0, PI / 2] }], ['box', 0.72, 0.2, 0.05]], extra: [['cyl', 0.04, 0.05, 1.5, { at: [-0.34, 0.75, 0] }], ['cyl', 0.04, 0.05, 1.5, { at: [0.34, 0.75, 0] }]] },
    urn: { parts: [['cyl', 0.2, 0.28, 0.15], ['sph', 0.34, { sc: [1, 0.8, 1] }], ['tor', 0.4, 0.04, 2 * PI, { rot: [PI / 2, 0, 0] }], ['cyl', 0.24, 0.16, 0.16]], extra: [] },
    arch: { parts: [['cyl', 0.13, 0.15, 1.0], ['cyl', 0.13, 0.15, 1.0], ['tor', 0.56, 0.13, PI, { at: [0, -0.13, 0] }]], extra: [['cyl', 0.2, 0.2, 0.06, { at: [-0.56, 0.03, 0] }], ['cyl', 0.2, 0.2, 0.06, { at: [0.56, 0.03, 0] }]] },
    scale: { parts: [['cyl', 0.05, 0.07, 1.0], ['cyl', 0.22, 0.14, 0.07], ['cyl', 0.22, 0.14, 0.07]], extra: [['cyl', 0.03, 0.03, 1.3, { at: [0, 1.02, 0], rot: [0, 0, PI / 2] }], ['cyl', 0.26, 0.3, 0.07, { at: [0, 0.035, 0] }], ['cyl', 0.008, 0.008, 0.22, { at: [-0.5, 0.92, 0] }], ['cyl', 0.008, 0.008, 0.22, { at: [0.5, 0.92, 0] }], ['sph', 0.06, { at: [0, 1.06, 0] }]] },
    window: { parts: [['box', 1.0, 0.12, 0.3], ['box', 0.8, 0.7, 0.04, { glass: 1 }], ['box', 1.0, 0.12, 0.3]], extra: [['box', 0.1, 0.78, 0.3, { at: [-0.45, 0.85, 0] }], ['box', 0.1, 0.78, 0.3, { at: [0.45, 0.85, 0] }], ['box', 0.03, 0.7, 0.06, { at: [0, 0.85, 0] }], ['box', 0.8, 0.03, 0.06, { at: [0, 0.85, 0] }], ['box', 0.9, 0.34, 0.2, { at: [0, 0.17, 0] }]] },
    boat: { parts: [['sph', 0.5, { sc: [1.25, 0.34, 0.52] }], ['cyl', 0.025, 0.025, 0.95, { rot: [0, 0, PI / 2 - 0.5] }], ['cone', 0.34, 0.62, { sc: [1, 1, 0.12] }]], extra: [['cyl', 0.025, 0.03, 1.0, { at: [-0.24, 0.78, 0] }], ['box', 0.2, 0.1, 0.03, { at: [0.42, 0.14, 0.36] }]] }
  };
  function geom(d) { var k = d[0]; return k === 'cyl' ? new T.CylinderGeometry(d[1], d[2], d[3], 16) : k === 'sph' ? new T.SphereGeometry(d[1], 18, 12) : k === 'cone' ? new T.ConeGeometry(d[1], d[2], 4) : k === 'tor' ? new T.TorusGeometry(d[1], d[2], 10, 28, d[3]) : new T.BoxGeometry(d[1], d[2], d[3]); }
  function opt(d) { var o = d[d.length - 1]; return o && typeof o === 'object' ? o : {}; }
  function pose(m, o) { if (o.rot) m.rotation.set(o.rot[0], o.rot[1], o.rot[2]); if (o.sc) m.scale.set(o.sc[0], o.sc[1], o.sc[2]); }
  function shape(b, fills) {   // fills: null → ghost parts to be filled; else the material of every part
    var g = new T.Group(), slots = [], L = LOOK[b.id] || { parts: [], extra: [] };
    L.extra.forEach(function (d) { var o = opt(d), m = new T.Mesh(geom(d), new T.MeshLambertMaterial({ color: WOOD })); m.position.set(o.at[0], o.at[1], o.at[2]); pose(m, o); m.castShadow = true; g.add(m); });
    b.slots.forEach(function (s, i) { var d = L.parts[i] || ['box', s.box[0], s.box[1], s.box[2]], o = opt(d), at = o.at || [0, 0, 0];
      var m = new T.Mesh(geom(d), new T.MeshBasicMaterial({ color: 0xfff3c9, transparent: true, opacity: 0.3 })); m.position.set(s.pos[0] + at[0], s.pos[1] + at[1], s.pos[2] + at[2]); pose(m, o); m.userData.slot = i; m.userData.home = [m.position.x, m.position.y, m.position.z]; m.userData.o = o; m.castShadow = true;
      var e = new T.LineSegments(new T.EdgesGeometry(m.geometry, 35), new T.LineBasicMaterial({ color: 0xfff3c9 })); m.add(e); m.userData.edge = e; g.add(m); slots.push(m); if (fills) paint(m, fills[i]); });
    g.userData.slots = slots; return g;
  }
  function paint(m, k) { var old = m.material; if (k) { var mt = WD.mat(k), o = m.userData.o || {}; m.material = new T.MeshLambertMaterial({ color: mt.color, emissive: mt.color, emissiveIntensity: o.glow ? 0.95 : 0.16, transparent: !!o.glass, opacity: o.glass ? 0.5 : 1, side: o.glass ? T.DoubleSide : T.FrontSide }); m.userData.edge.visible = false; } else { m.material = new T.MeshBasicMaterial({ color: 0xfff3c9, transparent: true, opacity: 0.3 }); m.userData.edge.visible = true; } if (old) old.dispose(); }
  function top(b) { var h = 0; b.slots.forEach(function (s) { h = Math.max(h, s.pos[1] + s.box[1] / 2); }); return h; }
  /* what a made thing blocks: its own cell, and for the wide ones the cell on each side along its length; two cells high */
  var WIDE = { bridge: 1, arch: 1, window: 1, boat: 1, scale: 1 };
  function cells(rec) { var out = [], x = Math.floor(rec.x), z = Math.floor(rec.z), y = Math.round(rec.y), ax = Math.abs(Math.cos(rec.yaw || 0)) > 0.7; var add2 = function (cx, cz) { out.push(cx + ',' + y + ',' + cz, cx + ',' + (y + 1) + ',' + cz); }; add2(x, z); if (WIDE[rec.bp]) { if (ax) { add2(x - 1, z); add2(x + 1, z); } else { add2(x, z - 1); add2(x, z + 1); } } return out; }
  function solid(rec, on) { if (!V.solids) return; cells(rec).forEach(function (k) { if (on) V.solids.add(k); else V.solids.delete(k); }); }
  function spawnMade(rec) { var b = WD.bp(rec.bp); if (!b) return; rec.x = Math.floor(rec.x) + 0.5; rec.z = Math.floor(rec.z) + 0.5; rec.yaw = Math.round((rec.yaw || 0) / (PI / 2)) * (PI / 2); solid(rec, true); var g = shape(b, b.slots.map(function (s) { return s.need; })); g.position.set(rec.x, rec.y, rec.z); g.rotation.y = rec.yaw || 0; g.scale.setScalar(1.25);
    var lb = label(b.name + (rec.text ? '：' + rec.text : ' · ' + rec.ctitle), { fs: 26, u: 0.26, w: 380 }); lb.position.set(0, top(b) + 0.5, 0); g.add(lb); V.scene.add(g); made.push({ rec: rec, g: g, lb: lb }); }
  function relabel(o) { var b = WD.bp(o.rec.bp); o.g.remove(o.lb); o.lb = label(b.name + (o.rec.text ? '：' + o.rec.text : ' · ' + o.rec.ctitle), { fs: 26, u: 0.26, w: 380 }); o.lb.position.set(0, top(b) + 0.5, 0); o.g.add(o.lb); }

  // ------------------------------------------------------------------ building, in the world
  function startBuild(id) {
    var b = WD.bp(id), p = V.player; P.close(); if (B || A) return;
    var f = [-Math.sin(p.yaw), -Math.cos(p.yaw)], ax = p.pos.x + f[0] * 3.4, az = p.pos.z + f[1] * 3.4;
    if (!dry(ax, az)) { var s2 = spot(p.pos.x, p.pos.z, (now() / 1000) | 0, 2.6, 4.5); if (!s2) { toast('这里没有空地。换个地方再造。'); return; } ax = s2[0]; az = s2[2]; }
    ax = Math.floor(ax) + 0.5; az = Math.floor(az) + 0.5; if (!dry(ax, az) || (Math.floor(p.pos.x) === Math.floor(ax) && Math.floor(p.pos.z) === Math.floor(az))) { toast('这里没有空地。换个地方再造。'); return; }
    if (WIDE[id]) { var side = Math.abs(p.pos.x - ax) > Math.abs(p.pos.z - az) ? [0, 1] : [1, 0]; if (!open1(Math.floor(ax) + side[0], Math.floor(az) + side[1]) || !open1(Math.floor(ax) - side[0], Math.floor(az) - side[1])) { toast('「' + b.name + '」比较宽，这里放不下。找一块开阔点的地方。'); return; } }
    var ay = ground(ax, az); V.teleport({ mode: 'walk', p: [p.pos.x, p.pos.y, p.pos.z], t: [ax, ay + 0.8, az] });
    var g = shape(b, null); g.position.set(ax, ay, az); g.rotation.y = Math.round(Math.atan2(p.pos.x - ax, p.pos.z - az) / (PI / 2)) * (PI / 2); g.scale.setScalar(1.25); V.scene.add(g);
    B = { b: b, g: g, fill: b.slots.map(function () { return null; }), selM: null, selS: null, tries: 0, msg: '', x: ax, y: ay, z: az, busy: false }; V.S.ui = true; drawBuild();
  }
  function placed(k) { return B.fill.filter(function (x) { return x === k; }).length; }
  function setSlot(i, k) { if (k && have(k) - placed(k) <= 0) { B.msg = '「' + WD.mat(k).name + '」用完了。'; drawBuild(); return; } B.fill[i] = k; paint(B.g.userData.slots[i], k); B.selM = null; B.selS = null; B.msg = k ? '' : B.msg; drawBuild(); }
  function clickSlot(i) { if (!B || B.busy) return; if (B.selM) return setSlot(i, B.selM); if (B.fill[i]) return setSlot(i, null); B.selS = i; B.msg = ''; drawBuild(); }
  function clickMat(k) { if (!B || B.busy) return; if (B.selS != null) return setSlot(B.selS, k); B.selM = B.selM === k ? null : k; drawBuild(); }
  function drawBuild() {
    var bar = ui.bar, b = B.b; bar.innerHTML = ''; bar.className = 'piw-bar on';
    add(bar, add(el('div', 'piw-h'), el('b', '', '造 · ' + b.name), el('span', '', '把素材放进每一处。点素材，再点那一处（世界里的发光方块，或下面的名字）。')));
    var sel = B.selS != null ? b.slots[B.selS] : null; add(bar, el('div', 'piw-msg' + (B.msg ? ' bad' : ''), B.msg || (sel ? sel.n + '：' + sel.hint : '每一处要放的东西都有它的道理。先想它是干什么用的。')));
    var row = el('div', 'piw-row'); b.slots.forEach(function (s, i) { var x = el('button', 'piw-slot' + (B.selS === i ? ' on' : '') + (B.fill[i] ? ' full' : ''), s.n + (B.fill[i] ? ' · ' + WD.mat(B.fill[i]).name : '')); x.type = 'button'; if (B.fill[i]) x.style.borderColor = hex(WD.mat(B.fill[i]).color); x.onclick = function () { clickSlot(i); }; row.appendChild(x); }); bar.appendChild(row);
    var mr = el('div', 'piw-row'); WD.MATS.forEach(function (m) { var n = have(m.id) - placed(m.id); if (!have(m.id)) return; var x = el('button', 'piw-mat' + (B.selM === m.id ? ' on' : ''), m.name + ' ' + n); x.type = 'button'; x.title = m.what; x.style.setProperty('--c', hex(m.color)); if (n <= 0) x.disabled = true; x.onclick = function () { clickMat(m.id); }; mr.appendChild(x); }); bar.appendChild(mr);
    var full = B.fill.every(Boolean), t = btn('试一试', testBuild, 'gold'); if (!full) t.disabled = true; add(bar, add(el('div', 'piw-row'), t, btn('先不造了', function () { endBuild(true); })));
    B.g.userData.slots.forEach(function (m, i) { m.userData.edge.material.color.setHex(B.selS === i ? 0xe9c46a : 0xfff3c9); });
  }
  function testBuild() {
    var b = B.b, wrong = []; B.fill.forEach(function (k, i) { if (k !== b.slots[i].need) wrong.push(i); });
    if (wrong.length) { B.tries++; B.busy = true; var s = b.slots[wrong[0]], k0 = B.fill[wrong[0]];
      wrong.forEach(function (i) { var m = B.g.userData.slots[i]; fx.push({ drop: m, vy: 1.2, life: 0.8, home: m.userData.home }); Q.log('reasoning.error', { what: '造「' + b.name + '」：把「' + WD.mat(B.fill[i]).name + '」放在了' + b.slots[i].n, step: 'craft' }); });
      B.msg = '「' + WD.mat(k0).name + '」在' + s.n + '上撑不住，掉了下来。' + s.hint; drawBuild();
      setTimeout(function () { if (!B) return; wrong.forEach(function (i) { B.fill[i] = null; var m = B.g.userData.slots[i]; m.position.set(m.userData.home[0], m.userData.home[1], m.userData.home[2]); m.material.opacity = 0.3; paint(m, null); }); B.busy = false; drawBuild(); }, 850);
      return; }
    b.slots.forEach(function (s) { W.mats[s.need] = have(s.need) - 1; });
    burst(B.x, B.y + 1, B.z, 0xe9c46a, 22); pending = { bp: b.id, x: B.x, y: B.y, z: B.z, yaw: B.g.rotation.y, tries: B.tries }; endBuild(false);
    var rec = { id: 'm' + (++W.seq), bp: b.id, x: pending.x, y: pending.y, z: pending.z, yaw: pending.yaw, cid: b.concept.id, ctitle: b.concept.title, text: '', used: 0, t: now() }; W.made.push(rec); spawnMade(rec); pending.rec = rec;
    Q.gainConcept(b.concept.id, { title: b.concept.title, en: b.concept.en, def: b.concept.def, how: '造出了' + b.name, level: 2 });
    if (Q.unlockTool(b.tool, 'craft')) Q.addItem('tool', { id: 'tool:' + b.tool, title: D.tool(b.tool).name, tool: b.tool });
    Q.log('craft.pass', { bp: b.id, name: b.name, tries: pending.tries }); save(); checkQuests();
    setTimeout(function () { P.open('attach', true); }, 700);
  }
  function endBuild(cancel) { if (!B) return; V.scene.remove(B.g); B = null; ui.bar.className = 'piw-bar'; V.S.ui = false; if (cancel) toast('素材都还在背包里。'); }

  P.titles.attach = ['造好了', '把一个想法附在它上面'];
  P.views.attach = function (bd) {
    if (!pending) { P.close(); return; } var rec = pending.rec, b = WD.bp(rec.bp), cid = rec.cid, done = false;
    add(bd, el('h3', '', '你造出了「' + b.name + '」'), pending.tries ? el('p', 'dim', '试了 ' + (pending.tries + 1) + ' 次才立住。掉下来的那几次，记在了你的成长回放里。') : el('p', 'dim', '一次就立住了。'));
    add(bd, say(b.concept.title + '：' + b.concept.def, 'good'), el('h4', '', '每一块为什么在那里'));
    b.slots.forEach(function (s) { var p = el('p', ''); var dot = el('span', '', '● '); dot.style.color = hex(WD.mat(s.need).color); add(p, dot, s.n + '（' + WD.mat(s.need).name + '）：' + s.because); bd.appendChild(p); });
    add(bd, el('h4', '', '它带着哪个想法'));
    var row = el('div'), cs = [{ id: b.concept.id, title: b.concept.title }].concat(Q.items('concept').filter(function (c) { return c.id !== b.concept.id; }).slice(-7));
    cs.forEach(function (c) { var x = btn(c.title, function () { cid = c.id; [].forEach.call(row.children, function (y) { y.classList.toggle('picked', y === x); }); }); if (c.id === cid) x.classList.add('picked'); row.appendChild(x); }); bd.appendChild(row);
    var inp = el('input', 'piq-in'), fb = el('div'); inp.placeholder = '刻在它上面的一句话（你自己的话，可以不写）'; inp.maxLength = 40; inp.addEventListener('keydown', function (e) { e.stopPropagation(); });
    var finish = function (text) { if (done) return; done = true; var c = Q.item(cid) || Q.item(b.concept.id); rec.cid = c.id; rec.ctitle = c.title; rec.text = text || '';
      if (text) { Q.addItem('concept', { id: c.id, mine: text }); var ev = Q.evalDefinition(text, c); if (ev.level3 && c.level < 3) Q.setLevel(c.id, 3, '刻在了' + b.name + '上'); }
      if (c.id !== b.concept.id) Q.link(b.concept.id, c.id, 'related', '一起刻在' + b.name + '上');
      var o = made.filter(function (m) { return m.rec === rec; })[0]; if (o) relabel(o); pending = null; P.onClose = null; save(); P.mirror(); checkQuests(); if (P.isOpen()) P.close();
      toast('「' + b.name + '」立在岛上了。带着它去找一团迷雾试试。'); };
    add(bd, inp, fb, btn('刻上去', function () { var t = inp.value.trim(); if (t) { var ev = Q.evalDefinition(t, Q.item(cid) || b.concept); fb.innerHTML = ''; if (!ev.ok) { fb.appendChild(say(ev.feedback, 'bad')); return; } } finish(t); }, 'gold'), btn('先不刻', function () { finish(''); }));
    P.onClose = function () { finish(''); };
  };

  // ------------------------------------------------------------------ wisps: muddled sayings, cleared with a tool
  function buildWisps() {
    WD.WISPS.forEach(function (w, i) { var d = door(w.at); if (!d) return; var pos = spot(d.x + (i % 2 ? 7 : -7), d.z + 6, 5000 + i * 17, 1, 5); if (!pos) return;
      var g = new T.Group(); g.position.set(pos[0], pos[1], pos[2]); V.scene.add(g); var o = { w: w, g: g, x: pos[0], y: pos[1], z: pos[2], ph: i }; wisps.push(o); dressWisp(o); });
  }
  function dressWisp(o) { while (o.g.children.length) o.g.remove(o.g.children[0]); var solved = !!W.solved[o.w.id];
    if (solved) { var c = new T.Mesh(new T.OctahedronGeometry(0.34), new T.MeshLambertMaterial({ color: 0xe9c46a, emissive: 0xe9c46a, emissiveIntensity: 0.5 })); c.position.y = 1.1; o.g.add(c); o.core = c; var l1 = label('✓ ' + o.w.after, { fs: 24, u: 0.24, w: 400, bd: 'rgba(233,196,106,.9)' }); l1.position.y = 1.9; o.g.add(l1); }
    else { var s = new T.Mesh(new T.SphereGeometry(0.62, 16, 12), new T.MeshLambertMaterial({ color: 0x9aa7b8, transparent: true, opacity: 0.55, emissive: 0x5b6b82, emissiveIntensity: 0.5 })); s.position.y = 1.2; o.g.add(s); o.core = s;
      for (var i = 0; i < 3; i++) { var p = new T.Mesh(new T.SphereGeometry(0.34, 10, 8), s.material); p.position.set(Math.cos(i * 2.1) * 0.5, 1.05 + i * 0.16, Math.sin(i * 2.1) * 0.5); o.g.add(p); }
      var l2 = label('「' + o.w.claim + '」', { fs: 26, u: 0.27, w: 400 }); l2.position.y = 2.25; o.g.add(l2); } }
  function belt() { var seen = {}, out = []; W.made.forEach(function (m) { if (!seen[m.bp]) { seen[m.bp] = 1; out.push(WD.bp(m.bp)); } }); return out; }
  function openWisp(o) {
    if (A || B) return; var p = V.player; V.teleport({ mode: 'walk', p: [p.pos.x, p.pos.y, p.pos.z], t: [o.x, o.y + 1.3, o.z] });
    A = { o: o, w: o.w, round: -1, tool: null, tiles: [], wrong: 0, msg: '', busy: false }; V.S.ui = true; Q.log('anomaly.found', { text: o.w.claim, short: o.w.claim.slice(0, 10) }); drawArena();
  }
  function clearTiles() { A.tiles.forEach(function (t) { A.o.g.remove(t); }); A.tiles = []; }
  function showRound(i) { A.round = i; clearTiles(); var r = A.w.rounds[i], p = V.player, a0 = Math.atan2(p.pos.x - A.o.x, p.pos.z - A.o.z), n = r.tiles.length;
    r.tiles.forEach(function (t, k) { var sp = label(t[0], { fs: 28, u: 0.3, w: 300, bg: 'rgba(40,52,44,.94)', depth: false }), a = a0 + (k - (n - 1) / 2) * 0.95; sp.position.set(Math.sin(a) * 1.75, 0.95 + (k % 2) * 0.55, Math.cos(a) * 1.75); sp.userData.tile = k; sp.renderOrder = 9; A.o.g.add(sp); A.tiles.push(sp); });
    A.msg = ''; drawArena(); }
  function pickTool(id) { if (!A || A.busy) return; var b = WD.bp(id), need = WD.bp(A.w.tool);
    if (id !== A.w.tool) { A.msg = b.name + '碰了碰它，没有用。' + need.misfit; A.wrong++; Q.log('tool.misfit', { tool: b.tool, claim: A.w.claim }); drawArena(); return; }
    A.tool = id; showRound(0); }
  function pickTile(k) { if (!A || A.busy || A.round < 0) return; var r = A.w.rounds[A.round], t = r.tiles[k], sp = A.tiles[k]; if (!sp || sp.userData.done) return;
    if (!t[1]) { A.wrong++; A.msg = t[2]; fx.push({ shake: sp, life: 0.45, x0: sp.position.x }); Q.log('reasoning.error', { what: '「' + A.w.claim + '」：选了「' + t[0] + '」', step: 'wisp' }); drawArena(); return; }
    sp.userData.done = true; A.msg = '✓ ' + t[2]; A.busy = true; fx.push({ fly: sp, life: 0.6 }); burst(A.o.x, A.o.y + 1.2, A.o.z, 0x7ddc9a, 8); drawArena();
    setTimeout(function () { if (!A) return; A.busy = false; if (A.round + 1 < A.w.rounds.length) showRound(A.round + 1); else solveWisp(); }, 1300); }
  function solveWisp() { var w = A.w, o = A.o, b = WD.bp(w.tool), tl = D.tool(b.tool); clearTiles(); W.solved[w.id] = now();
    if (Q.unlockTool(b.tool, 'craft')) Q.addItem('tool', { id: 'tool:' + b.tool, title: tl.name, tool: b.tool });
    Q.useTool(b.tool, { name: tl.name, sound: A.wrong === 0, context: 'world', result: '「' + w.claim + '」→「' + w.after + '」' });
    Q.addItem('reasoning', { id: 'wisp:' + w.id, title: '用' + b.name + '澄清：' + w.claim, text: w.after, tool: b.tool });
    var c = Q.item(b.concept.id); if (c) { Q.useConcept(c.id, w.claim); var n = WD.WISPS.filter(function (x) { return x.tool === w.tool && W.solved[x.id]; }).length; if (n >= 2 && c.level < 4) Q.setLevel(c.id, 4, '用' + b.name + '在岛上澄清了两团迷雾'); }
    W.made.forEach(function (m) { if (m.bp === w.tool) m.used = (m.used || 0) + 1; });
    dressWisp(o); burst(o.x, o.y + 1.2, o.z, 0xe9c46a, 26); var r = rng(now()); for (var i = 0; i < 2; i++) gain(WD.MATS[Math.floor(r() * WD.MATS.length)].id, 1, '迷雾散开时落下的');
    A.msg = '迷雾散了：' + w.after; A.round = 99; drawArena(); save(); P.mirror(); checkQuests(); setTimeout(function () { endArena(); }, 2200); }
  function endArena() { if (!A) return; clearTiles(); A = null; ui.bar.className = 'piw-bar'; V.S.ui = false; }
  function drawArena() {
    var bar = ui.bar, w = A.w; bar.innerHTML = ''; bar.className = 'piw-bar on';
    add(bar, add(el('div', 'piw-h'), el('b', '', '一团迷雾'), el('span', '', '「' + w.claim + '」')));
    if (A.round === 99) { add(bar, el('div', 'piw-msg good', A.msg)); return; }
    if (!A.tool) { var bl = belt(); add(bar, el('div', 'piw-msg' + (A.msg ? ' bad' : ''), A.msg || (bl.length ? '它听起来没毛病，可总有哪里不对。拿哪一件去碰它？' : '你手里还没有工具。先去造一件。')));
      var row = el('div', 'piw-row'); bl.forEach(function (b) { var x = el('button', 'piw-tool', b.glyph + ' ' + b.name); x.type = 'button'; x.onclick = function () { pickTool(b.id); }; row.appendChild(x); });
      if (!bl.length) row.appendChild(btn('去造东西', function () { endArena(); P.open('make'); }, 'gold')); row.appendChild(btn('先走开', endArena)); bar.appendChild(row); return; }
    var r = w.rounds[A.round]; add(bar, el('div', 'piw-msg' + (A.msg ? (A.msg.charAt(0) === '✓' ? ' good' : ' bad') : ''), A.msg || (WD.bp(A.tool).name + '：' + r.ask)));
    if (A.msg && A.msg.charAt(0) !== '✓') bar.appendChild(el('div', 'piw-ask', r.ask));
    var tr = el('div', 'piw-row'); r.tiles.forEach(function (t, k) { var x = el('button', 'piw-slot' + (A.tiles[k] && A.tiles[k].userData.done ? ' full' : ''), t[0]); x.type = 'button'; x.onclick = function () { pickTile(k); }; tr.appendChild(x); }); tr.appendChild(btn('先走开', endArena)); bar.appendChild(tr);
  }

  // ------------------------------------------------------------------ a thing you made, met again
  var cur = null;
  P.titles.thing = ['你造的东西', '它带着一个想法'];
  P.views.thing = function (bd) { var o = cur; if (!o) { P.close(); return; } var rec = o.rec, b = WD.bp(rec.bp), c = Q.item(rec.cid) || b.concept;
    add(bd, el('h3', '', b.name), say((c.title || rec.ctitle) + '：' + (c.mine || c.def || b.concept.def), 'good'), el('p', 'dim', '用它澄清过 ' + (rec.used || 0) + ' 团迷雾。' + (rec.text ? '上面刻着：「' + rec.text + '」' : '上面还没有刻字。')));
    var inp = el('input', 'piq-in'), fb = el('div'); inp.value = rec.text || ''; inp.maxLength = 40; inp.placeholder = '刻一句你自己的话'; inp.addEventListener('keydown', function (e) { e.stopPropagation(); });
    add(bd, inp, fb, btn('重新刻字', function () { var t = inp.value.trim(), ev = Q.evalDefinition(t, c); fb.innerHTML = ''; if (t && !ev.ok) { fb.appendChild(say(ev.feedback, 'bad')); return; } rec.text = t; if (t && Q.item(rec.cid)) Q.addItem('concept', { id: rec.cid, mine: t }); relabel(o); save(); checkQuests(); P.render(); }, 'gold'));
    var left = wisps.filter(function (w) { return w.w.tool === rec.bp && !W.solved[w.w.id]; });
    add(bd, el('h4', '', '用它'), left.length ? btn('带我去找一团它对付得了的迷雾（还有 ' + left.length + ' 团）', function () { P.close(); go(left[0].x, left[0].y, left[0].z, 4); }, 'gold') : el('p', 'dim', '它对付得了的迷雾，你都澄清了。'),
      btn('用它想一件我自己的事', function () { P.runTool(b.tool, { context: 'free', title: b.name, back: 'thing' }); }),
      el('h4', '', '收起来'), btn('拆掉它（素材不退）', function () { if (!root.confirm('拆掉「' + b.name + '」？')) return; V.scene.remove(o.g); solid(rec, false); made.splice(made.indexOf(o), 1); W.made.splice(W.made.indexOf(rec), 1); save(); P.close(); }));
  };

  // ------------------------------------------------------------------ quests: offered by the island's people, or set by you
  function needs(b) { var n = {}; b.slots.forEach(function (s) { n[s.need] = (n[s.need] || 0) + 1; }); return n; }
  function steps(q) { var b = WD.bp(q.bp), n = needs(b), out = [], built = W.made.some(function (m) { return m.bp === q.bp; });
    Object.keys(n).forEach(function (k) { out.push({ t: 'collect', k: k, n: n[k], text: '找到' + WD.mat(k).name + ' ' + Math.min(have(k), n[k]) + ' / ' + n[k], done: built || have(k) >= n[k] }); });
    out.push({ t: 'build', text: '造出「' + b.name + '」', done: built });
    out.push({ t: 'inscribe', text: '在上面刻一句自己的话', done: W.made.some(function (m) { return m.bp === q.bp && m.text; }) });
    if (q.who) out.push({ t: 'talk', text: '带着你的问题去见' + ((phil(q.who) || {}).name || q.who), done: !!q.talked });
    out.push({ t: 'clear', text: '用它澄清一团迷雾', done: WD.WISPS.some(function (w) { return w.tool === q.bp && W.solved[w.id] && W.solved[w.id] >= (q.t0 || 0) - 1; }) });
    return out; }
  function quest(id) { return W.quests.filter(function (q) { return q.id === id; })[0] || null; }
  function accept(q) { if (quest(q.id)) return; q.t0 = now(); W.quests.push(q); if (!W.active || (quest(W.active) || {}).done) W.active = q.id; Q.log('quest.set', { title: q.title, own: !!q.own }); save(); }
  function offered(b) { var g = phil(b.giver); return { id: 'o:' + b.id, bp: b.id, giver: b.giver, title: (g ? g.name : '岛民') + '：造一件' + b.name, pitch: b.pitch }; }
  function checkQuests() { var ch = false; W.quests.forEach(function (q) { if (q.done) return; if (steps(q).every(function (s) { return s.done; })) { q.done = now(); ch = true; Q.log('quest.set.finish', { title: q.title }); Q.log('transfer.attempt', { title: '完成任务 · ' + q.title, short: WD.bp(q.bp).name, success: true, hints: 1, concepts: [WD.bp(q.bp).concept.id] });
      var r = rng(now()); for (var i = 0; i < 3; i++) gain(WD.MATS[Math.floor(r() * WD.MATS.length)].id, 1, '任务的谢礼'); pop('任务完成：' + q.title, 0xe9c46a);
      var nx = W.quests.filter(function (x) { return !x.done; })[0]; W.active = nx ? nx.id : null; } }); if (ch) save(); else hud(); }
  function goStep(q, s) { var b = WD.bp(q.bp);
    if (s.t === 'collect') { var c = spawns.filter(function (x) { return x.k === s.k && x.m.visible; }).sort(function (a, b2) { return Math.hypot(a.x - V.player.pos.x, a.z - V.player.pos.z) - Math.hypot(b2.x - V.player.pos.x, b2.z - V.player.pos.z); })[0]; if (c) { go(c.x, c.y, c.z, 3); toast(WD.mat(s.k).name + '就在前面，走过去捡起来。'); } else toast('附近的' + WD.mat(s.k).name + '都被捡走了，过一会儿会再长出来。'); }
    else if (s.t === 'build') { if (Object.keys(needs(b)).every(function (k) { return have(k) >= needs(b)[k]; })) startBuild(b.id); else P.open('make'); }
    else if (s.t === 'inscribe') { var m = made.filter(function (x) { return x.rec.bp === q.bp; })[0]; if (m) { cur = m; P.open('thing', true); } }
    else if (s.t === 'talk') { q.talked = now(); save(); checkQuests(); P.close(); if (V.portals && V.portals.openDialogue) V.portals.openDialogue(q.who); }
    else if (s.t === 'clear') { var w = wisps.filter(function (x) { return x.w.tool === q.bp && !W.solved[x.w.id]; })[0]; if (w) { go(w.x, w.y, w.z, 4); toast('迷雾就在前面。走近按 E。'); } else toast('这件工具对付得了的迷雾都澄清了。'); } }

  P.titles.journal = ['任务', '岛上的人有事相求；你也可以给自己定一个'];
  P.views.journal = function (bd) {
    var act = W.active && quest(W.active); if (!W.quests.length) add(bd, say('你还没有任务。下面是岛上的人想请你帮的忙，接一个；或者给自己定一个。'));
    W.quests.slice().reverse().forEach(function (q) { var c = el('div', 'piq-card'), ss = steps(q); add(c, el('b', '', (q.done ? '✓ ' : q === act ? '▶ ' : '') + q.title), q.ask ? el('p', '', '我想弄明白：' + q.ask) : (q.pitch ? el('p', 'dim', '"' + q.pitch + '"') : null));
      ss.forEach(function (s) { var p = el('p', s.done ? 'dim' : '', (s.done ? '✓ ' : '○ ') + s.text); c.appendChild(p); });
      if (!q.done) { var nx = ss.filter(function (s) { return !s.done; })[0]; add(c, nx ? btn('带我去做：' + nx.text, function () { P.close(); goStep(q, nx); }, 'gold') : null, q !== act ? btn('设为当前任务', function () { W.active = q.id; save(); P.render(); }) : null, btn('放弃', function () { W.quests.splice(W.quests.indexOf(q), 1); if (W.active === q.id) W.active = (W.quests.filter(function (x) { return !x.done; })[0] || {}).id || null; save(); P.render(); })); }
      bd.appendChild(c); });
    var likes = (W.me && W.me.likes) || [], rank = function (b) { return WD.INTERESTS.some(function (i) { return likes.indexOf(i.id) >= 0 && i.bps.indexOf(b.id) >= 0; }) ? 0 : 1; };
    var off = WD.BLUEPRINTS.filter(function (b) { return !quest('o:' + b.id); }).sort(function (a, b) { return rank(a) - rank(b); });
    if (off.length) add(bd, el('h4', '', '岛上的人想请你帮忙'));
    off.forEach(function (b) { var q = offered(b), c = el('div', 'piq-card'); add(c, el('b', '', q.title), rank(b) === 0 ? el('span', 'dim', '　合你的兴趣') : null, el('p', '', '"' + q.pitch + '"'), btn('接下', function () { accept(q); P.render(); }, 'gold'), btn('去见见他', function () { var d = door(b.giver); if (d) { P.close(); go(d.x, ground(d.x, d.z), d.z, 2.5); } })); bd.appendChild(c); });
    add(bd, el('h4', '', '给自己定一个任务'), el('p', 'dim', '写下你想弄明白的事，选一件要造的东西，再选一位想请教的人。'));
    var ask = el('input', 'piq-in'), fb = el('div'), pickB = null, rowB = el('div'), who = el('select', 'piq-in'); ask.placeholder = '我想弄明白……（写成一个问题）'; ask.addEventListener('keydown', function (e) { e.stopPropagation(); });
    WD.BLUEPRINTS.forEach(function (b) { var x = btn(b.glyph + ' ' + b.name, function () { pickB = b.id; [].forEach.call(rowB.children, function (y) { y.classList.toggle('picked', y === x); }); }); rowB.appendChild(x); });
    (V.world.PHILOSOPHERS || []).forEach(function (p) { who.appendChild(new Option(p.name, p.id)); });
    add(bd, ask, fb, rowB, who, btn('定下这个任务', function () { var t = ask.value.trim(), ev = Q.evalQuestion(t); fb.innerHTML = ''; if (!ev.ok) { fb.appendChild(say(ev.feedback, 'bad')); return; } if (!pickB) { fb.appendChild(say('选一件要造的东西。', 'bad')); return; }
      var q = { id: 'my:' + (++W.seq), bp: pickB, who: who.value, ask: t, own: true, title: '我的任务：' + t.slice(0, 16) }; accept(q); W.active = q.id; Q.log('question.ask', { text: t, short: t.slice(0, 12), own: true, philosophical: ev.philosophical }); Q.addItem('question', { title: t, own: true }); save(); P.render(); }, 'gold'));
  };

  // ------------------------------------------------------------------ building list, and who you are
  P.titles.make = ['造东西', '每一件都是一件思想工具；造的时候要想清楚每一处放什么'];
  P.views.make = function (bd) {
    add(bd, el('p', '', '素材散在岛上各座馆的门前，走过去就捡起来。选一件，在你面前的空地上造。'));
    var st = el('p', 'dim', '背包里的素材：'); WD.MATS.forEach(function (m) { var s = el('span', '', '● ' + m.name + ' ' + have(m.id) + '　'); s.style.color = hex(m.color); s.title = m.what; st.appendChild(s); }); bd.appendChild(st);
    WD.BLUEPRINTS.forEach(function (b) { var n = needs(b), ok = Object.keys(n).every(function (k) { return have(k) >= n[k]; }), c = el('div', 'piq-card'), g = phil(b.giver), mine = W.made.filter(function (m) { return m.bp === b.id; }).length;
      add(c, el('b', '', b.glyph + ' ' + b.name), el('span', 'dim', '　' + D.tool(b.tool).name + (mine ? '　已造 ' + mine + ' 件' : '')), el('p', '', b.concept.def));
      var need = el('p', 'dim', '要用：'); Object.keys(n).forEach(function (k) { var s = el('span', '', WD.mat(k).name + ' ' + Math.min(have(k), n[k]) + '/' + n[k] + '　'); s.style.color = have(k) >= n[k] ? '#7ddc9a' : '#ff9e9e'; need.appendChild(s); }); c.appendChild(need);
      add(c, ok ? btn('在这里造', function () { startBuild(b.id); }, 'gold') : btn('带我去找缺的素材', function () { var k = Object.keys(n).filter(function (x) { return have(x) < n[x]; })[0]; P.close(); goStep({ bp: b.id }, { t: 'collect', k: k }); }), g && !quest('o:' + b.id) ? btn('接' + g.name + '的任务', function () { accept(offered(b)); P.render(); }) : null);
      bd.appendChild(c); });
  };
  function applyLook() { if (W.me && V.setExplorerLook) V.setExplorerLook({ robe: W.me.robe, hair: W.me.hair, skin: W.me.skin }); }
  P.titles.me = ['你是谁', '给岛上的人一个认识你的办法'];
  P.views.me = function (bd) {
    var me = W.me || { name: '', robe: ROBES[0], hair: HAIRS[0], skin: SKINS[0], likes: [] }, first = !W.me;
    add(bd, el('p', '', first ? '船靠岸了。岛上的人还不认识你。' : '随时可以改。'));
    var name = el('input', 'piq-in'); name.placeholder = '你的名字'; name.maxLength = 12; name.value = me.name; name.addEventListener('keydown', function (e) { e.stopPropagation(); }); add(bd, el('label', '', '名字'), name);
    var sw = function (title, list, key) { var row = el('div', 'piw-sw'); list.forEach(function (c) { var x = el('button', me[key] === c ? 'on' : ''); x.type = 'button'; x.style.background = hex(c); x.onclick = function () { me[key] = c; [].forEach.call(row.children, function (y) { y.classList.toggle('on', y === x); }); if (V.setExplorerLook) V.setExplorerLook({ robe: me.robe, hair: me.hair, skin: me.skin }); }; row.appendChild(x); }); add(bd, el('label', '', title), row); };
    sw('衣服', ROBES, 'robe'); sw('头发', HAIRS, 'hair'); sw('肤色', SKINS, 'skin');
    add(bd, el('label', '', '你对什么好奇？（选三样，岛上的人会按这个来找你）'));
    var row = el('div'); WD.INTERESTS.forEach(function (i) { var x = btn(i.name, function () { var k = me.likes.indexOf(i.id); if (k >= 0) me.likes.splice(k, 1); else if (me.likes.length < 3) me.likes.push(i.id); else { toast('先去掉一样，再选别的。'); return; } x.classList.toggle('picked', me.likes.indexOf(i.id) >= 0); }); if (me.likes.indexOf(i.id) >= 0) x.classList.add('picked'); row.appendChild(x); }); bd.appendChild(row);
    add(bd, el('p', 'dim', V.S.tp ? '' : '按 V 切到第三人称，可以看到自己。'), btn(first ? '上岛' : '保存', function () { me.name = name.value.trim() || '探索者'; if (!me.likes.length) { toast('至少选一样你好奇的事。'); return; } W.me = me; applyLook();
      if (first) { var got = {}; me.likes.forEach(function (id) { WD.INTERESTS.filter(function (i) { return i.id === id; })[0].bps.forEach(function (b) { if (!got[b] && Object.keys(got).length < 3) { got[b] = 1; accept(offered(WD.bp(b))); } }); }); gain('q', 1, '上岛时带着的'); gain('ob', 1, '上岛时带着的'); Q.log('explorer.set', { name: me.name, likes: me.likes }); }
      save(); P.go('journal'); if (first) toast(me.name + '，岛上有 ' + W.quests.length + ' 个人想找你。'); }, 'gold'));
  };
  var oldPack = P.views.pack; P.views.pack = function (bd) {
    add(bd, el('h4', '', '素材')); var st = el('p', ''); WD.MATS.forEach(function (m) { var s = el('span', '', '● ' + m.name + ' ' + have(m.id) + '　'); s.style.color = hex(m.color); s.title = m.what; st.appendChild(s); }); bd.appendChild(st);
    if (W.made.length) { add(bd, el('h4', '', '我造的东西 · ' + W.made.length)); made.forEach(function (o) { var b = WD.bp(o.rec.bp), c = el('div', 'piq-card go'); add(c, el('b', '', b.glyph + ' ' + b.name), el('span', 'dim', '　' + o.rec.ctitle + '　用过 ' + (o.rec.used || 0) + ' 次'), o.rec.text ? el('p', '', '「' + o.rec.text + '」') : null); c.onclick = function () { cur = o; P.open('thing'); }; bd.appendChild(c); }); }
    add(bd, el('p', 'dim', '澄清的迷雾：' + Object.keys(W.solved).length + ' / ' + WD.WISPS.length)); oldPack(bd); };
  P.nav.unshift(['me', '我是谁'], ['journal', '任务'], ['make', '造东西'], null);

  // ------------------------------------------------------------------ what is on screen
  function hud() { if (!ui.mats) return; ui.mats.innerHTML = ''; var any = false; WD.MATS.forEach(function (m) { if (!have(m.id)) return; any = true; var s = el('span', '', m.name + ' ' + have(m.id)); s.style.setProperty('--c', hex(m.color)); s.title = m.what; ui.mats.appendChild(s); }); ui.mats.style.display = any ? 'flex' : 'none';
    var q = W.active && quest(W.active), tr = ui.track; tr.innerHTML = ''; if (!q || q.done) { tr.style.display = 'none'; return; } tr.style.display = 'block'; var ss = steps(q), nx = ss.filter(function (s) { return !s.done; })[0], n = ss.filter(function (s) { return s.done; }).length;
    add(tr, el('small', '', (W.me ? W.me.name + ' · ' : '') + '任务 ' + n + ' / ' + ss.length), el('b', '', q.title), nx ? el('p', '', nx.text) : null); if (nx) { var g = el('button', '', '带我去'); g.type = 'button'; g.onclick = function (e) { e.stopPropagation(); goStep(q, nx); }; tr.appendChild(g); } }
  function build() {
    ui.key = el('button', 'piq-key piw-make'); ui.key.type = 'button'; ui.key.title = '造东西'; ui.key.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5l4 4M4 20l1-4.5L15.5 5a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L8.5 19z"/><path d="M4 9h5M6.5 6.5v5"/></svg><span>造</span>'; ui.key.onclick = function () { if (B || A) return; if (P.isOpen() && P.view() === 'make') P.close(); else P.open('make'); }; document.body.appendChild(ui.key);
    ui.mats = el('div', 'piw-mats'); document.body.appendChild(ui.mats); ui.track = el('div', 'piw-track'); ui.track.onclick = function () { if (!B && !A) P.open('journal'); }; document.body.appendChild(ui.track);
    ui.bar = el('div', 'piw-bar'); document.body.appendChild(ui.bar); ui.pops = el('div', 'piw-pops'); document.body.appendChild(ui.pops);
    ui.mark = el('div', 'piq-mark'); add(ui.mark, el('i', '', 'E'), el('b', '', '')); ui.mark.addEventListener('click', function (e) { e.stopPropagation(); use(); }); document.body.appendChild(ui.mark);
    var rc = new T.Raycaster(), ndc = new T.Vector2();
    var down = function (e) { if (!B && !A) return; var cv = V.renderer.domElement; if (e.target !== cv) return; e.stopPropagation(); if (e.type !== 'pointerdown') return; var r = cv.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); rc.setFromCamera(ndc, V.camera); rc.camera = V.camera;
      if (B) { var h = rc.intersectObjects(B.g.userData.slots, false)[0]; if (h) clickSlot(h.object.userData.slot); } else if (A && A.tiles.length) { var h2 = rc.intersectObjects(A.tiles, false)[0]; if (h2) pickTile(h2.object.userData.tile); } };
    ['pointerdown', 'mousedown', 'click', 'touchstart'].forEach(function (t) { root.addEventListener(t, down, true); });
    root.addEventListener('keydown', function (e) { if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (e.code === 'Escape' && (B || A)) { if (B) endBuild(true); else endArena(); e.stopPropagation(); return; }
      if (e.code === 'KeyE' && near && !V.S.ui && !V.S.cine) { e.stopImmediatePropagation(); e.preventDefault(); use(); } }, true);
  }
  function use() { if (!near || B || A) return; if (near.w) openWisp(near); else { cur = near; P.open('thing', true); } }
  var v3 = null, last = 0, sec = 0;
  function tick(ts) { requestAnimationFrame(tick); var dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts; var t = ts / 1000, S = V.S, p = V.player.pos, free = !S.ui && !S.cine && !S.inLib && S.mode !== 'tour', n = now();
    spawns.forEach(function (s) { var gone = W.picked[s.id] && n - W.picked[s.id] < 150000; s.m.visible = !gone; if (gone) return; s.m.rotation.y = t * 1.2 + s.ph; s.m.position.y = s.y + 0.62 + Math.sin(t * 2 + s.ph) * 0.1;
      if (free && Math.abs(p.x - s.x) < 1.25 && Math.abs(p.z - s.z) < 1.25 && Math.abs(p.y - s.y) < 3) { W.picked[s.id] = n; s.m.visible = false; gain(s.k, 1); burst(s.x, s.y + 0.6, s.z, WD.mat(s.k).color, 8); Q.log('material.pick', { k: s.k }); save(); checkQuests(); } });
    wisps.forEach(function (o) { if (o.core) { o.core.position.y = (W.solved[o.w.id] ? 1.1 : 1.2) + Math.sin(t * 1.4 + o.ph) * 0.08; o.core.rotation.y = t * 0.6; } });
    for (var i = fx.length - 1; i >= 0; i--) { var f = fx[i]; f.life -= dt;
      if (f.m) { f.vy -= 5 * dt; f.m.position.x += f.vx * dt; f.m.position.y += f.vy * dt; f.m.position.z += f.vz * dt; f.m.material.opacity = Math.max(0, f.life); if (f.life <= 0) { V.scene.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose(); } }
      else if (f.drop) { f.vy -= 9 * dt; f.drop.position.y += f.vy * dt; f.drop.rotation.z += dt * 3; if (f.life <= 0) f.drop.rotation.z = 0; }
      else if (f.shake) { f.shake.position.x = f.x0 + Math.sin(t * 60) * 0.06; if (f.life <= 0) f.shake.position.x = f.x0; }
      else if (f.fly) { f.fly.position.multiplyScalar(1 - dt * 3); f.fly.position.y += (1.2 - f.fly.position.y) * dt * 4; f.fly.material.opacity = Math.max(0, f.life / 0.6); if (f.life <= 0) f.fly.visible = false; }
      if (f.life <= 0) fx.splice(i, 1); }
    near = null; var best = 4.2; if (free) { wisps.forEach(function (o) { if (W.solved[o.w.id]) return; var d = Math.hypot(p.x - o.x, p.z - o.z); if (d < best) { best = d; near = o; } }); made.forEach(function (o) { var d = Math.hypot(p.x - o.rec.x, p.z - o.rec.z); if (d < Math.min(best, 2.8)) { best = d; near = o; } }); }
    if (!near) ui.mark.style.display = 'none'; else { var nx = near.w ? near.x : near.rec.x, ny = (near.w ? near.y : near.rec.y) + 1.4, nz = near.w ? near.z : near.rec.z; v3.set(nx, ny, nz).project(V.camera); if (v3.z > 1 || Math.abs(v3.x) > 1.05 || Math.abs(v3.y) > 1.05) ui.mark.style.display = 'none'; else { ui.mark.style.display = 'block'; ui.mark.style.transform = 'translate(' + ((v3.x * 0.5 + 0.5) * innerWidth - 28) + 'px,' + ((-v3.y * 0.5 + 0.5) * innerHeight - 28) + 'px)'; ui.mark.lastChild.textContent = near.w ? '一团迷雾 · 按 E' : WD.bp(near.rec.bp).name + ' · 按 E'; } }
    var hide = S.cine || S.inLib || S.mode === 'tour'; ui.key.style.display = ui.pops.style.display = hide ? 'none' : ''; if (hide) { ui.mats.style.display = 'none'; ui.track.style.display = 'none'; }
    if (ts - sec > 1000) { sec = ts; if (!hide) hud(); if (!W.me && !asked && free && !P.isOpen()) { asked = true; P.open('me'); } }
  }
  function attach(v) { if (V) return; V = v; T = root.THREE; v3 = new T.Vector3(); load(); build(); buildSpawns(); buildWisps(); W.made.forEach(spawnMade); applyLook(); hud(); requestAnimationFrame(tick); }
  var prev = P.onIsland; P.onIsland = function (v) { if (prev) prev(v); attach(v); };
  if (P.island()) attach(P.island());
  root.PIWorldGame = { state: function () { return W; }, spawns: function () { return spawns; }, wisps: function () { return wisps; }, made: function () { return made; }, build: function () { return B; }, arena: function () { return A; }, startBuild: startBuild, openWisp: openWisp, clickSlot: clickSlot, clickMat: clickMat, testBuild: testBuild, pickTool: pickTool, pickTile: pickTile, give: function (k, n) { gain(k, n); save(); }, reset: function () { root.localStorage.removeItem(KEY); } };
})(window);
