/* Minest · 空军一号总统办公区 — the cabin builder.
   Builds the forward main deck of a VC-25A: the curved 747 sidewalls with real window pitch, bezels, shades and wells;
   the President's office (desk, chair, seal on the forward bulkhead, sofa under the windows, media wall with the
   Washington / local clocks and the moving map), the conference / dining room (eight-seat table, screen on the aft
   bulkhead), the port-side corridor with the closed doors to the suite and the aft cabins, the starboard wing and
   engines 3 and 4 outside, and the sky at 39,000 ft. Static geometry is merged by surface: a few dozen draw calls. */
(function (root) {
  'use strict';
  var PL = root.AF1Plan, PI = Math.PI, C = PL.CABIN, F = PL.FURN;

  var COL = {
    fabric: 0xdccfb7, kick: 0x8f7e66, ceiling: 0xf2ede3, wood: 0x9c7457, woodDark: 0x553623, trim: 0x6e4a30,
    leather: 0x9c7048, leatherDark: 0x7a5434, sofa: 0xcdb898, bezel: 0xebe5d8, brass: 0xc9a457, chrome: 0xd0d4d8,
    phone: 0xd9d2c2, black: 0x17181b, white: 0xf5f3ee
  };

  function canvasTex(T, w, h, draw, rep) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    draw(cv.getContext('2d'), w, h);
    var t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
    t.userData = { canvas: cv };
    return t;
  }

  // ---------- Surface textures (grey-ish so the vertex colour tints them) ----------
  function woodTex(T) {
    return canvasTex(T, 512, 512, function (c) {
      var r = PL.rng(7);
      c.fillStyle = '#e6e0d8'; c.fillRect(0, 0, 512, 512);
      for (var i = 0; i < 260; i++) {
        var y = r() * 512, a = 0.015 + r() * 0.045, wv = 1 + r() * 3, amp = 2 + r() * 10, ph = r() * 6;
        c.strokeStyle = 'rgba(70,40,20,' + a + ')'; c.lineWidth = wv;
        c.beginPath();
        for (var x = 0; x <= 512; x += 16) c.lineTo(x, y + Math.sin(x / 70 + ph) * amp);
        c.stroke();
      }
      for (var k = 0; k < 7; k++) { // a little flame figure, as in a cherry veneer
        var cx = r() * 512, cy = r() * 512;
        c.strokeStyle = 'rgba(80,45,20,.035)'; c.lineWidth = 2;
        for (var e = 0; e < 6; e++) { c.beginPath(); c.ellipse(cx, cy, 30 + e * 9, 6 + e * 3, 0, 0, PI * 2); c.stroke(); }
      }
    }, [1, 1]);
  }
  function noiseTex(T, base, spread, n, seed, size) {
    return canvasTex(T, size || 256, size || 256, function (c, w, h) {
      var r = PL.rng(seed);
      c.fillStyle = base; c.fillRect(0, 0, w, h);
      for (var i = 0; i < n; i++) {
        var v = Math.round(255 - r() * spread);
        c.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',.5)';
        c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
      }
    }, [1, 1]);
  }
  function carpetTex(T) {
    return canvasTex(T, 512, 512, function (c) {
      var r = PL.rng(11);
      c.fillStyle = '#1f2c4d'; c.fillRect(0, 0, 512, 512);
      for (var i = 0; i < 9000; i++) {
        var v = r(); c.fillStyle = v < 0.5 ? 'rgba(10,18,40,.35)' : 'rgba(60,80,120,.25)';
        c.fillRect(r() * 512, r() * 512, 2, 2);
      }
      c.strokeStyle = 'rgba(196,164,96,.55)'; c.lineWidth = 2;
      for (var y = 0; y < 512; y += 128) for (var x = 0; x < 512; x += 128) {
        c.beginPath(); c.moveTo(x + 64, y + 44); c.lineTo(x + 84, y + 64); c.lineTo(x + 64, y + 84); c.lineTo(x + 44, y + 64); c.closePath(); c.stroke();
        c.fillStyle = 'rgba(196,164,96,.45)'; c.beginPath(); c.arc(x, y, 3, 0, PI * 2); c.fill();
      }
    }, [5, 8]);
  }

  // ---------- The presidential seal, drawn by code ----------
  function drawSeal(c, cx, cy, R) {
    c.save();
    c.fillStyle = '#d8b867'; c.beginPath(); c.arc(cx, cy, R, 0, PI * 2); c.fill();
    c.fillStyle = '#f4f1e8'; c.beginPath(); c.arc(cx, cy, R * 0.955, 0, PI * 2); c.fill();
    c.fillStyle = '#d8b867'; c.beginPath(); c.arc(cx, cy, R * 0.76, 0, PI * 2); c.fill();
    c.fillStyle = '#152a5e'; c.beginPath(); c.arc(cx, cy, R * 0.735, 0, PI * 2); c.fill();
    // Ring text
    var txt = 'SEAL OF THE PRESIDENT OF THE UNITED STATES', n = txt.length, span = PI * 1.72;
    c.fillStyle = '#152a5e'; c.font = '700 ' + Math.round(R * 0.13) + 'px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (var i = 0; i < n; i++) {
      var a = -PI / 2 - span / 2 + (i + 0.5) * span / n;
      c.save(); c.translate(cx + Math.cos(a) * R * 0.855, cy + Math.sin(a) * R * 0.855); c.rotate(a + PI / 2); c.fillText(txt[i], 0, 0); c.restore();
    }
    c.fillText('★', cx, cy + R * 0.855);
    // Fifty stars
    function star(x, y, s, col) {
      c.fillStyle = col; c.beginPath();
      for (var k = 0; k < 10; k++) { var rr = k % 2 ? s * 0.42 : s, aa = -PI / 2 + k * PI / 5; c.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr); }
      c.closePath(); c.fill();
    }
    for (var s = 0; s < 50; s++) { var sa = -PI / 2 + s * PI * 2 / 50; star(cx + Math.cos(sa) * R * 0.66, cy + Math.sin(sa) * R * 0.66, R * 0.032, '#ffffff'); }
    // Glory: rays and a cloud arc with 13 stars above the eagle
    c.strokeStyle = 'rgba(232,200,110,.55)'; c.lineWidth = R * 0.006;
    for (var g = 0; g < 32; g++) { var ga = -PI + g * PI / 31; c.beginPath(); c.moveTo(cx + Math.cos(ga) * R * 0.2, cy - R * 0.2 + Math.sin(ga) * R * 0.2 * 0.6); c.lineTo(cx + Math.cos(ga) * R * 0.5, cy - R * 0.2 + Math.sin(ga) * R * 0.4); c.stroke(); }
    c.strokeStyle = '#f2f2f2'; c.lineWidth = R * 0.025;
    c.beginPath(); c.arc(cx, cy - R * 0.08, R * 0.48, PI * 1.18, PI * 1.82); c.stroke();
    for (var t = 0; t < 13; t++) { var ta = PI * 1.2 + t * PI * 0.6 / 12; star(cx + Math.cos(ta) * R * 0.42, cy - R * 0.08 + Math.sin(ta) * R * 0.42, R * 0.026, '#ffffff'); }
    // Wings
    var BR = '#6b4423', BRL = '#8a5a30';
    [-1, 1].forEach(function (sd) {
      for (var f = 0; f < 9; f++) {
        var fa = -PI / 2 + sd * (0.25 + f * 0.15);
        c.fillStyle = f % 2 ? BR : BRL;
        c.beginPath(); c.moveTo(cx + sd * R * 0.06, cy + R * 0.02);
        c.lineTo(cx + Math.cos(fa) * R * 0.5 + sd * R * 0.04, cy + R * 0.02 + Math.sin(fa) * R * 0.42);
        c.lineTo(cx + Math.cos(fa + sd * 0.12) * R * 0.46 + sd * R * 0.04, cy + R * 0.06 + Math.sin(fa + sd * 0.12) * R * 0.4);
        c.closePath(); c.fill();
      }
    });
    // Tail, talons, olive branch (eagle's right = viewer's left), arrows (viewer's right)
    c.fillStyle = '#f0ece0'; c.beginPath(); c.moveTo(cx - R * 0.08, cy + R * 0.28); c.lineTo(cx + R * 0.08, cy + R * 0.28); c.lineTo(cx + R * 0.12, cy + R * 0.42); c.lineTo(cx - R * 0.12, cy + R * 0.42); c.closePath(); c.fill();
    c.strokeStyle = '#4f7a2a'; c.lineWidth = R * 0.018;
    c.beginPath(); c.moveTo(cx - R * 0.14, cy + R * 0.26); c.quadraticCurveTo(cx - R * 0.3, cy + R * 0.32, cx - R * 0.4, cy + R * 0.2); c.stroke();
    c.fillStyle = '#5f9233';
    for (var l = 0; l < 7; l++) { var lx = cx - R * (0.17 + l * 0.035), ly = cy + R * (0.29 - l * 0.012); c.beginPath(); c.ellipse(lx, ly + (l % 2 ? -1 : 1) * R * 0.025, R * 0.03, R * 0.013, l % 2 ? -0.6 : 0.6, 0, PI * 2); c.fill(); }
    c.strokeStyle = '#d9d2bc'; c.lineWidth = R * 0.011;
    for (var ar = 0; ar < 13; ar++) { var aa2 = -0.2 + ar * 0.05; c.beginPath(); c.moveTo(cx + R * 0.13, cy + R * 0.27); c.lineTo(cx + R * 0.13 + Math.cos(aa2) * R * 0.28, cy + R * 0.27 + Math.sin(aa2) * R * 0.1 - R * 0.06); c.stroke(); }
    // Shield on the breast
    c.fillStyle = '#ffffff';
    c.beginPath(); c.moveTo(cx - R * 0.12, cy - R * 0.05); c.lineTo(cx + R * 0.12, cy - R * 0.05); c.lineTo(cx + R * 0.12, cy + R * 0.12); c.quadraticCurveTo(cx, cy + R * 0.3, cx - R * 0.12, cy + R * 0.12); c.closePath(); c.fill();
    c.save(); c.clip();
    c.fillStyle = '#b22234'; for (var sp = 0; sp < 7; sp++) c.fillRect(cx - R * 0.12 + sp * R * 0.0343 * 1.0, cy, R * 0.0172, R * 0.3);
    c.fillStyle = '#152a5e'; c.fillRect(cx - R * 0.12, cy - R * 0.05, R * 0.24, R * 0.07);
    c.restore();
    // Head turned toward the olive branch, beak, scroll
    c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(cx - R * 0.03, cy - R * 0.11, R * 0.065, R * 0.06, 0, 0, PI * 2); c.fill();
    c.fillStyle = '#e0a526'; c.beginPath(); c.moveTo(cx - R * 0.085, cy - R * 0.12); c.lineTo(cx - R * 0.135, cy - R * 0.1); c.lineTo(cx - R * 0.085, cy - R * 0.085); c.closePath(); c.fill();
    c.fillStyle = '#f4f1e8'; c.beginPath(); c.moveTo(cx - R * 0.3, cy - R * 0.24); c.quadraticCurveTo(cx, cy - R * 0.32, cx + R * 0.3, cy - R * 0.24); c.lineTo(cx + R * 0.3, cy - R * 0.19); c.quadraticCurveTo(cx, cy - R * 0.27, cx - R * 0.3, cy - R * 0.19); c.closePath(); c.fill();
    c.fillStyle = '#152a5e'; c.font = '700 ' + Math.round(R * 0.042) + 'px Georgia, serif'; c.fillText('E PLURIBUS UNUM', cx, cy - R * 0.235);
    c.restore();
  }
  function sealTex(T, px) {
    return canvasTex(T, px || 1024, px || 1024, function (c, w) { drawSeal(c, w / 2, w / 2, w * 0.49); });
  }

  function skyTex(T) {
    return canvasTex(T, 16, 1024, function (c, w, h) {
      var g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0.0, '#0f3d8a'); g.addColorStop(0.32, '#2b6cc2'); g.addColorStop(0.47, '#9cc6ea');
      g.addColorStop(0.5, '#e3eef7'); g.addColorStop(0.56, '#eef2f5'); g.addColorStop(1.0, '#f4f6f8');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    });
  }
  function cloudTex(T, seed, n, alpha) {
    return canvasTex(T, 1024, 1024, function (c, w, h) {
      var r = PL.rng(seed);
      c.clearRect(0, 0, w, h);
      for (var i = 0; i < n; i++) {
        var x = r() * w, y = r() * h, rr = 20 + r() * 90;
        for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) { // tile seamlessly
          var gx = x + dx * w, gy = y + dy * h;
          if (gx < -rr || gx > w + rr || gy < -rr || gy > h + rr) continue;
          var g = c.createRadialGradient(gx, gy, 0, gx, gy, rr);
          g.addColorStop(0, 'rgba(255,255,255,' + alpha + ')'); g.addColorStop(0.6, 'rgba(244,247,250,' + alpha * 0.55 + ')'); g.addColorStop(1, 'rgba(240,244,248,0)');
          c.fillStyle = g; c.beginPath(); c.arc(gx, gy, rr, 0, PI * 2); c.fill();
        }
      }
    }, [1, 1]);
  }
  function softRectTex(T) {
    return canvasTex(T, 128, 128, function (c) {
      var img = c.createImageData(128, 128);
      for (var y = 0; y < 128; y++) for (var x = 0; x < 128; x++) {
        var dx = Math.max(0, Math.abs(x - 63.5) - 38) / 26, dy = Math.max(0, Math.abs(y - 63.5) - 44) / 20;
        var v = Math.max(0, 1 - Math.hypot(dx, dy)); v = v * v * (3 - 2 * v);
        var i = (y * 128 + x) * 4; img.data[i] = 255; img.data[i + 1] = 244; img.data[i + 2] = 222; img.data[i + 3] = Math.round(v * 255);
      }
      c.putImageData(img, 0, 0);
    });
  }
  function labelTex(T, w, h, bg, fg, border, lines, font) {
    return canvasTex(T, w, h, function (c) {
      c.fillStyle = bg; c.fillRect(0, 0, w, h);
      if (border) { c.strokeStyle = border; c.lineWidth = Math.max(3, h * 0.05); c.strokeRect(c.lineWidth, c.lineWidth, w - c.lineWidth * 2, h - c.lineWidth * 2); }
      c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
      lines.forEach(function (ln, i) {
        c.font = (ln[1] || font || '600 40px Georgia, serif');
        c.fillText(ln[0], w / 2, h * (i + 1) / (lines.length + 1));
      });
    });
  }
  function paintingTex(T, kind) {
    return canvasTex(T, 512, 384, function (c, w, h) {
      var r = PL.rng(kind * 31 + 5), g;
      if (kind === 0) { // the Capitol at dusk
        g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2c3e6b'); g.addColorStop(0.6, '#e0936a'); g.addColorStop(1, '#f2c48c'); c.fillStyle = g; c.fillRect(0, 0, w, h);
        c.fillStyle = '#efe4d2'; c.fillRect(120, 250, 272, 70); c.fillRect(200, 200, 112, 50);
        c.beginPath(); c.ellipse(256, 200, 58, 62, 0, PI, 0); c.fill(); c.fillRect(250, 120, 12, 22);
        for (var p = 0; p < 13; p++) { c.fillStyle = '#cbbfa9'; c.fillRect(130 + p * 20, 262, 6, 58); }
        c.fillStyle = '#3a5a3a'; c.fillRect(0, 320, w, 64);
      } else if (kind === 1) { // Rocky Mountains
        g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7fb1dd'); g.addColorStop(1, '#dbe9f2'); c.fillStyle = g; c.fillRect(0, 0, w, h);
        [['#6c7f99', 210], ['#4d5d74', 250]].forEach(function (L) {
          c.fillStyle = L[0]; c.beginPath(); c.moveTo(0, h);
          for (var x = 0; x <= w; x += 32) c.lineTo(x, L[1] - Math.abs(Math.sin(x / 70 + L[1])) * 110 - r() * 20);
          c.lineTo(w, h); c.fill();
        });
        c.fillStyle = '#2f5135'; c.fillRect(0, 320, w, 64);
      } else if (kind === 2) { // Atlantic coast lighthouse
        g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9cc3e4'); g.addColorStop(0.55, '#d8e8f2'); g.addColorStop(0.56, '#2f6a8f'); g.addColorStop(1, '#1d4864'); c.fillStyle = g; c.fillRect(0, 0, w, h);
        c.fillStyle = '#7b6a4c'; c.beginPath(); c.moveTo(300, 384); c.lineTo(340, 230); c.lineTo(512, 220); c.lineTo(512, 384); c.fill();
        c.fillStyle = '#f2efe6'; c.fillRect(392, 110, 30, 120); c.fillStyle = '#b22234'; c.fillRect(392, 150, 30, 18); c.fillRect(392, 190, 30, 18);
        c.fillStyle = '#333'; c.fillRect(388, 96, 38, 16);
      } else { // prairie with a red barn
        g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#a9cbe8'); g.addColorStop(0.6, '#e9eef0'); c.fillStyle = g; c.fillRect(0, 0, w, h);
        c.fillStyle = '#c9a64f'; c.fillRect(0, 240, w, 144);
        c.fillStyle = '#8c2a22'; c.fillRect(300, 190, 90, 70); c.beginPath(); c.moveTo(292, 192); c.lineTo(345, 150); c.lineTo(398, 192); c.fill();
        c.strokeStyle = 'rgba(120,90,30,.4)'; for (var k = 0; k < 40; k++) { c.beginPath(); c.moveTo(r() * w, 250 + r() * 130); c.lineTo(r() * w, 384); c.stroke(); }
      }
      // brush texture
      for (var s = 0; s < 1800; s++) { c.fillStyle = 'rgba(255,255,255,' + r() * 0.05 + ')'; c.fillRect(r() * w, r() * h, 3, 1); }
    });
  }

  // ---------- Merge kit (by surface; vertex colours tint the textures) ----------
  function Kit(T, mats) {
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
        var b = B[cls] || (B[cls] = { p: [], n: [], c: [], u: [] }), P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv && g.attributes.uv.array, i;
        c.set(col); if (c.convertSRGBToLinear) c.convertSRGBToLinear();
        for (i = 0; i < P.length; i++) { b.p.push(P[i]); b.n.push(N[i]); }
        for (i = 0; i < P.length / 3; i++) { b.c.push(c.r, c.g, c.b); b.u.push(U ? U[i * 2] : 0, U ? U[i * 2 + 1] : 0); }
      },
      tri: function (cls, col, pts, nrm, uvs) { // raw triangles in the current frame
        var g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
        g.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3));
        g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
        K.geo(cls, col, g);
      },
      box: function (cls, col, w, h, d, x, y, z, rx, ry, rz) { K.geo(cls, col, new T.BoxGeometry(w, h, d), x, y, z, rx, ry, rz); },
      cyl: function (cls, col, rt, rb, h, seg, x, y, z, rx, ry, rz) { K.geo(cls, col, new T.CylinderGeometry(rt, rb, h, seg || 14), x, y, z, rx, ry, rz); },
      sph: function (cls, col, r, x, y, z, sx, sy, sz) { K.geo(cls, col, new T.SphereGeometry(r, 14, 10), x, y, z, 0, 0, 0, sx, sy, sz); },
      push: function (x, y, z, ry) { st.push(new T.Matrix4().multiplyMatrices(st[st.length - 1], M(x, y, z, 0, ry || 0, 0))); },
      pop: function () { st.pop(); },
      finish: function (group) {
        Object.keys(B).forEach(function (cls) {
          var b = B[cls], g = new T.BufferGeometry();
          g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3));
          g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3));
          g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3));
          g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2));
          var o = new T.Mesh(g, mats[cls]); o.name = 'af1-' + cls;
          if (cls === 'glass') o.renderOrder = 2;
          group.add(o);
        });
        B = {};
      }
    };
    return K;
  }

  function roundRect(T, w, h, r) {
    var s = new T.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  function roundPath(T, w, h, r) {
    var s = new T.Path(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  // ---------- Furniture ----------
  // Executive swivel chair; local front is +z (the sitter looks toward +z).
  function execChair(K, T, x, z, ry, tall) {
    var L = COL.leather, LD = COL.leatherDark, CH = COL.chrome;
    K.push(x, 0, z, ry);
    for (var i = 0; i < 5; i++) {
      var a = i * PI * 2 / 5;
      K.box('metal', CH, 0.05, 0.04, 0.33, Math.sin(a) * 0.15, 0.07, Math.cos(a) * 0.15, 0, a, 0);
      K.sph('satin', COL.black, 0.03, Math.sin(a) * 0.31, 0.03, Math.cos(a) * 0.31);
    }
    K.cyl('metal', CH, 0.03, 0.035, 0.3, 10, 0, 0.24, 0);
    K.box('satin', COL.black, 0.32, 0.05, 0.3, 0, 0.4, 0);
    K.geo('leather', L, new T.BoxGeometry(0.56, 0.11, 0.54, 3, 1, 3), 0, 0.48, 0.02);
    K.geo('leather', LD, new T.CylinderGeometry(0.055, 0.055, 0.56, 12), 0, 0.53, 0.29, 0, 0, PI / 2); // waterfall front edge
    var bh = tall ? 0.78 : 0.62;
    K.geo('leather', L, new T.BoxGeometry(0.54, bh, 0.1, 3, 4, 1), 0, 0.55 + bh / 2, -0.25, -0.1, 0, 0);
    K.geo('leather', L, new T.CylinderGeometry(0.07, 0.07, 0.52, 14), 0, 0.55 + bh + 0.01, -0.3, 0, 0, PI / 2);
    [-1, 1].forEach(function (sd) {
      K.box('leather', LD, 0.08, 0.05, 0.4, sd * 0.31, 0.72, -0.01);
      K.box('metal', CH, 0.03, 0.2, 0.03, sd * 0.31, 0.6, 0.12);
      K.box('metal', CH, 0.03, 0.2, 0.03, sd * 0.31, 0.6, -0.16);
    });
    K.pop();
  }

  function build(T, scene, outScene, opts) {
    opts = opts || {};
    var wood = woodTex(T), fabric = noiseTex(T, '#f2f2f2', 46, 5200, 3), leather = noiseTex(T, '#f6f6f6', 60, 2600, 5);
    fabric.repeat.set(3, 3); leather.repeat.set(2, 2); fabric.wrapS = fabric.wrapT = leather.wrapS = leather.wrapT = T.RepeatWrapping;
    var mats = {
      wood: new T.MeshStandardMaterial({ map: wood, roughness: 0.36, metalness: 0.0, vertexColors: true }),
      fabric: new T.MeshStandardMaterial({ map: fabric, roughness: 0.96, vertexColors: true }),
      leather: new T.MeshStandardMaterial({ map: leather, roughness: 0.52, vertexColors: true }),
      matte: new T.MeshStandardMaterial({ roughness: 0.9, vertexColors: true }),
      satin: new T.MeshStandardMaterial({ roughness: 0.5, vertexColors: true }),
      gloss: new T.MeshStandardMaterial({ roughness: 0.12, metalness: 0.1, vertexColors: true }),
      metal: new T.MeshStandardMaterial({ roughness: 0.28, metalness: 0.9, vertexColors: true }),
      glow: new T.MeshBasicMaterial({ vertexColors: true }),
      glass: new T.MeshStandardMaterial({ roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.12, depthWrite: false, vertexColors: true }),
      skin: new T.MeshStandardMaterial({ roughness: 0.45, metalness: 0.35, vertexColors: true, side: T.DoubleSide })
    };
    var K = Kit(T, mats), cabin = new T.Group(); scene.add(cabin);
    var rnd = PL.rng(20261201), picks = [];
    var WINS = PL.windows(), WB = PL.WIN_BAND, PROF = PL.PROFILE, WIN = PL.WIN;
    var X_IN = PROF[WB[0]][0]; // 3.00: the sidewall at window height

    // ---------- 1. Carpet & ceiling ----------
    var floor = new T.Mesh(new T.PlaneGeometry(5.7, C.aft - C.fwd), new T.MeshStandardMaterial({ map: carpetTex(T), roughness: 0.98 }));
    floor.rotation.x = -PI / 2; floor.position.set(0, 0, (C.aft + C.fwd) / 2); cabin.add(floor);
    K.box('matte', COL.ceiling, 4.9, 0.02, C.aft - C.fwd, 0, C.ceilY + 0.01, (C.aft + C.fwd) / 2);

    // ---------- 2. Curved sidewalls with the window holes ----------
    [-1, 1].forEach(function (side) {
      var hw = WIN.hole.w / 2, wz = WINS.filter(function (w) { return w.side === side; }).map(function (w) { return w.z; });
      var zs = [C.fwd, C.aft]; wz.forEach(function (z) { zs.push(z - hw, z + hw); });
      zs.sort(function (a, b) { return a - b; });
      var pos = [], nrm = [], uv = [], col = {};
      for (var zi = 0; zi < zs.length - 1; zi++) {
        var za = zs[zi], zb = zs[zi + 1]; if (zb - za < 1e-4) continue;
        var mid = (za + zb) / 2, hole = wz.some(function (z) { return Math.abs(mid - z) < hw; });
        for (var i = 0; i < PROF.length - 1; i++) {
          if (hole && i === WB[0]) continue;
          var p0 = PROF[i], p1 = PROF[i + 1], x0 = side * p0[0], x1 = side * p1[0], y0 = p0[1], y1 = p1[1];
          var dx = x1 - x0, dy = y1 - y0, ln = Math.hypot(dx, dy), nx = side > 0 ? -dy / ln : dy / ln, ny = side > 0 ? dx / ln : -dx / ln;
          var A = [x0, y0, za], Bv = [x0, y0, zb], Cv = [x1, y1, zb], D = [x1, y1, za];
          var e1 = [Bv[0] - A[0], Bv[1] - A[1], Bv[2] - A[2]], e2 = [Cv[0] - A[0], Cv[1] - A[1], Cv[2] - A[2]];
          var cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
          var flip = cr[0] * nx + cr[1] * ny < 0;
          var quad = flip ? [A, D, Cv, A, Cv, Bv] : [A, Bv, Cv, A, Cv, D];
          var key = y1 <= 0.56 ? 'kick' : 'fabric';
          var arr = col[key] || (col[key] = { p: [], n: [], u: [] });
          quad.forEach(function (v) { arr.p.push(v[0], v[1], v[2]); arr.n.push(nx, ny, 0); arr.u.push(v[2] * 0.8, v[1] * 0.8); });
        }
      }
      Object.keys(col).forEach(function (k) { K.tri('fabric', k === 'kick' ? COL.kick : COL.fabric, col[k].p, col[k].n, col[k].u); });
      // Wood dado rail and the warm cove light where the sidewall meets the ceiling
      K.box('wood', COL.trim, 0.04, 0.05, C.aft - C.fwd, side * 2.92, 0.58, (C.aft + C.fwd) / 2);
      K.box('glow', 0xfff0d2, 0.04, 0.03, C.aft - C.fwd - 0.1, side * 2.42, 2.285, (C.aft + C.fwd) / 2);
    });

    // ---------- 3. Windows: wells, bezels, glass, shades ----------
    var bezelGeo = (function () {
      var s = roundRect(T, 0.44, 0.56, 0.15); s.holes.push(roundPath(T, WIN.open.w, WIN.open.h, 0.09));
      return new T.ShapeGeometry(s, 6);
    })();
    var shadeGeo = new T.PlaneGeometry(WIN.open.w + 0.02, 1); shadeGeo.translate(0, -0.5, 0);
    var shadeMat = new T.MeshStandardMaterial({ color: 0xe9e3d6, roughness: 0.8, side: T.DoubleSide });
    var shades = new T.InstancedMesh(shadeGeo, shadeMat, WINS.length);
    var shadeState = [], dummy = new T.Object3D();
    WINS.forEach(function (w, i) {
      var s = w.side, xw = s * X_IN, hw = WIN.hole.w / 2, hh = WIN.hole.h / 2, yc = WIN.yC;
      // well: four sides running 0.13 m outward
      K.box('satin', 0xd9d3c6, 0.13, 0.012, WIN.hole.w, xw + s * 0.065, yc + hh, w.z);
      K.box('satin', 0xd9d3c6, 0.13, 0.012, WIN.hole.w, xw + s * 0.065, yc - hh, w.z);
      K.box('satin', 0xd9d3c6, 0.13, WIN.hole.h, 0.012, xw + s * 0.065, yc, w.z - hw);
      K.box('satin', 0xd9d3c6, 0.13, WIN.hole.h, 0.012, xw + s * 0.065, yc, w.z + hw);
      K.geo('satin', COL.bezel, bezelGeo.clone(), xw - s * 0.015, yc, w.z, 0, -s * PI / 2, 0);
      K.geo('glass', 0xbfd8ee, new T.PlaneGeometry(WIN.open.w, WIN.open.h), xw + s * 0.09, yc, w.z, 0, -s * PI / 2, 0);
      var def = rnd() < 0.22 ? 0.45 + rnd() * 0.5 : 0; // some shades are already half down, as on a real flight
      shadeState.push({ x: xw + s * 0.004, y: yc + WIN.open.h / 2, z: w.z, ry: -s * PI / 2, cur: def, def: def, target: def, side: s });
    });
    function placeShades() {
      shadeState.forEach(function (sh, i) {
        dummy.position.set(sh.x, sh.y, sh.z); dummy.rotation.set(0, sh.ry, 0);
        dummy.scale.set(1, Math.max(0.001, sh.cur * WIN.open.h), 1); dummy.updateMatrix();
        shades.setMatrixAt(i, dummy.matrix);
      });
      shades.instanceMatrix.needsUpdate = true;
    }
    placeShades(); cabin.add(shades);

    // ---------- 4. Bulkheads and partitions ----------
    var fullSec = new T.Shape();
    fullSec.moveTo(-PROF[0][0], 0);
    PROF.forEach(function (p) { fullSec.lineTo(-p[0], p[1]); });
    for (var pi = PROF.length - 1; pi >= 0; pi--) fullSec.lineTo(PROF[pi][0], PROF[pi][1]);
    fullSec.closePath();
    K.geo('wood', COL.wood, new T.ShapeGeometry(fullSec, 4), 0, 0, C.fwd);                 // forward bulkhead, faces aft
    K.geo('wood', COL.wood, new T.ShapeGeometry(fullSec, 4), 0, 0, C.aft, 0, PI, 0);       // aft bulkhead, faces forward
    var part = new T.Shape(); part.moveTo(C.corridorX, 0);
    PROF.forEach(function (p) { part.lineTo(p[0], p[1]); });
    part.lineTo(C.corridorX, C.ceilY); part.closePath();
    K.geo('wood', COL.wood, new T.ExtrudeGeometry(part, { depth: 0.1, bevelEnabled: false, curveSegments: 4 }), 0, 0, C.officeAft - 0.05);
    // Corridor partition with the two door openings (pocket doors, slid open)
    var D = PL.DOORS, segs = [[C.fwd, D.office.z0], [D.office.z1, D.conference.z0], [D.conference.z1, C.aft]];
    segs.forEach(function (sg) { K.box('wood', COL.wood, 0.1, C.ceilY, sg[1] - sg[0], C.corridorX, C.ceilY / 2, (sg[0] + sg[1]) / 2); });
    [D.office, D.conference].forEach(function (d) {
      K.box('wood', COL.wood, 0.1, C.ceilY - d.h, d.z1 - d.z0, C.corridorX, (C.ceilY + d.h) / 2, (d.z0 + d.z1) / 2);
      [d.z0, d.z1].forEach(function (zj) { K.box('wood', COL.woodDark, 0.16, d.h, 0.05, C.corridorX, d.h / 2, zj); });
      K.box('wood', COL.woodDark, 0.16, 0.05, d.z1 - d.z0 + 0.1, C.corridorX, d.h + 0.025, (d.z0 + d.z1) / 2);
      K.box('metal', COL.brass, 0.17, 0.012, d.z1 - d.z0, C.corridorX, 0.006, (d.z0 + d.z1) / 2); // threshold
    });
    // Wainscot: chair rail and raised panel mouldings on the room sides of the partitions and bulkheads
    function rail(x0, x1, z, ry) { K.box('wood', COL.trim, Math.abs(x1 - x0), 0.04, 0.03, (x0 + x1) / 2, 0.92, z, 0, ry || 0, 0); K.box('wood', COL.woodDark, Math.abs(x1 - x0), 0.1, 0.02, (x0 + x1) / 2, 0.05, z); }
    rail(C.corridorX + 0.05, 2.75, C.fwd + 0.02); rail(C.corridorX + 0.05, 2.75, C.officeAft - 0.065); rail(C.corridorX + 0.05, 2.75, C.officeAft + 0.065); rail(C.corridorX + 0.05, 2.75, C.aft - 0.02);
    rail(-2.75, C.corridorX - 0.05, C.fwd + 0.02); rail(-2.75, C.corridorX - 0.05, C.aft - 0.02);
    [[C.fwd, D.office.z0], [D.office.z1, D.conference.z0], [D.conference.z1, C.aft]].forEach(function (sg) {
      [-1, 1].forEach(function (sd) {
        K.box('wood', COL.trim, 0.03, 0.04, sg[1] - sg[0], C.corridorX + sd * 0.065, 0.92, (sg[0] + sg[1]) / 2);
        K.box('wood', COL.woodDark, 0.02, 0.1, sg[1] - sg[0], C.corridorX + sd * 0.06, 0.05, (sg[0] + sg[1]) / 2);
      });
    });
    function panels(x0, x1, z, dir) { // raised panels below the rail on a cross wall
      var n = Math.max(1, Math.round((x1 - x0) / 0.7)), w = (x1 - x0) / n;
      for (var k = 0; k < n; k++) {
        var cx = x0 + w * (k + 0.5);
        K.box('wood', COL.trim, w - 0.12, 0.025, 0.012, cx, 0.8, z + dir * 0.012); K.box('wood', COL.trim, w - 0.12, 0.025, 0.012, cx, 0.22, z + dir * 0.012);
        K.box('wood', COL.trim, 0.025, 0.6, 0.012, cx - w / 2 + 0.06, 0.51, z + dir * 0.012); K.box('wood', COL.trim, 0.025, 0.6, 0.012, cx + w / 2 - 0.06, 0.51, z + dir * 0.012);
      }
    }
    panels(C.corridorX + 0.05, 2.7, C.officeAft + 0.05, 1); panels(C.corridorX + 0.05, 2.7, C.aft, -1);

    // ---------- 5. Ceiling: panel seams, downlights, air outlets ----------
    for (var cz = C.fwd + 1.2; cz < C.aft; cz += 1.2) K.box('matte', 0xd6d0c4, 4.85, 0.006, 0.012, 0, C.ceilY - 0.004, cz);
    K.box('matte', 0xd6d0c4, 0.012, 0.006, C.aft - C.fwd, C.corridorX + 0.08, C.ceilY - 0.004, (C.aft + C.fwd) / 2);
    var lights = [[0.15, -5.0], [1.25, -5.0], [0.15, -3.5], [1.25, -3.5], [0.0, -1.3], [1.3, -1.3], [0.0, 0.65], [1.3, 0.65], [0.0, 2.5], [1.3, 2.5]];
    for (var lz = C.fwd + 0.7; lz < C.aft; lz += 1.25) lights.push([-2.22, lz]);
    lights.forEach(function (l) {
      K.cyl('metal', COL.chrome, 0.075, 0.075, 0.012, 18, l[0], C.ceilY - 0.006, l[1]);
      K.cyl('glow', 0xfff4dc, 0.055, 0.055, 0.014, 18, l[0], C.ceilY - 0.008, l[1]);
    });
    [[-0.95, -4.3], [2.0, -4.3], [-0.95, 0.65], [2.0, 0.65]].forEach(function (v) {
      K.box('satin', 0xe2ddd2, 0.5, 0.012, 0.16, v[0], C.ceilY - 0.006, v[1]);
      for (var g = 0; g < 6; g++) K.box('matte', 0x9d978b, 0.44, 0.004, 0.008, v[0], C.ceilY - 0.013, v[1] - 0.06 + g * 0.024);
    });

    // ---------- 6. The President's office ----------
    var dk = F.desk;
    K.push(dk.x, 0, dk.z, 0);
    // top with a leather inset; drawers face the President (the -z side)
    K.geo('wood', COL.wood, new T.ExtrudeGeometry(roundRect(T, dk.hx * 2 + 0.06, dk.hz * 2 + 0.06, 0.05), { depth: 0.045, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 }), 0, dk.h, 0, PI / 2, 0, 0);
    K.box('leather', 0x3f2d22, 0.95, 0.004, 0.52, 0, dk.h + 0.012, -0.04);
    [-1, 1].forEach(function (sd) {
      var px = sd * (dk.hx - 0.24);
      K.box('wood', COL.wood, 0.46, dk.h - 0.07, dk.hz * 2 - 0.02, px, (dk.h - 0.07) / 2 + 0.02, 0);
      for (var d = 0; d < 3; d++) {
        var dy = 0.17 + d * 0.21;
        K.box('wood', COL.trim, 0.42, 0.18, 0.02, px, dy, -dk.hz - 0.002);
        K.box('metal', COL.brass, 0.12, 0.018, 0.025, px, dy + 0.04, -dk.hz - 0.018);
      }
      K.box('wood', COL.woodDark, 0.48, 0.03, dk.hz * 2, px, 0.015, 0);
    });
    // visitor side: modesty panel with raised mouldings
    K.box('wood', COL.wood, dk.hx * 2 - 0.02, dk.h - 0.1, 0.03, 0, (dk.h - 0.1) / 2 + 0.03, dk.hz - 0.03);
    [-0.6, 0, 0.6].forEach(function (mx) { K.box('wood', COL.trim, 0.5, 0.48, 0.012, mx, 0.4, dk.hz - 0.01); K.box('wood', COL.wood, 0.42, 0.4, 0.014, mx, 0.4, dk.hz - 0.005); });
    // desk set: two secure phones, monitor, blotter pen set, mug, notepad
    function phone(px, pz, ry) {
      K.push(px, dk.h + 0.01, pz, ry);
      K.box('satin', COL.phone, 0.22, 0.05, 0.2, 0, 0.025, 0, -0.12, 0, 0);
      K.box('satin', COL.phone, 0.2, 0.035, 0.05, 0, 0.07, 0.065); // handset
      K.cyl('satin', COL.phone, 0.025, 0.025, 0.05, 10, -0.085, 0.07, 0.065, 0, 0, PI / 2);
      K.cyl('satin', COL.phone, 0.025, 0.025, 0.05, 10, 0.085, 0.07, 0.065, 0, 0, PI / 2);
      for (var b = 0; b < 12; b++) K.box(b % 4 === 0 ? 'glow' : 'satin', b % 4 === 0 ? 0xffb04a : 0x9a9488, 0.025, 0.008, 0.016, -0.06 + (b % 4) * 0.04, 0.055, -0.045 + Math.floor(b / 4) * 0.028);
      K.box('satin', 0x2a3240, 0.07, 0.004, 0.025, 0.07, 0.055, -0.05); // line display
      K.pop();
    }
    phone(0.62, -0.17, -0.35); phone(0.86, 0.1, -0.5);
    var MON_RY = Math.atan2(F.chair.x - (dk.x - 0.55), F.chair.z - (dk.z - 0.17));
    K.box('satin', COL.black, 0.56, 0.34, 0.025, -0.55, dk.h + 0.3, -0.17, 0, MON_RY, 0);
    K.box('metal', 0x555a60, 0.04, 0.12, 0.04, -0.55, dk.h + 0.08, -0.2); K.box('metal', 0x555a60, 0.2, 0.01, 0.16, -0.55, dk.h + 0.012, -0.2);
    K.cyl('gloss', COL.white, 0.04, 0.036, 0.1, 16, 0.3, dk.h + 0.06, 0.25);
    K.box('matte', COL.white, 0.15, 0.012, 0.22, -0.05, dk.h + 0.02, 0.05, 0, 0.1, 0);
    K.box('metal', COL.brass, 0.16, 0.03, 0.07, 0.05, dk.h + 0.025, -0.3);
    K.cyl('metal', 0x222222, 0.006, 0.006, 0.14, 6, 0.02, dk.h + 0.07, -0.3, 0.5, 0, 0); K.cyl('metal', 0x222222, 0.006, 0.006, 0.14, 6, 0.08, dk.h + 0.07, -0.3, 0.5, 0, 0);
    K.pop();
    var mon = new T.Mesh(new T.PlaneGeometry(0.53, 0.31), new T.MeshBasicMaterial({ map: null, toneMapped: false }));
    mon.position.set(dk.x - 0.55 + Math.sin(MON_RY) * 0.014, dk.h + 0.3, dk.z - 0.17 + Math.cos(MON_RY) * 0.014); mon.rotation.y = MON_RY; cabin.add(mon);
    // The President's Daily Brief: a navy leather folder, gold-stamped
    var pdbTex = canvasTex(T, 512, 640, function (c, w, h) {
      c.fillStyle = '#16264f'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#c9a457'; c.lineWidth = 6; c.strokeRect(22, 22, w - 44, h - 44); c.lineWidth = 2; c.strokeRect(34, 34, w - 68, h - 68);
      c.fillStyle = '#d8b867'; c.textAlign = 'center'; c.font = '700 34px Georgia, serif';
      c.fillText('THE PRESIDENT\u2019S', w / 2, 120); c.fillText('DAILY BRIEF', w / 2, 165);
      drawSeal(c, w / 2, 370, 120);
      c.font = '600 22px Georgia, serif'; c.fillText('TOP SECRET', w / 2, 560);
    });
    var pdb = new T.Mesh(new T.BoxGeometry(0.25, 0.018, 0.32), [
      new T.MeshStandardMaterial({ color: 0x16264f, roughness: 0.5 }), new T.MeshStandardMaterial({ color: 0x16264f, roughness: 0.5 }),
      new T.MeshStandardMaterial({ map: pdbTex, roughness: 0.45 }), new T.MeshStandardMaterial({ color: 0x16264f }),
      new T.MeshStandardMaterial({ color: 0xf3efe4 }), new T.MeshStandardMaterial({ color: 0xf3efe4 })
    ]);
    pdb.position.set(dk.x - 0.12, dk.h + 0.022, dk.z + 0.02); pdb.rotation.y = PI - 0.08; cabin.add(pdb);
    pdb.userData.hot = 'brief'; picks.push(pdb);

    execChair(K, T, F.chair.x, F.chair.z, 0, true);
    F.guests.forEach(function (g, gi) { execChair(K, T, g.x, g.z, PI + (gi ? -0.18 : 0.18), false); });

    // Credenza against the forward bulkhead, and the seal above it
    var cf = F.credenzaFwd;
    K.box('wood', COL.wood, cf.hx * 2, cf.h, cf.hz * 2, cf.x, cf.h / 2, cf.z);
    K.box('wood', COL.woodDark, cf.hx * 2 + 0.04, 0.03, cf.hz * 2 + 0.03, cf.x, cf.h + 0.015, cf.z);
    for (var dd = 0; dd < 4; dd++) {
      var dxp = cf.x - cf.hx + (dd + 0.5) * cf.hx / 2;
      K.box('wood', COL.trim, cf.hx / 2 - 0.05, cf.h - 0.12, 0.012, dxp, cf.h / 2, cf.z + cf.hz + 0.004);
      K.box('metal', COL.brass, 0.012, 0.1, 0.02, dxp + (dd % 2 ? -1 : 1) * (cf.hx / 4 - 0.07), cf.h / 2 + 0.08, cf.z + cf.hz + 0.015);
    }
    K.box('gloss', 0xdedad0, 0.3, 0.012, 0.2, cf.x - 0.7, cf.h + 0.035, cf.z); // tray
    K.cyl('metal', COL.chrome, 0.055, 0.06, 0.24, 16, cf.x - 0.75, cf.h + 0.16, cf.z); // carafe
    K.cyl('glass', 0xffffff, 0.035, 0.03, 0.1, 12, cf.x - 0.62, cf.h + 0.1, cf.z + 0.03);
    var sealMesh = new T.Mesh(new T.CircleGeometry(0.34, 64), new T.MeshStandardMaterial({ map: sealTex(T, 1024), roughness: 0.42, metalness: 0.05 }));
    sealMesh.position.set(cf.x, 1.6, C.fwd + 0.035); cabin.add(sealMesh);
    sealMesh.userData.hot = 'seal'; picks.push(sealMesh);
    K.geo('metal', COL.brass, new T.TorusGeometry(0.35, 0.018, 10, 64), cf.x, 1.6, C.fwd + 0.03);
    K.cyl('wood', COL.woodDark, 0.4, 0.4, 0.025, 48, cf.x, 1.6, C.fwd + 0.012, PI / 2, 0, 0);

    // Sofa under the starboard windows, facing the desk
    var sf = F.sofa;
    K.push(sf.x, 0, sf.z, -PI / 2);
    K.box('fabric', 0x9b8668, sf.hz * 2, 0.1, sf.hx * 2 - 0.05, 0, 0.06, 0);
    K.box('fabric', COL.sofa, sf.hz * 2 - 0.24, 0.24, sf.hx * 2 - 0.1, 0, 0.23, 0.02);
    [-1, 0, 1].forEach(function (k) { K.box('fabric', COL.sofa, (sf.hz * 2 - 0.28) / 3, 0.12, sf.hx * 2 - 0.22, k * (sf.hz * 2 - 0.26) / 3, 0.41, 0.06); });
    K.box('fabric', COL.sofa, sf.hz * 2 - 0.1, 0.46, 0.18, 0, 0.5, -sf.hx + 0.1, -0.12, 0, 0);
    [-1, 1].forEach(function (sd) { K.box('fabric', 0xc2ac8a, 0.14, 0.52, sf.hx * 2 - 0.06, sd * (sf.hz - 0.07), 0.3, 0); });
    K.pop();
    var pillowTex = sealTex(T, 256);
    [-0.62, 0.62].forEach(function (pz, k) {
      var pil = new T.Mesh(new T.BoxGeometry(0.32, 0.32, 0.11), new T.MeshStandardMaterial({ color: 0x15234a, roughness: 0.95 }));
      pil.position.set(sf.x + 0.18, 0.66, sf.z + pz); pil.rotation.set(0, -PI / 2 + (k ? 0.12 : -0.12), -0.08); cabin.add(pil);
      var dec = new T.Mesh(new T.CircleGeometry(0.12, 40), new T.MeshStandardMaterial({ map: pillowTex, roughness: 0.85 }));
      dec.position.set(-0.0, 0, 0.061); pil.add(dec);
    });
    // End table and lamp
    var et = F.endTable;
    K.box('wood', COL.wood, et.hx * 2, 0.04, et.hz * 2, et.x, 0.56, et.z); K.box('wood', COL.wood, et.hx * 2 - 0.06, 0.5, et.hz * 2 - 0.06, et.x, 0.29, et.z);
    K.cyl('metal', COL.brass, 0.06, 0.08, 0.04, 16, et.x, 0.6, et.z); K.cyl('metal', COL.brass, 0.012, 0.012, 0.34, 8, et.x, 0.79, et.z);
    K.cyl('glow', 0xffe7bd, 0.1, 0.15, 0.2, 20, et.x, 1.02, et.z);

    // Media wall on the corridor partition: cabinet, moving-map screen, Washington / local clocks
    var mw = F.mediaWall;
    K.box('wood', COL.wood, mw.hx * 2, mw.h, mw.hz * 2, mw.x, mw.h / 2, mw.z);
    K.box('wood', COL.woodDark, mw.hx * 2 + 0.03, 0.03, mw.hz * 2 + 0.03, mw.x, mw.h + 0.015, mw.z);
    for (var md = 0; md < 3; md++) K.box('wood', COL.trim, 0.012, mw.h - 0.14, mw.hz * 2 / 3 - 0.05, mw.x + mw.hx + 0.004, mw.h / 2, mw.z - mw.hz + (md + 0.5) * mw.hz * 2 / 3);
    K.box('satin', COL.black, 0.04, 0.66, 1.12, C.corridorX + 0.07, 1.36, mw.z);
    var mapTex = canvasTex(T, 1024, 600, function () {});
    var screen = new T.Mesh(new T.PlaneGeometry(1.06, 0.6), new T.MeshBasicMaterial({ map: mapTex, toneMapped: false }));
    screen.position.set(C.corridorX + 0.092, 1.36, mw.z); screen.rotation.y = PI / 2; cabin.add(screen);
    screen.userData.hot = 'map'; picks.push(screen);
    mon.material.map = mapTex;
    var clocks = [];
    [[-0.32, 'WASHINGTON, D.C.', 'America/New_York'], [0.32, 'HONOLULU', 'Pacific/Honolulu']].forEach(function (ck) {
      var tex = canvasTex(T, 256, 300, function () {});
      var m = new T.Mesh(new T.PlaneGeometry(0.26, 0.305), new T.MeshBasicMaterial({ map: tex, toneMapped: false }));
      m.position.set(C.corridorX + 0.084, 1.93, mw.z + ck[0]); m.rotation.y = PI / 2; cabin.add(m);
      m.userData.hot = 'clocks'; picks.push(m);
      K.box('wood', COL.woodDark, 0.03, 0.33, 0.29, C.corridorX + 0.06, 1.93, mw.z + ck[0]);
      clocks.push({ tex: tex, label: ck[1], tz: ck[2] });
    });
    var phoneHit = new T.Mesh(new T.BoxGeometry(0.5, 0.2, 0.5), new T.MeshBasicMaterial({ visible: false }));
    phoneHit.position.set(dk.x + 0.75, dk.h + 0.08, dk.z - 0.05); phoneHit.userData.hot = 'phones'; cabin.add(phoneHit); picks.push(phoneHit);

    // ---------- 7. Conference / dining room ----------
    var tb = F.table;
    K.geo('wood', COL.wood, new T.ExtrudeGeometry(roundRect(T, tb.hx * 2, tb.hz * 2, 0.4), { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }), tb.x, tb.h, tb.z, PI / 2, 0, 0);
    K.geo('wood', COL.woodDark, new T.ExtrudeGeometry(roundRect(T, tb.hx * 2 - 0.5, tb.hz * 2 - 0.8, 0.2), { depth: 0.004, bevelEnabled: false }), tb.x, tb.h + 0.017, tb.z, PI / 2, 0, 0);
    [-0.85, 0.85].forEach(function (pz) {
      K.box('wood', COL.woodDark, 0.5, tb.h - 0.07, 0.36, tb.x, (tb.h - 0.07) / 2 + 0.03, tb.z + pz);
      K.box('wood', COL.woodDark, 0.8, 0.03, 0.6, tb.x, 0.015, tb.z + pz);
    });
    F.confChairs.forEach(function (ch) {
      var ry = ch.x < tb.x - 0.3 ? PI / 2 : ch.x > tb.x + 0.3 ? -PI / 2 : ch.z < tb.z ? 0 : PI;
      execChair(K, T, ch.x, ch.z, ry, false);
      // place setting: seal notepad, pen, bottled water
      var reach = Math.abs(ch.x - tb.x) < 0.3 ? 0.62 : 0.42, tx = ch.x + Math.sin(ry) * reach, tz = ch.z + Math.cos(ry) * reach;
      K.box('matte', COL.white, 0.16, 0.01, 0.22, tx, tb.h + 0.018, tz, 0, ry, 0);
      K.box('metal', 0x1e2a4e, 0.008, 0.008, 0.13, tx + Math.cos(ry) * 0.11, tb.h + 0.022, tz - Math.sin(ry) * 0.11, 0, ry, 0);
      K.cyl('glass', 0xd8ecff, 0.032, 0.032, 0.2, 12, tx - Math.cos(ry) * 0.16, tb.h + 0.115, tz + Math.sin(ry) * 0.16);
      K.cyl('satin', 0x2c5aa0, 0.02, 0.02, 0.02, 10, tx - Math.cos(ry) * 0.16, tb.h + 0.225, tz + Math.sin(ry) * 0.16);
      var npd = new T.Mesh(new T.CircleGeometry(0.035, 24), new T.MeshStandardMaterial({ map: pillowTex, roughness: 0.6 }));
      npd.rotation.set(-PI / 2, 0, ry); npd.position.set(tx - Math.sin(ry) * 0.06, tb.h + 0.0245, tz - Math.cos(ry) * 0.06); cabin.add(npd);
    });
    // Speakerphone and the presidential M&M's boxes
    K.cyl('satin', 0x2b2d31, 0.13, 0.15, 0.04, 3, tb.x, tb.h + 0.04, tb.z + 0.6);
    var mmTex = canvasTex(T, 256, 256, function (c, w) {
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, w);
      drawSeal(c, w / 2, w * 0.45, w * 0.34);
      c.fillStyle = '#152a5e'; c.font = '700 22px Georgia, serif'; c.textAlign = 'center'; c.fillText('THE WHITE HOUSE', w / 2, w * 0.92);
    });
    var mmSide = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }), mmTop = new T.MeshStandardMaterial({ map: mmTex, roughness: 0.4 });
    var mmMats = [mmSide, mmSide, mmTop, mmSide, mmSide, mmSide];
    [[-0.12, -0.55, 0.3], [0.12, -0.42, -0.2], [0.0, -0.66, 0.9], [-0.1, 1.7, 0.4], [0.14, 1.55, -0.6]].forEach(function (m, k) {
      var bx = new T.Mesh(new T.BoxGeometry(0.075, 0.03, 0.075), mmMats);
      bx.position.set(tb.x + m[0], tb.h + 0.033, tb.z + m[1]); bx.rotation.y = m[2]; cabin.add(bx);
      if (!k) { bx.userData.hot = 'mms'; picks.push(bx); }
    });
    // Screen on the aft bulkhead
    K.box('satin', COL.black, 1.5, 0.88, 0.05, tb.x, 1.38, C.aft - 0.03);
    var confTv = new T.Mesh(new T.PlaneGeometry(1.42, 0.8), new T.MeshBasicMaterial({ map: mapTex, toneMapped: false }));
    confTv.position.set(tb.x, 1.38, C.aft - 0.06); confTv.rotation.y = PI; cabin.add(confTv);
    confTv.userData.hot = 'confTv'; picks.push(confTv);
    // Buffet against the corridor partition: coffee service
    var bf = F.buffet;
    K.box('wood', COL.wood, bf.hx * 2, bf.h, bf.hz * 2, bf.x, bf.h / 2, bf.z);
    K.box('wood', COL.woodDark, bf.hx * 2 + 0.03, 0.03, bf.hz * 2 + 0.03, bf.x, bf.h + 0.015, bf.z);
    K.cyl('metal', COL.chrome, 0.06, 0.07, 0.26, 16, bf.x, bf.h + 0.16, bf.z - 0.5);
    K.geo('metal', COL.chrome, new T.TorusGeometry(0.05, 0.01, 6, 14, PI), bf.x, bf.h + 0.2, bf.z - 0.43, 0, PI / 2, -PI / 2);
    for (var cu = 0; cu < 6; cu++) K.cyl('gloss', COL.white, 0.035, 0.03, 0.07, 14, bf.x + (cu % 2 ? 0.06 : -0.06), bf.h + 0.065, bf.z - 0.1 + Math.floor(cu / 2) * 0.12);
    K.box('gloss', 0xdcdad4, 0.3, 0.015, 0.4, bf.x, bf.h + 0.04, bf.z + 0.45);
    for (var fr = 0; fr < 5; fr++) K.sph('satin', [0xd9302c, 0xf2b33d, 0x6ea33b, 0xd9302c, 0xf2b33d][fr], 0.035, bf.x - 0.06 + (fr % 3) * 0.06, bf.h + 0.08, bf.z + 0.4 + Math.floor(fr / 3) * 0.08);
    // Wall art in the conference room: framed photograph on the partition
    var pnt = [paintingTex(T, 0), paintingTex(T, 1), paintingTex(T, 2), paintingTex(T, 3)];
    function frame(tex, x, y, z, ry, w, h) {
      K.push(x, y, z, ry);
      K.box('wood', COL.brass, w + 0.08, h + 0.08, 0.035, 0, 0, 0);
      K.box('matte', 0xf4efe2, w + 0.02, h + 0.02, 0.038, 0, 0, 0.002);
      K.pop();
      var m = new T.Mesh(new T.PlaneGeometry(w - 0.06, h - 0.06), new T.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
      m.position.set(x + Math.sin(ry) * 0.025, y, z + Math.cos(ry) * 0.025); m.rotation.y = ry; cabin.add(m);
      return m;
    }
    frame(pnt[0], 0.65, 1.45, C.officeAft + 0.07, 0, 0.9, 0.62);

    // ---------- 8. Corridor ----------
    frame(pnt[1], C.corridorX - 0.07, 1.45, -4.95, -PI / 2, 0.7, 0.5);
    frame(pnt[3], C.corridorX - 0.07, 1.45, -4.05, -PI / 2, 0.7, 0.5);
    frame(pnt[2], C.corridorX - 0.07, 1.45, 1.2, -PI / 2, 0.7, 0.5);
    frame(pnt[0], C.corridorX - 0.07, 1.45, 2.4, -PI / 2, 0.7, 0.5);
    var factTex = canvasTex(T, 512, 512, function (c, w, h) {
      c.fillStyle = '#f2efe6'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#152a5e'; c.textAlign = 'center'; c.font = '700 40px Georgia, serif'; c.fillText('AIR FORCE ONE', w / 2, 70);
      c.font = '600 24px Georgia, serif'; c.fillText('VC-25A · SAM 28000 · 29000', w / 2, 108);
      // side view of the 747 in the livery: white upper, blue lower, cheatline
      c.save(); c.translate(40, 240);
      c.fillStyle = '#7fb3d9'; c.beginPath(); c.moveTo(0, 30); c.quadraticCurveTo(10, 0, 70, -4); c.lineTo(420, -4); c.lineTo(436, -60); c.lineTo(456, -60); c.lineTo(440, 10); c.lineTo(400, 30); c.closePath(); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(4, 18); c.quadraticCurveTo(18, -2, 70, -4); c.lineTo(420, -4); c.lineTo(422, 6); c.lineTo(10, 14); c.closePath(); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(40, -2); c.quadraticCurveTo(70, -34, 140, -30); c.lineTo(160, -4); c.closePath(); c.fill();
      c.fillStyle = '#18376f'; c.fillRect(20, 16, 400, 6);
      c.fillStyle = '#c9a457'; c.fillRect(20, 23, 400, 2);
      c.fillStyle = '#18376f'; c.font = '700 13px Georgia, serif'; c.textAlign = 'left'; c.fillText('UNITED STATES OF AMERICA', 120, 4);
      c.restore();
      c.textAlign = 'left'; c.fillStyle = '#2b2b2b'; c.font = '500 21px Georgia, serif';
      ['Boeing 747-200B · 4 × GE CF6-80C2B1', 'Length 231 ft 10 in · Span 195 ft 8 in', 'Speed 630 mph · Ceiling 45,100 ft', 'Range 7,800 miles · Aerial refueling', 'Crew 26 · Passengers 102'].forEach(function (ln, i) { c.fillText(ln, 50, 330 + i * 34); });
    });
    var fact = frame(factTex, C.corridorX - 0.07, 1.4, -1.85, -PI / 2, 0.6, 0.6);
    fact.userData.hot = 'aircraft'; picks.push(fact);
    // Brass room plates by the doors
    [[D.office, 'OFFICE OF THE PRESIDENT'], [D.conference, 'CONFERENCE ROOM']].forEach(function (d) {
      var m = new T.Mesh(new T.PlaneGeometry(0.6, 0.11), new T.MeshStandardMaterial({ map: labelTex(T, 512, 96, '#c9a457', '#1c1a14', '#8a6d2c', [[d[1], '700 34px Georgia, serif']]), roughness: 0.3, metalness: 0.6 }));
      m.position.set(C.corridorX - 0.056, 2.14, (d[0].z0 + d[0].z1) / 2); m.rotation.y = -PI / 2; cabin.add(m);
    });
    // Closed doors forward (suite) and aft (medical, staff, guests, press)
    function closedDoor(z, dir, title, sub, hot) {
      var x = -2.22;
      K.box('wood', COL.woodDark, 0.92, 2.06, 0.05, x, 1.03, z + dir * 0.025);
      K.box('wood', COL.wood, 0.8, 1.98, 0.04, x, 1.0, z + dir * 0.05);
      K.box('wood', COL.trim, 0.62, 0.8, 0.012, x, 1.45, z + dir * 0.075); K.box('wood', COL.trim, 0.62, 0.6, 0.012, x, 0.5, z + dir * 0.075);
      K.box('metal', COL.brass, 0.14, 0.03, 0.04, x + 0.28, 1.02, z + dir * 0.09);
      var m = new T.Mesh(new T.PlaneGeometry(0.56, 0.16), new T.MeshStandardMaterial({ map: labelTex(T, 512, 144, '#c9a457', '#1c1a14', '#8a6d2c', [[title, '700 40px Georgia, serif'], [sub, '600 30px "PingFang SC", sans-serif']]), roughness: 0.3, metalness: 0.6 }));
      m.position.set(x, 1.82, z + dir * 0.085); if (dir < 0) m.rotation.y = PI; cabin.add(m);
      var hit = new T.Mesh(new T.BoxGeometry(0.9, 2.0, 0.2), new T.MeshBasicMaterial({ visible: false }));
      hit.position.set(x, 1.0, z + dir * 0.1); hit.userData.hot = hot; cabin.add(hit); picks.push(hit);
    }
    closedDoor(C.fwd, 1, 'THE PRESIDENT', '总统套房 · 机头', 'suite');
    closedDoor(C.aft, -1, 'MEDICAL · STAFF', '医疗室 · 幕僚 · 记者区', 'aftDoor');

    // ---------- 9. Outside: starboard wing, engines 3 and 4 ----------
    var wingTop = 0xc5cbd3, wingBot = 0xaab1bb;
    (function wing() {
      var N = 14, M = 18, rootX = 3.1, rootY = -1.75, rootLE = 4.8, semi = 26.7, sweep = Math.tan(37.5 * PI / 180), dih = Math.tan(7 * PI / 180);
      function P(si, ci, top) {
        var sp = si / N, cxi = ci / M, chord = 14 - 10 * sp, th = (1.35 - 0.95 * sp) * (top ? 1 : -0.45);
        var x = rootX + sp * semi, le = rootLE + sp * semi * sweep, y = rootY + sp * semi * dih;
        var tk = Math.sin(PI * Math.pow(cxi, 0.6)) * th * 0.5;
        return [x, y + tk, le + cxi * chord];
      }
      [true, false].forEach(function (top) {
        var pts = [], uvA = [], idx = [];
        for (var si = 0; si <= N; si++) for (var ci = 0; ci <= M; ci++) { var v = P(si, ci, top); pts.push(v[0], v[1], v[2]); uvA.push(si / N, ci / M); }
        for (var a = 0; a < N; a++) for (var b = 0; b < M; b++) {
          var i0 = a * (M + 1) + b, i1 = i0 + 1, i2 = i0 + M + 1, i3 = i2 + 1;
          if (top) idx.push(i0, i1, i3, i0, i3, i2); else idx.push(i0, i3, i1, i0, i2, i3);
        }
        var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uvA, 2)); g.setIndex(idx); g.computeVertexNormals();
        K.geo('skin', top ? wingTop : wingBot, g);
      });
      // flap track fairings and the wing walk-line
      for (var f = 1; f < 6; f++) {
        var s = f / 6.5, x = rootX + s * semi, y = rootY + s * semi * dih, te = rootLE + s * semi * sweep + (14 - 10 * s) * 0.92;
        K.geo('skin', wingBot, new T.ConeGeometry(0.28, 3.2, 10), x, y - 0.25, te, PI / 2, 0, 0);
      }
      // engines: inboard #3 at 11.6 m from the centreline, outboard #4 at 21.0 m
      [[11.6, 1], [21.0, 0.92]].forEach(function (en) {
        var s = (en[0] - rootX) / semi, x = en[0], y = rootY + s * semi * dih, le = rootLE + s * semi * sweep, k = en[1];
        var prof = [[1.05, 0.0], [1.3, 0.25], [1.36, 1.4], [1.25, 3.6], [0.95, 5.1], [0.6, 5.5], [0.45, 6.4]].map(function (p) { return new T.Vector2(p[0] * k, p[1] * k); });
        var lathe = new T.LatheGeometry(prof, 28);
        K.geo('skin', 0xd4d9df, lathe, x, y - 1.95, le - 4.0 * k, PI / 2, 0, 0);
        K.cyl('matte', 0x1b1d21, 1.1 * k, 1.1 * k, 0.05, 28, x, y - 1.95, le - 3.55 * k, PI / 2, 0, 0); // fan face
        K.cyl('metal', 0x8d939b, 0.03, 0.24 * k, 0.45 * k, 14, x, y - 1.95, le - 3.78 * k, -PI / 2, 0, 0); // spinner, tip forward
        K.cyl('matte', 0x2a2c30, 0.45 * k, 0.45 * k, 0.04, 20, x, y - 1.95, le + 2.38 * k, PI / 2, 0, 0); // exhaust
        K.box('skin', wingBot, 0.35, 1.6, 5.2 * k, x, y - 0.95, le - 0.9 * k);                           // pylon
      });
    })();

    K.finish(cabin);

    // ---------- 10. Sunlight pools on the floor and the desk ----------
    var sunDir = new T.Vector3(0.62, 0.42, -0.66).normalize();
    var poolTex = softRectTex(T), pools = [];
    shadeState.forEach(function (sh, i) {
      if (sh.side < 0) return;
      var w = WINS[i], L = sunDir.clone().negate(), hw = WIN.open.w / 2, hh = WIN.open.h / 2;
      function land(y, z, topY) { var t = (y - topY) / -L.y; return [X_IN + L.x * t, topY, z + L.z * t]; }
      function onFurn(p) {
        var ds = [F.desk, F.table];
        for (var k = 0; k < ds.length; k++) { var o = ds[k]; if (Math.abs(p[0] - o.x) < o.hx && Math.abs(p[2] - o.z) < o.hz) return o.h + 0.03; }
        return 0.012;
      }
      var c0 = land(WIN.yC, w.z, 0.012), topY = onFurn(c0);
      var corners = [[WIN.yC - hh, w.z - hw], [WIN.yC - hh, w.z + hw], [WIN.yC + hh, w.z + hw], [WIN.yC + hh, w.z - hw]].map(function (q) { return land(q[0], q[1], topY); });
      var cen = land(WIN.yC, w.z, topY);
      var limitZ = w.room === 'office' ? C.officeAft - 0.06 : C.aft - 0.03;
      if (cen[2] > limitZ || cen[0] < C.corridorX + 0.1) return;
      var g = new T.BufferGeometry(), P2 = [];
      [0, 1, 2, 0, 2, 3].forEach(function (k) { P2.push(corners[k][0], corners[k][1], corners[k][2]); });
      g.setAttribute('position', new T.Float32BufferAttribute(P2, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
      var m = new T.Mesh(g, new T.MeshBasicMaterial({ map: poolTex, transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
      m.renderOrder = 3; cabin.add(m);
      pools.push({ mesh: m, shade: i });
    });

    // ---------- 11. Sky, sun and two cloud decks ----------
    var sky = new T.Mesh(new T.SphereGeometry(30000, 32, 24), new T.MeshBasicMaterial({ map: skyTex(T), side: T.BackSide, fog: false, depthWrite: false }));
    outScene.add(sky);
    var sunTex = canvasTex(T, 256, 256, function (c) {
      var g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, 'rgba(255,255,250,1)'); g.addColorStop(0.08, 'rgba(255,252,236,1)'); g.addColorStop(0.25, 'rgba(255,240,200,.35)'); g.addColorStop(1, 'rgba(255,230,180,0)');
      c.fillStyle = g; c.fillRect(0, 0, 256, 256);
    });
    var sun = new T.Sprite(new T.SpriteMaterial({ map: sunTex, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
    sun.position.copy(sunDir).multiplyScalar(20000); sun.scale.set(5200, 5200, 1); outScene.add(sun);
    var decks = [];
    [[-2400, 1, 110, 0.9, 16, 0.95], [-1300, 2, 46, 0.65, 10, 0.75]].forEach(function (cd) {
      var tex = cloudTex(T, cd[1], cd[2], cd[3]); tex.repeat.set(cd[4], cd[4]);
      var m = new T.Mesh(new T.PlaneGeometry(60000, 60000), new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: cd[5], depthWrite: false, fog: true }));
      m.rotation.x = -PI / 2; m.position.y = cd[0]; outScene.add(m);
      decks.push({ mesh: m, tex: tex, tile: 60000 / cd[4] });
    });
    var ground = new T.Mesh(new T.PlaneGeometry(60000, 60000), new T.MeshBasicMaterial({ color: 0x5d7f9c, fog: true }));
    ground.rotation.x = -PI / 2; ground.position.y = -12000; outScene.add(ground);

    // ---------- Dynamic faces: clocks and the moving map ----------
    function drawClock(ck, date) {
      var cv = ck.tex.userData.canvas, c = cv.getContext('2d'), w = cv.width, cx = w / 2, cy = 128, R = 112;
      var parts = {};
      try { new Intl.DateTimeFormat('en-US', { timeZone: ck.tz, hour: 'numeric', minute: 'numeric', second: 'numeric', hour12: false }).formatToParts(date).forEach(function (p) { parts[p.type] = +p.value; }); }
      catch (e) { parts = { hour: date.getHours(), minute: date.getMinutes(), second: date.getSeconds() }; }
      var h = (parts.hour || 0) % 12, mi = parts.minute || 0, se = parts.second || 0;
      c.fillStyle = '#3b2616'; c.fillRect(0, 0, w, cv.height);
      c.fillStyle = '#c9a457'; c.beginPath(); c.arc(cx, cy, R + 6, 0, PI * 2); c.fill();
      c.fillStyle = '#fbf8ef'; c.beginPath(); c.arc(cx, cy, R, 0, PI * 2); c.fill();
      c.fillStyle = '#1b1b1b'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '600 22px Georgia, serif';
      for (var i = 1; i <= 12; i++) { var a = -PI / 2 + i * PI / 6; c.fillText(String(i), cx + Math.cos(a) * R * 0.78, cy + Math.sin(a) * R * 0.78); }
      for (var t = 0; t < 60; t++) { var ta = t * PI / 30; c.fillRect(cx + Math.cos(ta) * R * 0.93 - 1, cy + Math.sin(ta) * R * 0.93 - 1, t % 5 ? 2 : 4, t % 5 ? 2 : 4); }
      drawSeal(c, cx, cy + R * 0.36, R * 0.16);
      function hand(ang, len, wd, col) { c.strokeStyle = col; c.lineWidth = wd; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len); c.stroke(); }
      hand(-PI / 2 + (h + mi / 60) * PI / 6, R * 0.5, 7, '#1b1b1b');
      hand(-PI / 2 + (mi + se / 60) * PI / 30, R * 0.74, 5, '#1b1b1b');
      hand(-PI / 2 + se * PI / 30, R * 0.82, 2, '#b22234');
      c.fillStyle = '#1b1b1b'; c.beginPath(); c.arc(cx, cy, 6, 0, PI * 2); c.fill();
      c.fillStyle = '#e8d6a6'; c.font = '700 21px Georgia, serif'; c.fillText(ck.label, cx, 272);
      ck.tex.needsUpdate = true;
    }
    function drawMap(prog, fl) {
      var cv = mapTex.userData.canvas, c = cv.getContext('2d'), w = cv.width, h = cv.height;
      var g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0d2447'); g.addColorStop(1, '#0a1a33'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(120,170,230,.16)'; c.lineWidth = 1;
      for (var gx = 0; gx < w; gx += 64) { c.beginPath(); c.moveTo(gx, 0); c.lineTo(gx, h); c.stroke(); }
      for (var gy = 0; gy < h; gy += 64) { c.beginPath(); c.moveTo(0, gy); c.lineTo(w, gy); c.stroke(); }
      // stylised coastline of North America and the Hawaiian islands
      c.fillStyle = '#28466b';
      c.beginPath(); c.moveTo(560, 0); c.lineTo(1024, 0); c.lineTo(1024, 470); c.lineTo(900, 455); c.lineTo(860, 400); c.lineTo(780, 380); c.lineTo(720, 300); c.lineTo(690, 220); c.lineTo(640, 150); c.lineTo(600, 70); c.closePath(); c.fill();
      [[150, 330, 9], [175, 340, 7], [196, 347, 6], [222, 362, 12]].forEach(function (is) { c.beginPath(); c.arc(is[0], is[1], is[2], 0, PI * 2); c.fill(); });
      var A = [960, 250], B = [215, 358], cp = [600, 120];
      function at(t) { var u = 1 - t; return [u * u * A[0] + 2 * u * t * cp[0] + t * t * B[0], u * u * A[1] + 2 * u * t * cp[1] + t * t * B[1]]; }
      c.setLineDash([10, 9]); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.beginPath();
      for (var s = 0; s <= 40; s++) { var p = at(s / 40); c.lineTo(p[0], p[1]); } c.stroke(); c.setLineDash([]);
      c.strokeStyle = '#ffd36b'; c.lineWidth = 5; c.beginPath();
      for (var s2 = 0; s2 <= 40; s2++) { var p2 = at(prog * s2 / 40); c.lineTo(p2[0], p2[1]); } c.stroke();
      var pp = at(prog), pn = at(Math.min(1, prog + 0.01)), ang = Math.atan2(pn[1] - pp[1], pn[0] - pp[0]);
      c.save(); c.translate(pp[0], pp[1]); c.rotate(ang + PI / 2); c.fillStyle = '#ffffff';
      c.beginPath(); c.moveTo(0, -18); c.lineTo(4, -6); c.lineTo(18, 2); c.lineTo(18, 6); c.lineTo(4, 2); c.lineTo(3, 12); c.lineTo(8, 16); c.lineTo(-8, 16); c.lineTo(-3, 12); c.lineTo(-4, 2); c.lineTo(-18, 6); c.lineTo(-18, 2); c.lineTo(-4, -6); c.closePath(); c.fill(); c.restore();
      c.fillStyle = '#ffffff'; c.font = '700 22px Helvetica, Arial, sans-serif'; c.textAlign = 'center';
      c.beginPath(); c.arc(A[0], A[1], 7, 0, PI * 2); c.fill(); c.fillText('KADW · ANDREWS', A[0] - 40, A[1] + 34);
      c.beginPath(); c.arc(B[0], B[1], 7, 0, PI * 2); c.fill(); c.fillText('PHIK · HICKAM', B[0], B[1] + 38);
      var total = 4830, left = Math.round(total * (1 - prog)), mins = Math.round(left / (fl.gs * 1.15) * 60);
      c.fillStyle = 'rgba(6,16,32,.8)'; c.fillRect(0, h - 88, w, 88);
      c.textAlign = 'left'; c.fillStyle = '#8fb6e6'; c.font = '600 17px Helvetica, Arial, sans-serif';
      var cols = [['ALTITUDE', fl.alt.toLocaleString('en-US') + ' FT'], ['GROUND SPEED', fl.gs + ' KTS'], ['OUTSIDE AIR', fl.oat + ' °C'], ['DIST. TO DEST.', left.toLocaleString('en-US') + ' MI'], ['TIME TO DEST.', Math.floor(mins / 60) + ' H ' + (mins % 60) + ' M']];
      cols.forEach(function (cc, i) { c.fillStyle = '#8fb6e6'; c.font = '600 17px Helvetica, Arial, sans-serif'; c.fillText(cc[0], 26 + i * 200, h - 54); c.fillStyle = '#ffffff'; c.font = '700 27px Helvetica, Arial, sans-serif'; c.fillText(cc[1], 26 + i * 200, h - 20); });
      c.fillStyle = '#d8b867'; c.font = '700 22px Georgia, serif'; c.fillText('AIR FORCE ONE', 24, 38);
      mapTex.needsUpdate = true;
    }

    // Plain colours given in sRGB hex on single-colour materials: bring them to linear like the vertex colours.
    cabin.traverse(function (o) {
      [].concat(o.material || []).forEach(function (m) {
        if (m.color && !m.vertexColors && !m.map && !m.userData.lin) { m.color.convertSRGBToLinear(); m.userData.lin = 1; }
      });
    });

    return {
      cabin: cabin, picks: picks, shades: shadeState, placeShades: placeShades, pools: pools, decks: decks, sunDir: sunDir,
      clocks: clocks, drawClock: drawClock, drawMap: drawMap, pdb: pdb
    };
  }

  root.AF1Build = { build: build, drawSeal: drawSeal };
})(window);
