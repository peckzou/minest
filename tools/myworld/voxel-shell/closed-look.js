/* 77 · visual v2 for the closed worlds (Giethoorn, Lauterbrunnen, Hobbiton; Staubbach's look is in its engine text, see
   tools/myworld/patch_closed_worlds.py ST_LOOK). The bundles are not rewritten: closed.js calls MinestClosedLook.apply(ctx, hookObject)
   from window.__mnHook.scene, and everything below works on the live three.js objects the hook hands over.
   · Sky: a painted equirectangular sky (gradient zenith -> horizon, sun disc + halo, a warm band on the horizon under the sun, soft
     perspective clouds lit from the sun side), used as scene.background and (Giethoorn) as scene.environment for sky-tinted fill.
   · Aerial perspective: every lit material's fog is turned toward a warm sun haze when the view looks toward the sun
     (one onBeforeCompile shared by all, so the programs are still shared).
   · Light: art-directed palettes per time of day (golden hour is the first impression), set just before each render of the world
     and put back after it, so the bundle's own day cycle state is never disturbed. Shadow camera follows the view (desktop).
   · Hobbiton (unlit block chunks): a warm key / cool fill split from a low sun on every face, ACES tone mapping, water with fresnel
     sky colour, ripples and a sun glint.
   · A screen grade over the canvas (vignette + sun-side warmth; desktop also a slight CSS saturate/contrast). ?q=low skips the
     environment map and the CSS filter. Nothing here adds draw calls except none: the sky is the background, not a mesh. */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  if (root.MinestClosedLook) return;
  var doc = typeof document !== 'undefined' ? document : null;
  var isTouch = !!(root.matchMedia && root.matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in root && (root.navigator || {}).maxTouchPoints > 0);
  var low = /[?&]q=low\b/.test((root.location && root.location.search) || '');

  /* ---------------------------------------------------------------- pure helpers */
  function hex3(h) { return [(h >> 16) & 255, (h >> 8) & 255, h & 255]; }
  function mixc(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function sstep(a, b, x) { var t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }
  function norm3(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function hash2(x, y) { var h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
  function vnoise(x, y) {
    var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    var a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }
  function fbm(x, y) { var s = 0, a = .5; for (var i = 0; i < 4; i++) { s += a * vnoise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; a *= .5; } return s; }
  // the colour of the painted sky in a direction d (unit, y up) for a palette P; [r, g, b] 0..255 (sRGB, painterly)
  function skyAt(P, d) {
    var sun = P.sun, mu = d[0] * sun[0] + d[1] * sun[1] + d[2] * sun[2], m = Math.max(mu, 0), h = Math.max(d[1], 0);
    var col = mixc(P.hor, P.mid, sstep(0, .22, h)); col = mixc(col, P.zen, sstep(.18, .85, h));
    var band = Math.pow(1 - h, 7) * Math.pow(m * .5 + .5, 3) * P.band;   // the warm horizon under the sun
    var halo = Math.pow(m, 5) * P.halo + Math.pow(m, 60) * P.halo * 1.6;
    col = [col[0] + (P.glow[0] - col[0]) * clamp01(band) , col[1] + (P.glow[1] - col[1]) * clamp01(band), col[2] + (P.glow[2] - col[2]) * clamp01(band)];
    col = [col[0] + P.glow[0] * halo, col[1] + P.glow[1] * halo, col[2] + P.glow[2] * halo];
    if (d[1] < 0) col = mixc(P.hor, P.below, sstep(0, .25, -d[1]));
    if (P.cloud > 0 && d[1] > .012) {
      var k = .55 / d[1], qx = d[0] * k + 3.1, qz = d[2] * k - 1.7, n = fbm(qx * .9, qz * .9);
      var cov = sstep(1 - P.cloud, 1 - P.cloud + .22, n) * sstep(.012, .14, d[1]);
      if (cov > 0) {
        var thick = sstep(1 - P.cloud, 1, fbm(qx * .9 + .35 * sun[0], qz * .9 + .35 * sun[2]));
        var cc = mixc(P.cloudLit, P.cloudShade, clamp01(thick * .9 - m * .4));
        cc = [cc[0] + P.glow[0] * Math.pow(m, 3) * .45, cc[1] + P.glow[1] * Math.pow(m, 3) * .45, cc[2] + P.glow[2] * Math.pow(m, 3) * .45];
        col = mixc(col, cc, cov * .92);
      }
    }
    return [Math.min(255, col[0]), Math.min(255, col[1]), Math.min(255, col[2])];
  }
  function equirectDir(u, v) {   // the direction a texel (u, v) of an equirect background is seen in (three r170: u = atan(-z, x) / 2pi + .5, v = asin(y) / pi + .5)
    var phi = (u - .5) * 2 * Math.PI, e = (v - .5) * Math.PI, ce = Math.cos(e);
    return [Math.cos(phi) * ce, Math.sin(e), -Math.sin(phi) * ce];
  }
  function paintSky(P, W, H) {
    if (!doc) return null;
    W = W || 512; H = H || 256;
    var cv = doc.createElement('canvas'); cv.width = W; cv.height = H; var g = cv.getContext('2d'); if (!g || !g.createImageData) return null;
    var img = g.createImageData(W, H), dd = img.data;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var c = skyAt(P, equirectDir((x + .5) / W, 1 - (y + .5) / H)), i = (y * W + x) * 4;
      dd[i] = c[0]; dd[i + 1] = c[1]; dd[i + 2] = c[2]; dd[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    var big = doc.createElement('canvas'); big.width = W * 2; big.height = H * 2; var b = big.getContext('2d');
    b.imageSmoothingEnabled = true; b.drawImage(cv, 0, 0, W * 2, H * 2);
    if (P.disc) {   // the sun disc, crisp, at its place on the equirect (and once more across the seam)
      var s = P.sun, u = Math.atan2(-s[2], s[0]) / (2 * Math.PI) + .5, v = Math.asin(Math.max(-1, Math.min(1, s[1]))) / Math.PI + .5;
      [0, -1, 1].forEach(function (k) {
        var px = (u + k) * W * 2, py = (1 - v) * H * 2, r = P.disc * H * 2 / 180;
        var gr = b.createRadialGradient(px, py, 0, px, py, r * 4);
        gr.addColorStop(0, 'rgba(255,252,236,1)'); gr.addColorStop(.25, 'rgba(255,246,214,1)'); gr.addColorStop(.32, 'rgba(255,226,170,.55)'); gr.addColorStop(1, 'rgba(255,200,140,0)');
        b.fillStyle = gr; b.beginPath(); b.arc(px, py, r * 4, 0, 6.3); b.fill();
      });
    }
    return big;
  }

  /* ---------------------------------------------------------------- three.js plumbing (constructors from live objects) */
  function texCtor(scene) {
    var T = null;
    if (scene.background && scene.background.isTexture) T = scene.background.constructor;
    if (!T) scene.traverse(function (o) { if (T || !o.material) return; [].concat(o.material).forEach(function (m) { if (!T && m.map && m.map.isTexture) T = m.map.constructor; }); });
    return T;
  }
  function skyTexture(scene, P) {
    var T = texCtor(scene), cv = paintSky(P); if (!T || !cv) return null;
    var t = new T(cv); t.mapping = 303; t.colorSpace = 'srgb'; t.needsUpdate = true; t.generateMipmaps = false; t.minFilter = 1006; t.magFilter = 1006;
    return t;
  }
  // aerial perspective: fog turns toward the sun haze when looking toward the sun; U = { uMnSunV, uMnSunFog } shared uniforms
  function fogPatchFn(U) {
    var f = function (sh) {
      sh.uniforms.uMnSunV = U.uMnSunV; sh.uniforms.uMnSunFog = U.uMnSunFog; sh.uniforms.uMnFogLift = U.uMnFogLift; sh.uniforms.uMnFogStart = U.uMnFogStart || { value: 0 };
      sh.vertexShader = 'varying vec3 vMnV;\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n  vMnV = mvPosition.xyz;');
      sh.fragmentShader = 'varying vec3 vMnV;\nuniform vec3 uMnSunV;\nuniform vec3 uMnSunFog;\nuniform float uMnFogLift;\nuniform float uMnFogStart;\n' + sh.fragmentShader.replace('#include <fog_fragment>', [
        '#ifdef USE_FOG',
        '  #ifdef FOG_EXP2',
        '    float mnD = max( vFogDepth - uMnFogStart, 0.0 );',
        '    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * mnD * mnD );',
        '  #else',
        '    float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );',
        '  #endif',
        '  float mnS = max( dot( normalize( vMnV ), uMnSunV ), 0.0 );',
        '  vec3 mnFog = mix( fogColor, uMnSunFog, pow( mnS, 3.0 ) * 0.9 );',
        '  fogFactor = clamp( fogFactor * ( 1.0 + uMnFogLift * pow( mnS, 2.0 ) ), 0.0, 1.0 );',
        '  gl_FragColor.rgb = mix( gl_FragColor.rgb, mnFog, fogFactor );',
        '#endif'].join('\n'));
    };
    return f;
  }
  function patchMaterials(scene, fn, filter) {
    var n = 0, seen = new Set();
    scene.traverse(function (o) {
      if (!o.material || o.isPoints || o.isLine || o.isSprite) return;
      [].concat(o.material).forEach(function (m) {
        if (seen.has(m)) return; seen.add(m);
        if (m.isShaderMaterial || m.isRawShaderMaterial || m.fog === false || m.__mnLook) return;
        if (m.onBeforeCompile && m.onBeforeCompile.toString().length > 20 && m.onBeforeCompile !== fn) return;   // the bundle's own shader (water): leave it
        if (filter && !filter(m, o)) return;
        m.onBeforeCompile = fn; m.__mnLook = 1; m.needsUpdate = true; n++;
      });
    });
    return n;
  }
  function wrapRender(R, scene, pre, post) {
    if (R.__mnLook) return; R.__mnLook = 1;
    var orig = R.render;
    R.render = function (s, cam) {
      if (s !== scene) return orig.apply(this, arguments);
      var st; try { st = pre(cam); } catch (e) { st = null; }
      try { return orig.apply(this, arguments); } finally { if (post) try { post(st); } catch (e) {} }
    };
  }
  function grade(canvas, opt) {   // vignette + warm light on the sun side, over the canvas; desktop: a slight CSS film grade
    if (!doc || !canvas || !canvas.parentElement || canvas.__mnGrade) return null; canvas.__mnGrade = 1;
    var el = doc.createElement('div'); el.className = 'mn-look-grade'; el.setAttribute('aria-hidden', 'true');
    var pos = getComputedStyle(canvas.parentElement).position;
    if (pos === 'static' && canvas.parentElement !== doc.body) canvas.parentElement.style.position = 'relative';
    var base = 'position:' + (canvas.parentElement === doc.body ? 'fixed' : 'absolute') + ';inset:0;pointer-events:none;z-index:' + (opt.z || 1) + ';';
    el.style.cssText = base + 'mix-blend-mode:soft-light;';
    canvas.insertAdjacentElement('afterend', el);
    var v = doc.createElement('div'); v.className = 'mn-look-vignette'; v.setAttribute('aria-hidden', 'true');
    v.style.cssText = base;   // a plain darkening, not soft light
    el.insertAdjacentElement('afterend', v);
    var set = function (o) {
      el.style.background = 'radial-gradient(ellipse 70% 60% at ' + o.sx + '% ' + o.sy + '%, ' + o.warm + ', rgba(0,0,0,0) 70%), linear-gradient(180deg, rgba(0,0,0,0) 45%, ' + o.cool + ' 100%)';
      v.style.background = 'radial-gradient(ellipse 85% 80% at 50% 48%, rgba(0,0,0,0) 58%, ' + o.vig + ' 100%)';
    };
    set(opt);
    if (!isTouch && !low && opt.filter) canvas.style.filter = opt.filter;
    return { set: set, el: el, vignette: v };
  }

  /* ---------------------------------------------------------------- Giethoorn: golden morning on the canals */
  var GIET = {
    morning: { sun: norm3([-.75, .42, .3]), key: 0xffbd78, keyI: 3.7, hemiS: 0x9fbbe6, hemiG: 0x6a5e2c, hemiI: .6, rimI: .3, fog: 0xc8d2dc, fogD: .0032, fogStart: 80, sunFog: 0xf6d09a, lift: .35, exp: 1.12, env: .55,
      sky: { zen: [40, 92, 170], mid: [112, 156, 212], hor: [204, 214, 224], glow: [255, 200, 130], below: [150, 160, 150], band: .55, halo: .45, disc: 2.2, cloud: .44, cloudLit: [255, 244, 228], cloudShade: [150, 158, 182] },
      grade: { sx: 14, sy: 30, warm: 'rgba(255,170,85,.42)', cool: 'rgba(30,60,110,.28)', vig: 'rgba(18,14,30,.4)' } },
    sunset: { sun: norm3([-.9, .12, -.3]), key: 0xff9e5a, keyI: 2.8, hemiS: 0xb89ab8, hemiG: 0x3e2e22, hemiI: .5, rimI: .3, fog: 0xd4a48a, fogD: .0028, fogStart: 50, sunFog: 0xffa860, lift: .6, exp: 1.04, env: .45,
      sky: { zen: [44, 52, 110], mid: [170, 112, 140], hor: [255, 170, 110], glow: [255, 150, 80], below: [120, 90, 90], band: 1, halo: .7, disc: 2.6, cloud: .5, cloudLit: [255, 196, 150], cloudShade: [120, 90, 120] },
      grade: { sx: 8, sy: 42, warm: 'rgba(255,130,60,.6)', cool: 'rgba(50,30,90,.4)', vig: 'rgba(25,10,30,.5)' } },
    night: { sun: norm3([-.4, .55, -.5]), key: 0x7d9fe8, keyI: .55, hemiS: 0x3a4d80, hemiG: 0x10141c, hemiI: .45, rimI: .2, fog: 0x1b2440, fogD: .003, fogStart: 30, sunFog: 0x3a4f8a, lift: .2, exp: 1.0, env: .25,
      sky: { zen: [8, 12, 30], mid: [20, 30, 62], hor: [44, 58, 96], glow: [170, 190, 240], below: [16, 20, 30], band: .2, halo: .25, disc: 1.4, cloud: .3, cloudLit: [70, 82, 120], cloudShade: [30, 36, 60], stars: 1 },
      grade: { sx: 70, sy: 20, warm: 'rgba(120,150,255,.25)', cool: 'rgba(10,20,60,.45)', vig: 'rgba(0,0,10,.55)' } }
  };
  // the bundle's clouds: white Lambert boxes, opacity .88, high over the village
  function isCloudSlab(x) {
    var m = x.material; if (!m || !m.isMeshLambertMaterial || !m.transparent || Math.abs(m.opacity - .88) > .02 || m.map) return false;
    var g = x.geometry; if (!g) return false; if (!g.boundingSphere) g.computeBoundingSphere();
    x.updateWorldMatrix(true, false); var e = x.matrixWorld.elements, c = g.boundingSphere.center;
    return e[1] * c.x + e[5] * c.y + e[9] * c.z + e[13] > 24;
  }
  // Giethoorn's reed thatch: the roof texture's materials (and instance colours) are muddy dark brown; lift them to warm straw / reed brown,
  // each house a little lighter or darker (hash of its colour), the eaves row stays darker
  function strawOf(r, g, b, k) {
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), L = (mx + mn) / 2, d = mx - mn, Sat = d / (1 - Math.abs(2 * L - 1) || 1), h = 0;
    if (d > 1e-4) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360;
    if (h < 14 || h > 52 || Sat > .5 || L < .1 || L > .62) return null;   // only the browns (not the red tiles, the orange ridges, the whites)
    var L2 = Math.min(.62, .2 + L * .9 + k), S2 = Math.min(.42, Sat * 1.0 + .11), H2 = 36 + (h - 30) * .4;
    var q = L2 < .5 ? L2 * (1 + S2) : L2 + S2 - L2 * S2, pp = 2 * L2 - q, f = function (t) { t = (t + 1) % 1; return t < 1 / 6 ? pp + (q - pp) * 6 * t : t < .5 ? q : t < 2 / 3 ? pp + (q - pp) * (2 / 3 - t) * 6 : pp; };
    return [f(H2 / 360 + 1 / 3), f(H2 / 360), f(H2 / 360 - 1 / 3)];
  }
  function regradeThatch(S, Col) {
    var roofTex = null, n = 0, tmp = new Col(), seen = new Set();
    S.traverse(function (x) { var m = x.material; if (!roofTex && m && !Array.isArray(m) && m.map && m.color && m.color.getHex() === 0x5c4933 && Math.abs(m.roughness - .98) < .005) roofTex = m.map; });
    if (!roofTex) return 0;
    var jit = function (hex) { return (((hex * 2654435761) >>> 0) % 1000) / 1000 * .1 - .05; };
    S.traverse(function (x) {
      var m = x.material; if (!m || Array.isArray(m) || m.map !== roofTex) return;
      if (x.isInstancedMesh && x.instanceColor && !x.__mnThatch) {
        x.__mnThatch = 1; var a = x.instanceColor.array;
        for (var i = 0; i < a.length; i += 3) {   // instance colours are linear: grade in sRGB
          tmp.setRGB(a[i], a[i + 1], a[i + 2]); var hx = tmp.getHex(), r = ((hx >> 16) & 255) / 255, g = ((hx >> 8) & 255) / 255, b = (hx & 255) / 255;
          var o = strawOf(r, g, b, jit(i / 3 | 0) * 1.4); if (!o) continue;
          tmp.setRGB(o[0], o[1], o[2], 'srgb'); a[i] = tmp.r; a[i + 1] = tmp.g; a[i + 2] = tmp.b; n++;
        }
        x.instanceColor.needsUpdate = true;
      } else if (!x.isInstancedMesh && !seen.has(m) && m.color) {
        seen.add(m); var hx2 = m.color.getHex(), o2 = strawOf(((hx2 >> 16) & 255) / 255, ((hx2 >> 8) & 255) / 255, (hx2 & 255) / 255, hx2 === 0x5c4933 ? -.12 : jit(hx2));
        if (o2) { m.color.setRGB(o2[0], o2[1], o2[2], 'srgb'); n++; }
      }
    });
    return n;
  }
  function lookGiethoorn(c, o) {
    var L = o.look || {}, S = o.scene, R = o.renderer, cam = o.camera, V = cam.position.constructor, Col = S.fog.color.constructor;
    var key = L.sun, hemi = L.hemi, rim = L.rim; if (!key || !hemi) return null;
    var U = { uMnSunV: { value: new V(0, 0, -1) }, uMnSunFog: { value: new Col(0xffd49a) }, uMnFogLift: { value: .6 }, uMnFogStart: { value: 0 } }, fn = fogPatchFn(U);
    var patched = patchMaterials(S, fn);
    setTimeout(function () { patched += patchMaterials(S, fn); }, 4000);
    var thatch = c.id === 'giethoorn' ? regradeThatch(S, Col) : 0;
    var skies = {}, cur = null, wd = new V(), tgt = new V(), saved = { k: new Col(), h: new Col(), hg: new Col(), f: new Col(), ki: 0, hi: 0, ri: 0, fd: 0, bg: null, env: null, exp: 1 };
    if (key.shadow && key.shadow.camera && !isTouch) {   // a tighter, sharper shadow that follows the view (desktop: the bundle turns shadows on there)
      var sc = key.shadow.camera; sc.left = -62; sc.right = 62; sc.top = 62; sc.bottom = -62; sc.far = 320; sc.updateProjectionMatrix();
      key.shadow.mapSize.width = key.shadow.mapSize.height = 2048; key.shadow.bias = -.0004; key.shadow.normalBias = .04; if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; }
      key.shadow.radius = 3;
    }
    var points = []; S.traverse(function (x) { if (x.isPoints && x.material) points.push(x); });
    var snowOff = function () {   // the bundle's alpine snowfall (made for Hallstatt) and its block cloud slabs (the painted sky has the clouds)
      if (c.id !== 'giethoorn') return;
      S.children.forEach(function (p) { if (p.isPoints) p.visible = false; });
      S.traverse(function (x) { if (x.isMesh && x.visible && isCloudSlab(x)) x.visible = false; });
    };   // the bundle's alpine snowfall (made for Hallstatt) in a Dutch summer village; it is added after the hook
    var gr = grade(R.domElement, Object.assign({ filter: 'saturate(1.08) contrast(1.05)' }, GIET.morning.grade)), lastMode = '', frames = 0;
        wrapRender(R, S, function (camera) {
      var mode = c.id === 'giethoorn' && L.mode ? L.mode() : '', P = GIET[mode];
      if (!P) return null;
      if (frames++ < 600 && (frames & 31) === 1) snowOff();
      if (!skies[mode] && skies[mode] !== false) skies[mode] = skyTexture(S, Object.assign({ sun: P.sun }, P.sky)) || false;
      saved.k.copy(key.color); saved.ki = key.intensity; saved.h.copy(hemi.color); saved.hg.copy(hemi.groundColor); saved.hi = hemi.intensity; saved.ri = rim ? rim.intensity : 0;
      saved.f.copy(S.fog.color); saved.fd = S.fog.density; saved.bg = S.background; saved.env = S.environment; saved.exp = R.toneMappingExposure;
      key.color.setHex(P.key); key.intensity = P.keyI; hemi.color.setHex(P.hemiS); hemi.groundColor.setHex(P.hemiG); hemi.intensity = P.hemiI; if (rim) rim.intensity = P.rimI;
      S.fog.color.setHex(P.fog); S.fog.density = P.fogD; R.toneMappingExposure = P.exp;
      if (skies[mode]) { S.background = skies[mode]; if (!low) { S.environment = skies[mode]; S.environmentIntensity = P.env; } }
      // the sun: its direction, and the shadow box around what the camera looks at
      var t = o.controls && o.controls.target ? o.controls.target : (camera.getWorldDirection(wd), tgt.copy(camera.position).addScaledVector(wd, 30));
      key.position.set(t.x + P.sun[0] * 160, t.y + P.sun[1] * 160, t.z + P.sun[2] * 160);
      if (key.target) { key.target.position.set(t.x, t.y, t.z); key.target.updateMatrixWorld(); }
      U.uMnSunV.value.set(P.sun[0], P.sun[1], P.sun[2]).transformDirection(camera.matrixWorldInverse); U.uMnSunFog.value.setHex(P.sunFog); U.uMnFogLift.value = P.lift; U.uMnFogStart.value = P.fogStart || 0;
      if (mode !== lastMode) { lastMode = mode; if (gr) gr.set(P.grade); }
      return true;
    }, function (st) {
      if (!st) return;
      key.color.copy(saved.k); key.intensity = saved.ki; hemi.color.copy(saved.h); hemi.groundColor.copy(saved.hg); hemi.intensity = saved.hi; if (rim) rim.intensity = saved.ri;
      S.fog.color.copy(saved.f); S.fog.density = saved.fd; S.background = saved.bg; S.environment = saved.env; R.toneMappingExposure = saved.exp;
    });
    return { patched: function () { return patched; }, thatch: thatch, modes: Object.keys(GIET) };
  }

  /* ---------------------------------------------------------------- Lauterbrunnen: the palettes of its own day cycle, re-art-directed */
  var LAUT = {
    noon: { label: null, zenithHex: 0x2b5fae, midSkyHex: 0x7ea6d2, horizonHex: 0xf0d7b0, fogHex: 0xd9c9b0, fogDensity: .0024, celestialAzimuth: -Math.PI * .3, celestialElevation: .5,
      keyLightHex: 0xffd7a2, keyLightIntensity: 3.1, hemiSkyHex: 0xaec6e6, hemiGroundHex: 0x5d6a30, hemiIntensity: .72, rimLightHex: 0xffc08a, rimLightIntensity: .85, cloudTintHex: 0xfff1e0, exposure: 1.0, sunFog: 0xffd8a0 },
    morning: { zenithHex: 0x31609f, midSkyHex: 0x9db4da, horizonHex: 0xffcfae, fogHex: 0xe9d0c0, fogDensity: .0026, celestialAzimuth: Math.PI * .35, celestialElevation: .3,
      keyLightHex: 0xffc48e, keyLightIntensity: 2.8, hemiSkyHex: 0xb8c4e6, hemiGroundHex: 0x4f5a2c, hemiIntensity: .7, rimLightHex: 0xffb7a0, rimLightIntensity: .9, cloudTintHex: 0xffe6da, exposure: 1.02, sunFog: 0xffc6a0 },
    sunset: { zenithHex: 0x262c66, midSkyHex: 0xc9707a, horizonHex: 0xffa45e, fogHex: 0xd99476, fogDensity: .0028, celestialAzimuth: -Math.PI * .36, celestialElevation: .14,
      keyLightHex: 0xff9850, keyLightIntensity: 2.7, hemiSkyHex: 0xc596a8, hemiGroundHex: 0x3c3022, hemiIntensity: .62, rimLightHex: 0xff7a4a, rimLightIntensity: 1.0, cloudTintHex: 0xffb890, exposure: 1.04, sunFog: 0xffa060 },
    evening: { zenithHex: 0x040a1e, midSkyHex: 0x0e1a3c, horizonHex: 0x1c2c58, fogHex: 0x141f3c, fogDensity: .0024, keyLightHex: 0x86a4f0, keyLightIntensity: .9, hemiSkyHex: 0x34488a, hemiGroundHex: 0x0e1420, hemiIntensity: .5,
      rimLightHex: 0x5f7ee0, rimLightIntensity: .6, exteriorLanternIntensity: 3.4, interiorLightMultiplier: 2.0, exposure: 1.0, sunFog: 0x3a508c }
  };
  var LAUT_GRADE = {
    noon: { sx: 80, sy: 26, warm: 'rgba(255,175,95,.5)', cool: 'rgba(40,70,120,.32)', vig: 'rgba(16,14,28,.4)' },
    morning: { sx: 20, sy: 26, warm: 'rgba(255,160,120,.5)', cool: 'rgba(40,60,120,.32)', vig: 'rgba(16,14,28,.4)' },
    sunset: { sx: 85, sy: 40, warm: 'rgba(255,120,60,.6)', cool: 'rgba(60,30,90,.4)', vig: 'rgba(25,10,30,.5)' },
    evening: { sx: 50, sy: 10, warm: 'rgba(110,140,255,.22)', cool: 'rgba(10,20,60,.45)', vig: 'rgba(0,0,10,.55)' }
  };
  var SKY_FRAG = [
    'varying vec3 vWorldPos;',
    'uniform vec3 uZenithColor; uniform vec3 uMidSkyColor; uniform vec3 uHorizonColor; uniform vec3 uSunDir; uniform vec3 uMoonDir;',
    'uniform float uStarVisibility; uniform float uMoonGlow; uniform float uTime;',
    'float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }',
    'float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    'float vn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), u.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), u.x), u.y); }',
    'float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }',
    'void main() {',
    '  vec3 dir = normalize(vWorldPos); float h = max(dir.y, 0.0);',
    '  vec3 col = mix(uHorizonColor, uMidSkyColor, smoothstep(0.0, 0.22, h));',
    '  col = mix(col, uZenithColor, smoothstep(0.18, 0.9, h));',
    '  float day = clamp((uSunDir.y + 0.12) * 3.0, 0.0, 1.0);',
    '  float m = max(dot(dir, uSunDir), 0.0);',
    '  vec3 glow = mix(uHorizonColor, vec3(1.0, 0.82, 0.55), 0.6);',
    '  float band = pow(1.0 - h, 7.0) * pow(m * 0.5 + 0.5, 3.0);',
    '  col = mix(col, glow, clamp(band * 0.8 * day, 0.0, 1.0));',
    '  col += glow * (pow(m, 5.0) * 0.35 + pow(m, 64.0) * 0.6) * day;',
    '  col = mix(col, vec3(1.0, 0.98, 0.92), smoothstep(0.9993, 0.9997, m) * day);',
    '  if (dir.y > 0.015) {',
    '    vec2 q = dir.xz * (0.55 / dir.y) + vec2(uTime * 0.004, 0.0);',
    '    float n = fbm(q * 0.9 + vec2(3.1, -1.7));',
    '    float cov = smoothstep(0.52, 0.74, n) * smoothstep(0.015, 0.14, dir.y);',
    '    vec3 lit = mix(vec3(1.0, 0.96, 0.9), glow, 0.35);',
    '    vec3 shade = mix(uMidSkyColor, uHorizonColor, 0.35) * 0.82;',
    '    vec3 cc = mix(shade, lit, 0.45 + 0.55 * m) * mix(0.35, 1.0, day) + glow * pow(m, 3.0) * 0.4 * day;',
    '    col = mix(col, cc, cov * 0.85);',
    '  }',
    '  if (uMoonGlow > 0.01 && uMoonDir.y > 0.0) { float mm = max(dot(dir, uMoonDir), 0.0);',
    '    col += vec3(0.58, 0.78, 1.0) * (pow(mm, 10.0) * 0.28 + pow(mm, 40.0) * 0.35) * uMoonGlow;',
    '    col = mix(col, vec3(0.92, 0.95, 1.0), smoothstep(0.9994, 0.9997, mm) * uMoonGlow); }',
    '  if (uStarVisibility > 0.01 && dir.y > 0.06) { vec3 sc = floor(dir * 170.0); float hh = hash(sc);',
    '    if (hh > 0.9922) { float tw = 0.65 + 0.35 * sin(uTime * 3.2 + hh * 100.0);',
    '      col += mix(vec3(0.8, 0.9, 1.0), vec3(1.0, 0.96, 0.86), fract(hh * 31.7)) * tw * uStarVisibility * smoothstep(0.06, 0.26, dir.y) * 1.2; } }',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'].join('\n');
  function lookLauterbrunnen(c, o) {
    var S = o.scene, R = o.renderer, cam = o.camera, V = cam.position.constructor, Col = S.fog.color.constructor, pal = o.palettes;
    if (!pal || !pal.noon) return null;
    var sunFog = {};
    Object.keys(LAUT).forEach(function (k) { if (!pal[k]) return; var p = LAUT[k]; sunFog[k] = p.sunFog; Object.keys(p).forEach(function (f) { if (f !== 'sunFog' && f !== 'label' && p[f] != null) pal[k][f] = p[f]; }); });
    var skyMat = null;
    if (o.sky) o.sky.traverse(function (x) { if (x.material && x.material.isShaderMaterial && x.material.uniforms && x.material.uniforms.uZenithColor) skyMat = x.material; });
    if (skyMat) { skyMat.fragmentShader = SKY_FRAG; skyMat.needsUpdate = true; }
    var U = { uMnSunV: { value: new V(0, 0, -1) }, uMnSunFog: { value: new Col(0xffd8a0) }, uMnFogLift: { value: .7 } }, fn = fogPatchFn(U);
    var patched = patchMaterials(S, fn);
    setTimeout(function () { patched += patchMaterials(S, fn); }, 4000);
    var gr = grade(R.domElement, Object.assign({ filter: 'saturate(1.04) contrast(1.05)' }, LAUT_GRADE.noon)), last = '', sd = new V();
    var mode = function () {   // which palette the bundle is heading for: the nearest by key colour
      var best = 'noon', bd = 1e9, k = S.fog.color;
      Object.keys(LAUT).forEach(function (m) { if (!pal[m]) return; var q = new Col(pal[m].fogHex), d = Math.abs(q.r - k.r) + Math.abs(q.g - k.g) + Math.abs(q.b - k.b); if (d < bd) { bd = d; best = m; } });
      return best;
    };
    var n = 0;
    wrapRender(R, S, function (camera) {
      if (skyMat && skyMat.uniforms.uSunDir) sd.copy(skyMat.uniforms.uSunDir.value); else sd.set(-.3, .5, -.4);
      U.uMnSunV.value.copy(sd).normalize().transformDirection(camera.matrixWorldInverse);
      if ((n++ & 15) === 0) { var m = mode(); if (m !== last) { last = m; U.uMnSunFog.value.setHex(sunFog[m] || 0xffd8a0); U.uMnFogLift.value = m === 'evening' ? .2 : .7; if (gr) gr.set(LAUT_GRADE[m] || LAUT_GRADE.noon); } }
      return null;
    }, null);
    return { patched: function () { return patched; }, sky: !!skyMat };
  }

  /* ---------------------------------------------------------------- Hobbiton: unlit block chunks get a low warm sun */
  var HOB = {
    sun: norm3([-.72, .46, -.52]), exp: 1.0,
    sky: { zen: [52, 104, 176], mid: [128, 170, 214], hor: [214, 214, 206], glow: [255, 204, 140], below: [150, 170, 130], band: .6, halo: .45, disc: 2.4, cloud: .42, cloudLit: [255, 244, 228], cloudShade: [160, 166, 188] },
    fog: 0xb8c6cc, near: 40, far: 230, sunFog: 0xf0cc96,
    key: [1.38, 1.12, .80], shade: [.46, .56, .78],
    grade: { sx: 12, sy: 22, warm: 'rgba(255,170,85,.42)', cool: 'rgba(30,60,110,.3)', vig: 'rgba(18,14,30,.46)' }
  };
  function lookHobbiton(c, o) {
    var S = o.scene, R = o.renderer, cam = o.camera, L = o.look || {}, V = cam.position.constructor, Col = S.fog.color.constructor, ch = L.chunks;
    if (!ch || !ch.matOpaque) return null;
    if (L.sunDir) L.sunDir.set(HOB.sun[0], HOB.sun[1], HOB.sun[2]);
    if (L.sun) L.sun.visible = false;   // the flat sun square: the painted sky has the disc
    if (L.clouds) L.clouds.visible = false;   // the pixel cloud sheet: the painted sky has soft clouds
    var sky = skyTexture(S, Object.assign({ sun: HOB.sun }, HOB.sky)); if (sky) S.background = sky;
    S.fog.color.setHex(HOB.fog); if (S.fog.near != null) { S.fog.near = HOB.near; S.fog.far = HOB.far; }
    R.toneMapping = 4; R.toneMappingExposure = HOB.exp;
    var U = { uMnSunV: { value: new V(0, 0, -1) }, uMnSunFog: { value: new Col(HOB.sunFog) }, uMnFogLift: { value: .5 }, uMnSun: { value: new V(HOB.sun[0], HOB.sun[1], HOB.sun[2]) },
      uMnKey: { value: new V(HOB.key[0], HOB.key[1], HOB.key[2]) }, uMnShade: { value: new V(HOB.shade[0], HOB.shade[1], HOB.shade[2]) }, uMnT: { value: 0 },
      uMnSkyH: { value: new V(.78, .80, .80) }, uMnSkyZ: { value: new V(.30, .46, .70) } };
    var fog = fogPatchFn(U);
    var lit = function (water) {
      return function (sh) {
        fog(sh);
        ['uMnSun', 'uMnKey', 'uMnShade', 'uMnT', 'uMnSkyH', 'uMnSkyZ'].forEach(function (k) { sh.uniforms[k] = U[k]; });
        sh.vertexShader = 'varying vec3 vMnW;\n' + sh.vertexShader.replace('vMnV = mvPosition.xyz;', 'vMnV = mvPosition.xyz;\n  vMnW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        var body = water ? [
          'vec3 mnE = normalize(cameraPosition - vMnW);',
          'vec2 mq = vMnW.xz;',
          'vec3 mnN = normalize(vec3(sin(mq.x * 1.7 + uMnT * 1.3) * 0.05 + sin(mq.y * 2.6 - uMnT * 1.1) * 0.04, 1.0, cos(mq.y * 1.9 + uMnT) * 0.05 + cos(mq.x * 2.9 + uMnT * 0.7) * 0.035));',
          'float mnF = pow(1.0 - max(dot(mnE, mnN), 0.0), 3.0);',
          'vec3 mnR = reflect(-mnE, mnN);',
          'vec3 mnSky = mix(uMnSkyH, uMnSkyZ, clamp(mnR.y * 1.6, 0.0, 1.0));',
          'float mnSp = pow(max(dot(mnR, uMnSun), 0.0), 140.0);',
          'outgoingLight = mix(outgoingLight * vec3(0.62, 0.80, 0.86), mnSky, 0.25 + mnF * 0.6) + uMnKey * mnSp * 2.4;',
          'diffuseColor.a = mix(max(diffuseColor.a, 0.72), 1.0, mnF * 0.7);'
        ] : [
          'vec3 mnN = normalize(cross(dFdx(vMnW), dFdy(vMnW)));',
          'float mnL = dot(mnN, uMnSun);',
          'float mnLt = smoothstep(-0.1, 0.75, mnL);',
          'vec3 mnC = outgoingLight;',
          'float mnY = dot(mnC, vec3(0.2126, 0.7152, 0.0722));',
          // lime grass and leaves -> Shire greens: same brightness detail, new hue; yellow-green where the sun hits, blue-green in shade,
          // big soft patches of variation over the hills, the darkest greens (hedges, leaves) deeper still
          'float mnG = smoothstep(0.03, 0.16, mnC.g - max(mnC.r, mnC.b));',
          'vec2 mnP = vMnW.xz * 0.045;',
          'float mnNz = 0.5 + 0.28 * sin(mnP.x * 1.3 + sin(mnP.y * 0.9) * 1.7) + 0.22 * sin(mnP.y * 1.7 - mnP.x * 0.6 + 1.3);',
          'vec3 mnTint = mix(vec3(0.22, 1.25, 0.45), vec3(0.98, 1.14, 0.0), clamp(mnLt * 0.75 + (mnNz - 0.5) * 1.0, 0.0, 1.0));',
          'float mnDeep = mix(0.5, 0.68, smoothstep(0.08, 0.3, mnY));',
          'mnC = mix(mnC, mnY * mnDeep * mnTint, mnG);',
          // warm earth: the browns (paths, dirt, wood) a little redder and less grey
          'float mnB = (1.0 - mnG) * step(mnC.b, mnC.g) * step(mnC.g, mnC.r) * smoothstep(0.03, 0.12, mnC.r - mnC.b);',
          'mnC *= mix(vec3(1.0), vec3(1.06, 0.98, 0.86), mnB);',
          'outgoingLight = mnC * mix(uMnShade, uMnKey, mnLt);'
        ];
        sh.fragmentShader = 'varying vec3 vMnW;\nuniform vec3 uMnSun;\nuniform vec3 uMnKey;\nuniform vec3 uMnShade;\nuniform float uMnT;\nuniform vec3 uMnSkyH;\nuniform vec3 uMnSkyZ;\n'
          + sh.fragmentShader.replace('#include <opaque_fragment>', body.join('\n') + '\n#include <opaque_fragment>');
      };
    };
    var fo = lit(false), fw = lit(true);
    ch.matOpaque.onBeforeCompile = fo; ch.matOpaque.needsUpdate = true; ch.matOpaque.__mnLook = 1;
    if (ch.matWater) { ch.matWater.onBeforeCompile = fw; ch.matWater.needsUpdate = true; ch.matWater.__mnLook = 1; }
    var patched = 2 + patchMaterials(S, fo, function (m) { return !m.transparent; });   // doors, the mill wheel, signs: the same light
    var t0 = Date.now(), gr = grade(R.domElement, Object.assign({ filter: 'saturate(1.02) contrast(1.07)' }, HOB.grade));
    wrapRender(R, S, function (camera) {
      U.uMnSunV.value.set(HOB.sun[0], HOB.sun[1], HOB.sun[2]).transformDirection(camera.matrixWorldInverse);
      U.uMnT.value = (Date.now() - t0) / 1000;
      return null;
    }, null);
    return { patched: function () { return patched; }, sky: !!sky };
  }

  /* ---------------------------------------------------------------- Staubbach: the diorama gets an alpine sky behind it (its colour grade,
     depth haze and fall mist are in the engine text, see patch_closed_worlds.py ST_LOOK) */
  var STAU = {
    sky: 'radial-gradient(ellipse 40% 38% at 9% 2%, rgba(255,236,190,.85), rgba(255,214,150,.25) 45%, rgba(255,214,150,0) 72%),'
      + 'linear-gradient(180deg, #1f4c8e 0%, #3769ad 26%, #6f9ccf 50%, #b9c9d8 72%, #ecd0a4 90%, #e6b483 100%)',
    shade: 'radial-gradient(ellipse 90% 70% at 55% 105%, rgba(70,60,90,.28), rgba(70,60,90,0) 70%)'
  };
  function lookStaubbach(c, o) {
    var st = o.stage; if (!st || !st.style || st.__mnLook) return null; st.__mnLook = 1;
    st.style.background = STAU.shade + ',' + STAU.sky;
    return { sky: true };
  }

  var LOOKS = { giethoorn: lookGiethoorn, lauterbrunnen: lookLauterbrunnen, hobbiton: lookHobbiton };
  root.MinestClosedLook = {
    apply: function (c, o) {
      if (c && c.id === 'staubbach') { if (!doc || /[?&]look=0\b/.test((root.location && root.location.search) || '')) return null; try { return lookStaubbach(c, o || {}); } catch (e) { return null; } }
      var f = LOOKS[c.id];
      if (!f || !o || !o.scene || !o.renderer || typeof o.renderer.render !== 'function' || !o.scene.fog || !o.scene.traverse || !doc || !doc.body) return null;
      if (/[?&]look=0\b/.test((root.location && root.location.search) || '')) return null;   // the old look, for a before / after comparison
      try { return f(c, o); } catch (e) { if (root.console) console.warn('minest closed look', e); return null; }
    },
    pure: { skyAt: skyAt, equirectDir: equirectDir, fbm: fbm, GIET: GIET, LAUT: LAUT, HOB: HOB }
  };
  if (typeof module === 'object' && module.exports) module.exports = root.MinestClosedLook;
})();
