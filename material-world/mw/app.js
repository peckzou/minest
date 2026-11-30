/* Minest · 我的物质世界 — Architectural Marble Island & 50 Real .glb 3D Objects.
   - Sculpted coastal Marble island on a warm limestone rim disc with crystal shallow-to-deep sea, rolling meadows,
     stone-curbed promenades, Mediterranean pines & olive trees, and central limestone ridge.
   - Zero target rings, zero dots, zero floating text billboards.
   - Eight fully furnished architectural brand pavilions (Apple, Tesla, Coca-Cola, LEGO, Nike, IKEA, Nintendo, Pampers)
     plus 33 coastal museum plinths & low stone plazas arranged in the order of human life.
   - Every one of the 50 items is a real binary glTF (.glb) 3D model loaded from ./models/<id>.glb.
   - Eye-level architectural stroll by default (W A S D / arrows / joystick, drag to look), plus [俯瞰全岛] (V) overview
     and smooth close-up 3D orbit inspection when viewing any item. */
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
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  var scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xe6edf0, 95, 290);
  var camera = new THREE.PerspectiveCamera(48, 1, 0.15, 900);

  // Studio-grade natural coastal daylight: warm sun + cool sky fill + soft ground bounce
  scene.add(new THREE.HemisphereLight(0xeaf2fa, 0xb8aa94, 0.62));
  var sun = new THREE.DirectionalLight(0xfff4e2, 1.18);
  sun.position.set(58, 96, 62);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  var sc = sun.shadow.camera;
  sc.left = -68; sc.right = 68; sc.top = 68; sc.bottom = -68; sc.near = 12; sc.far = 240;
  sc.updateProjectionMatrix();
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  var fill = new THREE.DirectionalLight(0xd4e6f8, 0.34);
  fill.position.set(-55, 42, -48);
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

  /* ---- 1. Sculpted Marble Island Disc, Ocean & Continuous Terrain ---- */
  var R_DISC = 65;
  // Turned travertine/sandstone outer rim of the Marble island disc
  var rimPts = [[0, -3.2], [R_DISC - 1.6, -3.2], [R_DISC - 0.3, -2.5], [R_DISC, -1.6], [R_DISC, 0.12], [R_DISC - 0.9, 0.22], [R_DISC - 1.3, -0.55], [0, -0.55]];
  var rimGeo = new THREE.LatheGeometry(rimPts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), 128);
  rimGeo.computeVertexNormals();
  var rim = mesh(rimGeo, mat(0xe5d8be, { roughness: 0.65 }), 0, 0, 0);
  rim.castShadow = false;

  // Crystal coastal water surface
  var sea = mesh(new THREE.CylinderGeometry(R_DISC - 0.95, R_DISC - 0.95, 0.24, 128), mat(0x3a8ca3, {
    roughness: 0.16, metalness: 0.08, transparent: true, opacity: 0.84
  }), 0, 0.02, 0);
  sea.castShadow = false;

  // Continuous smooth heightfield terrain (flat where exhibits & roads sit, sculpted beach & central ridge)
  function coastRadius(ang) {
    return 51.2 + Math.sin(ang * 3 + 0.7) * 1.4 + Math.cos(ang * 5 - 0.4) * 0.85 + Math.sin(ang * 8 + 1.9) * 0.35;
  }
  function terrainHeight(x, z) {
    var r = Math.hypot(x, z), ang = Math.atan2(z, x), rc = coastRadius(ang);
    if (r > rc + 4.5) return -0.52;
    // Smooth coastal beach slope up to plateau at y = 1.50
    if (r > rc - 2.6) {
      var t = Math.max(0, Math.min(1, (rc + 3.2 - r) / 5.8));
      var s = t * t * (3 - 2 * t);
      return -0.48 + s * 1.98;
    }
    // Central mountain peak inside r < 14.5, leaving r = 16..48 gently level for pavilions & coastal walk
    var base = 1.50;
    if (r < 15.5) {
      var mt = 1 - r / 15.5;
      var ridge = Math.pow(mt, 1.65) * 13.5 * (1 + 0.18 * Math.sin(ang * 3 + 0.5) + 0.12 * Math.cos(ang * 5 - 1.1));
      var shoulder = Math.exp(-((x - 4.2) * (x - 4.2) + (z - 2.8) * (z - 2.8)) / 22) * 5.2;
      return base + ridge + shoulder;
    }
    // Very subtle natural meadow undulation away from roads
    var offRoad = Math.min(Math.abs(r - 33.2), Math.abs(r - 43.0));
    var und = offRoad > 3.5 ? Math.sin(x * 0.14) * Math.cos(z * 0.14) * 0.14 : 0;
    return base + und;
  }

  (function buildTerrain() {
    var segR = 88, segA = 144;
    var pos = [], col = [], idx = [];
    var cSand = new THREE.Color(0xe6d8b5), cWet = new THREE.Color(0xc9ba96);
    var cGrass = new THREE.Color(0x9ab07e), cMeadow = new THREE.Color(0x8da472);
    var cRock = new THREE.Color(0xa69d92), cSnow = new THREE.Color(0xf3f1ec), tmp = new THREE.Color();
    for (var ir = 0; ir <= segR; ir++) {
      var rr = (ir / segR) * (R_DISC - 1.1);
      for (var ia = 0; ia <= segA; ia++) {
        var a = (ia / segA) * Math.PI * 2;
        var x = Math.cos(a) * rr, z = Math.sin(a) * rr, y = terrainHeight(x, z);
        pos.push(x, y, z);
        if (y < 0.22) tmp.copy(cWet).lerp(cSand, Math.max(0, (y + 0.48) / 0.7));
        else if (y < 1.32) tmp.copy(cSand).lerp(cGrass, (y - 0.22) / 1.1);
        else if (y < 2.6) tmp.copy(cGrass).lerp(cMeadow, ((Math.sin(x * 0.11 + z * 0.09) + 1) * 0.5));
        else if (y < 10.8) tmp.copy(cMeadow).lerp(cRock, Math.min(1, (y - 2.6) / 4.2));
        else tmp.copy(cRock).lerp(cSnow, Math.min(1, (y - 10.8) / 3.2));
        if (tmp.convertSRGBToLinear) tmp.convertSRGBToLinear();
        col.push(tmp.r, tmp.g, tmp.b);
      }
    }
    for (var r0 = 0; r0 < segR; r0++) {
      for (var a0 = 0; a0 < segA; a0++) {
        var i0 = r0 * (segA + 1) + a0, i1 = i0 + 1, i2 = i0 + (segA + 1), i3 = i2 + 1;
        idx.push(i0, i1, i2, i1, i3, i2);
      }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    var m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.0 }));
    m.receiveShadow = true;
    m.castShadow = true;
    world.add(m);
  })();

  var L = M.layout();

  // Architectural stone ring roads & pavilion forecourts (no giant text signs!)
  function flatRing(r0, r1, colour, y) {
    var g = new THREE.RingGeometry(r0, r1, 128);
    g.rotateX(-Math.PI / 2);
    var o = mesh(g, mat(colour, { roughness: 0.86 }), 0, y, 0);
    o.castShadow = false;
    return o;
  }
  flatRing(31.4, 35.0, 0xdfd7c7, 1.525);
  flatRing(31.15, 31.4, 0xc4bba9, 1.53);
  flatRing(35.0, 35.25, 0xc4bba9, 1.53);
  flatRing(38.2, 47.8, 0xe7dfd0, 1.52);
  flatRing(37.95, 38.2, 0xc8bfb0, 1.528);

  M.BRANDS.forEach(function (b) {
    var h = L.houses[b.id];
    var court = new THREE.PlaneGeometry(4.4, 6.2);
    court.rotateX(-Math.PI / 2);
    var o = mesh(court, mat(0xdfd7c7, { roughness: 0.84 }), h.x + Math.cos(h.a) * 5.8, 1.528, h.z + Math.sin(h.a) * 5.8);
    o.rotation.y = -h.a + Math.PI / 2;
    o.castShadow = false;
  });

  // Mediterranean cypress, umbrella pine & olive trees + limestone boulders + architectural lighthouse
  function buildTree(x, z, sc, kind) {
    var y = terrainHeight(x, z);
    if (y < 1.38) return;
    var g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(sc);
    world.add(g);
    var bark = mat(0x6b5848, { roughness: 0.9 });
    if (kind === 0) {
      // Mediterranean Umbrella Pine
      mesh(new THREE.CylinderGeometry(0.09, 0.15, 2.7, 10), bark, 0, 1.35, 0, g);
      [[0, 2.9, 0, 1.45, 0.52], [0.55, 2.75, 0.35, 1.0, 0.48], [-0.5, 2.8, -0.3, 1.05, 0.48], [0.1, 3.25, -0.1, 1.1, 0.45]].forEach(function (c) {
        var cr = mesh(new THREE.SphereGeometry(c[3], 16, 12), mat(0x4c6e4d, { roughness: 0.92 }), c[0], c[1], c[2], g);
        cr.scale.y = c[4];
      });
    } else if (kind === 1) {
      // Slender Italian Cypress
      mesh(new THREE.CylinderGeometry(0.07, 0.11, 1.1, 8), bark, 0, 0.55, 0, g);
      var cy = mesh(new THREE.ConeGeometry(0.55, 3.6, 14), mat(0x3f5e46, { roughness: 0.92 }), 0, 2.6, 0, g);
      cy.scale.set(1, 1, 0.95);
    } else {
      // Silver-Green Olive Tree
      mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.8, 10), bark, 0, 0.9, 0, g);
      [[0, 2.15, 0, 1.05], [0.55, 1.95, 0.25, 0.78], [-0.5, 2.0, -0.25, 0.82]].forEach(function (c) {
        var ol = mesh(new THREE.SphereGeometry(c[3], 14, 10), mat(0x7c8f6a, { roughness: 0.94 }), c[0], c[1], c[2], g);
        ol.scale.y = 0.74;
      });
    }
  }

  (function populateNature() {
    var q = rnd(29);
    for (var i = 0; i < 120; i++) {
      var a = q() * Math.PI * 2, r = 13.5 + q() * 17.0;
      var tx = Math.cos(a) * r, tz = Math.sin(a) * r, ok = true;
      Object.keys(L.houses).forEach(function (k) {
        var hh = L.houses[k];
        if (Math.hypot(hh.x - tx, hh.z - tz) < 9.5 || Math.hypot(hh.x + Math.cos(hh.a) * 8 - tx, hh.z + Math.sin(hh.a) * 8 - tz) < 7.5) ok = false;
      });
      if (Math.abs(r - 33.2) < 2.8) ok = false;
      if (ok) buildTree(tx, tz, 0.78 + q() * 0.48, i % 5 === 0 ? 1 : i % 3 === 0 ? 2 : 0);
    }
    // Limestone coastal boulders
    var dummy = new THREE.Object3D();
    var rockIm = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.55, 1), mat(0xb5aba0, { roughness: 0.88 }), 36);
    rockIm.castShadow = true; rockIm.receiveShadow = true;
    for (var ri = 0; ri < 36; ri++) {
      var ra = q() * Math.PI * 2, rr = ri < 20 ? 49.5 + q() * 3.2 : 13 + q() * 16;
      var rx = Math.cos(ra) * rr, rz = Math.sin(ra) * rr;
      dummy.position.set(rx, terrainHeight(rx, rz) + 0.12, rz);
      dummy.scale.set(0.7 + q() * 1.1, 0.42 + q() * 0.45, 0.7 + q() * 1.0);
      dummy.rotation.set(q() * 2, q() * 6, q() * 2);
      dummy.updateMatrix();
      rockIm.setMatrixAt(ri, dummy.matrix);
    }
    world.add(rockIm);

    // Architectural stone lighthouse on the northwest point + two wooden sailboats offshore
    var lh = new THREE.Group(); lh.position.set(-49.2, terrainHeight(-49.2, -16), -16); world.add(lh);
    mesh(new THREE.CylinderGeometry(1.15, 1.4, 0.6, 20), mat(0xc8bfb0), 0, 0.3, 0, lh);
    mesh(new THREE.CylinderGeometry(0.72, 1.08, 4.8, 24), mat(0xf4f1ea, { roughness: 0.6 }), 0, 3.0, 0, lh);
    mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.18, 24), mat(0x3a3f47, { metalness: 0.5 }), 0, 5.45, 0, lh);
    mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.85, 18), mat(0xfff0c2, { emissive: 0xffd27a, emissiveIntensity: 0.55, roughness: 0.2 }), 0, 5.95, 0, lh);
    mesh(new THREE.ConeGeometry(0.82, 0.78, 24), mat(0x3a3f47, { metalness: 0.45, roughness: 0.4 }), 0, 6.75, 0, lh);

    [[56.5, 14, 0.6], [-55, 24, 2.4]].forEach(function (bt) {
      var bg = new THREE.Group(); bg.position.set(bt[0], 0.16, bt[1]); bg.rotation.y = bt[2]; world.add(bg);
      var hull = mesh(new THREE.SphereGeometry(1.3, 18, 12), mat(0xf4f1ea, { roughness: 0.45 }), 0, 0.12, 0, bg);
      hull.scale.set(1.45, 0.32, 0.48);
      mesh(new THREE.CylinderGeometry(0.04, 0.05, 3.2, 8), mat(0x8c6747), 0.1, 1.7, 0, bg);
      var sail = new THREE.Shape(); sail.moveTo(0, 0); sail.lineTo(-1.35, 0.1); sail.lineTo(0, 2.65); sail.closePath();
      mesh(new THREE.ExtrudeGeometry(sail, { depth: 0.02, bevelEnabled: false }), mat(0xfbf9f4, { roughness: 0.8, side: THREE.DoubleSide }), 0.06, 0.42, -0.01, bg);
    });
  })();

  /* ---- 2. Eight Bespoke Architectural Brand Pavilions ---- */
  var picks = [], houseGroups = {};
  function fasciaTexture(text, inkHex) {
    var cv = document.createElement('canvas'); cv.width = 768; cv.height = 128;
    var x = cv.getContext('2d');
    x.clearRect(0, 0, 768, 128);
    x.fillStyle = inkHex || '#222428';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '600 54px "Avenir Next","Helvetica Neue",system-ui,sans-serif';
    x.fillText(text.toUpperCase().split('').join(' '), 384, 66);
    var t = new THREE.CanvasTexture(cv);
    t.encoding = THREE.sRGBEncoding;
    return t;
  }

  function buildPavilion(b) {
    var h = L.houses[b.id], g = new THREE.Group();
    var w = Math.max(6.8, h.n * 2.65 + 2.4);
    var travertine = mat(0xeae4d8, { roughness: 0.78 });
    var warmStone = mat(0xd8d0c1, { roughness: 0.72 });
    var darkSteel = mat(0x2c3036, { metalness: 0.65, roughness: 0.34 });
    var warmOak = mat(0xcfa978, { roughness: 0.58 });
    var accent = mat(b.color, { roughness: 0.42, metalness: 0.08 });

    g.position.set(h.x, 1.52, h.z);
    g.scale.setScalar(1.48);
    g.rotation.y = -h.a - Math.PI / 2; // Open front (-z) faces outward toward coastal promenade
    world.add(g);
    houseGroups[b.id] = g;

    // Stepped architectural travertine plinth + rear slatted gallery wall + slim steel/stone columns
    mesh(new THREE.BoxGeometry(w + 0.5, 0.16, 5.4), warmStone, 0, 0.08, 0, g);
    mesh(new THREE.BoxGeometry(w, 0.18, 4.9), travertine, 0, 0.25, 0, g);
    mesh(new THREE.BoxGeometry(w, 3.05, 0.18), travertine, 0, 1.85, 2.32, g);
    for (var sl = 0; sl < Math.floor(w / 0.42); sl++) {
      mesh(new THREE.BoxGeometry(0.055, 2.92, 0.09), warmOak, -w / 2 + 0.28 + sl * 0.42, 1.85, 2.2, g);
    }
    var colMat = b.id === 'apple' ? mat(0xcbd0d6, { metalness: 0.78, roughness: 0.24 }) : darkSteel;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) {
      mesh(new THREE.CylinderGeometry(0.065, 0.065, 3.05, 16), colMat, q[0] * (w / 2 - 0.28), 1.85, q[1] * 2.2, g);
    });

    // Architectural roof canopy & fascia lettering (clean laser-cut look, no white sticker rectangle!)
    var y = 3.38;
    var canopyMat = mat(0xf5f2eb, { roughness: 0.52 });
    if (b.id === 'apple') {
      mesh(new THREE.BoxGeometry(w + 1.1, 0.14, 6.0), mat(0xf2f3f5, { roughness: 0.28, metalness: 0.2 }), 0, y, 0, g);
      // Clear glass side wings
      [-1, 1].forEach(function (sd) {
        mesh(new THREE.BoxGeometry(0.04, 2.95, 4.3), mat(0xd8ebf5, { transparent: true, opacity: 0.24, roughness: 0.08 }), sd * (w / 2 - 0.15), 1.85, 0, g).castShadow = false;
      });
    } else if (b.roof === 'wing') {
      var wg = mesh(new THREE.BoxGeometry(w + 1.2, 0.16, 5.9), canopyMat, 0, y + 0.16, 0, g);
      wg.rotation.x = 0.09;
      mesh(new THREE.BoxGeometry(w + 1.22, 0.045, 0.08), accent, 0, y - 0.08, -2.92, g);
    } else if (b.roof === 'round') {
      var arch = mesh(new THREE.CylinderGeometry(2.85, 2.85, w + 0.7, 36, 1, false, 0, Math.PI), canopyMat, 0, y - 0.02, 0, g);
      arch.rotation.z = Math.PI / 2; arch.rotation.y = Math.PI / 2; arch.scale.set(1, 0.32, 1);
      mesh(new THREE.BoxGeometry(w + 0.7, 0.1, 5.6), canopyMat, 0, y - 0.02, 0, g);
    } else if (b.roof === 'gable') {
      var sh = new THREE.Shape(); sh.moveTo(-2.95, 0); sh.lineTo(0, 1.35); sh.lineTo(2.95, 0); sh.closePath();
      var gg = new THREE.ExtrudeGeometry(sh, { depth: w + 0.8, bevelEnabled: false });
      gg.translate(0, 0, -(w + 0.8) / 2); gg.rotateY(Math.PI / 2);
      mesh(gg, canopyMat, 0, y - 0.02, 0, g);
    } else {
      mesh(new THREE.BoxGeometry(w + 0.8, 0.28, 5.7), canopyMat, 0, y + 0.08, 0, g);
      mesh(new THREE.BoxGeometry(w + 0.82, 0.05, 0.08), accent, 0, y - 0.04, -2.84, g);
    }

    // Warm recessed architectural fascia beam + crisp cut-metal brand typography
    mesh(new THREE.BoxGeometry(3.8, 0.44, 0.08), mat(0xf6f3ec, { roughness: 0.45 }), 0, 3.12, -2.52, g);
    mesh(new THREE.BoxGeometry(3.8, 0.035, 0.1), accent, 0, 2.89, -2.52, g);
    var signPlane = mesh(new THREE.PlaneGeometry(3.5, 0.56), new THREE.MeshBasicMaterial({
      map: fasciaTexture(b.name, '#1d1f23'), transparent: true, depthWrite: false
    }), 0, 3.12, -2.57, g);
    signPlane.rotation.y = Math.PI;
    signPlane.castShadow = false;

    // Bespoke Interior Exhibition Architecture for ALL 8 Brand Houses!
    var span = h.n * 2.62;
    if (b.id === 'apple') {
      // Blonde oak Apple Store table + backlit frosted wall + indoor olive planters
      mesh(new THREE.BoxGeometry(span + 0.7, 0.1, 1.55), warmOak, 0, 0.96, -1.2, g);
      [-1, 1].forEach(function (sd) {
        mesh(new THREE.BoxGeometry(0.12, 0.62, 1.42), warmOak, sd * (span / 2 + 0.18), 0.62, -1.2, g);
        var px = sd * (w / 2 - 0.85);
        mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.52, 20), mat(0xded9ce, { roughness: 0.6 }), px, 0.6, 1.35, g);
        mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.9, 8), mat(0x6e5641), px, 1.25, 1.35, g);
        var cr = mesh(new THREE.SphereGeometry(0.54, 16, 12), mat(0x68825b, { roughness: 0.9 }), px, 1.88, 1.35, g);
        cr.scale.y = 0.78;
      });
      mesh(new THREE.BoxGeometry(w - 1.8, 1.65, 0.06), mat(0xfbfcfe, { emissive: 0xe6eef5, emissiveIntensity: 0.45 }), 0, 1.92, 2.12, g).castShadow = false;
    } else if (b.id === 'tesla') {
      // Dark honed basalt showroom floor + lighted turntable under Model 3 + vertical light blades
      mesh(new THREE.BoxGeometry(w - 0.4, 0.05, 4.5), mat(0x23262b, { roughness: 0.36, metalness: 0.12 }), 0, 0.35, 0, g);
      mesh(new THREE.CylinderGeometry(1.75, 1.82, 0.07, 48), mat(0xdedfe3, { roughness: 0.3, metalness: 0.2 }), -1.3, 0.39, -1.2, g);
      mesh(new THREE.TorusGeometry(1.8, 0.02, 8, 48), mat(0xffffff, { emissive: 0xffe8e8, emissiveIntensity: 0.6 }), -1.3, 0.38, -1.2).rotation.x = Math.PI / 2;
      for (var si = 0; si < 4; si++) {
        mesh(new THREE.BoxGeometry(0.08, 2.3, 0.05), mat(0xffffff, { emissive: 0xf4f7fb, emissiveIntensity: 0.65 }), -w / 2 + 1.1 + si * (w - 2.2) / 3, 1.85, 2.12, g).castShadow = false;
      }
    } else if (b.id === 'cocacola') {
      // Terracotta & cream mid-century tasting bar + walnut bottle gallery wall
      mesh(new THREE.BoxGeometry(span + 1.0, 0.62, 1.35), mat(0xa8292f, { roughness: 0.38 }), 0, 0.65, -1.2, g);
      mesh(new THREE.BoxGeometry(span + 1.16, 0.08, 1.5), mat(0xf7f5ef, { roughness: 0.25 }), 0, 0.98, -1.2, g);
      [1.55, 2.25].forEach(function (sy, r) {
        mesh(new THREE.BoxGeometry(w - 1.6, 0.07, 0.36), mat(0x7c5538, { roughness: 0.6 }), 0, sy, 1.96, g);
        for (var bi = 0; bi < 8; bi++) {
          var bx = -w / 2 + 1.2 + bi * (w - 2.4) / 7;
          mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.34, 14), mat(r ? 0x2c120a : 0x8fc2b2, { roughness: 0.18 }), bx, sy + 0.2, 1.96, g);
        }
      });
    } else if (b.id === 'lego') {
      // Birch architecture studio table + primary colour geometric relief mosaic on back wall
      mesh(new THREE.BoxGeometry(span + 1.0, 0.64, 1.4), mat(0xf4f1ea, { roughness: 0.5 }), 0, 0.66, -1.2, g);
      mesh(new THREE.BoxGeometry(span + 1.1, 0.06, 1.48), warmOak, 0, 0.99, -1.2, g);
      var lCols = [0xd62828, 0xf2c22e, 0x1d6fd6, 0xf4f1ea, 0x4ca64c];
      for (var lx = -3; lx <= 3; lx++) for (var ly = 0; ly < 3; ly++) {
        mesh(new THREE.BoxGeometry(0.52, 0.52, 0.08), mat(lCols[(lx + 3 + ly * 2) % lCols.length], { roughness: 0.3 }), lx * 0.62, 1.25 + ly * 0.62, 2.1, g);
      }
    } else if (b.id === 'nike') {
      // Terracotta running track lane + angled architectural concrete display plinths
      mesh(new THREE.BoxGeometry(w - 0.6, 0.03, 1.35), mat(0xb84a32, { roughness: 0.78 }), 0, 0.35, 0.3, g);
      [-0.55, 0.55].forEach(function (zOff) {
        mesh(new THREE.BoxGeometry(w - 0.6, 0.035, 0.04), mat(0xf5f3ee), 0, 0.355, 0.3 + zOff, g);
      });
      [-1.3, 1.3].forEach(function (px, idx) {
        mesh(new THREE.CylinderGeometry(0.68, 0.72, idx ? 0.68 : 0.56, 32), mat(0xdedbd4, { roughness: 0.65 }), px, 0.34 + (idx ? 0.34 : 0.28), -1.2, g);
      });
    } else if (b.id === 'ikea') {
      // Warm Scandinavian room vignette: woven wool rug + low birch platform + warm pendant lamp
      mesh(new THREE.BoxGeometry(w - 1.0, 0.03, 3.8), mat(0xd8cfc0, { roughness: 0.95 }), 0, 0.35, -0.3, g);
      mesh(new THREE.BoxGeometry(w - 1.4, 0.035, 3.4), mat(0xc4b8a3, { roughness: 0.95 }), 0, 0.355, -0.3, g);
      mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.65, 8), darkSteel, 0, 3.0, -0.5, g);
      mesh(new THREE.SphereGeometry(0.34, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), mat(0xf5ead6, { emissive: 0xffdf9e, emissiveIntensity: 0.35, side: THREE.DoubleSide }), 0, 2.65, -0.5, g);
    } else if (b.id === 'nintendo') {
      // Kyoto cedar & warm shoji backlit screen + lacquered display console
      mesh(new THREE.BoxGeometry(2.4, 0.66, 1.3), mat(0x282b30, { roughness: 0.4 }), 0, 0.67, -1.2, g);
      mesh(new THREE.BoxGeometry(2.5, 0.05, 1.38), warmOak, 0, 1.01, -1.2, g);
      mesh(new THREE.BoxGeometry(3.4, 1.85, 0.06), mat(0xfaf5e8, { emissive: 0xffeed2, emissiveIntensity: 0.35 }), 0, 1.9, 2.12, g).castShadow = false;
    } else if (b.id === 'pampers') {
      // Soft curved nursery console in warm birch & sage linen
      mesh(new THREE.CylinderGeometry(1.15, 1.2, 0.64, 36), mat(0xf2efe8, { roughness: 0.65 }), 0, 0.66, -1.2, g);
      mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.05, 36), warmOak, 0, 1.0, -1.2, g);
      mesh(new THREE.BoxGeometry(3.2, 1.7, 0.06), mat(0xdcebe6, { roughness: 0.85 }), 0, 1.85, 2.12, g);
    }

    var hit = new THREE.Mesh(new THREE.BoxGeometry((w + 0.6) * 1.48, 6.2, 8.2), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(h.x, 4.2, h.z);
    hit.rotation.y = g.rotation.y;
    hit.userData = { brand: b.id };
    world.add(hit);
    picks.push(hit);
  }
  M.BRANDS.forEach(buildPavilion);

  /* ---- 3. Display Mounts & Async .glb Model Streaming for All 50 Items ---- */
  // Floor-standing vs tabletop museum pedestal specification + target real-world visual size (in scene units)
  var FLOOR_ITEMS = { stroller: 2.1, carseat: 1.55, tricycle: 1.85, bicycle: 2.45, bed: 2.65, fridge: 2.35, washer: 1.75, suitcase: 1.55 };
  var HOUSE_FLOOR = { crib: 2.15, billy: 2.45, chair: 1.65, model3: 3.85, charger: 2.35 };
  var TARGET_SIZE = {
    diaper: 1.35, bottle: 1.05, blanket: 1.25, pacifier: 0.92, rattle: 1.02,
    duplo: 1.28, picturebook: 1.25, crayon: 1.12, spoon: 1.05, cup: 0.95, toothbrush: 1.05, shoes: 1.1, ball: 0.98, teddy: 1.32,
    lego: 1.22, pencil: 1.12, notebook: 1.18, schoolbag: 1.35, ruler: 1.25, watch: 0.98, switch: 1.32, basketball: 1.02, coke: 1.18, can: 0.92,
    glasses: 1.08, iphone: 1.22, airpods: 1.05, sneakers: 1.28, jeans: 1.25, guitar: 1.95, idcard: 1.02, macbook: 1.48,
    lightbulb: 1.02, mug: 0.92, pan: 1.28, applewatch: 1.05, card: 0.98
  };
  var TILT_ITEMS = { spoon: 0.45, idcard: 0.45, card: 0.35, picturebook: 0.22, notebook: 0.2 };

  var mounts = {}, anchors = {}, glbLoaded = 0;
  var plinthStone = mat(0xe8e2d5, { roughness: 0.62 });
  var plinthBase = mat(0xcfc7b6, { roughness: 0.7 });
  var brassRing = mat(0xc6a462, { metalness: 0.72, roughness: 0.32 });

  M.THINGS.forEach(function (t) {
    var p = L.things[t.id];
    var g = new THREE.Group();
    var groundY = p.house ? 1.52 : terrainHeight(p.x, p.z);
    g.position.set(p.x, groundY, p.z);
    // Face outward (+z local -> +radial outward) toward the viewer walking along the ring/promenade
    g.rotation.y = -p.a + Math.PI / 2;
    world.add(g);

    var mountY = 0;
    if (p.house) {
      // Inside a brand pavilion (pavilion group is scaled 1.48x from y=1.52)
      if (bIsFloor(t.id)) {
        mountY = t.id === 'model3' ? 0.62 : 0.54;
      } else if (p.house === 'nike') {
        mountY = t.id === 'basketball' ? 1.52 : 1.34;
      } else {
        mountY = 1.52; // Sits flush on the pavilion's oak/terracotta/birch counter!
      }
    } else if (FLOOR_ITEMS[t.id]) {
      // Low architectural limestone plaza slab for bikes, strollers, beds, appliances
      mesh(new THREE.CylinderGeometry(1.45, 1.55, 0.14, 40), plinthBase, 0, 0.07, 0, g);
      mesh(new THREE.CylinderGeometry(1.32, 1.36, 0.08, 40), plinthStone, 0, 0.17, 0, g);
      mountY = 0.21;
    } else {
      // Waist-high sculpted travertine museum pedestal with subtle brass collar
      mesh(new THREE.CylinderGeometry(0.78, 0.86, 0.12, 36), plinthBase, 0, 0.06, 0, g);
      mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.96, 36), plinthStone, 0, 0.6, 0, g);
      mesh(new THREE.CylinderGeometry(0.68, 0.64, 0.08, 36), plinthStone, 0, 1.12, 0, g);
      mesh(new THREE.TorusGeometry(0.58, 0.014, 8, 36), brassRing, 0, 1.08, 0).rotation.x = Math.PI / 2;
      g.children[g.children.length - 1].position.set(0, 1.08, 0);
      mountY = 1.16;
    }

    var holder = new THREE.Group();
    holder.position.y = mountY;
    g.add(holder);
    mounts[t.id] = holder;

    var target = new THREE.Vector3(p.x, groundY + mountY + 0.55, p.z);
    anchors[t.id] = target;

    var hitR = (FLOOR_ITEMS[t.id] || HOUSE_FLOOR[t.id] || 1.25) * 0.72;
    var hit = new THREE.Mesh(new THREE.SphereGeometry(Math.max(1.05, hitR), 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.copy(target);
    hit.userData = { thing: t.id };
    world.add(hit);
    picks.push(hit);
  });

  function bIsFloor(id) { return !!HOUSE_FLOOR[id]; }

  // Highlight ring on the floor/plinth only around the currently focused item (subtle brass glow, never floating circles!)
  var focusHalo = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.82, 48), new THREE.MeshBasicMaterial({
    color: 0xc89d4c, side: THREE.DoubleSide, transparent: true, opacity: 0.85
  }));
  focusHalo.rotation.x = -Math.PI / 2;
  focusHalo.visible = false;
  world.add(focusHalo);

  // Load all 50 .glb files via GLTFLoader with a 5-concurrent queue so no server ever drops requests
  (function streamModels() {
    if (!THREE.GLTFLoader) return;
    var loader = new THREE.GLTFLoader();
    var queue = M.THINGS.slice();
    var active = 0, total = queue.length;
    var loadBadge = $('loading');

    function placeGLB(t, gltf) {
      var root = gltf.scene || (gltf.scenes && gltf.scenes[0]);
      if (!root) return;

      // Per-model orientation & material enhancements for museum presentation
      if (t.id === 'guitar') { root.rotation.x = Math.PI / 2 - 0.16; }
      if (t.id === 'model3') { root.rotation.y = -0.52; }
      if (t.id === 'crib') { root.rotation.y = 0.25; }
      if (t.id === 'chair') { root.rotation.y = -0.35; }
      if (TILT_ITEMS[t.id]) { root.rotation.x = TILT_ITEMS[t.id]; }

      root.traverse(function (node) {
        if (!node.isMesh) return;
        node.castShadow = true;
        node.receiveShadow = true;
        if (node.material) {
          if (t.id === 'cup') {
            node.material = node.material.clone();
            node.material.color.setHex(0x8ecae6);
            node.material.transparent = true;
            node.material.opacity = 0.68;
            node.material.roughness = 0.12;
          } else if (t.id === 'model3' && node.material.color) {
            var c = node.material.color;
            if (c.r > 0.45 && c.g > 0.45 && c.b > 0.45 && Math.abs(c.r - c.b) < 0.08) {
              node.material = node.material.clone();
              node.material.color.setHex(0xb81d28); // Signature Tesla multi-coat metallic crimson
              node.material.metalness = 0.48;
              node.material.roughness = 0.22;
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
        var p = L.things[t.id];
        var gy = p.house ? 1.52 : terrainHeight(p.x, p.z);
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
              else { loadBadge.hidden = false; loadBadge.textContent = '正在陈列 3D 藏品 ' + glbLoaded + ' / ' + total; }
            }
            pump();
          }, undefined, function () {
            active--; pump();
          });
        })(queue.shift());
      }
    }
    pump();
  })();

  /* ---- 4. First-Person Eye-Level Stroll + Aerial Overview + Close-Up 3D Orbit ---- */
  var EYE_Y = 1.68;
  var P = { x: 0, z: 36.2, yaw: 0, pitch: -0.04, dist: 0 };
  var mode = 'walk'; // 'walk' | 'overview' | 'inspect'
  var overview = { yaw: 0.45, pitch: 0.42, dist: 148 };
  var inspect = { target: new THREE.Vector3(), yaw: 0, pitch: 0.22, dist: 3.2 };
  var camPos = new THREE.Vector3(0, 3.2, 36.2), camLook = new THREE.Vector3(0, 3.0, 26);
  var camInit = false;
  var keys = {}, joy = { x: 0, y: 0 };

  var solids = [{ x: 0, z: 0, r: 12.2 }];
  M.THINGS.forEach(function (t) {
    var q = L.things[t.id];
    solids.push({ x: q.x, z: q.z, r: t.id === 'model3' ? 2.4 : q.house ? 1.15 : 1.25 });
  });
  M.BRANDS.forEach(function (b) {
    var h = L.houses[b.id], w = Math.max(6.8, h.n * 2.65 + 2.4) * 1.48;
    for (var k = -2; k <= 2; k++) {
      solids.push({
        x: h.x - Math.cos(h.a) * 3.4 - Math.sin(h.a) * k * w / 5,
        z: h.z - Math.sin(h.a) * 3.4 + Math.cos(h.a) * k * w / 5,
        r: w / 10 + 0.45
      });
    }
  });

  function step(dt) {
    if (mode === 'overview') return;
    var f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) - joy.y;
    var sd = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + joy.x;
    var turn = (keys.arrowright ? 1 : 0) - (keys.arrowleft ? 1 : 0);
    P.yaw -= turn * 1.9 * dt;
    var n = Math.hypot(f, sd);
    if (n > 1) { f /= n; sd /= n; }
    if (n > 0.04) {
      if (mode === 'inspect') { mode = 'walk'; closeCardOnly(); }
      var sp = (keys.shift ? 12 : 7.2) * dt;
      var dx = (-Math.sin(P.yaw) * f + Math.cos(P.yaw) * sd) * sp;
      var dz = (-Math.cos(P.yaw) * f - Math.sin(P.yaw) * sd) * sp;
      var nx = P.x + dx, nz = P.z + dz;
      solids.forEach(function (o) {
        var d = Math.hypot(nx - o.x, nz - o.z), r = o.r + 0.42;
        if (d < r && d > 0.001) { nx = o.x + (nx - o.x) / d * r; nz = o.z + (nz - o.z) / d * r; }
      });
      var rr = Math.hypot(nx, nz);
      if (rr > 49.2) { nx *= 49.2 / rr; nz *= 49.2 / rr; }
      P.x = nx; P.z = nz;
    }
  }

  function standAt(x, z, a, back, side) {
    side = side || 0;
    P.x = x + Math.cos(a) * back - Math.sin(a) * side;
    P.z = z + Math.sin(a) * back + Math.cos(a) * side;
    var r = Math.hypot(P.x, P.z);
    if (r > 48.8) { P.x *= 48.8 / r; P.z *= 48.8 / r; }
    P.yaw = Math.atan2(P.x - x, P.z - z);
    P.pitch = -0.06;
  }

  function goThing(id) {
    var q = L.things[id], t = M.thing(id);
    if (!q || !t) return;
    mode = 'walk';
    updateViewBtn();
    var back = FLOOR_ITEMS[id] || HOUSE_FLOOR[id] ? 4.2 : q.house ? 3.5 : 3.1;
    standAt(q.x, q.z, q.a, back, 0);
    say(t.name + ' · ' + t.en);
  }

  function focusInspect(id) {
    var q = L.things[id], anc = anchors[id];
    if (!q || !anc) return;
    var want = FLOOR_ITEMS[id] || HOUSE_FLOOR[id] || TARGET_SIZE[id] || 1.1;
    inspect.target.copy(anc);
    inspect.yaw = Math.atan2(Math.cos(q.a), Math.sin(q.a)) + 0.28;
    inspect.pitch = 0.2;
    inspect.dist = Math.max(2.1, want * 1.65);
    mode = 'inspect';
    updateViewBtn();
  }

  function goHouse(id) {
    var h = L.houses[id];
    if (!h) return;
    mode = 'walk';
    updateViewBtn();
    standAt(h.x, h.z, h.a, 12.2, 0);
    P.pitch = 0.03;
    say(M.brand(id).name + ' 馆');
  }

  function setMode(next) {
    mode = next;
    if (mode === 'overview') {
      overview.yaw = Math.atan2(P.x, P.z);
    }
    updateViewBtn();
  }
  function updateViewBtn() {
    var vb = $('viewBtn');
    if (!vb) return;
    vb.textContent = mode === 'overview' ? '🚶 漫步展馆' : '🏝 俯瞰全岛';
    vb.setAttribute('aria-pressed', mode === 'overview' ? 'true' : 'false');
  }
  if ($('viewBtn')) {
    $('viewBtn').addEventListener('click', function () {
      if (mode === 'overview') setMode('walk');
      else { close(); setMode('overview'); }
    });
  }

  /* ---- 5. Proximity, Placards & Navigation ---- */
  var cur = null, near = null, seenHouse = null;
  function findNear() {
    if (mode === 'overview') { $('prompt').hidden = true; return; }
    var best = null, bd = 5.2;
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
      if (Math.hypot(P.x - h.x - Math.cos(h.a) * 5.5, P.z - h.z - Math.sin(h.a) * 5.5) < 8.0) hb = b2;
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
    var gy = q.house ? 1.52 + 0.28 : terrainHeight(q.x, q.z) + 0.04;
    focusHalo.position.set(q.x, gy, q.z);
    var s = (FLOOR_ITEMS[id] || HOUSE_FLOOR[id]) ? 1.9 : 1.05;
    focusHalo.scale.setScalar(s);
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

  // Keyboard, Pointer Look/Orbit & Touch Joystick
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
      overview.pitch = Math.max(0.14, Math.min(1.15, overview.pitch + dy * 0.0045));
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
    var k = e.deltaY > 0 ? 1.08 : 0.92;
    if (mode === 'overview') overview.dist = Math.max(65, Math.min(230, overview.dist * k));
    else if (mode === 'inspect') inspect.dist = Math.max(1.2, Math.min(9.5, inspect.dist * k));
    else if (e.deltaY > 0 && near) { setMode('overview'); }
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

    if (mode === 'overview') {
      var fit = camera.aspect < 1 ? 1.38 : 1.0;
      var od = overview.dist * fit, ocp = Math.cos(overview.pitch);
      goalPos.set(Math.sin(overview.yaw) * ocp * od, 2.0 + Math.sin(overview.pitch) * od, Math.cos(overview.yaw) * ocp * od);
      goalLook.set(0, 2.2, 0);
    } else if (mode === 'inspect') {
      var icp = Math.cos(inspect.pitch);
      goalPos.set(
        inspect.target.x + Math.sin(inspect.yaw) * icp * inspect.dist,
        inspect.target.y + Math.sin(inspect.pitch) * inspect.dist,
        inspect.target.z + Math.cos(inspect.yaw) * icp * inspect.dist
      );
      goalLook.copy(inspect.target);
    } else {
      var py = terrainHeight(P.x, P.z) + EYE_Y;
      goalPos.set(P.x, py, P.z);
      var cp = Math.cos(P.pitch);
      goalLook.set(P.x - Math.sin(P.yaw) * cp * 10, py + Math.sin(P.pitch) * 10, P.z - Math.cos(P.yaw) * cp * 10);
    }

    if (!camInit || reduced) {
      camPos.copy(goalPos); camLook.copy(goalLook); camInit = true;
    } else {
      var alpha = 1 - Math.exp(-dt * 10);
      camPos.lerp(goalPos, alpha);
      camLook.lerp(goalLook, alpha);
    }
    camera.position.copy(camPos);
    camera.lookAt(camLook);

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  $('boot').hidden = true;
  // Start facing Apple pavilion along the stone promenade with full roof & interior framed
  standAt(L.houses.apple.x, L.houses.apple.z, L.houses.apple.a, 12.4, 0);
  P.pitch = 0.03;
  updateViewBtn();
  canvas.tabIndex = 0;
  requestAnimationFrame(frame);

  if (/[?&]thing=([\w-]+)/.test(location.search) && M.thing(RegExp.$1)) {
    goThing(RegExp.$1);
    open({ thing: RegExp.$1 });
  } else if (/[?&]view=overview/.test(location.search)) {
    setMode('overview');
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
