/* Minest · 地下魔药课教室 — Gothic Rib-Vaulted Dungeon Builder.
   Builds the vaulted flagstone dungeon, gothic columns & ribs, green-tinted sub-lake clerestory windows,
   hundreds of glowing specimen jars on apothecary shelves, chalkboard with formulas, Master's lectern,
   6 heavy oak brewing benches with cast-iron cauldrons, hearth fires, brass scales, alembics, and rising bubbles. */
(function (root) {
  'use strict';
  var PL = root.MagicPotionsPlan, PI = Math.PI, R = PL.ROOM;
  var SURF = {
    matte: { roughness: 0.9 },
    satin: { roughness: 0.58 },
    gloss: { roughness: 0.18, metalness: 0.12 },
    metal: { roughness: 0.32, metalness: 0.86 }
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
          else { m = new T.MeshStandardMaterial(SURF[cls]); m.vertexColors = true; }
          var o = new T.Mesh(g, m);
          o.name = 'mp-' + cls;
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

  function dungeonStoneTex(T, rep) {
    return canvasTex(T, 512, 512, function (c) {
      var r = PL.rng(41), row = 0;
      c.fillStyle = '#232824'; c.fillRect(0, 0, 512, 512);
      for (var y = 0; y < 512; y += 64, row++) {
        for (var x = (row % 2) * -64; x < 512; x += 128) {
          var v = 0.72 + r() * 0.36;
          var gr = Math.round(62 * v), gg = Math.round(70 * v), gb = Math.round(64 * v);
          c.fillStyle = 'rgb(' + gr + ',' + gg + ',' + gb + ')';
          c.fillRect(x + 3, y + 3, 122, 58);
          if (r() < 0.35) {
            c.fillStyle = 'rgba(42, 78, 52, 0.22)'; // Damp dungeon moss tint
            c.fillRect(x + 3, y + 38, 122, 23);
          }
        }
      }
    }, rep);
  }

  function flagstoneFloorTex(T) {
    return canvasTex(T, 512, 512, function (c) {
      var r = PL.rng(99);
      c.fillStyle = '#1b1f1d'; c.fillRect(0, 0, 512, 512);
      for (var iy = 0; iy < 8; iy++) {
        for (var ix = 0; ix < 8; ix++) {
          var v = 0.75 + r() * 0.35;
          c.fillStyle = 'rgb(' + Math.round(52 * v) + ',' + Math.round(58 * v) + ',' + Math.round(55 * v) + ')';
          c.fillRect(ix * 64 + 2, iy * 64 + 2, 60, 60);
        }
      }
    }, [6, 8]);
  }

  function glowTex(T) {
    return canvasTex(T, 128, 128, function (c) {
      var g = c.createRadialGradient(64, 64, 2, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.32, 'rgba(190,255,220,0.55)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    });
  }

  function chalkboardTex(T, title) {
    return canvasTex(T, 1024, 512, function (c) {
      c.fillStyle = '#16211c'; c.fillRect(0, 0, 1024, 512);
      c.strokeStyle = 'rgba(225,235,220,0.14)'; c.lineWidth = 18;
      c.beginPath(); c.moveTo(120, 180); c.lineTo(880, 160); c.moveTo(160, 320); c.lineTo(840, 340); c.stroke();
      c.fillStyle = 'rgba(240, 244, 232, 0.88)';
      c.font = '600 46px Georgia, "Songti SC", serif';
      c.fillText(title || '魔药配制守则 · 严禁挥动魔杖胡乱搅拌', 64, 88);
      c.font = '400 30px Georgia, "Songti SC", serif';
      c.fillStyle = 'rgba(215, 228, 212, 0.78)';
      c.fillText('I.   辨清瓶签词义，按三步火候依次投入坩埚', 72, 172);
      c.fillText('II.  顺时针文火慢熬 · 投错药材将致毒烟翻涌', 72, 242);
      c.fillText('III. 六口坩埚皆成灵药者，获授魔药大师火漆印', 72, 312);
      // Alchemical diagrams on right
      c.strokeStyle = 'rgba(220, 236, 215, 0.55)'; c.lineWidth = 3;
      c.beginPath(); c.arc(850, 360, 78, 0, PI * 2); c.stroke();
      c.beginPath(); c.moveTo(850, 282); c.lineTo(917, 399); c.lineTo(783, 399); c.closePath(); c.stroke();
      c.beginPath(); c.arc(850, 360, 36, 0, PI * 2); c.stroke();
    });
  }

  function build(T, scene, recipes, opts) {
    opts = opts || {};
    var K = Kit(T), dungeon = new T.Group(), r = PL.rng(20261131);
    scene.add(dungeon);

    var W = R.halfX * 2, L = R.maxZ - R.minZ, H = R.ceilY;
    var STONE = 0x4b544e, STONE_DARK = 0x343b37, OAK = 0x4e3522, OAK_TOP = 0x66462d, IRON = 0x202423, BRASS = 0xc8a24e, COPPER = 0xb86b3a;

    // 1. Stone Walls, Flagstone Floor & Vaulted Ceiling Shell
    var wallMat = new T.MeshStandardMaterial({ map: dungeonStoneTex(T, [5, 2.5]), roughness: 0.92, color: 0x9aa89e });
    var sideWallMat = new T.MeshStandardMaterial({ map: dungeonStoneTex(T, [7, 2.5]), roughness: 0.92, color: 0x9aa89e });
    var floorMesh = new T.Mesh(new T.PlaneGeometry(W, L), new T.MeshStandardMaterial({ map: flagstoneFloorTex(T), roughness: 0.48, metalness: 0.08 }));
    floorMesh.rotation.x = -PI / 2; dungeon.add(floorMesh);

    var ceilMesh = new T.Mesh(new T.CylinderGeometry(R.halfX + 0.4, R.halfX + 0.4, L, 28, 1, true, -PI / 2, PI), new T.MeshStandardMaterial({
      map: dungeonStoneTex(T, [6, 8]), roughness: 0.94, color: 0x6e7a72, side: T.BackSide
    }));
    ceilMesh.rotation.z = PI / 2; ceilMesh.rotation.y = PI / 2; ceilMesh.position.y = 3.2;
    dungeon.add(ceilMesh);

    var nWall = new T.Mesh(new T.PlaneGeometry(W, H + 2), wallMat); nWall.position.set(0, (H + 2) / 2, R.minZ); dungeon.add(nWall);
    var sWall = new T.Mesh(new T.PlaneGeometry(W, H + 2), wallMat); sWall.position.set(0, (H + 2) / 2, R.maxZ); sWall.rotation.y = PI; dungeon.add(sWall);
    var wWall = new T.Mesh(new T.PlaneGeometry(L, H), sideWallMat); wWall.position.set(-R.halfX, H / 2, 0); wWall.rotation.y = PI / 2; dungeon.add(wWall);
    var eWall = new T.Mesh(new T.PlaneGeometry(L, H), sideWallMat); eWall.position.set(R.halfX, H / 2, 0); eWall.rotation.y = -PI / 2; dungeon.add(eWall);

    // 2. Gothic Stone Columns, Ribbed Vault Arches & Sub-Lake Green Clerestory Windows!
    var bayZs = [6.2, 2.2, -1.8, -5.8];
    bayZs.forEach(function (bz) {
      [-5.8, 5.8].forEach(function (bx) {
        K.box('matte', STONE_DARK, 0.95, 0.35, 0.95, bx, 0.175, bz);
        K.cyl('satin', STONE, 0.38, 0.42, 3.6, 14, bx, 1.95, bz);
        K.box('satin', STONE_DARK, 0.92, 0.28, 0.92, bx, 3.82, bz);
        // Wall pilaster behind column
        K.box('matte', STONE_DARK, 0.45, 4.2, 0.55, bx > 0 ? R.halfX - 0.2 : -R.halfX + 0.2, 2.1, bz);
      });
      // Transverse stone vault arch spanning across the dungeon ceiling!
      for (var a = 0; a <= 18; a++) {
        var ang = -PI * 0.44 + (a / 18) * PI * 0.88;
        var ax = Math.sin(ang) * 6.4, ay = 3.25 + Math.cos(ang) * 2.85;
        K.box('matte', STONE_DARK, 0.42, 0.36, 0.48, ax, ay, bz, 0, 0, -ang);
      }
      // Sub-lake eerie emerald-teal underwater gothic windows high on East & West walls!
      [-1, 1].forEach(function (sd) {
        var wx = sd * (R.halfX - 0.08);
        K.box('matte', STONE_DARK, 0.22, 1.55, 1.15, wx, 4.35, bz);
        K.box('glow', 0x38b89a, 0.08, 1.32, 0.88, wx - sd * 0.06, 4.35, bz);
        K.box('metal', IRON, 0.12, 1.34, 0.04, wx - sd * 0.08, 4.35, bz);
        K.box('metal', IRON, 0.12, 0.04, 0.88, wx - sd * 0.08, 4.35, bz);
      });
    });

    // Hanging wrought-iron ring chandeliers with green & amber alchemical candles
    [-3.8, 2.2].forEach(function (cz) {
      K.cyl('metal', IRON, 0.025, 0.025, 1.65, 8, 0, 5.25, cz);
      K.geo('metal', IRON, new T.TorusGeometry(1.15, 0.045, 8, 28), 0, 4.42, cz, PI / 2);
      for (var ci = 0; ci < 8; ci++) {
        var ca = (ci / 8) * PI * 2, cx = Math.cos(ca) * 1.15, czz = cz + Math.sin(ca) * 1.15;
        K.cyl('satin', 0xede5d0, 0.035, 0.04, 0.24, 8, cx, 4.58, czz);
        K.sph('glow', ci % 2 ? 0xffcf78 : 0x74f2b8, 0.075, cx, 4.74, czz, 0.8, 1.4, 0.8);
      }
    });

    // 3. Floor-to-Ceiling Apothecary Specimen Shelves Packed with Glowing Pickled Jars!
    var jarColors = [0x2ee68a, 0x9b5de5, 0xf4a226, 0x38bdf8, 0xe63946, 0xa8e638, 0xf2cc8f, 0x4cc9f0];
    [-4.0, 0.0, 4.0].forEach(function (sz) {
      [-1, 1].forEach(function (sd) {
        var sx = sd * (R.halfX - 0.36);
        // Open apothecary frame: back board + left/right upright stiles + 5 shelves (front is open to reveal all glowing jars!)
        K.box('satin', OAK, 0.08, 3.25, 2.85, sx + sd * 0.24, 1.625, sz);
        [-1.38, 1.38].forEach(function (dz) { K.box('satin', OAK, 0.56, 3.25, 0.1, sx, 1.625, sz + dz); });
        K.box('satin', OAK_TOP, 0.64, 0.12, 2.94, sx, 3.26, sz);
        for (var sh = 0; sh < 5; sh++) {
          var sy = 0.34 + sh * 0.62;
          K.box('satin', OAK_TOP, 0.56, 0.055, 2.84, sx, sy, sz);
          for (var ji = 0; ji < 7; ji++) {
            var jz = sz - 1.18 + ji * 0.39 + (r() - 0.5) * 0.05;
            var jh = 0.24 + r() * 0.22, jr = 0.068 + r() * 0.042;
            var jCol = jarColors[Math.floor(r() * jarColors.length)];
            var jx = sx - sd * 0.06;
            if (r() < 0.35) {
              K.sph('glow', jCol, jr * 1.25, jx, sy + 0.04 + jr * 1.2, jz);
              K.cyl('satin', OAK, jr * 0.55, jr * 0.6, 0.08, 10, jx, sy + 0.06 + jr * 2.35, jz);
            } else {
              K.cyl('glow', jCol, jr, jr * 0.92, jh, 12, jx, sy + 0.03 + jh / 2, jz);
              K.cyl('metal', BRASS, jr * 0.72, jr * 0.72, 0.06, 10, jx, sy + 0.05 + jh, jz);
            }
          }
        }
      });
    });

    // 4. North Wall: Raised Master's Dais, Chalkboard, Coiled Alembic Distillery, Skeletons & Hanging Serpent Spine!
    K.box('matte', STONE_DARK, 7.6, 0.26, 2.8, 0, 0.13, -8.2);
    K.box('satin', OAK, 4.2, 0.96, 1.15, 0, 0.74, -7.8);
    K.box('satin', OAK_TOP, 4.4, 0.08, 1.3, 0, 1.25, -7.8);
    // Open leather potion grimoire + coiled copper/glass alembic retort + horned skull on Master's desk
    K.box('satin', 0x5c221c, 0.68, 0.05, 0.48, -1.15, 1.32, -7.75, 0.12, 0.18, 0);
    K.box('matte', 0xf3ead2, 0.62, 0.06, 0.42, -1.15, 1.35, -7.75, 0.12, 0.18, 0);
    K.cyl('metal', COPPER, 0.22, 0.28, 0.38, 16, 1.25, 1.48, -7.75);
    K.sph('glow', 0x4df5a8, 0.2, 1.25, 1.74, -7.75);
    // Spiral copper condenser coil connecting retort to receiver flask!
    for (var sc2 = 0; sc2 < 5; sc2++) {
      K.geo('metal', COPPER, new T.TorusGeometry(0.11, 0.018, 6, 16), 1.68, 1.52 + sc2 * 0.07, -7.75, PI / 2);
    }
    K.sph('glow', 0x38bdf8, 0.14, 1.68, 1.38, -7.75);
    // Alchemical bleached horned beast skull on left of Master's desk
    K.sph('matte', 0xded6c2, 0.16, -1.82, 1.43, -7.75, 0.85, 0.95, 1.2);
    [-1, 1].forEach(function (hs) {
      K.geo('matte', 0xc9be9f, new T.ConeGeometry(0.04, 0.28, 8), -1.82 + hs * 0.18, 1.56, -7.78, -0.35, 0, -hs * 0.65);
    });

    // Suspended 9-meter Ancient Sea-Serpent / Dragon Skeleton Spine hanging beneath the rib vault!
    var BONE = 0xd6ccb6;
    for (var vi = 0; vi < 18; vi++) {
      var vz = -4.8 + vi * 0.52, vy = 4.92 + Math.sin(vi * 0.42) * 0.18;
      K.cyl('matte', BONE, 0.09, 0.09, 0.22, 8, 0, vy, vz, PI / 2, 0, 0);
      if (vi > 1 && vi < 15) {
        var ribScale = Math.sin(((vi - 1) / 14) * PI);
        [-1, 1].forEach(function (rs) {
          K.geo('matte', BONE, new T.TorusGeometry(0.42 * ribScale + 0.12, 0.024, 6, 12, PI * 0.82), rs * 0.06, vy - 0.12, vz, 0, PI / 2, rs > 0 ? -0.4 : PI + 0.4);
        });
      }
      if (vi === 3 || vi === 13) K.cyl('metal', IRON, 0.012, 0.012, 1.35, 5, 0, vy + 0.68, vz);
    }
    // Dragon skull at front (-5.4) of suspended skeleton
    K.box('matte', BONE, 0.36, 0.26, 0.68, 0, 4.94, -5.35, 0.18, 0, 0);

    // Framed Slate Chalkboard on North Wall
    K.box('satin', OAK, 6.2, 2.55, 0.12, 0, 2.85, R.minZ + 0.08);
    var boardMesh = new T.Mesh(new T.PlaneGeometry(5.85, 2.25), new T.MeshBasicMaterial({ map: chalkboardTex(T, opts.boardTitle) }));
    boardMesh.position.set(0, 2.85, R.minZ + 0.15);
    dungeon.add(boardMesh);

    // 5. South Wall: Gothic Iron-Studded Archway Door back up to the Grand Staircase!
    K.box('matte', STONE_DARK, 2.8, 3.2, 0.36, 0, 1.6, R.maxZ - 0.18);
    K.box('satin', OAK, 2.0, 2.75, 0.16, 0, 1.38, R.maxZ - 0.28);
    [0.55, 1.45, 2.25].forEach(function (dy) { K.box('metal', IRON, 1.96, 0.1, 0.04, 0, dy, R.maxZ - 0.37); });
    K.geo('metal', BRASS, new T.TorusGeometry(0.14, 0.025, 8, 16), -0.68, 1.28, R.maxZ - 0.39);
    var doorSign = new T.Mesh(new T.PlaneGeometry(1.8, 0.34), new T.MeshBasicMaterial({
      map: canvasTex(T, 512, 96, function (x) {
        x.fillStyle = '#1e1610'; x.fillRect(0, 0, 512, 96);
        x.strokeStyle = '#c8a24e'; x.lineWidth = 6; x.strokeRect(4, 4, 504, 88);
        x.fillStyle = '#f4dfb0'; x.font = '600 40px "Songti SC", Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText('↑ 返回魔法阶梯塔', 256, 50);
      })
    }));
    doorSign.position.set(0, 3.18, R.maxZ - 0.38);
    doorSign.rotation.y = PI;
    dungeon.add(doorSign);
    var doorHit = new T.Mesh(new T.BoxGeometry(2.4, 3.0, 0.8), new T.MeshBasicMaterial({ visible: false }));
    doorHit.position.set(0, 1.5, R.maxZ - 0.3);
    doorHit.userData = { exitStairs: true };
    dungeon.add(doorHit);

    // 6. Six Heavy Oak Brewing Tables, Cast-Iron Cauldrons, Hearth Coals, Reagent Phials & Rising Bubbles!
    var cauldrons = [], picks = [doorHit];
    var gt = glowTex(T);

    PL.CAULDRONS.forEach(function (st, idx) {
      var rec = recipes[idx];
      var tx = st.x, tz = st.z;

      // Heavy dungeon oak table + trestle legs
      K.box('satin', OAK_TOP, 2.75, 0.1, 1.48, tx, 0.88, tz);
      [[-1.15, -0.56], [1.15, -0.56], [-1.15, 0.56], [1.15, 0.56]].forEach(function (lg) {
        K.box('satin', OAK, 0.16, 0.86, 0.16, tx + lg[0], 0.43, tz + lg[1]);
      });
      K.box('satin', OAK, 2.3, 0.1, 0.12, tx, 0.26, tz);

      // Brazier fire ring & glowing coals under the cauldron
      K.cyl('metal', IRON, 0.42, 0.48, 0.12, 18, tx, 0.98, tz);
      K.cyl('glow', 0xff6b24, 0.34, 0.34, 0.05, 16, tx, 1.05, tz);

      // Sculpted Cast-Iron Belly Cauldron (lathe profile) + Brass Handles
      var cPts = [[0, 0.0], [0.28, 0.0], [0.48, 0.14], [0.52, 0.34], [0.42, 0.52], [0.49, 0.58], [0.45, 0.61], [0.38, 0.53]];
      var cGeo = new T.LatheGeometry(cPts.map(function (p) { return new T.Vector2(p[0], p[1]); }), 28);
      cGeo.computeVertexNormals();
      K.geo('metal', IRON, cGeo, tx, 1.06, tz);
      [-1, 1].forEach(function (sd) {
        K.geo('metal', BRASS, new T.TorusGeometry(0.09, 0.018, 6, 14), tx + sd * 0.48, 1.42, tz, 0, PI / 2, 0);
      });

      // Props on each table: brass scales, mortar & pestle, 4 colorful reagent phials, open recipe parchment
      K.cyl('metal', BRASS, 0.02, 0.09, 0.34, 10, tx - 0.92, 1.1, tz - 0.32);
      K.box('metal', BRASS, 0.36, 0.02, 0.02, tx - 0.92, 1.26, tz - 0.32);
      K.cyl('matte', 0xd8d0c0, 0.13, 0.09, 0.15, 12, tx - 0.88, 1.0, tz + 0.32);
      for (var pi = 0; pi < 4; pi++) {
        var pc = jarColors[(idx * 2 + pi) % jarColors.length];
        K.cyl('glow', pc, 0.055, 0.075, 0.22, 12, tx + 0.72 + (pi % 2) * 0.24, 1.04, tz - 0.34 + Math.floor(pi / 2) * 0.26);
        K.cyl('satin', OAK, 0.032, 0.036, 0.06, 8, tx + 0.72 + (pi % 2) * 0.24, 1.18, tz - 0.34 + Math.floor(pi / 2) * 0.26);
      }
      // Engraved brass station plaque on the side facing the central aisle!
      var aisleSign = st.x < 0 ? 1 : -1;
      var plaque = new T.Mesh(new T.PlaneGeometry(1.15, 0.24), new T.MeshBasicMaterial({
        map: canvasTex(T, 384, 80, function (x) {
          x.fillStyle = '#201810'; x.fillRect(0, 0, 384, 80);
          x.strokeStyle = '#c8a24e'; x.lineWidth = 4; x.strokeRect(3, 3, 378, 74);
          x.fillStyle = '#f5dfb2'; x.font = '600 30px "Songti SC", Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
          x.fillText(st.station + ' · ' + rec.name, 192, 42);
        })
      }));
      plaque.position.set(tx + aisleSign * 1.385, 0.72, tz);
      plaque.rotation.y = aisleSign > 0 ? PI / 2 : -PI / 2;
      dungeon.add(plaque);

      // Dynamic Simmering Liquid Surface + PointLight + Rising Bubbles!
      var liqMat = new T.MeshStandardMaterial({
        color: 0x3b4d48, emissive: 0x162923, emissiveIntensity: 0.65, roughness: 0.16, metalness: 0.1
      });
      var liq = new T.Mesh(new T.CircleGeometry(0.41, 28), liqMat);
      liq.rotation.x = -PI / 2;
      liq.position.set(tx, 1.56, tz);
      dungeon.add(liq);

      var glowLight = new T.PointLight(0x4df5a8, 0.55, 5.8, 1.6);
      glowLight.position.set(tx, 1.85, tz);
      scene.add(glowLight);

      var bPos = new Float32Array(18 * 3), bSeed = [];
      for (var bi = 0; bi < 18; bi++) {
        var ba = r() * PI * 2, br = Math.sqrt(r()) * 0.32;
        bSeed.push({ dx: Math.cos(ba) * br, dz: Math.sin(ba) * br, ph: r() * 6.28, sp: 0.45 + r() * 0.65 });
      }
      var bGeo = new T.BufferGeometry();
      bGeo.setAttribute('position', new T.BufferAttribute(bPos, 3));
      var bMat = new T.PointsMaterial({ map: gt, size: 0.18, transparent: true, opacity: 0.78, blending: T.AdditiveBlending, depthWrite: false, color: 0x9efcf2, fog: false });
      var bubbles = new T.Points(bGeo, bMat);
      bubbles.frustumCulled = false;
      dungeon.add(bubbles);

      var hit = new T.Mesh(new T.CylinderGeometry(0.72, 0.72, 1.3, 12), new T.MeshBasicMaterial({ visible: false }));
      hit.position.set(tx, 1.35, tz);
      hit.userData = { cauldron: st.id };
      dungeon.add(hit);
      picks.push(hit);

      cauldrons.push({
        id: st.id, station: st.station, x: tx, z: tz, recipe: rec,
        liq: liq, light: glowLight, bubbles: bubbles, bSeed: bSeed,
        standX: tx + aisleSign * 2.15, standZ: tz
      });
    });

    K.finish(dungeon);

    // 7. Sub-Lake Rippling Emerald Caustics & Drifting Dungeon Floor Mist!
    var causticTex = canvasTex(T, 256, 256, function (x) {
      x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256);
      var cr2 = PL.rng(55);
      for (var k2 = 0; k2 < 28; k2++) {
        var cx4 = cr2() * 256, cy4 = cr2() * 256, rr4 = 18 + cr2() * 34;
        var g4 = x.createRadialGradient(cx4, cy4, rr4 * 0.45, cx4, cy4, rr4);
        g4.addColorStop(0, 'rgba(30,190,145,0)');
        g4.addColorStop(0.7, 'rgba(65,245,190,0.34)');
        g4.addColorStop(1, 'rgba(30,190,145,0)');
        x.fillStyle = g4; x.beginPath(); x.arc(cx4, cy4, rr4, 0, PI * 2); x.fill();
      }
    }, [3, 4]);
    var caustics = new T.Mesh(new T.PlaneGeometry(W - 1.2, L - 1.2), new T.MeshBasicMaterial({
      map: causticTex, transparent: true, opacity: 0.24, blending: T.AdditiveBlending, depthWrite: false, fog: true
    }));
    caustics.rotation.x = -PI / 2;
    caustics.position.y = 0.025;
    dungeon.add(caustics);

    return { dungeon: dungeon, cauldrons: cauldrons, picks: picks, doorHit: doorHit, caustics: caustics };
  }

  root.MagicPotionsBuild = { build: build };
})(window);
