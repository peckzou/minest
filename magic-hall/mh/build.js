/* Minest · 魔法大礼堂 (The Great Hall) — 1:1 Film-Accurate Architectural Builder.
   - Soaring Norman-Gothic stone hall (19.2m x 40m x 16.5m) with buttressed bays, tall mullioned lancet windows,
     and the monumental Gothic tracery window behind the High Table.
   - Authentic English Timber Hammerbeam Roof Trusses framing the Enchanted Ceiling (starry night, drifting clouds,
     aurora & lightning flashes!).
   - Four 24-meter House Oak Banquet Tables + Benches laden with golden chargers, goblets, candelabrums & roast feasts.
   - Raised Staff Dais with High Table, Headmaster's throne chair, Golden Spread-Wing Owl Lectern, fireplace & 4 House Banners.
   - Four Giant Crystal House-Point Hourglasses filled with rubies, emeralds, sapphires & topazes!
   - 280 Enchanted Floating Candles suspended mid-air with warm flickering coronas. */
(function (root) {
  'use strict';
  var PL = root.MagicHallPlan, PI = Math.PI, H = PL.HALL;
  var SURF = {
    matte: { roughness: 0.88 },
    satin: { roughness: 0.54 },
    gloss: { roughness: 0.2, metalness: 0.14 },
    metal: { roughness: 0.28, metalness: 0.88 },
    glass: { roughness: 0.08, metalness: 0.12, transparent: true, opacity: 0.36, depthWrite: false }
  };

  function Kit(T) {
    var B = {}, st = [new T.Matrix4()], e = new T.Euler(), q = new T.Quaternion(), p = new T.Vector3(), s = new T.Vector3(), c = new T.Color();
    function M(x, y, z, rx, ry, rz, sx, sy, sz) {
      e.set(rx || 0, ry || 0, rz || 0); q.setFromEuler(e); p.set(x || 0, y || 0, z || 0); s.set(sx || 1, sy || 1, sz || 1);
      return new T.Matrix4().compose(p, q, s);
    }
    var K = {
      geo: function (cls, col, g, x, y, z, rx, ry, rz, sx, sy, sz) {
        if (g.index) g = g.toNonIndexed();
        if (!g.attributes.normal) g.computeVertexNormals();
        g.applyMatrix4(new T.Matrix4().multiplyMatrices(st[st.length - 1], M(x, y, z, rx, ry, rz, sx, sy, sz)));
        var b = B[cls] || (B[cls] = { p: [], n: [], c: [] }), P = g.attributes.position.array, N = g.attributes.normal.array, i;
        c.set(col); if (c.convertSRGBToLinear) c.convertSRGBToLinear();
        for (i = 0; i < P.length; i++) { b.p.push(P[i]); b.n.push(N[i]); }
        for (i = 0; i < P.length / 3; i++) b.c.push(c.r, c.g, c.b);
      },
      box: function (cls, col, w, h, d, x, y, z, rx, ry, rz) { K.geo(cls, col, new T.BoxGeometry(w, h, d), x, y, z, rx, ry, rz); },
      cyl: function (cls, col, rt, rb, h, seg, x, y, z, rx, ry, rz) { K.geo(cls, col, new T.CylinderGeometry(rt, rb, h, seg || 12), x, y, z, rx, ry, rz); },
      sph: function (cls, col, r, x, y, z, sx, sy, sz) { K.geo(cls, col, new T.SphereGeometry(r, 12, 10), x, y, z, 0, 0, 0, sx, sy, sz); },
      push: function (x, y, z, ry) { st.push(new T.Matrix4().multiplyMatrices(st[st.length - 1], M(x, y, z, 0, ry || 0, 0))); },
      pop: function () { st.pop(); },
      finish: function (group) {
        Object.keys(B).forEach(function (cls) {
          var b = B[cls], g = new T.BufferGeometry(), m;
          g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3));
          g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3));
          g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3));
          if (cls === 'glow') m = new T.MeshBasicMaterial({ vertexColors: true, fog: false });
          else { m = new T.MeshStandardMaterial(SURF[cls]); m.vertexColors = true; if (cls === 'glass') m.side = T.DoubleSide; }
          var o = new T.Mesh(g, m);
          o.name = 'mh-' + cls;
          group.add(o);
        });
        B = {};
      }
    };
    return K;
  }

  function canvasTex(T, w, h, draw, rep) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    draw(cv.getContext('2d'), w, h);
    var t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
    return t;
  }

  function stoneWallTex(T, rep) {
    return canvasTex(T, 512, 512, function (c) {
      var r = PL.rng(23), row = 0;
      c.fillStyle = '#4e4539'; c.fillRect(0, 0, 512, 512);
      for (var y = 0; y < 512; y += 64, row++) {
        for (var x = (row % 2) * -64; x < 512; x += 128) {
          var v = 0.8 + r() * 0.3;
          c.fillStyle = 'rgb(' + Math.round(145 * v) + ',' + Math.round(128 * v) + ',' + Math.round(106 * v) + ')';
          c.fillRect(x + 2, y + 2, 124, 60);
        }
      }
    }, rep);
  }

  function flagstoneTex(T) {
    return canvasTex(T, 512, 512, function (c) {
      var r = PL.rng(81);
      c.fillStyle = '#3a342c'; c.fillRect(0, 0, 512, 512);
      for (var iy = 0; iy < 8; iy++) for (var ix = 0; ix < 4; ix++) {
        var v = 0.78 + r() * 0.28;
        c.fillStyle = 'rgb(' + Math.round(126 * v) + ',' + Math.round(115 * v) + ',' + Math.round(98 * v) + ')';
        c.fillRect(ix * 128 + 3, iy * 64 + 3, 122, 58);
      }
    }, [5, 10]);
  }

  function glowTex(T) {
    return canvasTex(T, 128, 128, function (c) {
      var g = c.createRadialGradient(64, 64, 2, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,244,205,1)');
      g.addColorStop(0.26, 'rgba(255,190,95,0.58)');
      g.addColorStop(1, 'rgba(255,130,40,0)');
      c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    });
  }

  function enchantedSkyCanvas() {
    var cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512;
    return cv;
  }

  function paintEnchantedSky(ctx, mode, sec, flash) {
    var w = 1024, h = 512;
    var g = ctx.createLinearGradient(0, 0, 0, h);
    if (mode === 'aurora') {
      g.addColorStop(0, '#040d1a'); g.addColorStop(0.5, '#0c2d38'); g.addColorStop(1, '#122038');
    } else if (mode === 'storm') {
      g.addColorStop(0, '#090c14'); g.addColorStop(0.5, '#171d2b'); g.addColorStop(1, '#1f2430');
    } else if (mode === 'dusk') {
      g.addColorStop(0, '#120d26'); g.addColorStop(0.55, '#3b1f3b'); g.addColorStop(1, '#8c4432');
    } else {
      g.addColorStop(0, '#050816'); g.addColorStop(0.55, '#0e1734'); g.addColorStop(1, '#192648');
    }
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

    // Milky way / aurora ribbons
    if (mode === 'aurora' || mode === 'starry') {
      for (var a = 0; a < 3; a++) {
        var ag = ctx.createLinearGradient(0, 80 + a * 90, w, 200 + a * 80);
        ag.addColorStop(0, 'rgba(40,220,165,0)');
        ag.addColorStop(0.5, mode === 'aurora' ? 'rgba(65,240,180,0.26)' : 'rgba(130,165,255,0.12)');
        ag.addColorStop(1, 'rgba(90,130,255,0)');
        ctx.fillStyle = ag;
        ctx.beginPath();
        ctx.moveTo(0, 140 + a * 80);
        for (var x = 0; x <= w; x += 64) {
          ctx.lineTo(x, 130 + a * 85 + Math.sin(x * 0.008 + sec * 0.5 + a) * 38);
        }
        ctx.lineTo(w, 260 + a * 85); ctx.lineTo(0, 260 + a * 85); ctx.closePath(); ctx.fill();
      }
    }

    // Twinkling stars
    var sr = PL.rng(777);
    var starAlpha = mode === 'storm' ? 0.22 : 0.9;
    for (var s = 0; s < 220; s++) {
      var sx = sr() * w, sy = sr() * h * 0.88, sz = 0.7 + sr() * 1.9;
      var tw = 0.45 + 0.55 * Math.sin(sec * (1.5 + sr() * 2.5) + s);
      ctx.fillStyle = 'rgba(255,248,230,' + (starAlpha * tw).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(sx, sy, sz, 0, PI * 2); ctx.fill();
    }

    // Glowing Full Moon
    if (mode !== 'storm') {
      var mx = 340 + Math.sin(sec * 0.03) * 40, my = 145;
      var mg = ctx.createRadialGradient(mx, my, 4, mx, my, 76);
      mg.addColorStop(0, 'rgba(255,250,232,0.98)');
      mg.addColorStop(0.32, 'rgba(245,234,198,0.88)');
      mg.addColorStop(0.4, 'rgba(190,210,255,0.22)');
      mg.addColorStop(1, 'rgba(190,210,255,0)');
      ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, 76, 0, PI * 2); ctx.fill();
    }

    // Drifting nocturnal clouds
    var cr = PL.rng(303);
    var cloudCnt = mode === 'storm' ? 22 : 10;
    for (var ci = 0; ci < cloudCnt; ci++) {
      var cx = ((cr() * w + sec * (8 + (ci % 4) * 3)) % (w + 260)) - 130;
      var cy = 70 + cr() * 340, cw = 90 + cr() * 130, ch = 26 + cr() * 32;
      ctx.fillStyle = mode === 'storm' ? 'rgba(18,22,32,0.68)' : 'rgba(185,200,235,0.11)';
      ctx.beginPath(); ctx.ellipse(cx, cy, cw, ch, 0, 0, PI * 2); ctx.fill();
    }

    // Forked lightning bolt in storm mode!
    if (flash > 0.05) {
      ctx.fillStyle = 'rgba(210,230,255,' + (flash * 0.35).toFixed(2) + ')';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(240,248,255,' + Math.min(1, flash * 1.3).toFixed(2) + ')';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      var lx = 520, ly = 20; ctx.moveTo(lx, ly);
      for (var li = 0; li < 8; li++) { lx += ((li % 2 ? 1 : -1) * 28); ly += 52; ctx.lineTo(lx, ly); }
      ctx.stroke();
    }
  }

  function houseBannerTex(T, primary, accent, letter) {
    return canvasTex(T, 160, 512, function (c) {
      c.fillStyle = primary; c.fillRect(0, 0, 160, 512);
      c.fillStyle = accent; c.fillRect(0, 0, 14, 512); c.fillRect(146, 0, 14, 512); c.fillRect(0, 0, 160, 20);
      c.strokeStyle = accent; c.lineWidth = 5; c.strokeRect(28, 120, 104, 140);
      c.fillStyle = accent; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '700 84px Georgia, "Times New Roman", serif';
      c.fillText(letter, 80, 194);
      c.globalCompositeOperation = 'destination-out';
      c.beginPath(); c.moveTo(0, 512); c.lineTo(80, 452); c.lineTo(160, 512); c.fill();
    });
  }

  function build(T, scene, houses) {
    var K = Kit(T), hall = new T.Group(), r = PL.rng(20261132);
    scene.add(hall);

    var W = H.halfX * 2, L = H.maxZ - H.minZ, WALL_H = 10.6, ROOF_TOP = 16.4;
    var STONE = 0x9b8d78, STONE2 = 0x7c705e, OAK = 0x4b321e, OAK_LIGHT = 0x6b492d, DARK_TIMBER = 0x2e1e12, GOLD = 0xd6af54, SILVER = 0xcfd5dd;

    // 1. Flagstone Nave Floor, Raised Staff Dais & Stone Walls
    var floor = new T.Mesh(new T.PlaneGeometry(W, L), new T.MeshStandardMaterial({ map: flagstoneTex(T), roughness: 0.46, metalness: 0.06 }));
    floor.rotation.x = -PI / 2; hall.add(floor);

    var wMatSide = new T.MeshStandardMaterial({ map: stoneWallTex(T, [10, 3]), roughness: 0.92, color: 0xbcae98 });
    var wMatEnd = new T.MeshStandardMaterial({ map: stoneWallTex(T, [5, 4]), roughness: 0.92, color: 0xbcae98 });
    var wW = new T.Mesh(new T.PlaneGeometry(L, WALL_H), wMatSide); wW.position.set(-H.halfX, WALL_H / 2, 0); wW.rotation.y = PI / 2; hall.add(wW);
    var eW = new T.Mesh(new T.PlaneGeometry(L, WALL_H), wMatSide); eW.position.set(H.halfX, WALL_H / 2, 0); eW.rotation.y = -PI / 2; hall.add(eW);
    var nW = new T.Mesh(new T.PlaneGeometry(W, ROOF_TOP), wMatEnd); nW.position.set(0, ROOF_TOP / 2, H.minZ); hall.add(nW);
    var sW = new T.Mesh(new T.PlaneGeometry(W, ROOF_TOP), wMatEnd); sW.position.set(0, ROOF_TOP / 2, H.maxZ); sW.rotation.y = PI; hall.add(sW);

    // Enchanted Night-Sky Vaulted Ceiling above the Hammerbeam Trusses!
    var skyCv = enchantedSkyCanvas(), skyCtx = skyCv.getContext('2d');
    paintEnchantedSky(skyCtx, 'starry', 0, 0);
    var skyTex = new T.CanvasTexture(skyCv); skyTex.encoding = T.sRGBEncoding;
    var skyVault = new T.Mesh(new T.CylinderGeometry(10.8, 10.8, L + 0.4, 32, 1, true, -PI * 0.48, PI * 0.96), new T.MeshBasicMaterial({
      map: skyTex, side: T.BackSide, fog: false
    }));
    skyVault.rotation.z = PI / 2; skyVault.rotation.y = PI / 2; skyVault.position.y = 6.2;
    hall.add(skyVault);

    // 2. Eight Bays of Gothic Wall Buttresses, Tall Lancet Stained-Glass Windows & English Hammerbeam Roof Trusses!
    for (var bi = 0; bi <= 8; bi++) {
      var bz = -17.6 + bi * 4.4;
      [-1, 1].forEach(function (sd) {
        var wx = sd * (H.halfX - 0.25);
        K.box('matte', STONE2, 0.52, WALL_H, 0.58, wx, WALL_H / 2, bz);
        K.cyl('satin', STONE, 0.16, 0.18, WALL_H - 0.6, 10, wx - sd * 0.22, WALL_H / 2, bz);
        // Torch cresset on every pier
        K.box('metal', 0x221d18, 0.08, 0.36, 0.18, wx - sd * 0.34, 3.1, bz);
        K.sph('glow', 0xffc870, 0.11, wx - sd * 0.42, 3.35, bz, 0.85, 1.35, 0.85);
      });

      // English Hammerbeam Timber Roof Truss spanning overhead at each bay!
      [-1, 1].forEach(function (sd) {
        // Wall post + curved brace + horizontal hammerbeam + hammer post + principal rafter
        K.box('satin', DARK_TIMBER, 0.26, 2.4, 0.34, sd * (H.halfX - 0.38), WALL_H - 0.9, bz);
        K.box('satin', DARK_TIMBER, 2.6, 0.32, 0.34, sd * (H.halfX - 1.45), WALL_H + 0.25, bz);
        K.box('satin', DARK_TIMBER, 0.24, 2.2, 0.3, sd * (H.halfX - 2.55), WALL_H + 1.4, bz);
        K.box('satin', OAK, 2.2, 0.22, 0.26, sd * (H.halfX - 1.4), WALL_H - 0.55, bz, 0, 0, -sd * 0.68);
        K.box('satin', DARK_TIMBER, 7.6, 0.34, 0.36, sd * 4.85, WALL_H + 2.85, bz, 0, 0, -sd * 0.56);
      });
      // High collar beam tying the rafters while leaving the Enchanted Sky wide open between trusses!
      K.box('satin', DARK_TIMBER, 6.8, 0.32, 0.34, 0, WALL_H + 3.85, bz);

      // Tall Mullioned Gothic Windows between piers
      if (bi < 8) {
        var wz = bz + 2.2;
        [-1, 1].forEach(function (sd) {
          var wx2 = sd * (H.halfX - 0.08);
          K.box('matte', STONE2, 0.24, 5.6, 2.15, wx2, 6.2, wz);
          K.box('glow', 0x2c4678, 0.06, 5.2, 1.82, wx2 - sd * 0.05, 6.2, wz);
          [-0.45, 0.45].forEach(function (dz) { K.box('matte', STONE2, 0.14, 5.2, 0.09, wx2 - sd * 0.07, 6.2, wz + dz); });
          [4.8, 6.4, 7.8].forEach(function (wy) { K.box('matte', STONE2, 0.14, 0.08, 1.82, wx2 - sd * 0.07, wy, wz); });
        });
      }
    }

    // 3. Monumental North High-Table Gothic Tracery Window + Raised 3-Step Dais + Staff High Table + Golden Owl Lectern!
    for (var stp = 0; stp < 3; stp++) {
      var sdDepth = 6.8 - stp * 0.32;
      K.box('satin', STONE, W - 0.4, 0.22, sdDepth, 0, 0.11 + stp * 0.22, H.minZ + sdDepth / 2);
    }
    // Soaring 9-lancet Gothic Stained-Glass Tracery Window behind the Headmaster's throne!
    var northGlassTex = canvasTex(T, 512, 512, function (c) {
      var g = c.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, '#0d1b3e'); g.addColorStop(0.45, '#1e3c78'); g.addColorStop(0.85, '#2b5294'); g.addColorStop(1, '#16284c');
      c.fillStyle = g; c.fillRect(0, 0, 512, 512);
      // Stained glass rose & diamond lead-came lattice + heraldic gold/crimson medallions
      c.strokeStyle = 'rgba(12,14,20,0.65)'; c.lineWidth = 3;
      for (var d = -512; d < 1024; d += 32) {
        c.beginPath(); c.moveTo(d, 0); c.lineTo(d + 512, 512); c.moveTo(d + 512, 0); c.lineTo(d, 512); c.stroke();
      }
      var medCols = ['#c82834', '#229658', '#d9a424', '#3878e0'];
      for (var lx2 = 0; lx2 < 9; lx2++) {
        var cxm = 28 + lx2 * 57;
        c.fillStyle = medCols[lx2 % 4];
        c.beginPath(); c.arc(cxm, 140, 14, 0, PI * 2); c.fill();
        c.strokeStyle = '#f4d57c'; c.lineWidth = 2.5; c.stroke();
      }
      // Top glowing rose tracery roundel
      var rg2 = c.createRadialGradient(256, 68, 4, 256, 68, 54);
      rg2.addColorStop(0, '#fff2b8'); rg2.addColorStop(0.45, '#d99b2e'); rg2.addColorStop(1, 'rgba(30,60,120,0)');
      c.fillStyle = rg2; c.beginPath(); c.arc(256, 68, 54, 0, PI * 2); c.fill();
    });
    K.box('matte', STONE2, 11.4, 9.2, 0.34, 0, 6.8, H.minZ + 0.17);
    var nWinMesh = new T.Mesh(new T.PlaneGeometry(10.6, 8.4), new T.MeshBasicMaterial({ map: northGlassTex, fog: false }));
    nWinMesh.position.set(0, 6.8, H.minZ + 0.24);
    hall.add(nWinMesh);
    for (var m = -4; m <= 4; m++) K.box('matte', STONE2, 0.16, 8.4, 0.24, m * 1.18, 6.8, H.minZ + 0.28);
    [4.2, 6.6, 8.9].forEach(function (gy) { K.box('matte', STONE2, 10.6, 0.14, 0.24, 0, gy, H.minZ + 0.28); });

    // Staff High Table + Throne Chairs
    var dy = H.daisY;
    K.box('satin', OAK_LIGHT, 13.4, 0.12, 1.35, 0, dy + 0.82, -16.2);
    for (var sl = -3; sl <= 3; sl++) K.box('satin', OAK, 0.22, 0.78, 1.15, sl * 2.1, dy + 0.39, -16.2);
    // Headmaster's Grand Gilded High-Back Throne in the center + 8 Professors' Gothic chairs
    for (var ch = -4; ch <= 4; ch++) {
      var isHead = ch === 0, cx = ch * 1.42;
      K.box('satin', isHead ? GOLD : OAK, isHead ? 0.82 : 0.62, 0.08, 0.6, cx, dy + 0.5, -17.15);
      K.box('satin', isHead ? GOLD : OAK, isHead ? 0.84 : 0.62, isHead ? 2.15 : 1.35, 0.1, cx, dy + 0.5 + (isHead ? 1.07 : 0.67), -17.42);
      if (isHead) K.geo('metal', GOLD, new T.ConeGeometry(0.18, 0.45, 6), 0, dy + 2.82, -17.42);
    }

    // Iconic Golden Spread-Wing Owl Lectern at center front of the Dais!
    var lx = PL.LECTERN.x, lz = PL.LECTERN.z;
    K.box('matte', STONE2, 1.05, 0.18, 0.95, lx, dy + 0.09, lz);
    K.cyl('satin', OAK, 0.22, 0.3, 0.82, 14, lx, dy + 0.58, lz);
    // Sculpted gilded owl body, head & sweeping spread wings supporting the spellbook desk!
    K.sph('metal', GOLD, 0.22, lx, dy + 1.18, lz + 0.04, 0.95, 1.35, 0.85);
    K.sph('metal', GOLD, 0.14, lx, dy + 1.48, lz + 0.08);
    [-1, 1].forEach(function (sd) {
      K.box('metal', GOLD, 0.68, 0.28, 0.07, lx + sd * 0.42, dy + 1.34, lz + 0.04, 0.25, 0, -sd * 0.32);
      K.box('metal', GOLD, 0.48, 0.18, 0.06, lx + sd * 0.72, dy + 1.48, lz + 0.02, 0.25, 0, -sd * 0.48);
    });
    K.box('satin', OAK_LIGHT, 0.86, 0.05, 0.58, lx, dy + 1.54, lz - 0.06, 0.42, 0, 0);
    K.box('matte', 0xf6ebd0, 0.68, 0.04, 0.44, lx, dy + 1.58, lz - 0.06, 0.42, 0, 0);

    var lecternHit = new T.Mesh(new T.CylinderGeometry(0.85, 0.85, 2.1, 12), new T.MeshBasicMaterial({ visible: false }));
    lecternHit.position.set(lx, dy + 1.05, lz);
    lecternHit.userData = { lectern: true };
    hall.add(lecternHit);

    // 4. Four Giant Crystal House-Point Hourglasses on the NW Dais Wall!
    var hgx = PL.HOURGLASSES.x, hgz = PL.HOURGLASSES.z;
    K.box('satin', OAK, 3.4, 0.22, 0.82, hgx, dy + 0.11, hgz);
    K.box('satin', OAK, 3.4, 0.18, 0.82, hgx, dy + 3.18, hgz);
    [-1.58, -0.52, 0.52, 1.58].forEach(function (ox) {
      K.cyl('metal', GOLD, 0.045, 0.045, 3.0, 10, hgx + ox, dy + 1.68, hgz - 0.32);
      K.cyl('metal', GOLD, 0.045, 0.045, 3.0, 10, hgx + ox, dy + 1.68, hgz + 0.32);
    });
    var gemMeshes = [];
    houses.forEach(function (hs, hi) {
      var cx2 = hgx - 1.14 + hi * 0.76;
      // Upper & lower crystal hourglass bulbs
      K.cyl('glass', 0xdff4ff, 0.26, 0.05, 1.22, 20, cx2, dy + 2.38, hgz);
      K.cyl('glass', 0xdff4ff, 0.05, 0.26, 1.22, 20, cx2, dy + 1.02, hgz);
      K.geo('metal', GOLD, new T.TorusGeometry(0.075, 0.024, 8, 18), cx2, dy + 1.70, hgz, PI / 2);
      // Dynamic glowing gem column in the lower bulb (scales with House Points!)
      var gem = new T.Mesh(new T.CylinderGeometry(0.08, 0.23, 0.9, 18), new T.MeshStandardMaterial({
        color: hs.gemHex, emissive: hs.gemHex, emissiveIntensity: 0.65, roughness: 0.18, metalness: 0.2
      }));
      gem.position.set(cx2, dy + 0.72, hgz);
      hall.add(gem);
      gemMeshes.push(gem);
    });
    var hgHit = new T.Mesh(new T.BoxGeometry(3.6, 3.3, 1.1), new T.MeshBasicMaterial({ visible: false }));
    hgHit.position.set(hgx, dy + 1.65, hgz);
    hgHit.userData = { hourglass: true };
    hall.add(hgHit);

    // 5. Four 24-Meter House Oak Banquet Tables + Benches + Golden Plates, Goblets & Feast!
    PL.TABLES.forEach(function (tb) {
      var len = tb.z1 - tb.z0, cz = (tb.z0 + tb.z1) / 2;
      K.box('satin', OAK_LIGHT, 1.18, 0.09, len, tb.x, 0.78, cz);
      // Bench seats on both sides
      [-0.82, 0.82].forEach(function (bx) {
        K.box('satin', OAK, 0.36, 0.07, len - 0.4, tb.x + bx, 0.46, cz);
      });
      for (var tz = tb.z0 + 1.0; tz <= tb.z1 - 0.8; tz += 3.2) {
        K.box('satin', OAK, 0.96, 0.74, 0.14, tb.x, 0.38, tz);
        [-0.82, 0.82].forEach(function (bx) { K.box('satin', OAK, 0.28, 0.44, 0.1, tb.x + bx, 0.22, tz); });
      }
      // Golden plates, goblets, pumpkin pitchers & roast platters down all 24 meters!
      for (var fz = tb.z0 + 0.8; fz <= tb.z1 - 0.8; fz += 1.25) {
        [-0.34, 0.34].forEach(function (px) {
          K.cyl('metal', GOLD, 0.16, 0.13, 0.02, 12, tb.x + px, 0.835, fz);
          K.cyl('metal', GOLD, 0.045, 0.03, 0.13, 8, tb.x + px * 0.62, 0.89, fz + 0.22);
        });
        if (Math.round(fz) % 3 === 0) {
          K.cyl('metal', SILVER, 0.24, 0.2, 0.03, 14, tb.x, 0.84, fz);
          K.sph('satin', 0xb86b2b, 0.16, tb.x, 0.94, fz, 1.25, 0.78, 0.95); // Golden roast feast
        } else if (Math.round(fz) % 4 === 0) {
          K.cyl('metal', GOLD, 0.03, 0.08, 0.32, 8, tb.x, 0.98, fz);
          K.sph('glow', 0xffdb8c, 0.055, tb.x, 1.18, fz, 0.8, 1.3, 0.8);
        }
      }
    });

    // Hanging House Banners above the High Table & along the nave
    var banners = [];
    houses.forEach(function (hs, hi) {
      var bTex = houseBannerTex(T, hs.primary, hs.accent, hs.en.charAt(0));
      var bx = PL.TABLES[hi].x;
      [-14.2, 2.5].forEach(function (bz2) {
        var bm = new T.Mesh(new T.PlaneGeometry(1.45, 4.8), new T.MeshStandardMaterial({
          map: bTex, transparent: true, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.85
        }));
        bm.position.set(bx, 9.2, bz2);
        hall.add(bm);
        banners.push(bm);
      });
    });

    // 6. South Entrance Double Oak Doors back out to the Grand Staircase!
    K.box('matte', STONE2, 4.2, 4.6, 0.42, 0, 2.3, H.maxZ - 0.21);
    K.box('satin', OAK, 3.2, 4.0, 0.18, 0, 2.0, H.maxZ - 0.32);
    K.box('metal', 0x1e1b18, 0.06, 4.0, 0.22, 0, 2.0, H.maxZ - 0.33);
    [0.8, 2.1, 3.3].forEach(function (dy2) { K.box('metal', 0x1e1b18, 3.15, 0.12, 0.05, 0, dy2, H.maxZ - 0.42); });
    [-0.42, 0.42].forEach(function (rx) { K.geo('metal', GOLD, new T.TorusGeometry(0.15, 0.028, 8, 16), rx, 1.65, H.maxZ - 0.44); });
    var exitSign = new T.Mesh(new T.PlaneGeometry(2.1, 0.36), new T.MeshBasicMaterial({
      map: canvasTex(T, 512, 88, function (x) {
        x.fillStyle = '#20150d'; x.fillRect(0, 0, 512, 88);
        x.strokeStyle = '#d6af54'; x.lineWidth = 5; x.strokeRect(4, 4, 504, 80);
        x.fillStyle = '#fae5b2'; x.font = '600 36px "Songti SC", Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText('← 推门返回大阶梯塔', 256, 46);
      })
    }));
    exitSign.position.set(0, 4.45, H.maxZ - 0.44);
    exitSign.rotation.y = PI;
    hall.add(exitSign);

    var doorHit = new T.Mesh(new T.BoxGeometry(3.6, 4.2, 0.9), new T.MeshBasicMaterial({ visible: false }));
    doorHit.position.set(0, 2.1, H.maxZ - 0.35);
    doorHit.userData = { exitStairs: true };
    hall.add(doorHit);

    K.finish(hall);

    // 7. 280 Enchanted Floating Candles Drifting Over the Four House Tables!
    var NC = 280;
    var cMesh = new T.InstancedMesh(new T.CylinderGeometry(0.036, 0.042, 0.38, 7), new T.MeshStandardMaterial({
      color: 0xf6efe0, roughness: 0.55, emissive: 0x6e4618, emissiveIntensity: 0.65
    }), NC);
    var cData = [], fPos = new Float32Array(NC * 3);
    for (var ci = 0; ci < NC; ci++) {
      var cx3 = (r() - 0.5) * 14.8;
      var cz3 = -14.5 + r() * 31.0;
      var cy3 = 4.6 + r() * 4.8;
      cData.push({ x: cx3, y: cy3, z: cz3, ph: r() * 6.28, sp: 0.45 + r() * 0.65 });
    }
    hall.add(cMesh);
    var fGeo = new T.BufferGeometry();
    fGeo.setAttribute('position', new T.BufferAttribute(fPos, 3));
    var flames = new T.Points(fGeo, new T.PointsMaterial({
      map: glowTex(T), size: 0.62, transparent: true, blending: T.AdditiveBlending, depthWrite: false, color: 0xffdf9e, fog: false
    }));
    flames.frustumCulled = false;
    hall.add(flames);

    return {
      hall: hall,
      skyCtx: skyCtx,
      skyTex: skyTex,
      candles: { mesh: cMesh, data: cData },
      flames: flames,
      banners: banners,
      gemMeshes: gemMeshes,
      picks: [lecternHit, hgHit, doorHit]
    };
  }

  root.MagicHallBuild = { build: build, paintEnchantedSky: paintEnchantedSky };
})(window);
