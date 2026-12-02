/* Minest · Spatial Home — environment "air-force-one": 空军一号 · 总统办公室 (2026-12-01, the user: Air Force One goes
   into Spatial Home, in the same family as the Study and the train office).
   The cabin is Kiro's (air-force-one/af/plan.js + build.js, loaded from the site in the background, like the GLB rooms):
   the forward main deck of a VC-25A — the President's office, the conference / dining room, the port corridor — with the
   starboard wing and engines 3 and 4 outside the windows and the sky at 39,000 ft (its far "outside scene" is kept here as
   one group scaled 1:50 round the cabin, so it reads the same from inside).
   Spatial Home's own things find their places in it: the desk things on the President's desk (its mug, notepad and pen set
   make room for them), the bookshelf and the cabinet along the conference room's starboard wall, the EC–6 board on the
   office partition, the portal at the forward end of the corridor. The avatar walks it in third person like any room.
   Exterior (外景): the whole aeroplane — fuselage in a blue-and-white livery with Minest's own name and emblem (never the
   presidential seal or "United States of America"), the upper-deck hump and cockpit windows, both wings with four
   engines, the tail — shown only while the room's 外景 view is on; the camera then circles outside. */
(function (root) {
  'use strict';
  var THREE = root.THREE, SR = root.SpatialRoom, PT = SR && SR.parts;
  if (!SR || !PT || !THREE) return;
  var PI = Math.PI;

  function siteBase() {
    if (/^https?:$/.test(location.protocol)) return /\/spatial-home\//.test(location.pathname) ? '../' : '';
    return 'https://minest-app.vercel.app/';
  }
  var libP = null;
  function addScript(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = siteBase() + src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  function lib() {
    if (root.AF1Build && root.AF1Plan) return Promise.resolve();
    if (!libP) libP = (root.AF1Plan ? Promise.resolve() : addScript('air-force-one/af/plan.js?v=20261201')).then(function () { return root.AF1Build ? null : addScript('air-force-one/af/build.js?v=20261201'); });
    return libP;
  }

  /* ---------------------------------------------------------------- where Spatial Home's things go */
  var DESK = { x: 0.55, z: -4.55, top: 0.815 };                 // the President's desk (plan.js FURN.desk); its chair is on the −z side
  function onDesk(lx, lz, turn) { return { p: [DESK.x + lx, DESK.top, DESK.z + lz], ry: PI + (turn || 0) }; }   // things face the chair
  /* the bookshelf and the cabinet: Spatial Home's own pieces against the conference room's starboard wall (x ≈ 2.8) */
  var ZONE = { wall: { t: [-0.2, 0, 0.3], ry: 0 } };
  function zone(g, fn) { var z = ZONE.wall, sub = new THREE.Group(); sub.position.fromArray(z.t); sub.rotation.y = z.ry; g.add(sub); fn(sub); }
  function xf(a) { var z = ZONE.wall; return { p: [a.p[0] + z.t[0], a.p[1] + z.t[1], a.p[2] + z.t[2]], ry: a.ry + z.ry }; }
  function anchors() {
    var A = PT.anchors(0.84), out = {};
    out['desk.left'] = onDesk(-0.02, -0.06);                    // the middle of the blotter, in front of the chair
    out['desk.right'] = onDesk(0.36, 0.2, -0.2);
    out['desk.quill'] = onDesk(-0.3, 0.3, 0.25);
    out['desk.key'] = onDesk(0.28, -0.28, 0.3);
    out['desk.mochi'] = onDesk(0.06, 0.32, -0.3);
    out['desk.book'] = onDesk(-0.84, 0.3);
    out['shelf.mid'] = xf(A['shelf.mid']);
    ['cabinet.top', 'cabinet.left', 'cabinet.right', 'wall.right'].forEach(function (k) { out[k] = xf(A[k]); });
    out['wall.left'] = { p: [1.72, 1.5, -2.25], ry: PI };       // the EC–6 board on the office side of the partition
    out['sill.left'] = { p: [1.35, 0.665, -5.8], ry: PI };      // an ornament on the credenza under the emblem
    out['corner.window'] = { p: [2.05, 0, 3.0], ry: PI };        // the aquarium in the conference room's aft corner
    out['floor.pack'] = { p: [1.72, 0, -5.3], ry: -0.6 };       // the backpack on the floor beside the President's chair
    out['floor.gramo'] = { p: [-1.05, 0, 3.0], ry: PI };
    out['floor.film'] = { p: [-1.0, 0, -1.65], ry: PI / 2 };      // the film projector in the conference room's forward corner
    out['floor.portal'] = { p: [-2.25, 0, -5.55], ry: 0 };       // forward end of the corridor, by the suite door
    out['floor.window'] = { p: [-2.25, 0.3, 3.34], ry: PI, w: 1.0, h: 1.7 };
    out['floor.holo'] = { p: [2.0, 0, -1.65], ry: -PI / 2 };
    return out;
  }
  /* walking: the corridor, the office, the conference room and the two doorways (plan.js AREAS); furniture is solid */
  var AREAS = [[-2.5, -5.68, -2.02, 3.08], [-1.38, -5.68, 2.45, -2.52], [-1.38, -1.88, 2.45, 3.08], [-2.3, -3.13, -1.2, -2.77], [-2.3, -0.93, -1.2, -0.57]];
  var SOLIDS = [[-0.4, -4.98, 1.5, -4.12], [-0.6, -6.0, 1.7, -5.64],   // (the President's chair is not solid: the figure sits in it)
    [-0.28, -3.75, 0.38, -3.09], [0.72, -3.75, 1.38, -3.09],
    [1.96, -5.27, 2.8, -3.23], [2.17, -3.11, 2.67, -2.61], [-1.69, -5.8, -1.25, -3.7], [0.05, -0.97, 1.25, 2.27], [-1.68, 0.8, -1.28, 2.7],
    [2.35, -1.26, 2.8, 0.26], [2.35, 0.74, 2.8, 2.26]];         // desk, credenza, guest chairs, sofa, end table, media wall, table, buffet, shelf, cabinet
  [[-0.2, -0.35], [-0.2, 0.65], [-0.2, 1.65], [1.5, -0.35], [1.5, 0.65], [1.5, 1.65], [0.65, -1.38], [0.65, 2.68]].forEach(function (c) { SOLIDS.push([c[0] - 0.28, c[1] - 0.28, c[0] + 0.28, c[1] + 0.28]); });

  /* ---------------------------------------------------------------- the whole aeroplane, for the 外景 view */
  function liveryTex() {
    var W = 1024, H = 2048, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var c = cv.getContext('2d');
    // u (x) runs round the fuselage: 0 / 1 the belly, 0.5 the crown; v (y) runs nose (0) to tail (1), 0.5 m a row
    function a2u(deg, side) { return 0.5 + side * deg / 360; }
    c.fillStyle = '#f7f8f6'; c.fillRect(0, 0, W, H);
    [-1, 1].forEach(function (sd) {
      var x0 = a2u(76, sd) * W, x1 = a2u(80, sd) * W, x2 = a2u(88, sd) * W, x3 = a2u(128, sd) * W;
      function band(xa, xb, col) { c.fillStyle = col; c.fillRect(Math.min(xa, xb), 0, Math.abs(xb - xa), H); }
      band(x0, x1, '#173a6b');                      // the cheatline under the windows' brow
      band(x2, x3, '#a9cbe0');                      // robin's-egg blue below the windows
      band(a2u(90, sd) * W, a2u(91.5, sd) * W, '#c9a457');
      band(x3, a2u(180, sd) * W, '#8f9aa6');        // the belly
      // the windows: one every 0.5 m (a row of the texture) along the main deck
      var wu = a2u(84, sd) * W;
      for (var r = 6; r < 108; r++) { if (r > 50 && r < 56) continue; var y = r * H / 144; c.fillStyle = '#1d2a3a'; c.fillRect(wu - 5, y + 2, 10, 7); }
      // the name along the upper side, ahead of the wing, reading nose to tail on both sides
      c.save(); c.translate(a2u(64, sd) * W, H * 0.16); c.rotate(sd > 0 ? -PI / 2 : PI / 2);
      c.fillStyle = '#173a6b'; c.font = '700 44px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.scale(sd > 0 ? -1 : 1, 1); c.fillText('M I N E S T   O N E', 0, 0); c.restore();
    });
    var t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; t.flipY = false; return t;   // canvas top = the nose
  }
  function emblemTex() {
    var cv = document.createElement('canvas'); cv.width = cv.height = 256;
    try { root.AF1Build.drawSeal(cv.getContext('2d'), 128, 128, 124); } catch (e) {}
    var t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; return t;
  }
  function radiusAt(z) {                       // the fuselage, nose (z −22) to tail cone (z 49.5)
    if (z < -17) { var k = (z + 22) / 5; return 3.25 * Math.sqrt(Math.max(0, Math.min(1, k * (2 - k)))); }
    if (z < 30) return 3.25;
    var t = (z - 30) / 19.5; return Math.max(0.35, 3.25 * (1 - Math.pow(t, 1.6) * 0.9));
  }
  function exterior(T) {
    var g = new T.Group(); g.name = 'af1-exterior';
    var skin = new T.MeshStandardMaterial({ color: 0xf2f3f1, roughness: 0.42, metalness: 0.15 });
    var pts = [], z;
    for (z = -22; z <= 49.5 + 1e-6; z += 0.5) pts.push(new T.Vector2(radiusAt(z), z));
    var fus = new T.Mesh(new T.LatheGeometry(pts, 48), new T.MeshStandardMaterial({ map: liveryTex(), roughness: 0.4, metalness: 0.12 }));
    fus.rotation.x = PI / 2; fus.position.y = 0.95; g.add(fus);
    // the upper-deck hump and its cockpit
    var hump = new T.Mesh(new T.SphereGeometry(1, 40, 24), skin); hump.scale.set(2.35, 1.75, 11.5); hump.position.set(0, 3.55, -10.0); g.add(hump);
    var glassM = new T.MeshStandardMaterial({ color: 0x1b2533, roughness: 0.08, metalness: 0.6 });
    [-1, 1].forEach(function (sd) {
      var w = new T.Mesh(new T.BoxGeometry(0.75, 0.42, 0.06), glassM); w.position.set(sd * 0.62, 4.62, -20.35); w.rotation.set(-0.5, sd * 0.35, 0); g.add(w);
      var w2 = new T.Mesh(new T.BoxGeometry(0.55, 0.38, 0.06), glassM); w2.position.set(sd * 1.32, 4.42, -19.95); w2.rotation.set(-0.35, sd * 0.85, 0); g.add(w2);
      for (var k = 0; k < 6; k++) { var uw = new T.Mesh(new T.BoxGeometry(0.06, 0.28, 0.2), glassM); uw.position.set(sd * 2.12, 4.05, -15.5 + k * 1.3); g.add(uw); }
    });
    var blueM = new T.MeshStandardMaterial({ color: 0x173a6b, roughness: 0.5, metalness: 0.1 });
    // wings: both sides, the same plan as Kiro's starboard wing (root x 3.1, LE z 4.8, 37.5° sweep, 7° dihedral)
    var wingM = new T.MeshStandardMaterial({ color: 0xc5cbd3, roughness: 0.5, metalness: 0.35, side: T.DoubleSide });
    function wing(sd) {
      var N = 14, M = 18, rootX = 3.1, rootY = -1.75, rootLE = 4.8, semi = 26.7, sweep = Math.tan(37.5 * PI / 180), dih = Math.tan(7 * PI / 180), P = [], I = [];
      [1, -0.45].forEach(function (top, ti) {
        var base = P.length / 3;
        for (var si = 0; si <= N; si++) for (var ci = 0; ci <= M; ci++) {
          var sp = si / N, cxi = ci / M, chord = 14 - 10 * sp, th = (1.35 - 0.95 * sp) * top, tk = Math.sin(PI * Math.pow(cxi, 0.6)) * th * 0.5;
          P.push(sd * (rootX + sp * semi), rootY + sp * semi * dih + tk, rootLE + sp * semi * sweep + cxi * chord);
        }
        for (var a = 0; a < N; a++) for (var b = 0; b < M; b++) { var i0 = base + a * (M + 1) + b, i1 = i0 + 1, i2 = i0 + M + 1, i3 = i2 + 1; if ((ti === 0) === (sd > 0)) I.push(i0, i1, i3, i0, i3, i2); else I.push(i0, i3, i1, i0, i2, i3); }
      });
      var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals();
      g.add(new T.Mesh(geo, wingM));
      [[11.6, 1], [21.0, 0.92]].forEach(function (en) {
        var s = (en[0] - rootX) / semi, x = sd * en[0], y = rootY + s * semi * dih, le = rootLE + s * semi * sweep, k = en[1];
        var prof = [[1.05, 0.0], [1.3, 0.25], [1.36, 1.4], [1.25, 3.6], [0.95, 5.1], [0.6, 5.5], [0.45, 6.4]].map(function (p) { return new T.Vector2(p[0] * k, p[1] * k); });
        var nac = new T.Mesh(new T.LatheGeometry(prof, 28), skin); nac.rotation.x = PI / 2; nac.position.set(x, y - 1.95, le - 4.0 * k); g.add(nac);
        var fan = new T.Mesh(new T.CircleGeometry(1.1 * k, 28), new T.MeshStandardMaterial({ color: 0x1b1d21, roughness: 0.8 })); fan.rotation.y = PI; fan.position.set(x, y - 1.95, le - 3.97 * k); g.add(fan);
        var py = new T.Mesh(new T.BoxGeometry(0.35, 1.6, 5.2 * k), wingM); py.position.set(x, y - 0.95, le - 0.9 * k); g.add(py);
      });
    }
    wing(1); wing(-1);
    // the tail: a swept fin with a blue cap and the emblem, and the tailplanes
    var fin = new T.Shape(); fin.moveTo(0, 0); fin.lineTo(10.5, 0); fin.lineTo(13.6, 10.8); fin.lineTo(9.6, 10.8); fin.lineTo(0, 0);
    var finM = new T.Mesh(new T.ExtrudeGeometry(fin, { depth: 0.5, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2 }), skin);
    finM.rotation.y = -PI / 2; finM.position.set(-0.25, 3.6, 36.5); g.add(finM);
    var cap = new T.Mesh(new T.BoxGeometry(0.8, 1.4, 4.2), blueM); cap.position.set(0, 13.7, 48.4); g.add(cap);
    var emb = emblemTex();
    [-1, 1].forEach(function (sd) {
      var d = new T.Mesh(new T.CircleGeometry(1.25, 40), new T.MeshStandardMaterial({ map: emb, roughness: 0.5, transparent: true })); d.position.set(sd * 0.42, 8.6, 45.2); d.rotation.y = sd * PI / 2; g.add(d);
      var tp = new T.Shape(); tp.moveTo(0, 0); tp.lineTo(10.8, 4.6); tp.lineTo(10.8, 7.4); tp.lineTo(0, 6.4); tp.lineTo(0, 0);
      var tm = new T.Mesh(new T.ExtrudeGeometry(tp, { depth: 0.35, bevelEnabled: false }), wingM); tm.rotation.x = PI / 2; tm.scale.x = sd; tm.position.set(sd * 1.2, 2.6, 41.5); g.add(tm);
      var door = new T.Mesh(new T.PlaneGeometry(1.0, 1.9), new T.MeshStandardMaterial({ color: 0xdfe3e6, roughness: 0.5 })); door.position.set(sd * 3.27, 0.95, -15.2); door.rotation.y = sd * PI / 2; g.add(door);
    });
    g.visible = false;
    return g;
  }

  function build(scene) {
    var holder = new THREE.Group(); holder.name = 'env-air-force-one'; scene.add(holder);
    var g = new THREE.Group(); holder.add(g);
    PT.theme(null);
    zone(g, function (s) { PT.bookshelf(s); PT.cabinet(s); });
    var out = new THREE.Group(); out.scale.setScalar(0.02); holder.add(out);   // Kiro's outside scene (sky, sun, cloud decks), 1:50 round the cabin
    var hemi = new THREE.HemisphereLight(0xf4f1ea, 0x6a5a48, 0.85); holder.add(hemi);
    var sun = new THREE.DirectionalLight(0xfff1d8, 0.65); sun.position.set(6.2, 4.2, -6.6); holder.add(sun);
    var fill = new THREE.PointLight(0xffe3bf, 0.35, 9, 2); fill.position.set(0.6, 2.1, -4.2); holder.add(fill);
    var fill2 = new THREE.PointLight(0xffe3bf, 0.3, 9, 2); fill2.position.set(0.6, 2.1, 0.6); holder.add(fill2);
    scene.fog = null; scene.background = new THREE.Color(0x9fc4e6);

    var W = null, ext = null, envObj = null, surfaces = [], lastSlow = -9, prog0 = 0.18 + 0.6 * ((new Date().getUTCHours() * 60 + new Date().getUTCMinutes()) % 570) / 570;
    lib().then(function () {
      if (!holder.parent) return;
      W = root.AF1Build.build(THREE, holder, out, { homeDesk: true });
      sun.position.copy(W.sunDir).multiplyScalar(10);
      surfaces.push(W.cabin);                                     // things can be set down on the desk, the floor, the walls
      ext = exterior(THREE); holder.add(ext);
      if (envObj) { envObj.ready = true; try { root.dispatchEvent(new CustomEvent('spatialhome:envready', { detail: { env: 'air-force-one', ok: true } })); } catch (e) {} }
    }).catch(function (e) { if (root.console) console.warn('Spatial Home: Air Force One could not load', e); if (envObj) { envObj.ready = true; envObj.failed = true; } });

    var T0 = 0;
    return (envObj = {
      ready: false, id: 'air-force-one', name: 'Air Force One · Presidential Office', group: g, holder: holder, far: 1400, size: { W: 0.6, D: 0.6, H: 2.3 },
      anchors: anchors(), start: { pos: [1.62, 1.5, -3.85], yaw: 0.62, pitch: -0.08 }, avatar: PT.avatar,
      desk: { pos: [0.55, 1.24, -5.22], look: [0.55, 0.86, -4.3] }, solids: SOLIDS.slice(), areas: AREAS.slice(), surfaces: surfaces, ceil: 2.3,
      /* sitting: the President's chair is behind the desk, out of a straight walk — the figure steps into it and sits facing aft */
      sitAt: { x: 0.55, z: -5.3, yaw: PI, bx: 0.55, bz: -5.3, jump: true, cam: { pos: [1.85, 1.75, -3.85], look: [0.5, 1.0, -5.3] } },   // seen from the front right, over the desk
      credit: 'Air Force One office — Kiro for Minest · emblem: Minest',
      /* the third-person camera: how far back it can go before leaving the cabin (the rooms are not one box round 0, 0) */
      boom: function (x, z, bx, bz) {
        function inside(px, pz) { for (var i = 0; i < AREAS.length; i++) { var a = AREAS[i]; if (px >= a[0] - 0.12 && px <= a[2] + 0.12 && pz >= a[1] - 0.12 && pz <= a[3] + 0.12) return true; } return false; }
        for (var d = 0.05; d <= 2.3; d += 0.05) if (!inside(x + bx * d, z + bz * d)) return Math.max(0, d - 0.12);
        return 2.3;
      },
      setTime: function () {},
      /* cruise: a slow float, now and then light chop (as Kiro's page) */
      shake: function (t) { var chop = Math.max(0, Math.sin(t * 0.13) - 0.82) * 5; return { y: Math.sin(t * 0.9) * 0.004 + Math.sin(t * 7.3) * 0.0025 * chop, roll: Math.sin(t * 0.31) * 0.0035 + Math.sin(t * 5.1) * 0.002 * chop }; },
      tick: function (t) {
        var dt = Math.min(0.1, Math.max(0, t - T0)); T0 = t; if (!W) return;
        W.decks.forEach(function (d, i) { d.tex.offset.y = (d.tex.offset.y + dt * 280 * (i ? 1.0 : 0.85) / d.tile) % 1; });
        if (t - lastSlow >= 1) { lastSlow = t; var now = new Date(); W.clocks.forEach(function (ck) { W.drawClock(ck, now); }); try { W.drawMap(Math.min(0.98, prog0 + t / (9.5 * 3600)), root.AF1Plan.flight(t)); } catch (e) {} }
      },
      /* 外景: the aeroplane from outside, the camera circling it (drag turns it) */
      exterior: {
        far: 1400,
        show: function (on) { if (ext) ext.visible = !!on; },
        cam: function (t, st) {
          var a = (st.yaw || 0) + t * 0.05, r = 58, cy = 7 + 6 * Math.sin(t * 0.07), c = [0, 2, 12];
          return { pos: [c[0] + Math.sin(a) * r, cy + (st.pitch || 0) * 30, c[2] + Math.cos(a) * r], look: c };
        }
      },
      dispose: function () { SR.disposeTree(holder); scene.background = null; }
    });
  }
  SR.register({ id: 'air-force-one', name: 'Air Force One · Presidential Office', zh: '空军一号 · 总统办公室', icon: '✈', build: build });
})(window);
