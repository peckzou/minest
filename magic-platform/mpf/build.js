/* Minest · 国王十字车站 1:1 电影岛式月台 (King's Cross Platforms 9 & 10 -> Platform 9¾)
   Reproduces the exact film composition shot at King's Cross Station:
   1. Wide paved central Island Platform (x = -4.6..+4.6) with yellow tactile safety edges on BOTH left & right sides!
   2. Track 9 on the LEFT (x = -6.6) and Track 10 on the RIGHT (x = +6.6) — BOTH with full-scale British InterCity
      Commuter Trains (aerodynamic yellow warning nose, dark-blue/slate livery, lit passenger windows, pantographs)
      immediately visible from the moment you enter!
   3. Central spine of massive Victorian London-stock brick arch piers dividing Platform 9 & Platform 10, complete
      with blue-bordered [Platform 9] & [Platform 10] signs, overhead green cast-iron Victorian lattice footbridge
      with stairs, twin glazed arched barrel-vault roofs, benches & luggage trolleys.
   4. First-person wrought-iron luggage trolley carrying your brass-bound trunk + Hedwig snowy owl in a wire cage!
   5. Zone B (after charging through the 3rd brick pier): Platform 9¾ with the gleaming Scarlet 5972 Steam Locomotive
      & billowing white steam clouds! */
