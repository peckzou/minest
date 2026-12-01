/* Minest · 学校之城 — draws a resolved town with three.js (r128, global THREE).
   Every block is a box; its role (from plan.js) picks the walls, the roof and what grows on top. */
(function (root) {
  'use strict';
  var T = root.THREE, P = root.SchoolCityPlan;
  var N = P.N, G = P.G;

  function wx(x) { return x - N / 2 + 0.5; }
  function wz(z) { return z - N / 2 + 0.5; }

  // ---------------------------------------------------------------- shared materials and shapes

  var mats = {};
  function mat(color, extra) {
    var id = color + (extra ? JSON.stringify(extra) : '');
    if (!mats[id]) mats[id] = new T.MeshLambertMaterial(Object.assign({ color: color }, extra || {}));
    return mats[id];
  }

  /** A wall texture: the colour of the wall with windows painted on, by style. */
  var texs = {};
  function wallTex(style, wall, win, trim) {
    var id = style + wall + win + trim;
    if (texs[id]) return texs[id];
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d');
    g.fillStyle = wall; g.fillRect(0, 0, 64, 64);
    function rect(x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, y, w, h); }
    function archWin(x, y, w, h, col) {
      g.fillStyle = col; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2);
      g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath(); g.fill();
    }
    if (style === 'brick') {
      g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1;
      for (var r = 0; r < 64; r += 6) { g.beginPath(); g.moveTo(0, r); g.lineTo(64, r); g.stroke(); }
      rect(18, 14, 28, 34, trim); rect(21, 17, 22, 28, win); rect(31, 17, 2, 28, trim); rect(21, 30, 22, 2, trim);
    } else if (style === 'grid') {
      for (var i = 0; i < 3; i++) for (var j = 0; j < 2; j++) rect(6 + i * 19, 10 + j * 26, 14, 18, win);
      rect(0, 0, 64, 3, trim); rect(0, 61, 64, 3, trim);
    } else if (style === 'arch') {
      archWin(10, 12, 16, 38, win); archWin(38, 12, 16, 38, win);
      rect(0, 0, 64, 4, trim);
    } else if (style === 'lancet') {
      rect(0, 0, 6, 64, trim); rect(58, 0, 6, 64, trim);
      archWin(16, 6, 32, 52, win);
      rect(31, 10, 2, 48, trim); rect(16, 30, 32, 2, trim);
    } else if (style === 'cloister') {
      archWin(8, 28, 20, 36, win); archWin(36, 28, 20, 36, win);
      rect(0, 0, 64, 6, trim); rect(22, 10, 20, 10, win);
    } else if (style === 'stripes') {
      rect(0, 0, 64, 32, wall); rect(0, 32, 64, 32, trim);
    } else {
      // home: one window with shutters, and a door strip at the bottom of the ground floor is left to the roof rule
      rect(20, 18, 24, 24, trim); rect(23, 21, 18, 18, win); rect(31, 21, 2, 18, trim); rect(23, 29, 18, 2, trim);
      rect(12, 18, 7, 24, trim); rect(45, 18, 7, 24, trim);
    }
    var t = new T.CanvasTexture(c);
    t.anisotropy = 4;
    texs[id] = t;
    return t;
  }

  function wallMat(st) {
    var id = 'wall:' + st.style + st.wall + st.win + st.trim;
    if (!mats[id]) mats[id] = new T.MeshLambertMaterial({ map: wallTex(st.style, st.wall, st.win, st.trim || '#ffffff') });
    return mats[id];
  }

  var geo = {
    box: new T.BoxGeometry(1, 1, 1),
    tile: new T.BoxGeometry(1, 1, 1),
    sphere: new T.SphereGeometry(0.5, 16, 12),
    dome: new T.SphereGeometry(0.5, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    cone4: new T.ConeGeometry(0.5, 1, 4, 1),
    cone8: new T.ConeGeometry(0.5, 1, 8, 1),
    cone16: new T.ConeGeometry(0.5, 1, 16, 1),
    cyl8: new T.CylinderGeometry(0.5, 0.5, 1, 8, 1),
    cyl16: new T.CylinderGeometry(0.5, 0.5, 1, 16, 1),
    gable: gable()
  };
  geo.cone4.rotateY(Math.PI / 4);

  /** A gable roof one block long: base 1 × 1 on y = 0, ridge 0.5 up, running along x. */
  function gable() {
    var a = 0.53, h = 0.5;
    var v = [
      -a, 0, -a, a, 0, -a, a, h, 0, -a, 0, -a, a, h, 0, -a, h, 0,     // north slope
      -a, 0, a, -a, h, 0, a, h, 0, -a, 0, a, a, h, 0, a, 0, a,       // south slope
      -a, 0, -a, -a, h, 0, -a, 0, a,                                 // west gable
      a, 0, -a, a, 0, a, a, h, 0,                                    // east gable
      -a, 0, -a, -a, 0, a, a, 0, a, -a, 0, -a, a, 0, a, a, 0, -a     // underside
    ];
    // The triangles above are listed clockwise from outside; flip each so its face points out.
    for (var t = 0; t < v.length; t += 9) for (var k = 0; k < 3; k++) {
      var tmp = v[t + 3 + k]; v[t + 3 + k] = v[t + 6 + k]; v[t + 6 + k] = tmp;
    }
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    g.computeVertexNormals();
    return g;
  }

  // ---------------------------------------------------------------- styles per role

  var STYLE = {
    home:      { style: 'home', wall: '#f3e6cc', win: '#7fa6c9', trim: '#ffffff', roof: 'gable', roofColor: '#c8553d', top: '#e9dcc0' },
    primary:   { style: 'grid', wall: '#f6d365', win: '#6ea8d8', trim: '#ffffff', roof: 'gable', roofColor: '#d64541', top: '#eac757' },
    kinder:    { style: 'home', wall: '#ffd1dc', win: '#8fd3f4', trim: '#fff6a5', roof: 'gable', roofColor: '#57b4e0', top: '#f5c2cf' },
    middle:    { style: 'grid', wall: '#eef2f7', win: '#4d86c4', trim: '#2f6fb3', roof: 'flat', top: '#a9bdd2' },
    music:     { style: 'arch', wall: '#f4efe6', win: '#5b4a8a', trim: '#d9c9ef', roof: 'gable', roofColor: '#5b4a8a', top: '#e8e0d2' },
    mit:       { style: 'grid', wall: '#dcd6c8', win: '#5d6b78', trim: '#c4bca9', roof: 'flat', top: '#c9c2b1' },
    harvard:   { style: 'brick', wall: '#a8452f', win: '#3c4a57', trim: '#f4f1ea', roof: 'gable', roofColor: '#3f4a4f', top: '#96402c' },
    oxford:    { style: 'arch', wall: '#d8b878', win: '#4a4636', trim: '#c9a862', roof: 'gable', roofColor: '#5a5f66', top: '#cfae6d' },
    cambridge: { style: 'lancet', wall: '#ece3cf', win: '#5d7180', trim: '#d8cdb4', roof: 'flat', top: '#d8cdb4' },
    stanford:  { style: 'cloister', wall: '#e3c79a', win: '#6b5230', trim: '#d2b07c', roof: 'gable', roofColor: '#b5462f', top: '#d9bb8b' },
    tsinghua:  { style: 'brick', wall: '#9e3b2b', win: '#2e3a40', trim: '#efe7d6', roof: 'gable', roofColor: '#2e6b4f', top: '#8c3526' },
    pillar:    { style: 'plain', wall: '#f5f3ee', win: '#f5f3ee', trim: '#f5f3ee', roof: 'none', top: '#f5f3ee' },
    arch:      { style: 'plain', wall: '#bcb6aa', win: '#bcb6aa', trim: '#bcb6aa', roof: 'none', top: '#bcb6aa' },
    gate:      { style: 'plain', wall: '#f5f3ee', win: '#f5f3ee', trim: '#f5f3ee', roof: 'none', top: '#f5f3ee' }
  };

  // ---------------------------------------------------------------- the scene

  function create(canvas) {
    var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(2, root.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;

    var scene = new T.Scene();
    scene.background = new T.Color('#bfe3f2');
    scene.fog = new T.Fog('#bfe3f2', 60, 120);
    var camera = new T.PerspectiveCamera(38, 1, 0.1, 400);

    scene.add(new T.HemisphereLight('#eaf6ff', '#7f9a64', 0.75));
    var sun = new T.DirectionalLight('#fff4dd', 0.85);
    sun.position.set(-14, 26, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    var sc = sun.shadow.camera; sc.left = -20; sc.right = 20; sc.top = 20; sc.bottom = -20; sc.near = 1; sc.far = 70;
    sun.shadow.bias = -0.0008;
    scene.add(sun);

    // The sea round the island.
    var water = new T.Mesh(new T.PlaneGeometry(220, 220), new T.MeshLambertMaterial({ color: '#4fa7cf', transparent: true, opacity: 0.86 }));
    water.rotation.x = -Math.PI / 2; water.position.y = -0.14; water.receiveShadow = true;
    scene.add(water);
    var seabed = new T.Mesh(new T.PlaneGeometry(220, 220), new T.MeshLambertMaterial({ color: '#2f7fa8' }));
    seabed.rotation.x = -Math.PI / 2; seabed.position.y = -1.2;
    scene.add(seabed);

    // Ground: one instanced tile per column.
    var ground = new T.InstancedMesh(geo.tile, new T.MeshLambertMaterial({ color: '#ffffff' }), N * N);
    ground.receiveShadow = true;
    ground.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(ground);

    var town = new T.Group();
    scene.add(town);
    var ghost = new T.Mesh(geo.box, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, depthWrite: false }));
    ghost.visible = false; ghost.scale.setScalar(1.02);
    scene.add(ghost);
    var ring = new T.Mesh(new T.RingGeometry(0.5, 0.62, 32), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.visible = false;
    scene.add(ring);

    var beams = [], walkers = [], walkerGroup = new T.Group();
    scene.add(walkerGroup);
    var pickables = [];

    var m4 = new T.Matrix4(), color = new T.Color();

    function paintGround(w, res) {
      var yardColor = {};
      res.structures.forEach(function (s) {
        var r = res.roles[s.id];
        if (r.role === 'primary' || r.role === 'middle') (r.yard || []).forEach(function (c) { yardColor[c] = r.role; });
      });
      for (var z = 0; z < N; z++) for (var x = 0; x < N; x++) {
        var c = P.col(x, z), g = w.ground[c], top = 0, hex;
        if (g === G.SEA) { top = -0.55; hex = '#e2cf95'; }
        else if (g === G.RIVER || g === G.LAKE) { top = -0.5; hex = '#6f9a8d'; }
        else if (g === G.PATH) hex = ((x + z) % 2) ? '#eadbb7' : '#e4d3ab';
        else if (yardColor[c] === 'middle') hex = '#c0533a';
        else if (yardColor[c] === 'primary') hex = ((x + z) % 2) ? '#7fcf8a' : '#f0a04b';
        else hex = ((x * 7 + z * 13) % 5 === 0) ? '#86c066' : ((x + z) % 2 ? '#8fc96d' : '#94cd72');
        m4.makeScale(1, 2, 1); m4.setPosition(wx(x), top - 1, wz(z));
        ground.setMatrixAt(c, m4);
        ground.setColorAt(c, color.set(hex));
      }
      ground.instanceMatrix.needsUpdate = true;
      if (ground.instanceColor) ground.instanceColor.needsUpdate = true;
    }

    function add(mesh, cell, opts) {
      mesh.castShadow = !(opts && opts.noShadow);
      mesh.receiveShadow = true;
      if (cell !== undefined) { mesh.userData.cell = cell; pickables.push(mesh); }
      town.add(mesh);
      return mesh;
    }

    function at(m, x, y, z) { m.position.set(wx(x), y, wz(z)); return m; }

    function blockMesh(st, x, y, z, cell) {
      var side = wallMat(st), top = mat(st.top);
      var m = new T.Mesh(geo.box, [side, side, top, top, side, side]);
      at(m, x, y + 0.5, z);
      return add(m, cell);
    }

    function roofOn(st, x, y, z, cell, alongX) {
      if (st.roof === 'gable') {
        var r = add(at(new T.Mesh(geo.gable, mat(st.roofColor)), x, y + 1, z), cell);
        if (!alongX) r.rotation.y = Math.PI / 2;
      } else if (st.roof === 'flat') {
        var p = add(at(new T.Mesh(geo.box, mat(st.top)), x, y + 1.04, z), cell);
        p.scale.set(1.04, 0.08, 1.04);
      }
    }

    function tree(x, z) {
      var h = ((x * 31 + z * 17) % 7) / 7;
      var trunk = add(at(new T.Mesh(geo.cyl8, mat('#7a5534')), x, 0.3, z));
      trunk.scale.set(0.14, 0.6, 0.14);
      if ((x + z) % 3 === 0) {
        var c1 = add(at(new T.Mesh(geo.cone8, mat('#3f8f4a')), x, 0.95 + h * 0.2, z)); c1.scale.set(0.8, 1.1 + h * 0.4, 0.8);
        var c2 = add(at(new T.Mesh(geo.cone8, mat('#4ea35a')), x, 1.45 + h * 0.3, z)); c2.scale.set(0.55, 0.8, 0.55);
      } else {
        var s1 = add(at(new T.Mesh(geo.sphere, mat(h > 0.5 ? '#5aa850' : '#4c9a48')), x, 0.95 + h * 0.15, z)); s1.scale.setScalar(0.85 + h * 0.2);
        var s2 = add(at(new T.Mesh(geo.sphere, mat('#67b65b')), x + 0.12, 1.3 + h * 0.15, z - 0.1)); s2.scale.setScalar(0.5);
      }
    }

    function signTex(text, bg, fg) {
      var c = document.createElement('canvas'); c.width = 256; c.height = 64;
      var g = c.getContext('2d');
      g.fillStyle = bg; g.fillRect(0, 0, 256, 64);
      g.fillStyle = fg; g.font = '600 38px "Songti SC", "STSong", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, 128, 34);
      return new T.CanvasTexture(c);
    }

    function towerRole(s, role, cells, res) {
      var n = cells.length;
      cells.forEach(function (c, i) {
        var x = P.kx(c), y = P.ky(c), z = P.kz(c), isTop = i === n - 1, m;
        if (role === 'pku') {
          m = add(at(new T.Mesh(geo.cyl8, mat('#8a8c78')), x, y + 0.5, z), c); m.scale.set(0.62 - i * 0.03, 1, 0.62 - i * 0.03);
          var eave = add(at(new T.Mesh(geo.cyl8, mat('#4c5a4a')), x, y + 0.95, z), c); eave.scale.set(1.05 - i * 0.04, 0.1, 1.05 - i * 0.04);
          if (isTop) { var fin = add(at(new T.Mesh(geo.cone8, mat('#c9a646')), x, y + 1.4, z), c); fin.scale.set(0.22, 0.8, 0.22); }
          return;
        }
        if (role === 'sea') {
          m = add(at(new T.Mesh(geo.cyl16, mat(i % 2 ? '#f7f4ee' : '#d23b30')), x, y + 0.5, z), c);
          var r0 = 0.84 - i * 0.05; m.scale.set(r0, 1, r0);
          if (isTop) {
            var gal = add(at(new T.Mesh(geo.cyl16, mat('#2d2f33')), x, y + 1.03, z), c); gal.scale.set(1.0, 0.07, 1.0);
            var lan = add(at(new T.Mesh(geo.cyl16, mat('#ffe9a3', { emissive: '#ffcc55', emissiveIntensity: 0.9 })), x, y + 1.3, z), c, { noShadow: true }); lan.scale.set(0.5, 0.5, 0.5);
            var cap = add(at(new T.Mesh(geo.cone16, mat('#d23b30')), x, y + 1.75, z), c); cap.scale.set(0.62, 0.42, 0.62);
            var beam = new T.Mesh(new T.ConeGeometry(1.6, 12, 20, 1, true), new T.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0.16, depthWrite: false, side: T.DoubleSide }));
            beam.geometry.translate(0, -6, 0); beam.rotation.z = Math.PI / 2;
            var pivot = new T.Group(); at(pivot, x, y + 1.3, z); pivot.add(beam);
            town.add(pivot); beams.push(pivot);
          }
          return;
        }
        var body = { spire: '#d8b878', hoover: '#e3c79a', bell: '#f4efe6', clock: '#c9c3b6' }[role] || '#c9c3b6';
        var winStyle = { style: role === 'hoover' ? 'grid' : 'arch', wall: body, win: role === 'hoover' ? '#6b5230' : '#4a4636', trim: body };
        if (role === 'bell' && isTop) {
          [[-0.32, -0.32], [0.32, -0.32], [-0.32, 0.32], [0.32, 0.32]].forEach(function (o) {
            var post = add(at(new T.Mesh(geo.box, mat(body)), x + o[0], y + 0.5, z + o[1]), c); post.scale.set(0.14, 1, 0.14);
          });
          var floorB = add(at(new T.Mesh(geo.box, mat(body)), x, y + 0.05, z), c); floorB.scale.set(0.8, 0.1, 0.8);
          var bellM = add(at(new T.Mesh(geo.sphere, mat('#d9a52b')), x, y + 0.55, z), c); bellM.scale.set(0.38, 0.42, 0.38);
          var pr = add(at(new T.Mesh(geo.cone4, mat('#5b4a8a')), x, y + 1.35, z), c); pr.scale.set(1.2, 0.7, 1.2);
          return;
        }
        m = new T.Mesh(geo.box, [wallMat(winStyle), wallMat(winStyle), mat(body), mat(body), wallMat(winStyle), wallMat(winStyle)]);
        add(at(m, x, y + 0.5, z), c); m.scale.set(0.8, 1, 0.8);
        if (!isTop) return;
        if (role === 'spire') {
          var sp = add(at(new T.Mesh(geo.cone8, mat('#6a6f75')), x, y + 1.7, z), c); sp.scale.set(0.8, 1.4, 0.8);
          [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36]].forEach(function (o) {
            var pin = add(at(new T.Mesh(geo.cone4, mat('#cfae6d')), x + o[0], y + 1.2, z + o[1]), c); pin.scale.set(0.14, 0.4, 0.14);
          });
        } else if (role === 'hoover') {
          var bel = add(at(new T.Mesh(geo.box, mat('#e8d2aa')), x, y + 1.25, z), c); bel.scale.set(0.7, 0.5, 0.7);
          var d = add(at(new T.Mesh(geo.dome, mat('#b5462f')), x, y + 1.5, z), c); d.scale.set(0.75, 0.7, 0.75);
        } else {
          [[0, 0.41, 0], [0, -0.41, Math.PI], [0.41, 0, Math.PI / 2], [-0.41, 0, -Math.PI / 2]].forEach(function (o) {
            var face = add(at(new T.Mesh(geo.cyl16, mat('#fbf8ef')), x + o[0], y + 0.6, z + o[1]), c);
            face.rotation.x = Math.PI / 2; face.rotation.z = o[2]; face.scale.set(0.42, 0.02, 0.42);
          });
          var pyr = add(at(new T.Mesh(geo.cone4, mat('#566069')), x, y + 1.35, z), c); pyr.scale.set(1.15, 0.7, 1.15);
        }
      });
    }

    function rebuild(w, res) {
      while (town.children.length) town.remove(town.children[0]);
      pickables.length = 0; beams.length = 0;
      paintGround(w, res);

      res.structures.forEach(function (s) {
        var role = res.roles[s.id].role, cells = s.cells.slice().sort(function (a, b) { return P.ky(a) - P.ky(b); });
        if (s.kind === 'tower' || s.kind === 'lighthouse') return towerRole(s, role, cells, res);
        if (role === 'dock') {
          cells.forEach(function (c) {
            var x = P.kx(c), y = P.ky(c), z = P.kz(c);
            var deck = add(at(new T.Mesh(geo.box, mat('#9a6b43')), x, y + 0.02, z), c); deck.scale.set(1, 0.14, 1);
            [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]].forEach(function (o) {
              var post = add(at(new T.Mesh(geo.cyl8, mat('#6e4a2d')), x + o[0], y - 0.3, z + o[1]), c); post.scale.set(0.12, 0.7, 0.12);
            });
          });
          return;
        }
        if (role === 'arch' || role === 'gate') {
          cells.forEach(function (c) {
            var x = P.kx(c), y = P.ky(c), z = P.kz(c);
            var st = STYLE[role];
            var lintel = add(at(new T.Mesh(geo.box, mat(st.wall)), x, y + 0.65, z), c); lintel.scale.set(1, 0.7, role === 'gate' ? 0.5 : 0.9);
            if (role === 'gate') {
              var tex = signTex('清华园', '#f5f3ee', '#2b2b2b');
              var sign = new T.Mesh(new T.PlaneGeometry(0.9, 0.24), new T.MeshBasicMaterial({ map: tex }));
              at(sign, x, y + 0.62, z); sign.position.z += 0.26; town.add(sign);
              var back = sign.clone(); back.rotation.y = Math.PI; back.position.z -= 0.52; town.add(back);
              var cornice = add(at(new T.Mesh(geo.box, mat('#e7e2d8')), x, y + 1.05, z), c); cornice.scale.set(3.1, 0.12, 0.62);
            }
          });
          return;
        }
        var st = STYLE[role] || STYLE.home;
        var alongX = s.box.w >= s.box.d;
        if (role === 'pillar') {
          var gate = false;
          Object.keys(s.touches).forEach(function (id) { if (res.roles[id] && res.roles[id].role === 'gate') gate = true; });
          cells.forEach(function (c) {
            var x = P.kx(c), y = P.ky(c), z = P.kz(c);
            var p = add(at(new T.Mesh(geo.box, mat(gate ? '#f5f3ee' : '#bcb6aa')), x, y + 0.5, z), c); p.scale.set(0.7, 1, 0.7);
          });
          return;
        }
        var topCells = cells.filter(function (c) { return !P.has(w, P.kx(c), P.ky(c) + 1, P.kz(c)); });
        cells.forEach(function (c) { blockMesh(st, P.kx(c), P.ky(c), P.kz(c), c); });
        if (role === 'mit') {
          topCells.forEach(function (c) {
            var x = P.kx(c), y = P.ky(c), z = P.kz(c);
            if (y === s.maxY && s.layers[s.maxY] === 1) {
              var d = add(at(new T.Mesh(geo.dome, mat('#c4c0b5')), x, y + 1, z), c); d.scale.set(1.5, 1.25, 1.5);
              var lan = add(at(new T.Mesh(geo.cyl16, mat('#c4c0b5')), x, y + 1.7, z), c); lan.scale.set(0.2, 0.3, 0.2);
            } else roofOn(st, x, y, z, c, alongX);
          });
          // A portico of columns along the front (the south side of the ground floor).
          for (var px = s.box.minX; px <= s.box.maxX; px++) {
            if (!P.has(w, px, s.minY, s.box.maxZ)) continue;
            for (var k = 0; k < 2; k++) {
              var colm = add(at(new T.Mesh(geo.cyl8, mat('#efebe2')), px - 0.25 + k * 0.5, s.minY + 0.85, s.box.maxZ + 0.62)); colm.scale.set(0.16, 1.7, 0.16);
            }
          }
          return;
        }
        topCells.forEach(function (c) { roofOn(st, P.kx(c), P.ky(c), P.kz(c), c, alongX); });
        if (role === 'harvard' && topCells.length) {
          var hc = topCells[0], hx = P.kx(hc), hy = P.ky(hc), hz = P.kz(hc);
          var cu = add(at(new T.Mesh(geo.box, mat('#f4f1ea')), hx, hy + 1.6, hz)); cu.scale.set(0.34, 0.5, 0.34);
          var cd = add(at(new T.Mesh(geo.cone8, mat('#d9a52b')), hx, hy + 2.05, hz)); cd.scale.set(0.34, 0.4, 0.34);
        }
        if (role === 'cambridge') {
          var corners = [[s.box.minX, s.box.minZ], [s.box.maxX, s.box.minZ], [s.box.minX, s.box.maxZ], [s.box.maxX, s.box.maxZ]];
          corners.forEach(function (q) {
            var py = -1; for (var y = s.maxY; y >= s.minY; y--) if (P.has(w, q[0], y, q[1])) { py = y; break; }
            if (py < 0) return;
            var ox = q[0] === s.box.minX ? -0.4 : 0.4, oz = q[1] === s.box.minZ ? -0.4 : 0.4;
            var tw = add(at(new T.Mesh(geo.box, mat('#ece3cf')), q[0] + ox, py + 1.2, q[1] + oz)); tw.scale.set(0.22, 0.6, 0.22);
            var tp = add(at(new T.Mesh(geo.cone4, mat('#d8cdb4')), q[0] + ox, py + 1.75, q[1] + oz)); tp.scale.set(0.24, 0.5, 0.24);
          });
          for (var bx = s.box.minX; bx <= s.box.maxX; bx++) for (var bz = s.box.minZ; bz <= s.box.maxZ; bz++) {
            if (!P.has(w, bx, s.maxY, bz)) continue;
            var pin = add(at(new T.Mesh(geo.cone4, mat('#d8cdb4')), bx, s.maxY + 1.25, bz)); pin.scale.set(0.12, 0.35, 0.12);
          }
        }
        if (role === 'middle' && topCells.length) {
          var mc = topCells[topCells.length - 1], mx = P.kx(mc), my = P.ky(mc), mz = P.kz(mc);
          var pole = add(at(new T.Mesh(geo.cyl8, mat('#dddddd')), mx + 0.3, my + 1.9, mz + 0.3)); pole.scale.set(0.04, 1.7, 0.04);
          var flag = add(at(new T.Mesh(geo.box, mat('#d93a32')), mx + 0.58, my + 2.5, mz + 0.3)); flag.scale.set(0.5, 0.32, 0.02);
        }
        if (role === 'primary' && topCells.length) {
          var pc = topCells[0], ppx = P.kx(pc), ppy = P.ky(pc), ppz = P.kz(pc);
          var bellT = add(at(new T.Mesh(geo.box, mat('#ffffff')), ppx, ppy + 1.55, ppz)); bellT.scale.set(0.26, 0.3, 0.26);
          var bellR = add(at(new T.Mesh(geo.cone4, mat('#d64541')), ppx, ppy + 1.85, ppz)); bellR.scale.set(0.4, 0.3, 0.4);
        }
      });

      Object.keys(w.trees).forEach(function (t) { tree(+t % N, Math.floor(+t / N)); });
      resetWalkers(w);
    }

    // ---------------------------------------------------------------- students walking the streets

    var UNIFORMS = ['#2f6fb3', '#d93a32', '#e0a21b', '#3f8f4a', '#6b4fb3', '#f4f1ea'];
    function walkerMesh(i) {
      var g = new T.Group();
      var body = new T.Mesh(geo.cyl8, mat(UNIFORMS[i % UNIFORMS.length])); body.scale.set(0.16, 0.32, 0.16); body.position.y = 0.2; body.castShadow = true;
      var head = new T.Mesh(geo.sphere, mat('#f2cfa8')); head.scale.setScalar(0.17); head.position.y = 0.46; head.castShadow = true;
      var bag = new T.Mesh(geo.box, mat(['#d64541', '#2f6fb3', '#e0a21b'][i % 3])); bag.scale.set(0.12, 0.16, 0.07); bag.position.set(0, 0.24, -0.1);
      g.add(body, head, bag);
      return g;
    }

    function pathCells(w) {
      var out = [];
      for (var c = 0; c < N * N; c++) if (w.ground[c] === G.PATH && !P.has(w, c % N, 0, Math.floor(c / N))) out.push(c);
      return out;
    }

    var currentWorld = null;
    function resetWalkers(w) {
      currentWorld = w;
      var paths = pathCells(w), want = Math.min(26, Math.floor(paths.length / 3));
      while (walkers.length > want) walkerGroup.remove(walkers.pop().mesh);
      while (walkers.length < want) {
        var mesh = walkerMesh(walkers.length);
        walkerGroup.add(mesh);
        walkers.push({ mesh: mesh, from: -1, to: -1, t: 1, speed: 0.6 + Math.random() * 0.5 });
      }
      walkers.forEach(function (wk, i) {
        if (wk.to >= 0 && w.ground[wk.to] === G.PATH && !P.has(w, wk.to % N, 0, Math.floor(wk.to / N))) return;
        var c = paths[(i * 37) % Math.max(1, paths.length)];
        wk.from = wk.to = c; wk.t = 1;
        place(wk, c, c, 1);
      });
    }

    function place(wk, a, b, t) {
      var ax = a % N, az = Math.floor(a / N), bx = b % N, bz = Math.floor(b / N);
      wk.mesh.position.set(wx(ax + (bx - ax) * t), 0, wz(az + (bz - az) * t));
      if (a !== b) wk.mesh.rotation.y = Math.atan2(bx - ax, bz - az);
      wk.mesh.position.y = Math.abs(Math.sin(t * Math.PI * 2)) * 0.04;
    }

    function stepWalkers(dt) {
      var w = currentWorld;
      if (!w) return;
      walkers.forEach(function (wk) {
        if (wk.to < 0) return;
        wk.t += dt * wk.speed;
        if (wk.t >= 1) {
          var c = wk.to, x = c % N, z = Math.floor(c / N), next = [];
          [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
            var nx = x + d[0], nz = z + d[1];
            if (!P.inCols(nx, nz)) return;
            var n = P.col(nx, nz);
            if (w.ground[n] === G.PATH && !P.has(w, nx, 0, nz)) next.push(n);
          });
          var forward = next.filter(function (n) { return n !== wk.from; });
          var pick = forward.length ? forward : next;
          wk.from = c; wk.to = pick.length ? pick[Math.floor(Math.random() * pick.length)] : c; wk.t = 0;
        }
        place(wk, wk.from, wk.to, Math.min(1, wk.t));
      });
    }

    function update(dt, time) {
      beams.forEach(function (b) { b.rotation.y = time * 0.9; });
      stepWalkers(dt);
    }

    function showGhost(x, y, z, ok) {
      if (x === null) { ghost.visible = false; return; }
      ghost.visible = true;
      ghost.position.set(wx(x), y + 0.5, wz(z));
      ghost.material.color.set(ok ? '#ffffff' : '#ff6b5b');
    }

    function showRing(x, z) {
      if (x === null) { ring.visible = false; return; }
      ring.visible = true; ring.position.set(wx(x), 0.03, wz(z));
    }

    function resize(w, h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    }

    return {
      renderer: renderer, scene: scene, camera: camera, ground: ground, pickables: pickables,
      rebuild: rebuild, update: update, showGhost: showGhost, showRing: showRing, resize: resize,
      wx: wx, wz: wz
    };
  }

  root.SchoolCityBuild = { create: create, STYLE: STYLE };
})(typeof window !== 'undefined' ? window : globalThis);
