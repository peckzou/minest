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
  var camera = new THREE.PerspectiveCamera(46, 1, 0.15, 1000);

  // Crisp sunlit Marble lighting: bright warm sun + sky bounce + warm sand bounce (no milky fog!)
  scene.add(new THREE.HemisphereLight(0xf4f9ff, 0xd8c39e, 0.72));
  var sun = new THREE.DirectionalLight(0xfff5e0, 1.28);
  sun.position.set(64, 108, 56);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  var sc = sun.shadow.camera;
  sc.left = -70; sc.right = 70; sc.top = 70; sc.bottom = -70; sc.near = 15; sc.far = 260;
  sc.updateProjectionMatrix();
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  var fill = new THREE.DirectionalLight(0xcce6ff, 0.32);
  fill.position.set(-60, 48, -50);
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

  /* ---- 1. Asymmetric Marble Archipelago Heightfield & Multi-Tone Turquoise Sea ---- */
  var R_DISC = 65.0;

  // Precompute flat terraced pad list so houses & exhibits sit solidly on level ground
  var PADS = [];
  M.BRANDS.forEach(function (b) {
    var h = L.houses[b.id];
    var padH = (b.id === 'apple' || b.id === 'nike') ? 2.35 : (b.id === 'ikea') ? 2.55 : 1.85;
    PADS.push({ x: h.x, z: h.z, rIn: 6.8, rOut: 11.2, h: padH });
    // Forecourt plaza in front of pavilion
    PADS.push({ x: h.x + Math.cos(h.a) * 6.5, z: h.z + Math.sin(h.a) * 6.5, rIn: 3.8, rOut: 7.2, h: padH - 0.12 });
  });
  M.THINGS.forEach(function (t) {
    var q = L.things[t.id];
    if (!q.house) PADS.push({ x: q.x, z: q.z, rIn: 2.3, rOut: 4.8, h: 1.55 });
  });

  function rawArchipelagoHeight(x, z) {
    var r = Math.hypot(x, z), ang = Math.atan2(z, x);
    if (r > R_DISC - 1.2) return -1.8;

    // Organic coastline with coves, bays & promontories
    var coast = 45.2
      + 3.6 * Math.sin(ang * 2 + 0.4)
      + 2.4 * Math.cos(ang * 3 - 0.9)
      + 1.6 * Math.sin(ang * 5 + 1.7)
      + 0.9 * Math.cos(ang * 7 - 0.3);

    // Base island elevation
    var h = -1.55 + smoothstep(coast + 4.5, coast - 4.2, r) * 3.15;

    // Rolling green interior hills
    h += Math.max(0, 1 - r / 42) * (0.65 + 0.45 * Math.sin(x * 0.08 + 0.5) * Math.cos(z * 0.08 - 0.3));

    // Outlying Marble islets & sandbars in the turquoise sea!
    // 1) SE Palm Sandbar Islet (46, 31)
    var dSE = Math.hypot(x - 45.5, z - 30.5);
    h = Math.max(h, -1.3 + smoothstep(9.5, 2.5, dSE) * 2.45);
    // 2) SW Shell Islet (-46, 28)
    var dSW = Math.hypot(x + 46.5, z - 27.5);
    h = Math.max(h, -1.3 + smoothstep(8.2, 2.2, dSW) * 2.3);
    // 3) NE Lighthouse Rocky Promontory (44, -27)
    var dNE = Math.hypot(x - 44.0, z + 27.0);
    h = Math.max(h, -1.2 + smoothstep(9.8, 3.0, dNE) * 4.4);

    // Carve Central Turquoise Lagoon & Southern Harbour Channel — keeping land dry for exhibits!
    var dLagoon = Math.hypot((x - 4.0) * 0.92, (z - 3.5) * 1.08);
    var lagoonCut = smoothstep(10.8, 4.2, dLagoon) * 2.95;
    // Stream channel from NW waterfall plunge pool (-10.5, -10.5) into central lagoon (4, 3.5)
    var tStr = Math.max(0, Math.min(1, ((x + 10.5) * 14.5 + (z + 10.5) * 14.0) / (14.5 * 14.5 + 14.0 * 14.0)));
    var sx = -10.5 + tStr * 14.5 + Math.sin(tStr * Math.PI) * 1.8;
    var sz = -10.5 + tStr * 14.0 - Math.sin(tStr * Math.PI) * 1.4;
    var dStream = Math.hypot(x - sx, z - sz);
    var streamCut = smoothstep(3.4, 1.1, dStream) * 2.35;
    // Southern Harbour Bay indentation around (3.5, 48)
    var dBay = Math.hypot((x - 3.5) * 1.15, (z - 48.5) * 0.72);
    var bayCut = smoothstep(11.5, 4.5, dBay) * 2.7;
    h -= Math.max(lagoonCut, streamCut, bayCut);

    // Soaring NW Marble Twin-Crag Mountain (-16.5, -17.5) & Secondary Peak (-9.0, -20.5)
    var mx = x + 16.5, mz = z + 17.5, mr = Math.hypot(mx, mz), mang = Math.atan2(mz, mx);
    if (mr < 14.5) {
      var ridge = 1 + 0.16 * Math.sin(mang * 4 + 0.6) + 0.1 * Math.cos(mang * 7 - 1.2);
      var peak1 = Math.pow(Math.max(0, 1 - mr / (12.8 * ridge)), 1.55) * 20.5;
      // Stepped limestone strata ledges
      peak1 += Math.sin(peak1 * 1.3) * 0.22;
      h += peak1;
    }
    var mr2 = Math.hypot(x + 8.8, z + 20.8);
    if (mr2 < 9.5) {
      h += Math.pow(Math.max(0, 1 - mr2 / 9.2), 1.6) * 12.2;
    }
    var mr3 = Math.hypot(x + 21.5, z + 11.5);
    if (mr3 < 8.2) {
      h += Math.pow(Math.max(0, 1 - mr3 / 8.0), 1.7) * 9.4;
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

    // Fine Cartesian archipelago mesh trimmed cleanly to R_DISC - 0.9
    var N = 168, span = (R_DISC - 0.95) * 2;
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
      var z = -span / 2 + (iz / N) * span;
      for (var ix = 0; ix <= N; ix++) {
        var x = -span / 2 + (ix / N) * span;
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

  /* ---- 2. Waterfall, Bridges, Harbour Pier, Lighthouse & Winding Stone Stepping Paths ---- */
  var waterfallMats = [], boats = [], gulls = [];
  (function buildLandmarksAndPaths() {
    var stone = mat(0xe6dfd1, { roughness: 0.78 });
    var cobble = mat(0xd8cfbe, { roughness: 0.82 });
    var timber = mat(0xb88b5e, { roughness: 0.72 });
    var darkWood = mat(0x7c5838, { roughness: 0.78 });

    // 1) Cascading Waterfall down the SE face of the NW Crag (-14.8, -14.8 -> -10.5, -10.5)
    var wfGroup = new THREE.Group();
    world.add(wfGroup);
    for (var wi = 0; wi < 6; wi++) {
      var t0 = wi / 6, t1 = (wi + 1) / 6;
      var wx = -15.2 + (t0 + t1) * 0.5 * 4.6, wz = -15.2 + (t0 + t1) * 0.5 * 4.6;
      var wy0 = terrainHeight(-15.2 + t0 * 4.6, -15.2 + t0 * 4.6) + 0.25;
      var wy1 = terrainHeight(-15.2 + t1 * 4.6, -15.2 + t1 * 4.6) + 0.15;
      var wh = Math.hypot(wy0 - wy1, 1.1);
      var wm = new THREE.MeshStandardMaterial({
        color: 0xcff6fa, emissive: 0x6cd8e8, emissiveIntensity: 0.35, roughness: 0.15, transparent: true, opacity: 0.82
      });
      waterfallMats.push(wm);
      var seg = mesh(new THREE.BoxGeometry(1.45 - wi * 0.05, wh, 0.28), wm, wx, (wy0 + wy1) * 0.5, wz, wfGroup);
      seg.rotation.y = Math.PI / 4;
      seg.rotation.x = Math.atan2(0.95, Math.max(0.2, wy0 - wy1));
      seg.castShadow = false;
    }
    // Foam splash ring at waterfall plunge pool
    var splash = mesh(new THREE.CylinderGeometry(2.1, 2.3, 0.08, 28), mat(0xeafcfc, { emissive: 0x9ceaf2, emissiveIntensity: 0.3, roughness: 0.3 }), -10.2, 0.07, -10.2);
    splash.castShadow = false;

    // 2) Two Arched Stone & Timber Footbridges across the stream & lagoon neck
    function buildBridge(cx, cz, yaw, len) {
      var bg = new THREE.Group();
      bg.position.set(cx, 0.15, cz);
      bg.rotation.y = yaw;
      world.add(bg);
      var steps = 12;
      for (var i = 0; i <= steps; i++) {
        var u = (i / steps) - 0.5;
        var bx = u * len, by = Math.cos(u * Math.PI) * 1.15 + 1.25;
        var plank = mesh(new THREE.BoxGeometry(len / steps + 0.08, 0.14, 2.6), i % 2 ? timber : stone, bx, by, 0, bg);
        plank.rotation.z = -Math.sin(u * Math.PI) * 0.28;
        if (i % 3 === 0) {
          [-1.18, 1.18].forEach(function (rz) {
            mesh(new THREE.BoxGeometry(0.12, 0.82, 0.12), darkWood, bx, by + 0.45, rz, bg);
          });
        }
      }
      [-1.18, 1.18].forEach(function (rz) {
        for (var j = 0; j < steps; j++) {
          var u0 = (j / steps) - 0.5, u1 = ((j + 1) / steps) - 0.5;
          var x0 = u0 * len, x1 = u1 * len;
          var y0 = Math.cos(u0 * Math.PI) * 1.15 + 2.0, y1 = Math.cos(u1 * Math.PI) * 1.15 + 2.0;
          var rl = mesh(new THREE.BoxGeometry(Math.hypot(x1 - x0, y1 - y0) + 0.05, 0.09, 0.09), darkWood, (x0 + x1) / 2, (y0 + y1) / 2, rz, bg);
          rl.rotation.z = Math.atan2(y1 - y0, x1 - x0);
        }
      });
    }
    buildBridge(-4.2, -4.0, -Math.PI / 4, 8.2);
    buildBridge(4.0, 13.2, 0, 9.6);

    // 3) Southern Wooden Harbour Pier & Sailboats (x = 3.5, z = 40..54)
    var pier = new THREE.Group();
    world.add(pier);
    for (var pz = 39.5; pz <= 53.5; pz += 0.68) {
      mesh(new THREE.BoxGeometry(3.4, 0.14, 0.56), timber, 3.5, 1.15, pz, pier);
      if (Math.round(pz * 2) % 4 === 0) {
        [-1.45, 1.45].forEach(function (px) {
          mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.6, 10), darkWood, 3.5 + px, 0.15, pz, pier);
        });
      }
    }
    // Harbour wooden bollards & warm lanterns
    [[2.05, 46.5], [4.95, 53.0]].forEach(function (lp) {
      mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.1, 10), darkWood, lp[0], 2.2, lp[1], pier);
      mesh(new THREE.SphereGeometry(0.22, 14, 12), mat(0xfff0c2, { emissive: 0xffcf70, emissiveIntensity: 0.75 }), lp[0], 3.3, lp[1], pier);
    });

    // Sailboats moored by the pier & drifting in the turquoise coves
    [[8.8, 50.5, 0.35, 0xd9483b], [-3.2, 52.0, -0.45, 0x2b6cb0], [52.0, -6.0, 1.85, 0xe89b2d], [-51.5, 8.0, 2.75, 0x2f8f78]].forEach(function (b) {
      var bg = new THREE.Group();
      bg.position.set(b[0], 0.08, b[1]);
      bg.rotation.y = b[2];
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

    // 4) Iconic Red-and-White Striped Marble Lighthouse on NE Rocky Headland (44, -27)
    var lh = new THREE.Group();
    lh.position.set(44.0, terrainHeight(44.0, -27.0) - 0.1, -27.0);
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
    // Keeper's cottage beside lighthouse
    mesh(new THREE.BoxGeometry(2.8, 1.9, 2.2), mat(0xf6f2e8, { roughness: 0.75 }), -2.4, 1.1, 1.2, lh);
    var lRoof = mesh(new THREE.ConeGeometry(2.1, 1.2, 4), mat(0xc85a3a, { roughness: 0.65 }), -2.4, 2.65, 1.2, lh);
    lRoof.rotation.y = Math.PI / 4;

    // 5) Organic Winding Flagstone Stepping Paths connecting exhibits & houses (InstancedMesh = 1 draw call!)
    var stones = [];
    var free = M.THINGS.filter(function (t) { return !t.brand; });
    for (var fi = 0; fi < free.length; fi++) {
      var p0 = L.things[free[fi].id], p1 = L.things[free[(fi + 1) % free.length].id];
      var dist = Math.hypot(p1.x - p0.x, p1.z - p0.z);
      if (dist > 26) continue;
      var cnt = Math.max(3, Math.floor(dist / 1.35));
      for (var si = 1; si < cnt; si++) {
        var tt = si / cnt;
        var sx = p0.x + (p1.x - p0.x) * tt, sz = p0.z + (p1.z - p0.z) * tt;
        // Pull slightly inward from exhibit center so stones form a walking lane
        var sAng = Math.atan2(sz, sx);
        sx -= Math.cos(sAng) * 2.3; sz -= Math.sin(sAng) * 2.3;
        var sy = terrainHeight(sx, sz);
        if (sy > 0.55) stones.push([sx, sy + 0.03, sz, sAng]);
      }
    }
    // Branches to each brand house forecourt
    M.BRANDS.forEach(function (b) {
      var h = L.houses[b.id];
      for (var bi = 1; bi <= 7; bi++) {
        var bx = h.x + Math.cos(h.a) * (4.2 + bi * 1.25);
        var bz = h.z + Math.sin(h.a) * (4.2 + bi * 1.25);
        var by = terrainHeight(bx, bz);
        if (by > 0.55) stones.push([bx, by + 0.03, bz, h.a]);
      }
    });
    var stDummy = new THREE.Object3D(), stRnd = rnd(103);
    var stIm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.62, 0.68, 0.08, 10), stone, stones.length);
    stIm.receiveShadow = true;
    stones.forEach(function (s, idx2) {
      stDummy.position.set(s[0] + (stRnd() - 0.5) * 0.25, s[1], s[2] + (stRnd() - 0.5) * 0.25);
      stDummy.scale.set(0.85 + stRnd() * 0.45, 1, 0.75 + stRnd() * 0.4);
      stDummy.rotation.set(0, stRnd() * 3.14, 0);
      stDummy.updateMatrix();
      stIm.setMatrixAt(idx2, stDummy.matrix);
    });
    world.add(stIm);

    // 6) Circling White Seagulls above the harbour & crags
    for (var gi = 0; gi < 7; gi++) {
      var gull = new THREE.Group();
      var wingMat = mat(0xffffff, { roughness: 0.5, side: THREE.DoubleSide });
      var wL = mesh(new THREE.BoxGeometry(0.55, 0.03, 0.18), wingMat, -0.26, 0, 0, gull);
      var wR = mesh(new THREE.BoxGeometry(0.55, 0.03, 0.18), wingMat, 0.26, 0, 0, gull);
      wL.castShadow = false; wR.castShadow = false;
      world.add(gull);
      gulls.push({ g: gull, wL: wL, wR: wR, r: 16 + gi * 4.5, y: 15 + (gi % 3) * 3.5, sp: 0.22 + (gi % 3) * 0.05, ph: gi * 1.1 });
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
        if (Math.hypot(hh.x - x, hh.z - z) < padHouse) ok = false;
        if (Math.hypot(hh.x + Math.cos(hh.a) * 6.5 - x, hh.z + Math.sin(hh.a) * 6.5 - z) < 5.8) ok = false;
      });
      Object.keys(L.things).forEach(function (k) {
        var tt = L.things[k];
        if (Math.hypot(tt.x - x, tt.z - z) < padThing) ok = false;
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

    // Palms on the sandy islets & beaches!
    [[44.5, 29.5], [47.2, 32.0], [43.0, 32.8], [-45.5, 26.8], [-47.8, 29.0], [-9.5, 42.5], [14.5, 41.0], [-38.5, 21.0], [39.5, 24.5]].forEach(function (p, i) {
      if (clearOfExhibits(p[0], p[1], 7.0, 3.2)) addPalm(p[0], p[1], 0.88 + (i % 3) * 0.14, i * 1.3);
    });

    // Rich forest groves across hills, lagoon banks & cliff ledges
    for (var ti = 0; ti < 210; ti++) {
      var a = q() * Math.PI * 2, r = 6.5 + Math.pow(q(), 0.75) * 40.0;
      var tx = Math.cos(a) * r, tz = Math.sin(a) * r;
      if (!clearOfExhibits(tx, tz, 8.2, 3.4)) continue;
      var ty = terrainHeight(tx, tz);
      if (ty < 1.2) continue;
      var kind = ty > 5.0 ? 1 : (ti % 11 === 0 ? 3 : ti % 6 === 0 ? 2 : ti % 4 === 0 ? 1 : 0);
      addMarbleTree(tx, tz, 0.72 + q() * 0.52, kind);
    }

    // Lush bushes & wildflower clusters (InstancedMesh = fast & smooth, NOT toy cubes!)
    var bushDummy = new THREE.Object3D();
    var bushIm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.62, 12, 10), mat(0x6ab34c, { roughness: 0.88 }), 95);
    bushIm.castShadow = true; bushIm.receiveShadow = true;
    var bi = 0;
    for (var att = 0; att < 260 && bi < 95; att++) {
      var ba = q() * Math.PI * 2, br = 9 + q() * 38;
      var bx = Math.cos(ba) * br, bz = Math.sin(ba) * br, by = terrainHeight(bx, bz);
      if (by < 1.22 || by > 8.5 || !clearOfExhibits(bx, bz, 6.8, 2.5)) continue;
      bushDummy.position.set(bx, by + 0.18, bz);
      bushDummy.scale.set(0.7 + q() * 0.85, 0.52 + q() * 0.35, 0.7 + q() * 0.85);
      bushDummy.rotation.y = q() * 6.28;
      bushDummy.updateMatrix();
      bushIm.setMatrixAt(bi++, bushDummy.matrix);
    }
    bushIm.count = bi;
    world.add(bushIm);

    // Park benches & warm brass path lanterns overlooking the lagoon & harbour
    var bronze = mat(0x3a3632, { metalness: 0.6, roughness: 0.4 });
    var benchWood = mat(0xc49464, { roughness: 0.68 });
    [[-1.5, 11.5, 0.2], [10.5, 9.5, -0.9], [-12.5, 2.5, 1.4], [12.5, -6.5, -2.1], [-2.0, 32.5, 3.1], [20.5, 11.5, -1.6]].forEach(function (bp) {
      var by = terrainHeight(bp[0], bp[1]);
      if (by < 1.1 || !clearOfExhibits(bp[0], bp[1], 6.5, 2.8)) return;
      var bg = new THREE.Group(); bg.position.set(bp[0], by, bp[1]); bg.rotation.y = bp[2]; world.add(bg);
      mesh(new THREE.BoxGeometry(1.7, 0.08, 0.52), benchWood, 0, 0.46, 0, bg);
      mesh(new THREE.BoxGeometry(1.7, 0.44, 0.07), benchWood, 0, 0.74, -0.22, bg).rotation.x = -0.15;
      [-0.68, 0.68].forEach(function (lx) { mesh(new THREE.BoxGeometry(0.08, 0.46, 0.48), bronze, lx, 0.23, 0, bg); });
      // Accompanying warm lantern post
      mesh(new THREE.CylinderGeometry(0.055, 0.08, 2.55, 10), bronze, 1.35, 1.28, -0.15, bg);
      mesh(new THREE.SphereGeometry(0.19, 14, 12), mat(0xfff1c4, { emissive: 0xffcf6e, emissiveIntensity: 0.65 }), 1.35, 2.65, -0.15, bg);
    });
  })();

  /* ---- 4. Eight Distinct Landmark Architectural Brand Houses ---- */
  var picks = [], houseGroups = {};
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
    var w = Math.max(7.2, h.n * 2.68 + 2.6);
    var groundY = terrainHeight(h.x, h.z);

    var creamWall = mat(0xf7f3ea, { roughness: 0.72 });
    var warmStone = mat(0xe3dac9, { roughness: 0.76 });
    var darkSteel = mat(0x2a2e35, { metalness: 0.65, roughness: 0.32 });
    var silverAlu = mat(0xd4d8de, { metalness: 0.78, roughness: 0.24 });
    var warmOak = mat(0xcfa572, { roughness: 0.56 });
    var cedar = mat(0xa87246, { roughness: 0.64 });
    var clearGlass = mat(0xd4eef8, { transparent: true, opacity: 0.28, roughness: 0.08, metalness: 0.1 });

    g.position.set(h.x, groundY, h.z);
    g.scale.setScalar(1.48);
    g.rotation.y = -h.a - Math.PI / 2; // Open front (-z) faces outward along h.a
    world.add(g);
    houseGroups[b.id] = g;

    // Stepped architectural terrace foundation
    mesh(new THREE.BoxGeometry(w + 0.9, 0.18, 5.8), warmStone, 0, 0.09, 0, g);
    mesh(new THREE.BoxGeometry(w + 0.3, 0.18, 5.2), creamWall, 0, 0.25, 0, g);

    var span = h.n * 2.55;
    var fasciaY = 3.22, fasciaZ = -2.58, signInk = '#1d1f23';

    if (b.id === 'apple') {
      // Cupertino Glass & Blonde-Oak Pavilion with Rounded Cantilever Roof & Skylight Oculus
      mesh(new THREE.BoxGeometry(w, 3.05, 0.18), creamWall, 0, 1.86, 2.3, g);
      [-1, 1].forEach(function (sd) {
        mesh(new THREE.BoxGeometry(0.05, 3.0, 4.4), clearGlass, sd * (w / 2 - 0.12), 1.86, 0, g).castShadow = false;
        mesh(new THREE.CylinderGeometry(0.075, 0.075, 3.05, 18), silverAlu, sd * (w / 2 - 0.24), 1.86, -2.2, g);
        mesh(new THREE.CylinderGeometry(0.075, 0.075, 3.05, 18), silverAlu, sd * (w / 2 - 0.24), 1.86, 2.2, g);
      });
      // Rounded cantilevered silver-white roof + warm oak soffit + skylight ring
      mesh(new THREE.BoxGeometry(w + 1.5, 0.16, 6.3), silverAlu, 0, 3.46, 0, g);
      mesh(new THREE.BoxGeometry(w + 1.1, 0.06, 5.9), warmOak, 0, 3.35, 0, g);
      mesh(new THREE.TorusGeometry(1.15, 0.08, 10, 36), silverAlu, 0, 3.56, 0, g).rotation.x = Math.PI / 2;
      // Blonde oak display table & glowing keynote backdrop
      mesh(new THREE.BoxGeometry(span + 0.8, 0.11, 1.6), warmOak, 0, 0.96, -1.12, g);
      [-1, 1].forEach(function (sd) {
        mesh(new THREE.BoxGeometry(0.13, 0.62, 1.46), warmOak, sd * (span / 2 + 0.2), 0.62, -1.12, g);
        var px = sd * (w / 2 - 0.9);
        mesh(new THREE.CylinderGeometry(0.36, 0.3, 0.52, 20), warmStone, px, 0.6, 1.35, g);
        mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.9, 8), cedar, px, 1.25, 1.35, g);
        mesh(new THREE.SphereGeometry(0.56, 16, 12), mat(0x659e52, { roughness: 0.85 }), px, 1.9, 1.35, g).scale.y = 0.8;
      });
      mesh(new THREE.BoxGeometry(w - 1.6, 1.75, 0.06), mat(0xffffff, { emissive: 0xeaf2fa, emissiveIntensity: 0.55 }), 0, 1.95, 2.15, g).castShadow = false;
      fasciaY = 3.46; fasciaZ = -3.16;

    } else if (b.id === 'tesla') {
      // Sculptural Cantilevered Gull-Wing Energy Showroom & Turntable
      mesh(new THREE.BoxGeometry(w + 0.1, 0.06, 4.9), mat(0x23272e, { roughness: 0.34, metalness: 0.16 }), 0, 0.36, 0, g);
      mesh(new THREE.BoxGeometry(w, 3.15, 0.2), mat(0x2c3038, { roughness: 0.45 }), 0, 1.92, 2.3, g);
      // Angled V-columns + sweeping gull-wing canopy with crimson energy edge
      [-1, 1].forEach(function (sd) {
        var col = mesh(new THREE.CylinderGeometry(0.075, 0.075, 3.25, 16), darkSteel, sd * (w / 2 - 0.32), 1.92, -2.15, g);
        col.rotation.z = -sd * 0.08;
        var wing = mesh(new THREE.BoxGeometry(w * 0.58, 0.16, 6.2), mat(0xf6f7f9, { roughness: 0.28 }), sd * (w * 0.27), 3.55, 0, g);
        wing.rotation.z = sd * 0.11;
      });
      mesh(new THREE.BoxGeometry(w + 1.1, 0.06, 0.12), mat(0xd62834, { emissive: 0x8a1118, emissiveIntensity: 0.35 }), 0, 3.36, -3.05, g);
      // Illuminated circular showroom turntable under Model 3 + vertical light blades
      mesh(new THREE.CylinderGeometry(1.82, 1.9, 0.08, 48), mat(0xe6e8ec, { roughness: 0.25, metalness: 0.2 }), -1.25, 0.41, -1.12, g);
      for (var si = 0; si < 5; si++) {
        mesh(new THREE.BoxGeometry(0.09, 2.45, 0.05), mat(0xffffff, { emissive: 0xf2f6fc, emissiveIntensity: 0.7 }), -w / 2 + 1.0 + si * (w - 2.0) / 4, 1.9, 2.15, g).castShadow = false;
      }
      fasciaY = 3.52; fasciaZ = -3.08;

    } else if (b.id === 'cocacola') {
      // Warm Retro-Modern Harbour Soda Pavilion with Terracotta Barrel Vault & Striped Awning
      mesh(new THREE.BoxGeometry(w, 3.05, 0.2), mat(0xfaf4e8, { roughness: 0.7 }), 0, 1.86, 2.3, g);
      // Red-and-cream checkerboard tile floor
      for (var cx = -3; cx <= 3; cx++) for (var cz = -2; cz <= 1; cz++) {
        mesh(new THREE.BoxGeometry(0.95, 0.03, 0.95), mat((cx + cz) % 2 ? 0xc8282f : 0xfbf8f0, { roughness: 0.38 }), cx * 0.96, 0.35, cz * 0.96, g).castShadow = false;
      }
      [-1, 1].forEach(function (sd) {
        mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.05, 16), mat(0xc8282f, { roughness: 0.35 }), sd * (w / 2 - 0.3), 1.86, -2.15, g);
      });
      // Barrel-vault crimson roof + striped café awning in front
      var arch = mesh(new THREE.CylinderGeometry(2.9, 2.9, w + 0.8, 36, 1, false, 0, Math.PI), mat(0xc8282f, { roughness: 0.42 }), 0, 3.35, 0, g);
      arch.rotation.z = Math.PI / 2; arch.rotation.y = Math.PI / 2; arch.scale.set(1, 0.36, 1);
      for (var aw = -4; aw <= 4; aw++) {
        var stp = mesh(new THREE.BoxGeometry((w + 0.6) / 9, 0.08, 1.15), mat(aw % 2 ? 0xc8282f : 0xfbf8f0, { roughness: 0.55 }), aw * ((w + 0.6) / 9), 2.95, -2.65, g);
        stp.rotation.x = 0.32;
      }
      // Soda fountain counter + walnut bottle shelves
      mesh(new THREE.BoxGeometry(span + 1.1, 0.62, 1.38), mat(0xc8282f, { roughness: 0.32 }), 0, 0.66, -1.12, g);
      mesh(new THREE.BoxGeometry(span + 1.24, 0.08, 1.52), mat(0xfbf9f4, { roughness: 0.22 }), 0, 0.99, -1.12, g);
      [1.58, 2.28].forEach(function (sy, r) {
        mesh(new THREE.BoxGeometry(w - 1.5, 0.07, 0.36), cedar, 0, sy, 1.98, g);
        for (var bi = 0; bi < 8; bi++) {
          var bx = -w / 2 + 1.15 + bi * (w - 2.3) / 7;
          mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.34, 14), mat(r ? 0x2c120a : 0x84c4b0, { roughness: 0.16 }), bx, sy + 0.2, 1.98, g);
        }
      });
      fasciaY = 3.38; fasciaZ = -2.86; signInk = '#ffffff';

    } else if (b.id === 'lego') {
      // Danish Stepped Color-Block Studio House with Round Skylight Studs
      mesh(new THREE.BoxGeometry(w, 3.05, 0.2), creamWall, 0, 1.86, 2.3, g);
      [-1, 1].forEach(function (sd) {
        mesh(new THREE.BoxGeometry(0.22, 3.05, 0.22), mat(sd < 0 ? 0xd9322a : 0x1e6fd9, { roughness: 0.35 }), sd * (w / 2 - 0.25), 1.86, -2.15, g);
      });
      mesh(new THREE.BoxGeometry(w + 0.9, 0.46, 5.8), mat(0xf4c21b, { roughness: 0.32 }), 0, 3.58, 0, g);
      for (var st = -2; st <= 2; st++) {
        mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.22, 24), mat(0xf4c21b, { roughness: 0.32 }), st * 1.45, 3.92, -0.6, g);
      }
      // Birch exhibition counter + geometric primary relief wall
      mesh(new THREE.BoxGeometry(span + 1.1, 0.64, 1.42), creamWall, 0, 0.66, -1.12, g);
      mesh(new THREE.BoxGeometry(span + 1.2, 0.06, 1.5), warmOak, 0, 1.0, -1.12, g);
      var lCols = [0xd9322a, 0xf4c21b, 0x1e6fd9, 0x4ca84c, 0xf7f3ea];
      for (var lx = -3; lx <= 3; lx++) for (var ly = 0; ly < 3; ly++) {
        mesh(new THREE.BoxGeometry(0.56, 0.56, 0.1), mat(lCols[(lx + 3 + ly * 2) % lCols.length], { roughness: 0.3 }), lx * 0.66, 1.25 + ly * 0.66, 2.12, g);
      }
      fasciaY = 3.58; fasciaZ = -2.92;

    } else if (b.id === 'nike') {
      // Sweeping Stadium Wing Canopy & Curved Terracotta Running Track
      mesh(new THREE.BoxGeometry(w, 3.0, 0.2), mat(0xe2ddd4, { roughness: 0.8 }), 0, 1.84, 2.3, g);
      for (var sl = 0; sl < Math.floor(w / 0.45); sl++) {
        mesh(new THREE.BoxGeometry(0.06, 2.88, 0.09), warmOak, -w / 2 + 0.3 + sl * 0.45, 1.84, 2.16, g);
      }
      [-1, 1].forEach(function (sd) {
        mesh(new THREE.CylinderGeometry(0.075, 0.095, 3.2, 16), darkSteel, sd * (w / 2 - 0.3), 1.92, -2.15, g);
      });
      var swoop = mesh(new THREE.BoxGeometry(w + 1.4, 0.16, 6.2), mat(0xfaf8f4, { roughness: 0.38 }), 0, 3.54, 0, g);
      swoop.rotation.x = 0.12; swoop.rotation.z = 0.04;
      mesh(new THREE.BoxGeometry(w + 1.42, 0.06, 0.1), mat(0xf26419, { roughness: 0.35 }), 0, 3.18, -3.05, g).rotation.z = 0.04;
      // Terracotta athletics track lane + stepped concrete risers
      mesh(new THREE.BoxGeometry(w + 0.2, 0.035, 1.55), mat(0xc85236, { roughness: 0.78 }), 0, 0.36, 0.35, g);
      [-0.62, 0, 0.62].forEach(function (zo) {
        mesh(new THREE.BoxGeometry(w + 0.2, 0.04, 0.04), mat(0xfaf8f4), 0, 0.365, 0.35 + zo, g);
      });
      [-1.28, 1.28].forEach(function (px, idx2) {
        mesh(new THREE.CylinderGeometry(0.72, 0.76, idx2 ? 0.68 : 0.56, 32), warmStone, px, 0.34 + (idx2 ? 0.34 : 0.28), -1.12, g);
      });
      fasciaY = 3.44; fasciaZ = -3.02;

    } else if (b.id === 'ikea') {
      // Scandinavian Pitched-Gable Cobalt & Birch Timber House with Warm Living Room Interior
      mesh(new THREE.BoxGeometry(w, 3.05, 0.2), mat(0x1f5bb5, { roughness: 0.52 }), 0, 1.86, 2.3, g);
      [-1, 1].forEach(function (sd) {
        mesh(new THREE.BoxGeometry(0.18, 3.05, 4.7), warmOak, sd * (w / 2 - 0.12), 1.86, 0, g);
        // Framed Nordic side window
        mesh(new THREE.BoxGeometry(0.24, 1.35, 1.55), creamWall, sd * (w / 2 - 0.12), 2.05, -0.3, g);
        mesh(new THREE.BoxGeometry(0.26, 1.15, 1.35), clearGlass, sd * (w / 2 - 0.12), 2.05, -0.3, g).castShadow = false;
      });
      // Steep pitched Nordic gable roof in warm slate & yellow fascia accent
      var sh = new THREE.Shape(); sh.moveTo(-3.05, 0); sh.lineTo(0, 1.65); sh.lineTo(3.05, 0); sh.closePath();
      var gg = new THREE.ExtrudeGeometry(sh, { depth: w + 1.0, bevelEnabled: false });
      gg.translate(0, 0, -(w + 1.0) / 2); gg.rotateY(Math.PI / 2);
      mesh(gg, mat(0x3a4656, { roughness: 0.65 }), 0, 3.38, 0, g);
      mesh(new THREE.BoxGeometry(w + 1.02, 0.08, 0.1), mat(0xf6c91e, { roughness: 0.4 }), 0, 3.36, -3.02, g);
      // Cozy woven wool rug + warm glowing pendant globe
      mesh(new THREE.BoxGeometry(w - 1.2, 0.035, 3.9), mat(0xe4dac8, { roughness: 0.95 }), 0, 0.36, -0.35, g);
      mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.85, 8), darkSteel, 0, 3.1, -0.5, g);
      mesh(new THREE.SphereGeometry(0.36, 20, 14), mat(0xfff4dc, { emissive: 0xffd994, emissiveIntensity: 0.6 }), 0, 2.65, -0.5, g);
      fasciaY = 3.65; fasciaZ = -3.02; signInk = '#ffffff';

    } else if (b.id === 'nintendo') {
      // Kyoto Cedar-Timber & Vermilion Pavilion with Overhanging Tiled Eaves & Shoji Screen
      mesh(new THREE.BoxGeometry(w, 3.05, 0.2), creamWall, 0, 1.86, 2.3, g);
      // Glowing round moon window / shoji backdrop + cedar lattice
      mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.08, 36), mat(0xfff6e5, { emissive: 0xffe6b8, emissiveIntensity: 0.55 }), 0, 2.0, 2.16, g).rotation.x = Math.PI / 2;
      [-1, 1].forEach(function (sd) {
        mesh(new THREE.CylinderGeometry(0.1, 0.11, 3.05, 16), mat(0xc81d25, { roughness: 0.42 }), sd * (w / 2 - 0.35), 1.86, -2.1, g);
        mesh(new THREE.CylinderGeometry(0.1, 0.11, 3.05, 16), cedar, sd * (w / 2 - 0.35), 1.86, 2.1, g);
      });
      // Layered overhanging Kyoto hipped eaves
      var eave1 = mesh(new THREE.ConeGeometry(w * 0.74, 1.25, 4), mat(0x363b44, { roughness: 0.62 }), 0, 3.95, 0, g);
      eave1.rotation.y = Math.PI / 4; eave1.scale.set(1.15, 1, 0.85);
      mesh(new THREE.BoxGeometry(w + 1.1, 0.12, 5.9), cedar, 0, 3.35, 0, g);
      // Lacquered console podium
      mesh(new THREE.BoxGeometry(2.6, 0.66, 1.36), mat(0xc81d25, { roughness: 0.34 }), 0, 0.67, -1.12, g);
      mesh(new THREE.BoxGeometry(2.72, 0.06, 1.46), warmOak, 0, 1.01, -1.12, g);
      fasciaY = 3.42; fasciaZ = -2.96; signInk = '#ffffff';

    } else {
      // Pampers Sunlit Seaside Nursery Cottage with Sage Shingle Roof & Flower Boxes
      mesh(new THREE.BoxGeometry(w, 3.05, 0.2), creamWall, 0, 1.86, 2.3, g);
      [-1, 1].forEach(function (sd) {
        mesh(new THREE.BoxGeometry(0.14, 3.05, 4.5), creamWall, sd * (w / 2 - 0.12), 1.86, 0, g);
        // Planter flower box at front corners
        mesh(new THREE.BoxGeometry(0.9, 0.34, 0.42), warmOak, sd * (w / 2 - 0.65), 0.52, -2.25, g);
        mesh(new THREE.SphereGeometry(0.28, 12, 10), mat(0x6ab34c), sd * (w / 2 - 0.65), 0.78, -2.25, g).scale.set(1.4, 0.6, 0.8);
      });
      var cSh = new THREE.Shape(); cSh.moveTo(-3.0, 0); cSh.quadraticCurveTo(0, 1.85, 3.0, 0); cSh.closePath();
      var cGeo = new THREE.ExtrudeGeometry(cSh, { depth: w + 0.9, bevelEnabled: false });
      cGeo.translate(0, 0, -(w + 0.9) / 2); cGeo.rotateY(Math.PI / 2);
      mesh(cGeo, mat(0x3ba69c, { roughness: 0.58 }), 0, 3.36, 0, g);
      // Soft rounded nursery counter
      mesh(new THREE.CylinderGeometry(1.22, 1.28, 0.64, 36), creamWall, 0, 0.66, -1.12, g);
      mesh(new THREE.CylinderGeometry(1.28, 1.28, 0.06, 36), warmOak, 0, 1.0, -1.12, g);
      fasciaY = 3.55; fasciaZ = -2.95; signInk = '#ffffff';
    }

    // Architectural fascia sign plate (subtle dark/light plaque, never a giant billboard)
    var plateBg = signInk === '#ffffff' ? 0x22252b : 0xf6f3ec;
    mesh(new THREE.BoxGeometry(3.4, 0.52, 0.08), mat(plateBg, { roughness: 0.42 }), 0, fasciaY, fasciaZ, g);
    var signPlane = mesh(new THREE.PlaneGeometry(3.2, 0.56), new THREE.MeshBasicMaterial({
      map: fasciaTexture(b.name, signInk, b.zh), transparent: true, depthWrite: false
    }), 0, fasciaY, fasciaZ - 0.05, g);
    signPlane.rotation.y = Math.PI;
    signPlane.castShadow = false;

    var hit = new THREE.Mesh(new THREE.BoxGeometry((w + 0.6) * 1.48, 6.5, 8.5), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(h.x, groundY + 3.2, h.z);
    hit.rotation.y = g.rotation.y;
    hit.userData = { brand: b.id };
    world.add(hit);
    picks.push(hit);
  }
  M.BRANDS.forEach(buildPavilion);

  /* ---- 5. Landscaped Exhibit Plinths & 50 Real .glb 3D Models ---- */
  var FLOOR_ITEMS = { stroller: 2.05, carseat: 1.5, tricycle: 1.8, bicycle: 2.35, bed: 2.55, fridge: 2.3, washer: 1.72, suitcase: 1.5 };
  var HOUSE_FLOOR = { crib: 2.1, billy: 2.42, chair: 1.62, model3: 3.85, charger: 2.35 };
  var TARGET_SIZE = {
    diaper: 1.32, bottle: 1.02, blanket: 1.22, pacifier: 0.9, rattle: 1.0,
    duplo: 1.25, picturebook: 1.22, crayon: 1.1, spoon: 1.02, cup: 0.92, toothbrush: 1.02, shoes: 1.08, ball: 0.95, teddy: 1.28,
    lego: 1.2, pencil: 1.1, notebook: 1.15, schoolbag: 1.32, ruler: 1.22, watch: 0.96, switch: 1.3, basketball: 1.0, coke: 1.15, can: 0.9,
    glasses: 1.05, iphone: 1.2, airpods: 1.02, sneakers: 1.25, jeans: 1.22, guitar: 1.9, idcard: 1.0, macbook: 1.45,
    lightbulb: 1.0, mug: 0.9, pan: 1.25, applewatch: 1.02, card: 0.95
  };
  var TILT_ITEMS = { spoon: 0.45, idcard: 0.45, card: 0.35, picturebook: 0.22, notebook: 0.2 };

  var mounts = {}, anchors = {}, glbLoaded = 0;
  var plinthStone = mat(0xf2ede2, { roughness: 0.58 });
  var plinthDeck = mat(0xd8c8ac, { roughness: 0.72 });
  var oakTrim = mat(0xc49563, { roughness: 0.58 });

  M.THINGS.forEach(function (t) {
    var p = L.things[t.id];
    var g = new THREE.Group();
    var groundY = terrainHeight(p.x, p.z);
    g.position.set(p.x, groundY, p.z);
    g.rotation.y = -p.a + Math.PI / 2;
    world.add(g);

    var mountY = 0;
    if (p.house) {
      if (HOUSE_FLOOR[t.id]) {
        mountY = t.id === 'model3' ? 0.65 : 0.56;
      } else if (p.house === 'nike') {
        mountY = t.id === 'basketball' ? 1.52 : 1.34;
      } else {
        mountY = 1.53;
      }
    } else if (FLOOR_ITEMS[t.id]) {
      // Landscaped timber-and-travertine garden terrace deck for large exhibits
      mesh(new THREE.CylinderGeometry(1.62, 1.72, 0.12, 36), plinthDeck, 0, 0.06, 0, g);
      mesh(new THREE.CylinderGeometry(1.42, 1.46, 0.08, 36), plinthStone, 0, 0.15, 0, g);
      mountY = 0.19;
    } else {
      // Sculpted warm travertine & oak museum pedestal in a stone garden alcove
      mesh(new THREE.CylinderGeometry(1.15, 1.22, 0.08, 32), plinthDeck, 0, 0.04, 0, g);
      mesh(new THREE.CylinderGeometry(0.52, 0.58, 0.92, 32), plinthStone, 0, 0.52, 0, g);
      mesh(new THREE.CylinderGeometry(0.66, 0.62, 0.09, 32), oakTrim, 0, 1.02, 0, g);
      mountY = 1.07;
    }

    var holder = new THREE.Group();
    holder.position.y = mountY;
    g.add(holder);
    mounts[t.id] = holder;

    var target = new THREE.Vector3(p.x, groundY + mountY + 0.55, p.z);
    anchors[t.id] = target;

    var hitR = (FLOOR_ITEMS[t.id] || HOUSE_FLOOR[t.id] || 1.25) * 0.74;
    var hit = new THREE.Mesh(new THREE.SphereGeometry(Math.max(1.1, hitR), 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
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

  // Stream all 50 .glb files via GLTFLoader (5 concurrent requests)
  (function streamModels() {
    if (!THREE.GLTFLoader) return;
    var loader = new THREE.GLTFLoader();
    var queue = M.THINGS.slice(), active = 0, total = queue.length;
    var loadBadge = $('loading');

    function placeGLB(t, gltf) {
      var root = gltf.scene || (gltf.scenes && gltf.scenes[0]);
      if (!root) return;
      if (t.id === 'guitar') root.rotation.x = Math.PI / 2 - 0.16;
      if (t.id === 'model3') root.rotation.y = -0.52;
      if (t.id === 'crib') root.rotation.y = 0.25;
      if (t.id === 'chair') root.rotation.y = -0.35;
      if (TILT_ITEMS[t.id]) root.rotation.x = TILT_ITEMS[t.id];

      root.traverse(function (node) {
        if (!node.isMesh) return;
        node.castShadow = true;
        node.receiveShadow = true;
        if (node.material) {
          if (t.id === 'cup') {
            node.material = node.material.clone();
            node.material.color.setHex(0x7ccae8);
            node.material.transparent = true;
            node.material.opacity = 0.72;
            node.material.roughness = 0.12;
          } else if (t.id === 'model3' && node.material.color) {
            var c = node.material.color;
            if (c.r > 0.45 && c.g > 0.45 && c.b > 0.45 && Math.abs(c.r - c.b) < 0.08) {
              node.material = node.material.clone();
              node.material.color.setHex(0xc41e2a);
              node.material.metalness = 0.48;
              node.material.roughness = 0.2;
            }
          }
        }
      });

      root.updateMatrixWorld(true);
      var box = new THREE.Box3().setFromObject(root);
      var sz = new THREE.Vector3(), ctr = new THREE.Vector3();
      box.getSize(sz); box.getCenter(ctr);
      var maxDim = Math.max(sz.x, sz.y, sz.z) || 1;
      var want = FLOOR_ITEMS[t.id] || HOUSE_FLOOR[t.id] || TARGET_SIZE[t.id] || 1.1;
      var scale = want / maxDim;

      var wrap = new THREE.Group();
      root.position.set(-ctr.x, -box.min.y, -ctr.z);
      wrap.add(root);
      wrap.scale.setScalar(scale);

      var holder = mounts[t.id];
      if (holder) {
        holder.add(wrap);
        var p = L.things[t.id], gy = terrainHeight(p.x, p.z);
        anchors[t.id].set(p.x, gy + holder.position.y + (sz.y * scale) * 0.52, p.z);
      }
    }

    function pump() {
      while (active < 5 && queue.length) {
        (function (t) {
          active++;
          loader.load('models/' + t.id + '.glb', function (gltf) {
            placeGLB(t, gltf);
            glbLoaded++; active--;
            if (loadBadge) {
              if (glbLoaded >= total) loadBadge.hidden = true;
              else { loadBadge.hidden = false; loadBadge.textContent = '正在加载 3D 藏品 ' + glbLoaded + ' / ' + total; }
            }
            pump();
          }, undefined, function () { active--; pump(); });
        })(queue.shift());
      }
    }
    pump();
  })();

  /* ---- 6. Camera Modes: Marble Panorama Overview + Eye-Level Stroll + 360° Model Inspect ---- */
  var EYE_Y = 1.72;
  var P = { x: 3.5, z: 32.0, yaw: 0.15, pitch: 0.03, dist: 0 };
  // Start in iconic Marble Panorama Overview so the user immediately sees the rich sculpted island,
  // and one click on any pavilion / item / WASD / [漫步上岛] walks right onto the island!
  var mode = 'overview'; // 'overview' | 'walk' | 'inspect'
  var overview = { yaw: 0.34, pitch: 0.27, dist: 108, auto: !reduced };
  var inspect = { target: new THREE.Vector3(), yaw: 0, pitch: 0.22, dist: 3.2 };
  var camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), camInit = false;
  var keys = {}, joy = { x: 0, y: 0 };

  var solids = [{ x: -16.5, z: -17.5, r: 9.8 }, { x: -8.8, z: -20.8, r: 6.2 }];
  M.THINGS.forEach(function (t) {
    var q = L.things[t.id];
    solids.push({ x: q.x, z: q.z, r: t.id === 'model3' ? 2.4 : q.house ? 1.15 : 1.15 });
  });
  M.BRANDS.forEach(function (b) {
    var h = L.houses[b.id], w = Math.max(7.2, h.n * 2.68 + 2.6) * 1.48;
    for (var k = -2; k <= 2; k++) {
      solids.push({
        x: h.x - Math.cos(h.a) * 3.4 - Math.sin(h.a) * k * w / 5,
        z: h.z - Math.sin(h.a) * 3.4 + Math.cos(h.a) * k * w / 5,
        r: w / 10 + 0.45
      });
    }
  });

  function walkable(x, z) {
    // Allow bridges & harbour pier even where water is underneath!
    if (Math.hypot(x + 4.2, z + 4.0) < 4.5) return true;
    if (Math.hypot(x - 4.0, z - 13.2) < 5.0) return true;
    if (Math.abs(x - 3.5) < 1.8 && z >= 38.5 && z <= 53.5) return true;
    return terrainHeight(x, z) > 0.35;
  }

  function surfaceY(x, z) {
    if (Math.hypot(x + 4.2, z + 4.0) < 4.4) return 2.15;
    if (Math.hypot(x - 4.0, z - 13.2) < 4.8) return 2.15;
    if (Math.abs(x - 3.5) < 1.8 && z >= 39.0 && z <= 53.5) return 1.25;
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
      var sp = (keys.shift ? 12.5 : 7.5) * dt;
      var dx = (-Math.sin(P.yaw) * f + Math.cos(P.yaw) * sd) * sp;
      var dz = (-Math.cos(P.yaw) * f - Math.sin(P.yaw) * sd) * sp;
      var nx = P.x + dx, nz = P.z + dz;
      solids.forEach(function (o) {
        var d = Math.hypot(nx - o.x, nz - o.z), r = o.r + 0.42;
        if (d < r && d > 0.001) { nx = o.x + (nx - o.x) / d * r; nz = o.z + (nz - o.z) / d * r; }
      });
      var rr = Math.hypot(nx, nz);
      if (rr > 53.5) { nx *= 53.5 / rr; nz *= 53.5 / rr; }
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
    if (r > 48.5) { tx *= 48.5 / r; tz *= 48.5 / r; }
    if (!walkable(tx, tz)) {
      tx = x - Math.cos(a) * back;
      tz = z - Math.sin(a) * back;
    }
    P.x = tx; P.z = tz;
    P.yaw = Math.atan2(P.x - x, P.z - z);
    P.pitch = -0.04;
  }

  function goThing(id) {
    var q = L.things[id], t = M.thing(id);
    if (!q || !t) return;
    mode = 'walk';
    updateViewBtn();
    // Pick the cleanest standing spot at 2.35m from q so q is strictly the nearest exhibit
    var baseAng = q.a, bestX = q.x + Math.cos(baseAng) * 2.35, bestZ = q.z + Math.sin(baseAng) * 2.35, bestScore = -1e9;
    for (var k = 0; k < 8; k++) {
      var ca = baseAng + (k === 0 ? 0 : (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.42);
      var cx = q.x + Math.cos(ca) * 2.35, cz = q.z + Math.sin(ca) * 2.35;
      if (Math.hypot(cx, cz) > 49.0 || !walkable(cx, cz)) continue;
      var minOther = 1e9;
      M.THINGS.forEach(function (ot) {
        if (ot.id === id) return;
        var oq = L.things[ot.id];
        var d = Math.hypot(cx - oq.x, cz - oq.z);
        if (d < minOther) minOther = d;
      });
      var score = minOther - k * 0.15;
      if (score > bestScore) { bestScore = score; bestX = cx; bestZ = cz; }
    }
    P.x = bestX; P.z = bestZ;
    P.yaw = Math.atan2(P.x - q.x, P.z - q.z);
    P.pitch = -0.05;
    findNear();
    say(t.name + ' · ' + t.en);
  }

  function focusInspect(id) {
    var q = L.things[id], anc = anchors[id];
    if (!q || !anc) return;
    var want = FLOOR_ITEMS[id] || HOUSE_FLOOR[id] || TARGET_SIZE[id] || 1.1;
    inspect.target.copy(anc);
    inspect.yaw = Math.atan2(P.x - q.x, P.z - q.z) + 0.24;
    inspect.pitch = 0.22;
    inspect.dist = Math.max(2.1, want * 1.68);
    mode = 'inspect';
    updateViewBtn();
  }

  function goHouse(id) {
    var h = L.houses[id];
    if (!h) return;
    mode = 'walk';
    updateViewBtn();
    standAt(h.x, h.z, h.a, 13.4, 0);
    P.pitch = 0.04;
    findNear();
    say(M.brand(id).name + ' 展馆');
  }

  function setMode(next) {
    mode = next;
    overview.auto = false;
    updateViewBtn();
  }
  function updateViewBtn() {
    var vb = $('viewBtn');
    if (!vb) return;
    vb.textContent = mode === 'overview' ? '🚶 漫步上岛' : '🏝 Marble 全景';
    vb.setAttribute('aria-pressed', mode === 'overview' ? 'true' : 'false');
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
    var q = L.things[id];
    var gy = terrainHeight(q.x, q.z) + (q.house ? 0.28 : 0.06);
    focusHalo.position.set(q.x, gy, q.z);
    focusHalo.scale.setScalar((FLOOR_ITEMS[id] || HOUSE_FLOOR[id]) ? 1.9 : 1.08);
    focusHalo.visible = true;
  }

  function ideaRow(id) {
    var n = M.node(id), sj = M.subject(n.subject);
    return '<li><i style="background:' + sj.color + '"></i><small>' + esc(sj.name) + '</small><b>' + esc(n.name) + '</b><span>' + esc(n.about) + '</span></li>';
  }
  function thingRow(t) {
    return '<button type="button" class="thing" data-thing="' + t.id + '"><b>' + esc(t.name) + '</b><small>' + esc(t.en) + (t.brand ? ' · ' + esc(M.brand(t.brand).name) : '') + '</small></button>';
  }

  function open(u) {
    cur = u;
    var el = $('card'), h = '';
    if (u.thing) {
      var t = M.thing(u.thing), b = t.brand && M.brand(t.brand);
      focusInspect(t.id);
      $('prompt').hidden = true;
      h = '<p class="k">NO. ' + String(t.num).padStart(2, '0') + ' · ' + esc(M.STAGES[t.stage].name) + ' (' + esc(M.STAGES[t.stage].age) + ')</p>' +
          '<h2>' + esc(t.name) + '</h2>' +
          '<p class="en">' + esc(t.en) + (b ? ' · <button type="button" class="link" data-brand="' + b.id + '">' + esc(b.name) + ' 展馆</button>' : '') + '</p>' +
          '<p class="about">' + esc(t.about) + '</p>' +
          '<p class="hint">拖动画面可 360° 环视这件 3D 模型 · 滚轮缩放</p>' +
          '<p class="k">背后的知识原理</p><ul class="paths">' + t.ideas.map(ideaRow).join('') + '</ul>';
    } else if (u.brand) {
      var br = M.brand(u.brand), ts = M.THINGS.filter(function (x) { return x.brand === br.id; });
      h = '<p class="k">BRAND PAVILION · 品牌展馆</p><h2>' + esc(br.name) + ' <small>' + esc(br.zh) + '</small></h2><p class="about">' + esc(br.about) + '</p><p class="k">馆藏 ' + ts.length + ' 件 3D 实物</p><div class="things">' + ts.map(thingRow).join('') + '</div>';
    } else if (u.stage != null) {
      var st = M.STAGES[u.stage], ss = M.THINGS.filter(function (x) { return x.stage === st.id; });
      h = '<p class="k">LIFE STAGE · 人生阶段</p><h2>' + esc(st.name) + ' <small>' + esc(st.age) + '</small></h2><p class="k">本阶段 ' + ss.length + ' 件 · 点击走近 3D 模型</p><div class="things">' + ss.map(thingRow).join('') + '</div>';
    }
    el.innerHTML = '<button type="button" class="x" data-x aria-label="关上">✕</button>' + h;
    el.hidden = false;
    document.body.classList.add('reading');
    paintHalo();
  }

  function closeCardOnly() {
    cur = null;
    $('card').hidden = true;
    document.body.classList.remove('reading');
    [].forEach.call(document.querySelectorAll('#stages button, #brands button'), function (b) { b.setAttribute('aria-pressed', 'false'); });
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
  });
  $('prompt').addEventListener('click', function () { if (near) open({ thing: near.id }); });

  var sayT = 0;
  function say(t) { var el = $('say'); el.textContent = t; el.hidden = false; clearTimeout(sayT); sayT = setTimeout(function () { el.hidden = true; }, 3000); }

  $('stages').innerHTML = M.STAGES.map(function (st) {
    return '<button type="button" data-stage="' + st.id + '" aria-pressed="false"><b>' + esc(st.name) + '</b><small>' + esc(st.age) + '</small></button>';
  }).join('');
  $('brands').innerHTML = M.BRANDS.map(function (b) {
    return '<button type="button" data-brand="' + b.id + '" aria-pressed="false"><i style="background:' + b.color + '"></i>' + esc(b.name) + '</button>';
  }).join('');

  $('stages').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var sId = +b.getAttribute('data-stage');
    var first = M.THINGS.filter(function (t) { return t.stage === sId && !t.brand; })[0];
    close();
    if (first) goThing(first.id);
    b.setAttribute('aria-pressed', 'true');
    open({ stage: sId });
    mode = 'walk'; updateViewBtn();
  });
  $('brands').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var id = b.getAttribute('data-brand');
    close();
    b.setAttribute('aria-pressed', 'true');
    goHouse(id);
    open({ brand: id });
    canvas.focus();
  });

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
      if (near && !(e.target && e.target.closest && e.target.closest('#card, #stages, #brands, #viewBtn'))) {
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
    else if (u.brand) { goHouse(u.brand); open({ brand: u.brand }); }
  }
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    overview.auto = false;
    var k = e.deltaY > 0 ? 1.08 : 0.92;
    if (mode === 'overview') overview.dist = Math.max(58, Math.min(220, overview.dist * k));
    else if (mode === 'inspect') inspect.dist = Math.max(1.2, Math.min(9.5, inspect.dist * k));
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
      if (mode === 'overview' && overview.auto) {
        overview.yaw += dt * 0.075;
      }
    }

    if (mode === 'overview') {
      var fit = camera.aspect < 1 ? 1.38 : 1.0;
      var od = overview.dist * fit, ocp = Math.cos(overview.pitch);
      goalPos.set(Math.sin(overview.yaw) * ocp * od, 3.5 + Math.sin(overview.pitch) * od, Math.cos(overview.yaw) * ocp * od);
      goalLook.set(-1.5, 3.2, -1.0);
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
  // Default walk spawn on the Southern Harbour Pier looking North across the lagoon, bridges & mountain!
  P.x = 3.5; P.z = 44.5; P.yaw = 0.08; P.pitch = 0.04;
  if (/[?&]view=walk/.test(location.search)) setMode('walk');
  updateViewBtn();
  canvas.tabIndex = 0;
  requestAnimationFrame(frame);

  if (/[?&]thing=([\w-]+)/.test(location.search) && M.thing(RegExp.$1)) {
    goThing(RegExp.$1);
    open({ thing: RegExp.$1 });
  }

  window.MinestMaterial = {
    open: open, close: close, goThing: goThing, goHouse: goHouse, setMode: setMode,
    player: P, near: function () { return near && near.id; }, current: function () { return cur; },
    loaded: function () { return glbLoaded; },
    counts: function () {
      return {
        models: Object.keys(mounts).length,
        glbLoaded: glbLoaded,
        houses: Object.keys(houseGroups).length,
        lines: world.children.filter(function (o) { return o.isLine; }).length
      };
    },
    screenOf: function (id) {
      var v = anchors[id].clone().project(camera), r = canvas.getBoundingClientRect();
      return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height];
    }
  };
})();