(function (root) {
  'use strict';
  var PL = root.MagicPlatformPlan, PI = Math.PI;
  var SURF = {
    matte: { roughness: 0.88 },
    satin: { roughness: 0.52 },
    gloss: { roughness: 0.2, metalness: 0.18 },
    metal: { roughness: 0.28, metalness: 0.88 },
    glass: { roughness: 0.1, metalness: 0.15, transparent: true, opacity: 0.36, depthWrite: false }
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
      cyl: function (cls, col, rt, rb, h, seg, x, y, z, rx, ry, rz) { K.geo(cls, col, new T.CylinderGeometry(rt, rb, h, seg || 14), x, y, z, rx, ry, rz); },
      sph: function (cls, col, r, x, y, z, sx, sy, sz) { K.geo(cls, col, new T.SphereGeometry(r, 14, 10), x, y, z, 0, 0, 0, sx, sy, sz); },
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
          o.name = 'mpf-' + cls;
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

  function londonBrickTex(T, rep) {
    // Authentic King's Cross soot-weathered yellow-ochre & russet London stock brick!
    return canvasTex(T, 512, 512, function (c) {
      var r = PL.rng(41), row = 0;
      c.fillStyle = '#483f35'; c.fillRect(0, 0, 512, 512);
      for (var y = 0; y < 512; y += 32, row++) {
        for (var x = (row % 2) * -48; x < 512; x += 96) {
          var v = 0.76 + r() * 0.34;
          var warm = r() < 0.35;
          var R = warm ? 172 : 162, G = warm ? 112 : 132, B = warm ? 78 : 88;
          c.fillStyle = 'rgb(' + Math.round(R * v) + ',' + Math.round(G * v) + ',' + Math.round(B * v) + ')';
          c.fillRect(x + 2, y + 2, 92, 28);
        }
      }
    }, rep);
  }

  function islandPavingTex(T, rep) {
    return canvasTex(T, 512, 512, function (c) {
      var r = PL.rng(73);
      c.fillStyle = '#3c3a37'; c.fillRect(0, 0, 512, 512);
      for (var y = 0; y < 512; y += 64) for (var x = 0; x < 512; x += 64) {
        var v = 0.84 + r() * 0.22;
        c.fillStyle = 'rgb(' + Math.round(124 * v) + ',' + Math.round(118 * v) + ',' + Math.round(110 * v) + ')';
        c.fillRect(x + 2, y + 2, 60, 60);
      }
      // Yellow safety tactile strips along BOTH Left (Platform 9) and Right (Platform 10) edges!
      c.fillStyle = '#e2b432';
      c.fillRect(8, 0, 18, 512);
      c.fillRect(486, 0, 18, 512);
      c.fillStyle = '#f2efe6';
      c.fillRect(28, 0, 6, 512);
      c.fillRect(478, 0, 6, 512);
    }, rep);
  }

  function steamPuffTex(T) {
    return canvasTex(T, 128, 128, function (c) {
      var g = c.createRadialGradient(64, 64, 4, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,252,246,0.75)');
      g.addColorStop(0.45, 'rgba(235,240,248,0.35)');
      g.addColorStop(1, 'rgba(220,230,240,0)');
      c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    });
  }

  function signTex(T, bg, fg, border, mainText, subText) {
    return canvasTex(T, 512, 192, function (c) {
      c.fillStyle = bg; c.fillRect(0, 0, 512, 192);
      c.strokeStyle = border; c.lineWidth = 8; c.strokeRect(10, 10, 492, 172);
      c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '700 64px "Avenir Next", Georgia, sans-serif';
      c.fillText(mainText, 256, subText ? 76 : 96);
      if (subText) {
        c.font = '600 30px "Songti SC", Georgia, serif';
        c.fillText(subText, 256, 142);
      }
    });
  }

  /* Build British Rail InterCity 125/225 Commuter Train (parked on Track 9 Left & Track 10 Right in King's Cross!) */
  function buildBritishRailTrain(K, tx, zHead, dirZ, liveryHex) {
    // dirZ = +1 means nose faces +z (towards viewer!), carriages trail behind toward -z
    var Y0 = -0.58; // Rail height below platform (0)
    var YELLOW = 0xf2be1a, DARK = 0x1b2028, ROOF = 0x484e58, STRIPE = 0xd62828, SILVER = 0xcfd5de;

    // 1. Sloped Aerodynamic Power-Car Locomotive (length 7.6m) with British Rail Yellow Warning Nose!
    var cz0 = zHead - dirZ * 3.8;
    K.box('satin', DARK, 2.55, 0.42, 7.6, tx, Y0 + 0.58, cz0);
    K.box('gloss', liveryHex, 2.68, 2.15, 6.4, tx, Y0 + 1.85, cz0 - dirZ * 0.55);
    K.box('gloss', STRIPE, 2.70, 0.22, 6.42, tx, Y0 + 1.25, cz0 - dirZ * 0.55);
    K.box('gloss', 0xedeff2, 2.69, 0.14, 6.42, tx, Y0 + 1.44, cz0 - dirZ * 0.55);
    K.cyl('satin', ROOF, 1.34, 1.34, 6.4, 16, tx, Y0 + 2.92, cz0 - dirZ * 0.55, PI / 2, 0, 0);

    // Iconic Slanted Yellow Nose Cone & Dark Driver's Cab Windscreen facing the viewer!
    var nz = zHead - dirZ * 0.45;
    K.box('gloss', YELLOW, 2.62, 1.35, 1.25, tx, Y0 + 1.45, nz);
    K.box('gloss', YELLOW, 2.52, 0.95, 1.15, tx, Y0 + 2.38, nz - dirZ * 0.32, dirZ * 0.48, 0, 0);
    K.box('satin', 0x11161e, 2.18, 0.72, 0.12, tx, Y0 + 2.52, nz + dirZ * 0.08, dirZ * 0.48, 0, 0);
    // Twin glowing halogen headlights + red marker lights on yellow nose!
    [-0.78, 0.78].forEach(function (hx) {
      K.box('satin', DARK, 0.48, 0.24, 0.08, tx + hx, Y0 + 1.22, nz + dirZ * 0.62);
      K.sph('glow', 0xfff8d6, 0.09, tx + hx - 0.08, Y0 + 1.22, nz + dirZ * 0.66);
      K.sph('glow', 0xff3b30, 0.06, tx + hx + 0.11, Y0 + 1.22, nz + dirZ * 0.66);
    });
    // Roof pantograph arms
    K.box('metal', SILVER, 1.4, 0.06, 1.8, tx, Y0 + 3.45, cz0 - dirZ * 1.8);
    K.cyl('metal', SILVER, 0.025, 0.025, 1.8, 6, tx, Y0 + 3.95, cz0 - dirZ * 1.2, 0.55, 0, 0);

    // 2. Three Connected Mark-4 Passenger Carriages stretching down the platform!
    for (var ci = 0; ci < 3; ci++) {
      var ccz = zHead - dirZ * (12.2 + ci * 9.2);
      K.box('satin', DARK, 2.55, 0.42, 8.9, tx, Y0 + 0.58, ccz);
      K.box('gloss', liveryHex, 2.68, 2.15, 8.95, tx, Y0 + 1.85, ccz);
      K.box('gloss', STRIPE, 2.70, 0.20, 8.96, tx, Y0 + 1.25, ccz);
      K.box('gloss', 0xedeff2, 2.69, 0.82, 8.96, tx, Y0 + 2.15, ccz); // Light window band
      K.cyl('satin', ROOF, 1.34, 1.34, 8.95, 16, tx, Y0 + 2.92, ccz, PI / 2, 0, 0);
      // Warm lit passenger windows & sliding doors facing the platform!
      var sideSign = tx < 0 ? 1 : -1;
      for (var wi = -3; wi <= 3; wi++) {
        if (Math.abs(wi) === 3) {
          // Orange/red automatic sliding passenger door
          K.box('gloss', STRIPE, 0.06, 1.92, 0.88, tx + sideSign * 1.35, Y0 + 1.76, ccz + wi * 1.18);
          K.box('glow', 0xdceeff, 0.07, 0.72, 0.56, tx + sideSign * 1.355, Y0 + 2.15, ccz + wi * 1.18);
        } else {
          K.box('glow', 0xffeec8, 0.06, 0.68, 0.96, tx + sideSign * 1.355, Y0 + 2.15, ccz + wi * 1.18);
        }
      }
      // Steel wheel bogies
      [-3.1, 3.1].forEach(function (bz) {
        [-0.55, 0.55].forEach(function (wz) {
          K.cyl('metal', 0x32363e, 0.42, 0.42, 0.14, 14, tx + sideSign * 0.95, Y0 + 0.42, ccz + bz + wz, 0, 0, PI / 2);
        });
      });
    }
  }

  function buildCleanTrolley(T) {
    var K = Kit(T), tg = new T.Group();
    var IRON = 0x262a30, LEATHER = 0x6e3a1e, BRASS = 0xd6b054, WHITE = 0xf8f9fc;
    K.cyl('metal', IRON, 0.022, 0.022, 0.78, 12, 0, 0.96, -0.54, 0, 0, PI / 2);
    [-0.37, 0.37].forEach(function (sx) {
      K.cyl('metal', IRON, 0.02, 0.02, 0.72, 10, sx, 0.62, -0.60, 0.18, 0, 0);
      K.cyl('metal', IRON, 0.022, 0.022, 1.05, 10, sx, 0.26, -1.10, PI / 2, 0, 0);
      [-0.74, -1.50].forEach(function (wz) {
        K.cyl('matte', 0x1a1c20, 0.11, 0.11, 0.05, 14, sx, 0.11, wz, 0, 0, PI / 2);
        K.cyl('metal', BRASS, 0.05, 0.05, 0.06, 10, sx, 0.11, wz, 0, 0, PI / 2);
      });
    });
    K.box('metal', IRON, 0.76, 0.04, 1.04, 0, 0.26, -1.10);
    K.box('satin', LEATHER, 0.72, 0.38, 0.56, 0, 0.47, -1.14);
    [-0.22, 0.22].forEach(function (bx) { K.box('metal', 0x3b2314, 0.06, 0.39, 0.58, bx, 0.47, -1.14); });
    K.box('metal', BRASS, 0.74, 0.035, 0.58, 0, 0.53, -1.14);
    K.box('matte', 0x8a1820, 0.26, 0.11, 0.38, -0.20, 0.72, -1.12, 0, 0.18, 0);
    K.box('matte', 0xe0b23a, 0.27, 0.04, 0.09, -0.20, 0.76, -1.04, 0, 0.18, 0);

    var cx = 0.12, cy = 0.66, cz = -1.16;
    K.cyl('metal', BRASS, 0.21, 0.22, 0.04, 18, cx, cy + 0.02, cz);
    K.geo('metal', BRASS, new T.TorusGeometry(0.20, 0.008, 6, 20), cx, cy + 0.22, cz, PI / 2);
    for (var i = 0; i < 6; i++) {
      var a = (i / 6) * PI;
      K.geo('metal', BRASS, new T.TorusGeometry(0.20, 0.007, 5, 18, PI), cx, cy + 0.22, cz, 0, a, 0);
      var ba = (i / 6) * PI * 2;
      K.cyl('metal', BRASS, 0.006, 0.006, 0.20, 6, cx + Math.cos(ba) * 0.20, cy + 0.12, cz + Math.sin(ba) * 0.20);
    }
    K.geo('metal', BRASS, new T.TorusGeometry(0.04, 0.008, 6, 14), cx, cy + 0.45, cz);
    K.sph('matte', WHITE, 0.095, cx, cy + 0.16, cz, 0.9, 1.35, 0.95);
    K.sph('matte', WHITE, 0.072, cx, cy + 0.29, cz + 0.01);
    [-0.026, 0.026].forEach(function (ex) {
      K.sph('glow', 0xf5b828, 0.016, cx + ex, cy + 0.30, cz + 0.072);
      K.sph('matte', 0x111114, 0.009, cx + ex, cy + 0.30, cz + 0.082);
    });
    K.geo('matte', 0x36322e, new T.ConeGeometry(0.014, 0.035, 6), cx, cy + 0.28, cz + 0.085, PI / 2, 0, 0);
    K.finish(tg);
    return tg;
  }

  function build(T, scene, opts) {
    opts = opts || {};
    var muggle = new T.Group(), magic = new T.Group();
    scene.add(muggle);
    scene.add(magic);

    var bTex = londonBrickTex(T, [2, 3]), wallBrick = londonBrickTex(T, [10, 3]), islTex = islandPavingTex(T, [1, 10]);
    var brickMat = new T.MeshStandardMaterial({ map: bTex, roughness: 0.88 });
    var wallBrickMat = new T.MeshStandardMaterial({ map: wallBrick, roughness: 0.9 });
    var IRON_GREEN = 0x224236, CREAM = 0xeae2cf, SCARLET = 0xa8161e, BLACK_IRON = 0x181b1f, GOLD = 0xd8b04c;

    /* ============================================================================
       ZONE A: 1:1 KING'S CROSS ISLAND PLATFORM 9 & 10 WITH TRAINS ON BOTH TRACKS!
       ============================================================================ */
    var KM = Kit(T);

    // 1. Central Paved Island Platform (width 9.4m: x = -4.7..+4.7, length 44m: z = -18..+26)
    var pDeck = new T.Mesh(new T.BoxGeometry(9.4, 0.72, 44), new T.MeshStandardMaterial({ map: islTex, roughness: 0.62 }));
    pDeck.position.set(0, -0.36, 4.0);
    muggle.add(pDeck);

    // 2. Track 9 (LEFT x = -6.6) & Track 10 (RIGHT x = +6.6) + Outer Far Platforms & Brick Train-Shed Walls!
    KM.box('matte', 0x242220, 28, 0.12, 44, 0, -0.76, 4.0); // Trackbed ballast
    [-6.6, 6.6].forEach(function (tx) {
      for (var sl = -17; sl <= 25; sl += 0.8) KM.box('satin', 0x423224, 2.3, 0.1, 0.22, tx, -0.68, sl);
      [-0.72, 0.72].forEach(function (rx) { KM.box('metal', 0x9fa8b4, 0.08, 0.12, 44, tx + rx, -0.58, 4.0); });
      // Overhead 25kV catenary wire above each track
      KM.cyl('metal', 0x333840, 0.015, 0.015, 44, 6, tx, 4.45, 4.0, PI / 2, 0, 0);
    });
    // Outer side platforms & Victorian brick side walls at x = ±12.5 so the whole double-span King's Cross hall is enclosed!
    [-11.2, 11.2].forEach(function (ox) {
      KM.box('matte', 0x6b665e, 3.2, 0.72, 44, ox, -0.36, 4.0);
      var ow = new T.Mesh(new T.PlaneGeometry(44, 8.8), wallBrickMat);
      ow.position.set(ox + (ox < 0 ? -1.5 : 1.5), 4.1, 4.0);
      ow.rotation.y = ox < 0 ? PI / 2 : -PI / 2;
      muggle.add(ow);
    });

    // 3. TWO FULL-SCALE BRITISH INTERCITY TRAINS VISIBLE IMMEDIATELY ON LEFT (TRACK 9) & RIGHT (TRACK 10)!
    buildBritishRailTrain(KM, -6.6, 15.2, 1, 0x1d3558); // Track 9 Train on the Left (InterCity Executive Blue/Grey + Yellow Nose!)
    buildBritishRailTrain(KM,  6.6, 11.8, 1, 0x243b4a); // Track 10 Train on the Right (GNER/East-Coast Navy + Red Stripe + Yellow Nose!)

    // 4. Twin Glazed Barrel-Vault King's Cross Roof Spans (Left span centered at -6.2, Right span centered at +6.2)
    [-6.2, 6.2].forEach(function (sx) {
      var glassVault = new T.Mesh(new T.CylinderGeometry(6.4, 6.4, 44, 24, 1, true, -PI * 0.48, PI * 0.96), new T.MeshBasicMaterial({
        color: 0xd8cdb4, transparent: true, opacity: 0.34, side: T.BackSide // Warm smoky yellow-tinted King's Cross roof glass!
      }));
      glassVault.rotation.z = PI / 2; glassVault.rotation.y = PI / 2; glassVault.position.set(sx, 6.4, 4.0);
      muggle.add(glassVault);
      for (var rz = -15; rz <= 23; rz += 5.5) {
        for (var a = 0; a <= 14; a++) {
          var ang = -PI * 0.46 + (a / 14) * PI * 0.92;
          KM.box('metal', IRON_GREEN, 0.22, 0.24, 0.24, sx + Math.sin(ang) * 6.2, 6.4 + Math.cos(ang) * 4.2, rz, 0, 0, -ang);
        }
      }
    });

    // 5. THE CENTRAL SPINE OF VICTORIAN BRICK ARCH PIERS DIVIDING PLATFORM 9 & PLATFORM 10!
    //    (Exactly like the movie: wide brick piers down the middle of the platform, arches between them, supporting the twin roofs!)
    var spandrelBeam = new T.Mesh(new T.BoxGeometry(2.5, 2.2, 44), brickMat);
    spandrelBeam.position.set(0, 6.2, 4.0);
    muggle.add(spandrelBeam);

    PL.MUGGLE_PIERS.forEach(function (pr, idx) {
      var pMesh = new T.Mesh(new T.BoxGeometry(pr.halfX * 2, 5.4, pr.halfZ * 2), brickMat);
      pMesh.position.set(0, 2.7, pr.z);
      muggle.add(pMesh);
      // Stone plinth & cornice cap on each brick pier
      KM.box('matte', 0x565048, pr.halfX * 2 + 0.14, 0.35, pr.halfZ * 2 + 0.14, 0, 0.175, pr.z);
      KM.box('matte', 0xa89b84, pr.halfX * 2 + 0.18, 0.22, pr.halfZ * 2 + 0.18, 0, 5.2, pr.z);

      // Platform 9 (left) & Platform 10 (right) signs mounted on the piers!
      if (idx === 1 || idx === 2) {
        [-1, 1].forEach(function (sd) {
          var sMesh = new T.Mesh(new T.PlaneGeometry(1.45, 0.54), new T.MeshBasicMaterial({
            map: signTex(T, '#f6f5f0', '#162848', '#1d468a', sd < 0 ? 'Platform 9' : 'Platform 10', sd < 0 ? '← 九号月台列车' : '十号月台列车 →')
          }));
          sMesh.position.set(sd * (pr.halfX + 0.55), 3.35, pr.z + pr.halfZ + 0.04);
          muggle.add(sMesh);
          KM.box('metal', IRON_GREEN, 0.9, 0.06, 0.06, sd * (pr.halfX + 0.35), 3.65, pr.z + pr.halfZ + 0.02);
        });
      }
    });

    // Subtle magical golden ripple on the South face (z = +0.47) of Pier #2 (at z = -0.8) — the 9¾ Portal Wall!
    var shimmerTex = canvasTex(T, 256, 256, function (c) {
      var g = c.createRadialGradient(128, 128, 8, 128, 128, 124);
      g.addColorStop(0, 'rgba(255,224,140,0.48)');
      g.addColorStop(0.55, 'rgba(255,180,80,0.16)');
      g.addColorStop(1, 'rgba(255,180,80,0)');
      c.fillStyle = g; c.fillRect(0, 0, 256, 256);
    });
    var barrierGlow = new T.Mesh(new T.PlaneGeometry(2.3, 3.2), new T.MeshBasicMaterial({
      map: shimmerTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false
    }));
    barrierGlow.position.set(0, 1.72, 0.48);
    muggle.add(barrierGlow);

    // Subtle brass plaque above the portal brick pier so players immediately spot which brick pier to charge into!
    var portalHint = new T.Mesh(new T.PlaneGeometry(1.9, 0.42), new T.MeshBasicMaterial({
      map: signTex(T, '#241812', '#fce6b2', '#d8b04c', '9  |  10', '↑ 对准这根红砖柱推车冲进去！')
    }));
    portalHint.position.set(0, 3.85, 0.49);
    muggle.add(portalHint);

    // 6. ICONIC GREEN VICTORIAN CAST-IRON LATTICE FOOTBRIDGE SPANNING OVERHEAD (from the film's Harry & Hagrid bridge scene!)
    var fbz = -5.2, fby = 4.55;
    KM.box('metal', IRON_GREEN, 24.0, 0.24, 2.6, 0, fby, fbz);
    [-1.25, 1.25].forEach(function (dz) {
      KM.box('metal', IRON_GREEN, 24.0, 1.25, 0.08, 0, fby + 0.68, fbz + dz);
      for (var lx = -11; lx <= 11; lx += 1.2) {
        KM.box('metal', CREAM, 0.06, 1.15, 0.1, lx, fby + 0.68, fbz + dz);
      }
    });
    // Hanging double-sided station clock under the footbridge
    KM.cyl('metal', IRON_GREEN, 0.04, 0.04, 0.85, 8, -2.4, fby - 0.42, fbz + 1.2);
    KM.cyl('satin', CREAM, 0.46, 0.46, 0.14, 24, -2.4, fby - 0.95, fbz + 1.2, PI / 2);
    KM.geo('metal', GOLD, new T.TorusGeometry(0.48, 0.045, 8, 24), -2.4, fby - 0.95, fbz + 1.28);

    KM.finish(muggle);

    /* ============================================================================
       ZONE B: PLATFORM 9¾ & THE SCARLET STEAM EXPRESS LOCOMOTIVE (5972)!
       ============================================================================ */
    var KG = Kit(T);
    var gFloor = new T.Mesh(new T.BoxGeometry(9.6, 0.72, 42), new T.MeshStandardMaterial({ map: islTex, roughness: 0.66 }));
    gFloor.position.set(-0.8, -0.36, -13.5); magic.add(gFloor);
    KG.box('matte', 0x262320, 8.0, 0.1, 42, 6.4, -0.68, -13.5);
    for (var sl2 = -33; sl2 <= 5; sl2 += 0.75) KG.box('satin', 0x422d1d, 2.4, 0.12, 0.24, 5.8, -0.60, sl2);
    [5.05, 6.55].forEach(function (rx2) { KG.box('metal', 0x9aa2ad, 0.09, 0.14, 42, rx2, -0.50, -13.5); });

    var mwWest = new T.Mesh(new T.PlaneGeometry(42, 8.8), wallBrickMat);
    mwWest.position.set(-5.6, 4.2, -13.5); mwWest.rotation.y = PI / 2; magic.add(mwWest);
    // Portal Brick Pier behind you at z = 0.2 so you can walk South back through it!
    var backPier = new T.Mesh(new T.BoxGeometry(3.2, 6.2, 1.4), brickMat);
    backPier.position.set(0, 3.1, 0.3); magic.add(backPier);
    var backGlow = new T.Mesh(new T.PlaneGeometry(2.3, 3.2), new T.MeshBasicMaterial({
      map: shimmerTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false
    }));
    backGlow.position.set(0, 1.72, -0.42); backGlow.rotation.y = PI; magic.add(backGlow);

    var mRoof = new T.Mesh(new T.CylinderGeometry(8.8, 8.8, 42, 28, 1, true, -PI * 0.48, PI * 0.96), new T.MeshBasicMaterial({
      color: 0x384b68, transparent: true, opacity: 0.45, side: T.BackSide
    }));
    mRoof.rotation.z = PI / 2; mRoof.rotation.y = PI / 2; mRoof.position.set(2.2, 5.6, -13.5); magic.add(mRoof);

    for (var mz = -3.0; mz >= -31.0; mz -= 5.6) {
      KG.cyl('metal', IRON_GREEN, 0.2, 0.24, 5.4, 12, -5.2, 2.7, mz);
      KG.cyl('metal', BLACK_IRON, 0.07, 0.11, 3.4, 10, -2.2, 1.7, mz);
      KG.sph('glow', 0xffe09e, 0.22, -2.2, 3.55, mz, 0.9, 1.25, 0.9);
      for (var ma = 0; ma <= 16; ma++) {
        var mang = -PI * 0.46 + (ma / 16) * PI * 0.92;
        KG.box('metal', IRON_GREEN, 0.26, 0.26, 0.26, 2.2 + Math.sin(mang) * 8.4, 5.6 + Math.cos(mang) * 4.4, mz, 0, 0, -mang);
      }
    }

    KG.box('metal', BLACK_IRON, 2.8, 0.08, 0.08, -0.8, 4.35, -6.5);
    var sign934 = new T.Mesh(new T.PlaneGeometry(2.55, 0.95), new T.MeshBasicMaterial({
      map: signTex(T, '#f6efe0', '#1c1815', '#7e1920', opts.platformSign || '9 ¾', opts.expressTitle || '魔法特快专列 · 11:00 发车'),
      side: T.DoubleSide
    }));
    sign934.position.set(-0.8, 3.78, -6.5); magic.add(sign934);

    // THE SCARLET 5972 STEAM LOCOMOTIVE & PASSENGER COACHES ON TRACK 9¾ (x = 5.8)!
    var ex = 5.8, ey = -0.42;
    KG.cyl('satin', BLACK_IRON, 0.92, 0.92, 1.9, 24, ex, ey + 1.95, -3.5, PI / 2, 0, 0);
    KG.cyl('gloss', SCARLET, 0.90, 0.90, 4.4, 24, ex, ey + 1.95, -6.6, PI / 2, 0, 0);
    [-5.0, -6.5, -8.0].forEach(function (bz) { KG.geo('metal', GOLD, new T.TorusGeometry(0.91, 0.024, 6, 28), ex, ey + 1.95, bz); });
    KG.cyl('metal', BLACK_IRON, 0.24, 0.28, 0.78, 16, ex, ey + 3.05, -3.1);
    KG.sph('metal', GOLD, 0.34, ex, ey + 2.92, -6.2, 1, 1.15, 1);
    KG.cyl('gloss', SCARLET, 0.72, 0.72, 0.08, 24, ex, ey + 1.95, -2.52, PI / 2, 0, 0);
    KG.box('gloss', SCARLET, 2.55, 0.36, 0.22, ex, ey + 0.78, -2.35);
    [-0.85, 0.85].forEach(function (bx2) { KG.cyl('metal', GOLD, 0.14, 0.14, 0.28, 14, ex + bx2, ey + 0.78, -2.18, PI / 2, 0, 0); });
    KG.sph('glow', 0xfff2b8, 0.18, ex, ey + 1.45, -2.42);
    KG.box('gloss', SCARLET, 2.55, 2.35, 1.95, ex, ey + 2.15, -9.6);
    KG.box('satin', BLACK_IRON, 2.7, 0.16, 2.2, ex, ey + 3.38, -9.6);
    [-4.8, -6.6, -8.4].forEach(function (wz) {
      [-1.08, 1.08].forEach(function (wx2) {
        KG.cyl('gloss', SCARLET, 0.72, 0.72, 0.14, 20, ex + wx2, ey + 0.72, wz, 0, 0, PI / 2);
        KG.geo('metal', 0xd6dce4, new T.TorusGeometry(0.72, 0.045, 6, 20), ex + wx2 + (wx2 > 0 ? 0.06 : -0.06), ey + 0.72, wz, 0, PI / 2, 0);
      });
    });
    KG.box('metal', 0xd6dce4, 0.06, 0.11, 3.9, ex - 1.18, ey + 0.68, -6.6);
    KG.box('gloss', SCARLET, 2.45, 1.65, 3.2, ex, ey + 1.55, -12.4);
    KG.box('matte', 0x1a1c1e, 2.2, 0.45, 2.8, ex, ey + 2.45, -12.4);

    [-18.2, -26.8].forEach(function (cz2) {
      KG.box('satin', BLACK_IRON, 2.55, 0.35, 7.8, ex, ey + 0.65, cz2);
      KG.box('gloss', SCARLET, 2.6, 1.25, 7.9, ex, ey + 1.45, cz2);
      KG.box('satin', CREAM, 2.58, 0.95, 7.86, ex, ey + 2.45, cz2);
      KG.box('gloss', SCARLET, 2.6, 0.28, 7.9, ex, ey + 3.02, cz2);
      KG.cyl('satin', 0x3b3e45, 1.32, 1.32, 7.95, 18, ex, ey + 3.08, cz2, PI / 2, 0, 0);
      for (var wi = -2; wi <= 2; wi++) {
        KG.box('glow', 0xffe4a8, 0.06, 0.72, 1.05, ex - 1.31, ey + 2.42, cz2 + wi * 1.42);
        KG.box('metal', GOLD, 0.08, 0.78, 0.06, ex - 1.32, ey + 2.42, cz2 + wi * 1.42 - 0.52);
      }
      [-2.6, 2.6].forEach(function (bz2) {
        KG.cyl('metal', BLACK_IRON, 0.42, 0.42, 0.14, 14, ex - 1.05, ey + 0.42, cz2 + bz2, 0, 0, PI / 2);
      });
    });

    var picks = [];
    PL.TRAIN_DOORS.forEach(function (td) {
      KG.box('satin', 0x3a2414, 0.12, 2.15, 0.92, ex - 1.30, ey + 1.92, td.z);
      KG.box('metal', GOLD, 0.45, 0.08, 1.05, ex - 1.52, 0.04, td.z);
      [-0.52, 0.52].forEach(function (dz) { KG.cyl('metal', GOLD, 0.022, 0.022, 1.45, 8, ex - 1.36, 1.35, td.z + dz); });
      var dPlaque = new T.Mesh(new T.PlaneGeometry(1.35, 0.28), new T.MeshBasicMaterial({
        map: signTex(T, '#241214', '#fbe4ae', '#d8b04c', td.label.split(' · ')[1], td.label.split(' · ')[0])
      }));
      dPlaque.position.set(ex - 1.38, 2.55, td.z);
      dPlaque.rotation.y = -PI / 2;
      magic.add(dPlaque);

      var hit = new T.Mesh(new T.BoxGeometry(1.4, 2.6, 1.4), new T.MeshBasicMaterial({ visible: false }));
      hit.position.set(ex - 1.45, 1.3, td.z);
      hit.userData = { door: td };
      magic.add(hit);
      picks.push(hit);
    });

    [[-3.6, -9.5], [-3.8, -18.0], [-3.5, -25.5]].forEach(function (st2, si) {
      KG.box('satin', 0x6b3b20, 1.05, 0.48, 0.66, st2[0], 0.24, st2[1], 0, 0.2 * (si - 1), 0);
      KG.box('satin', 0x422a1c, 0.85, 0.38, 0.54, st2[0] + 0.05, 0.67, st2[1], 0, -0.15, 0);
      KG.cyl('metal', GOLD, 0.22, 0.22, 0.38, 12, st2[0], 1.05, st2[1]);
    });

    KG.finish(magic);

    var NS = 65, sPos = new Float32Array(NS * 3), sSeed = [], sr = PL.rng(404);
    for (var si2 = 0; si2 < NS; si2++) {
      var isCyl = si2 < 22;
      sSeed.push({
        x0: isCyl ? 4.35 : 5.8, y0: isCyl ? 0.15 : 2.95, z0: isCyl ? (-3.8 - sr() * 2.5) : -3.1,
        vx: isCyl ? -1.35 : (-0.35 + (sr() - 0.5) * 0.5), vy: isCyl ? 0.45 : (1.35 + sr() * 0.7), vz: -0.45 - sr() * 0.8,
        ph: sr(), sp: 0.28 + sr() * 0.35
      });
    }
    var sGeo = new T.BufferGeometry();
    sGeo.setAttribute('position', new T.BufferAttribute(sPos, 3));
    var steam = new T.Points(sGeo, new T.PointsMaterial({
      map: steamPuffTex(T), size: 2.35, transparent: true, opacity: 0.58, depthWrite: false
    }));
    steam.frustumCulled = false;
    magic.add(steam);

    var trolley = buildCleanTrolley(T);
    scene.add(trolley);

    return {
      muggle: muggle,
      magic: magic,
      trolley: trolley,
      barrierGlow: barrierGlow,
      steam: steam,
      sSeed: sSeed,
      picks: picks
    };
  }

  root.MagicPlatformBuild = { build: build };
})(window);
