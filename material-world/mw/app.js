/* Minest · 我的物质世界 (Marble Archipelago Edition)
   - Handcrafted asymmetric Marble-style island disc: NW twin-crag mountain with cascading waterfall, central turquoise
     lagoon spanned by arched stone bridges, curving southern harbour with wooden pier & bobbing sailboats, outlying
     palm sandbars, and NE red-and-white headland lighthouse.
   - Vibrant sunlit Marble palette (cerulean-to-turquoise shallows, golden beaches, lush emerald meadows, warm ochre cliffs)
     with zero milky fog washout.
   - Eight distinct architectural landmark brand houses (Apple, Tesla, Coca-Cola, LEGO, Nike, IKEA, Nintendo, Pampers)
     plus 33 landscaped stone & timber coastal exhibit alcoves, winding flagstone trails, lanterns, benches & seagulls.
   - All 50 items are real binary glTF 2.0 (.glb) 3D models loaded via GLTFLoader. */
(function () {
  'use strict';
  var M = window.MaterialWorld, $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var reduced = false; try { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var canvas = $('gl'), renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    document.body.classList.add('no-gl'); listAll(); return;
  }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(46, 1, 0.15, 2400);

  // Crisp sunlit Marble lighting: bright warm sun + sky bounce + warm sand bounce (no milky fog!)
  scene.add(new THREE.HemisphereLight(0xf4f9ff, 0xd8c39e, 0.72));
  var sun = new THREE.DirectionalLight(0xfff5e0, 1.28);
  sun.position.set(175, 285, 155);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  var sc = sun.shadow.camera;
  sc.left = -225; sc.right = 225; sc.top = 225; sc.bottom = -225; sc.near = 40; sc.far = 680;
  sc.updateProjectionMatrix();
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.035;
  scene.add(sun);

  var fill = new THREE.DirectionalLight(0xcce6ff, 0.32);
  fill.position.set(-165, 115, -140);
  scene.add(fill);

  var world = new THREE.Group();
  scene.add(world);

  function mat(c, o) {
    return new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.72, metalness: 0.02 }, o || {}));
  }
  function mesh(g, m, x, y, z, parent) {
    var o = new THREE.Mesh(g, m);
    o.position.set(x || 0, y || 0, z || 0);
    o.castShadow = true;
    o.receiveShadow = true;
    (parent || world).add(o);
    return o;
  }
  function rnd(seed) {
    var a = seed | 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function smoothstep(e0, e1, x) {
    var t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }

  var L = M.layout();

  /* ---- 1. Grand 210m Marble Archipelago Heightfield & Multi-Tone Turquoise Sea (20 Estates + 500 Exhibits) ---- */
  var R_DISC = 210.0;

  var PADS = [];
  M.BRANDS.forEach(function (b) {
    var h = L.houses[b.id];
    var padH = (b.id === 'apple' || b.id === 'nike' || b.id === 'dreamcar') ? 2.55 : (b.id === 'ikea' || b.id === 'clun' || b.id === 'nasa') ? 2.85 : 2.05;
    var cols = Math.min(5, h.n);
    var half = Math.max(7.2, cols * 2.68 + 2.6) * 0.74;
    PADS.push({ x: h.x, z: h.z, rIn: Math.max(10.0, half + 4.2), rOut: Math.max(17.5, half + 11.5), h: padH });
    PADS.push({ x: h.x + Math.cos(h.a) * 8.5, z: h.z + Math.sin(h.a) * 8.5, rIn: 6.2, rOut: 12.2, h: padH - 0.08 });
  });
  // Smooth continuous ring-terrace for the 3 outer coastal promenades (r = 134..162) so terrainHeight is fast & level!
  function rawArchipelagoHeight(x, z) {
    var r = Math.hypot(x, z), ang = Math.atan2(z, x);
    if (r > R_DISC - 1.8) return -2.2;

    var coast = 169.5
      + 8.5 * Math.sin(ang * 2 + 0.4)
      + 5.5 * Math.cos(ang * 3 - 0.9)
      + 3.4 * Math.sin(ang * 5 + 1.7)
      + 1.8 * Math.cos(ang * 7 - 0.3);

    var h = -1.85 + smoothstep(coast + 9.5, coast - 8.5, r) * 3.55;
    h += Math.max(0, 1 - r / 160) * (0.95 + 0.75 * Math.sin(x * 0.032 + 0.5) * Math.cos(z * 0.032 - 0.3));

    // Outlying Marble Islets & Lighthouse Headland
    var dSE = Math.hypot(x - 162.0, z - 102.0);
    h = Math.max(h, -1.6 + smoothstep(22.0, 6.0, dSE) * 3.1);
    var dSW = Math.hypot(x + 164.0, z - 94.0);
    h = Math.max(h, -1.6 + smoothstep(19.5, 5.5, dSW) * 2.9);
    var dNE = Math.hypot(x - 154.0, z + 92.0);
    h = Math.max(h, -1.5 + smoothstep(22.5, 7.0, dNE) * 5.8);

    // Central Turquoise Lagoon (7, 6), Stream & Southern Harbour Bay (8, 174)
    var dLagoon = Math.hypot((x - 7.0) * 0.92, (z - 6.0) * 1.08);
    var lagoonCut = smoothstep(23.5, 9.0, dLagoon) * 3.45;
    var tStr = Math.max(0, Math.min(1, ((x + 22.0) * 29.0 + (z + 22.0) * 28.0) / (29.0 * 29.0 + 28.0 * 28.0)));
    var sx = -22.0 + tStr * 29.0 + Math.sin(tStr * Math.PI) * 3.8;
    var sz = -22.0 + tStr * 28.0 - Math.sin(tStr * Math.PI) * 2.8;
    var streamCut = smoothstep(6.2, 2.2, Math.hypot(x - sx, z - sz)) * 2.75;
    var dBay = Math.hypot((x - 8.0) * 1.1, (z - 175.0) * 0.72);
    var bayCut = smoothstep(24.0, 9.5, dBay) * 3.25;
    h -= Math.max(lagoonCut, streamCut, bayCut);

    // Soaring NW Marble Twin-Crag Mountain (-28.5, -30.5) inside the central park!
    var mx = x + 28.5, mz = z + 30.5, mr = Math.hypot(mx, mz), mang = Math.atan2(mz, mx);
    if (mr < 25.0) {
      var ridge = 1 + 0.16 * Math.sin(mang * 4 + 0.6) + 0.1 * Math.cos(mang * 7 - 1.2);
      var peak1 = Math.pow(Math.max(0, 1 - mr / (22.0 * ridge)), 1.55) * 30.5;
      peak1 += Math.sin(peak1 * 1.15) * 0.3;
      h += peak1;
    }
    var mr2 = Math.hypot(x + 15.0, z + 36.0);
    if (mr2 < 16.0) h += Math.pow(Math.max(0, 1 - mr2 / 15.5), 1.6) * 18.0;

    // Gently level the 3-lane coastal exhibit promenade band (r ~ 133..164, outside harbour gap)
    var wave = Math.sin(ang * 2 + 0.4) * 4.5 + Math.cos(ang * 3 - 0.9) * 2.8;
    var bandDist = Math.max(0, Math.max((134.5 + wave) - r, r - (160.5 + wave)));
    if (bandDist < 7.0 && !(Math.abs(x - 8.0) < 16 && z > 130)) {
      var wb = smoothstep(7.0, 1.5, bandDist);
      h = h * (1 - wb) + 1.68 * wb;
    }
    return h;
  }

  function terrainHeight(x, z) {
    var h = rawArchipelagoHeight(x, z);
    // Blend smoothly into flat terraced pads around houses & coastal exhibits
    var wSum = 0, hSum = 0;
    for (var i = 0; i < PADS.length; i++) {
      var p = PADS[i], d = Math.hypot(x - p.x, z - p.z);
      if (d < p.rOut) {
        var w = smoothstep(p.rOut, p.rIn, d);
        wSum += w;
        hSum += p.h * w;
      }
    }
    if (wSum > 0) {
      var target = hSum / wSum;
      var blend = Math.min(1, wSum);
      h = h * (1 - blend) + target * blend;
    }
    return h;
  }

  // Turned warm sandstone/oak Marble turntable base rim
  (function buildDiscAndSea() {
    var rimPts = [
      [0, -3.6], [R_DISC - 1.8, -3.6], [R_DISC - 0.35, -2.7], [R_DISC + 0.25, -1.5],
      [R_DISC + 0.25, 0.16], [R_DISC - 0.75, 0.28], [R_DISC - 1.25, -1.45], [0, -1.45]
    ];
    var rimGeo = new THREE.LatheGeometry(rimPts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), 144);
    rimGeo.computeVertexNormals();
    var rim = mesh(rimGeo, mat(0xe6d2ae, { roughness: 0.58 }), 0, 0, 0);
    rim.castShadow = false;

    // Fine Cartesian archipelago mesh trimmed cleanly to R_DISC - 0.9 (N = 224 keeps vertex indices < 65535!)
    var N = 224, span = (R_DISC - 0.95) * 2;
    var pos = [], col = [], idx = [];
    var cDeep = new THREE.Color(0x16688a);
    var cTurq = new THREE.Color(0x46c4bc);
    var cFoam = new THREE.Color(0xdaf4ec);
    var cSand = new THREE.Color(0xf5e5bc);
    var cGrass1 = new THREE.Color(0x88c85a);
    var cGrass2 = new THREE.Color(0x5da346);
    var cTerrace = new THREE.Color(0x98bf64);
    var cCliff1 = new THREE.Color(0xc7b099);
    var cCliff2 = new THREE.Color(0x9d8673);
    var cPeak = new THREE.Color(0xf2efe9);
    var tmp = new THREE.Color();

    for (var iz = 0; iz <= N; iz++) {
      var z0 = -span / 2 + (iz / N) * span;
      for (var ix = 0; ix <= N; ix++) {
        var x = -span / 2 + (ix / N) * span, z = z0;
        var r = Math.hypot(x, z);
        if (r > R_DISC - 0.95) {
          var cl = (R_DISC - 0.95) / r;
          x *= cl; z *= cl;
        }
        var y = terrainHeight(x, z);
        pos.push(x, y, z);

        // Painterly Marble color ramp (underwater seabed -> turquoise -> golden beach -> emerald hills -> ochre crags)
        if (y < -0.55) {
          tmp.copy(cDeep).lerp(cTurq, smoothstep(-1.55, -0.55, y));
        } else if (y < 0.08) {
          tmp.copy(cTurq).lerp(cFoam, smoothstep(-0.55, 0.08, y));
        } else if (y < 0.88) {
          tmp.copy(cSand);
        } else if (y < 1.38) {
          tmp.copy(cSand).lerp(cGrass1, smoothstep(0.88, 1.38, y));
        } else if (y < 3.6) {
          var nVal = (Math.sin(x * 0.13 + z * 0.11) + Math.cos(x * 0.07 - z * 0.15) + 2) * 0.25;
          tmp.copy(cGrass1).lerp(cGrass2, nVal);
          if (y > 2.2) tmp.lerp(cTerrace, smoothstep(2.2, 3.5, y) * 0.45);
        } else if (y < 15.5) {
          var ct = smoothstep(3.6, 8.2, y);
          var strata = (Math.sin(y * 2.1 + x * 0.15) + 1) * 0.5;
          tmp.copy(cGrass2).lerp(strata > 0.5 ? cCliff1 : cCliff2, ct);
        } else {
          tmp.copy(cCliff1).lerp(cPeak, smoothstep(15.5, 19.5, y));
        }
        if (tmp.convertSRGBToLinear) tmp.convertSRGBToLinear();
        col.push(tmp.r, tmp.g, tmp.b);
      }
    }

    for (var gz = 0; gz < N; gz++) {
      for (var gx = 0; gx < N; gx++) {
        var i0 = gz * (N + 1) + gx, i1 = i0 + 1, i2 = i0 + (N + 1), i3 = i2 + 1;
        idx.push(i0, i2, i1, i1, i2, i3);
      }
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    var land = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, metalness: 0.0 }));
    land.receiveShadow = true;
    land.castShadow = true;
    world.add(land);

    // Crystal clear translucent sea disc letting the glowing turquoise shallows & golden sandbars shine through!
    var water = mesh(new THREE.CylinderGeometry(R_DISC - 0.85, R_DISC - 0.85, 0.08, 144), new THREE.MeshStandardMaterial({
      color: 0x2b96b8, roughness: 0.14, metalness: 0.08, transparent: true, opacity: 0.68
    }), 0, 0.02, 0);
    water.castShadow = false;
  })();

  /* ---- 2. Waterfall, Bridges, Harbour Pier, Lighthouse, Windmill, Gazebo & Winding Paths ---- */
  var waterfallMats = [], boats = [], gulls = [], millBlades = null;
  (function buildLandmarksAndPaths() {
    var stone = mat(0xe6dfd1, { roughness: 0.78 });
    var cobble = mat(0xd8cfbe, { roughness: 0.82 });
    var timber = mat(0xb88b5e, { roughness: 0.72 });
    var darkWood = mat(0x7c5838, { roughness: 0.78 });

    // 1) Cascading Waterfall down the SE face of the NW Crag (-26.5, -26.5 -> -18.5, -18.5)
    var wfGroup = new THREE.Group();
    world.add(wfGroup);
    for (var wi = 0; wi < 7; wi++) {
      var t0 = wi / 7, t1 = (wi + 1) / 7;
      var wx = -26.5 + (t0 + t1) * 0.5 * 8.0, wz = -26.5 + (t0 + t1) * 0.5 * 8.0;
      var wy0 = terrainHeight(-26.5 + t0 * 8.0, -26.5 + t0 * 8.0) + 0.3;
      var wy1 = terrainHeight(-26.5 + t1 * 8.0, -26.5 + t1 * 8.0) + 0.18;
      var wh = Math.hypot(wy0 - wy1, 1.65);
      var wm = new THREE.MeshStandardMaterial({
        color: 0xcff6fa, emissive: 0x6cd8e8, emissiveIntensity: 0.35, roughness: 0.15, transparent: true, opacity: 0.82
      });
      waterfallMats.push(wm);
      var seg = mesh(new THREE.BoxGeometry(2.1 - wi * 0.06, wh, 0.36), wm, wx, (wy0 + wy1) * 0.5, wz, wfGroup);
      seg.rotation.y = Math.PI / 4;
      seg.rotation.x = Math.atan2(1.4, Math.max(0.2, wy0 - wy1));
      seg.castShadow = false;
    }
    var splash = mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.09, 32), mat(0xeafcfc, { emissive: 0x9ceaf2, emissiveIntensity: 0.3, roughness: 0.3 }), -18.0, 0.07, -18.0);
    splash.castShadow = false;

    // 2) Three Arched Stone & Timber Footbridges across the stream & central lagoon
    function buildBridge(cx, cz, yaw, len) {
      var bg = new THREE.Group();
      bg.position.set(cx, 0.15, cz);
      bg.rotation.y = yaw;
      world.add(bg);
      var steps = 16;
      for (var i = 0; i <= steps; i++) {
        var u = (i / steps) - 0.5;
        var bx = u * len, by = Math.cos(u * Math.PI) * 1.45 + 1.38;
        var plank = mesh(new THREE.BoxGeometry(len / steps + 0.1, 0.16, 3.2), i % 2 ? timber : stone, bx, by, 0, bg);
        plank.rotation.z = -Math.sin(u * Math.PI) * 0.26;
        if (i % 4 === 0) {
          [-1.46, 1.46].forEach(function (rz) {
            mesh(new THREE.BoxGeometry(0.14, 0.9, 0.14), darkWood, bx, by + 0.48, rz, bg);
          });
        }
      }
      [-1.46, 1.46].forEach(function (rz) {
        for (var j = 0; j < steps; j++) {
          var u0 = (j / steps) - 0.5, u1 = ((j + 1) / steps) - 0.5;
          var x0 = u0 * len, x1 = u1 * len;
          var y0 = Math.cos(u0 * Math.PI) * 1.45 + 2.2, y1 = Math.cos(u1 * Math.PI) * 1.45 + 2.2;
          var rl = mesh(new THREE.BoxGeometry(Math.hypot(x1 - x0, y1 - y0) + 0.06, 0.1, 0.1), darkWood, (x0 + x1) / 2, (y0 + y1) / 2, rz, bg);
          rl.rotation.z = Math.atan2(y1 - y0, x1 - x0);
        }
      });
    }
    buildBridge(-7.5, -7.0, -Math.PI / 4, 12.5);
    buildBridge(7.0, 22.5, 0, 14.5);
    buildBridge(22.5, -2.5, Math.PI / 2, 11.5);

    // 3) Grand Southern Wooden Harbour Pier & Sailboats (x = 8.0, z = 148..190)
    var pier = new THREE.Group();
    world.add(pier);
    for (var pz = 148.0; pz <= 190.0; pz += 0.85) {
      mesh(new THREE.BoxGeometry(4.6, 0.16, 0.68), timber, 8.0, 1.32, pz, pier);
      if (Math.round(pz * 2) % 6 === 0) {
        [-1.95, 1.95].forEach(function (px) {
          mesh(new THREE.CylinderGeometry(0.17, 0.19, 2.9, 10), darkWood, 8.0 + px, 0.2, pz, pier);
        });
      }
    }
    [[6.0, 160.0], [10.0, 174.0], [6.0, 189.0]].forEach(function (lp) {
      mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.4, 10), darkWood, lp[0], 2.45, lp[1], pier);
      mesh(new THREE.SphereGeometry(0.25, 14, 12), mat(0xfff0c2, { emissive: 0xffcf70, emissiveIntensity: 0.75 }), lp[0], 3.7, lp[1], pier);
    });

    // World Expo Welcome Arch & Festive Expo Pennant Flags at the Landfall of the Harbour Pier (x = 8.0, z = 148.0)!
    var archG = new THREE.Group();
    archG.position.set(8.0, terrainHeight(8.0, 148.0), 148.0);
    world.add(archG);
    [-3.6, 3.6].forEach(function (ax) {
      mesh(new THREE.CylinderGeometry(0.26, 0.32, 6.2, 14), mat(0xf6f2e8, { roughness: 0.35 }), ax, 3.1, 0, archG);
      mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.35, 14), mat(0xd8b454, { roughness: 0.3, metalness: 0.7 }), ax, 0.18, 0, archG);
    });
    mesh(new THREE.BoxGeometry(8.8, 0.85, 0.65), mat(0x1c2536, { roughness: 0.4 }), 0, 6.1, 0, archG);
    mesh(new THREE.BoxGeometry(9.2, 0.16, 0.85), mat(0xd8b454, { roughness: 0.3, metalness: 0.75 }), 0, 6.58, 0, archG);
    var expoSign = mesh(new THREE.PlaneGeometry(7.2, 0.68), new THREE.MeshBasicMaterial({
      map: fasciaTexture('WORLD MATERIAL EXPO', '#f7e5b4', '海岛物质世界博览会 · 20 馆 24 展廊'), transparent: true
    }), 0, 6.1, 0.34, archG);
    expoSign.castShadow = false;
    var expoSignBack = mesh(new THREE.PlaneGeometry(7.2, 0.68), new THREE.MeshBasicMaterial({
      map: fasciaTexture('WORLD MATERIAL EXPO', '#f7e5b4', '海岛物质世界博览会 · 20 馆 24 展廊'), transparent: true
    }), 0, 6.1, -0.34, archG);
    expoSignBack.rotation.y = Math.PI;
    // Festive World Expo Flagpoles flanking the central lagoon plaza!
    var flagCols = [0xd93832, 0x2b6cb0, 0xf2b824, 0x2fa56b, 0x7b3fa0, 0xe86828];
    for (var fp = 0; fp < 12; fp++) {
      var fang = (fp / 12) * Math.PI * 2;
      var fx = 7.0 + Math.cos(fang) * 28.5, fz = 6.0 + Math.sin(fang) * 28.5, fy = terrainHeight(fx, fz);
      if (fy > 1.1 && fy < 3.5) {
        mesh(new THREE.CylinderGeometry(0.05, 0.07, 5.2, 8), mat(0xe8e6e0, { metalness: 0.5, roughness: 0.3 }), fx, fy + 2.5, fz);
        mesh(new THREE.BoxGeometry(1.15, 0.62, 0.03), mat(flagCols[fp % flagCols.length], { roughness: 0.6 }), fx + 0.58, fy + 4.65, fz);
      }
    }

    // Sailboats moored by the pier & Marina Bay & drifting across the grand turquoise archipelago
    [[16.5, 182.0, 0.35, 0xd9483b], [-1.5, 185.0, -0.45, 0x2b6cb0], [178.0, -18.0, 1.85, 0xe89b2d], [-176.0, 26.0, 2.75, 0x2f8f78], [132.0, 122.0, -1.1, 0x7c4dff], [-130.0, -112.0, 0.9, 0xe65100]].forEach(function (b) {
      var bg = new THREE.Group();
      bg.position.set(b[0], 0.08, b[1]);
      bg.rotation.y = b[2];
      bg.scale.setScalar(1.38);
      world.add(bg);
      var hull = mesh(new THREE.SphereGeometry(1.45, 20, 14), mat(0xf8f5ee, { roughness: 0.35 }), 0, 0.12, 0, bg);
      hull.scale.set(1.65, 0.32, 0.55);
      var stripe = mesh(new THREE.BoxGeometry(3.8, 0.1, 1.3), mat(b[3], { roughness: 0.4 }), 0, 0.24, 0, bg);
      stripe.scale.set(0.95, 1, 0.95);
      mesh(new THREE.CylinderGeometry(0.05, 0.065, 4.1, 10), timber, 0.15, 2.2, 0, bg);
      var s1 = new THREE.Shape(); s1.moveTo(0, 0); s1.lineTo(-1.85, 0.12); s1.lineTo(0, 3.45); s1.closePath();
      mesh(new THREE.ExtrudeGeometry(s1, { depth: 0.025, bevelEnabled: false }), mat(0xfffdf8, { roughness: 0.75, side: THREE.DoubleSide }), 0.08, 0.52, -0.01, bg);
      var s2 = new THREE.Shape(); s2.moveTo(0, 0); s2.lineTo(1.25, 0.08); s2.lineTo(0, 2.85); s2.closePath();
      mesh(new THREE.ExtrudeGeometry(s2, { depth: 0.02, bevelEnabled: false }), mat(b[3], { roughness: 0.7, side: THREE.DoubleSide }), 0.24, 0.58, -0.01, bg);
      boats.push({ g: bg, phase: b[0] * 0.3 + b[1] * 0.2, baseRot: b[2] });
    });

    // 4) Iconic Red-and-White Striped Marble Lighthouse on NE Rocky Headland (154, -92)
    var lh = new THREE.Group();
    lh.position.set(154.0, terrainHeight(154.0, -92.0) - 0.12, -92.0);
    lh.scale.setScalar(1.45);
    world.add(lh);
    mesh(new THREE.CylinderGeometry(1.85, 2.15, 0.85, 28), cobble, 0, 0.42, 0, lh);
    for (var li = 0; li < 5; li++) {
      var rBot = 1.45 - li * 0.1, rTop = 1.35 - li * 0.1;
      mesh(new THREE.CylinderGeometry(rTop, rBot, 1.35, 28), mat(li % 2 === 0 ? 0xfaf7f0 : 0xd6362e, { roughness: 0.48 }), 0, 1.52 + li * 1.35, 0, lh);
    }
    mesh(new THREE.CylinderGeometry(1.18, 1.05, 0.24, 28), mat(0x2b3038, { metalness: 0.5 }), 0, 7.72, 0, lh);
    mesh(new THREE.TorusGeometry(1.12, 0.035, 8, 28), mat(0x2b3038), 0, 8.08, 0, lh).rotation.x = Math.PI / 2;
    mesh(new THREE.CylinderGeometry(0.78, 0.78, 1.15, 20), mat(0xfff2c2, { emissive: 0xffd268, emissiveIntensity: 0.8, roughness: 0.15 }), 0, 8.4, 0, lh);
    mesh(new THREE.ConeGeometry(1.02, 1.05, 28), mat(0xd6362e, { roughness: 0.4 }), 0, 9.45, 0, lh);
    mesh(new THREE.BoxGeometry(2.8, 1.9, 2.2), mat(0xf6f2e8, { roughness: 0.75 }), -2.4, 1.1, 1.2, lh);
    var lRoof = mesh(new THREE.ConeGeometry(2.1, 1.2, 4), mat(0xc85a3a, { roughness: 0.65 }), -2.4, 2.65, 1.2, lh);
    lRoof.rotation.y = Math.PI / 4;

    // 5) Hillside Stone Windmill (-32, 14) & Lagoon Lakeside Belvedere Gazebo (17, 11) filling the 3x parklands!
    var wmGroup = new THREE.Group();
    wmGroup.position.set(-32.0, terrainHeight(-32.0, 14.0) - 0.08, 14.0);
    wmGroup.rotation.y = 0.65;
    world.add(wmGroup);
    mesh(new THREE.CylinderGeometry(2.1, 2.5, 0.7, 20), cobble, 0, 0.35, 0, wmGroup);
    mesh(new THREE.CylinderGeometry(1.42, 1.95, 5.4, 20), mat(0xf6f2e8, { roughness: 0.72 }), 0, 3.35, 0, wmGroup);
    mesh(new THREE.ConeGeometry(1.65, 1.55, 20), mat(0x5c4636, { roughness: 0.75 }), 0, 6.8, 0, wmGroup);
    millBlades = new THREE.Group();
    millBlades.position.set(0, 5.65, 1.62);
    wmGroup.add(millBlades);
    mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.5, 12), darkWood, 0, 0, 0, millBlades).rotation.x = Math.PI / 2;
    for (var mb = 0; mb < 4; mb++) {
      var arm = new THREE.Group(); arm.rotation.z = mb * Math.PI / 2; millBlades.add(arm);
      mesh(new THREE.BoxGeometry(0.12, 3.4, 0.1), darkWood, 0, 1.75, 0.12, arm);
      mesh(new THREE.BoxGeometry(0.68, 2.65, 0.03), mat(0xfdfaf2, { roughness: 0.8 }), 0.36, 1.95, 0.14, arm).rotation.y = 0.16;
    }

    var gz = new THREE.Group();
    gz.position.set(17.5, terrainHeight(17.5, 10.5) - 0.05, 10.5);
    world.add(gz);
    mesh(new THREE.CylinderGeometry(2.8, 3.0, 0.32, 8), stone, 0, 0.16, 0, gz);
    for (var gi2 = 0; gi2 < 6; gi2++) {
      var ga2 = gi2 * Math.PI / 3;
      mesh(new THREE.CylinderGeometry(0.11, 0.12, 2.75, 10), mat(0xf8f5ee), Math.cos(ga2) * 2.35, 1.68, Math.sin(ga2) * 2.35, gz);
    }
    mesh(new THREE.CylinderGeometry(2.65, 2.65, 0.16, 6), mat(0xf8f5ee), 0, 3.12, 0, gz);
    mesh(new THREE.ConeGeometry(3.1, 1.45, 6), mat(0x4b8f8c, { roughness: 0.55 }), 0, 3.92, 0, gz);

    // 6) Organic Winding Flagstone Promenade + Estate Avenues (InstancedMesh = 1 draw call!)
    var stones = [];
    for (var pa = 0; pa < 240; pa++) {
      var pang = 1.72 + (pa / 240) * (Math.PI * 2 - 0.28);
      var pr = 142.5 + Math.sin(pang * 2 + 0.4) * 4.5 + Math.cos(pang * 3 - 0.9) * 2.8;
      var px0 = Math.cos(pang) * pr, pz0 = Math.sin(pang) * pr, py0 = terrainHeight(px0, pz0);
      if (py0 > 0.55) stones.push([px0, py0 + 0.03, pz0]);
    }
    var innerOrder = ['apple', 'nintendo', 'cocacola', 'lego', 'pampers', 'ikea', 'steinway', 'muji'];
    var outerOrder = ['tesla', 'leica', 'rolex', 'hermes', 'marina', 'sony', 'clun', 'dyson', 'camp', 'nike', 'nasa', 'dreamcar'];
    [innerOrder, outerOrder].forEach(function (ring) {
      for (var hi = 0; hi < ring.length; hi++) {
        var ha = L.houses[ring[hi]], hb = L.houses[ring[(hi + 1) % ring.length]];
        var ax = ha.x + Math.cos(ha.a) * 10.5, az = ha.z + Math.sin(ha.a) * 10.5;
        var bx0 = hb.x + Math.cos(hb.a) * 10.5, bz0 = hb.z + Math.sin(hb.a) * 10.5;
        var hDist = Math.hypot(bx0 - ax, bz0 - az), hSteps = Math.floor(hDist / 2.2);
        for (var hs = 0; hs <= hSteps; hs++) {
          var u2 = hs / hSteps, mx2 = ax + (bx0 - ax) * u2, mz2 = az + (bz0 - az) * u2, my2 = terrainHeight(mx2, mz2);
          if (my2 > 0.65 && my2 < 5.2) stones.push([mx2, my2 + 0.03, mz2]);
        }
      }
    });
    var stDummy = new THREE.Object3D(), stRnd = rnd(103);
    var stIm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.68, 0.74, 0.08, 10), stone, stones.length);
    stIm.receiveShadow = true;
    stones.forEach(function (s, idx2) {
      stDummy.position.set(s[0] + (stRnd() - 0.5) * 0.28, s[1], s[2] + (stRnd() - 0.5) * 0.28);
      stDummy.scale.set(0.88 + stRnd() * 0.48, 1, 0.78 + stRnd() * 0.42);
      stDummy.rotation.set(0, stRnd() * 3.14, 0);
      stDummy.updateMatrix();
      stIm.setMatrixAt(idx2, stDummy.matrix);
    });
    world.add(stIm);

    // 7) Circling White Seagulls above the harbour & crags
    for (var gi = 0; gi < 9; gi++) {
      var gull = new THREE.Group();
      var wingMat = mat(0xffffff, { roughness: 0.5, side: THREE.DoubleSide });
      var wL = mesh(new THREE.BoxGeometry(0.62, 0.03, 0.2), wingMat, -0.3, 0, 0, gull);
      var wR = mesh(new THREE.BoxGeometry(0.62, 0.03, 0.2), wingMat, 0.3, 0, 0, gull);
      wL.castShadow = false; wR.castShadow = false;
      world.add(gull);
      gulls.push({ g: gull, wL: wL, wR: wR, r: 24 + gi * 7.2, y: 18 + (gi % 3) * 4.2, sp: 0.18 + (gi % 3) * 0.04, ph: gi * 1.1 });
    }
  })();

  /* ---- 3. Lush Marble Flora: Coconut Palms, Lush Oaks, Blossom Trees, Pines, Lanterns & Benches ---- */
  (function buildFloraAndStreetscape() {
    var q = rnd(47);
    var bark = mat(0x745842, { roughness: 0.88 });
    var palmBark = mat(0x9a7b56, { roughness: 0.85 });
    var palmLeaf = mat(0x58a846, { roughness: 0.68, side: THREE.DoubleSide });

    function clearOfExhibits(x, z, padHouse, padThing) {
      var ok = true;
      Object.keys(L.houses).forEach(function (k) {
        var hh = L.houses[k];
        if (Math.hypot(hh.x - x, hh.z - z) < Math.max(padHouse, Math.max(7.2, hh.n * 2.68 + 2.6) * 0.74 + 4.2)) ok = false;
        if (Math.hypot(hh.x + Math.cos(hh.a) * 6.5 - x, hh.z + Math.sin(hh.a) * 6.5 - z) < 5.8) ok = false;
      });
      Object.keys(L.things).forEach(function (k) {
        var tt = L.things[k];
        if (Math.hypot(tt.x - x, tt.z - z) < padThing) ok = false;
      });
      Object.keys(L.racks || {}).forEach(function (k) {
        var rk = L.racks[k];
        if (Math.hypot(rk.x - x, rk.z - z) < rk.w * 0.65 + 4.5) ok = false;
      });
      return ok;
    }

    function addPalm(x, z, sc, leanAng) {
      var y = terrainHeight(x, z);
      if (y < 0.28 || y > 2.4) return;
      var g = new THREE.Group();
      g.position.set(x, y - 0.05, z);
      g.scale.setScalar(sc);
      g.rotation.y = leanAng;
      world.add(g);
      // Gracefully curved segmented coconut trunk
      for (var i = 0; i < 7; i++) {
        var t = i / 6;
        var seg = mesh(new THREE.CylinderGeometry(0.16 - t * 0.06, 0.19 - t * 0.06, 0.62, 10), palmBark, Math.sin(t * 1.1) * 0.65, 0.28 + i * 0.54, 0, g);
        seg.rotation.z = -0.18 * (1 - t * 0.3);
      }
      var topX = Math.sin(1.1) * 0.65, topY = 3.95;
      // Coconuts + 7 arching palm fronds
      for (var ci = 0; ci < 3; ci++) {
        var ca = ci * 2.1;
        mesh(new THREE.SphereGeometry(0.11, 10, 8), mat(0x6e4b2a), topX + Math.cos(ca) * 0.14, topY - 0.12, Math.sin(ca) * 0.14, g);
      }
      for (var fi = 0; fi < 7; fi++) {
        var fa = (fi / 7) * Math.PI * 2;
        var fg = new THREE.Group();
        fg.position.set(topX, topY, 0);
        fg.rotation.y = fa;
        var blade = mesh(new THREE.SphereGeometry(0.95, 12, 8), palmLeaf, 0.82, -0.12, 0, fg);
        blade.scale.set(1.15, 0.08, 0.28);
        blade.rotation.z = -0.38;
        g.add(fg);
      }
    }

    function addMarbleTree(x, z, sc, kind) {
      var y = terrainHeight(x, z);
      if (y < 1.15 || y > 13.5) return;
      var g = new THREE.Group();
      g.position.set(x, y - 0.05, z);
      g.scale.setScalar(sc);
      world.add(g);
      if (kind === 0 || kind === 3) {
        // Lush rounded Marble deciduous tree (emerald, spring-lime, or sunlit golden-blossom)
        var leafHex = kind === 3 ? 0xe8b85c : (q() > 0.45 ? 0x62ad48 : 0x78bf54);
        var lm = mat(leafHex, { roughness: 0.82 });
        mesh(new THREE.CylinderGeometry(0.12, 0.2, 1.9, 10), bark, 0, 0.95, 0, g);
        [[0, 2.55, 0, 1.28], [0.68, 2.2, 0.35, 0.92], [-0.62, 2.25, -0.35, 0.95], [0.15, 3.2, -0.2, 0.88], [-0.25, 2.1, 0.58, 0.82]].forEach(function (c) {
          var puff = mesh(new THREE.SphereGeometry(c[3], 16, 12), lm, c[0], c[1], c[2], g);
          puff.scale.y = 0.85;
        });
      } else if (kind === 1) {
        // Layered alpine / coastal pine
        mesh(new THREE.CylinderGeometry(0.1, 0.16, 1.6, 8), bark, 0, 0.8, 0, g);
        [[1.15, 1.9, 1.85], [0.92, 1.7, 2.85], [0.64, 1.5, 3.75]].forEach(function (c, idx2) {
          mesh(new THREE.ConeGeometry(c[0], c[1], 14), mat(idx2 % 2 ? 0x468542 : 0x3b753a, { roughness: 0.85 }), 0, c[2], 0, g);
        });
      } else {
        // Mediterranean Cypress
        mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.1, 8), bark, 0, 0.55, 0, g);
        mesh(new THREE.ConeGeometry(0.58, 3.8, 14), mat(0x3d6e42, { roughness: 0.86 }), 0, 2.7, 0, g);
      }
    }

    // Palms on the sandy islets & beaches across the Grand Archipelago!
    [[159.0, 99.0], [165.0, 105.0], [156.0, 107.0], [-161.0, 91.0], [-167.0, 97.0], [-24.0, 165.0], [32.0, 162.0], [-132.0, 96.0], [134.0, 98.0]].forEach(function (p, i) {
      if (clearOfExhibits(p[0], p[1], 11.0, 3.8)) addPalm(p[0], p[1], 1.05 + (i % 3) * 0.18, i * 1.3);
    });

    // Rich forest groves across hills, estate borders, lagoon banks & parklands
    for (var ti = 0; ti < 720; ti++) {
      var a = q() * Math.PI * 2, r = 14.0 + Math.pow(q(), 0.78) * 120.0;
      var tx = Math.cos(a) * r, tz = Math.sin(a) * r;
      if (!clearOfExhibits(tx, tz, 13.5, 4.2)) continue;
      var ty = terrainHeight(tx, tz);
      if (ty < 1.2) continue;
      var kind = ty > 6.5 ? 1 : (ti % 9 === 0 ? 3 : ti % 6 === 0 ? 2 : ti % 4 === 0 ? 1 : 0);
      addMarbleTree(tx, tz, 0.85 + q() * 0.62, kind);
    }

    // Lush bushes & wildflower clusters (InstancedMesh = fast & smooth)
    var bushDummy = new THREE.Object3D();
    var bushIm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.66, 12, 10), mat(0x6ab34c, { roughness: 0.88 }), 210);
    bushIm.castShadow = true; bushIm.receiveShadow = true;
    var bi = 0;
    for (var att = 0; att < 560 && bi < 210; att++) {
      var ba = q() * Math.PI * 2, br = 12 + q() * 68;
      var bx = Math.cos(ba) * br, bz = Math.sin(ba) * br, by = terrainHeight(bx, bz);
      if (by < 1.22 || by > 9.5 || !clearOfExhibits(bx, bz, 8.2, 3.0)) continue;
      bushDummy.position.set(bx, by + 0.18, bz);
      bushDummy.scale.set(0.75 + q() * 0.9, 0.52 + q() * 0.36, 0.75 + q() * 0.9);
      bushDummy.rotation.y = q() * 6.28;
      bushDummy.updateMatrix();
      bushIm.setMatrixAt(bi++, bushDummy.matrix);
    }
    bushIm.count = bi;
    world.add(bushIm);

    // Park benches & warm brass path lanterns overlooking the lagoon, estates & harbour
    var bronze = mat(0x3a3632, { metalness: 0.6, roughness: 0.4 });
    var benchWood = mat(0xc49464, { roughness: 0.68 });
    [[-3.0, 20.5, 0.2], [18.5, 16.5, -0.9], [-21.5, 4.5, 1.4], [22.0, -11.5, -2.1], [-3.5, 56.5, 3.1], [35.5, 20.0, -1.6], [-34.0, -24.0, 0.8], [32.0, -34.0, -2.4]].forEach(function (bp) {
      var by = terrainHeight(bp[0], bp[1]);
      if (by < 1.1 || !clearOfExhibits(bp[0], bp[1], 7.5, 3.2)) return;
      var bg = new THREE.Group(); bg.position.set(bp[0], by, bp[1]); bg.rotation.y = bp[2]; world.add(bg);
      mesh(new THREE.BoxGeometry(1.7, 0.08, 0.52), benchWood, 0, 0.46, 0, bg);
      mesh(new THREE.BoxGeometry(1.7, 0.44, 0.07), benchWood, 0, 0.74, -0.22, bg).rotation.x = -0.15;
      [-0.68, 0.68].forEach(function (lx) { mesh(new THREE.BoxGeometry(0.08, 0.46, 0.48), bronze, lx, 0.23, 0, bg); });
      mesh(new THREE.CylinderGeometry(0.055, 0.08, 2.55, 10), bronze, 1.35, 1.28, -0.15, bg);
      mesh(new THREE.SphereGeometry(0.19, 14, 12), mat(0xfff1c4, { emissive: 0xffcf6e, emissiveIntensity: 0.65 }), 1.35, 2.65, -0.15, bg);
    });
  })();

  /* ---- 4. Eight Distinct Landmark Architectural Brand Houses ---- */
  var picks = [], houseGroups = {}, houseInfo = {};
  function fasciaTexture(text, inkHex, subText) {
    var cv = document.createElement('canvas'); cv.width = 768; cv.height = 144;
    var x = cv.getContext('2d');
    x.clearRect(0, 0, 768, 144);
    x.fillStyle = inkHex || '#1e2024';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '700 54px "Avenir Next","Helvetica Neue",system-ui,sans-serif';
    x.fillText(text.toUpperCase().split('').join(' '), 384, subText ? 56 : 72);
    if (subText) {
      x.font = '500 26px "PingFang SC","Avenir Next",sans-serif';
      x.globalAlpha = 0.72;
      x.fillText(subText, 384, 108);
    }
    var t = new THREE.CanvasTexture(cv);
    t.encoding = THREE.sRGBEncoding;
    return t;
  }

  function buildPavilion(b) {
    var h = L.houses[b.id], g = new THREE.Group();
    var cols = Math.min(5, h.n);
    var w = Math.max(7.2, cols * 2.68 + 2.6);
    var groundY = terrainHeight(h.x, h.z);

    g.position.set(h.x, groundY, h.z);
    g.scale.setScalar(1.48);
    g.rotation.y = -h.a - Math.PI / 2;
    world.add(g);
    houseGroups[b.id] = g;

    var span = cols * 2.55;
    var info = window.MaterialHouses.build(THREE, b.id, w, span, g);
    houseInfo[b.id] = { w: w, top: groundY + 11 };

    // The name over the door: text on a small plate (or straight on the building), never a billboard
    var sw = info.w || 3.2, sh2 = info.h || 0.52;
    if (info.plate != null) mesh(new THREE.BoxGeometry(sw + 0.2, sh2, 0.08), mat(info.plate, { roughness: 0.42 }), 0, info.y, info.z, g);
    var signPlane = mesh(new THREE.PlaneGeometry(sw, sw * 0.175), new THREE.MeshBasicMaterial({
      map: fasciaTexture(b.name, info.ink, b.zh), transparent: true, depthWrite: false
    }), 0, info.y, info.z - 0.05, g);
    signPlane.rotation.y = Math.PI;
    signPlane.castShadow = false;

    var hit = new THREE.Mesh(new THREE.BoxGeometry((w + 0.6) * 1.48, 9.2, 8.5), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(h.x, groundY + 4.6, h.z);
    hit.rotation.y = g.rotation.y;
    hit.userData = { brand: b.id };
    world.add(hit);
    picks.push(hit);
  }
  M.BRANDS.forEach(buildPavilion);

  /* ---- 5. World Expo Category Display Racks (24 座多层博古分类展架) & 500 Real .glb 3D Models (ZERO Loose Floor Items!) ---- */
  var FLOOR_MODELS = {
    stroller: 1.35, carseat: 1.15, tricycle: 1.25, bicycle: 1.45, bed: 1.48, fridge: 1.42, washer: 1.28, suitcase: 1.18,
    supercar: 3.95, gtcar: 3.85, suv: 3.95, model3: 3.85, yacht: 4.35, sailboat: 3.65, speedboat: 3.45,
    clunhouse: 4.25, piano: 2.45, crib: 2.1, billy: 2.42, chair: 1.32, charger: 2.35, sofa: 1.52, tent: 1.48
  };
  var HOUSE_HEAVY = { supercar: 1, gtcar: 1, suv: 1, model3: 1, yacht: 1, sailboat: 1, speedboat: 1, clunhouse: 1, piano: 1, crib: 1, billy: 1, charger: 1 };
  var MODEL_SIZE = {
    diaper: 0.78, bottle: 0.72, blanket: 0.82, pacifier: 0.62, rattle: 0.68,
    duplo: 0.78, picturebook: 0.78, crayon: 0.72, spoon: 0.68, cup: 0.66, toothbrush: 0.70, shoes: 0.74, ball: 0.68, teddy: 0.84,
    lego: 0.76, pencil: 0.72, notebook: 0.76, schoolbag: 0.86, ruler: 0.78, watch: 0.66, switch: 0.84, basketball: 0.72, coke: 0.78, can: 0.64,
    glasses: 0.70, iphone: 0.76, airpods: 0.66, sneakers: 0.80, jeans: 0.80, guitar: 0.92, idcard: 0.66, macbook: 0.88,
    lightbulb: 0.68, mug: 0.64, pan: 0.80, applewatch: 0.68, card: 0.64,
    camera: 0.72, drone: 0.82, espresso: 0.78, telescope: 0.88, globe: 0.78, microscope: 0.78,
    plantpot: 0.82, lamp: 0.80, handbag: 0.76, perfume: 0.68, skateboard: 0.86, dumbbell: 0.70, toolbox: 0.78, trophy: 0.76
  };
  var TILT_MODELS = { spoon: 0.45, idcard: 0.45, card: 0.35, picturebook: 0.22, notebook: 0.2 };

  function itemModel(t) { return t.model || t.id; }
  function itemWantSize(t) {
    var m = itemModel(t);
    if (t.rack) return Math.min(0.86, FLOOR_MODELS[m] || MODEL_SIZE[m] || 0.76); // Fits cleanly inside the 0.98m vertical rack tier!
    return FLOOR_MODELS[m] || MODEL_SIZE[m] || 1.10;
  }
  function isFloorItem(t) { return !t.rack && !!HOUSE_HEAVY[itemModel(t)]; }

  // Build the 24 Architectural Expo Category Display Racks (胡桃木立柱 + 三层背光博古层板 + 遮阳挑檐 + 分类铭牌)!
  var rackGroups = {};
  (function buildExpoDisplayRacks() {
    var walnut = mat(0x5b3c24, { roughness: 0.56 });
    var oakShelf = mat(0xd8b482, { roughness: 0.48 });
    var backPanel = mat(0xf7f3ea, { roughness: 0.72 });
    var plinthM = mat(0xe6dfd0, { roughness: 0.62 });
    var ledStrip = mat(0xfff4d4, { emissive: 0xffe29e, emissiveIntensity: 0.72, roughness: 0.2 });
    var brassM = mat(0xd4ad52, { roughness: 0.28, metalness: 0.82 });

    (M.RACKS || []).forEach(function (rk) {
      var info = L.racks[rk.id];
      if (!info) return;
      var gy = terrainHeight(info.x, info.z);
      var rg = new THREE.Group();
      rg.position.set(info.x, gy, info.z);
      rg.rotation.y = -info.a + Math.PI / 2; // Front (+z in local) faces inward along info.a!
      world.add(rg);
      rackGroups[rk.id] = rg;

      var W = info.w, D = 1.28, H = 3.75;
      // Stepped travertine stone terrace base
      mesh(new THREE.BoxGeometry(W + 1.1, 0.16, D + 1.5), plinthM, 0, 0.08, 0.15, rg);
      // Warm museum cream acoustic backing board (semi-open curio style)
      mesh(new THREE.BoxGeometry(W - 0.12, H - 0.55, 0.08), backPanel, 0, 1.85, -D * 0.42, rg);
      // Vertical Walnut Uprights between every column bay!
      for (var c = 0; c <= info.cols; c++) {
        var ux = -W / 2 + 0.45 + c * ((W - 0.9) / info.cols);
        mesh(new THREE.BoxGeometry(0.08, H - 0.35, D * 0.88), walnut, ux, (H - 0.35) / 2 + 0.16, 0, rg);
      }
      // Three Illuminated Oak Display Shelves (y = 0.54, 1.52, 2.50) + LED gallery light strips!
      for (var tr = 0; tr < 3; tr++) {
        var sy = 0.54 + tr * 0.98;
        mesh(new THREE.BoxGeometry(W, 0.07, D * 0.92), oakShelf, 0, sy, 0.02, rg);
        mesh(new THREE.BoxGeometry(W + 0.04, 0.035, 0.03), brassM, 0, sy, D * 0.48, rg); // Brass front lip rail
        mesh(new THREE.BoxGeometry(W - 0.2, 0.025, 0.08), ledStrip, 0, sy + 0.88, 0.18, rg);
      }
      // Overhanging Expo Pavilion Canopy Roof + Accent Color Fascia + Bilingual Category Signboard!
      var accent = new THREE.Color(rk.color);
      mesh(new THREE.BoxGeometry(W + 0.95, 0.16, D + 1.35), walnut, 0, H, 0.18, rg);
      mesh(new THREE.BoxGeometry(W + 1.0, 0.12, 0.14), mat(accent, { roughness: 0.38 }), 0, H + 0.14, D * 0.85, rg);
      var signW = Math.min(W * 0.85, 5.2);
      mesh(new THREE.BoxGeometry(signW + 0.22, 0.62, 0.10), mat(0x1e2229, { roughness: 0.4 }), 0, H + 0.46, 0.52, rg);
      var sp = mesh(new THREE.PlaneGeometry(signW, 0.54), new THREE.MeshBasicMaterial({
        map: fasciaTexture(rk.name, '#fdf8ec', M.STAGES[rk.stage].name + '展区 · ' + rk.en + ' (' + info.n + '件)'),
        transparent: true
      }), 0, H + 0.46, 0.58, rg);
      sp.castShadow = false;

      var rHit = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, H + 0.8, D + 0.8), new THREE.MeshBasicMaterial({ visible: false }));
      rHit.position.set(info.x, gy + H / 2, info.z);
      rHit.rotation.y = rg.rotation.y;
      rHit.userData = { rack: rk.id };
      world.add(rHit);
      picks.push(rHit);
    });
  })();

  // Also build upper interior display shelves inside Brand Pavilions that hold > 5 items!
  M.BRANDS.forEach(function (b) {
    var h = L.houses[b.id];
    if (h.n > 5 && houseGroups[b.id]) {
      var cols = 5, shelfW = cols * 1.72;
      mesh(new THREE.BoxGeometry(shelfW, 0.06, 0.72), mat(0xd8b482, { roughness: 0.45 }), 0, 1.62, -0.48, houseGroups[b.id]);
    }
  });

  var mounts = {}, anchors = {}, glbLoaded = 0;
  var hitSphereGeo = new THREE.SphereGeometry(1, 8, 6);
  var hitInvisMat = new THREE.MeshBasicMaterial({ visible: false });

  M.THINGS.forEach(function (t) {
    var p = L.things[t.id];
    var g = new THREE.Group();
    var groundY = p.rack ? terrainHeight(L.racks[p.rack].x, L.racks[p.rack].z) : terrainHeight(p.x, p.z);
    g.position.set(p.x, groundY, p.z);
    g.rotation.y = -p.a + Math.PI / 2;
    world.add(g);

    var mountY = 0;
    if (p.rack) {
      mountY = p.shelfY || 0.58; // Placed cleanly onto its assigned tier of the category display rack!
    } else if (p.house) {
      if (p.tier > 0) mountY = 2.42; // Upper interior shelf inside the building!
      else if (isFloorItem(t)) mountY = itemModel(t) === 'model3' || itemModel(t) === 'supercar' || itemModel(t) === 'gtcar' ? 0.65 : 0.56;
      else if (p.house === 'nike') mountY = t.id === 'basketball' ? 1.52 : 1.34;
      else mountY = 1.53;
    }

    var holder = new THREE.Group();
    holder.position.y = mountY;
    g.add(holder);
    mounts[t.id] = holder;

    var target = new THREE.Vector3(p.x, groundY + mountY + (p.rack ? 0.36 : 0.55), p.z);
    anchors[t.id] = target;

    var hitR = p.rack ? 0.56 : Math.max(0.95, itemWantSize(t) * 0.62);
    var hit = new THREE.Mesh(hitSphereGeo, hitInvisMat);
    hit.scale.setScalar(hitR);
    hit.position.copy(target);
    hit.userData = { thing: t.id };
    world.add(hit);
    picks.push(hit);
  });

  var focusHalo = new THREE.Mesh(new THREE.RingGeometry(0.76, 0.88, 48), new THREE.MeshBasicMaterial({
    color: 0xd49b38, side: THREE.DoubleSide, transparent: true, opacity: 0.88
  }));
  focusHalo.rotation.x = -Math.PI / 2;
  focusHalo.visible = false;
  world.add(focusHalo);

  // Load each of the 74 unique .glb model files ONCE and clone/tint across all 500 exhibits instantaneously!
  (function streamModels() {
    if (!THREE.GLTFLoader) return;
    var loader = new THREE.GLTFLoader();
    var byModel = {};
    M.THINGS.forEach(function (t) {
      var m = itemModel(t);
      (byModel[m] = byModel[m] || []).push(t);
    });
    var uniqueModels = Object.keys(byModel);
    var active = 0, totalItems = M.THINGS.length;
    var loadBadge = $('loading');

    function placeClone(t, protoScene, protoBox, protoSz, protoCtr) {
      var m = itemModel(t);
      var root = protoScene.clone(true);
      if (m === 'guitar') root.rotation.x = Math.PI / 2 - 0.16;
      if (m === 'model3' || m === 'supercar' || m === 'gtcar' || m === 'suv') root.rotation.y = -0.48;
      if (m === 'yacht' || m === 'sailboat' || m === 'speedboat') root.rotation.y = -0.38;
      if (m === 'crib') root.rotation.y = 0.25;
      if (m === 'chair') root.rotation.y = -0.35;
      if (TILT_MODELS[m]) root.rotation.x = TILT_MODELS[m];

      // Apply bespoke item color tint to primary body meshes when a variant item specifies its own color!
      var tintCol = (t.id !== m && t.color) ? new THREE.Color(t.color) : null;
      var largestMesh = null, bestVol = -1;
      root.traverse(function (node) {
        if (!node.isMesh) return;
        node.castShadow = true;
        node.receiveShadow = true;
        if (node.geometry) {
          if (!node.geometry.boundingSphere) node.geometry.computeBoundingSphere();
          var r0 = node.geometry.boundingSphere ? node.geometry.boundingSphere.radius : 0;
          if (r0 > bestVol && !(node.material && node.material.transparent)) { bestVol = r0; largestMesh = node; }
        }
        if (node.material) {
          if (m === 'cup' && t.id === 'cup') {
            node.material = node.material.clone();
            node.material.color.setHex(0x7ccae8);
            node.material.transparent = true;
            node.material.opacity = 0.72;
            node.material.roughness = 0.12;
          } else if (m === 'model3' && node.material.color) {
            var c = node.material.color;
            if (c.r > 0.45 && c.g > 0.45 && c.b > 0.45 && Math.abs(c.r - c.b) < 0.08) {
              node.material = node.material.clone();
              node.material.color.set(t.color || '#c41e2a');
              node.material.metalness = 0.48;
              node.material.roughness = 0.2;
            }
          }
        }
      });
      if (tintCol && largestMesh && largestMesh.material && m !== 'clunhouse') {
        largestMesh.material = largestMesh.material.clone();
        largestMesh.material.color.copy(tintCol);
      }

      var maxDim = Math.max(protoSz.x, protoSz.y, protoSz.z) || 1;
      var want = itemWantSize(t);
      var scale = want / maxDim;

      var wrap = new THREE.Group();
      root.position.set(-protoCtr.x, -protoBox.min.y, -protoCtr.z);
      wrap.add(root);
      wrap.scale.setScalar(scale);

      var holder = mounts[t.id];
      if (holder) {
        holder.add(wrap);
        var p = L.things[t.id], gy = p.rack ? terrainHeight(L.racks[p.rack].x, L.racks[p.rack].z) : terrainHeight(p.x, p.z);
        anchors[t.id].set(p.x, gy + holder.position.y + (protoSz.y * scale) * 0.52, p.z);
      }
    }

    function pump() {
      while (active < 6 && uniqueModels.length) {
        (function (mName) {
          active++;
          loader.load('models/' + mName + '.glb', function (gltf) {
            var proto = gltf.scene || (gltf.scenes && gltf.scenes[0]);
            if (proto) {
              proto.updateMatrixWorld(true);
              var box = new THREE.Box3().setFromObject(proto);
              var sz = new THREE.Vector3(), ctr = new THREE.Vector3();
              box.getSize(sz); box.getCenter(ctr);
              var items = byModel[mName] || [];
              items.forEach(function (it) {
                placeClone(it, proto, box, sz, ctr);
                glbLoaded++;
              });
            }
            active--;
            if (loadBadge) {
              if (glbLoaded >= totalItems) loadBadge.hidden = true;
              else { loadBadge.hidden = false; loadBadge.textContent = '正在陈列 3D 藏品 ' + glbLoaded + ' / ' + totalItems; }
            }
            pump();
          }, undefined, function () { active--; pump(); });
        })(uniqueModels.shift());
      }
    }
    pump();
  })();

  /* ---- 6. Camera Modes: Marble Panorama Overview + Eye-Level Stroll + 360° Model Inspect ---- */
  var EYE_Y = 1.72;
  var P = { x: 8.0, z: 158.0, yaw: 0.06, pitch: 0.03, dist: 0 };
  var mode = 'overview'; // 'overview' | 'walk' | 'inspect'
  var overview = { yaw: 0.34, pitch: 0.31, dist: 325, auto: !reduced };
  var inspect = { target: new THREE.Vector3(), yaw: 0, pitch: 0.22, dist: 3.2 };
  var camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), camInit = false;
  var keys = {}, joy = { x: 0, y: 0 };

  var solids = [{ x: -28.5, z: -30.5, r: 17.5 }, { x: -15.0, z: -36.0, r: 11.0 }, { x: -32.0, z: 14.0, r: 2.8 }];
  (M.RACKS || []).forEach(function (rk) {
    var rInfo = L.racks[rk.id];
    if (!rInfo) return;
    for (var k = -1; k <= 1; k++) {
      solids.push({
        x: rInfo.x - Math.sin(rInfo.a) * k * rInfo.w * 0.3,
        z: rInfo.z + Math.cos(rInfo.a) * k * rInfo.w * 0.3,
        r: 1.05
      });
    }
  });
  M.BRANDS.forEach(function (b) {
    var h = L.houses[b.id], cols = Math.min(5, h.n), w = Math.max(7.2, cols * 2.68 + 2.6) * 1.48;
    for (var k = -2; k <= 2; k++) {
      solids.push({
        x: h.x - Math.cos(h.a) * 3.4 - Math.sin(h.a) * k * w / 5,
        z: h.z - Math.sin(h.a) * 3.4 + Math.cos(h.a) * k * w / 5,
        r: w / 10 + 0.45
      });
    }
  });

  function walkable(x, z) {
    if (Math.hypot(x + 7.5, z + 7.0) < 6.8) return true;
    if (Math.hypot(x - 7.0, z - 22.5) < 7.8) return true;
    if (Math.hypot(x - 22.5, z + 2.5) < 6.2) return true;
    if (Math.abs(x - 8.0) < 2.5 && z >= 147.0 && z <= 190.5) return true;
    return terrainHeight(x, z) > 0.32;
  }

  function surfaceY(x, z) {
    if (Math.hypot(x + 7.5, z + 7.0) < 6.5) return 2.35;
    if (Math.hypot(x - 7.0, z - 22.5) < 7.5) return 2.35;
    if (Math.hypot(x - 22.5, z + 2.5) < 6.0) return 2.35;
    if (Math.abs(x - 8.0) < 2.5 && z >= 147.0 && z <= 190.5) return 1.40;
    return Math.max(0.4, terrainHeight(x, z));
  }

  function step(dt) {
    var f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) - joy.y;
    var sd = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + joy.x;
    var turn = (keys.arrowright ? 1 : 0) - (keys.arrowleft ? 1 : 0);
    if (mode !== 'overview') P.yaw -= turn * 1.9 * dt;
    var n = Math.hypot(f, sd);
    if (n > 1) { f /= n; sd /= n; }
    if (n > 0.04) {
      if (mode === 'overview') { setMode('walk'); }
      if (mode === 'inspect') { mode = 'walk'; updateViewBtn(); closeCardOnly(); }
      var sp = (keys.shift ? 20.0 : 11.5) * dt;
      var dx = (-Math.sin(P.yaw) * f + Math.cos(P.yaw) * sd) * sp;
      var dz = (-Math.cos(P.yaw) * f - Math.sin(P.yaw) * sd) * sp;
      var nx = P.x + dx, nz = P.z + dz;
      solids.forEach(function (o) {
        var d = Math.hypot(nx - o.x, nz - o.z), r = o.r + 0.36;
        if (d < r && d > 0.001) { nx = o.x + (nx - o.x) / d * r; nz = o.z + (nz - o.z) / d * r; }
      });
      var rr = Math.hypot(nx, nz);
      if (rr > 189.5) { nx *= 189.5 / rr; nz *= 189.5 / rr; }
      if (walkable(nx, nz)) { P.x = nx; P.z = nz; }
      else if (walkable(nx, P.z)) { P.x = nx; }
      else if (walkable(P.x, nz)) { P.z = nz; }
    }
  }

  function standAt(x, z, a, back, side) {
    side = side || 0;
    var tx = x + Math.cos(a) * back - Math.sin(a) * side;
    var tz = z + Math.sin(a) * back + Math.cos(a) * side;
    var r = Math.hypot(tx, tz);
    if (r > 175.0) { tx *= 175.0 / r; tz *= 175.0 / r; }
    if (!walkable(tx, tz)) {
      tx = x - Math.cos(a) * back;
      tz = z - Math.sin(a) * back;
    }
    P.x = tx; P.z = tz;
    P.yaw = Math.atan2(P.x - x, P.z - z);
    P.pitch = -0.04;
  }

  function goRack(id) {
    var r = L.racks && L.racks[id], rk = M.rack && M.rack(id);
    if (!r || !rk) return;
    standAt(r.x, r.z, r.a, 6.2, 0);
    P.pitch = 0.02;
    inspect.target.set(r.x, terrainHeight(r.x, r.z) + 1.95, r.z);
    inspect.yaw = Math.atan2(Math.cos(r.a), Math.sin(r.a)) + 0.28;
    inspect.pitch = 0.16;
    inspect.dist = Math.max(7.2, r.w * 0.92);
    inspect.max = 26;
    mode = 'inspect';
    updateViewBtn();
    findNear();
    say(rk.name + ' · 点击架上任意 3D 模型可拉近 360° 观赏');
  }

  function goThing(id) {
    var q = L.things[id], t = M.thing(id);
    if (!q || !t) return;
    mode = 'walk';
    updateViewBtn();
    var stepDist = q.rack ? 3.2 : (isFloorItem(t) ? 2.8 : 2.1);
    P.x = q.x + Math.cos(q.a) * stepDist;
    P.z = q.z + Math.sin(q.a) * stepDist;
    P.yaw = Math.atan2(P.x - q.x, P.z - q.z);
    P.pitch = -0.03;
    findNear();
    say(t.name + ' · ' + t.en);
  }

  function focusInspect(id) {
    var q = L.things[id], anc = anchors[id], t = M.thing(id);
    if (!q || !anc || !t) return;
    var want = itemWantSize(t);
    inspect.target.copy(anc);
    inspect.yaw = Math.atan2(Math.cos(q.a), Math.sin(q.a)) + 0.34;
    inspect.pitch = 0.25;
    inspect.dist = Math.max(2.3, want * 1.85);
    inspect.max = 16.5;
    mode = 'inspect';
    updateViewBtn();
  }

  function goHouse(id) {
    var h = L.houses[id];
    if (!h) return;
    standAt(h.x, h.z, h.a, 13.4, 0);
    P.pitch = 0.04;
    var w = houseInfo[id].w * 1.48;
    inspect.target.set(h.x, terrainHeight(h.x, h.z) + 4.4, h.z);
    inspect.yaw = Math.atan2(Math.cos(h.a), Math.sin(h.a)) + 0.5;
    inspect.pitch = 0.24;
    inspect.dist = Math.max(24, w * 1.75);
    inspect.max = 60;
    mode = 'inspect';
    updateViewBtn();
    findNear();
    say(M.brand(id).name + ' 展馆 · 拖动环视，W A S D 走进去');
  }

  function setMode(next) {
    mode = next;
    overview.auto = false;
    updateViewBtn();
  }
  function updateViewBtn() {
    var vb = $('viewBtn');
    if (!vb) return;
    vb.textContent = mode === 'overview' ? '🚶 漫步逛展' : '🏝 全景鸟瞰';
    vb.setAttribute('aria-pressed', mode === 'overview' ? 'false' : 'true');
  }
  function syncDockPressed(which) {
    ['pavBtn', 'rackBtn', 'catBtn'].forEach(function (id) {
      if ($(id)) $(id).setAttribute('aria-pressed', id === which ? 'true' : 'false');
    });
  }
  if ($('pavBtn')) {
    $('pavBtn').addEventListener('click', function () {
      if (cur && cur.pavilions) return close();
      open({ pavilions: true });
    });
  }
  if ($('rackBtn')) {
    $('rackBtn').addEventListener('click', function () {
      if (cur && cur.racksList) return close();
      open({ racksList: true, stageFilter: null });
    });
  }
  if ($('catBtn')) {
    $('catBtn').addEventListener('click', function () {
      if (cur && cur.catalog) return close();
      open({ catalog: true, q: '' });
    });
  }
  if ($('viewBtn')) {
    $('viewBtn').addEventListener('click', function () {
      if (mode === 'overview') setMode('walk');
      else { close(); setMode('overview'); }
    });
  }

  /* ---- 7. Proximity, Placards & UI ---- */
  var cur = null, near = null, seenHouse = null;
  function findNear() {
    if (mode === 'overview') { $('prompt').hidden = true; return; }
    var best = null, bd = 5.4;
    M.THINGS.forEach(function (t) {
      var q = L.things[t.id], d = Math.hypot(P.x - q.x, P.z - q.z);
      if (d < bd) { bd = d; best = t; }
    });
    if ((best && best.id) !== (near && near.id)) {
      near = best;
      var b = $('prompt');
      if (near && mode !== 'inspect') {
        b.innerHTML = '近看「' + esc(near.name) + '」<kbd>E</kbd>';
        b.hidden = false;
      } else {
        b.hidden = true;
      }
      paintHalo();
    }
    var hb = null;
    M.BRANDS.forEach(function (b2) {
      var h = L.houses[b2.id];
      if (Math.hypot(P.x - h.x - Math.cos(h.a) * 6.0, P.z - h.z - Math.sin(h.a) * 6.0) < 8.5) hb = b2;
    });
    if ((hb && hb.id) !== seenHouse) {
      seenHouse = hb && hb.id;
      if (hb && !cur) say(hb.name + ' · ' + hb.about);
    }
  }

  function paintHalo() {
    var id = cur && cur.thing ? cur.thing : near && near.id;
    if (!id) { focusHalo.visible = false; return; }
    var q = L.things[id], t = M.thing(id);
    var gy = terrainHeight(q.x, q.z) + (q.house ? 0.28 : 0.06);
    focusHalo.position.set(q.x, gy, q.z);
    focusHalo.scale.setScalar((t && isFloorItem(t)) ? 1.9 : 1.08);
    focusHalo.visible = true;
  }

  function ideaRow(id) {
    var n = M.node(id), sj = M.subject(n.subject);
    return '<li><i style="background:' + sj.color + '"></i><small>' + esc(sj.name) + '</small><b>' + esc(n.name) + '</b><span>' + esc(n.about) + '</span></li>';
  }
  function thingRow(t) {
    var loc = t.brand ? M.brand(t.brand).name + '馆' : (t.rack && M.rack(t.rack) ? M.rack(t.rack).name : '');
    return '<button type="button" class="thing" data-thing="' + t.id + '"><b>' + esc(t.name) + '</b><small>' + esc(loc) + '</small></button>';
  }

  function open(u) {
    cur = u;
    syncDockPressed(u.pavilions ? 'pavBtn' : u.racksList ? 'rackBtn' : u.catalog ? 'catBtn' : '');
    var el = $('card'), h = '';
    if (u.thing) {
      var t = M.thing(u.thing), b = t.brand && M.brand(t.brand), rk = t.rack && M.rack && M.rack(t.rack);
      focusInspect(t.id);
      $('prompt').hidden = true;
      h = '<p class="k">NO. ' + String(t.num).padStart(3, '0') + ' · ' + esc(M.STAGES[t.stage].name) + ' (' + esc(M.STAGES[t.stage].age) + ')</p>' +
          '<h2>' + esc(t.name) + '</h2>' +
          '<p class="en">' + esc(t.en) +
          (b ? ' · <button type="button" class="link" data-brand="' + b.id + '">' + esc(b.name) + ' 主场馆</button>' : '') +
          (rk ? ' · <button type="button" class="link" data-rack="' + rk.id + '">' + esc(rk.name) + '</button>' : '') +
          '</p>' +
          '<p class="about">' + esc(t.about) + '</p>' +
          '<p class="hint">拖动画面可 360° 环视这件 3D 模型 · 滚轮缩放</p>' +
          '<p class="k">背后的知识原理</p><ul class="paths">' + t.ideas.map(ideaRow).join('') + '</ul>';
    } else if (u.brand) {
      var br = M.brand(u.brand), ts = M.THINGS.filter(function (x) { return x.brand === br.id; });
      h = '<p class="k">EXPO PAVILION · 世博主题主场馆</p><h2>' + esc(br.name) + ' <small>' + esc(br.zh) + '</small></h2><p class="about">' + esc(br.about) + '</p><p class="k">馆内展架陈列 ' + ts.length + ' 件 3D 实物</p><div class="things">' + ts.map(thingRow).join('') + '</div>';
    } else if (u.rack) {
      var rkObj = M.rack(u.rack), rts = M.THINGS.filter(function (x) { return x.rack === rkObj.id; });
      h = '<p class="k">CURATED DISPLAY RACK · 世博分类博古展架</p>' +
          '<h2>' + esc(rkObj.name) + '</h2>' +
          '<p class="en">' + esc(rkObj.en) + ' · ' + esc(M.STAGES[rkObj.stage].name) + '展区</p>' +
          '<p class="k">本架三层分类陈列 ' + rts.length + ' 件 3D 实物 · 点击逐件拉近观赏</p>' +
          '<div class="things">' + rts.map(thingRow).join('') + '</div>';
    } else if (u.pavilions) {
      h = '<p class="k">20 EXPO PAVILIONS · 二十座世博主题主场馆</p>' +
          '<h2>主题建筑馆导览</h2>' +
          '<div class="grid2">' + M.BRANDS.map(function (b2) {
            var cnt = L.houses[b2.id].n;
            return '<button type="button" class="pavCard" data-brand="' + b2.id + '"><span class="top"><i style="background:' + b2.color + '"></i>' + esc(b2.name) + '</span><small>' + esc(b2.zh) + ' · ' + cnt + '件</small></button>';
          }).join('') + '</div>';
    } else if (u.racksList) {
      var sf = u.stageFilter;
      var shownRacks = (M.RACKS || []).filter(function (r0) { return sf == null || r0.stage === sf; });
      h = '<p class="k">24 CATEGORY RACKS · 二十四座分类博古展架</p>' +
          '<h2>分门别类展架区</h2>' +
          '<div class="stagePills"><button type="button" data-sf="all" class="' + (sf == null ? 'on' : '') + '">全部阶段</button>' +
          M.STAGES.map(function (st0) {
            return '<button type="button" data-sf="' + st0.id + '" class="' + (sf === st0.id ? 'on' : '') + '">' + esc(st0.name) + '</button>';
          }).join('') + '</div>' +
          '<div class="things">' + shownRacks.map(function (r0) {
            return '<button type="button" class="thing" data-rack="' + r0.id + '"><b>' + esc(r0.name) + '</b><small>' + esc(M.STAGES[r0.stage].name) + ' · ' + L.racks[r0.id].n + '件</small></button>';
          }).join('') + '</div>';
    } else if (u.stage != null) {
      var st = M.STAGES[u.stage], ss = M.THINGS.filter(function (x) { return x.stage === st.id; });
      h = '<p class="k">LIFE STAGE · 人生阶段</p><h2>' + esc(st.name) + ' <small>' + esc(st.age) + '</small></h2><p class="k">本阶段 ' + ss.length + ' 件 · 点击走近 3D 模型</p><div class="things">' + ss.map(thingRow).join('') + '</div>';
    } else if (u.catalog) {
      var kw = String(u.q || '').trim().toLowerCase();
      var matches = kw ? M.THINGS.filter(function (x) {
        return x.name.toLowerCase().indexOf(kw) >= 0 || x.en.toLowerCase().indexOf(kw) >= 0 || (x.brand && M.brand(x.brand).name.toLowerCase().indexOf(kw) >= 0);
      }) : M.THINGS;
      h = '<p class="k">500 EXPO EXHIBITS · 五百件世博藏品检索</p>' +
          '<h2>全岛藏品搜索 <small>' + matches.length + ' / 500</small></h2>' +
          '<input type="search" id="searchBox" placeholder="搜索 500 件物品 / Supercar / Yacht / Clun…" value="' + esc(u.q || '') + '">' +
          '<div class="things">' + matches.slice(0, 120).map(thingRow).join('') + '</div>';
    }
    el.innerHTML = '<button type="button" class="x" data-x aria-label="关上">✕</button>' + h;
    el.hidden = false;
    document.body.classList.add('reading');
    var sb = $('searchBox');
    if (sb) {
      sb.addEventListener('input', function () {
        var val = sb.value;
        var kw2 = val.trim().toLowerCase();
        var ms = kw2 ? M.THINGS.filter(function (x) {
          return x.name.toLowerCase().indexOf(kw2) >= 0 || x.en.toLowerCase().indexOf(kw2) >= 0 || (x.brand && M.brand(x.brand).name.toLowerCase().indexOf(kw2) >= 0);
        }) : M.THINGS;
        el.querySelector('h2 small').textContent = ms.length + ' / 500';
        el.querySelector('.things').innerHTML = ms.slice(0, 120).map(thingRow).join('');
      });
    }
    paintHalo();
  }

  function closeCardOnly() {
    cur = null;
    $('card').hidden = true;
    document.body.classList.remove('reading');
    syncDockPressed('');
    paintHalo();
  }
  function close() {
    if (mode === 'inspect') mode = 'walk';
    updateViewBtn();
    closeCardOnly();
    if (near) $('prompt').hidden = false;
  }

  $('card').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-x')) return close();
    if (b.hasAttribute('data-thing')) { var id = b.getAttribute('data-thing'); goThing(id); return open({ thing: id }); }
    if (b.hasAttribute('data-brand')) { var bid = b.getAttribute('data-brand'); goHouse(bid); return open({ brand: bid }); }
    if (b.hasAttribute('data-rack')) { var rid = b.getAttribute('data-rack'); goRack(rid); return open({ rack: rid }); }
    if (b.hasAttribute('data-sf')) {
      var v = b.getAttribute('data-sf');
      return open({ racksList: true, stageFilter: v === 'all' ? null : +v });
    }
  });
  $('prompt').addEventListener('click', function () { if (near) open({ thing: near.id }); });

  var sayT = 0;
  function say(t) { var el = $('say'); el.textContent = t; el.hidden = false; clearTimeout(sayT); sayT = setTimeout(function () { el.hidden = true; }, 3000); }

  function listAll() {
    $('boot').innerHTML = '<p>这台设备打不开 3D 画面。五十件物品：</p>' + M.THINGS.map(function (t) { return '<p><b>' + esc(t.name) + '</b> — ' + esc(t.about) + '</p>'; }).join('');
  }

  window.addEventListener('keydown', function (e) {
    var k = e.key.toLowerCase();
    if (k === 'escape') return close();
    if (k === 'v' && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) {
      if (mode === 'overview') setMode('walk'); else { close(); setMode('overview'); }
      return;
    }
    if (k === 'e' || k === 'enter') {
      if (near && !(e.target && e.target.closest && e.target.closest('#card, #dock'))) {
        open({ thing: near.id });
        e.preventDefault();
      }
      return;
    }
    keys[k] = true;
    if (k.indexOf('arrow') === 0) e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
  window.addEventListener('blur', function () { keys = {}; });

  var drag = null, ray = new THREE.Raycaster();
  function pickAt(x, y) {
    var r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), camera);
    var hs = ray.intersectObjects(picks, false), first = null;
    for (var i = 0; i < hs.length; i++) {
      var u = hs[i].object.userData;
      if (u.thing) return u;
      if (!first) first = u;
    }
    return first;
  }

  canvas.addEventListener('pointerdown', function (e) {
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY };
    overview.auto = false;
    try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!drag) {
      canvas.style.cursor = pickAt(e.clientX, e.clientY) ? 'pointer' : 'grab';
      return;
    }
    if (drag.id !== e.pointerId) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (mode === 'overview') {
      overview.yaw -= dx * 0.0055;
      overview.pitch = Math.max(0.14, Math.min(1.12, overview.pitch + dy * 0.0045));
    } else if (mode === 'inspect') {
      inspect.yaw -= dx * 0.007;
      inspect.pitch = Math.max(-0.08, Math.min(1.1, inspect.pitch + dy * 0.005));
    } else {
      P.yaw -= dx * 0.0045;
      P.pitch = Math.max(-0.55, Math.min(0.65, P.pitch - dy * 0.0038));
    }
    drag.x = e.clientX; drag.y = e.clientY;
  });
  function up(e) {
    if (!drag || drag.id !== e.pointerId) return;
    var moved = Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0);
    drag = null;
    if (moved > 7 || e.type !== 'pointerup') return;
    var u = pickAt(e.clientX, e.clientY);
    if (!u) { if (cur) close(); return; }
    if (u.thing) { goThing(u.thing); open({ thing: u.thing }); }
    else if (u.rack) { goRack(u.rack); open({ rack: u.rack }); }
    else if (u.brand) { goHouse(u.brand); open({ brand: u.brand }); }
  }
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    overview.auto = false;
    var k = e.deltaY > 0 ? 1.08 : 0.92;
    if (mode === 'overview') overview.dist = Math.max(110, Math.min(520, overview.dist * k));
    else if (mode === 'inspect') inspect.dist = Math.max(1.2, Math.min(inspect.max || 9.5, inspect.dist * k));
    else if (e.deltaY > 0) { setMode('overview'); }
  }, { passive: false });

  var pad = $('pad'), knob = $('knob'), padId = null;
  function padMove(e) {
    var r = pad.getBoundingClientRect();
    var x = (e.clientX - r.left - r.width / 2) / (r.width / 2);
    var y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
    var n = Math.hypot(x, y);
    if (n > 1) { x /= n; y /= n; }
    joy.x = x; joy.y = y;
    knob.style.transform = 'translate(' + x * 30 + 'px,' + y * 30 + 'px)';
  }
  pad.addEventListener('pointerdown', function (e) { padId = e.pointerId; try { pad.setPointerCapture(padId); } catch (x) {} padMove(e); e.preventDefault(); });
  pad.addEventListener('pointermove', function (e) { if (e.pointerId === padId) padMove(e); });
  function padEnd(e) { if (e.pointerId !== padId) return; padId = null; joy.x = joy.y = 0; knob.style.transform = ''; }
  pad.addEventListener('pointerup', padEnd);
  pad.addEventListener('pointercancel', padEnd);

  function size() {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
  }

  var last = performance.now();
  var goalPos = new THREE.Vector3(), goalLook = new THREE.Vector3();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    size();
    step(dt);
    findNear();

    // Living island animations: bobbing sailboats, circling seagulls, shimmering waterfall
    if (!reduced) {
      var sec = now * 0.001;
      for (var bi = 0; bi < boats.length; bi++) {
        var bt = boats[bi];
        bt.g.position.y = 0.08 + Math.sin(sec * 1.5 + bt.phase) * 0.055;
        bt.g.rotation.z = Math.sin(sec * 1.2 + bt.phase) * 0.04;
      }
      for (var gi = 0; gi < gulls.length; gi++) {
        var gl = gulls[gi], ga = sec * gl.sp + gl.ph;
        gl.g.position.set(-6 + Math.cos(ga) * gl.r, gl.y + Math.sin(sec * 0.8 + gl.ph) * 0.6, -4 + Math.sin(ga) * gl.r);
        gl.g.rotation.y = -ga;
        var flap = Math.sin(sec * 5.5 + gl.ph) * 0.35;
        gl.wL.rotation.z = flap;
        gl.wR.rotation.z = -flap;
      }
      for (var wi = 0; wi < waterfallMats.length; wi++) {
        waterfallMats[wi].emissiveIntensity = 0.28 + 0.14 * Math.sin(sec * 6 - wi * 0.9);
      }
      if (millBlades) millBlades.rotation.z = -sec * 0.55;
      if (mode === 'overview' && overview.auto) {
        overview.yaw += dt * 0.065;
      }
    }

    if (mode === 'overview') {
      var fit = camera.aspect < 1 ? 1.38 : 1.0;
      var od = overview.dist * fit, ocp = Math.cos(overview.pitch);
      goalPos.set(Math.sin(overview.yaw) * ocp * od, 4.5 + Math.sin(overview.pitch) * od, Math.cos(overview.yaw) * ocp * od);
      goalLook.set(-2.0, 4.2, -1.5);
    } else if (mode === 'inspect') {
      var icp = Math.cos(inspect.pitch);
      goalPos.set(
        inspect.target.x + Math.sin(inspect.yaw) * icp * inspect.dist,
        inspect.target.y + Math.sin(inspect.pitch) * inspect.dist,
        inspect.target.z + Math.cos(inspect.yaw) * icp * inspect.dist
      );
      goalLook.copy(inspect.target);
    } else {
      var py = surfaceY(P.x, P.z) + EYE_Y;
      goalPos.set(P.x, py, P.z);
      var cp = Math.cos(P.pitch);
      goalLook.set(P.x - Math.sin(P.yaw) * cp * 10, py + Math.sin(P.pitch) * 10, P.z - Math.cos(P.yaw) * cp * 10);
    }

    if (!camInit || reduced) {
      camPos.copy(goalPos); camLook.copy(goalLook); camInit = true;
    } else {
      var alpha = 1 - Math.exp(-dt * 9.5);
      camPos.lerp(goalPos, alpha);
      camLook.lerp(goalLook, alpha);
    }
    camera.position.copy(camPos);
    camera.lookAt(camLook);

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  $('boot').hidden = true;
  P.x = 8.0; P.z = 162.0; P.yaw = 0.06; P.pitch = 0.04;
  if (/[?&]view=walk/.test(location.search)) setMode('walk');
  updateViewBtn();
  canvas.tabIndex = 0;
  requestAnimationFrame(frame);

  if (/[?&]thing=([\w-]+)/.test(location.search) && M.thing(RegExp.$1)) {
    goThing(RegExp.$1);
    open({ thing: RegExp.$1 });
  }

  window.MinestMaterial = {
    open: open, close: close, goThing: goThing, goHouse: goHouse, goRack: goRack, setMode: setMode, _inspect: inspect,
    player: P, near: function () { return near && near.id; }, current: function () { return cur; },
    loaded: function () { return glbLoaded; },
    counts: function () {
      return {
        models: Object.keys(mounts).length,
        glbLoaded: glbLoaded,
        houses: Object.keys(houseGroups).length,
        racks: Object.keys(rackGroups).length,
        lines: world.children.filter(function (o) { return o.isLine; }).length
      };
    },
    screenOf: function (id) {
      var v = anchors[id].clone().project(camera), r = canvas.getBoundingClientRect();
      return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height];
    }
  };
})();
